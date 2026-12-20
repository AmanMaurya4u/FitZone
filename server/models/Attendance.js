import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    checkInTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    checkOutTime: {
      type: Date,
      default: null,
    },
    method: {
      type: String,
      enum: ['qr', 'manual'],
      default: 'qr',
    },
    qrNonce: {
      type: String,
      sparse: true,
      unique: true, // Prevents QR replay attacks
      trim: true,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ user: 1, checkInTime: -1 });
attendanceSchema.index({ checkInTime: -1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
