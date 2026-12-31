import mongoose from 'mongoose';

const memberMessageSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  body: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: ['general', 'pastoral', 'event', 'urgent'], default: 'general' },
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Member' }],
  published: { type: Boolean, default: true },
  archivedAt: Date,
  publishedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model('MemberMessage', memberMessageSchema);
