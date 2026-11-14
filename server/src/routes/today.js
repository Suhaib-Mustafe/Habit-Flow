import { Router } from 'express';
import { getToday } from '../controllers/todayController.js';

const router = Router();
router.get('/', getToday);
export default router;
