import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'expiry_reminder',
        'renewal',
        'payment',
        'refund',
        'activation',
        'trainer_assigned',
        'security',
        'promotional',
      ],
      default: 'promotional',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    deliveryChannel: {
      type: String,
      enum: ['in_app', 'email', 'both'],
      default: 'in_app',
    },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'sent',
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    dedupeKey: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
