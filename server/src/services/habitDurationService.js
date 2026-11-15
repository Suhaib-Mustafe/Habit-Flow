import { createError } from '../middleware/errors.js';
import { addDays, isValidDate } from '../utils/date.js';

export function getHabitEndDate(startDate, durationDays) {
  if (durationDays == null) return null;
  if (!Number.isSafeInteger(durationDays) || durationDays < 1) {
    throw createError('duration_days must be a positive integer');
  }

  const endDate = addDays(startDate, durationDays - 1);
  if (!isValidDate(endDate)) throw createError('duration_days exceeds the supported date range');
  return endDate;
}
