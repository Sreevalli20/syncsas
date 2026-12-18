import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  generateDescription, breakdownTask, suggestPriority, dailyPlan, insights,
} from '../controllers/aiController.js';

const router = Router();
router.use(authenticate);

router.post('/generate-description', generateDescription);
router.post('/breakdown-task', breakdownTask);
router.post('/suggest-priority', suggestPriority);
router.post('/daily-plan', dailyPlan);
router.post('/insights', insights);

export default router;
