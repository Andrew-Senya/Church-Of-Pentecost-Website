import mongoose from 'mongoose';

const contributionSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
  category: { type: String, enum: ['Tithe', 'Offering', 'Welfare'], required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'GHS' },
  reference: { type: String, unique: true, sparse: true },
  archivedAt: Date,
  status: { type: String, enum: ['initialized', 'success', 'failed'], default: 'initialized' },
}, { timestamps: true });

export default mongoose.model('Contribution', contributionSchema);
