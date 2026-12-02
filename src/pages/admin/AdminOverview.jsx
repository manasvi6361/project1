import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Route as RouteIcon, Box, Film, BarChart3, Users, Clock, Languages } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import {
  adminAnalyticsSummary,
  adminGetARContent,
  adminGetDestinations,
  adminGetMedia,
  adminGetRoutes,
  adminGetTimeline,
} from '../../services/api';

export default function AdminOverview() {
  const [summary, setSummary] = useState(null);
  const [counts, setCounts] = useState({ destinations: 0, routes: 0, timelines: 0, ar: 0, media: 0 });
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    setStatus('loading');
    Promise.all([
      adminAnalyticsSummary(),
      adminGetDestinations(),
      adminGetRoutes(),
      adminGetTimeline(),
      adminGetARContent(),
      adminGetMedia(),
    ])
      .then(([sum, dests, routes, tl, ar, media]) => {
        setSummary(sum);
        setCounts({
          destinations: dests.length,
          routes: routes.length,
          timelines: tl.length,
          ar: ar.length,
          media: media.length,
        });
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, []);

  const quickLinks = [
    ['/admin/landmarks', 'Manage Destinations & Galleries', `${counts.destinations} destinations`, Landmark],
    ['/admin/routes', 'Manage Heritage Routes', `${counts.routes} routes`, RouteIcon],
    ['/admin/timeline', 'Manage Historical Timelines', `${counts.timelines} events`, Clock],
    ['/admin/ar-content', 'Manage AR & 3D Models', `${counts.ar} AR items`, Box],
    ['/admin/media', 'Manage Audio, Video & Images', `${counts.media} media files`, Film],
    ['/admin/languages', 'Languages & Translations', 'Multilingual content', Languages],
    ['/admin/analytics', 'Analytics Dashboard', 'Visitors & engagement', BarChart3],
    ['/admin/users', 'Registered Users', `${summary?.totalUsers ?? 0} accounts`, Users],
  ];

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Manage destinations, heritage routes, timelines, AR models, multimedia, languages, and analytics."
    >
      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading dashboard overview…
        </div>
      )}

      {status === 'error' && (
        <div className="state">Could not load admin dashboard metrics. Ensure you are signed in as an administrator.</div>
      )}

      {status === 'ok' && summary && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="eyebrow">Unique Sessions</span>
              <div className="kpi-value">{summary.totalVisitors}</div>
            </div>
            <div className="kpi-card">
              <span className="eyebrow">Registered Users</span>
              <div className="kpi-value">{summary.totalUsers}</div>
            </div>
            <div className="kpi-card">
              <span className="eyebrow">Landmark Views</span>
              <div className="kpi-value">{summary.landmarkViews}</div>
            </div>
            <div className="kpi-card">
              <span className="eyebrow">Routes Viewed</span>
              <div className="kpi-value">{summary.routesViewed}</div>
            </div>
            <div className="kpi-card">
              <span className="eyebrow">AR Sessions</span>
              <div className="kpi-value">{summary.arSessions}</div>
            </div>
          </div>

          <div className="grid">
            {quickLinks.map(([to, title, meta, Icon]) => (
              <Link key={to} to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
                <article className="card interactive card-body">
                  <Icon size={24} color="var(--gold-700)" />
                  <h3 style={{ marginTop: '.6rem' }}>{title}</h3>
                  <p style={{ color: 'var(--ink-muted)', marginBottom: 0 }}>{meta}</p>
                </article>
              </Link>
            ))}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
