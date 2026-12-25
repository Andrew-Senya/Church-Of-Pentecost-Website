import { Router } from 'express';
import mongoose from 'mongoose';
import ChurchContent, { defaultCalendarPage, defaultSermonsPage } from '../models/ChurchContent.js';
import PrayerRequest from '../models/PrayerRequest.js';
import Announcement from '../models/Announcement.js';
import { getCurrentScripture } from '../services/scripture.js';
import ChurchEvent from '../models/ChurchEvent.js';
import MemberInquiry, { readInquiry } from '../models/MemberInquiry.js';
import { buildChurchCalendar } from '../services/churchCalendar.js';

const router = Router();
const fallback = {
  sermonsPage: defaultSermonsPage,
  settings: { serviceName: 'Next worship service', serviceTime: 'Schedule to be confirmed', location: 'Pentecost Junction, Feyiase, Ashanti Region, Ghana' },
  sermons: [
    { category: 'Faith', title: 'Living With Purpose', preacher: 'Ministry Team', scripture: 'Ephesians 2:10', date: 'Latest message' },
    { category: 'Discipleship', title: 'Rooted and Growing', preacher: 'Ministry Team', scripture: 'Colossians 2:7', date: 'Featured message' },
    { category: 'Community', title: 'Better Together', preacher: 'Ministry Team', scripture: 'Hebrews 10:24–25', date: 'From the archive' },
  ],
  events: [
    { day: '—', month: 'TBC', title: 'Sunday Worship Experience', time: 'Time to be confirmed', location: 'Feyiase English Assembly' },
    { day: '—', month: 'TBC', title: 'Prayer & Word Gathering', time: 'Time to be confirmed', location: 'Details coming soon' },
    { day: '—', month: 'TBC', title: 'Community Fellowship', time: 'Time to be confirmed', location: 'Details coming soon' },
  ],
};

router.get('/health', (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 }));
router.get('/live', async (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Live service status is temporarily unavailable.' });
  }
  try {
    const content = await ChurchContent.findOne({ key: 'public' }).select('liveService').lean();
    const service = content?.liveService;
    if (!service?.isLive) return res.json({ isLive: false });
    const { title, streamUrl, embedUrl, startedAt } = service;
    return res.json({ isLive: true, title, streamUrl, embedUrl, startedAt });
  } catch (error) {
    next(error);
  }
});
router.get('/announcements', async (_req, res) => {
  const announcements = mongoose.connection.readyState === 1 ? await Announcement.find({ published: true }).sort({ publishedAt: -1 }).limit(10).lean() : [];
  res.json({ announcements });
});
router.get('/scripture', async (_req, res) => res.json({ scripture: await getCurrentScripture() }));
router.get('/events', async (req, res, next) => {
  try {
    const connected = mongoose.connection.readyState === 1;
    if (req.query.scope !== 'all') {
      const events = connected
        ? await ChurchEvent.find({ published: true, startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }).limit(20).lean()
        : [];
      return res.json({ events });
    }

    res.set('Cache-Control', 'no-store');
    if (!connected) return res.status(503).json({ message: 'The church calendar is temporarily unavailable.' });

    const [events, content] = await Promise.all([
      ChurchEvent.find({ published: true }).select('title description startsAt location isNextService').lean(),
      ChurchContent.findOne({ key: 'public' }).select('settings calendarPage').lean(),
    ]);
    const settings = { ...fallback.settings, ...content?.settings };
    return res.json({
      events: buildChurchCalendar(events, settings),
      calendarPage: { ...defaultCalendarPage, ...content?.calendarPage },
    });
  } catch (error) {
    next(error);
  }
});
router.get('/content', async (_req, res, next) => {
  res.set('Cache-Control', 'no-cache');
  try {
    if (mongoose.connection.readyState !== 1) return res.json(fallback);
    const content = await ChurchContent.findOne({ key: 'public' }).select('-liveService').lean();
    if (!content) return res.json(fallback);
    return res.json({
      ...content,
      settings: { ...fallback.settings, ...content.settings },
      sermonsPage: { ...defaultSermonsPage, ...content.sermonsPage },
      sermons: content.sermons?.length
        ? content.sermons.map(({ download, ...sermon }) => ({ ...sermon, downloadName: download?.publicId ? download.filename : undefined }))
        : fallback.sermons,
      events: content.events?.length ? content.events : fallback.events,
    });
  } catch (error) {
    next(error);
  }
});
router.post('/contact', async (req, res, next) => {
  // The hidden website field catches automated submissions without adding a step for visitors.
  if (req.body?.website) return res.status(201).json({ message: 'Your message was sent to the church team.' });

  const { subject, message, error } = readInquiry(req.body);
  if (error) return res.status(400).json({ message: error });
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!name || name.length > 120) return res.status(400).json({ message: 'Enter your name using up to 120 characters.' });
  if (email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email so the church team can reply.' });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Messages are temporarily unavailable. Please try again shortly.' });
  }

  try {
    await MemberInquiry.create({ visitor: { name, email }, subject, message });
    return res.status(201).json({ message: 'Your message was sent to the church team.' });
  } catch (error) {
    next(error);
  }
});

router.post('/prayer', async (req, res) => {
  const { name, email = '', message, private: privateRequest = false } = req.body || {};
  if (!name?.trim() || !message?.trim()) return res.status(400).json({ message: 'Name and prayer request are required.' });
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Prayer requests are temporarily unavailable while the database is being configured.' });
  await PrayerRequest.create({ name, email, message, private: Boolean(privateRequest) });
  res.status(201).json({ message: 'Prayer request received.' });
});
router.post('/payments/initialize', async (req, res) => {
  const { email, amount, category } = req.body || {};
  if (!process.env.PAYSTACK_SECRET_KEY) return res.status(503).json({ message: 'Online giving is awaiting church Paystack configuration.' });
  if (category === 'Tithe') return res.status(403).json({ message: 'Tithe payments are available to registered members only. Please sign in or create an account.' });
  if (!['Offering', 'Welfare'].includes(category)) return res.status(400).json({ message: 'Please select Offering or Welfare contribution.' });
  if (!email || !Number(amount) || Number(amount) <= 0) return res.status(400).json({ message: 'A valid email and amount are required.' });
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, amount: Math.round(Number(amount) * 100), metadata: { category } }),
  });
  const result = await response.json();
  res.status(response.ok ? 200 : 502).json(result);
});

export default router;
