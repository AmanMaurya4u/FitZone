import User from '../models/User.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Trainer from '../models/Trainer.js';
import Coupon from '../models/Coupon.js';
import Attendance from '../models/Attendance.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { syncExpiredMemberships } from '../utils/membershipHelper.js';
import { recordAuditLog } from '../utils/auditLogger.js';

export const getAdvancedAnalytics = asyncHandler(async (req, res) => {
  await syncExpiredMemberships();

  const { startDate, endDate } = req.query;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);
  const hasRange = Object.keys(dateFilter).length > 0;

  const [
    totalUsers,
    activeUsers,
    blockedUsers,
    deletedAccounts,
    todayRegistrations,
    monthlyRegistrations,
    activeMemberships,
    expiredMemberships,
    upcomingExpirations,
    totalTrainers,
    paymentStatsAgg,
    refundTotalAgg,
    monthlyRevAgg,
    yearlyRevAgg,
    revenueChartAgg,
    regGrowthAgg,
    membershipDistAgg,
    attendanceTrendAgg,
    recentTransactions,
  ] = await Promise.all([
    User.countDocuments({ role: 'user', isDeleted: { $ne: true } }),
    User.countDocuments({ role: 'user', isActive: true, accountStatus: 'active', isDeleted: { $ne: true } }),
    User.countDocuments({ role: 'user', accountStatus: { $in: ['blocked', 'suspended'] }, isDeleted: { $ne: true } }),
    User.countDocuments({ isDeleted: true }),
    User.countDocuments({ role: 'user', createdAt: { $gte: startOfToday }, isDeleted: { $ne: true } }),
    User.countDocuments({ role: 'user', createdAt: { $gte: startOfMonth }, isDeleted: { $ne: true } }),
    Membership.countDocuments({ status: 'active', expiryDate: { $gt: now } }),
    Membership.countDocuments({ status: 'expired' }),
    Membership.countDocuments({ status: 'active', expiryDate: { $gt: now, $lte: inSevenDays } }),
    Trainer.countDocuments({ isActive: true }),
    Payment.aggregate([
      ...(hasRange ? [{ $match: { createdAt: dateFilter } }] : []),
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          amount: { $sum: '$amount' },
        },
      },
    ]),
    Refund.aggregate([
      { $match: { status: { $in: ['processed', 'pending'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { status: { $in: ['captured', 'refunded'] }, paidAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { status: { $in: ['captured', 'refunded'] }, paidAt: { $gte: startOfYear } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      {
        $match: {
          status: { $in: ['captured', 'refunded'] },
          paidAt: hasRange ? dateFilter : { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { year: { $year: '$paidAt' }, month: { $month: '$paidAt' } },
          grossRevenue: { $sum: '$amount' },
          refunded: { $sum: { $ifNull: ['$refundedAmount', 0] } },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'user', createdAt: { $gte: sixMonthsAgo }, isDeleted: { $ne: true } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          registrations: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Membership.aggregate([
      { $match: { status: 'active' } },
      { $lookup: { from: 'membershipplans', localField: 'plan', foreignField: '_id', as: 'planDoc' } },
      { $unwind: { path: '$planDoc', preserveNullAndEmptyArrays: true } },
      { $group: { _id: { $ifNull: ['$planDoc.name', 'Other'] }, count: { $sum: 1 } } },
    ]),
    Attendance.aggregate([
      { $match: { checkInTime: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$checkInTime' } },
          checkIns: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Payment.find()
      .populate('user', 'fullName email mobile')
      .populate('plan', 'name durationMonths price')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const byStatus = Object.fromEntries(paymentStatsAgg.map((p) => [p._id, p]));
  const grossRevenue =
    (byStatus.captured?.amount || 0) + (byStatus.refunded?.amount || 0);
  const refundedTotal = refundTotalAgg[0]?.total || 0;
  const netRevenue = Math.max(0, grossRevenue - refundedTotal);
  const totalPayments = paymentStatsAgg.reduce((sum, s) => sum + s.count, 0);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      activeUsers,
      blockedUsers,
      deletedAccounts,
      todayRegistrations,
      monthlyRegistrations,
      activeMemberships,
      expiredMemberships,
      upcomingExpirations,
      totalTrainers,
      totalPayments,
      successfulPayments: byStatus.captured?.count || 0,
      pendingPayments: (byStatus.pending?.count || 0) + (byStatus.created?.count || 0),
      failedPayments: byStatus.failed?.count || 0,
      refundedPayments: byStatus.refunded?.count || 0,
      totalRevenue: grossRevenue,
      grossRevenue,
      refundedAmount: refundedTotal,
      netRevenue,
      monthlyRevenue: monthlyRevAgg[0]?.total || 0,
      yearlyRevenue: yearlyRevAgg[0]?.total || 0,
    },
    revenueChart: revenueChartAgg.map((item) => ({
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      revenue: item.grossRevenue,
      netRevenue: Math.max(0, item.grossRevenue - item.refunded),
      transactions: item.transactions,
    })),
    registrationChart: regGrowthAgg.map((item) => ({
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      registrations: item.registrations,
    })),
    membershipDistribution: membershipDistAgg.map((d) => ({
      name: d._id,
      value: d.count,
    })),
    attendanceTrend: attendanceTrendAgg.map((a) => ({
      date: a._id,
      checkIns: a.checkIns,
    })),
    recentTransactions,
  });
});

export const updateUserAccountStatus = asyncHandler(async (req, res, next) => {
  const { accountStatus, reason = '' } = req.body;
  if (!['active', 'blocked', 'suspended'].includes(accountStatus)) {
    return next(new AppError('Invalid account status.', 400));
  }

  const target = await User.findById(req.params.id);
  if (!target) return next(new AppError('User not found.', 404));
  if (target.isDeleted) {
    return next(new AppError('Deleted accounts cannot be reactivated.', 400));
  }
  if (target._id.toString() === req.user._id.toString()) {
    return next(new AppError('You cannot modify your own account status.', 400));
  }
  if (target.role === 'super_admin' && req.user.role !== 'super_admin') {
    return next(new AppError('Only a Super Admin can modify another Super Admin.', 403));
  }

  const prevStatus = target.accountStatus;
  target.accountStatus = accountStatus;
  target.isActive = accountStatus === 'active';
  await target.save({ validateBeforeSave: false });

  await recordAuditLog({
    req,
    action: `USER_STATUS_${accountStatus.toUpperCase()}`,
    targetType: 'User',
    targetId: target._id,
    reason,
    previousValues: { accountStatus: prevStatus },
    updatedValues: { accountStatus },
  });

  res.status(200).json({
    success: true,
    message: `User account marked as ${accountStatus}.`,
    user: {
      _id: target._id,
      fullName: target.fullName,
      email: target.email,
      accountStatus: target.accountStatus,
      isActive: target.isActive,
    },
  });
});

export const getUserDetailHistory = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .select('-password -twoFactorSecretEncrypted -twoFactorRecoveryHashes')
    .populate('assignedTrainer', 'name specialty')
    .lean();
  if (!user) return next(new AppError('User not found.', 404));

  const [memberships, payments, attendance] = await Promise.all([
    Membership.find({ user: user._id }).populate('plan', 'name price durationMonths').sort({ createdAt: -1 }).lean(),
    Payment.find({ user: user._id }).populate('plan', 'name').sort({ createdAt: -1 }).lean(),
    Attendance.find({ user: user._id }).sort({ checkInTime: -1 }).limit(30).lean(),
  ]);

  res.status(200).json({
    success: true,
    user: user.isDeleted ? { _id: user._id, fullName: 'Deleted Member', isDeleted: true, deletedAt: user.deletedAt } : user,
    memberships,
    payments,
    attendance,
  });
});

export const extendMembership = asyncHandler(async (req, res, next) => {
  const { extraDays, reason } = req.body;
  const days = Number(extraDays);
  if (!Number.isFinite(days) || days < 1 || days > 365) {
    return next(new AppError('Extension days must be between 1 and 365.', 400));
  }
  if (!reason || String(reason).trim().length < 4) {
    return next(new AppError('A mandatory reason is required to extend membership.', 400));
  }

  const membership = await Membership.findById(req.params.id);
  if (!membership) return next(new AppError('Membership not found.', 404));

  const prevExpiry = membership.expiryDate;
  const base = new Date(membership.expiryDate) > new Date() ? new Date(membership.expiryDate) : new Date();
  base.setDate(base.getDate() + days);
  membership.expiryDate = base;
  membership.status = 'active';
  await membership.save();

  await recordAuditLog({
    req,
    action: 'MEMBERSHIP_EXTENDED',
    targetType: 'Membership',
    targetId: membership._id,
    reason: String(reason).trim(),
    previousValues: { expiryDate: prevExpiry },
    updatedValues: { expiryDate: membership.expiryDate, extraDays: days },
  });

  res.status(200).json({
    success: true,
    message: `Membership extended by ${days} day(s).`,
    membership,
  });
});

export const createPlan = asyncHandler(async (req, res) => {
  const { name, slug, durationMonths, durationDays, price, description, features, isRecommended } = req.body;
  const plan = await MembershipPlan.create({
    name,
    slug: (slug || name).toLowerCase().replace(/\s+/g, '-'),
    durationMonths: Number(durationMonths),
    durationDays: Number(durationDays || Number(durationMonths) * 30),
    price: Number(price),
    description,
    features: Array.isArray(features) ? features : [],
    isRecommended: Boolean(isRecommended),
  });

  await recordAuditLog({
    req,
    action: 'PLAN_CREATED',
    targetType: 'MembershipPlan',
    targetId: plan._id,
    updatedValues: { name: plan.name, price: plan.price },
  });

  res.status(201).json({ success: true, plan });
});

// --- Coupons CRUD ---
export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  await recordAuditLog({
    req,
    action: 'COUPON_CREATED',
    targetType: 'Coupon',
    targetId: coupon._id,
    updatedValues: { code: coupon.code, discountValue: coupon.discountValue },
  });
  res.status(201).json({ success: true, coupon });
});

export const updateCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) return next(new AppError('Coupon not found.', 404));
  await recordAuditLog({
    req,
    action: 'COUPON_UPDATED',
    targetType: 'Coupon',
    targetId: coupon._id,
    updatedValues: req.body,
  });
  res.status(200).json({ success: true, coupon });
});

export const deleteCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return next(new AppError('Coupon not found.', 404));
  await recordAuditLog({
    req,
    action: 'COUPON_DELETED',
    targetType: 'Coupon',
    targetId: coupon._id,
  });
  res.status(200).json({ success: true, message: 'Coupon deleted.' });
});
