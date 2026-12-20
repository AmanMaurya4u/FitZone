import express from 'express';
import {
  getMembershipPlans,
  getPlanById,
  getTrainers,
  getGallery,
  createEnquiry,
  validateCoupon,
} from '../controllers/publicController.js';
import { getPublicContent } from '../controllers/cmsAndNotificationController.js';
import { requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { enquiryValidation } from '../validators/publicValidator.js';

const router = express.Router();

router.use(requireDatabase);

router.get('/plans', getMembershipPlans);
router.get('/plans/:id', getPlanById);
router.get('/trainers', getTrainers);
router.get('/gallery', getGallery);
router.get('/content', getPublicContent);
router.post('/enquiries', enquiryValidation, validateRequest, createEnquiry);
router.post('/validate-coupon', validateCoupon);

export default router;
