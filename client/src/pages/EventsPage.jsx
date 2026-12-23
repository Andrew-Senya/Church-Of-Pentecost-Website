import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, MapPin, Navigation } from 'lucide-react';
import { gooeyToast } from 'goey-toast';

const API = import.meta.env.VITE_API_URL || '/api';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/events`)
      .then(response => response.ok ? response.json() : Promise.reject(new Error('The church calendar is temporarily unavailable.')))
      .then(data => setEvents(data.events || []))
      .catch(error => gooeyToast.error('Events could not load', { description: error.message }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="events-page">
      <section className="events-page__hero">
        <div className="container">
          <p className="eyebrow eyebrow--light"><span /> Church calendar</p>
          <h1>Gather, grow and worship with us.</h1>
          <p>Explore upcoming services, prayer gatherings and fellowship events at Pentecost Feyiase English Assembly.</p>
        </div>
      </section>
      <section className="section events-page__calendar">
        <div className="container">
          {loading && <p className="events-page__empty">Loading upcoming events…</p>}
          {!loading && !events.length && <div className="events-page__empty"><CalendarDays /><h2>New events are coming soon.</h2><p>The church administration team is updating the calendar. Please check again shortly.</p></div>}
          <div className="events-page__list">
            {events.map((event) => {
              const startsAt = new Date(event.startsAt);
              return (
                <article id={`event-${event._id}`} className="calendar-event" key={event._id}>
                  <div className="calendar-event__date">
                    <strong>{startsAt.toLocaleDateString('en-GH', { day: '2-digit' })}</strong>
                    <span>{startsAt.toLocaleDateString('en-GH', { month: 'short' }).toUpperCase()}</span>
                    <small>{startsAt.toLocaleDateString('en-GH', { year: 'numeric' })}</small>
                  </div>
                  <div className="calendar-event__content">
                    <h2>{event.title}</h2>
                    <p>{event.description}</p>
                    <div className="calendar-event__meta">
                      <span><Clock3 /> {startsAt.toLocaleString('en-GH', { dateStyle: 'full', timeStyle: 'short' })}</span>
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
