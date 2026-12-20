import crypto from 'crypto';
import QRCode from 'qrcode';
import Attendance from '../models/Attendance.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { syncExpiredMemberships } from '../utils/membershipHelper.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const getQrSecret = () =>
  process.env.QR_SIGNING_SECRET || process.env.JWT_SECRET || 'fitzone-qr-dev-secret';

export const signAttendanceQrPayload = (userId, ttlSeconds = 120) => {
  const payload = {
    uid: String(userId),
    nonce: crypto.randomBytes(10).toString('hex'),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getQrSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
};

export const verifyAttendanceQrToken = (token) => {
  const [encoded, sig] = String(token || '').split('.');
  if (!encoded || !sig) {
    throw new AppError('Invalid QR code format.', 400);
  }
  const expectedSig = crypto
    .createHmac('sha256', getQrSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    throw new AppError('Invalid QR code signature.', 400);
  }

  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  if (!payload.uid || !payload.nonce || !payload.exp) {
    throw new AppError('Malformed QR code payload.', 400);
  }
  if (payload.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError('QR code has expired. Please refresh your pass.', 400);
  }
  return payload;
};

export const generateMemberQrPass = asyncHandler(async (req, res, next) => {
  await syncExpiredMemberships(req.user._id);
  const activeMembership = await Membership.findOne({
    user: req.user._id,
    status: 'active',
    expiryDate: { $gt: new Date() },
  });

  if (!activeMembership) {
    return next(
      new AppError('An active FitZone membership is required to generate an entry QR pass.', 403)
    );
  }

  const qrToken = signAttendanceQrPayload(req.user._id, 120);
  const qrCodeDataUrl = await QRCode.toDataURL(qrToken);

  res.status(200).json({
    success: true,
    qrToken,
    qrCodeDataUrl,
    expiresInSeconds: 120,
  });
});

export const getMyAttendanceHistory = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ user: req.user._id })
    .sort({ checkInTime: -1 })
    .limit(50)
    .lean();
  res.status(200).json({ success: true, records });
});

export const verifyQrCheckIn = asyncHandler(async (req, res, next) => {
  const { qrToken } = req.body;
  if (!qrToken) return next(new AppError('QR token is required.', 400));

  const payload = verifyAttendanceQrToken(qrToken);

  // Replay protection
  const reused = await Attendance.exists({ qrNonce: payload.nonce });
  if (reused) {
    return next(new AppError('This QR code has already been used.', 409));
  }

  const member = await User.findById(payload.uid).select('fullName email isActive isDeleted');
  if (!member || member.isDeleted || !member.isActive) {
    return next(new AppError('Member account is inactive or not found.', 403));
  }

  await syncExpiredMemberships(member._id);
  const activeMembership = await Membership.findOne({
    user: member._id,
    status: 'active',
    expiryDate: { $gt: new Date() },
  });
  if (!activeMembership) {
    return next(new AppError('Member does not have an active membership.', 403));
  }

  const openSession = await Attendance.findOne({
    user: member._id,
    checkOutTime: null,
  });
  if (openSession) {
    return next(new AppError('Member is already checked in. Please check out first.', 409));
  }

  const record = await Attendance.create({
    user: member._id,
    checkInTime: new Date(),
    method: 'qr',
    qrNonce: payload.nonce,
    markedBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: `${member.fullName} checked in successfully.`,
    record,
  });
});

export const manualAttendanceEntry = asyncHandler(async (req, res, next) => {
  const { userId, action = 'check-in', notes = '' } = req.body;
  const member = await User.findById(userId).select('fullName isActive isDeleted');
  if (!member || member.isDeleted || !member.isActive) {
    return next(new AppError('Member not found or inactive.', 404));
  }

  if (action === 'check-out') {
    const open = await Attendance.findOne({ user: member._id, checkOutTime: null }).sort({
      checkInTime: -1,
    });
    if (!open) return next(new AppError('No open check-in found for this member.', 404));
    open.checkOutTime = new Date();
    if (notes) open.notes = String(notes).trim();
    await open.save();

    await recordAuditLog({
      req,
      action: 'ATTENDANCE_MANUAL_CHECKOUT',
      targetType: 'Attendance',
      targetId: open._id,
      reason: notes || 'Manual checkout',
    });

    return res.status(200).json({ success: true, message: `${member.fullName} checked out.`, record: open });
  }

  const openSession = await Attendance.findOne({ user: member._id, checkOutTime: null });
  if (openSession) {
    return next(new AppError('Member is already checked in.', 409));
  }

  const record = await Attendance.create({
    user: member._id,
    checkInTime: new Date(),
    method: 'manual',
    markedBy: req.user._id,
    notes: String(notes || '').trim(),
  });

  await recordAuditLog({
    req,
    action: 'ATTENDANCE_MANUAL_CHECKIN',
    targetType: 'Attendance',
    targetId: record._id,
    reason: notes || 'Manual check-in',
  });

  res.status(201).json({ success: true, message: `${member.fullName} checked in manually.`, record });
});

export const checkOutAttendanceById = asyncHandler(async (req, res, next) => {
  const record = await Attendance.findById(req.params.id);
  if (!record) return next(new AppError('Attendance record not found.', 404));
  if (record.checkOutTime) return next(new AppError('Already checked out.', 400));

  record.checkOutTime = new Date();
  await record.save();

  res.status(200).json({ success: true, message: 'Checked out.', record });
});

export const getAttendanceRecords = asyncHandler(async (req, res) => {
  const { presentOnly, date, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (presentOnly === 'true') {
    filter.checkOutTime = null;
  }
  if (date) {
    const start = new Date(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filter.checkInTime = { $gte: start, $lt: end };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [records, total, currentlyPresent] = await Promise.all([
    Attendance.find(filter)
      .populate('user', 'fullName email mobile')
      .populate('markedBy', 'fullName role')
      .sort({ checkInTime: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Attendance.countDocuments(filter),
    Attendance.countDocuments({ checkOutTime: null }),
  ]);

  res.status(200).json({
    success: true,
    records,
    currentlyPresent,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});
