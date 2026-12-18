import User from '../models/User.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { syncExpiredMemberships } from '../utils/membershipHelper.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  await syncExpiredMemberships(req.user._id);

  const memberships = await Membership.find({ user: req.user._id })
    .populate('plan', 'name slug durationMonths price features')
    .sort({ expiryDate: -1 });

  const activeMembership =
    memberships.find((m) => m.status === 'active' && new Date(m.expiryDate) > new Date()) ||
    null;

  const payments = await Payment.find({ user: req.user._id })
    .populate('plan', 'name durationMonths price')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    user: req.user,
    activeMembership,
    membershipHistory: memberships,
    payments,
  });
});

export const updateProfile = asyncHandler(async (req, res, next) => {
  const { fullName, mobile, gender, fitnessGoal, dateOfBirth } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) return next(new AppError('User not found', 404));

  if (fullName !== undefined) user.fullName = String(fullName).trim();
  if (mobile !== undefined) user.mobile = String(mobile).trim();
  if (gender !== undefined) user.gender = String(gender);
  if (fitnessGoal !== undefined) user.fitnessGoal = String(fitnessGoal).trim();
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth || undefined;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      gender: user.gender,
      fitnessGoal: user.fitnessGoal,
      dateOfBirth: user.dateOfBirth,
      createdAt: user.createdAt,
    },
  });
});

export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) return next(new AppError('User not found', 404));

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 400));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});
