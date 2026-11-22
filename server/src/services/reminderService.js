import cron from 'node-cron';
import * as webpush from 'web-push';
import { pool } from '../db/pool.js';
import { getReminderOccurrences, isReminderDue } from '../utils/reminderSchedule.js';

export function getPushConfiguration() {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (!publicKey || !privateKey) {
    throw Object.assign(new Error('Push notifications are not configured on the server'), {
      status: 503,
      code: 'PUSH_NOT_CONFIGURED',
    });
  }
  return { publicKey, privateKey };
}

async function sendDueReminders(now = new Date()) {
  const { rows: habits } = await pool.query(
    `SELECT h.id, h.user_id, h.name, h.reminder_time::text AS reminder_time,
        h.start_date::text AS start_date, h.status, s.weekdays,
        s.effective_from::text AS effective_from, s.effective_to::text AS effective_to,
        COALESCE(us.timezone, 'Africa/Mogadishu') AS timezone
     FROM habits h
     JOIN LATERAL (
       SELECT weekdays, effective_from, effective_to
       FROM habit_schedules
       WHERE habit_id = h.id
       ORDER BY effective_from DESC
       LIMIT 1
     ) s ON true
     LEFT JOIN user_settings us ON us.user_id = h.user_id
     WHERE h.status = 'active' AND h.reminder_enabled = true AND h.reminder_time IS NOT NULL
       AND COALESCE(us.notifications_enabled, false) = true`,
  );
  const subscriptions = await pool.query(
    'SELECT user_id, endpoint, p256dh, auth FROM push_subscriptions',
  );
  const subscriptionsByUser = new Map();
  for (const subscription of subscriptions.rows) {
    const items = subscriptionsByUser.get(subscription.user_id) || [];
    items.push(subscription);
    subscriptionsByUser.set(subscription.user_id, items);
  }

  const occurrencesByTimezone = new Map();
  for (const habit of habits) {
    const userSubscriptions = subscriptionsByUser.get(habit.user_id) || [];
    if (!userSubscriptions.length) continue;
    if (!occurrencesByTimezone.has(habit.timezone)) {
      occurrencesByTimezone.set(habit.timezone, getReminderOccurrences(now, habit.timezone));
    }
    for (const occurrence of occurrencesByTimezone.get(habit.timezone)) {
      if (!isReminderDue(habit, occurrence)) continue;
      const { rows } = await pool.query(
        `INSERT INTO reminder_deliveries (habit_id, reminder_date)
         SELECT $1, $2
         WHERE NOT EXISTS (
           SELECT 1 FROM habit_completions
           WHERE habit_id = $1 AND completed_on = $2
         )
         ON CONFLICT (habit_id, reminder_date) DO NOTHING
         RETURNING habit_id`,
        [habit.id, occurrence.date],
      );
      if (!rows.length) continue;

      const payload = JSON.stringify({
        title: 'Habit Flow',
        body: `Time to ${habit.name}`,
        tag: `habit-reminder-${habit.id}-${occurrence.date}`,
        url: '/',
      });
      await Promise.all(userSubscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification({
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          }, payload, { TTL: 300 });
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await pool.query(
              'DELETE FROM push_subscriptions WHERE endpoint = $1',
              [subscription.endpoint],
            );
            return;
          }
          console.error(`Push delivery failed for habit ${habit.id}:`, error);
        }
      }));
    }
  }
}

export function startReminderScheduler() {
  const { publicKey, privateKey } = getPushConfiguration();
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@habitflow.app',
    publicKey,
    privateKey,
  );
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await sendDueReminders();
    } catch (error) {
      console.error('Reminder scheduler run failed:', error);
    } finally {
      running = false;
    }
  };
  const task = cron.schedule('* * * * *', run, { name: 'habit-reminders' });
  void run();
  return task;
}
