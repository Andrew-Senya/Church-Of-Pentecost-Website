import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  body: { type: String, required: true, trim: true, maxlength: 3000 },
  level: { type: String, enum: ['general', 'important', 'urgent'], default: 'general' },
  published: { type: Boolean, default: true },
  archivedAt: Date,
  publishedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model('Announcement', announcementSchema);
