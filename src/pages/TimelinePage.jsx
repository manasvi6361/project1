import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { getDestination, getTimeline } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatYear(year) {
  if (year < 0) return `${Math.abs(year)} BCE`;
  return `${year} CE`;
}

export default function TimelinePage() {
  const { landmarkId } = useParams();
  const { user } = useAuth();
  const [dest, setDest] = useState(null);
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    setStatus('loading');
    const lang = user?.preferredLang || 'en';
    Promise.all([getDestination(landmarkId, lang), getTimeline(landmarkId, lang)])
      .then(([d, ev]) => {
        setDest(d);
        setEvents(ev);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, [landmarkId, user?.preferredLang]);

  return (
    <>
      <PageHeader
        eyebrow="Historical Timeline"
        title={dest ? dest.name : 'Chronology'}
        subtitle={dest ? `${dest.city}, ${dest.state} — verified historical milestones` : 'Chronological heritage records'}
      />
      <main className="container section">
        <div style={{ marginBottom: '1.2rem' }}>
          <Link className="btn btn-ghost btn-sm" to={`/landmark/${landmarkId}`}>
            <ArrowLeft size={15} /> Back to Landmark
          </Link>
        </div>

        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading historical timeline…
          </div>
        )}

        {status === 'error' && (
          <div className="state">Couldn’t load the historical timeline for this landmark.</div>
        )}

        {status === 'ok' && events.length === 0 && (
          <div className="card card-body state" style={{ maxWidth: 640, marginInline: 'auto' }}>
            <BookOpen size={32} color="var(--gold-700)" style={{ marginInline: 'auto', marginBottom: '.6rem' }} />
            <h3>No timeline events recorded yet</h3>
            <p>
              Historical timeline events are curated and published by administrators with verified source citations.
              None have been added for this landmark yet.
            </p>
            <Link className="btn btn-primary btn-sm" to={`/landmark/${landmarkId}`}>
              Return to Landmark Details
            </Link>
          </div>
        )}

        {status === 'ok' && events.length > 0 && (
          <div className="timeline">
            {events.map((ev) => (
              <article key={ev.id} className="timeline-item">
                <span className="timeline-year">{formatYear(ev.year)}</span>
                <h3>{ev.title}</h3>
                <p style={{ marginBottom: 0 }}>{ev.description}</p>
                {ev.sourceNote && (
                  <div className="timeline-source">
                    <strong>Source:</strong> {ev.sourceNote}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
