import express from 'express';
import {
  getFitnessLogs,
  createFitnessLog,
  deleteFitnessLog,
} from '../controllers/fitnessController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.get('/logs', getFitnessLogs);
router.post('/logs', createFitnessLog);
router.delete('/logs/:id', deleteFitnessLog);

export default router;
