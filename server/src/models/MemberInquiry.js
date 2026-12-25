import mongoose from 'mongoose';

const visitorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
}, { _id: false });

const memberInquirySchema = new mongoose.Schema({
  member: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required() { return !this.visitor; },
    index: true,
  },
  visitor: { type: visitorSchema, required() { return !this.member; } },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['new', 'read', 'resolved'], default: 'new' },
}, { timestamps: true });

export function readInquiry(body) {
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!subject || !message) return { error: 'Subject and message are required.' };
  if (subject.length > 180 || message.length > 5000) {
    return { error: 'Enter a subject up to 180 characters and a message up to 5,000 characters.' };
  }
  return { subject, message };
}

export default mongoose.model('MemberInquiry', memberInquirySchema);
