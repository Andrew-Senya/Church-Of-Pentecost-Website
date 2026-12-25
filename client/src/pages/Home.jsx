import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, CalendarCheck, Clock3, Heart, MapPin, MessageCircleHeart, Navigation, Radio, Send } from 'lucide-react';
import VideoHero from '../components/VideoHero';
import LiveStatus from '../components/LiveStatus';
import SectionHeading from '../components/SectionHeading';
import { EventCard, GivingCard, SermonCard } from '../components/Cards';
import { fallbackContent, giving, values } from '../data/content';
import { gooeyToast } from 'goey-toast';
import { useLiveService } from '../hooks/useLiveService';

const API = import.meta.env.VITE_API_URL || '/api';

export default function Home() {
  const { service } = useLiveService();
  const [content, setContent] = useState(fallbackContent);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [scripture, setScripture] = useState({ text: 'Let all that you do be done in love.', reference: '1 Corinthians 16:14', translation: 'World English Bible', sourceUrl: 'https://bible-api.com/' });
  const [formState, setFormState] = useState('');
  useEffect(() => { fetch(`${API}/content`).then(r => r.ok ? r.json() : Promise.reject(new Error('Live church content is temporarily unavailable.'))).then(setContent).catch(error => gooeyToast.error('Content could not refresh', { description: error.message })); }, []);
  useEffect(() => { fetch(`${API}/events`).then(r => r.ok ? r.json() : Promise.reject(new Error('Upcoming events are temporarily unavailable.'))).then(data => setUpcomingEvents((data.events || []).slice(0, 3).map(event => { const startsAt = new Date(event.startsAt); return { _id: event._id, day: startsAt.toLocaleDateString('en-GH', { day: '2-digit' }), month: startsAt.toLocaleDateString('en-GH', { month: 'short' }).toUpperCase(), title: event.title, time: startsAt.toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' }), location: event.location, description: event.description }; }))).catch(error => gooeyToast.error('Events could not refresh', { description: error.message })); }, []);
  useEffect(() => {
    fetch(`${API}/announcements`).then(r => r.ok ? r.json() : Promise.reject(new Error('Announcements are temporarily unavailable.'))).then(data => setAnnouncements(data.announcements || [])).catch(error => gooeyToast.error('Noticeboard could not refresh', { description: error.message }));
    const loadScripture = () => fetch(`${API}/scripture`).then(r => r.ok ? r.json() : Promise.reject(new Error('Scripture source is temporarily unavailable.'))).then(data => data.scripture && setScripture(data.scripture)).catch(error => gooeyToast.error('Scripture could not refresh', { id: 'scripture-error', description: error.message }));
    loadScripture();
    const timer = window.setInterval(loadScripture, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);
  const submitPrayer = async (e) => {
    e.preventDefault(); setFormState('Sending…');
    const form = e.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    try { const r = await fetch(`${API}/prayer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); const result = await r.json().catch(() => ({})); if (!r.ok) throw new Error(result.message || 'Please try again when the ministry service is online.'); form.reset(); setFormState('Thank you. Your request has been received.'); gooeyToast.success('Prayer request received', { description: 'Our prayer team will treat your request with care.' }); }
    catch (error) { setFormState(error.message); gooeyToast.error('Prayer request not sent', { description: error.message }); }
  };

  return <main>
    <VideoHero service={service} />
    <section className="service-bar" id="visit"><div className="container service-bar__inner">
      <div className="service-bar__title"><CalendarCheck /><span><small>{content.settings.serviceName}</small><strong>{content.settings.serviceTime}</strong></span></div>
      <div className="service-bar__detail"><MapPin /><span><small>Church location</small><strong>{content.settings.location}</strong></span></div>
      <a className="button button--white" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.settings.location)}`} target="_blank" rel="noreferrer"><Navigation size={18} /> Get directions</a>
    </div></section>

    <section className="section welcome" id="welcome"><div className="container welcome__grid">
      <div className="welcome__portrait" aria-label="Pastor welcome visual"><div className="welcome__seal">You<br />belong<br />here</div></div>
      <div><SectionHeading eyebrow="A warm welcome" title="There is a place for you in God’s family." /><p className="lead">Whether you are exploring faith, returning to church or looking for a community to call home, we are glad you are here.</p><p>Our desire is to help every person encounter Jesus, build genuine relationships and discover the joy of living with purpose.</p><p className="signature">— Head Pastor</p><a href="/about" className="text-link">Meet our church family <ArrowRight /></a></div>
    </div></section>

    <section className="section about-strip"><div className="container about-strip__grid"><div><p className="eyebrow eyebrow--light"><span /> Who we are</p><h2>Faith that feels like home.</h2></div><div><p>We are a community shaped by God’s Word and empowered by the Holy Spirit—worshipping wholeheartedly, caring deeply and making a difference together.</p><a href="/about" className="button button--outline-light">Discover our story <ArrowRight size={17} /></a></div></div></section>

    <section className="section values"><div className="container"><SectionHeading eyebrow="Our foundation" title="One vision. One family. One purpose." copy="Everything we do flows from a simple desire: to know Christ and make Him known." center />
      <div className="values__grid">{values.map(([number, title, copy]) => <article key={number} className="value-card"><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
    </div></section>

    <section className="section sermons">
      <div className="container">
        <div className="section-top">
          <SectionHeading eyebrow="Latest messages" title="Truth for everyday life." />
          <Link className="text-link" to="/sermons">Browse all sermons <ArrowRight /></Link>
        </div>
        <div className="cards-grid">
          {content.sermons.map(sermon => <SermonCard sermon={sermon} key={sermon._id || sermon.title} />)}
        </div>
      </div>
    </section>

    <section className="section events"><div className="container"><div className="section-top"><SectionHeading eyebrow="Gather with us" title="There is always something happening." /><a className="text-link" href="/events">View church calendar <ArrowRight /></a></div><div className="events-grid">{(upcomingEvents.length ? upcomingEvents : content.events).slice(0, 3).map((event, i) => <EventCard event={event} index={i} key={event._id || i} />)}</div></div></section>

    <section className="programmes"><div className="container programmes__grid"><div className="programmes__intro"><p className="eyebrow eyebrow--light"><span /> Weekly rhythm</p><h2>Grow through every season.</h2><p>Our programmes create space to worship, learn, pray and build meaningful community.</p></div><div className="programme-list"><div><BookOpen /><span><strong>Word & discipleship</strong><small>Schedule managed by the church office</small></span></div><div><Heart /><span><strong>Prayer gathering</strong><small>Schedule managed by the church office</small></span></div><div><MessageCircleHeart /><span><strong>Family fellowship</strong><small>Schedule managed by the church office</small></span></div></div></div></section>

    <section className="section live-callout"><div className="container live-callout__inner">
      <div className="live-callout__icon"><Radio aria-hidden="true" /></div>
      <div>
        {service?.isLive ? <div role="status"><LiveStatus isLive /></div> : <p className="eyebrow"><span /> Worship online</p>}
        <h2>{service?.isLive ? service.title : 'Church is wherever you are.'}</h2>
        <p>Join the Feyiase English Assembly family for worship, prayer and the Word.</p>
      </div>
      <Link to="/live" className={`button ${service?.isLive ? 'button--red' : 'button--primary'}`}>{service?.isLive ? 'Watch live service' : 'Live service page'}</Link>
    </div></section>

    <section className="section giving"><div className="container"><SectionHeading eyebrow="A generous life" title="Giving is an expression of faith." copy="Your generosity supports ministry, mission and practical care in our community." light center /><div className="giving__grid">{giving.map(item => <GivingCard item={item} key={item.title} />)}</div><p className="giving__secure">Secure payments powered by Paystack when ministry payment keys are connected.</p></div></section>

    <section className="section updates"><div className="container updates__grid"><article className={`announcement ${announcements[0]?.level === 'urgent' ? 'announcement--urgent' : ''}`}><span className="announcement__icon"><Bell /></span><div><p className="eyebrow"><span /> Church noticeboard</p><h2>{announcements[0]?.title || 'Stay in the know.'}</h2><p>{announcements[0]?.body || 'Official announcements will appear here when published by the church administration team.'}</p>{announcements[0] && <small className="announcement__date">Published {new Date(announcements[0].publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</small>}</div><a href="/events" className="text-link">See all updates <ArrowRight /></a></article><article className="scripture"><BookOpen /><small>Scripture for this moment</small><blockquote>“{scripture.text}”</blockquote><cite>{scripture.reference}</cite><a className="scripture__source" href={scripture.sourceUrl} target="_blank" rel="noreferrer">{scripture.translation} · Bible source</a></article></div></section>

    <section className="section prayer"><div className="container prayer__grid"><div><SectionHeading eyebrow="We are here for you" title="How can we pray with you?" copy="Whatever you are facing, you do not have to carry it alone. Share your request with our prayer team." /><p className="privacy-note"><Heart size={18} /> Your request is treated with care and confidentiality.</p></div><form className="prayer-form" onSubmit={submitPrayer}><div className="form-row"><label>Name<input name="name" required placeholder="Your name" /></label><label>Email<input name="email" type="email" placeholder="you@example.com" /></label></div><label>Prayer request<textarea name="message" required rows="5" placeholder="How can we pray for you?" /></label><label className="checkbox"><input name="private" type="checkbox" /> Keep this request private to the pastoral team</label><button className="button button--primary">Send prayer request <Send size={17} /></button>{formState && <p className="form-status" role="status">{formState}</p>}</form></div></section>

    <section className="newsletter"><div className="container newsletter__inner"><div><small>News, encouragement and events</small><h2>Stay connected to church life.</h2></div><form onSubmit={e => e.preventDefault()}><label className="sr-only" htmlFor="newsletter-email">Email address</label><input id="newsletter-email" type="email" required placeholder="Enter your email address" /><button className="button button--yellow">Subscribe <ArrowRight size={17} /></button></form></div></section>
  </main>;
}
