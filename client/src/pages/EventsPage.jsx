import { useEffect, useState } from 'react';
import { CalendarDays, CirclePlay, Clock3, MapPin, Navigation, Pencil } from 'lucide-react';
import { gooeyToast } from 'goey-toast';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LiveStatus from '../components/LiveStatus';
import { useLiveService } from '../hooks/useLiveService';

const API = import.meta.env.VITE_API_URL || '/api';
const timeZone = 'Africa/Accra';

export default function EventsPage() {
  const { member } = useAuth();
  const { service } = useLiveService();
  const [events, setEvents] = useState([]);
  const [calendarPage, setCalendarPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let pendingRequest;
    const loadCalendar = async () => {
      pendingRequest?.abort();
      const controller = new AbortController();
      pendingRequest = controller;
      try {
        const response = await fetch(`${API}/events?scope=all`, { signal: controller.signal });
        if (!response.ok) throw new Error('The church calendar is temporarily unavailable.');
        const data = await response.json();
        if (controller.signal.aborted) return;
        setEvents(data.events || []);
        setCalendarPage(data.calendarPage);
        setLoadError('');
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError('The church calendar is temporarily unavailable. Please try again shortly.');
        gooeyToast.error('Events could not load', { id: 'events-error', description: error.message });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    loadCalendar();
    window.addEventListener('focus', loadCalendar);
    return () => {
      pendingRequest?.abort();
      window.removeEventListener('focus', loadCalendar);
    };
  }, []);

  return (
    <main className="events-page">
      <section className="events-page__hero">
        <div className="container">
          <p className="eyebrow eyebrow--light"><span /> Church calendar</p>
          <h1>{calendarPage?.title || 'Gather, grow and worship with us.'}</h1>
          <p className="events-page__intro">{calendarPage?.introduction || 'Join us for worship every Sunday and find all published events at Pentecost Feyiase English Assembly.'}</p>
          {member?.role === 'admin' && (
            <Link className="button button--yellow events-page__manage" to="/admin#admin-calendar">
              <Pencil size={16} aria-hidden="true" /> Manage Events page
            </Link>
          )}
        </div>
      </section>
      <section className="section events-page__calendar">
        <div className="container">
          {service?.isLive && (
            <div className="live-calendar-banner">
              <div role="status"><LiveStatus isLive /><h2>{service.title}</h2></div>
              <Link to="/live" className="button button--red"><CirclePlay size={18} aria-hidden="true" /> Watch Live</Link>
            </div>
          )}
          {loading && <p className="events-page__empty" role="status">Loading the church calendar…</p>}
          {loadError && <p className="events-page__empty" role="status">{loadError}</p>}
          {!loading && !loadError && !events.length && <div className="events-page__empty"><CalendarDays /><h2>New events are coming soon.</h2><p>Every event published by the church administration team will appear here.</p></div>}
          <div className="events-page__list">
            {events.map((event) => {
              const startsAt = new Date(event.startsAt);
              const dateLabel = event.timeToBeConfirmed
                ? `${startsAt.toLocaleDateString('en-GH', { dateStyle: 'full', timeZone })} · Time to be confirmed`
                : startsAt.toLocaleString('en-GH', { dateStyle: 'full', timeStyle: 'short', timeZone });
              return (
                <article id={`event-${event._id}`} className={`calendar-event${event.past ? ' calendar-event--past' : ''}`} key={event._id}>
                  <div className="calendar-event__date">
                    <strong>{startsAt.toLocaleDateString('en-GH', { day: '2-digit', timeZone })}</strong>
                    <span>{startsAt.toLocaleDateString('en-GH', { month: 'short', timeZone })}</span>
                    <small>{startsAt.toLocaleDateString('en-GH', { year: 'numeric', timeZone })}</small>
                  </div>
                  <div className="calendar-event__content">
                    <span className="calendar-event__status">{event.status}</span>
                    <h2>{event.title}</h2>
                    {event.description && <p>{event.description}</p>}
                    <div className="calendar-event__meta">
                      <span><Clock3 /> <time dateTime={event.timeToBeConfirmed ? event.startsAt.slice(0, 10) : event.startsAt}>{dateLabel}</time></span>
                      <span><MapPin /> {event.location}</span>
                    </div>
                  </div>
                  <a className="button button--primary" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`} target="_blank" rel="noreferrer"><Navigation size={17} /> Directions</a>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
