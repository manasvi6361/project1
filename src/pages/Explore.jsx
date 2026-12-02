import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DestinationCard from '../components/DestinationCard';
import { getDestinations } from '../services/api';
import { regions } from '../data/destinations';

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [q, setQ] = useState(() => searchParams.get('q') || '');
  const [region, setRegion] = useState(() => searchParams.get('region') || 'All');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'All');

  const load = () => {
    setStatus('loading');
    getDestinations()
      .then((d) => {
        setItems(d);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const categories = useMemo(() => {
    const set = new Set(items.map((d) => d.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [items]);

  const list = useMemo(
    () =>
      items.filter(
        (d) =>
          (region === 'All' || d.region === region) &&
          (category === 'All' || d.category === category) &&
          `${d.name} ${d.city} ${d.state}`.toLowerCase().includes(q.toLowerCase())
      ),
    [items, q, region, category]
  );

  const updateCategory = (nextCat) => {
    setCategory(nextCat);
    const next = new URLSearchParams(searchParams);
    if (nextCat === 'All') next.delete('category');
    else next.set('category', nextCat);
    setSearchParams(next, { replace: true });
  };

  const updateRegion = (nextReg) => {
    setRegion(nextReg);
    const next = new URLSearchParams(searchParams);
    if (nextReg === 'All') next.delete('region');
    else next.set('region', nextReg);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader
        eyebrow="Explore India"
        title="Monuments & landscapes"
        subtitle="Search across forts, temples, palaces and natural wonders."
      />
      <main className="container section">
        <div className="toolbar">
          <label className="search">
            <Search size={18} color="var(--gold-700)" />
            <span className="sr">Search destinations</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, city or state"
            />
          </label>

          <label style={{ minWidth: 200 }}>
            <span className="sr">Filter by category</span>
            <select
              className="select"
              value={category}
              onChange={(e) => updateCategory(e.target.value)}
              aria-label="Filter by category"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginBottom: '1.5rem' }} role="group" aria-label="Filter by region">
          {['All', ...regions].map((r) => (
            <button key={r} className="chip" aria-pressed={region === r} onClick={() => updateRegion(r)}>
              {r}
            </button>
          ))}
        </div>

        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading destinations…
          </div>
        )}
        {status === 'error' && (
          <div className="state">
            Couldn’t load destinations.{' '}
            <button className="btn btn-ghost" onClick={load}>
              Try again
            </button>
          </div>
        )}
        {status === 'ok' &&
          (list.length ? (
            <>
              <p style={{ color: 'var(--ink-muted)', fontSize: '.9rem', marginBottom: '1rem' }}>
                Showing {list.length} of {items.length} destinations
              </p>
              <div className="grid">
                {list.map((d) => (
                  <DestinationCard key={d.id} d={d} />
                ))}
              </div>
            </>
          ) : (
            <div className="state">
              <p>No destinations match your search.</p>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQ('');
                  updateRegion('All');
                  updateCategory('All');
                }}
              >
                Reset filters
              </button>
            </div>
          ))}
      </main>
    </>
  );
}
