import express from 'express';
import {
  getDashboardOverview,
  updateProfile,
  changePassword,
} from '../controllers/userController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { changePasswordValidation } from '../validators/authValidator.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.get('/dashboard', getDashboardOverview);
router.put('/profile', updateProfile);
router.put('/change-password', changePasswordValidation, validateRequest, changePassword);

export default router;
