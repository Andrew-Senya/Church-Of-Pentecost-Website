import mongoose from 'mongoose';

const notificationLogSchema = new mongoose.Schema({
  kind: { type: String, enum: ['announcement', 'news', 'event', 'pastoral', 'live'], required: true },
  subject: { type: String, required: true },
  email: { type: mongoose.Schema.Types.Mixed },
  sms: { type: mongoose.Schema.Types.Mixed },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Member' },
}, { timestamps: true });

export default mongoose.model('NotificationLog', notificationLogSchema);
