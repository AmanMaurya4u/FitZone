import crypto from 'crypto';
import User from '../models/User.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import FitnessLog from '../models/FitnessLog.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { syncExpiredMemberships } from '../utils/membershipHelper.js';
import { getCookieOptions } from '../utils/jwt.js';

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

export const deleteMyAccount = asyncHandler(async (req, res, next) => {
  const { currentPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user || user.isDeleted) {
    return next(new AppError('Account not found.', 404));
  }

  // Protect administrator accounts from accidental self-deletion
  if (user.role === 'admin') {
    return next(
      new AppError('Administrator accounts cannot be self-deleted.', 403)
    );
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Incorrect current password.', 401));
  }

  // Block deletion if a payment is actively pending settlement
  const pendingPayment = await Payment.exists({
    user: user._id,
    status: 'pending',
  });
  if (pendingPayment) {
    return next(
      new AppError(
        'You have a pending payment. Please wait for it to settle before deleting your account.',
        409
      )
    );
  }

  // Cancel any active memberships cleanly while preserving financial history
  await syncExpiredMemberships(user._id);
  await Membership.updateMany(
    { user: user._id, status: 'active' },
    { $set: { status: 'cancelled' } }
  );

  // Delete personal fitness, workout, nutrition, and weight logs
  await FitnessLog.deleteMany({ user: user._id });

  // Anonymize User PII while preserving Payment & Membership audit references
  user.fullName = 'Deleted Member';
  user.email = `deleted_${user._id}_${Date.now()}@deleted.fitzone.local`;
  user.mobile = '0000000000';
  user.password = crypto.randomBytes(32).toString('hex');
  user.gender = '';
  user.fitnessGoal = '';
  user.avatar = '';
  user.dateOfBirth = undefined;
  user.razorpayCustomerId = '';
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.isActive = false;
  user.isDeleted = true;
  user.deletedAt = new Date();

  await user.save({ validateBeforeSave: false });

  // Invalidate authentication session cookie
  res.cookie('fitzone_token', '', {
    ...getCookieOptions(req),
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: 'Your FitZone account has been deleted.',
  });
});
