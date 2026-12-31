import { Router } from 'express';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import MemberMessage from '../models/MemberMessage.js';
import Contribution from '../models/Contribution.js';
import { requireMember } from '../middleware/auth.js';
import MemberInquiry, { readInquiry } from '../models/MemberInquiry.js';
import ChurchContent from '../models/ChurchContent.js';
import { cloudinaryConfigured, sermonDownloadUrl } from '../config/cloudinary.js';
import { clientOrigin } from '../config/siteUrl.js';

const router = Router();
router.use(requireMember);

router.get('/sermons/:id/download', async (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid sermon ID.' });

  let download;
  try {
    const content = await ChurchContent.findOne(
      { key: 'public', 'sermons._id': id },
      { 'sermons.$': 1 },
    ).lean();
    download = content?.sermons?.[0]?.download;
  } catch (error) {
    return next(error);
  }
  if (!download?.publicId) return res.status(404).json({ message: 'No downloadable file is attached to this sermon.' });
  if (!cloudinaryConfigured()) return res.status(503).json({ message: 'Sermon downloads are temporarily unavailable.' });
  if (res.destroyed) return;

  const controller = new AbortController();
  const abort = () => controller.abort();
  res.once('close', abort);
  try {
    const upstream = await fetch(sermonDownloadUrl(download), {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]),
    });
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel();
      return res.status(502).json({ message: 'The sermon file could not be retrieved. Please try again.' });
    }
    res.attachment(download.filename || 'sermon');
    res.type('application/octet-stream');
    res.set('X-Content-Type-Options', 'nosniff');
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch {
    if (res.destroyed) return;
    if (res.headersSent) return res.destroy();
    res.removeHeader('Content-Disposition');
    return res.status(502).json({ message: 'The sermon file could not be retrieved. Please try again.' });
  } finally {
    res.removeListener('close', abort);
  }
});

router.get('/messages', async (req, res) => {
  const messages = await MemberMessage.find({ published: true, $or: [{ recipients: { $size: 0 } }, { recipients: req.member._id }] }).sort({ publishedAt: -1 }).limit(50).lean();
  if (messages.length) return res.json({ messages });
  res.json({ messages: [{ _id: 'welcome', title: `Welcome to the Pentecost family, ${req.member.fullName.split(' ')[0]}!`, body: 'Church messages, ministry notices and encouragement will appear here when they are published.', category: 'general', publishedAt: req.member.createdAt }] });
});

router.get('/contributions', async (req, res) => {
  const payments = await Contribution.find({ member: req.member._id, status: 'success' })
    .sort({ createdAt: -1 }).limit(50).lean();
  const seen = new Set();
  const contributions = payments.filter(({ reference }) => {
    if (!reference) return true;
    if (seen.has(reference)) return false;
    seen.add(reference);
    return true;
  });
  res.json({ contributions });
});

router.get('/inquiries', async (req, res) => {
  const inquiries = await MemberInquiry.find({ member: req.member._id }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ inquiries });
});

router.post('/inquiries', async (req, res, next) => {
  const { subject, message, error } = readInquiry(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const inquiry = await MemberInquiry.create({ member: req.member._id, subject, message });
    return res.status(201).json({ inquiry });
  } catch (error) {
    next(error);
  }
});

router.post('/payments/initialize', async (req, res) => {
  const amount = Number(req.body?.amount);
  const category = String(req.body?.category || '');
  if (!['Tithe', 'Offering', 'Welfare'].includes(category) || !Number.isFinite(amount) || amount < 1) return res.status(400).json({ message: 'Choose a giving type and enter a valid amount.' });
  if (!process.env.PAYSTACK_SECRET_KEY) return res.status(503).json({ message: 'Online giving is not configured.' });
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: req.member.email, amount: Math.round(amount * 100), callback_url: `${clientOrigin()}/member`, metadata: { memberId: req.member.id, category } }),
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
