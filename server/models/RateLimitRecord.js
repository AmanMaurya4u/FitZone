import mongoose from 'mongoose';

const rateLimitRecordSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  totalHits: {
    type: Number,
    default: 0,
  },
  resetTime: {
    type: Date,
    required: true,
    index: { expires: 0 }, // MongoDB TTL index automatically purges expired windows
  },
});

const RateLimitRecord = mongoose.model('RateLimitRecord', rateLimitRecordSchema);
export default RateLimitRecord;
