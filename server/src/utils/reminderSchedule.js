const graceMinutes = 5;

export function getReminderOccurrences(now, timeZone, grace = graceMinutes) {
  const minute = Math.floor(now.getTime() / 60000) * 60000;
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const seen = new Set();
  const occurrences = [];
  for (let offset = grace - 1; offset >= 0; offset -= 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(minute - offset * 60000)).map(({ type, value }) => [type, value]),
    );
    const occurrence = {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}`,
    };
    const key = `${occurrence.date} ${occurrence.time}`;
    if (!seen.has(key)) {
      seen.add(key);
      occurrences.push(occurrence);
    }
  }
  return occurrences;
}

export function isReminderDue(habit, occurrence) {
  const reminderTime = typeof habit.reminder_time === 'string'
    ? habit.reminder_time.slice(0, 5)
    : '';
  const [year, month, day] = occurrence.date.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return habit.status === 'active'
    && habit.reminder_enabled === true
    && Boolean(reminderTime)
    && reminderTime === occurrence.time
    && habit.start_date <= occurrence.date
    && (!habit.effective_from || habit.effective_from <= occurrence.date)
    && (!habit.effective_to || habit.effective_to >= occurrence.date)
    && Array.isArray(habit.weekdays)
    && habit.weekdays.includes(weekday);
}
