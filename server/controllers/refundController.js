import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Membership from '../models/Membership.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { recordAuditLog } from '../utils/auditLogger.js';

export const getRefunds = asyncHandler(async (req, res) => {
  const { status = 'all', page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = String(status);

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .populate('user', 'fullName email mobile')
      .populate('initiatedBy', 'fullName email role')
      .populate('payment', 'receiptNumber razorpayOrderId amount')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Refund.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    refunds,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const initiateRefund = asyncHandler(async (req, res, next) => {
  const { amount, reason, confirm, idempotencyKey } = req.body;

  if (confirm !== true) {
    return next(new AppError('Explicit refund confirmation is required.', 400));
  }
  if (!reason || String(reason).trim().length < 5) {
    return next(new AppError('A valid refund reason (min 5 characters) is required.', 400));
  }

  const key =
    String(idempotencyKey || '').trim() ||
    `ref_${req.params.id}_${crypto.randomBytes(6).toString('hex')}`;

  const existingIdemp = await Refund.findOne({ idempotencyKey: key });
  if (existingIdemp) {
    return res.status(200).json({
      success: true,
      message: 'Refund already processed for this idempotency key.',
      refund: existingIdemp,
    });
  }

  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return next(new AppError('Payment not found.', 404));
  }
  if (!['captured', 'refunded'].includes(payment.status) || !payment.razorpayPaymentId) {
    return next(new AppError('Only captured Razorpay payments can be refunded.', 400));
  }

  const refundableBalance = Number(payment.amount) - Number(payment.refundedAmount || 0);
  const refundAmount = amount ? Number(amount) : refundableBalance;

  if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
    return next(new AppError('Invalid refund amount.', 400));
  }
  if (refundAmount > refundableBalance) {
    return next(
      new AppError(
        `Refund amount (₹${refundAmount}) exceeds remaining refundable balance (₹${refundableBalance}).`,
        400
      )
    );
  }

  const razorpay = getRazorpayClient();
  if (!razorpay) {
    return next(new AppError('Razorpay is not configured on the server.', 503));
  }

  const rzpRefund = await razorpay.payments.refund(payment.razorpayPaymentId, {
    amount: Math.round(refundAmount * 100),
    notes: {
      reason: String(reason).trim(),
      adminId: req.user._id.toString(),
      fitzonePaymentId: payment._id.toString(),
    },
  });

  const refundStatus =
    rzpRefund.status === 'processed'
      ? 'processed'
      : rzpRefund.status === 'failed'
      ? 'failed'
      : 'pending';

  const refund = await Refund.create({
    payment: payment._id,
    user: payment.user,
    razorpayPaymentId: payment.razorpayPaymentId,
    razorpayRefundId: rzpRefund.id,
    amount: refundAmount,
    reason: String(reason).trim(),
    status: refundStatus,
    initiatedBy: req.user._id,
    idempotencyKey: key,
  });

  if (refundStatus !== 'failed') {
    payment.refundedAmount = Number(payment.refundedAmount || 0) + refundAmount;
    payment.refundStatus =
      payment.refundedAmount >= payment.amount ? 'full' : 'partial';
    if (payment.refundStatus === 'full') {
      payment.status = 'refunded';
      await Membership.updateMany(
        { payment: payment._id, status: 'active' },
        { $set: { status: 'cancelled' } }
      );
    }
    await payment.save();
  }

  await recordAuditLog({
    req,
    action: 'PAYMENT_REFUND_INITIATED',
    targetType: 'Payment',
    targetId: payment._id,
    reason: String(reason).trim(),
    updatedValues: {
      refundId: refund._id,
      razorpayRefundId: rzpRefund.id,
      amount: refundAmount,
      refundStatus,
    },
  });

  res.status(201).json({
    success: true,
    message: `Refund of ₹${refundAmount} initiated (${refundStatus}).`,
    refund,
    payment,
  });
});

export const reconcilePayment = asyncHandler(async (req, res, next) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return next(new AppError('Payment not found.', 404));
  if (!payment.razorpayPaymentId) {
    return next(new AppError('No Razorpay Payment ID associated with this order yet.', 400));
  }

  const razorpay = getRazorpayClient();
  if (!razorpay) return next(new AppError('Razorpay not configured.', 503));

  const rzpPayment = await razorpay.payments.fetch(payment.razorpayPaymentId);
  const prevStatus = payment.status;

  if (rzpPayment.status === 'captured' && payment.status !== 'refunded') {
    payment.status = 'captured';
    payment.paidAt = payment.paidAt || new Date();
  } else if (rzpPayment.status === 'refunded') {
    payment.status = 'refunded';
    payment.refundStatus = 'full';
    payment.refundedAmount = payment.amount;
  } else if (rzpPayment.status === 'failed') {
    payment.status = 'failed';
  }
  await payment.save();

  await recordAuditLog({
    req,
    action: 'PAYMENT_RECONCILED',
    targetType: 'Payment',
    targetId: payment._id,
    previousValues: { status: prevStatus },
    updatedValues: { status: payment.status, razorpayStatus: rzpPayment.status },
  });

  res.status(200).json({
    success: true,
    message: `Reconciled with Razorpay (${rzpPayment.status}).`,
    payment,
    razorpayStatus: rzpPayment.status,
  });
});
