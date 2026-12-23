import { Router } from 'express';
import mongoose from 'mongoose';
import ChurchContent from '../models/ChurchContent.js';
import PrayerRequest from '../models/PrayerRequest.js';
import Announcement from '../models/Announcement.js';
import { getCurrentScripture } from '../services/scripture.js';
import ChurchEvent from '../models/ChurchEvent.js';

const router = Router();
const fallback = {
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
router.get('/announcements', async (_req, res) => {
  const announcements = mongoose.connection.readyState === 1 ? await Announcement.find({ published: true }).sort({ publishedAt: -1 }).limit(10).lean() : [];
  res.json({ announcements });
});
router.get('/scripture', async (_req, res) => res.json({ scripture: await getCurrentScripture() }));
router.get('/events', async (req, res) => {
  const includePast = req.query.scope === 'all';
  const filter = includePast ? { published: true } : { published: true, startsAt: { $gte: new Date() } };
  const events = mongoose.connection.readyState === 1 ? await ChurchEvent.find(filter).sort({ startsAt: 1 }).limit(includePast ? 100 : 20).lean() : [];
  if (includePast) {
    const now = Date.now();
    events.sort((first, second) => {
      const firstTime = new Date(first.startsAt).getTime();
      const secondTime = new Date(second.startsAt).getTime();
      const firstUpcoming = firstTime >= now;
      const secondUpcoming = secondTime >= now;
      if (firstUpcoming !== secondUpcoming) return firstUpcoming ? -1 : 1;
      return firstUpcoming ? firstTime - secondTime : secondTime - firstTime;
    });
  }
  res.json({ events });
});
router.get('/content', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json(fallback);
  const content = await ChurchContent.findOne({ key: 'public' }).lean();
  if (!content) return res.json(fallback);
  res.json({
    ...content,
    settings: { ...fallback.settings, ...content.settings },
    sermons: content.sermons?.length ? content.sermons : fallback.sermons,
    events: content.events?.length ? content.events : fallback.events,
  });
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
