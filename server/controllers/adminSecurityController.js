import User from '../models/User.js';
import Role from '../models/Role.js';
import AdminSession from '../models/AdminSession.js';
import AuditLog from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import {
  generateBase32Secret,
  encryptSecret,
  decryptSecret,
  verifyTotpToken,
  generateRecoveryCodes,
  buildTotpQrDataUrl,
} from '../utils/totp.js';
import { ALL_PERMISSIONS, STAFF_ROLES } from '../utils/rbac.js';
import { recordAuditLog } from '../utils/auditLogger.js';

// --- 2FA Management ---
export const setupTwoFactor = asyncHandler(async (req, res) => {
  const secret = generateBase32Secret();
  const encrypted = encryptSecret(secret);
  await User.findByIdAndUpdate(req.user._id, {
    twoFactorSecretEncrypted: encrypted,
  });

  const qrCodeDataUrl = await buildTotpQrDataUrl({
    email: req.user.email,
    secret,
  });

  res.status(200).json({
    success: true,
    qrCodeDataUrl,
    manualSecret: secret,
  });
});

export const enableTwoFactor = asyncHandler(async (req, res, next) => {
  const { code } = req.body;
  const user = await User.findById(req.user._id).select('+twoFactorSecretEncrypted');
  if (!user || !user.twoFactorSecretEncrypted) {
    return next(new AppError('Please initiate 2FA setup first.', 400));
  }

  const secret = decryptSecret(user.twoFactorSecretEncrypted);
  if (!verifyTotpToken(secret, code)) {
    return next(new AppError('Invalid 6-digit authenticator code.', 400));
  }

  const { plainCodes, hashedCodes } = generateRecoveryCodes(8);
  user.twoFactorEnabled = true;
  user.twoFactorRecoveryHashes = hashedCodes;
  await user.save({ validateBeforeSave: false });

  await recordAuditLog({
    req,
    action: 'ADMIN_2FA_ENABLED',
    targetType: 'User',
    targetId: user._id,
  });

  res.status(200).json({
    success: true,
    message: 'Two-factor authentication enabled. Save these recovery codes securely.',
    recoveryCodes: plainCodes,
  });
});

export const disableTwoFactor = asyncHandler(async (req, res, next) => {
  const { currentPassword, code } = req.body;
  const user = await User.findById(req.user._id).select(
    '+password +twoFactorSecretEncrypted'
  );
  if (!user || !user.twoFactorEnabled) {
    return next(new AppError('Two-factor authentication is not enabled.', 400));
  }

  const pwOk = await user.comparePassword(String(currentPassword || ''));
  if (!pwOk) {
    return next(new AppError('Incorrect current password.', 401));
  }

  const secret = decryptSecret(user.twoFactorSecretEncrypted);
  if (!verifyTotpToken(secret, code)) {
    return next(new AppError('Invalid 6-digit authenticator code.', 400));
  }

  user.twoFactorEnabled = false;
  user.twoFactorSecretEncrypted = '';
  user.twoFactorRecoveryHashes = [];
  await user.save({ validateBeforeSave: false });

  await recordAuditLog({
    req,
    action: 'ADMIN_2FA_DISABLED',
    targetType: 'User',
    targetId: user._id,
  });

  res.status(200).json({
    success: true,
    message: 'Two-factor authentication disabled.',
  });
});

// --- Session Management ---
export const getAdminSessions = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'super_admin' ? { isRevoked: false } : { user: req.user._id, isRevoked: false };
  const sessions = await AdminSession.find(filter)
    .populate('user', 'fullName email role')
    .sort({ lastActivityAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({
    success: true,
    currentSessionId: req.adminSessionId || '',
    sessions,
  });
});

export const revokeAdminSession = asyncHandler(async (req, res, next) => {
  const filter =
    req.user.role === 'super_admin'
      ? { sessionId: req.params.sessionId }
      : { sessionId: req.params.sessionId, user: req.user._id };

  const session = await AdminSession.findOneAndUpdate(
    filter,
    { $set: { isRevoked: true } },
    { new: true }
  );

  if (!session) {
    return next(new AppError('Session not found.', 404));
  }

  await recordAuditLog({
    req,
    action: 'ADMIN_SESSION_REVOKED',
    targetType: 'AdminSession',
    targetId: session.sessionId,
  });

  res.status(200).json({ success: true, message: 'Session revoked.' });
});

export const revokeAllMySessions = asyncHandler(async (req, res) => {
  await AdminSession.updateMany(
    { user: req.user._id, isRevoked: false },
    { $set: { isRevoked: true } }
  );

  await recordAuditLog({
    req,
    action: 'ADMIN_REVOKE_ALL_SESSIONS',
    targetType: 'User',
    targetId: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: 'All active sessions have been revoked.',
  });
});

// --- Roles & Permissions ---
export const getRoles = asyncHandler(async (req, res) => {
  const roles = await Role.find().sort({ name: 1 }).lean();
  res.status(200).json({
    success: true,
    roles,
    allPermissions: ALL_PERMISSIONS,
  });
});

export const updateRolePermissions = asyncHandler(async (req, res, next) => {
  const { name } = req.params;
  if (name === 'super_admin') {
    return next(new AppError('Super Admin permissions cannot be restricted.', 400));
  }
  const perms = Array.isArray(req.body.permissions)
    ? req.body.permissions.filter((p) => ALL_PERMISSIONS.includes(p))
    : [];

  const prev = await Role.findOne({ name }).lean();
  if (!prev) return next(new AppError('Role not found.', 404));

  const role = await Role.findOneAndUpdate(
    { name },
    { $set: { permissions: perms } },
    { new: true }
  );

  await recordAuditLog({
    req,
    action: 'ROLE_PERMISSIONS_UPDATED',
    targetType: 'Role',
    targetId: name,
    previousValues: { permissions: prev.permissions },
    updatedValues: { permissions: perms },
  });

  res.status(200).json({ success: true, role });
});

export const assignUserRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body;
  const allowedRoles = [...STAFF_ROLES, 'user'];
  if (!allowedRoles.includes(role)) {
    return next(new AppError('Invalid role specified.', 400));
  }

  const target = await User.findById(req.params.id);
  if (!target || target.isDeleted) {
    return next(new AppError('User not found.', 404));
  }

  if (target.role === 'super_admin' && role !== 'super_admin') {
    const superAdminCount = await User.countDocuments({
      role: 'super_admin',
      isActive: true,
      isDeleted: { $ne: true },
    });
    if (superAdminCount <= 1) {
      return next(new AppError('At least one active Super Admin must remain.', 400));
    }
  }

  const prevRole = target.role;
  target.role = role;
  await target.save({ validateBeforeSave: false });

  await recordAuditLog({
    req,
    action: 'USER_ROLE_CHANGED',
    targetType: 'User',
    targetId: target._id,
    previousValues: { role: prevRole },
    updatedValues: { role },
  });

  res.status(200).json({
    success: true,
    message: `Role updated to ${role}.`,
    user: { _id: target._id, fullName: target.fullName, email: target.email, role: target.role },
  });
});

// --- Audit Logs ---
export const getAuditLogs = asyncHandler(async (req, res) => {
  const { action = '', targetType = '', page = 1, limit = 25 } = req.query;
  const filter = {};
  if (action) {
    filter.action = { $regex: String(action).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  if (targetType && targetType !== 'all') {
    filter.targetType = String(targetType);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});
