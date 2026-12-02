import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import Toast from '../../components/Toast';
import {
  adminCreateLanguage,
  adminDeleteLanguage,
  adminDeleteTranslation,
  adminGetDestinations,
  adminGetLanguages,
  adminGetTranslations,
  adminSaveTranslation,
  adminUpdateLanguage,
} from '../../services/api';

export default function AdminLanguages() {
  const [languages, setLanguages] = useState([]);
  const [translations, setTranslations] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [status, setStatus] = useState('loading');
  const [langForm, setLangForm] = useState({ code: '', name: '', enabled: false });
  const [transForm, setTransForm] = useState({
    entityType: 'destination',
    entityId: 'taj-mahal',
    field: 'summary',
    lang: 'hi',
    value: '',
  });
  const [toast, setToast] = useState('');

  const load = () => {
    setStatus('loading');
    Promise.all([adminGetLanguages(), adminGetTranslations(), adminGetDestinations()])
      .then(([langs, trans, dests]) => {
        setLanguages(langs);
        setTranslations(trans);
        setDestinations(dests);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const toggleLanguage = async (lang) => {
    try {
      await adminUpdateLanguage(lang.code, { enabled: !lang.enabled });
      setToast(`${lang.name} ${!lang.enabled ? 'enabled' : 'disabled'}`);
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const addLanguage = async (e) => {
    e.preventDefault();
    try {
      await adminCreateLanguage({
        code: langForm.code.trim().toLowerCase(),
        name: langForm.name.trim(),
        enabled: langForm.enabled,
      });
      setLangForm({ code: '', name: '', enabled: false });
      setToast('Language added');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const deleteLanguage = async (code) => {
    try {
      await adminDeleteLanguage(code);
      setToast('Language removed');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const saveTranslation = async (e) => {
    e.preventDefault();
    try {
      await adminSaveTranslation(transForm);
      setTransForm((prev) => ({ ...prev, value: '' }));
      setToast('Translation saved');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  const deleteTranslation = async (id) => {
    try {
      await adminDeleteTranslation(id);
      setToast('Translation deleted');
      load();
    } catch (ex) {
      setToast(ex.message);
    }
  };

  return (
    <AdminLayout
      title="Languages & Translations"
      subtitle="Enable regional languages and publish translations for destinations, routes, and timelines."
    >
      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading localization settings…
        </div>
      )}

      {status === 'ok' && (
        <div className="stack" style={{ gap: '2rem' }}>
          <section className="card card-body">
            <h2>Supported Languages</h2>
            <form onSubmit={addLanguage} className="form-grid" style={{ alignItems: 'end', marginBottom: '1rem' }}>
              <div>
                <label className="form-label">Code (ISO e.g. fr)</label>
                <input
                  className="input-base"
                  value={langForm.code}
                  onChange={(e) => setLangForm({ ...langForm, code: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="form-label">Display Name</label>
                <input
                  className="input-base"
                  value={langForm.name}
                  onChange={(e) => setLangForm({ ...langForm, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} /> Add Language
                </button>
              </div>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {languages.map((l) => (
                    <tr key={l.code}>
                      <td>
                        <code>{l.code}</code>
                      </td>
                      <td>{l.name}</td>
                      <td>
                        <span className={`chip ${l.enabled ? 'emerald' : ''}`}>
                          {l.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '.4rem' }}>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleLanguage(l)}>
                            {l.enabled ? 'Disable' : 'Enable'}
                          </button>
                          {l.code !== 'en' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteLanguage(l.code)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card card-body">
            <h2>Add or Update Translation</h2>
            <form onSubmit={saveTranslation} style={{ marginBottom: '1.2rem' }}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Entity Type</label>
                  <select
                    className="select"
                    value={transForm.entityType}
                    onChange={(e) => setTransForm({ ...transForm, entityType: e.target.value })}
                  >
                    <option value="destination">destination</option>
                    <option value="route">route</option>
                    <option value="timeline">timeline</option>
                    <option value="ar">ar</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Entity ID / Slug</label>
                  {transForm.entityType === 'destination' ? (
                    <select
                      className="select"
                      value={transForm.entityId}
                      onChange={(e) => setTransForm({ ...transForm, entityId: e.target.value })}
                    >
                      {destinations.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.id})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="input-base"
                      value={transForm.entityId}
                      onChange={(e) => setTransForm({ ...transForm, entityId: e.target.value })}
                      required
                    />
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Field</label>
                  <input
                    className="input-base"
                    value={transForm.field}
                    onChange={(e) => setTransForm({ ...transForm, field: e.target.value })}
                    placeholder="name, summary, significance, title..."
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Language</label>
                  <select
                    className="select"
                    value={transForm.lang}
                    onChange={(e) => setTransForm({ ...transForm, lang: e.target.value })}
                  >
                    {languages
                      .filter((l) => l.code !== 'en')
                      .map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name} ({l.code})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Translated Text</label>
                <textarea
                  className="textarea-base"
                  value={transForm.value}
                  onChange={(e) => setTransForm({ ...transForm, value: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} /> Save Translation
              </button>
            </form>

            {translations.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No translations saved yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Entity</th>
                      <th>Field</th>
                      <th>Lang</th>
                      <th>Translated Value</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {translations.map((t) => (
                      <tr key={t.id}>
                        <td>
                          {t.entityType}: <code>{t.entityId}</code>
                        </td>
                        <td>{t.field}</td>
                        <td>
                          <span className="chip">{t.lang}</span>
                        </td>
                        <td>{t.value}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => deleteTranslation(t.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {toast && <Toast msg={toast} onDone={() => setToast('')} />}
    </AdminLayout>
  );
}
