import { ArrowRight, CalendarDays, Clock3, HeartHandshake, MapPin, Play, WalletCards } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SermonCard({ sermon }) {
  return <article className="content-card sermon-card">
    <div className="sermon-card__visual" style={sermon.thumbnailUrl ? { backgroundImage: `linear-gradient(rgba(8,0,94,.12),rgba(8,0,94,.25)), url(${sermon.thumbnailUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}><span className="card-kicker">{sermon.category}</span>{sermon.videoUrl ? <a className="sermon-card__play" href={sermon.videoUrl} target="_blank" rel="noreferrer" aria-label={`Play ${sermon.title}`}><Play fill="currentColor" /></a> : <button aria-label={`Play ${sermon.title}`}><Play fill="currentColor" /></button>}</div>
    <div className="content-card__body"><p className="meta">{sermon.date}</p><h3>{sermon.title}</h3><p>{sermon.preacher} · {sermon.scripture}</p><a href={sermon.videoUrl || '/sermons'} target={sermon.videoUrl ? '_blank' : undefined} rel={sermon.videoUrl ? 'noreferrer' : undefined}>Watch sermon <ArrowRight /></a></div>
  </article>;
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
