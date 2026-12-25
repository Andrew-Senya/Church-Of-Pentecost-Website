import { Router } from 'express';
import { randomUUID } from 'node:crypto';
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
import { liveNoticeLink, readLiveDetails } from '../services/liveService.js';
import cloudinary, { cloudinaryConfigured, sermonThumbnail, uploadSermon, uploadSermonDownload } from '../config/cloudinary.js';

const router = Router();
const MB = 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * MB, files: 2, fields: 10, fieldSize: 16 * 1024 },
});
const receiveFiles = middleware => (req, res, next) => middleware(req, res, error => {
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? 'The selected file exceeds the 100 MB upload limit.' : 'The upload has an unsupported file field or too many files.',
    });
  }
  return next(error);
});
const receiveNewSermon = receiveFiles(upload.fields([{ name: 'media', maxCount: 1 }, { name: 'download', maxCount: 1 }]));
const receiveSermonEdit = receiveFiles(upload.single('download'));
router.use(requireMember, requireAdmin);

function checkDownload(file) {
  if (!file) return {};

  const name = file.originalname.split(/[\\/]/).at(-1);
  const extension = /\.(pdf|docx|mp3|m4a|wav|mp4)$/i.exec(name)?.[1].toLowerCase();
  if (!extension) return { error: 'Choose a PDF, Word (.docx), MP3, M4A, WAV or MP4 file for the member download.' };
  if (!file.size) return { error: 'The member download is empty. Select a file that contains the sermon.' };

  const isDocument = extension === 'pdf' || extension === 'docx';
  if (file.size > (isDocument ? 10 : 50) * MB) {
    return { error: isDocument ? 'PDF and Word downloads must be 10 MB or smaller.' : 'Audio and video downloads must be 50 MB or smaller.' };
  }
  if (extension === 'pdf' && !file.buffer.subarray(0, 1024).includes('%PDF-')) {
    return { error: 'This file is not a valid PDF. Export it as a PDF and try again.' };
  }
  if (extension === 'docx' && (
    !file.buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) ||
    !file.buffer.includes('word/document.xml')
  )) {
    return { error: 'This file is not a valid Word document. Save it as a .docx file and try again.' };
  }

  const stem = name.slice(0, -(extension.length + 1)).replace(/[^a-z0-9._ -]/gi, '_').trim().slice(0, 100);
  return { filename: `${stem || 'sermon'}.${extension}` };
}

function sendSermonUploadError(error, res, next) {
  const status = error?.http_code ?? error?.error?.http_code;
  if (status === 413) return res.status(413).json({ message: 'Cloudinary rejected the file size. Try a smaller file.' });
  if (status === 401 || status === 403) {
    return res.status(502).json({ message: 'Cloudinary denied the upload. Check the storage credentials and upload permissions.' });
  }
  if (status === 400 || status === 415) {
    return res.status(422).json({ message: 'Cloudinary could not read the file. Check that it opens normally or export it in a supported format.' });
  }
  return next(error);
}

async function discardSermonAssets(sermon) {
  if (!cloudinaryConfigured()) return;
  const uploads = [];
  if (sermon?.cloudinaryPublicId) {
    uploads.push(cloudinary.uploader.destroy(sermon.cloudinaryPublicId, { resource_type: 'video', invalidate: true }));
  }
  if (sermon?.download?.publicId) {
    uploads.push(cloudinary.uploader.destroy(sermon.download.publicId, { resource_type: sermon.download.resourceType, type: 'authenticated' }));
  }
  const outcomes = await Promise.allSettled(uploads);
  if (outcomes.some(outcome => outcome.status === 'rejected')) console.warn('Could not clean up a detached sermon file.');
}

async function discardUnlinkedSermonUploads(sermon) {
  const assets = [];
  if (sermon.cloudinaryPublicId) assets.push({ 'sermons.cloudinaryPublicId': sermon.cloudinaryPublicId });
  if (sermon.download?.publicId) assets.push({ 'sermons.download.publicId': sermon.download.publicId });
  if (!assets.length) return;
  try {
    // A failed database response may arrive after the update was committed.
    if (!await ChurchContent.exists({ key: 'public', $or: assets })) await discardSermonAssets(sermon);
  } catch {
    console.warn('Could not verify whether uploaded sermon files are in use.');
  }
}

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

router.post('/live/start', async (req, res, next) => {
  const details = readLiveDetails(req.body);
  if (details.error) return res.status(400).json({ message: details.error });
  const watchUrl = liveNoticeLink(details.streamUrl);
  const smsMessage = `Pentecost Feyiase is live. Watch: ${watchUrl}`;
  if (smsMessage.length > 459) return res.status(400).json({ message: 'Use a shorter broadcast link so the full address can fit in the SMS.' });

  const broadcast = {
    ...details,
    isLive: true,
    broadcastId: randomUUID(),
    startedAt: new Date(),
    alertStatus: 'sending',
  };
  try {
    await ChurchContent.updateOne({ key: 'public' }, { $setOnInsert: { key: 'public' } }, { upsert: true });
    const content = await ChurchContent.findOneAndUpdate(
      { key: 'public', 'liveService.isLive': { $ne: true } },
      { $set: { liveService: broadcast } },
      { new: true, runValidators: true },
    );
    if (!content) return res.status(409).json({ message: 'A service is already live. Save stream details or end it before starting another.' });
  } catch (error) {
    return next(error);
  }

  const subject = 'Live now at Pentecost Feyiase';
  const message = `${broadcast.title} is live. Join the service here:\n${watchUrl}`;
  const [external, inbox] = await Promise.allSettled([
    broadcastToMembers({ subject, message, smsMessage, kind: 'live', createdBy: req.member._id }),
    MemberMessage.create({ title: subject, body: message, category: 'event', recipients: [], publishedAt: broadcast.startedAt }),
  ]);
  const result = {
    alertStatus: external.status === 'fulfilled' ? 'checked' : 'unverified',
    delivery: external.status === 'fulfilled' ? { ...external.value, dashboard: inbox.status === 'fulfilled' } : null,
  };
  try {
    await ChurchContent.updateOne(
      { key: 'public', 'liveService.broadcastId': broadcast.broadcastId },
      { $set: { 'liveService.alertStatus': result.alertStatus, 'liveService.delivery': result.delivery } },
    );
  } catch {
    console.warn('Could not save the live service delivery report.');
  }
  return res.status(201).json({ liveService: { ...broadcast, ...result } });
});

router.patch('/live', async (req, res, next) => {
  const details = readLiveDetails(req.body);
  if (details.error) return res.status(400).json({ message: details.error });
  try {
    const content = await ChurchContent.findOneAndUpdate(
      { key: 'public', 'liveService.isLive': true },
      { $set: { 'liveService.title': details.title, 'liveService.streamUrl': details.streamUrl, 'liveService.embedUrl': details.embedUrl } },
      { new: true, runValidators: true },
    );
    if (!content) return res.status(409).json({ message: 'There is no live service to update.' });
    return res.json({ liveService: content.liveService });
  } catch (error) {
    next(error);
  }
});

router.post('/live/end', async (_req, res, next) => {
  try {
    const content = await ChurchContent.findOneAndUpdate(
      { key: 'public', 'liveService.isLive': true },
      { $set: { 'liveService.isLive': false, 'liveService.endedAt': new Date() } },
      { new: true },
    );
    return res.json({ liveService: content?.liveService || { isLive: false } });
  } catch (error) {
    next(error);
  }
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

router.post('/sermons', receiveNewSermon, async (req, res, next) => {
  if (!cloudinaryConfigured()) return res.status(503).json({ message: 'Cloudinary credentials have not been configured.' });
  const video = req.files?.media?.[0];
  const file = req.files?.download?.[0];
  if (!video && !file) return res.status(400).json({ message: 'Choose a sermon video or member download to publish.' });
  if (video && (!video.size || !(
    video.mimetype.startsWith('video/') || /\.(mp4|m4v|mov|webm|avi|mkv|wmv|3gp|mpeg|mpg)$/i.test(video.originalname)
  ))) return res.status(400).json({ message: 'Choose a valid sermon video.' });
  const download = checkDownload(file);
  if (download.error) return res.status(400).json({ message: download.error });
  const title = String(req.body?.title || '').trim();
  const preacher = String(req.body?.preacher || '').trim();
  if (!title || !preacher) return res.status(400).json({ message: 'Sermon title and preacher are required.' });
  const sermon = {
    title, preacher, category: String(req.body?.category || 'Sermon').trim(), scripture: String(req.body?.scripture || '').trim(),
    date: String(req.body?.date || new Date().toISOString().slice(0, 10)), publishedAt: new Date(),
  };
  try {
    if (file) sermon.download = await uploadSermonDownload(file, download.filename);
    if (video) {
      const uploaded = await uploadSermon(video.buffer);
      sermon.cloudinaryPublicId = uploaded.public_id;
      sermon.videoUrl = uploaded.secure_url;
      sermon.thumbnailUrl = sermonThumbnail(uploaded.public_id);
    }
    const content = await ChurchContent.findOneAndUpdate(
      { key: 'public' },
      { $push: { sermons: { $each: [sermon], $position: 0 } } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    return res.status(201).json({ sermon: content.sermons[0] });
  } catch (error) {
    await discardUnlinkedSermonUploads(sermon);
    return sendSermonUploadError(error, res, next);
  }
});

router.patch('/sermons/:id', receiveSermonEdit, async (req, res, next) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid sermon ID.' });
  const file = req.file;
  const downloadCheck = checkDownload(file);
  if (downloadCheck.error) return res.status(400).json({ message: downloadCheck.error });
  if (file && !cloudinaryConfigured()) return res.status(503).json({ message: 'Cloudinary credentials have not been configured.' });

  const details = {};
  const input = req.body || {};
  for (const field of ['title', 'preacher', 'category', 'scripture', 'date']) {
    if (!Object.hasOwn(input, field)) continue;
    if (typeof input[field] !== 'string') return res.status(400).json({ message: 'Sermon details must be text.' });
    const value = input[field].trim();
    if (!value && (field === 'title' || field === 'preacher')) {
      return res.status(400).json({ message: 'Sermon title and preacher are required.' });
    }
    details[field] = field === 'category' ? value || 'Sermon' : value;
  }
  if (!file && !Object.keys(details).length) return res.status(400).json({ message: 'Enter sermon details or choose a file to update.' });

  const filter = { key: 'public', 'sermons._id': id };
  try {
    if (file) {
      if (!await ChurchContent.exists(filter)) return res.status(404).json({ message: 'Sermon was not found.' });
      details.download = await uploadSermonDownload(file, downloadCheck.filename);
    }
    const updates = Object.fromEntries(Object.entries(details).map(([field, value]) => [`sermons.$.${field}`, value]));
    const previous = await ChurchContent.findOneAndUpdate(filter, { $set: updates }, { new: false, runValidators: true });
    const sermon = previous?.sermons.id(id);
    if (!sermon) {
      await discardSermonAssets({ download: details.download });
      return res.status(404).json({ message: 'Sermon was not found.' });
    }
    if (details.download) await discardSermonAssets({ download: sermon.download });
    return res.json({ sermon: { ...sermon.toObject(), ...details } });
  } catch (error) {
    await discardUnlinkedSermonUploads(details);
    return sendSermonUploadError(error, res, next);
  }
});

router.delete('/sermons/:id', async (req, res, next) => {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid sermon ID.' });
  try {
    const previous = await ChurchContent.findOneAndUpdate(
      { key: 'public', 'sermons._id': id },
      { $pull: { sermons: { _id: id } } },
      { new: false },
    );
    const sermon = previous?.sermons.id(id);
    if (!sermon) return res.status(404).json({ message: 'Sermon was not found.' });
    await discardSermonAssets(sermon);
    return res.json({ message: 'Sermon removed.' });
  } catch (error) {
    next(error);
  }
});

export default router;
