import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, Map as MapIcon, ChevronDown, ChevronUp } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import { getRoutes } from '../services/api';

export default function RoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [status, setStatus] = useState('loading');
  const [expandedId, setExpandedId] = useState(null);

  const load = () => {
    setStatus('loading');
    getRoutes()
      .then((data) => {
        setRoutes(data);
        if (data.length > 0) setExpandedId(data[0].id);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  return (
    <>
      <PageHeader
        eyebrow="Curated Heritage Trails"
        title="Heritage Routes"
        subtitle="Explore multi-stop journeys linking India’s monuments, forts, temples, and landscapes."
      />
      <main className="container section">
        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading heritage routes…
          </div>
        )}

        {status === 'error' && (
          <div className="state">
            Couldn’t load heritage routes.{' '}
            <button className="btn btn-ghost" onClick={load}>
              Try again
            </button>
          </div>
        )}

        {status === 'ok' && routes.length === 0 && (
          <div className="state">
            <p>No heritage routes have been published yet.</p>
            <Link className="btn btn-primary" to="/explore">
              Explore Destinations
            </Link>
          </div>
        )}

        {status === 'ok' && routes.length > 0 && (
          <div className="stack" style={{ gap: '1.5rem' }}>
            {routes.map((route) => {
              const isOpen = expandedId === route.id;
              const cover =
                route.coverImage || route.stops?.find((s) => s.destination?.image)?.destination?.image || '';

              return (
                <article key={route.id} className="gold-frame">
                  <div className="inner card-body">
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <div style={{ flex: '1 1 320px' }}>
                        <div className="badge-row" style={{ marginBottom: '.6rem' }}>
                          <span className="chip emerald">{route.difficulty}</span>
                          <span className="chip">
                            <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            {route.durationHours} hrs
                          </span>
                          <span className="chip">{route.stops?.length || 0} stops</span>
                        </div>
                        <h2>{route.title}</h2>
                        <p style={{ color: 'var(--ink-muted)' }}>{route.description}</p>
                        <div style={{ display: 'flex', gap: '.7rem', flexWrap: 'wrap' }}>
                          <Link className="btn btn-primary btn-sm" to={`/map/${route.id}`}>
                            <MapIcon size={16} /> Open Route on Map
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setExpandedId(isOpen ? null : route.id)}
                          >
                            {isOpen ? (
                              <>
                                Hide Stops <ChevronUp size={16} />
                              </>
                            ) : (
                              <>
                                Explore Stops <ChevronDown size={16} />
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {cover && (
                        <div style={{ width: 260, flexShrink: 0 }}>
                          <SmartImage
                            src={cover}
                            alt={route.title}
                            className="card-media"
                            style={{ borderRadius: 'var(--radius-md)' }}
                          />
                        </div>
                      )}
                    </div>

                    {isOpen && (
                      <div style={{ marginTop: '1.4rem', paddingTop: '1.2rem', borderTop: '1px solid var(--line-soft)' }}>
                        <h3 style={{ marginBottom: '.8rem' }}>Route Itinerary</h3>
                        {route.stops?.length ? (
                          <ol className="stop-list">
                            {route.stops.map((stop, idx) => (
                              <li key={stop.id || `${stop.destinationId}-${idx}`} className="stop-item">
                                <span className="stop-num">{idx + 1}</span>
                                <div style={{ flex: 1 }}>
                                  <div className="row-between">
                                    <strong>{stop.destination?.name || stop.destinationId}</strong>
                                    {stop.destination && (
                                      <span style={{ fontSize: '.84rem', color: 'var(--ink-muted)' }}>
                                        {stop.destination.city}, {stop.destination.state}
                                      </span>
                                    )}
                                  </div>
                                  {stop.note && (
                                    <p style={{ margin: '.25rem 0 .4rem', color: 'var(--ink-muted)', fontSize: '.92rem' }}>
                                      {stop.note}
                                    </p>
                                  )}
                                  <Link className="btn btn-ghost btn-sm" to={`/landmark/${stop.destinationId}`}>
                                    <Compass size={14} /> View Landmark
                                  </Link>
                                </div>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p style={{ color: 'var(--ink-muted)' }}>No stops configured for this route.</p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
