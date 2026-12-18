import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from './errorMiddleware.js';
import { getDBStatus } from '../config/db.js';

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
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    return next(new AppError('User belonging to this token no longer exists.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Contact support.', 403));
  }

  req.user = user;
  next();
});

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new AppError('You do not have permission to perform this action.', 403)
    );
  }
  next();
};
