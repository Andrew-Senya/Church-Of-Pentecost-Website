import { Router } from 'express';
import multer from 'multer';
import { requireAdmin, requireMember } from '../middleware/auth.js';
import ChurchContent, { defaultCalendarPage, defaultSermonsPage } from '../models/ChurchContent.js';
import Member from '../models/Member.js';
import MemberMessage from '../models/MemberMessage.js';
import MemberInquiry from '../models/MemberInquiry.js';
import PrayerRequest from '../models/PrayerRequest.js';
import Announcement from '../models/Announcement.js';
import ChurchEvent from '../models/ChurchEvent.js';
import NotificationLog from '../models/NotificationLog.js';
import { broadcastToMembers, notifyMember } from '../services/memberNotifications.js';
import cloudinary, { cloudinaryConfigured, sermonThumbnail, uploadSermon } from '../config/cloudinary.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 }, fileFilter: (_req, file, done) => done(null, file.mimetype.startsWith('video/')) });
router.use(requireMember, requireAdmin);

router.get('/overview', async (_req, res) => {
  const [content, memberCount, unreadMessages, inquiries, prayers, notifications, announcements, events, deliveryLogs] = await Promise.all([
    ChurchContent.findOne({ key: 'public' }).lean(), Member.countDocuments({ active: true }), MemberInquiry.countDocuments({ status: 'new' }),
    MemberInquiry.find().populate('member', 'fullName email phone').sort({ createdAt: -1 }).limit(100).lean(),
    PrayerRequest.find().sort({ createdAt: -1 }).limit(50).lean(), MemberMessage.find().sort({ publishedAt: -1 }).limit(30).lean(), Announcement.find().sort({ publishedAt: -1 }).limit(30).lean(),
    ChurchEvent.find({ published: true }).lean(), NotificationLog.find().sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const now = Date.now();
  events.sort((first, second) => {
    const firstTime = new Date(first.startsAt).getTime();
    const secondTime = new Date(second.startsAt).getTime();
    const firstUpcoming = firstTime >= now;
    const secondUpcoming = secondTime >= now;
    if (firstUpcoming !== secondUpcoming) return firstUpcoming ? -1 : 1;
    return firstUpcoming ? firstTime - secondTime : secondTime - firstTime;
  });
  const calendarPage = { ...defaultCalendarPage, ...content?.calendarPage };
  const sermonsPage = { ...defaultSermonsPage, ...content?.sermonsPage };
  res.json({ content: content || { settings: {}, sermons: [] }, calendarPage, sermonsPage, stats: { members: memberCount, unreadMessages }, inquiries, prayers, notifications, announcements, events, deliveryLogs });
});

const updatePageText = field => async (req, res, next) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const introduction = typeof req.body?.introduction === 'string' ? req.body.introduction.trim() : '';
  if (!title || title.length > 100 || !introduction || introduction.length > 500) {
    return res.status(400).json({ message: 'Enter a heading of up to 100 characters and an introduction of up to 500 characters.' });
  }

  try {
    const page = { title, introduction };
    await ChurchContent.updateOne(
      { key: 'public' },
      { $set: { [field]: page } },
      { upsert: true, runValidators: true },
    );
    return res.json({ [field]: page });
  } catch (error) {
    next(error);
  }
};

router.put('/calendar-page', updatePageText('calendarPage'));
router.put('/sermons-page', updatePageText('sermonsPage'));

router.put('/service', async (req, res) => {
  const serviceName = String(req.body?.serviceName || '').trim();
  const startsAtInput = String(req.body?.serviceStartsAt || '');
  const serviceStartsAt = new Date(/Z$|[+-]\d{2}:\d{2}$/.test(startsAtInput) ? startsAtInput : `${startsAtInput}Z`);
  const location = String(req.body?.location || '').trim();
  if (!serviceName || Number.isNaN(serviceStartsAt.getTime()) || !location) return res.status(400).json({ message: 'Service name, date, time and location are required.' });
  const serviceTime = new Intl.DateTimeFormat('en-GH', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Accra' }).format(serviceStartsAt);
  const content = await ChurchContent.findOneAndUpdate({ key: 'public' }, { $set: { settings: { serviceName, serviceTime, serviceStartsAt, location } } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  const event = await ChurchEvent.findOneAndUpdate(
    { isNextService: true },
    { title: serviceName, description: 'Join us for our next worship service at Pentecost Feyiase English Assembly.', startsAt: serviceStartsAt, location, published: true, isNextService: true },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
  );
  const message = `Join us for ${serviceName}.\nDate and time: ${serviceTime}\nLocation: ${location}`;
  await MemberMessage.create({ title: `Next worship service: ${serviceName}`, body: message, category: 'event', recipients: [], published: true, publishedAt: new Date() });
  const delivery = await broadcastToMembers({ subject: `Next worship service: ${serviceName}`, message, kind: 'event', createdBy: req.member._id });
  event.notificationReport = delivery;
  event.notifiedAt = new Date();
  await event.save();
  res.json({ settings: content.settings, event, delivery });
});

router.post('/notifications', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const body = String(req.body?.body || '').trim();
  const category = String(req.body?.category || 'general');
  if (!title || !body) return res.status(400).json({ message: 'Notification title and message are required.' });
  const notification = await MemberMessage.create({ title, body, category, recipients: [], published: true, publishedAt: new Date() });
  const announcement = await Announcement.create({ title, body, level: category === 'urgent' ? 'urgent' : category === 'event' ? 'important' : 'general', published: true, publishedAt: new Date() });
  const delivery = await broadcastToMembers({ subject: title, message: body, kind: category === 'event' ? 'event' : 'announcement', createdBy: req.member._id });
  res.status(201).json({ notification, announcement, delivery });
});

router.post('/events', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  const location = String(req.body?.location || '').trim();
  const startsAtInput = String(req.body?.startsAt || '');
  const startsAt = new Date(/Z$|[+-]\d{2}:\d{2}$/.test(startsAtInput) ? startsAtInput : `${startsAtInput}Z`);
  if (!title || !description || !location || Number.isNaN(startsAt.getTime())) return res.status(400).json({ message: 'Event title, details, date, time and location are required.' });
  const formatted = new Intl.DateTimeFormat('en-GH', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Accra' }).format(startsAt);
  const message = `${description}\nDate and time: ${formatted}\nLocation: ${location}`;
  const event = await ChurchEvent.create({ title, description, startsAt, location, published: true });
  await MemberMessage.create({ title: `Upcoming event: ${title}`, body: message, category: 'event', recipients: [], published: true, publishedAt: new Date() });
  const delivery = await broadcastToMembers({ subject: `Upcoming event: ${title}`, message, kind: 'event', createdBy: req.member._id });
  event.notificationReport = delivery;
  event.notifiedAt = new Date();
  await event.save();
  res.status(201).json({ event, delivery });
});

router.patch('/events/:id', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  const location = String(req.body?.location || '').trim();
  const startsAtInput = String(req.body?.startsAt || '');
  const startsAt = new Date(/Z$|[+-]\d{2}:\d{2}$/.test(startsAtInput) ? startsAtInput : `${startsAtInput}Z`);
  if (!title || !description || !location || Number.isNaN(startsAt.getTime())) return res.status(400).json({ message: 'Event title, details, date, time and location are required.' });
  const event = await ChurchEvent.findByIdAndUpdate(req.params.id, { title, description, startsAt, location, published: true }, { new: true, runValidators: true });
  if (!event) return res.status(404).json({ message: 'Event was not found.' });
  const formatted = new Intl.DateTimeFormat('en-GH', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Accra' }).format(startsAt);
  const message = `${description}\nUpdated date and time: ${formatted}\nLocation: ${location}`;
  await MemberMessage.create({ title: `Event updated: ${title}`, body: message, category: 'event', recipients: [], published: true, publishedAt: new Date() });
  const delivery = await broadcastToMembers({ subject: `Event updated: ${title}`, message, kind: 'event', createdBy: req.member._id });
  event.notificationReport = delivery;
  event.notifiedAt = new Date();
  await event.save();
  res.json({ event, delivery });
});

router.delete('/events/:id', async (req, res) => {
  const event = await ChurchEvent.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event was not found.' });
  const ended = event.startsAt.getTime() < Date.now();
  if (event.isNextService && !ended) return res.status(400).json({ message: 'The next worship service is managed from the service update form and cannot be deleted here.' });
  await event.deleteOne();
  if (ended) return res.json({ message: 'Completed event permanently deleted.', delivery: null });
  const message = `${event.title} has been cancelled or removed from the church calendar.`;
  await MemberMessage.create({ title: `Event cancelled: ${event.title}`, body: message, category: 'event', recipients: [], published: true, publishedAt: new Date() });
  const delivery = await broadcastToMembers({ subject: `Event cancelled: ${event.title}`, message, kind: 'event', createdBy: req.member._id });
  res.json({ message: 'Event removed and members notified.', delivery });
});

router.post('/announcements', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const body = String(req.body?.body || '').trim();
  const level = String(req.body?.level || 'general');
  if (!title || !body) return res.status(400).json({ message: 'Announcement title and details are required.' });
  if (!['general', 'important', 'urgent'].includes(level)) return res.status(400).json({ message: 'Invalid announcement level.' });
  const announcement = await Announcement.create({ title, body, level, published: true, publishedAt: new Date() });
  res.status(201).json({ announcement });
});

router.delete('/announcements/:id', async (req, res) => {
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) return res.status(404).json({ message: 'Announcement was not found.' });
  res.json({ message: 'Announcement removed.' });
});

router.patch('/inquiries/:id', async (req, res) => {
  const status = String(req.body?.status || 'read');
  if (!['new', 'read', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid message status.' });
  const inquiry = await MemberInquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!inquiry) return res.status(404).json({ message: 'Member message was not found.' });
  res.json({ inquiry });
});

router.patch('/prayers/:id', async (req, res) => {
  const status = String(req.body?.status || 'accepted');
  if (!['new', 'accepted', 'praying', 'followed-up'].includes(status)) return res.status(400).json({ message: 'Invalid prayer status.' });
  const prayer = await PrayerRequest.findById(req.params.id);
  if (!prayer) return res.status(404).json({ message: 'Prayer request was not found.' });
  const wasAccepted = prayer.status === 'accepted';
  prayer.status = status;
  if (status === 'accepted') {
    prayer.acceptedAt = prayer.acceptedAt || new Date();
    prayer.acceptedBy = req.member._id;
  }
  await prayer.save();

  let memberNotified = false;
  let delivery = null;
  if (status === 'accepted' && !wasAccepted && prayer.email) {
    const member = await Member.findOne({ email: prayer.email.toLowerCase(), active: true });
    if (member) {
      const title = 'Your prayer request has been accepted';
      const message = `Hello ${member.fullName.split(' ')[0]}, the pastoral team has seen and accepted your prayer request. We are praying with you.`;
      await MemberMessage.create({ title, body: message, category: 'pastoral', recipients: [member._id], published: true, publishedAt: new Date() });
      delivery = await notifyMember({ member, subject: title, message, createdBy: req.member._id });
      memberNotified = true;
    }
  }

  res.json({ prayer, memberNotified, delivery });
});

router.delete('/prayers/:id', async (req, res) => {
  const prayer = await PrayerRequest.findByIdAndDelete(req.params.id);
  if (!prayer) return res.status(404).json({ message: 'Prayer request was not found.' });
  res.json({ message: 'Prayer request deleted.' });
});

router.post('/sermons', upload.single('media'), async (req, res) => {
  if (!cloudinaryConfigured()) return res.status(503).json({ message: 'Cloudinary credentials have not been configured.' });
  if (!req.file) return res.status(400).json({ message: 'Choose a sermon video to upload.' });
  const title = String(req.body?.title || '').trim();
  const preacher = String(req.body?.preacher || '').trim();
  if (!title || !preacher) return res.status(400).json({ message: 'Sermon title and preacher are required.' });
  const uploaded = await uploadSermon(req.file.buffer);
  const sermon = {
    title, preacher, category: String(req.body?.category || 'Sermon').trim(), scripture: String(req.body?.scripture || '').trim(),
    date: String(req.body?.date || new Date().toISOString().slice(0, 10)), videoUrl: uploaded.secure_url,
    thumbnailUrl: sermonThumbnail(uploaded.public_id), cloudinaryPublicId: uploaded.public_id, publishedAt: new Date(),
  };
  const content = await ChurchContent.findOneAndUpdate({ key: 'public' }, { $push: { sermons: { $each: [sermon], $position: 0, $slice: 20 } } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.status(201).json({ sermon: content.sermons[0] });
});

router.patch('/sermons/:id', async (req, res, next) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid sermon ID.' });

  const updates = {};
  const input = req.body || {};
  for (const field of ['title', 'preacher', 'category', 'scripture', 'date']) {
    if (!Object.hasOwn(input, field)) continue;
    if (typeof input[field] !== 'string') return res.status(400).json({ message: 'Sermon details must be text.' });
    const value = input[field].trim();
    if (!value && (field === 'title' || field === 'preacher')) {
      return res.status(400).json({ message: 'Sermon title and preacher are required.' });
    }
    updates[`sermons.$.${field}`] = field === 'category' ? value || 'Sermon' : value;
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: 'Enter sermon details to update.' });

  try {
    const content = await ChurchContent.findOneAndUpdate(
      { key: 'public', 'sermons._id': id },
      { $set: updates },
      { new: true, runValidators: true },
    );
    const sermon = content?.sermons.id(id);
    if (!sermon) return res.status(404).json({ message: 'Sermon was not found.' });
    return res.json({ sermon });
  } catch (error) {
    next(error);
  }
});

router.delete('/sermons/:id', async (req, res) => {
  const content = await ChurchContent.findOne({ key: 'public' });
  const sermon = content?.sermons.id(req.params.id);
  if (!sermon) return res.status(404).json({ message: 'Sermon was not found.' });
  if (sermon.cloudinaryPublicId && cloudinaryConfigured()) await cloudinary.uploader.destroy(sermon.cloudinaryPublicId, { resource_type: 'video', invalidate: true });
  sermon.deleteOne();
  await content.save();
  res.json({ message: 'Sermon removed.' });
});

export default router;
