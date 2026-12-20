import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AdminSession from '../models/AdminSession.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { sendAuthCookie, getCookieOptions, signToken } from '../utils/jwt.js';
import { sendPasswordResetEmail, isEmailConfigured } from '../utils/email.js';
import { STAFF_ROLES, getPermissionsForRole } from '../utils/rbac.js';
import { decryptSecret, verifyTotpToken, hashRecoveryCode } from '../utils/totp.js';
import { recordAuditLog } from '../utils/auditLogger.js';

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

  if (user.isDeleted || !user.isActive || user.accountStatus === 'blocked' || user.accountStatus === 'suspended') {
    return next(new AppError('Your account has been deactivated or suspended. Contact FitZone support.', 403));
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
    if (STAFF_ROLES.includes(user.role)) {
      await recordAuditLog({
        req,
        actor: user,
        action: 'ADMIN_LOGIN_FAILED',
        targetType: 'User',
        targetId: user._id,
        status: 'failure',
        reason: 'Invalid password',
      });
    }
    return next(new AppError('Invalid email or password.', 401));
  }

  // Reset failure counter and restriction on successful password check
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip || '';
  await user.save({ validateBeforeSave: false });

  // Require 2FA verification if enabled on account
  if (user.twoFactorEnabled) {
    const tempToken = jwt.sign(
      { id: user._id, twoFactorPending: true },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );
    return res.status(200).json({
      success: true,
      requiresTwoFactor: true,
      tempToken,
      message: 'Two-factor authentication code required.',
    });
  }

  let tokenClaims = {};
  if (STAFF_ROLES.includes(user.role)) {
    const sid = crypto.randomBytes(24).toString('hex');
    const cookieDays = Number(process.env.COOKIE_EXPIRE_DAYS || 7);
    await AdminSession.create({
      user: user._id,
      sessionId: sid,
      ip: req.ip || '',
      userAgent: String(req.headers?.['user-agent'] || '').slice(0, 240),
      expiresAt: new Date(Date.now() + cookieDays * 24 * 60 * 60 * 1000),
    });
    tokenClaims = { sid };
    await recordAuditLog({
      req,
      actor: user,
      action: 'ADMIN_LOGIN',
      targetType: 'AdminSession',
      targetId: sid,
    });
  }

  await sendAuthCookie(res, user, 200, 'Logged in successfully.', tokenClaims);
});

export const verifyTwoFactorLogin = asyncHandler(async (req, res, next) => {
  const { tempToken, code } = req.body;
  if (!tempToken || !code) {
    return next(new AppError('Two-factor token and verification code are required.', 400));
  }

  let decoded;
  try {
    decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
  } catch {
    return next(new AppError('Two-factor session expired. Please log in again.', 401));
  }

  if (!decoded.twoFactorPending) {
    return next(new AppError('Invalid two-factor token.', 400));
  }

  const user = await User.findById(decoded.id).select(
    '+twoFactorSecretEncrypted +twoFactorRecoveryHashes'
  );
  if (!user || !user.twoFactorEnabled) {
    return next(new AppError('Two-factor authentication is not enabled for this user.', 400));
  }

  const secret = decryptSecret(user.twoFactorSecretEncrypted);
  let verified = verifyTotpToken(secret, code);

  if (!verified) {
    const codeHash = hashRecoveryCode(code);
    const idx = (user.twoFactorRecoveryHashes || []).indexOf(codeHash);
    if (idx !== -1) {
      verified = true;
      user.twoFactorRecoveryHashes.splice(idx, 1);
      await user.save({ validateBeforeSave: false });
    }
  }

  if (!verified) {
    await recordAuditLog({
      req,
      actor: user,
      action: 'ADMIN_2FA_FAILED',
      targetType: 'User',
      targetId: user._id,
      status: 'failure',
      reason: 'Invalid 2FA code',
    });
    return next(new AppError('Invalid authenticator or recovery code.', 401));
  }

  let tokenClaims = {};
  if (STAFF_ROLES.includes(user.role)) {
    const sid = crypto.randomBytes(24).toString('hex');
    const cookieDays = Number(process.env.COOKIE_EXPIRE_DAYS || 7);
    await AdminSession.create({
      user: user._id,
      sessionId: sid,
      ip: req.ip || '',
      userAgent: String(req.headers?.['user-agent'] || '').slice(0, 240),
      expiresAt: new Date(Date.now() + cookieDays * 24 * 60 * 60 * 1000),
    });
    tokenClaims = { sid };
    await recordAuditLog({
      req,
      actor: user,
      action: 'ADMIN_LOGIN_2FA',
      targetType: 'AdminSession',
      targetId: sid,
    });
  }

  await sendAuthCookie(res, user, 200, 'Two-factor authentication verified.', tokenClaims);
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.fitzone_token;
  if (token && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.sid) {
        await AdminSession.updateOne({ sessionId: decoded.sid }, { $set: { isRevoked: true } });
        await recordAuditLog({
          req,
          actor: { _id: decoded.id },
          action: 'ADMIN_LOGOUT',
          targetType: 'AdminSession',
          targetId: decoded.sid,
        });
      }
    } catch {
      // Ignore expired/invalid token during logout
    }
  }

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
  const permissions = req.userPermissions || (await getPermissionsForRole(req.user.role));
  res.status(200).json({
    success: true,
    user: {
      ...req.user.toObject(),
      permissions,
    },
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
