import mongoose from 'mongoose';
import MembershipPlan from '../models/MembershipPlan.js';
import Trainer from '../models/Trainer.js';
import Gallery from '../models/Gallery.js';
import Enquiry from '../models/Enquiry.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { computeCouponDiscount } from './paymentController.js';

export const getMembershipPlans = asyncHandler(async (req, res) => {
  const plans = await MembershipPlan.find({ isActive: true }).sort({
    displayOrder: 1,
    price: 1,
  });
  res.status(200).json({ success: true, plans });
});

export const getPlanById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = mongoose.isValidObjectId(id)
    ? await MembershipPlan.findById(id)
    : await MembershipPlan.findOne({ slug: id.toLowerCase() });

  if (!plan || !plan.isActive) {
    return res.status(404).json({ success: false, message: 'Membership plan not found.' });
  }
  res.status(200).json({ success: true, plan });
});

export const getTrainers = asyncHandler(async (req, res) => {
  const trainers = await Trainer.find({ isActive: true }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, trainers });
});

export const getGallery = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category && category !== 'All') {
    filter.category = category;
  }
  const items = await Gallery.find(filter).sort({ isFeatured: -1, createdAt: -1 });
  res.status(200).json({ success: true, items });
});

export const createEnquiry = asyncHandler(async (req, res) => {
  const { name, email, mobile, subject, message } = req.body;
  const enquiry = await Enquiry.create({
    name,
    email,
    mobile,
    subject: subject || 'General Enquiry',
    message,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out! Our team will contact you shortly.',
    enquiry,
  });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { planId, couponCode } = req.body;
  const plan = await MembershipPlan.findById(planId);
  if (!plan || !plan.isActive) {
    return res.status(404).json({ success: false, message: 'Membership plan not found.' });
  }
  const { discountAmount, coupon } = await computeCouponDiscount(couponCode, plan.price);
  res.status(200).json({
    success: true,
    originalAmount: plan.price,
    discountAmount,
    finalAmount: Math.max(1, plan.price - discountAmount),
    couponCode: coupon?.code || '',
  });
});
