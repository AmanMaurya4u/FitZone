import express from 'express';
import {
  getDashboardOverview,
  updateProfile,
  changePassword,
  deleteMyAccount,
} from '../controllers/userController.js';
import {
  generateMemberQrPass,
  getMyAttendanceHistory,
} from '../controllers/attendanceController.js';
import {
  getMyNotifications,
  markNotificationRead,
} from '../controllers/cmsAndNotificationController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  changePasswordLimiter,
  deleteAccountLimiter,
} from '../middleware/rateLimitMiddleware.js';
import {
  changePasswordValidation,
  deleteAccountValidation,
} from '../validators/authValidator.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.get('/dashboard', getDashboardOverview);
router.put('/profile', updateProfile);
router.get('/attendance/qr', generateMemberQrPass);
router.get('/attendance', getMyAttendanceHistory);
router.get('/notifications', getMyNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.put(
  '/change-password',
  changePasswordLimiter,
  changePasswordValidation,
  validateRequest,
  changePassword
);
router.delete(
  '/account',
  deleteAccountLimiter,
  deleteAccountValidation,
  validateRequest,
  deleteMyAccount
);

export default router;
