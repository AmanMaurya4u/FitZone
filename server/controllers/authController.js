import crypto from 'crypto';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { sendAuthCookie, getCookieOptions } from '../utils/jwt.js';
import { sendPasswordResetEmail, isEmailConfigured } from '../utils/email.js';

export const register = asyncHandler(async (req, res, next) => {
  const { fullName, email, mobile, password } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    mobile,
    password,
    role: 'user',
  });

  sendAuthCookie(res, user, 201, 'Registration successful! Welcome to FitZone.');
});

const maskEmail = (email = '') => {
  const [local, domain] = String(email).split('@');
  if (!domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
};

export const login = asyncHandler(async (req, res, next) => {
  const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;

  const maxAttempts = Number(process.env.RATE_LIMIT_LOGIN_MAX || 5);
  const cooldownMs = Number(process.env.RATE_LIMIT_LOGIN_WINDOW_MS || 15 * 60 * 1000);

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    console.warn(`[Security] Failed login for unknown email ${maskEmail(normalizedEmail)} from IP ${req.ip}`);
    return next(new AppError('Invalid email or password.', 401));
  }

  if (user.isDeleted || !user.isActive) {
    return next(new AppError('Your account has been deactivated. Contact FitZone support.', 403));
  }

  // Enforce active account-level cooldown
  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((user.lockUntil.getTime() - Date.now()) / 1000)
    );
    res.set('Retry-After', String(retryAfterSeconds));
    console.warn(
      `[Security] Blocked login attempt during cooldown for ${maskEmail(normalizedEmail)} from IP ${req.ip} (retryAfter=${retryAfterSeconds}s)`
    );
    return res.status(429).json({
      success: false,
      message: 'Too many failed login attempts. Please wait before trying again.',
      retryAfterSeconds,
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const cooldownExpired = user.lockUntil && user.lockUntil.getTime() <= Date.now();
    user.failedLoginAttempts = cooldownExpired ? 1 : (user.failedLoginAttempts || 0) + 1;

    if (user.failedLoginAttempts >= maxAttempts) {
      user.lockUntil = new Date(Date.now() + cooldownMs);
      await user.save({ validateBeforeSave: false });
      const retryAfterSeconds = Math.max(1, Math.ceil(cooldownMs / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      console.warn(
        `[Security] Account temporarily restricted (${user.failedLoginAttempts}/${maxAttempts} failures) for ${maskEmail(normalizedEmail)} from IP ${req.ip}`
      );
      return res.status(429).json({
        success: false,
        message: 'Too many failed login attempts. Please wait before trying again.',
        retryAfterSeconds,
      });
    }

    user.lockUntil = null;
    await user.save({ validateBeforeSave: false });
    console.warn(
      `[Security] Failed login (${user.failedLoginAttempts}/${maxAttempts}) for ${maskEmail(normalizedEmail)} from IP ${req.ip}`
    );
    return next(new AppError('Invalid email or password.', 401));
  }

  // Reset failure counter and restriction on successful login
  if (user.failedLoginAttempts > 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save({ validateBeforeSave: false });
  }

  sendAuthCookie(res, user, 200, 'Logged in successfully.');
});

export const logout = asyncHandler(async (req, res) => {
  res.cookie('fitzone_token', '', {
    ...getCookieOptions(req),
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset link has been generated.',
    });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

  if (isEmailConfigured()) {
    try {
      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
      });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(new AppError('Unable to send password reset email. Please try again later.', 500));
    }
  } else if (process.env.NODE_ENV === 'development') {
    console.log(`[Auth][Dev] Password reset link for ${user.email}: ${resetUrl}`);
  } else {
    console.warn('[Auth] SMTP is not configured; password reset email could not be dispatched.');
  }

  res.status(200).json({
    success: true,
    message: 'If an account exists with that email, password reset instructions have been sent.',
    ...(process.env.NODE_ENV === 'development' && !isEmailConfigured() && { devResetToken: resetToken }),
  });
});

export const resetPassword = asyncHandler(async (req, res, next) => {
  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+password');

  if (!user) {
    return next(new AppError('Password reset token is invalid or has expired.', 400));
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  sendAuthCookie(res, user, 200, 'Password reset successful. You are now logged in.');
});
