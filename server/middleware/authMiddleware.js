import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AdminSession from '../models/AdminSession.js';
import { AppError, asyncHandler } from './errorMiddleware.js';
import { getDBStatus } from '../config/db.js';
import { getPermissionsForRole, STAFF_ROLES } from '../utils/rbac.js';

export const requireDatabase = (req, res, next) => {
  if (!getDBStatus().connected) {
    return next(
      new AppError(
        'Database is not connected. Please configure MONGO_URI in server/.env.',
        503
      )
    );
  }
  next();
};

export const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.fitzone_token;

  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new AppError('JWT_SECRET is not configured on the server.', 500));
  }

  const decoded = jwt.verify(token, secret);
  if (decoded.twoFactorPending) {
    return next(new AppError('Two-factor authentication verification required.', 401));
  }

  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    return next(new AppError('User belonging to this token no longer exists.', 401));
  }

  if (user.isDeleted || !user.isActive || user.accountStatus === 'blocked' || user.accountStatus === 'suspended') {
    return next(new AppError('Your account has been deactivated or suspended. Contact support.', 403));
  }

  // Enforce AdminSession validity & inactivity timeout when session ID is present
  if (decoded.sid && STAFF_ROLES.includes(user.role)) {
    const session = await AdminSession.findOne({ sessionId: decoded.sid, user: user._id });
    if (!session || session.isRevoked) {
      return next(new AppError('Your admin session has been revoked. Please log in again.', 401));
    }

    const idleMinutes = Number(process.env.ADMIN_IDLE_TIMEOUT_MINUTES || 60);
    if (Date.now() - new Date(session.lastActivityAt).getTime() > idleMinutes * 60 * 1000) {
      session.isRevoked = true;
      await session.save().catch(() => {});
      return next(new AppError('Admin session timed out due to inactivity. Please log in again.', 401));
    }

    session.lastActivityAt = new Date();
    await session.save().catch(() => {});
    req.adminSessionId = decoded.sid;
  }

  req.user = user;
  req.userPermissions = await getPermissionsForRole(user.role);
  next();
});

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  // Backward-compatible: super_admin satisfies 'admin' checks
  const effectiveRoles = req.user.role === 'super_admin' ? ['super_admin', 'admin'] : [req.user.role];
  const allowed = roles.some((r) => effectiveRoles.includes(r));
  if (!allowed) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }
  next();
};

export const requirePermission = (...requiredPerms) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (req.user.role === 'super_admin') {
    return next();
  }
  const perms = req.userPermissions || [];
  const hasAll = requiredPerms.every((p) => perms.includes(p));
  if (!hasAll) {
    return next(
      new AppError('Insufficient permissions for this administrative operation.', 403)
    );
  }
  next();
};
