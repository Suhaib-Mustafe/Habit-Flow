import { Router } from 'express';
import {
  getVapidPublicKey, removePushSubscription, savePushSubscription,
} from '../controllers/remindersController.js';

const router = Router();
router.get('/vapid-public-key', getVapidPublicKey);
router.post('/subscriptions', savePushSubscription);
router.delete('/subscriptions', removePushSubscription);
export default router;
