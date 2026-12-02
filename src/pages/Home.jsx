import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Map, Compass, Clock, ArrowRight, Sparkles } from 'lucide-react';
import DestinationCard from '../components/DestinationCard';
import { getDestinations, getRoutes } from '../services/api';

export default function Home() {
  const [items, setItems] = useState([]);
  const [allDests, setAllDests] = useState([]);
  const [routes, setRoutes] = useState([]);

  useEffect(() => {
    getDestinations()
      .then((d) => {
        setAllDests(d);
        setItems(d.slice(0, 3));
      })
      .catch(() => {});
    getRoutes()
      .then((r) => setRoutes(r.slice(0, 3)))
      .catch(() => {});
  }, []);

  const categories = Object.entries(
    allDests.reduce((acc, d) => {
      acc[d.category] = (acc[d.category] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const feats = [
    [Compass, 'Explore India', 'Search monuments and landscapes across five regions.', '/explore'],
    [Map, 'Heritage routes', 'Curated journeys linking landmarks.', '/routes'],
    [Clock, 'Stories in time', 'Timelines and AR storytelling, landmark by landmark.', '/map'],
  ];

  return (
    <>
      <section className="hero">
        <div className="container reveal">
          <span className="eyebrow">Digital Heritage Guide</span>
          <h1>
            Walk through <em className="accent" style={{ color: 'var(--gold-500)' }}>centuries</em>
            <br />
            of Indian history.
          </h1>
          <div className="divider left" aria-hidden="true">
            ◆
          </div>
          <p className="lead">
            Discover forts, temples, palaces and landscapes with guided routes, maps and immersive storytelling.
          </p>
          <div style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap' }}>
            <Link className="btn btn-gold" to="/explore">
              Explore India
            </Link>
            <Link className="btn btn-ghost" style={{ color: 'var(--gold-100)' }} to="/register">
              Create account
            </Link>
          </div>
        </div>
      </section>

      <section className="container section">
        <span className="eyebrow">What you can do</span>
        <h2>A guide worthy of the monuments</h2>
        <div className="divider left" aria-hidden="true">
          ◆
        </div>
        <div className="grid">
          {feats.map(([I, t, p, to]) => (
            <Link key={t} to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="card interactive card-body">
                <I size={28} color="var(--gold-700)" />
                <h3 style={{ marginTop: '.8rem' }}>{t}</h3>
                <p style={{ color: 'var(--ink-muted)' }}>{p}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section" style={{ paddingTop: 0 }}>
        <div className="row-between" style={{ marginBottom: '.5rem' }}>
          <div>
            <span className="eyebrow">Featured</span>
            <h2>Begin with these</h2>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/explore">
            View all {allDests.length || 32} destinations <ArrowRight size={15} />
          </Link>
        </div>
        <div className="divider left" aria-hidden="true">
          ◆
        </div>
        <div className="grid">
          {items.map((d) => (
            <DestinationCard key={d.id} d={d} />
          ))}
        </div>
      </section>

      {routes.length > 0 && (
        <section className="container section" style={{ paddingTop: 0 }}>
          <div className="row-between" style={{ marginBottom: '.5rem' }}>
            <div>
              <span className="eyebrow">Curated Journeys</span>
              <h2>Popular heritage routes</h2>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/routes">
              All routes <ArrowRight size={15} />
            </Link>
          </div>
          <div className="divider left" aria-hidden="true">
            ◆
          </div>
          <div className="grid">
            {routes.map((route) => (
              <article key={route.id} className="card interactive card-body">
                <div className="badge-row" style={{ marginBottom: '.6rem' }}>
                  <span className="chip emerald">{route.difficulty}</span>
                  <span className="chip">{route.durationHours} hrs</span>
                  <span className="chip">{route.stops?.length || 0} stops</span>
                </div>
                <h3>{route.title}</h3>
                <p style={{ color: 'var(--ink-muted)' }}>{route.description}</p>
                <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                  <Link className="btn btn-primary btn-sm" to={`/map/${route.id}`}>
                    Open on Map
                  </Link>
                  <Link className="btn btn-ghost btn-sm" to="/routes">
                    Explore stops
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="container section" style={{ paddingTop: 0 }}>
          <span className="eyebrow">By Architecture & Terrain</span>
          <h2>Destination categories</h2>
          <div className="divider left" aria-hidden="true">
            ◆
          </div>
          <div className="cat-grid">
            {categories.map(([cat, count]) => (
              <Link key={cat} className="cat-tile" to={`/explore?category=${encodeURIComponent(cat)}`}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--emerald-950)' }}>
                  {cat}
                </strong>
                <span style={{ fontSize: '.84rem', color: 'var(--gold-700)', fontWeight: 600 }}>
                  {count} {count === 1 ? 'site' : 'sites'} →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container section" style={{ paddingTop: 0 }}>
        <div className="about-panel">
          <div className="badge-row" style={{ marginBottom: '.6rem' }}>
            <Sparkles size={18} color="var(--gold-500)" />
            <span className="eyebrow" style={{ color: 'var(--gold-500)' }}>
              About Heritage Route
            </span>
          </div>
          <h2>Preserving India’s living heritage in context</h2>
          <p className="lead">
            Heritage Route brings together 32 iconic destinations across five Indian regions—combining interactive
            OpenStreetMap trails, cited historical timelines, audio storytelling, and browser-based 3D & AR
            exploration in one calm digital companion.
          </p>
          <div style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap', marginTop: '1.2rem' }}>
            <Link className="btn btn-gold" to="/map">
              Open Interactive Map
            </Link>
            <Link className="btn btn-ghost" style={{ color: 'var(--gold-100)' }} to="/routes">
              Browse Heritage Routes
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
