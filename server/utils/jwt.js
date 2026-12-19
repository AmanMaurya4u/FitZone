import jwt from 'jsonwebtoken';

export const signToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: userId }, secret, {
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

export const sendAuthCookie = (res, user, statusCode = 200, message = 'Success') => {
  const token = signToken(user._id);
  const cookieDays = Number(process.env.COOKIE_EXPIRE_DAYS || 7);

  res.cookie('fitzone_token', token, {
    ...getCookieOptions(res.req),
    maxAge: cookieDays * 24 * 60 * 60 * 1000,
  });

  const safeUser = {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    gender: user.gender,
    fitnessGoal: user.fitnessGoal,
    avatar: user.avatar,
    createdAt: user.createdAt,
  };

  res.status(statusCode).json({
    success: true,
    message,
    user: safeUser,
  });
};
