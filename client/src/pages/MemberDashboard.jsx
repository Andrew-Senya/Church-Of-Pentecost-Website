import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CalendarDays, CircleDollarSign, LogOut, MessageSquareText, Send, WalletCards } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { gooeyToast } from 'goey-toast';

export default function MemberDashboard() {
  const { member, logout: logoutRequest, request } = useAuth();
  const [messages, setMessages] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [status, setStatus] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const loadDashboard = () => Promise.all([request('/member/messages'), request('/member/contributions'), request('/member/inquiries')]).then(([m, c, i]) => { setMessages(m.messages); setContributions(c.contributions); setInquiries(i.inquiries); });
  useEffect(() => {
    const reference = searchParams.get('reference') || searchParams.get('trxref');
    const task = reference ? request(`/member/payments/verify/${encodeURIComponent(reference)}`).then(() => { setStatus('Thank you. Your contribution was verified successfully.'); gooeyToast.success('Contribution verified', { description: 'Thank you for your faithful giving.' }); setSearchParams({}, { replace: true }); }) : Promise.resolve();
    task.then(loadDashboard).catch(error => { setStatus(error.message); gooeyToast.error('Dashboard could not load', { description: error.message }); });
  }, []);
  const give = async event => {
    event.preventDefault(); setStatus('Preparing secure checkout…');
    try { const data = await request('/member/payments/initialize', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }); window.location.assign(data.data.authorization_url); }
    catch (error) { setStatus(error.message); gooeyToast.error('Payment could not start', { description: error.message }); }
  };
  const sendMessage = async event => {
    event.preventDefault();
    try { await request('/member/inquiries', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }); event.currentTarget.reset(); await loadDashboard(); gooeyToast.success('Message sent to church administration'); }
    catch (error) { gooeyToast.error('Message not sent', { description: error.message }); }
  };
  const logout = async () => { try { await logoutRequest(); gooeyToast.success('Signed out safely'); } catch (error) { gooeyToast.error('Could not sign out', { description: error.message }); } };

  return <main className="member-page"><section className="member-hero"><div className="container member-hero__inner"><div><p className="eyebrow eyebrow--light"><span /> Member home</p><h1>Welcome, {member.fullName.split(' ')[0]}.</h1><p>Stay connected to Pentecost Feyiase English Assembly.</p></div><button className="button button--glass" onClick={logout}><LogOut size={17} /> Sign out</button></div></section><div className="container member-layout"><section className="member-panel member-messages"><div className="member-panel__heading"><span><Bell /></span><div><small>Church updates</small><h2>Your messages</h2></div></div>{!messages.length && <p className="empty-state">No messages yet.</p>}{messages.map(message => <article className="message-item" key={message._id}><span className={`message-item__tag message-item__tag--${message.category}`}>{message.category}</span><h3>{message.title}</h3><p>{message.body}</p><time><CalendarDays /> {new Date(message.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time></article>)}</section><aside><form className="member-give" onSubmit={give}><CircleDollarSign /><small>Member giving</small><h2>Tithe &amp; offering</h2><p>Give securely using the email connected to your member account.</p><label>Giving type<select name="category"><option>Tithe</option><option>Offering</option><option value="Welfare">Welfare contribution</option></select></label><label>Amount (GHS)<input name="amount" type="number" min="1" step="0.01" required placeholder="100.00" /></label><button className="button button--yellow">Continue to Paystack</button>{status && <p className="form-status">{status}</p>}</form><div className="member-history"><div className="member-panel__heading"><span><WalletCards /></span><div><small>Giving record</small><h2>Recent contributions</h2></div></div>{contributions.length ? contributions.map(item => <div className="history-item" key={item._id}><span>{item.category}<small>{new Date(item.createdAt).toLocaleDateString('en-GB')}</small></span><strong>GHS {item.amount.toFixed(2)}</strong></div>) : <p>No contributions recorded yet.</p>}</div></aside></div><section className="container member-contact"><div><div className="member-panel__heading"><span><MessageSquareText /></span><div><small>Contact administration</small><h2>Send us a message</h2></div></div><p>Ask a question, request follow-up or share information with the church administration team.</p>{inquiries.length > 0 && <small>{inquiries.length} message{inquiries.length === 1 ? '' : 's'} previously sent.</small>}</div><form onSubmit={sendMessage}><label>Subject<input name="subject" required placeholder="What is your message about?" /></label><label>Message<textarea name="message" rows="5" required placeholder="Write your message…" /></label><button className="button button--primary">Send to administration <Send size={17} /></button></form></section></main>;
}
