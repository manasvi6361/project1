import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import { MapPin, Clock, View, Heart, CheckCircle2, Map as MapIcon, Globe, ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import {
  addFavourite,
  addVisited,
  getDestination,
  getDestinationMedia,
  getFavourites,
  getLanguages,
  getTimeline,
  getVisited,
  removeFavourite,
  removeVisited,
  trackEvent,
} from '../services/api';

function formatYear(year) {
  return year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`;
}

export default function LandmarkDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const [dest, setDest] = useState(null);
  const [media, setMedia] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [lang, setLang] = useState(user?.preferredLang || 'en');
  const [status, setStatus] = useState('loading');
  const [isFav, setIsFav] = useState(false);
  const [isVisited, setIsVisited] = useState(false);
  const [activeImage, setActiveImage] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    getLanguages()
      .then((langs) => setLanguages(langs))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStatus('loading');
    Promise.all([getDestination(id, lang), getDestinationMedia(id), getTimeline(id, lang)])
      .then(([d, m, tl]) => {
        setDest(d);
        setMedia(m);
        setTimeline(tl || []);
        setActiveImage(d.image || d.gallery?.[0]?.url || '');
        setStatus('ok');
        trackEvent({ type: 'landmark_view', destinationId: d.id });
      })
      .catch(() => setStatus('error'));
  }, [id, lang]);

  useEffect(() => {
    if (!user) {
      setIsFav(false);
      setIsVisited(false);
      return;
    }
    Promise.all([getFavourites(), getVisited()])
      .then(([favs, visits]) => {
        setIsFav(favs.some((f) => f.id === id));
        setIsVisited(visits.some((v) => v.id === id));
      })
      .catch(() => {});
  }, [user, id]);

  const toggleFav = async () => {
    if (!user) {
      setToast('Sign in to save favourites.');
      return;
    }
    try {
      if (isFav) {
        await removeFavourite(id);
        setIsFav(false);
        setToast('Removed from favourites');
      } else {
        await addFavourite(id);
        setIsFav(true);
        setToast('Saved to favourites');
      }
    } catch (err) {
      setToast(err.message);
    }
  };

  const toggleVisited = async () => {
    if (!user) {
      setToast('Sign in to track visited landmarks.');
      return;
    }
    try {
      if (isVisited) {
        await removeVisited(id);
        setIsVisited(false);
        setToast('Removed from visited');
      } else {
        await addVisited(id);
        setIsVisited(true);
        setToast('Marked as visited');
      }
    } catch (err) {
      setToast(err.message);
    }
  };

  if (status === 'loading') {
    return (
      <main className="container section">
        <div className="state">
          <div className="spinner" />
          Loading landmark details…
        </div>
      </main>
    );
  }

  if (status === 'error' || !dest) {
    return (
      <>
        <PageHeader eyebrow="Landmark" title="Destination not found" />
        <main className="container section">
          <div className="state">
            <p>We could not find this heritage destination.</p>
            <Link className="btn btn-primary" to="/explore">
              Back to Explore India
            </Link>
          </div>
        </main>
      </>
    );
  }

  const uploadedImages = media.filter((m) => m.type === 'image');
  const galleryItems = [
    ...(dest.gallery || []),
    ...uploadedImages.map((img) => ({ id: img.id, url: img.url, credit: img.credit || img.title, page: '' })),
  ];

  return (
    <>
      <PageHeader
        eyebrow={`${dest.region} · ${dest.category}`}
        title={dest.name}
        subtitle={`${dest.city}, ${dest.state}`}
      />
      <main className="container section">
        {languages.length > 1 && (
          <div className="row-between" style={{ marginBottom: '1.2rem' }}>
            <div className="badge-row">
              <Globe size={16} color="var(--gold-700)" />
              <span style={{ fontSize: '.9rem', fontWeight: 600 }}>Language:</span>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select guide language"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <section className="detail-hero">
          <div>
            <SmartImage src={activeImage || dest.image} alt={dest.name} className="detail-cover" />
            {dest.attribution && <div className="attribution">{dest.attribution}</div>}
          </div>

          <div className="card card-body">
            <div className="badge-row" style={{ marginBottom: '.7rem' }}>
              <span className="chip emerald">{dest.category}</span>
              <span className="chip">{dest.region}</span>
            </div>
            <h2>About {dest.name}</h2>
            <p style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={16} color="var(--gold-700)" />
              {dest.city}, {dest.state} ({dest.lat.toFixed(4)}, {dest.lng.toFixed(4)})
            </p>
            <p>{dest.summary}</p>
            <h3>Historical & Cultural Significance</h3>
            <p style={{ color: 'var(--ink-muted)' }}>{dest.significance}</p>

            <div className="action-bar">
              <Link className="btn btn-primary" to={`/ar/${dest.id}`}>
                <View size={17} /> AR Experience {dest.arAvailable ? `(${dest.arCount})` : ''}
              </Link>
              <Link className="btn btn-gold" to={`/timeline/${dest.id}`}>
                <Clock size={17} /> Historical Timeline ({timeline.length || dest.timelineCount || 0})
              </Link>
              <Link className="btn btn-ghost" to={`/map/all?focus=${dest.id}`}>
                <MapIcon size={17} /> Show on Map
              </Link>
            </div>

            <div className="action-bar" style={{ paddingTop: '1rem', borderTop: '1px solid var(--line-soft)' }}>
              <button
                type="button"
                className={`btn btn-sm ${isFav ? 'btn-gold' : 'btn-ghost'}`}
                onClick={toggleFav}
              >
                <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
                {isFav ? 'Saved in Favourites' : 'Add to Favourites'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${isVisited ? 'btn-primary' : 'btn-ghost'}`}
                onClick={toggleVisited}
              >
                <CheckCircle2 size={15} />
                {isVisited ? 'Marked Visited' : 'Mark as Visited'}
              </button>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="row-between">
            <div>
              <span className="eyebrow">Chronology</span>
              <h2>Historical Timeline</h2>
            </div>
            <Link className="btn btn-ghost btn-sm" to={`/timeline/${dest.id}`}>
              Full Timeline <ArrowRight size={15} />
            </Link>
          </div>
          <div className="divider left" aria-hidden="true">
            ◆
          </div>
          {timeline.length > 0 ? (
            <div className="timeline">
              {timeline.map((ev) => (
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
          ) : (
            <div className="card card-body" style={{ color: 'var(--ink-muted)' }}>
              No historical timeline events have been added for this landmark yet.
            </div>
          )}
        </section>

        <section className="section" style={{ paddingBottom: 0 }}>
          <span className="eyebrow">Photographs</span>
          <h2>Landmark Gallery</h2>
          <div className="divider left" aria-hidden="true">
            ◆
          </div>
          {galleryItems.length > 0 ? (
            <div className="gallery-grid">
              {galleryItems.map((img, i) => (
                <div key={img.id || i} className="card">
                  <SmartImage
                    src={img.url}
                    alt={`${dest.name} photograph ${i + 1}`}
                    className="gallery-thumb"
                    onClick={() => setActiveImage(img.url)}
                  />
                  {img.credit && (
                    <div className="attribution">
                      {img.credit}
                      {img.page && (
                        <>
                          {' · '}
                          <a href={img.page} target="_blank" rel="noreferrer">
                            Source
                          </a>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="card card-body" style={{ color: 'var(--ink-muted)' }}>
              No verified gallery photographs have been added for this landmark yet.
            </div>
          )}
        </section>
      </main>
      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </>
  );
}
