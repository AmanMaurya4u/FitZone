import User from '../models/User.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import Trainer from '../models/Trainer.js';
import Gallery from '../models/Gallery.js';
import Enquiry from '../models/Enquiry.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { syncExpiredMemberships } from '../utils/membershipHelper.js';

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  await syncExpiredMemberships();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalUsers,
    activeMemberships,
    expiredMemberships,
    totalPayments,
    totalRevenueAgg,
    monthlyRevenueAgg,
    monthlyChartAgg,
    recentTransactions,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Membership.countDocuments({ status: 'active', expiryDate: { $gt: now } }),
    Membership.countDocuments({ status: 'expired' }),
    Payment.countDocuments(),
    Payment.aggregate([
      { $match: { status: 'captured' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'captured', paidAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'captured', paidAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$paidAt' },
            month: { $month: '$paidAt' },
          },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Payment.find()
      .populate('user', 'fullName email mobile')
      .populate('plan', 'name durationMonths price')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const revenueChart = monthlyChartAgg.map((item) => ({
    month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
    revenue: item.revenue,
    transactions: item.count,
  }));

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      activeMemberships,
      expiredMemberships,
      totalPayments,
      totalRevenue: totalRevenueAgg[0]?.total || 0,
      monthlyRevenue: monthlyRevenueAgg[0]?.total || 0,
    },
    revenueChart,
    recentTransactions,
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search = '', role, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { fullName: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
      { mobile: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (user._id.toString() === req.user._id.toString()) {
    return next(new AppError('You cannot deactivate your own admin account.', 400));
  }
  user.isActive = !user.isActive;
  await user.save();
  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user,
  });
});

export const getAdminMemberships = asyncHandler(async (req, res) => {
  await syncExpiredMemberships();
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [memberships, total] = await Promise.all([
    Membership.find(filter)
      .populate('user', 'fullName email mobile')
      .populate('plan', 'name durationMonths price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Membership.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    memberships,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getAdminPayments = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('user', 'fullName email mobile')
      .populate('plan', 'name durationMonths price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    payments,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const updatePlan = asyncHandler(async (req, res, next) => {
  const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!plan) return next(new AppError('Plan not found', 404));
  res.status(200).json({ success: true, plan });
});

// Trainers CRUD
export const createTrainer = asyncHandler(async (req, res) => {
  const trainer = await Trainer.create(req.body);
  res.status(201).json({ success: true, trainer });
});

export const deleteTrainer = asyncHandler(async (req, res, next) => {
  const trainer = await Trainer.findByIdAndDelete(req.params.id);
  if (!trainer) return next(new AppError('Trainer not found', 404));
  res.status(200).json({ success: true, message: 'Trainer removed.' });
});

// Gallery CRUD
export const createGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.create(req.body);
  res.status(201).json({ success: true, item });
});

export const deleteGalleryItem = asyncHandler(async (req, res, next) => {
  const item = await Gallery.findByIdAndDelete(req.params.id);
  if (!item) return next(new AppError('Gallery item not found', 404));
  res.status(200).json({ success: true, message: 'Gallery item removed.' });
});

// Enquiries management
export const getAdminEnquiries = asyncHandler(async (req, res) => {
  const enquiries = await Enquiry.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, enquiries });
});

export const updateEnquiryStatus = asyncHandler(async (req, res, next) => {
  const enquiry = await Enquiry.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, adminNotes: req.body.adminNotes },
    { new: true, runValidators: true }
  );
  if (!enquiry) return next(new AppError('Enquiry not found', 404));
  res.status(200).json({ success: true, enquiry });
});
