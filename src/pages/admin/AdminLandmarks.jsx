import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Images, X, Upload } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import SmartImage from '../../components/SmartImage';
import Toast from '../../components/Toast';
import { regions } from '../../data/destinations';
import {
  adminAddDestinationImage,
  adminCreateDestination,
  adminDeleteDestination,
  adminDeleteDestinationImage,
  adminGetDestinations,
  adminUpdateDestination,
  adminUploadMedia,
} from '../../services/api';

const EMPTY_FORM = {
  id: '',
  name: '',
  city: '',
  state: '',
  region: regions[0],
  category: 'Monument',
  summary: '',
  significance: '',
  lat: '',
  lng: '',
  image: '',
  attribution: '',
  published: true,
};

export default function AdminLandmarks() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  // Gallery modal state
  const [galleryDest, setGalleryDest] = useState(null);
  const [imgForm, setImgForm] = useState({ url: '', credit: '', pageUrl: '' });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const load = () => {
    setStatus('loading');
    adminGetDestinations()
      .then((data) => {
        setItems(data);
        if (galleryDest) {
          const refreshed = data.find((d) => d.id === galleryDest.id);
          setGalleryDest(refreshed || null);
        }
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErr('');
    setFormOpen(true);
  };

  const openEdit = (d) => {
    setEditingId(d.id);
    setForm({
      id: d.id,
      name: d.name,
      city: d.city,
      state: d.state,
      region: d.region,
      category: d.category,
      summary: d.summary,
      significance: d.significance,
      lat: String(d.lat),
      lng: String(d.lng),
      image: d.image || '',
      attribution: d.attribution || '',
      published: d.published !== false,
    });
    setErr('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErr('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        region: form.region,
        category: form.category.trim(),
        summary: form.summary.trim(),
        significance: form.significance.trim(),
        lat: Number(form.lat),
        lng: Number(form.lng),
        image: form.image.trim(),
        attribution: form.attribution.trim(),
        published: Boolean(form.published),
      };
      if (editingId) {
        await adminUpdateDestination(editingId, payload);
        setToast('Destination updated');
      } else {
        await adminCreateDestination({ id: form.id.trim().toLowerCase(), ...payload });
        setToast('Destination created');
      }
      setFormOpen(false);
      load();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d) => {
    if (!window.confirm(`Delete "${d.name}"? This also deletes its gallery, timeline, and AR records.`)) return;
    try {
      await adminDeleteDestination(d.id);
      setToast('Destination deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', 'image');
      if (editingId) fd.append('destinationId', editingId);
      fd.append('title', `${form.name || 'Destination'} cover`);
      const media = await adminUploadMedia(fd);
      setForm((prev) => ({ ...prev, image: media.url }));
      setToast('Cover image uploaded');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleUploadGalleryFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !galleryDest) return;
    setUploadingGallery(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', 'image');
      fd.append('destinationId', galleryDest.id);
      fd.append('title', `${galleryDest.name} gallery photo`);
      fd.append('credit', imgForm.credit || '');
      const media = await adminUploadMedia(fd);
      await adminAddDestinationImage(galleryDest.id, {
        url: media.url,
        credit: imgForm.credit || media.credit || '',
        pageUrl: '',
        sortOrder: galleryDest.gallery?.length || 0,
      });
      setImgForm({ url: '', credit: '', pageUrl: '' });
      setToast('Image uploaded and added to gallery');
      load();
    } catch (ex) {
      setToast(ex.message);
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleAddGalleryUrl = async (e) => {
    e.preventDefault();
    if (!galleryDest || !imgForm.url.trim()) return;
    try {
      await adminAddDestinationImage(galleryDest.id, {
        url: imgForm.url.trim(),
        credit: imgForm.credit.trim(),
        pageUrl: imgForm.pageUrl.trim(),
        sortOrder: galleryDest.gallery?.length || 0,
      });
      setImgForm({ url: '', credit: '', pageUrl: '' });
      setToast('Gallery image added');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const handleRemoveGalleryImage = async (imageId) => {
    if (!galleryDest) return;
    try {
      await adminDeleteDestinationImage(galleryDest.id, imageId);
      setToast('Gallery image removed');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const filtered = items.filter((d) =>
    `${d.id} ${d.name} ${d.city} ${d.state} ${d.region}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <AdminLayout
      title="Manage Destinations & Galleries"
      subtitle="Create, edit, publish, and manage cover images and photo galleries for landmarks."
    >
      <div className="toolbar">
        <div className="search">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter destinations by name, city, state or slug…"
          />
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={16} /> Add Destination
        </button>
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading destinations…
        </div>
      )}

      {status === 'error' && <div className="state">Couldn’t load destinations.</div>}

      {status === 'ok' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Landmark</th>
                <th>Location</th>
                <th>Region / Category</th>
                <th>Gallery</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id}>
                  <td>
                    <div style={{ display: 'flex', gap: '.7rem', alignItems: 'center' }}>
                      <SmartImage
                        src={d.image}
                        alt={d.name}
                        style={{ width: 54, height: 38, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <div>
                        <strong>{d.name}</strong>
                        <div style={{ fontSize: '.78rem', color: 'var(--ink-muted)' }}>{d.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {d.city}, {d.state}
                  </td>
                  <td>
                    <span className="chip emerald">{d.category}</span>
                    <div style={{ fontSize: '.8rem', color: 'var(--ink-muted)' }}>{d.region}</div>
                  </td>
                  <td>{d.gallery?.length || 0} photos</td>
                  <td>
                    <span className="chip">{d.published ? 'Published' : 'Draft'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(d)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGalleryDest(d)}>
                        <Images size={14} /> Gallery
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(d)}>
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

      {formOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="row-between" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>{editingId ? `Edit ${form.name}` : 'New Destination'}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                {!editingId && (
                  <div className="form-group">
                    <label className="form-label">Slug ID (e.g. amer-fort)</label>
                    <input
                      className="input-base"
                      value={form.id}
                      onChange={(e) => setForm({ ...form, id: e.target.value })}
                      pattern="^[a-z0-9-]+$"
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    className="input-base"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    className="input-base"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    className="input-base"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Region</label>
                  <select
                    className="select"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                  >
                    {regions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    className="input-base"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    className="input-base"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    className="input-base"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Summary</label>
                <textarea
                  className="textarea-base"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Significance</label>
                <textarea
                  className="textarea-base"
                  value={form.significance}
                  onChange={(e) => setForm({ ...form, significance: e.target.value })}
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Cover Image URL or Upload</label>
                  <input
                    className="input-base"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="https://... or /uploads/..."
                  />
                  <label className="btn btn-ghost btn-sm" style={{ marginTop: '.5rem' }}>
                    <Upload size={14} /> {uploadingCover ? 'Uploading…' : 'Upload Cover Image'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleUploadCover} />
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Image Attribution / Credit</label>
                  <input
                    className="input-base"
                    value={form.attribution}
                    onChange={(e) => setForm({ ...form, attribution: e.target.value })}
                    placeholder="Photo: Author · Licence · Source"
                  />
                </div>
              </div>

              <div className="form-group">
                <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  />
                  <span>Published (visible to tourists)</span>
                </label>
              </div>

              {err && (
                <p className="err" role="alert">
                  {err}
                </p>
              )}

              <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Destination'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {galleryDest && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="row-between" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>Gallery: {galleryDest.name}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGalleryDest(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddGalleryUrl} className="card card-body" style={{ marginBottom: '1rem', background: 'var(--alabaster)' }}>
              <div className="form-group">
                <label className="form-label">Image Credit / Licence</label>
                <input
                  className="input-base"
                  value={imgForm.credit}
                  onChange={(e) => setImgForm({ ...imgForm, credit: e.target.value })}
                  placeholder="Photo: Author · CC BY-SA 4.0"
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Verified Image URL</label>
                  <input
                    className="input-base"
                    value={imgForm.url}
                    onChange={(e) => setImgForm({ ...imgForm, url: e.target.value })}
                    placeholder="https://... or /uploads/..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Source Page URL (optional)</label>
                  <input
                    className="input-base"
                    value={imgForm.pageUrl}
                    onChange={(e) => setImgForm({ ...imgForm, pageUrl: e.target.value })}
                    placeholder="https://commons.wikimedia.org/wiki/File:..."
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={!imgForm.url.trim()}>
                  <Plus size={14} /> Add by URL
                </button>
                <label className="btn btn-gold btn-sm">
                  <Upload size={14} /> {uploadingGallery ? 'Uploading…' : 'Upload File to Gallery'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleUploadGalleryFile} />
                </label>
              </div>
            </form>

            {galleryDest.gallery?.length ? (
              <div className="gallery-grid">
                {galleryDest.gallery.map((g) => (
                  <div key={g.id} className="card card-body" style={{ padding: '.75rem' }}>
                    <SmartImage src={g.url} alt={galleryDest.name} className="gallery-thumb" />
                    <p style={{ fontSize: '.76rem', color: 'var(--ink-muted)', margin: '.4rem 0' }}>
                      {g.credit || 'No credit specified'}
                    </p>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm btn-block"
                      onClick={() => handleRemoveGalleryImage(g.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--ink-muted)' }}>No gallery images yet for this destination.</p>
            )}
          </div>
        </div>
      )}

      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </AdminLayout>
  );
}
