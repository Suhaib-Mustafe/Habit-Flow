import { Router } from 'express';
import { analyze, chat, weeklyReport } from '../controllers/aiController.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';

const router = Router();
router.use(aiRateLimit);
router.post('/chat', chat);
router.post('/analyze', analyze);
router.post('/weekly-report', weeklyReport);
export default router;
