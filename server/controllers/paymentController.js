import crypto from 'crypto';
import MembershipPlan from '../models/MembershipPlan.js';
import Payment from '../models/Payment.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import Coupon from '../models/Coupon.js';
import Refund from '../models/Refund.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { activateMembershipForPayment } from '../utils/membershipHelper.js';
import { streamPaymentReceiptPDF } from '../utils/receiptGenerator.js';
import { normalizeIndianMobile } from '../utils/phone.js';

const generateReceiptNumber = () =>
  `FZ-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

export const computeCouponDiscount = async (couponCode, originalPrice) => {
  if (!couponCode) return { discountAmount: 0, coupon: null };
  const code = String(couponCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) throw new AppError('Invalid or inactive coupon code.', 400);
  if (new Date(coupon.expiresAt) <= new Date()) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usageLimit > 0 && coupon.usedCount + (coupon.reservedCount || 0) >= coupon.usageLimit) {
    throw new AppError('Coupon usage limit has been reached.', 409);
  }
  if (originalPrice < (coupon.minOrderAmount || 0)) {
    throw new AppError(`Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`, 400);
  }

  let discount =
    coupon.discountType === 'percentage'
      ? Math.round((originalPrice * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue);

  if (coupon.discountType === 'percentage' && coupon.maxDiscountAmount > 0) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  discount = Math.min(discount, Math.max(0, originalPrice - 1));
  return { discountAmount: discount, coupon };
};

export const reserveCouponSlot = async (couponCode) => {
  if (!couponCode) return false;
  const code = String(couponCode).trim().toUpperCase();
  const reserved = await Coupon.findOneAndUpdate(
    {
      code,
      isActive: true,
      expiresAt: { $gt: new Date() },
      $expr: {
        $or: [
          { $eq: ['$usageLimit', 0] },
          {
            $lt: [
              { $add: ['$usedCount', { $ifNull: ['$reservedCount', 0] }] },
              '$usageLimit',
            ],
          },
        ],
      },
    },
    { $inc: { reservedCount: 1 } },
    { new: true }
  );
  if (!reserved) {
    throw new AppError('Coupon usage limit has been reached.', 409);
  }
  return true;
};

export const settleCouponOnCapture = async (payment) => {
  if (!payment?.couponCode) return false;
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, couponSettled: { $ne: true } },
    { $set: { couponSettled: true, couponReserved: false } },
    { new: true }
  );
  if (!claimed) return false;

  if (payment.couponReserved) {
    await Coupon.updateOne(
      { code: payment.couponCode, reservedCount: { $gt: 0 } },
      { $inc: { usedCount: 1, reservedCount: -1 } }
    );
  } else {
    await Coupon.updateOne(
      { code: payment.couponCode },
      { $inc: { usedCount: 1 } }
    );
  }
  return true;
};

export const releaseCouponReservation = async (payment) => {
  if (!payment?.couponCode || !payment.couponReserved) return false;
  const released = await Payment.findOneAndUpdate(
    { _id: payment._id, couponReserved: true, couponSettled: { $ne: true } },
    { $set: { couponReserved: false, couponSettled: true } },
    { new: true }
  );
  if (!released) return false;

  await Coupon.updateOne(
    { code: payment.couponCode, reservedCount: { $gt: 0 } },
    { $inc: { reservedCount: -1 } }
  );
  return true;
};

export const createOrder = asyncHandler(async (req, res, next) => {
  const { planId, couponCode } = req.body;
  if (!planId) {
    return next(new AppError('Membership plan ID is required.', 400));
  }

  const plan = await MembershipPlan.findById(planId);
  if (!plan || !plan.isActive) {
    return next(new AppError('Selected membership plan is not available.', 404));
  }

  const { discountAmount, coupon } = await computeCouponDiscount(couponCode, plan.price);
  const finalAmount = Math.max(1, plan.price - discountAmount);

  const razorpay = getRazorpayClient();
  if (!razorpay) {
    return next(
      new AppError(
        'Razorpay Test Mode credentials are not configured on the server. See docs/CONFIGURATION_GUIDE.md.',
        503
      )
    );
  }

  const currentUser = await User.findById(req.user._id);
  if (!currentUser) {
    return next(new AppError('Authenticated user not found.', 401));
  }

  const normalizedContact = normalizeIndianMobile(currentUser.mobile);
  let razorpayCustomerId = currentUser.razorpayCustomerId || '';

  if (!razorpayCustomerId) {
    try {
      const customer = await razorpay.customers.create({
        name: currentUser.fullName,
        email: currentUser.email,
        contact: normalizedContact,
        fail_existing: '0',
        notes: {
          fitzoneUserId: currentUser._id.toString(),
        },
      });
      if (customer?.id) {
        razorpayCustomerId = customer.id;
        currentUser.razorpayCustomerId = customer.id;
        await currentUser.save({ validateBeforeSave: false });
      }
    } catch (custErr) {
      console.warn(`[Razorpay] Customer creation skipped: ${custErr.message}`);
    }
  }

  const receiptNumber = generateReceiptNumber();
  const amountInPaise = Math.round(finalAmount * 100);

  let couponReserved = false;
  if (coupon) {
    couponReserved = await reserveCouponSlot(coupon.code);
  }

  let order;
  try {
    order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptNumber,
      payment_capture: 1,
      notes: {
        userId: currentUser._id.toString(),
        planId: plan._id.toString(),
        planName: plan.name,
        ...(coupon && { couponCode: coupon.code }),
      },
    });
  } catch (err) {
    if (couponReserved && coupon) {
      await Coupon.updateOne(
        { code: coupon.code, reservedCount: { $gt: 0 } },
        { $inc: { reservedCount: -1 } }
      ).catch(() => {});
    }
    throw err;
  }

  const payment = await Payment.create({
    user: currentUser._id,
    plan: plan._id,
    razorpayOrderId: order.id,
    amount: finalAmount,
    originalAmount: plan.price,
    discountAmount,
    couponCode: coupon ? coupon.code : '',
    couponReserved,
    currency: 'INR',
    status: 'created',
    receiptNumber,
  });

  res.status(201).json({
    success: true,
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: receiptNumber,
    },
    paymentId: payment._id,
    keyId: process.env.RAZORPAY_KEY_ID,
    customer: {
      id: razorpayCustomerId,
      name: currentUser.fullName,
      email: currentUser.email,
      contact: normalizedContact,
    },
    plan: {
      _id: plan._id,
      name: plan.name,
      durationMonths: plan.durationMonths,
      price: plan.price,
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res, next) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return next(new AppError('Missing Razorpay payment verification parameters.', 400));
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const razorpay = getRazorpayClient();
  if (!keySecret || !razorpay) {
    return next(new AppError('Razorpay is not configured on the server.', 503));
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) {
    return next(new AppError('Payment order not found.', 404));
  }

  if (payment.user.toString() !== req.user._id.toString()) {
    return next(new AppError('Unauthorized payment verification attempt.', 403));
  }

  // Idempotency: if already captured & activated, return existing state
  if (payment.status === 'captured' && payment.membershipActivated) {
    const existingMembership = await Membership.findOne({ payment: payment._id }).populate('plan');
    return res.status(200).json({
      success: true,
      message: 'Payment already verified and membership active.',
      payment,
      membership: existingMembership,
    });
  }

  // 1. Verify HMAC SHA256 signature (timing-safe)
  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const sigBufA = Buffer.from(generatedSignature, 'utf8');
  const sigBufB = Buffer.from(String(razorpay_signature), 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    payment.status = 'failed';
    payment.failureReason = 'Invalid payment signature';
    await payment.save();
    return next(new AppError('Payment signature verification failed.', 400));
  }

  // 2. Fetch payment directly from Razorpay API to confirm captured status and amount
  const rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
  const expectedPaise = Math.round(payment.amount * 100);

  if (rzpPayment.order_id !== razorpay_order_id) {
    return next(new AppError('Order ID mismatch with Razorpay record.', 400));
  }

  if (rzpPayment.amount !== expectedPaise || rzpPayment.currency !== 'INR') {
    return next(new AppError('Payment amount mismatch detected.', 400));
  }

  if (rzpPayment.status !== 'captured') {
    payment.status = rzpPayment.status === 'failed' ? 'failed' : 'pending';
    payment.razorpayPaymentId = razorpay_payment_id;
    await payment.save();
    return res.status(202).json({
      success: false,
      status: payment.status,
      message: `Payment is currently ${payment.status}.`,
      payment,
    });
  }

  // 3. Prevent duplicate razorpayPaymentId usage
  const duplicatePayment = await Payment.findOne({
    razorpayPaymentId: razorpay_payment_id,
    _id: { $ne: payment._id },
  });
  if (duplicatePayment) {
    return next(new AppError('Duplicate Razorpay payment ID detected.', 409));
  }

  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.status = 'captured';
  payment.method = rzpPayment.method || 'razorpay';
  payment.paidAt = new Date();
  await payment.save();

  await settleCouponOnCapture(payment);

  const plan = await MembershipPlan.findById(payment.plan);
  if (!plan) {
    return next(new AppError('Associated membership plan not found.', 404));
  }

  const membership = await activateMembershipForPayment({
    userId: req.user._id,
    plan,
    payment,
  });

  res.status(200).json({
    success: true,
    message: 'Payment verified and membership activated!',
    payment,
    membership,
  });
});

export const markPaymentFailed = asyncHandler(async (req, res, next) => {
  const { razorpay_order_id, reason } = req.body;
  const payment = await Payment.findOne({
    razorpayOrderId: razorpay_order_id,
    user: req.user._id,
  });

  if (!payment) return next(new AppError('Payment record not found.', 404));

  if (payment.status !== 'captured') {
    payment.status = 'failed';
    payment.failureReason = reason || 'Payment cancelled or failed by user';
    await payment.save();
    await releaseCouponReservation(payment);
  }

  res.status(200).json({ success: true, payment });
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  if (!webhookSecret || !signature) {
    return res.status(400).json({ success: false, message: 'Webhook signature missing.' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.body) // raw Buffer
    .digest('hex');

  const whBufA = Buffer.from(expectedSignature, 'utf8');
  const whBufB = Buffer.from(String(signature), 'utf8');
  if (whBufA.length !== whBufB.length || !crypto.timingSafeEqual(whBufA, whBufB)) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
  }

  const event = JSON.parse(req.body.toString('utf8'));
  const entity = event?.payload?.payment?.entity;
  const refundEntity = event?.payload?.refund?.entity;

  if (refundEntity?.id && (event.event === 'refund.processed' || event.event === 'refund.failed')) {
    const newStatus = event.event === 'refund.processed' ? 'processed' : 'failed';
    await Refund.updateOne({ razorpayRefundId: refundEntity.id }, { $set: { status: newStatus } });
  }

  if (entity?.order_id) {
    const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
    if (payment) {
      if (event.event === 'payment.captured' && !payment.membershipActivated) {
        payment.razorpayPaymentId = entity.id;
        payment.status = 'captured';
        payment.method = entity.method || 'razorpay';
        payment.paidAt = new Date();
        await payment.save();

        await settleCouponOnCapture(payment);

        const plan = await MembershipPlan.findById(payment.plan);
        if (plan) {
          await activateMembershipForPayment({
            userId: payment.user,
            plan,
            payment,
          });
        }
      } else if (event.event === 'payment.failed' && payment.status !== 'captured') {
        payment.status = 'failed';
        payment.failureReason = entity.error_description || 'Webhook reported payment failure';
        await payment.save();
        await releaseCouponReservation(payment);
      }
    }
  }

  res.status(200).json({ received: true });
});

export const downloadReceipt = asyncHandler(async (req, res, next) => {
  const payment = await Payment.findById(req.params.id)
    .populate('user', 'fullName email mobile')
    .populate('plan', 'name durationMonths price');

  if (!payment) return next(new AppError('Payment not found.', 404));

  const isOwner = payment.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('Unauthorized to download this receipt.', 403));
  }

  if (payment.status !== 'captured') {
    return next(new AppError('Receipt is only available for captured payments.', 400));
  }

  const membership = await Membership.findOne({ payment: payment._id });

  streamPaymentReceiptPDF(res, {
    payment,
    user: payment.user,
    plan: payment.plan,
    membership,
  });
});
