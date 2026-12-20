import PDFDocument from 'pdfkit';
import WebsiteContent from '../models/WebsiteContent.js';
import Notification from '../models/Notification.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Attendance from '../models/Attendance.js';
import Coupon from '../models/Coupon.js';
import AuditLog from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const stripTags = (val) => String(val ?? '').replace(/<[^>]*>?/gm, '').trim();
const sanitizeUrl = (url) => {
  const s = String(url ?? '').trim();
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : '';
};

export const getPublicContent = asyncHandler(async (req, res) => {
  let content = await WebsiteContent.findOne({ key: 'main' }).lean();
  if (!content) {
    content = await WebsiteContent.create({ key: 'main' });
  }
  res.status(200).json({ success: true, content });
});

export const updateWebsiteContent = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const update = {};

  for (const field of [
    'heroBadge',
    'heroTitle',
    'heroSubtitle',
    'announcementText',
    'promoBannerText',
    'address',
    'phone',
    'email',
    'openingHours',
    'footerDescription',
  ]) {
    if (body[field] !== undefined) update[field] = stripTags(body[field]);
  }

  if (body.announcementActive !== undefined) {
    update.announcementActive = Boolean(body.announcementActive);
  }
  if (body.promoBannerActive !== undefined) {
    update.promoBannerActive = Boolean(body.promoBannerActive);
  }
  if (body.socialLinks) {
    update.socialLinks = {
      github: sanitizeUrl(body.socialLinks.github),
      linkedin: sanitizeUrl(body.socialLinks.linkedin),
      twitter: sanitizeUrl(body.socialLinks.twitter),
    };
  }
  if (Array.isArray(body.faqs)) {
    update.faqs = body.faqs.map((f) => ({ q: stripTags(f.q), a: stripTags(f.a) }));
  }
  if (Array.isArray(body.testimonials)) {
    update.testimonials = body.testimonials.map((t) => ({
      name: stripTags(t.name),
      role: stripTags(t.role),
      quote: stripTags(t.quote),
      rating: Math.min(5, Math.max(1, Number(t.rating) || 5)),
    }));
  }

  const prev = await WebsiteContent.findOne({ key: 'main' }).lean();
  const content = await WebsiteContent.findOneAndUpdate(
    { key: 'main' },
    { $set: update },
    { upsert: true, new: true }
  );

  await recordAuditLog({
    req,
    action: 'WEBSITE_CMS_UPDATED',
    targetType: 'WebsiteContent',
    targetId: 'main',
    previousValues: prev ? { heroTitle: prev.heroTitle, address: prev.address } : null,
    updatedValues: { heroTitle: content.heroTitle, address: content.address },
  });

  res.status(200).json({ success: true, message: 'Website content updated.', content });
});

// --- Notifications ---
export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.status(200).json({ success: true, notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res, next) => {
  const note = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!note) return next(new AppError('Notification not found.', 404));
  res.status(200).json({ success: true, notification: note });
});

export const getAdminNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find()
    .populate('user', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.status(200).json({ success: true, notifications });
});

export const sendAdminNotification = asyncHandler(async (req, res, next) => {
  const { userId, type = 'promotional', title, message } = req.body;
  if (!title || !message) {
    return next(new AppError('Title and message are required.', 400));
  }

  let targets = [];
  if (userId === 'all') {
    const filter = { role: 'user', isActive: true, isDeleted: { $ne: true } };
    if (type === 'promotional') {
      filter['notificationPreferences.promotional'] = { $ne: false };
    }
    targets = await User.find(filter).select('_id').lean();
  } else {
    const u = await User.findById(userId).select('_id notificationPreferences').lean();
    if (!u) return next(new AppError('Target user not found.', 404));
    if (type === 'promotional' && u.notificationPreferences?.promotional === false) {
      return next(new AppError('User opted out of promotional notifications.', 400));
    }
    targets = [u];
  }

  const docs = targets.map((t) => ({
    user: t._id,
    type,
    title: stripTags(title),
    message: stripTags(message),
    deliveryChannel: 'in_app',
    deliveryStatus: 'sent',
  }));

  if (docs.length > 0) {
    await Notification.insertMany(docs);
  }

  res.status(201).json({
    success: true,
    message: `Notification sent to ${docs.length} member(s).`,
    count: docs.length,
  });
});

export const triggerExpiryReminders = asyncHandler(async (req, res) => {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const expiring = await Membership.find({
    status: 'active',
    expiryDate: { $gt: now, $lte: inSevenDays },
  })
    .populate('plan', 'name')
    .lean();

  let sent = 0;
  for (const m of expiring) {
    const dedupeKey = `expiry_${m._id}_${new Date(m.expiryDate).toISOString().slice(0, 10)}`;
    const exists = await Notification.exists({ dedupeKey });
    if (exists) continue;
    await Notification.create({
      user: m.user,
      type: 'expiry_reminder',
      title: 'Membership Expiring Soon',
      message: `Your ${m.plan?.name || 'FitZone'} membership expires on ${new Date(
        m.expiryDate
      ).toLocaleDateString('en-IN')}. Renew now to avoid interruption.`,
      dedupeKey,
      deliveryChannel: 'in_app',
      deliveryStatus: 'sent',
    });
    sent += 1;
  }

  res.status(200).json({
    success: true,
    message: `Dispatched ${sent} expiry reminder(s).`,
    sent,
  });
});

// --- Reports & Safe Exports (CSV / Excel-safe / PDF) ---
const neutralizeCsvFormula = (val) => {
  const s = String(val ?? '').replace(/"/g, '""');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe}"`;
};

export const exportAdminReport = asyncHandler(async (req, res, next) => {
  const { type = 'payments', format = 'csv', startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);
  const createdQuery = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};

  let rows = [];
  if (type === 'users') {
    const docs = await User.find({ isDeleted: { $ne: true }, ...createdQuery })
      .select('fullName email mobile role accountStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    rows = docs.map((d) => ({
      Name: d.fullName,
      Email: d.email,
      Mobile: d.mobile,
      Role: d.role,
      Status: d.accountStatus,
      Joined: new Date(d.createdAt).toISOString().slice(0, 10),
    }));
  } else if (type === 'memberships') {
    const docs = await Membership.find(createdQuery)
      .populate('user', 'fullName email')
      .populate('plan', 'name price')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    rows = docs.map((d) => ({
      Member: d.user?.fullName || 'N/A',
      Plan: d.plan?.name || 'N/A',
      Status: d.status,
      StartDate: new Date(d.startDate).toISOString().slice(0, 10),
      ExpiryDate: new Date(d.expiryDate).toISOString().slice(0, 10),
    }));
  } else if (type === 'refunds') {
    const docs = await Refund.find(createdQuery)
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    rows = docs.map((d) => ({
      RefundId: d.razorpayRefundId || d._id,
      Member: d.user?.fullName || 'N/A',
      AmountINR: d.amount,
      Status: d.status,
      Reason: d.reason,
    }));
  } else if (type === 'attendance') {
    const docs = await Attendance.find(createdQuery)
      .populate('user', 'fullName email')
      .sort({ checkInTime: -1 })
      .limit(1000)
      .lean();
    rows = docs.map((d) => ({
      Member: d.user?.fullName || 'N/A',
      Method: d.method,
      CheckIn: new Date(d.checkInTime).toISOString(),
      CheckOut: d.checkOutTime ? new Date(d.checkOutTime).toISOString() : 'Present',
    }));
  } else if (type === 'coupons') {
    const docs = await Coupon.find().sort({ createdAt: -1 }).limit(500).lean();
    rows = docs.map((d) => ({
      Code: d.code,
      Type: d.discountType,
      Value: d.discountValue,
      Used: d.usedCount,
      Limit: d.usageLimit || 'Unlimited',
      Active: d.isActive,
    }));
  } else if (type === 'audit') {
    const docs = await AuditLog.find(createdQuery).sort({ createdAt: -1 }).limit(1000).lean();
    rows = docs.map((d) => ({
      Time: new Date(d.createdAt).toISOString(),
      Actor: d.actorEmail,
      Role: d.actorRole,
      Action: d.action,
      Target: `${d.targetType}:${d.targetId}`,
      Status: d.status,
    }));
  } else {
    const docs = await Payment.find(createdQuery)
      .populate('user', 'fullName email')
      .populate('plan', 'name')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    rows = docs.map((d) => ({
      Receipt: d.receiptNumber,
      PaymentId: d.razorpayPaymentId || 'N/A',
      Member: d.user?.fullName || 'N/A',
      Plan: d.plan?.name || 'N/A',
      AmountINR: d.amount,
      RefundedINR: d.refundedAmount || 0,
      Status: d.status,
    }));
  }

  if (format === 'pdf') {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="fitzone-${type}-report.pdf"`);
    doc.pipe(res);
    doc.fontSize(18).font('Helvetica-Bold').text(`FITZONE — ${type.toUpperCase()} REPORT`);
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown();
    rows.slice(0, 120).forEach((r, idx) => {
      doc.fontSize(9).text(`${idx + 1}. ${Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(' | ')}`);
    });
    doc.end();
    return;
  }

  if (!rows.length) {
    return next(new AppError('No records found for the selected report.', 404));
  }

  const headers = Object.keys(rows[0]).map(neutralizeCsvFormula).join(',');
  const body = rows
    .map((r) => Object.values(r).map(neutralizeCsvFormula).join(','))
    .join('\n');

  const ext = format === 'excel' ? 'xls.csv' : 'csv';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="fitzone-${type}-report.${ext}"`);
  res.status(200).send(`\uFEFF${headers}\n${body}`);
});
