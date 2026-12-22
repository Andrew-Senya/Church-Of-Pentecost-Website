import mongoose from 'mongoose';

const prayerRequestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, trim: true, lowercase: true, maxlength: 200 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  private: { type: Boolean, default: false },
  status: { type: String, enum: ['new', 'accepted', 'praying', 'followed-up'], default: 'new' },
  acceptedAt: { type: Date },
  acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Member' },
}, { timestamps: true });

export default mongoose.model('PrayerRequest', prayerRequestSchema);
