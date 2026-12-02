import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import Toast from '../../components/Toast';
import {
  adminCreateARContent,
  adminDeleteARContent,
  adminGetARContent,
  adminGetDestinations,
  adminUpdateARContent,
  adminUploadMedia,
} from '../../services/api';

const EMPTY = {
  destinationId: 'taj-mahal',
  title: '',
  type: 'model3d',
  modelUrl: '',
  thumbnailUrl: '',
  narrationText: '',
  status: 'published',
};

export default function AdminARContent() {
  const [items, setItems] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [filterDest, setFilterDest] = useState('');
  const [status, setStatus] = useState('loading');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [uploadingGlb, setUploadingGlb] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const load = (destId = filterDest) => {
    setStatus('loading');
    Promise.all([adminGetDestinations(), adminGetARContent(destId || undefined)])
      .then(([d, ar]) => {
        setDestinations(d);
        setItems(ar);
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

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      destinationId: item.destinationId,
      title: item.title,
      type: item.type,
      modelUrl: item.modelUrl || '',
      thumbnailUrl: item.thumbnailUrl || '',
      narrationText: item.narrationText || '',
      status: item.status || 'draft',
    });
    setErr('');
    setModalOpen(true);
  };

  const handleGlbUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingGlb(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', 'model3d');
      fd.append('destinationId', form.destinationId);
      fd.append('title', form.title || file.name);
      const uploaded = await adminUploadMedia(fd);
      setForm((prev) => ({ ...prev, modelUrl: uploaded.url }));
      setToast('3D .glb model uploaded');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setUploadingGlb(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        destinationId: form.destinationId,
        title: form.title.trim(),
        type: form.type,
        modelUrl: form.modelUrl.trim(),
        thumbnailUrl: form.thumbnailUrl.trim(),
        narrationText: form.narrationText.trim(),
        status: form.status,
      };
      if (editingId) {
        await adminUpdateARContent(editingId, payload);
        setToast('AR item updated');
      } else {
        await adminCreateARContent(payload);
        setToast('AR item created');
      }
      setModalOpen(false);
      load();
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete AR item "${item.title}"?`)) return;
    try {
      await adminDeleteARContent(item.id);
      setToast('AR item deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const destNameMap = new Map(destinations.map((d) => [d.id, d.name]));

  return (
    <AdminLayout
      title="Manage AR Content & 3D Models"
      subtitle="Upload .glb 3D models and configure published AR overlays and narrations for landmarks."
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
              {d.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={16} /> Add AR Content
        </button>
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading AR assets…
        </div>
      )}

      {status === 'ok' && items.length === 0 && (
        <div className="card card-body state">No AR content created yet.</div>
      )}

      {status === 'ok' && items.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Landmark</th>
                <th>Title & Type</th>
                <th>3D Model (.glb)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{destNameMap.get(item.destinationId) || item.destinationId}</td>
                  <td>
                    <strong>{item.title}</strong>
                    <div>
                      <span className="chip emerald">{item.type}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: '.82rem', color: 'var(--ink-muted)' }}>
                    {item.modelUrl || 'Story/Overlay only'}
                  </td>
                  <td>
                    <span className="chip">{item.status}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '.4rem' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(item)}>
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
              <h2 style={{ margin: 0 }}>{editingId ? 'Edit AR Content' : 'New AR Content'}</h2>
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
                  <label className="form-label">AR Type</label>
                  <select
                    className="select"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  >
                    <option value="model3d">model3d</option>
                    <option value="overlay">overlay</option>
                    <option value="story">story</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="published">published</option>
                    <option value="draft">draft</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  className="input-base"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">3D .glb Model URL or Upload</label>
                <input
                  className="input-base"
                  value={form.modelUrl}
                  onChange={(e) => setForm({ ...form, modelUrl: e.target.value })}
                  placeholder="/uploads/model.glb or https://..."
                />
                <label className="btn btn-ghost btn-sm" style={{ marginTop: '.5rem' }}>
                  <Upload size={14} /> {uploadingGlb ? 'Uploading .glb…' : 'Upload .glb File (max 30 MB)'}
                  <input type="file" accept=".glb,model/gltf-binary" hidden onChange={handleGlbUpload} />
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">Thumbnail URL (optional)</label>
                <input
                  className="input-base"
                  value={form.thumbnailUrl}
                  onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Narration / Overlay Text</label>
                <textarea
                  className="textarea-base"
                  value={form.narrationText}
                  onChange={(e) => setForm({ ...form, narrationText: e.target.value })}
                />
              </div>

              {err && <p className="err">{err}</p>}
              <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save AR Content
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
