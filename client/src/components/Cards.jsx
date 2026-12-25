import { ArrowRight, BookOpen, CalendarDays, Clock3, Download, HeartHandshake, MapPin, Play, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || '/api';

export function SermonCard({ sermon }) {
  const { member, loading } = useAuth();
  const thumbnailStyle = sermon.thumbnailUrl ? {
    backgroundImage: `linear-gradient(rgba(8,0,94,.12),rgba(8,0,94,.25)), url(${sermon.thumbnailUrl})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  } : undefined;
  const details = [sermon.preacher, sermon.scripture].filter(Boolean).join(' · ');

  return (
    <article className="content-card sermon-card">
      <div className="sermon-card__visual" style={thumbnailStyle}>
        {sermon.category && <span className="card-kicker">{sermon.category}</span>}
        {sermon.videoUrl ? (
          <a className="sermon-card__play" href={sermon.videoUrl} target="_blank" rel="noreferrer" aria-label={`Play ${sermon.title}`}>
            <Play fill="currentColor" aria-hidden="true" />
          </a>
        ) : <BookOpen className="sermon-card__icon" aria-hidden="true" />}
      </div>
      <div className="content-card__body">
        {sermon.date && <p className="meta">{sermon.date}</p>}
        <h3>{sermon.title}</h3>
        {details && <p>{details}</p>}
        <div className="sermon-card__actions">
          {sermon.videoUrl && (
            <a href={sermon.videoUrl} target="_blank" rel="noreferrer" aria-label={`Watch ${sermon.title}`}>
              Watch sermon <ArrowRight aria-hidden="true" />
            </a>
          )}
          {sermon.downloadName && !loading && (
            member ? (
              <a href={`${API}/member/sermons/${encodeURIComponent(sermon._id)}/download`} aria-label={`Download ${sermon.title}`}>
                <Download aria-hidden="true" /> Download sermon
              </a>
            ) : (
              <Link to="/login" state={{ from: '/sermons' }}>Sign in to download <ArrowRight aria-hidden="true" /></Link>
            )
          )}
          {!sermon.videoUrl && !sermon.downloadName && <p className="sermon-card__status">Recording unavailable</p>}
        </div>
      </div>
    </article>
  );
}

export function EventCard({ event, index }) {
  return <article className="event-card">
    <div className={`event-card__art event-card__art--${index + 1}`}><CalendarDays /><span className="event-card__date"><strong>{event.day}</strong>{event.month}</span></div>
    <div className="event-card__body"><h3>{event.title}</h3><p><Clock3 /> {event.time}</p><p><MapPin /> {event.location}</p><a href={event._id ? `/events#event-${event._id}` : '/events'}>View event <ArrowRight /></a></div>
  </article>;
}

const givingIcons = { Tithe: WalletCards, Offering: HeartHandshake, 'Welfare Contributions': HeartHandshake };
export function GivingCard({ item }) {
  const { member } = useAuth();
  const Icon = givingIcons[item.title];
  const tithe = item.title === 'Tithe';
  return <article className="giving-card"><span className="giving-card__icon"><Icon /></span><h3>{item.title}</h3><p>{item.copy}</p><a href={tithe ? '/member' : '/give'} className="button button--yellow">{tithe && !member ? 'Sign in to tithe' : 'Give now'} <ArrowRight size={17} /></a></article>;
}
