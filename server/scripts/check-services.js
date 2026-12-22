import 'dotenv/config';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';

const report = {};
try { await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 }); await mongoose.connection.db.admin().ping(); report.mongodb = 'connected'; } catch { report.mongodb = 'failed'; } finally { await mongoose.disconnect().catch(() => {}); }

try {
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
  const result = await cloudinary.api.ping();
  report.cloudinary = result.status === 'ok' ? 'connected' : 'failed';
} catch { report.cloudinary = 'failed'; }

try { const response = await fetch('https://api.paystack.co/balance', { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }); report.paystack = response.ok ? 'connected' : `failed (${response.status})`; } catch { report.paystack = 'failed'; }
try { const response = await fetch('https://api.resend.com/domains', { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } }); report.resend = response.ok ? 'connected' : `failed (${response.status})`; } catch { report.resend = 'failed'; }
try { const response = await fetch('https://sms.arkesel.com/api/v2/clients/balance-details', { headers: { 'api-key': process.env.ARKESEL_API_KEY, Accept: 'application/json' } }); report.arkesel = response.ok ? 'connected' : `failed (${response.status})`; } catch { report.arkesel = 'failed'; }

report.clientUrl = (() => { try { return new URL(process.env.CLIENT_URL).protocol.startsWith('http') ? 'valid' : 'invalid'; } catch { return 'invalid'; } })();
report.emailFrom = /<[^@\s]+@[^>\s]+>|^[^@\s]+@[^\s]+$/.test(process.env.EMAIL_FROM || '') ? 'valid' : 'invalid';
report.smsSender = (process.env.SMS_SENDER_ID || '').length > 0 && (process.env.SMS_SENDER_ID || '').length <= 11 ? 'valid' : 'invalid';
report.smsSandbox = ['true', 'false'].includes(process.env.ARKESEL_SANDBOX) ? process.env.ARKESEL_SANDBOX : 'invalid';
console.log(JSON.stringify(report, null, 2));
