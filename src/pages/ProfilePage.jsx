import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, CheckCircle2, Trash2, User } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import {
  getFavourites,
  getLanguages,
  getProfile,
  getVisited,
  removeFavourite,
  removeVisited,
  updateProfile,
} from '../services/api';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [preferredLang, setPreferredLang] = useState(user?.preferredLang || 'en');
  const [languages, setLanguages] = useState([{ code: 'en', name: 'English' }]);
  const [favourites, setFavourites] = useState([]);
  const [visited, setVisited] = useState([]);
  const [status, setStatus] = useState('loading');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setStatus('loading');
    Promise.all([getProfile(), getLanguages(), getFavourites(), getVisited()])
      .then(([prof, langs, favs, vis]) => {
        if (prof) {
          setName(prof.name);
          setPreferredLang(prof.preferredLang || 'en');
        }
        if (langs?.length) setLanguages(langs);
        setFavourites(favs || []);
        setVisited(vis || []);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setToast('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile({ name: name.trim(), preferredLang });
      updateUser(updated);
      setToast('Profile updated');
    } catch (err) {
      setToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFav = async (id) => {
    await removeFavourite(id);
    setFavourites((prev) => prev.filter((d) => d.id !== id));
    setToast('Removed from favourites');
  };

  const handleRemoveVisited = async (id) => {
    await removeVisited(id);
    setVisited((prev) => prev.filter((d) => d.id !== id));
    setToast('Removed from visited');
  };

  return (
    <>
      <PageHeader
        eyebrow="Traveller Profile"
        title={user?.name || 'My Profile'}
        subtitle={`${user?.email || ''} · ${user?.role === 'admin' ? 'Administrator' : 'Tourist'}`}
      />
      <main className="container section">
        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading your profile…
          </div>
        )}

        {status === 'error' && <div className="state">Couldn’t load your profile. Please refresh.</div>}

        {status === 'ok' && (
          <div className="stack" style={{ gap: '2rem' }}>
            <section className="gold-frame">
              <div className="inner card-body">
                <div className="badge-row" style={{ marginBottom: '.8rem' }}>
                  <User size={20} color="var(--gold-700)" />
                  <h2 style={{ margin: 0 }}>Account Preferences</h2>
                </div>
                <form onSubmit={handleSave} className="form-grid" style={{ alignItems: 'end' }}>
                  <div>
                    <label className="form-label" htmlFor="prof-name">
                      Full Name
                    </label>
                    <input
                      id="prof-name"
                      className="input-base"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label" htmlFor="prof-lang">
                      Preferred Guide Language
                    </label>
                    <select
                      id="prof-lang"
                      className="select"
                      value={preferredLang}
                      onChange={(e) => setPreferredLang(e.target.value)}
                    >
                      {languages.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name} ({l.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? 'Saving…' : 'Save Preferences'}
                    </button>
                  </div>
                </form>
              </div>
            </section>

            <section>
              <div className="badge-row" style={{ marginBottom: '.4rem' }}>
                <Heart size={20} color="var(--gold-700)" />
                <h2 style={{ margin: 0 }}>Favourite Destinations ({favourites.length})</h2>
              </div>
              <div className="divider left" aria-hidden="true">
                ◆
              </div>
              {favourites.length === 0 ? (
                <div className="card card-body" style={{ color: 'var(--ink-muted)' }}>
                  You haven’t saved any favourite landmarks yet. <Link to="/explore">Explore India</Link> to save your
                  top stops.
                </div>
              ) : (
                <div className="grid">
                  {favourites.map((d) => (
                    <article key={d.id} className="card">
                      <SmartImage src={d.image} alt={d.name} className="card-media" />
                      <div className="card-body">
                        <h3>{d.name}</h3>
                        <p style={{ color: 'var(--ink-muted)', fontSize: '.9rem' }}>
                          {d.city}, {d.state}
                        </p>
                        <div className="row-between">
                          <Link className="btn btn-ghost btn-sm" to={`/landmark/${d.id}`}>
                            Open
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleRemoveFav(d.id)}
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="badge-row" style={{ marginBottom: '.4rem' }}>
                <CheckCircle2 size={20} color="var(--emerald-800)" />
                <h2 style={{ margin: 0 }}>Visited Landmarks ({visited.length})</h2>
              </div>
              <div className="divider left" aria-hidden="true">
                ◆
              </div>
              {visited.length === 0 ? (
                <div className="card card-body" style={{ color: 'var(--ink-muted)' }}>
                  No landmarks marked as visited yet.
                </div>
              ) : (
                <div className="grid">
                  {visited.map((d) => (
                    <article key={d.id} className="card">
                      <SmartImage src={d.image} alt={d.name} className="card-media" />
                      <div className="card-body">
                        <h3>{d.name}</h3>
                        <p style={{ color: 'var(--ink-muted)', fontSize: '.85rem' }}>
                          {d.city}, {d.state}
                          {d.visitedAt && ` · Visited ${new Date(d.visitedAt).toLocaleDateString()}`}
                        </p>
                        <div className="row-between">
                          <Link className="btn btn-ghost btn-sm" to={`/landmark/${d.id}`}>
                            Open
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleRemoveVisited(d.id)}
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </>
  );
}
