import { useEffect, useState } from 'react';
import { Upload, Trash2, Copy } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import SmartImage from '../../components/SmartImage';
import Toast from '../../components/Toast';
import {
  adminDeleteMedia,
  adminGetDestinations,
  adminGetMedia,
  adminUploadMedia,
  resolveAssetUrl,
} from '../../services/api';

export default function AdminMedia() {
  const [media, setMedia] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [status, setStatus] = useState('loading');
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    destinationId: '',
    type: 'audio',
    title: '',
    language: 'en',
    credit: '',
    licence: '',
    file: null,
  });
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const load = () => {
    setStatus('loading');
    Promise.all([adminGetDestinations(), adminGetMedia(filterType ? { type: filterType } : {})])
      .then(([d, m]) => {
        setDestinations(d);
        setMedia(m);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, [filterType]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.file) {
      setErr('Choose a file to upload.');
      return;
    }
    setErr('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', form.file);
      fd.append('type', form.type);
      if (form.destinationId) fd.append('destinationId', form.destinationId);
      if (form.title.trim()) fd.append('title', form.title.trim());
      if (form.language.trim()) fd.append('language', form.language.trim());
      if (form.credit.trim()) fd.append('credit', form.credit.trim());
      if (form.licence.trim()) fd.append('licence', form.licence.trim());

      await adminUploadMedia(fd);
      setForm({ destinationId: '', type: form.type, title: '', language: 'en', credit: '', licence: '', file: null });
      e.target.reset();
      setToast('Media file uploaded');
      load();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete media "${item.title}"?`)) return;
    try {
      await adminDeleteMedia(item.id);
      setToast('Media deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const copyUrl = (url) => {
    navigator.clipboard?.writeText(url);
    setToast('Media URL copied');
  };

  const destNameMap = new Map(destinations.map((d) => [d.id, d.name]));

  return (
    <AdminLayout
      title="Manage Audio, Video & Images"
      subtitle="Upload verified images (≤8 MB), audio narrations (≤20 MB), videos (≤100 MB), and .glb models (≤30 MB)."
    >
      <section className="card card-body" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '.8rem' }}>Upload Multimedia Asset</h2>
        <form onSubmit={handleUpload}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Media Type</label>
              <select
                className="select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="audio">Audio Narration (mp3/ogg/wav)</option>
                <option value="video">Video Guide (mp4/webm)</option>
                <option value="image">Image (jpeg/png/webp)</option>
                <option value="model3d">3D Model (.glb)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Landmark (optional)</label>
              <select
                className="select"
                value={form.destinationId}
                onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
              >
                <option value="">Unassigned / General</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                className="input-base"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Mughal Garden Audio Guide"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Language Code</label>
              <input
                className="input-base"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                placeholder="en"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Credit / Author</label>
              <input
                className="input-base"
                value={form.credit}
                onChange={(e) => setForm({ ...form, credit: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Licence</label>
              <input
                className="input-base"
                value={form.licence}
                onChange={(e) => setForm({ ...form, licence: e.target.value })}
                placeholder="e.g. CC BY-SA 4.0"
              />
            </div>
          </div>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <input
              type="file"
              onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
              required
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
              <Upload size={15} /> {uploading ? 'Uploading…' : 'Upload File'}
            </button>
          </div>
          {err && (
            <p className="err" role="alert" style={{ marginTop: '.6rem' }}>
              {err}
            </p>
          )}
        </form>
      </section>

      <div className="toolbar">
        <select
          className="select"
          style={{ maxWidth: 240 }}
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Media Types</option>
          <option value="image">Images</option>
          <option value="audio">Audio</option>
          <option value="video">Video</option>
          <option value="model3d">3D (.glb)</option>
        </select>
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading media library…
        </div>
      )}

      {status === 'ok' && media.length === 0 && <div className="card card-body state">No media uploaded yet.</div>}

      {status === 'ok' && media.length > 0 && (
        <div className="grid">
          {media.map((m) => (
            <article key={m.id} className="card card-body">
              <div className="badge-row" style={{ marginBottom: '.5rem' }}>
                <span className="chip emerald">{m.type}</span>
                {m.language && <span className="chip">{m.language}</span>}
                {m.destinationId && <span className="chip">{destNameMap.get(m.destinationId) || m.destinationId}</span>}
              </div>
              <h3>{m.title}</h3>
              {m.type === 'image' && (
                <SmartImage
                  src={m.url}
                  alt={m.title}
                  className="card-media"
                  style={{ borderRadius: 'var(--radius-sm)', marginBottom: '.6rem' }}
                />
              )}
              {m.type === 'audio' && (
                <audio controls style={{ width: '100%', marginBottom: '.6rem' }} src={resolveAssetUrl(m.url)} />
              )}
              {m.type === 'video' && (
                <video
                  controls
                  style={{ width: '100%', borderRadius: 'var(--radius-sm)', marginBottom: '.6rem' }}
                  src={resolveAssetUrl(m.url)}
                />
              )}
              <p style={{ fontSize: '.78rem', color: 'var(--ink-muted)', marginBottom: '.6rem' }}>
                {(m.sizeBytes / 1024).toFixed(1)} KB · {m.mimeType}
                {m.credit && ` · ${m.credit}`}
              </p>
              <div style={{ display: 'flex', gap: '.5rem' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyUrl(m.url)}>
                  <Copy size={13} /> Copy URL
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(m)}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </AdminLayout>
  );
}
