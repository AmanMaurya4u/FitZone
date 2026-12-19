import mongoose from 'mongoose';

const fitnessLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['workout', 'meal', 'weight'],
      required: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack', ''],
      default: '',
    },
    calories: { type: Number, min: 0, default: 0 },
    protein: { type: Number, min: 0, default: 0 },
    carbs: { type: Number, min: 0, default: 0 },
    fats: { type: Number, min: 0, default: 0 },
    weightKg: { type: Number, min: 20, max: 350 },
    durationMinutes: { type: Number, min: 0, default: 0 },
    loggedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

fitnessLogSchema.index({ user: 1, type: 1, loggedAt: -1 });

const FitnessLog = mongoose.model('FitnessLog', fitnessLogSchema);
export default FitnessLog;
