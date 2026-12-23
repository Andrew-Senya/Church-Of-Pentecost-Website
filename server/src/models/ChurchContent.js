import mongoose from 'mongoose';

const churchContentSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'public' },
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
    publishedAt: { type: Date, default: Date.now },
  }],
  events: [{ day: String, month: String, title: String, time: String, location: String }],
}, { timestamps: true });

export default mongoose.model('ChurchContent', churchContentSchema);
