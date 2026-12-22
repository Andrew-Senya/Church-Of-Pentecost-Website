import 'dotenv/config';
import mongoose from 'mongoose';
import Member from '../src/models/Member.js';

const email = String(process.argv[2] || '').trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- member@example.com');
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI);
const member = await Member.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
if (!member) {
  console.error(`No registered member found for ${email}`);
  await mongoose.disconnect();
  process.exit(1);
}
console.log(`${member.fullName} is now an administrator.`);
await mongoose.disconnect();
