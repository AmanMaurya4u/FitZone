import express from 'express';
import {
  register,
  login,
  verifyTwoFactorLogin,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  loginIpLimiter,
  registerLimiter,
  forgotPasswordLimiter,
} from '../middleware/rateLimitMiddleware.js';
import {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} from '../validators/authValidator.js';

const router = express.Router();

router.use(requireDatabase);

router.post('/register', registerLimiter, registerValidation, validateRequest, register);
router.post('/login', loginIpLimiter, loginValidation, validateRequest, login);
router.post('/verify-2fa', loginIpLimiter, verifyTwoFactorLogin);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  forgotPasswordValidation,
  validateRequest,
  forgotPassword
);
router.post('/reset-password/:token', resetPasswordValidation, validateRequest, resetPassword);

export default router;
