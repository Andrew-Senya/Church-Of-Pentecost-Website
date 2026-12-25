import { useState } from 'react';
import { ArrowRight, CirclePlay, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import VideoHero from '../components/VideoHero';
import LiveStatus from '../components/LiveStatus';
import { useLiveService } from '../hooks/useLiveService';
import { useAuth } from '../context/AuthContext';
import './live.css';

function Broadcast({ service }) {
  const [playing, setPlaying] = useState(false);
  return (
    <>
      {service.embedUrl && (
        <div className="live-player">
          {playing ? (
            <iframe
              src={`${service.embedUrl}?autoplay=1&playsinline=1`}
              title={`${service.title} live stream`}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <button className="button button--yellow" type="button" onClick={() => setPlaying(true)}>
              <CirclePlay size={21} aria-hidden="true" /> Play live stream
            </button>
          )}
        </div>
      )}
      <a className={`button ${service.embedUrl ? 'button--white' : 'button--primary'}`} href={service.streamUrl} target="_blank" rel="noreferrer">
        Open broadcast in a new tab <ArrowRight size={17} aria-hidden="true" />
      </a>
    </>
  );
}

export default function LivePage() {
  const { service, loading } = useLiveService();
  const { member } = useAuth();

  return (
    <main className="live-page">
      <VideoHero livePage service={service} />
      <section className="section live-section" id="live-stream" aria-labelledby="live-stream-title">
        <div className="container">
          <div className="live-stream-card">
            <div className="live-stream-card__header">
              <div>
                {service?.isLive && <LiveStatus isLive />}
                <h2 id="live-stream-title">{service?.isLive ? service.title : 'Live service'}</h2>
              </div>
              {member?.role === 'admin' && <Link className="text-link" to="/admin#admin-live">Manage live service</Link>}
            </div>
            {service?.isLive ? (
              <Broadcast key={`${service.startedAt}-${service.streamUrl}`} service={service} />
            ) : (
              <div className="live-stream-card__offline">
                <Radio aria-hidden="true" />
                <p role="status">
                  {loading ? 'Checking the live service status…' : service ? 'There is no live broadcast right now.' : 'Live service status is temporarily unavailable.'}
                </p>
                <div className="live-links">
                  <Link className="button button--primary" to="/events">See service times</Link>
                  <Link className="button button--white" to="/sermons">Browse sermons</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
