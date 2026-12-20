import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
  'jwt',
  'razorpaySignature',
  'razorpay_signature',
  'twoFactorSecretEncrypted',
  'twoFactorRecoveryHashes',
  'resetPasswordToken',
]);

export const sanitizeForAudit = (obj) => {
  if (!obj || typeof obj !== 'object') return obj ?? null;
  if (Array.isArray(obj)) return obj.slice(0, 25).map(sanitizeForAudit);
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(k)) {
      clean[k] = '[REDACTED]';
    } else if (v && typeof v === 'object' && !(v instanceof Date)) {
      clean[k] = sanitizeForAudit(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
};

export const recordAuditLog = async ({
  req,
  actor = null,
  action,
  targetType = 'System',
  targetId = '',
  status = 'success',
  reason = '',
  previousValues = null,
  updatedValues = null,
}) => {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const actorUser = actor || req?.user || null;
    await AuditLog.create({
      actor: actorUser?._id || null,
      actorEmail: actorUser?.email || '',
      actorRole: actorUser?.role || '',
      action,
      targetType,
      targetId: String(targetId || ''),
      status,
      reason: String(reason || ''),
      ip: req?.ip || '',
      userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 240),
      previousValues: sanitizeForAudit(previousValues),
      updatedValues: sanitizeForAudit(updatedValues),
    });
  } catch (err) {
    console.error(`[AuditLog] Failed to record ${action}: ${err.message}`);
  }
};
