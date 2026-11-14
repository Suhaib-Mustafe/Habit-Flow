import { Router } from 'express';
import {
  createHabit, deleteHabit, getHabit, listHabits, setCompletion, undoCompletion, updateHabit, updateHabitStatus,
} from '../controllers/habitsController.js';

const router = Router();
router.get('/', listHabits);
router.post('/', createHabit);
router.get('/:id', getHabit);
router.put('/:id', updateHabit);
router.delete('/:id', deleteHabit);
router.patch('/:id/status', updateHabitStatus);
router.put('/:id/completions/:date', setCompletion);
router.delete('/:id/completions/:date', undoCompletion);
export default router;
