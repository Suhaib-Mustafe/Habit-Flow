import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { getPushConfiguration } from '../services/reminderService.js';

const allowedPushHosts = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
];

function isAllowedEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && (allowedPushHosts.includes(url.hostname)
        || url.hostname.endsWith('.notify.windows.com'));
  } catch {
    return false;
  }
}

export async function getVapidPublicKey(_req, res, next) {
  try {
    const { publicKey } = getPushConfiguration();
    res.json({ publicKey });
  } catch (error) {
    next(error);
  }
}

export async function savePushSubscription(req, res, next) {
  try {
    const { endpoint, keys } = req.body || {};
    if (!isAllowedEndpoint(endpoint)
      || typeof keys?.p256dh !== 'string'
      || typeof keys?.auth !== 'string'
      || keys.p256dh.length > 200
      || keys.auth.length > 100
      || !/^[A-Za-z0-9_-]+$/.test(keys.p256dh)
      || !/^[A-Za-z0-9_-]+$/.test(keys.auth)) {
      throw createError('A valid browser push subscription is required');
    }
    await pool.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id,
         p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, updated_at = NOW()`,
      [req.userId, endpoint, keys.p256dh, keys.auth],
    );
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function removePushSubscription(req, res, next) {
  try {
    const { endpoint } = req.body || {};
    if (!isAllowedEndpoint(endpoint)) throw createError('A valid browser push endpoint is required');
    await pool.query(
      'DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2',
      [req.userId, endpoint],
    );
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
