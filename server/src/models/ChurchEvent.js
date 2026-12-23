import mongoose from 'mongoose';

const churchEventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  startsAt: { type: Date, required: true, index: true },
  location: { type: String, required: true, trim: true, maxlength: 300 },
  isNextService: { type: Boolean, default: false, index: true },
  published: { type: Boolean, default: true },
  notificationReport: { type: mongoose.Schema.Types.Mixed },
  notifiedAt: Date,
}, { timestamps: true });

export default mongoose.model('ChurchEvent', churchEventSchema);
