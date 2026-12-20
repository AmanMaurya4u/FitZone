import mongoose from 'mongoose';

const refundSchema = new mongoose.Schema(
  {
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    razorpayPaymentId: {
      type: String,
      required: true,
      trim: true,
    },
    razorpayRefundId: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },
    amount: {
      type: Number, // in INR
      required: true,
      min: 1,
    },
    reason: {
      type: String,
      required: [true, 'Refund reason is required'],
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending',
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

refundSchema.index({ payment: 1, createdAt: -1 });
refundSchema.index({ status: 1, createdAt: -1 });

const Refund = mongoose.model('Refund', refundSchema);
export default Refund;
