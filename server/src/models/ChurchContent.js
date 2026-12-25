import mongoose from 'mongoose';

export const defaultCalendarPage = {
  title: 'Gather, grow and worship with us.',
  introduction: 'Join us for worship every Sunday and find all published events at Pentecost Feyiase English Assembly.',
};

export const defaultSermonsPage = {
  title: 'Sermon library',
  introduction: 'Find messages from our worship services and watch available recordings.',
};

const churchContentSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'public' },
  calendarPage: {
    title: { type: String, default: defaultCalendarPage.title, trim: true, maxlength: 100 },
    introduction: { type: String, default: defaultCalendarPage.introduction, trim: true, maxlength: 500 },
  },
  sermonsPage: {
    title: { type: String, default: defaultSermonsPage.title, trim: true, maxlength: 100 },
    introduction: { type: String, default: defaultSermonsPage.introduction, trim: true, maxlength: 500 },
  },
  liveService: {
    isLive: { type: Boolean, default: false },
    broadcastId: String,
    title: { type: String, maxlength: 100 },
    streamUrl: String,
    embedUrl: String,
    startedAt: Date,
    endedAt: Date,
    alertStatus: { type: String, enum: ['sending', 'checked', 'unverified'] },
    delivery: mongoose.Schema.Types.Mixed,
  },
  settings: {
    serviceName: { type: String, default: 'Next worship service' },
    serviceTime: { type: String, default: 'Schedule to be confirmed' },
    serviceStartsAt: { type: Date },
    location: { type: String, default: 'Pentecost Junction, Feyiase, Ashanti Region, Ghana' },
  },
  sermons: [{
    category: String,
    title: { type: String, required: true },
    preacher: String,
    scripture: String,
    date: String,
    videoUrl: String,
    thumbnailUrl: String,
    cloudinaryPublicId: String,
    download: {
      filename: String,
      publicId: String,
      resourceType: { type: String, enum: ['raw', 'video'] },
      format: String,
    },
    publishedAt: { type: Date, default: Date.now },
  }],
  events: [{ day: String, month: String, title: String, time: String, location: String }],
}, { timestamps: true });

export default mongoose.model('ChurchContent', churchContentSchema);
