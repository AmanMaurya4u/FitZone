import { validationResult } from 'express-validator';
import { AppError } from './errorMiddleware.js';

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstMsg = errors.array()[0]?.msg || 'Validation failed';
    return next(new AppError(firstMsg, 400));
  }
  next();
};
