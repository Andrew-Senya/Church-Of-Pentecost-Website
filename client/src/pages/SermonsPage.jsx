import { useEffect, useState } from 'react';
import { gooeyToast } from 'goey-toast';
import { Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SermonCard } from '../components/Cards';
import { useAuth } from '../context/AuthContext';
import { fallbackContent } from '../data/content';

const API = import.meta.env.VITE_API_URL || '/api';

export default function SermonsPage() {
  const { member } = useAuth();
  const [content, setContent] = useState(null);
  const sermons = content?.sermons || [];

  useEffect(() => {
    const controller = new AbortController();
    async function loadSermons() {
      try {
        const response = await fetch(`${API}/content`, { signal: controller.signal });
        if (!response.ok) throw new Error('The sermon library is temporarily unavailable.');
        const content = await response.json();
        if (!controller.signal.aborted) setContent(content);
      } catch (error) {
        if (controller.signal.aborted) return;
        setContent(fallbackContent);
        gooeyToast.error('Sermons could not load', { description: error.message });
      }
    }
    loadSermons();
    return () => controller.abort();
  }, []);

  return (
    <main className="sermons-page">
      <section className="simple-page sermons-page__hero">
        <div className="simple-page__pattern" aria-hidden="true" />
        <div className="container simple-page__content">
          <p className="eyebrow eyebrow--light"><span /> Grow in the Word</p>
          <h1>{content?.sermonsPage?.title || 'Sermon library'}</h1>
          <p>{content?.sermonsPage?.introduction || 'Find messages from our worship services and watch available recordings.'}</p>
          {member?.role === 'admin' && (
            <Link className="button button--yellow" to="/admin#admin-sermons">
              <Pencil size={16} aria-hidden="true" /> Manage Sermons page
            </Link>
          )}
        </div>
      </section>
      <section className="section sermons" aria-label="Sermon messages">
        <div className="container">
          {content === null && <p role="status">Loading sermons…</p>}
          {content && sermons.length === 0 && <p>No sermons have been published yet.</p>}
          {sermons.length > 0 && (
            <div className="cards-grid">
              {sermons.map(sermon => <SermonCard sermon={sermon} key={sermon._id || sermon.title} />)}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
