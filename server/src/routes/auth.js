import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Member from '../models/Member.js';
import MemberSession from '../models/MemberSession.js';
import { hashToken, requireMember, SESSION_COOKIE } from '../middleware/auth.js';

const router = Router();
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 24 * 30, path: '/' };
const publicMember = member => ({ id: member.id, fullName: member.fullName, email: member.email, phone: member.phone, role: member.role });

async function createSession(member, res) {
  const token = crypto.randomBytes(32).toString('hex');
  await MemberSession.create({ member: member._id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + cookieOptions.maxAge) });
  res.cookie(SESSION_COOKIE, token, cookieOptions);
}

router.post('/register', async (req, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const password = String(req.body?.password || '');
  if (fullName.length < 2) return res.status(400).json({ message: 'Please enter your full name.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });
  if (!phone) return res.status(400).json({ message: 'A phone number is required for church SMS notifications.' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  if (await Member.exists({ email })) return res.status(409).json({ message: 'An account already exists for this email.' });
  const member = await Member.create({ fullName, email, phone, passwordHash: await bcrypt.hash(password, 12) });
  await createSession(member, res);
  res.status(201).json({ member: publicMember(member) });
});

router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const member = await Member.findOne({ email }).select('+passwordHash');
  if (!member || !member.active || !(await bcrypt.compare(password, member.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
  await MemberSession.deleteMany({ member: member._id, expiresAt: { $lte: new Date() } });
  await createSession(member, res);
  res.json({ member: publicMember(member) });
});

router.get('/me', async (req, res, next) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) return res.json({ member: null });
    const session = await MemberSession.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).populate('member');
    if (!session?.member?.active) {
      res.clearCookie(SESSION_COOKIE, { ...cookieOptions, maxAge: undefined });
      return res.json({ member: null });
    }
    res.json({ member: publicMember(session.member) });
  } catch (error) { next(error); }
});
router.post('/logout', requireMember, async (req, res) => {
  await req.memberSession.deleteOne();
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Signed out.' });
});

export default router;
