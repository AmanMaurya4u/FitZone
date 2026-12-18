import express from 'express';
import {
  getMembershipPlans,
  getPlanById,
  getTrainers,
  getGallery,
  createEnquiry,
} from '../controllers/publicController.js';
import { requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { enquiryValidation } from '../validators/publicValidator.js';

const router = express.Router();

router.use(requireDatabase);

router.get('/plans', getMembershipPlans);
router.get('/plans/:id', getPlanById);
router.get('/trainers', getTrainers);
router.get('/gallery', getGallery);
router.post('/enquiries', enquiryValidation, validateRequest, createEnquiry);

export default router;
