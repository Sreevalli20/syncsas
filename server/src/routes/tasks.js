import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  listTasks, getTask, createTask, updateTask, deleteTask,
} from '../controllers/taskController.js';

const router = Router();
router.use(authenticate);

router.get('/', listTasks);
router.post('/', createTask);
router.get('/:id', getTask);
router.put('/:id', updateTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
