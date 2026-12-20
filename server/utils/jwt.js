import jwt from 'jsonwebtoken';
import { getPermissionsForRole } from './rbac.js';

export const signToken = (userId, extraClaims = {}) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: userId, ...extraClaims }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const getCookieOptions = (req) => {
  const isHttps =
    process.env.NODE_ENV === 'production' ||
    Boolean(req?.secure) ||
    req?.headers?.['x-forwarded-proto'] === 'https';

  const sameSite = process.env.COOKIE_SAME_SITE || 'lax';

  return {
    httpOnly: true,
    secure: sameSite === 'none' ? true : isHttps,
    sameSite,
    path: '/',
  };
};

export const sendAuthCookie = async (
  res,
  user,
  statusCode = 200,
  message = 'Success',
  tokenClaims = {}
) => {
  const token = signToken(user._id, tokenClaims);
  const cookieDays = Number(process.env.COOKIE_EXPIRE_DAYS || 7);

  res.cookie('fitzone_token', token, {
    ...getCookieOptions(res.req),
    maxAge: cookieDays * 24 * 60 * 60 * 1000,
  });

  const permissions = await getPermissionsForRole(user.role);

  const safeUser = {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    permissions,
    accountStatus: user.accountStatus || (user.isActive ? 'active' : 'blocked'),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    gender: user.gender,
    fitnessGoal: user.fitnessGoal,
    avatar: user.avatar,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };

  res.status(statusCode).json({
    success: true,
    message,
    user: safeUser,
  });
};
