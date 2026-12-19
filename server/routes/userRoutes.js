import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  getDashboardOverview,
  updateProfile,
  changePassword,
  deleteMyAccount,
} from '../controllers/userController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  changePasswordValidation,
  deleteAccountValidation,
} from '../validators/authValidator.js';

const router = express.Router();

const deleteAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many account deletion attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(requireDatabase, protect);

router.get('/dashboard', getDashboardOverview);
router.put('/profile', updateProfile);
router.put('/change-password', changePasswordValidation, validateRequest, changePassword);
router.delete(
  '/account',
  deleteAccountLimiter,
  deleteAccountValidation,
  validateRequest,
  deleteMyAccount
);

export default router;
