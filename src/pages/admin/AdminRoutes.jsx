import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import Toast from '../../components/Toast';
import {
  adminCreateRoute,
  adminDeleteRoute,
  adminGetDestinations,
  adminGetRoutes,
  adminUpdateRoute,
} from '../../services/api';

const EMPTY = {
  title: '',
  description: '',
  durationHours: '6',
  difficulty: 'easy',
  coverImage: '',
  published: true,
  stops: [{ destinationId: 'red-fort', note: '' }],
};

export default function AdminRoutes() {
  const [routes, setRoutes] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [status, setStatus] = useState('loading');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const load = () => {
    setStatus('loading');
    Promise.all([adminGetRoutes(), adminGetDestinations()])
      .then(([r, d]) => {
        setRoutes(r);
        setDestinations(d);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY,
      stops: [{ destinationId: destinations[0]?.id || 'taj-mahal', note: '' }],
    });
    setErr('');
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      title: r.title,
      description: r.description,
      durationHours: String(r.durationHours),
      difficulty: r.difficulty,
      coverImage: r.coverImage || '',
      published: r.published !== false,
      stops: r.stops?.length
        ? r.stops.map((s) => ({ destinationId: s.destinationId, note: s.note || '' }))
        : [{ destinationId: destinations[0]?.id || 'taj-mahal', note: '' }],
    });
    setErr('');
    setModalOpen(true);
  };

  const moveStop = (index, dir) => {
    const next = [...form.stops];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setForm({ ...form, stops: next });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        durationHours: Number(form.durationHours),
        difficulty: form.difficulty,
        coverImage: form.coverImage.trim(),
        published: Boolean(form.published),
        stops: form.stops.map((s, idx) => ({
          destinationId: s.destinationId,
          note: s.note.trim(),
          sortOrder: idx,
        })),
      };
      if (editingId) {
        await adminUpdateRoute(editingId, payload);
        setToast('Route updated');
      } else {
        await adminCreateRoute(payload);
        setToast('Route created');
      }
      setModalOpen(false);
      load();
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm(`Delete route "${r.title}"?`)) return;
    try {
      await adminDeleteRoute(r.id);
      setToast('Route deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  return (
    <AdminLayout
      title="Manage Heritage Routes"
      subtitle="Create curated multi-stop heritage trails linking seeded destinations."
    >
      <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={16} /> Create Heritage Route
        </button>
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading routes…
        </div>
      )}

      {status === 'ok' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Duration / Difficulty</th>
                <th>Stops</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.title}</strong>
                    <div style={{ fontSize: '.84rem', color: 'var(--ink-muted)' }}>{r.description}</div>
                  </td>
                  <td>
                    <span className="chip emerald">{r.difficulty}</span>
                    <span className="chip">{r.durationHours} hrs</span>
                  </td>
                  <td>
                    {r.stops?.map((s, idx) => (
                      <div key={s.id || idx} style={{ fontSize: '.84rem' }}>
                        {idx + 1}. {s.destination?.name || s.destinationId}
                      </div>
                    ))}
                  </td>
                  <td>
                    <span className="chip">{r.published ? 'Published' : 'Draft'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '.4rem' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(r)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(r)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="row-between" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>{editingId ? 'Edit Route' : 'New Heritage Route'}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Route Title</label>
                <input
                  className="input-base"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="textarea-base"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Duration (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input-base"
                    value={form.durationHours}
                    onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Difficulty</label>
                  <select
                    className="select"
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  >
                    <option value="easy">easy</option>
                    <option value="moderate">moderate</option>
                    <option value="challenging">challenging</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <div className="row-between" style={{ marginBottom: '.5rem' }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    Ordered Stops ({form.stops.length})
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setForm({
                        ...form,
                        stops: [...form.stops, { destinationId: destinations[0]?.id || 'taj-mahal', note: '' }],
                      })
                    }
                  >
                    <Plus size={14} /> Add Stop
                  </button>
                </div>
                <div className="stack" style={{ gap: '.6rem' }}>
                  {form.stops.map((stop, idx) => (
                    <div key={idx} className="stop-item" style={{ alignItems: 'center' }}>
                      <span className="stop-num">{idx + 1}</span>
                      <div style={{ flex: 1, display: 'grid', gap: '.4rem' }}>
                        <select
                          className="select"
                          value={stop.destinationId}
                          onChange={(e) => {
                            const next = [...form.stops];
                            next[idx] = { ...next[idx], destinationId: e.target.value };
                            setForm({ ...form, stops: next });
                          }}
                        >
                          {destinations.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.city})
                            </option>
                          ))}
                        </select>
                        <input
                          className="input-base"
                          placeholder="Stop note (optional)"
                          value={stop.note}
                          onChange={(e) => {
                            const next = [...form.stops];
                            next[idx] = { ...next[idx], note: e.target.value };
                            setForm({ ...form, stops: next });
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '.25rem' }}>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveStop(idx, -1)}>
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveStop(idx, 1)}>
                          <ArrowDown size={13} />
                        </button>
                        {form.stops.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              setForm({ ...form, stops: form.stops.filter((_, i) => i !== idx) })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  />
                  <span>Published</span>
                </label>
              </div>

              {err && <p className="err">{err}</p>}
              <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </AdminLayout>
  );
}
