import { createError } from './errors.js';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const requestBuckets = new Map();
let lastCleanup = 0;

export function aiRateLimit(req, _res, next) {
  const now = Date.now();
  if (now - lastCleanup > WINDOW_MS) {
    for (const [key, bucket] of requestBuckets) {
      if (bucket.resetAt <= now) requestBuckets.delete(key);
    }
    lastCleanup = now;
  }

  const key = `${req.userId}:${req.ip}`;
  let bucket = requestBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    requestBuckets.set(key, bucket);
  }
  if (bucket.count >= MAX_REQUESTS) {
    return next(createError('Too many AI requests. Please wait a minute and try again.', 429, 'AI_RATE_LIMITED'));
  }
  bucket.count += 1;
  return next();
}
