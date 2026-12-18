import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
      unique: true, // Guarantees one membership activation per payment
    },
    startDate: {
      type: Date,
      required: true,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
    isRenewal: {
      type: Boolean,
      default: false,
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

membershipSchema.index({ user: 1, status: 1, expiryDate: -1 });
membershipSchema.index({ expiryDate: 1 });

membershipSchema.virtual('remainingDays').get(function () {
  const now = new Date();
  const diffMs = new Date(this.expiryDate).getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
});

membershipSchema.virtual('totalDays').get(function () {
  const diffMs =
    new Date(this.expiryDate).getTime() - new Date(this.startDate).getTime();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
});

membershipSchema.virtual('isExpiringSoon').get(function () {
  return this.status === 'active' && this.remainingDays > 0 && this.remainingDays <= 7;
});

const Membership = mongoose.model('Membership', membershipSchema);
export default Membership;
