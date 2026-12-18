import mongoose from 'mongoose';

const trainerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Trainer name is required'],
      trim: true,
    },
    specialty: {
      type: String,
      required: [true, 'Specialty is required'],
      trim: true,
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
    },
    bio: {
      type: String,
      required: true,
      trim: true,
    },
    certifications: [
      {
        type: String,
        trim: true,
      },
    ],
    imageUrl: {
      type: String,
      required: true,
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

trainerSchema.index({ isActive: 1, createdAt: -1 });

const Trainer = mongoose.model('Trainer', trainerSchema);
export default Trainer;
