import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { recordAuditLog } from '../utils/auditLogger.js';

export const getAdminTrainers = asyncHandler(async (req, res) => {
  const trainers = await Trainer.find()
    .populate('appointments.member', 'fullName email')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, trainers });
});

export const updateTrainer = asyncHandler(async (req, res, next) => {
  const trainer = await Trainer.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!trainer) return next(new AppError('Trainer not found.', 404));

  await recordAuditLog({
    req,
    action: 'TRAINER_UPDATED',
    targetType: 'Trainer',
    targetId: trainer._id,
    updatedValues: req.body,
  });

  res.status(200).json({ success: true, trainer });
});

export const toggleTrainerStatus = asyncHandler(async (req, res, next) => {
  const trainer = await Trainer.findById(req.params.id);
  if (!trainer) return next(new AppError('Trainer not found.', 404));
  trainer.isActive = !trainer.isActive;
  await trainer.save();

  await recordAuditLog({
    req,
    action: trainer.isActive ? 'TRAINER_ACTIVATED' : 'TRAINER_DEACTIVATED',
    targetType: 'Trainer',
    targetId: trainer._id,
  });

  res.status(200).json({
    success: true,
    message: `Trainer ${trainer.isActive ? 'activated' : 'deactivated'}.`,
    trainer,
  });
});

export const assignTrainerToMember = asyncHandler(async (req, res, next) => {
  const { memberId } = req.body;
  const [trainer, member] = await Promise.all([
    Trainer.findById(req.params.id),
    User.findById(memberId),
  ]);

  if (!trainer || !trainer.isActive) {
    return next(new AppError('Active trainer not found.', 404));
  }
  if (!member || member.isDeleted) {
    return next(new AppError('Member not found.', 404));
  }

  member.assignedTrainer = trainer._id;
  await member.save({ validateBeforeSave: false });

  await Notification.create({
    user: member._id,
    type: 'trainer_assigned',
    title: 'Trainer Assigned',
    message: `${trainer.name} (${trainer.specialty}) has been assigned as your FitZone coach.`,
    deliveryChannel: 'in_app',
    deliveryStatus: 'sent',
  });

  await recordAuditLog({
    req,
    action: 'TRAINER_ASSIGNED',
    targetType: 'User',
    targetId: member._id,
    updatedValues: { trainerId: trainer._id, trainerName: trainer.name },
  });

  res.status(200).json({
    success: true,
    message: `${trainer.name} assigned to ${member.fullName}.`,
  });
});

export const getAssignedMembers = asyncHandler(async (req, res) => {
  const members = await User.find({
    assignedTrainer: req.params.id,
    isDeleted: { $ne: true },
  })
    .select('fullName email mobile fitnessGoal accountStatus')
    .lean();
  res.status(200).json({ success: true, members });
});

export const scheduleTrainerAppointment = asyncHandler(async (req, res, next) => {
  const { memberId, scheduledAt, topic } = req.body;
  const trainer = await Trainer.findById(req.params.id);
  if (!trainer) return next(new AppError('Trainer not found.', 404));

  trainer.appointments.push({
    member: memberId,
    scheduledAt: new Date(scheduledAt),
    topic: String(topic || 'Personal Training').trim(),
    status: 'scheduled',
  });
  await trainer.save();

  res.status(201).json({
    success: true,
    message: 'Appointment scheduled.',
    trainer,
  });
});
