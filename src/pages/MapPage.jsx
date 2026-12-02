import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { MapPin, Navigation, Compass } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import { getDestinations, getRoute, getRoutes, trackEvent } from '../services/api';

function createMarkerIcon(label, active = false) {
  return L.divIcon({
    className: '',
    html: `<div class="hr-marker${active ? ' active' : ''}">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

function FitBoundsController({ points, selected }) {
  const map = useMap();

  useEffect(() => {
    if (selected && Number.isFinite(selected.lat) && Number.isFinite(selected.lng)) {
      map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 8), { duration: 0.6 });
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 10);
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [45, 45], maxZoom: 11 });
    }
  }, [map, points, selected]);

  return null;
}

export default function MapPage() {
  const { routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [activeRoute, setActiveRoute] = useState(null);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('loading');

  const focusId = searchParams.get('focus');
  const isAllMode = !routeId || routeId === 'all';

  useEffect(() => {
    setStatus('loading');
    Promise.all([getDestinations(), getRoutes()])
      .then(async ([dests, routeList]) => {
        setDestinations(dests);
        setRoutes(routeList);

        if (!isAllMode) {
          const r = routeList.find((x) => x.id === routeId) || (await getRoute(routeId));
          setActiveRoute(r);
          if (r?.stops?.[0]?.destination) {
            setSelected(r.stops[0].destination);
          }
          trackEvent({ type: 'route_view', routeId: r.id });
        } else {
          setActiveRoute(null);
          if (focusId) {
            const target = dests.find((d) => d.id === focusId);
            if (target) setSelected(target);
          } else if (dests.length > 0) {
            setSelected(dests[0]);
          }
        }
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, [routeId, isAllMode, focusId]);

  const mapStops = useMemo(() => {
    if (activeRoute?.stops?.length) {
      return activeRoute.stops
        .filter((s) => s.destination && Number.isFinite(s.destination.lat) && Number.isFinite(s.destination.lng))
        .map((s, idx) => ({
          ...s.destination,
          stopNumber: idx + 1,
          stopNote: s.note,
        }));
    }
    return destinations.filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lng));
  }, [activeRoute, destinations]);

  const polylinePoints = useMemo(() => {
    if (!activeRoute) return [];
    return mapStops.map((s) => [s.lat, s.lng]);
  }, [activeRoute, mapStops]);

  const boundsPoints = useMemo(() => mapStops.map((s) => [s.lat, s.lng]), [mapStops]);

  return (
    <>
      <PageHeader
        eyebrow="Interactive Atlas"
        title={activeRoute ? activeRoute.title : 'Heritage Map of India'}
        subtitle={
          activeRoute
            ? activeRoute.description
            : 'Select any landmark marker or switch to a curated heritage route.'
        }
      />
      <main className="container section">
        <div className="toolbar" style={{ marginBottom: '1.2rem' }}>
          <label style={{ minWidth: 280, flex: '0 1 380px' }}>
            <span className="form-label">Display Mode / Route</span>
            <select
              className="select"
              value={isAllMode ? 'all' : routeId}
              onChange={(e) => {
                const val = e.target.value;
                navigate(val === 'all' ? '/map' : `/map/${val}`);
              }}
            >
              <option value="all">All Published Destinations ({destinations.length})</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  Route: {r.title} ({r.stops?.length || 0} stops)
                </option>
              ))}
            </select>
          </label>
          {activeRoute && (
            <div className="badge-row" style={{ marginTop: '1.4rem' }}>
              <span className="chip emerald">{activeRoute.difficulty}</span>
              <span className="chip">{activeRoute.durationHours} hrs</span>
              <span className="chip">{mapStops.length} stops</span>
            </div>
          )}
        </div>

        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading map and coordinates…
          </div>
        )}

        {status === 'error' && (
          <div className="state">Couldn’t load map data. Please refresh and try again.</div>
        )}

        {status === 'ok' && (
          <div className="map-layout">
            <div className="map-canvas">
              <MapContainer center={[22.5, 79.0]} zoom={5} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitBoundsController points={boundsPoints} selected={focusId ? selected : null} />
                {polylinePoints.length > 1 && (
                  <Polyline positions={polylinePoints} pathOptions={{ color: '#064e3b', weight: 4, dashArray: '8 6' }} />
                )}
                {mapStops.map((item, idx) => (
                  <Marker
                    key={item.id}
                    position={[item.lat, item.lng]}
                    icon={createMarkerIcon(activeRoute ? String(item.stopNumber) : String(idx + 1), selected?.id === item.id)}
                    eventHandlers={{
                      click: () => setSelected(item),
                    }}
                  >
                    <Popup>
                      <strong>{item.name}</strong>
                      <br />
                      {item.city}, {item.state}
                      <br />
                      <Link to={`/landmark/${item.id}`}>Open Landmark →</Link>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            <aside className="map-sidebar">
              {selected ? (
                <div className="stack">
                  <SmartImage
                    src={selected.image}
                    alt={selected.name}
                    className="card-media"
                    style={{ borderRadius: 'var(--radius-md)' }}
                  />
                  <div>
                    <span className="chip emerald">{selected.category}</span>
                    <span className="chip">{selected.region}</span>
                  </div>
                  <h3 style={{ margin: 0 }}>{selected.name}</h3>
                  <p style={{ color: 'var(--ink-muted)', fontSize: '.9rem', margin: 0, display: 'flex', gap: 5, alignItems: 'center' }}>
                    <MapPin size={14} color="var(--gold-700)" />
                    {selected.city}, {selected.state}
                  </p>
                  <p style={{ fontSize: '.93rem', margin: 0 }}>{selected.summary}</p>
                  <p style={{ fontSize: '.84rem', color: 'var(--ink-muted)', margin: 0 }}>
                    Coordinates: {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                  </p>
                  <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                    <Link className="btn btn-primary btn-sm" to={`/landmark/${selected.id}`}>
                      <Compass size={14} /> Details
                    </Link>
                    <Link className="btn btn-ghost btn-sm" to={`/timeline/${selected.id}`}>
                      Timeline
                    </Link>
                    <Link className="btn btn-ghost btn-sm" to={`/ar/${selected.id}`}>
                      AR View
                    </Link>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--ink-muted)' }}>Select a marker on the map to inspect a destination.</p>
              )}

              {activeRoute && mapStops.length > 0 && (
                <div style={{ marginTop: '1.4rem', paddingTop: '1rem', borderTop: '1px solid var(--line-soft)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Navigation size={15} color="var(--gold-700)" /> Route Stops
                  </h4>
                  <ol className="stop-list">
                    {mapStops.map((stop) => (
                      <li
                        key={stop.id}
                        className="stop-item"
                        style={{
                          cursor: 'pointer',
                          borderColor: selected?.id === stop.id ? 'var(--gold-500)' : undefined,
                        }}
                        onClick={() => setSelected(stop)}
                      >
                        <span className="stop-num">{stop.stopNumber}</span>
                        <div>
                          <strong style={{ fontSize: '.92rem' }}>{stop.name}</strong>
                          <div style={{ fontSize: '.8rem', color: 'var(--ink-muted)' }}>{stop.city}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
