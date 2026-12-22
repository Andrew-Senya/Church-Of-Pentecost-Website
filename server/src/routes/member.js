import { Router } from 'express';
import MemberMessage from '../models/MemberMessage.js';
import Contribution from '../models/Contribution.js';
import { requireMember } from '../middleware/auth.js';
import MemberInquiry from '../models/MemberInquiry.js';

const router = Router();
router.use(requireMember);

router.get('/messages', async (req, res) => {
  const messages = await MemberMessage.find({ published: true, $or: [{ recipients: { $size: 0 } }, { recipients: req.member._id }] }).sort({ publishedAt: -1 }).limit(50).lean();
  if (messages.length) return res.json({ messages });
  res.json({ messages: [{ _id: 'welcome', title: `Welcome to the Pentecost family, ${req.member.fullName.split(' ')[0]}!`, body: 'Church messages, ministry notices and encouragement will appear here when they are published.', category: 'general', publishedAt: req.member.createdAt }] });
});

router.get('/contributions', async (req, res) => {
  const contributions = await Contribution.find({ member: req.member._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ contributions });
});

router.get('/inquiries', async (req, res) => {
  const inquiries = await MemberInquiry.find({ member: req.member._id }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ inquiries });
});

router.post('/inquiries', async (req, res) => {
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  if (!subject || !message) return res.status(400).json({ message: 'Subject and message are required.' });
  const inquiry = await MemberInquiry.create({ member: req.member._id, subject, message });
  res.status(201).json({ inquiry });
});

router.post('/payments/initialize', async (req, res) => {
  const amount = Number(req.body?.amount);
  const category = String(req.body?.category || '');
  if (!['Tithe', 'Offering', 'Welfare'].includes(category) || !Number.isFinite(amount) || amount < 1) return res.status(400).json({ message: 'Choose a giving type and enter a valid amount.' });
  if (!process.env.PAYSTACK_SECRET_KEY) return res.status(503).json({ message: 'Online giving is not configured.' });
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: req.member.email, amount: Math.round(amount * 100), callback_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/member`, metadata: { memberId: req.member.id, category } }),
  });
  const result = await response.json();
  if (!response.ok || !result.status) return res.status(502).json({ message: result.message || 'Unable to start secure checkout.' });
  await Contribution.create({ member: req.member._id, category, amount, reference: result.data.reference });
  res.json(result);
});

router.get('/payments/verify/:reference', async (req, res) => {
  const contribution = await Contribution.findOne({ reference: req.params.reference, member: req.member._id });
  if (!contribution) return res.status(404).json({ message: 'Contribution record was not found.' });
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(req.params.reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } });
  const result = await response.json();
  if (!response.ok || !result.status) return res.status(502).json({ message: result.message || 'Unable to verify this payment.' });
  contribution.status = result.data.status === 'success' ? 'success' : 'failed';
  await contribution.save();
  res.json({ contribution });
});

export default router;
