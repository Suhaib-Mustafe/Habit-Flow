import { pool } from '../db/pool.js';
import { getUserSettings } from '../services/settingsService.js';
import { getScheduledRecords } from '../services/habitDayService.js';
import { addDays, getTodayInTimezone } from '../utils/date.js';
import {
  generateCoachReply, summarizeHabitRecords, validateChatMessages, validateEmptyRequest,
} from '../services/aiCoachService.js';

async function getSummary(userId, days) {
  const settings = await getUserSettings(pool, userId);
  const today = getTodayInTimezone(settings.timezone);
  const from = addDays(today, -(days - 1));
  const records = await getScheduledRecords(userId, from, today);
  return summarizeHabitRecords(records, from, today, today);
}

export async function chat(req, res, next) {
  try {
    const messages = validateChatMessages(req.body);
    const context = await getSummary(req.userId, 30);
    const reply = await generateCoachReply({ messages, context });
    res.json({ reply });
  } catch (error) {
    next(error);
  }
}

export async function analyze(req, res, next) {
  try {
    validateEmptyRequest(req.body);
    const context = await getSummary(req.userId, 30);
    const reply = await generateCoachReply({
      messages: [{ role: 'user', text: 'Analyze my habit progress and recommend realistic improvements.' }],
      context,
      mode: 'analysis',
    });
    res.json({ reply, period: context.period });
  } catch (error) {
    next(error);
  }
}

export async function weeklyReport(req, res, next) {
  try {
    validateEmptyRequest(req.body);
    const context = await getSummary(req.userId, 7);
    const reply = await generateCoachReply({
      messages: [{ role: 'user', text: 'Give me my weekly habit progress report.' }],
      context,
      mode: 'weekly',
    });
    res.json({ reply, period: context.period });
  } catch (error) {
    next(error);
  }
}
