import mongoose from 'mongoose';

const gallerySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Strength Zone', 'Cardio Studio', 'Functional Arena', 'CrossFit', 'Recovery', 'Community'],
      default: 'Strength Zone',
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    caption: {
      type: String,
      trim: true,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

gallerySchema.index({ category: 1, createdAt: -1 });

const Gallery = mongoose.model('Gallery', gallerySchema);
export default Gallery;
