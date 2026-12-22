import crypto from 'node:crypto';
import MemberSession from '../models/MemberSession.js';

export const SESSION_COOKIE = 'pentecost_member';
export const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

export async function requireMember(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
    const session = await MemberSession.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).populate('member');
    if (!session?.member?.active) return res.status(401).json({ message: 'Your session is no longer active.' });
    req.member = session.member;
    req.memberSession = session;
    next();
  } catch (error) { next(error); }
}

export function requireAdmin(req, res, next) {
  if (req.member?.role !== 'admin') return res.status(403).json({ message: 'Administrator access is required.' });
  next();
}
