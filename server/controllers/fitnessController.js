import FitnessLog from '../models/FitnessLog.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';

export const getFitnessLogs = asyncHandler(async (req, res) => {
  const { type } = req.query;
  const filter = { user: req.user._id };
  if (type && ['workout', 'meal', 'weight'].includes(String(type))) {
    filter.type = String(type);
  }

  const logs = await FitnessLog.find(filter).sort({ loggedAt: -1 }).limit(100).lean();
  res.status(200).json({ success: true, logs });
});

export const createFitnessLog = asyncHandler(async (req, res, next) => {
  const {
    type,
    title,
    mealType,
    calories,
    protein,
    carbs,
    fats,
    weightKg,
    durationMinutes,
  } = req.body;

  if (!['workout', 'meal', 'weight'].includes(type)) {
    return next(new AppError('Invalid fitness log type.', 400));
  }

  const log = await FitnessLog.create({
    user: req.user._id,
    type,
    title: title ? String(title).trim() : '',
    mealType: mealType ? String(mealType) : '',
    calories: Number(calories || 0),
    protein: Number(protein || 0),
    carbs: Number(carbs || 0),
    fats: Number(fats || 0),
    ...(weightKg !== undefined && { weightKg: Number(weightKg) }),
    durationMinutes: Number(durationMinutes || 0),
  });

  res.status(201).json({ success: true, log });
});

export const deleteFitnessLog = asyncHandler(async (req, res, next) => {
  const log = await FitnessLog.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!log) {
    return next(new AppError('Fitness log not found.', 404));
  }

  res.status(200).json({ success: true, message: 'Log removed.' });
});
