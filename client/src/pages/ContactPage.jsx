import { lazy, Suspense, useState } from 'react';
import { ArrowRight, CalendarDays, HeartHandshake, MapPin, Navigation, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { gooeyToast } from 'goey-toast';
import { useAuth } from '../context/AuthContext';
import './contact.css';

const ChurchMap = lazy(() => import('../components/ChurchMap'));
const churchAddress = 'Pentecost Junction, Feyiase, Ashanti Region, Ghana';
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(churchAddress)}`;

export default function ContactPage() {
  const { member, loading: checkingMember, request } = useAuth();
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function sendMessage(event) {
    event.preventDefault();
    if (sending || checkingMember) return;
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setFeedback(null);
    setSending(true);
    try {
      await request(member ? '/member/inquiries' : '/contact', { method: 'POST', body: JSON.stringify(body) });
      form.reset();
      setFeedback({ message: 'Thank you for reaching out. Your message has been sent to the church team.' });
      gooeyToast.success('Message sent');
    } catch (error) {
      setFeedback({ message: error.message, error: true });
      gooeyToast.error('Message could not be sent', { description: error.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="contact-page">
      <section className="contact-hero">
        <div className="container contact-hero__layout">
          <div className="contact-hero__intro">
            <p className="eyebrow eyebrow--light"><span /> Contact us</p>
            <h1>We’re here for you.</h1>
            <p>Have a question, a concern, or something you’d like us to pray about? Whether you’re a member or visiting for the first time, we’d like to hear from you.</p>
            <div className="contact-actions">
              <a className="button button--yellow" href="#send-message">Send a message <ArrowRight size={17} aria-hidden="true" /></a>
              <a className="button button--outline-light" href="#find-us"><MapPin size={17} aria-hidden="true" /> Find the church</a>
            </div>
          </div>
          <img className="contact-hero__photo" src="/assets/images/about-sunday-worship.jpg" alt="The congregation gathered at Feyiase English Assembly" width="1080" height="810" />
        </div>
      </section>

      <section className="section contact-content" aria-label="Send a message or plan your visit">
        <div className="container contact-content__grid">
          <article className="contact-card" id="send-message">
            <h2>Send us a message</h2>
            <p>Your message goes directly to the church administration team. Include what you’d like us to know and how we can help.</p>
            <form className="contact-form" onSubmit={sendMessage}>
              {member ? (
                <p className="contact-form__account">Sending as <strong>{member.fullName}</strong> ({member.email})</p>
              ) : (
                <div className="contact-form__row">
                  <label>Your name<input name="name" autoComplete="name" maxLength={120} required /></label>
                  <label>Email for a reply<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
                </div>
              )}
              {!member && <div hidden><label>Website<input name="website" autoComplete="off" tabIndex={-1} /></label></div>}
              <label>Subject<input name="subject" maxLength={180} required placeholder="What would you like to talk about?" /></label>
              <label>Message<textarea name="message" maxLength={5000} rows={5} required placeholder="How can we help?" /></label>
              <button className="button button--primary" disabled={checkingMember || sending}>
                {sending ? 'Sending…' : 'Send message'} <Send size={17} aria-hidden="true" />
              </button>
              {feedback && <p className={`contact-form__feedback${feedback.error ? ' contact-form__feedback--error' : ''}`} role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
            </form>
          </article>

          <article className="contact-card contact-card--location" id="find-us">
            <div className="contact-card__address">
              <h2>Find us at Pentecost Junction</h2>
              <p className="contact-location"><MapPin size={19} aria-hidden="true" /> {churchAddress}</p>
            </div>
            <Suspense fallback={<div className="contact-map__shell" role="status">Loading the area map…</div>}>
              <ChurchMap />
            </Suspense>
            <div className="contact-card__directions">
              <p>The map shows the Feyiase area. Directions use the Pentecost Junction address.</p>
              <a className="button button--primary" href={directionsUrl} target="_blank" rel="noreferrer">
                <Navigation size={17} aria-hidden="true" /> Get directions
              </a>
            </div>
          </article>
        </div>
      </section>

      <section className="contact-welcome">
        <div className="container contact-welcome__layout">
          <HeartHandshake className="contact-welcome__icon" aria-hidden="true" />
          <div>
            <h2>There’s a place for you here.</h2>
            <p>Come worship with us on Sunday. If you’d like to make Feyiase English Assembly your church home, we welcome new members.</p>
          </div>
          <div className="contact-actions">
            {!member && <Link className="button button--yellow" to="/register">Become a member <ArrowRight size={17} aria-hidden="true" /></Link>}
            <Link className="button button--outline-light" to="/events"><CalendarDays size={17} aria-hidden="true" /> See service times</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
