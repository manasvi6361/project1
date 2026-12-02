import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import Toast from '../../components/Toast';
import {
  adminCreateTimeline,
  adminDeleteTimeline,
  adminGetDestinations,
  adminGetTimeline,
  adminUpdateTimeline,
} from '../../services/api';

const EMPTY = { destinationId: 'taj-mahal', year: '', title: '', description: '', sourceNote: '', sortOrder: '0' };

export default function AdminTimelines() {
  const [destinations, setDestinations] = useState([]);
  const [filterDest, setFilterDest] = useState('');
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const load = (destId = filterDest) => {
    setStatus('loading');
    Promise.all([adminGetDestinations(), adminGetTimeline(destId || undefined)])
      .then(([dests, tl]) => {
        setDestinations(dests);
        setEvents(tl);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(() => {
    load(filterDest);
  }, [filterDest]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY, destinationId: filterDest || destinations[0]?.id || 'taj-mahal' });
    setErr('');
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditingId(ev.id);
    setForm({
      destinationId: ev.destinationId,
      year: String(ev.year),
      title: ev.title,
      description: ev.description,
      sourceNote: ev.sourceNote,
      sortOrder: String(ev.sortOrder ?? 0),
    });
    setErr('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        destinationId: form.destinationId,
        year: Number(form.year),
        title: form.title.trim(),
        description: form.description.trim(),
        sourceNote: form.sourceNote.trim(),
        sortOrder: Number(form.sortOrder || 0),
      };
      if (editingId) {
        await adminUpdateTimeline(editingId, payload);
        setToast('Timeline event updated');
      } else {
        await adminCreateTimeline(payload);
        setToast('Timeline event created');
      }
      setModalOpen(false);
      load();
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete timeline event "${ev.title}"?`)) return;
    try {
      await adminDeleteTimeline(ev.id);
      setToast('Timeline event deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const destNameMap = new Map(destinations.map((d) => [d.id, d.name]));

  return (
    <AdminLayout
      title="Manage Historical Timelines"
      subtitle="Add cited historical events for landmarks. Use negative years for BCE (e.g. -250 for 250 BCE)."
    >
      <div className="toolbar">
        <select
          className="select"
          style={{ maxWidth: 320 }}
          value={filterDest}
          onChange={(e) => setFilterDest(e.target.value)}
        >
          <option value="">All Landmarks</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.city})
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={16} /> Add Timeline Event
        </button>
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading timeline events…
        </div>
      )}

      {status === 'ok' && events.length === 0 && (
        <div className="card card-body state">
          No historical timeline events recorded yet{filterDest ? ` for ${destNameMap.get(filterDest) || filterDest}` : ''}.
        </div>
      )}

      {status === 'ok' && events.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Landmark</th>
                <th>Year</th>
                <th>Event</th>
                <th>Source Citation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td>{destNameMap.get(ev.destinationId) || ev.destinationId}</td>
                  <td>
                    <span className="chip emerald">{ev.year < 0 ? `${Math.abs(ev.year)} BCE` : `${ev.year} CE`}</span>
                  </td>
                  <td>
                    <strong>{ev.title}</strong>
                    <div style={{ fontSize: '.84rem', color: 'var(--ink-muted)' }}>{ev.description}</div>
                  </td>
                  <td style={{ fontSize: '.84rem', color: 'var(--ink-muted)' }}>{ev.sourceNote}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '.4rem' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(ev)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(ev)}>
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
              <h2 style={{ margin: 0 }}>{editingId ? 'Edit Timeline Event' : 'Add Timeline Event'}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <select
                    className="select"
                    value={form.destinationId}
                    onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year (negative for BCE)</label>
                  <input
                    type="number"
                    className="input-base"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sort Order</label>
                  <input
                    type="number"
                    className="input-base"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Event Title</label>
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
              <div className="form-group">
                <label className="form-label">Source Note / Citation (required)</label>
                <input
                  className="input-base"
                  value={form.sourceNote}
                  onChange={(e) => setForm({ ...form, sourceNote: e.target.value })}
                  placeholder="e.g. Archaeological Survey of India Monument Record"
                  required
                />
              </div>
              {err && <p className="err">{err}</p>}
              <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Event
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
