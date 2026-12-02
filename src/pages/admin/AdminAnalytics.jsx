import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import {
  adminAnalyticsAR,
  adminAnalyticsPopularRoutes,
  adminAnalyticsSummary,
  adminAnalyticsTopLandmarks,
  adminAnalyticsVisitors,
} from '../../services/api';

export default function AdminAnalytics() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [summary, setSummary] = useState(null);
  const [visitors, setVisitors] = useState([]);
  const [topLandmarks, setTopLandmarks] = useState([]);
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [arStats, setArStats] = useState({ opens: 0, interactions: 0, byLandmark: [] });
  const [status, setStatus] = useState('loading');

  const load = () => {
    setStatus('loading');
    const params = {};
    if (from) params.from = new Date(from).toISOString();
    if (to) params.to = new Date(`${to}T23:59:59.999Z`).toISOString();

    Promise.all([
      adminAnalyticsSummary(params),
      adminAnalyticsVisitors(params),
      adminAnalyticsTopLandmarks(params),
      adminAnalyticsPopularRoutes(params),
      adminAnalyticsAR(params),
    ])
      .then(([sum, vis, top, pop, ar]) => {
        setSummary(sum);
        setVisitors(vis);
        setTopLandmarks(top);
        setPopularRoutes(pop);
        setArStats(ar);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, [from, to]);

  return (
    <AdminLayout
      title="Analytics Dashboard"
      subtitle="Monitor visitor sessions, top monuments, popular heritage routes, and WebAR engagement."
    >
      <div className="toolbar">
        <div>
          <label className="form-label" htmlFor="an-from">
            From Date
          </label>
          <input id="an-from" type="date" className="input-base" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="form-label" htmlFor="an-to">
            To Date
          </label>
          <input id="an-to" type="date" className="input-base" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {(from || to) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginTop: '1.3rem' }}
            onClick={() => {
              setFrom('');
              setTo('');
            }}
          >
            Clear Dates
          </button>
        )}
      </div>

      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Aggregating analytics…
        </div>
      )}

      {status === 'error' && <div className="state">Couldn’t load analytics data.</div>}

      {status === 'ok' && summary && (
        <div className="stack" style={{ gap: '1.5rem' }}>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="eyebrow">Visitors</span>
              <div className="kpi-value">{summary.totalVisitors}</div>
            </div>
            <div className="kpi-card">
              <span className="eyebrow">Users</span>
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
              <span className="eyebrow">AR Opens / Interactions</span>
              <div className="kpi-value">
                {arStats.opens} / {arStats.interactions}
              </div>
            </div>
          </div>

          <div className="chart-card">
            <h3>Daily Unique Visitors</h3>
            {visitors.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No visitor session events recorded in this period.</p>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <AreaChart data={visitors}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e2d9" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="count" stroke="#064e3b" fill="#d4af37" fillOpacity={0.35} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="chart-card">
            <h3>Top Landmarks by Views</h3>
            {topLandmarks.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No landmark views recorded yet.</p>
            ) : (
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={topLandmarks}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e2d9" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="views" fill="#065f46" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="form-grid">
            <div className="chart-card">
              <h3>Popular Heritage Routes</h3>
              {popularRoutes.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No route view events recorded yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {popularRoutes.map((r) => (
                      <tr key={r.id}>
                        <td>{r.title}</td>
                        <td>{r.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="chart-card">
              <h3>AR Engagement by Landmark</h3>
              {arStats.byLandmark.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No AR sessions recorded yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Landmark</th>
                      <th>Opens</th>
                      <th>Interactions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {arStats.byLandmark.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name}</td>
                        <td>{row.opens}</td>
                        <td>{row.interactions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
