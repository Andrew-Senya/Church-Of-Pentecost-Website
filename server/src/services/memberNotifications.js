import Member from '../models/Member.js';
import NotificationLog from '../models/NotificationLog.js';

const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
const escapeHtml = value => String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);

export function normalizeGhanaPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `233${digits.slice(1)}`;
  if (digits.length === 9) digits = `233${digits}`;
  return /^233\d{9}$/.test(digits) ? digits : null;
}

async function sendEmails(recipients, subject, message) {
  const configured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const result = { configured, attempted: recipients.length, sent: 0, failed: 0 };
  if (!configured || !recipients.length) return result;
  for (const group of chunk(recipients, 100)) {
    try {
      const response = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(group.map(to => ({ from: process.env.EMAIL_FROM, to: [to], subject, html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#171725"><h2 style="color:#1000BD">${escapeHtml(subject)}</h2><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p><p style="color:#646477">Pentecost Feyiase English Assembly</p></div>`, text: `${subject}\n\n${message}\n\nPentecost Feyiase English Assembly` }))),
      });
      if (response.ok) result.sent += group.length;
      else result.failed += group.length;
    } catch { result.failed += group.length; }
  }
  return result;
}

async function sendSms(recipients, message) {
  const configured = Boolean(process.env.ARKESEL_API_KEY && process.env.SMS_SENDER_ID);
  const sandbox = process.env.ARKESEL_SANDBOX === 'true';
  const result = { configured, sandbox, attempted: recipients.length, sent: 0, failed: 0 };
  if (!configured || !recipients.length) return result;
  for (const group of chunk(recipients, 100)) {
    try {
      const response = await fetch('https://sms.arkesel.com/api/v2/sms/send', {
        method: 'POST', headers: { 'api-key': process.env.ARKESEL_API_KEY, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ sender: process.env.SMS_SENDER_ID.slice(0, 11), message: message.slice(0, 459), recipients: group, sandbox }),
      });
      if (response.ok) result.sent += group.length;
      else result.failed += group.length;
    } catch { result.failed += group.length; }
  }
  return result;
}

export async function broadcastToMembers({ subject, message, smsMessage = `${subject}: ${message}`, kind, createdBy }) {
  const members = await Member.find({ active: true }).select('email phone').lean();
  const emails = [...new Set(members.map(member => member.email).filter(Boolean))];
  const normalizedPhones = members.map(member => normalizeGhanaPhone(member.phone));
  const phones = [...new Set(normalizedPhones.filter(Boolean))];
  const [email, sms] = await Promise.all([sendEmails(emails, subject, message), sendSms(phones, smsMessage)]);
  await NotificationLog.create({ kind, subject, email, sms, createdBy });
  return { email, sms, members: members.length, membersWithoutValidPhone: normalizedPhones.filter(phone => !phone).length };
}

export async function notifyMember({ member, subject, message, kind = 'pastoral', createdBy }) {
  const emails = member?.email ? [member.email] : [];
  const phone = normalizeGhanaPhone(member?.phone);
  const phones = phone ? [phone] : [];
  const [email, sms] = await Promise.all([
    sendEmails(emails, subject, message),
    sendSms(phones, `${subject}: ${message}`),
  ]);
  await NotificationLog.create({ kind, subject, email, sms, createdBy });
  return {
    email,
    sms,
    members: member ? 1 : 0,
    membersWithoutValidPhone: member && !phone ? 1 : 0,
  };
}
