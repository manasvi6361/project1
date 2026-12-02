import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Landmark,
  Clock,
  Route as RouteIcon,
  Box,
  Film,
  Languages,
  BarChart3,
  Users,
} from 'lucide-react';
import PageHeader from './PageHeader';

const navItems = [
  ['/admin', 'Overview', LayoutDashboard, true],
  ['/admin/landmarks', 'Destinations & Galleries', Landmark, false],
  ['/admin/timeline', 'Historical Timelines', Clock, false],
  ['/admin/routes', 'Heritage Routes', RouteIcon, false],
  ['/admin/ar-content', 'AR & 3D Models', Box, false],
  ['/admin/media', 'Audio, Video & Images', Film, false],
  ['/admin/languages', 'Languages & Translations', Languages, false],
  ['/admin/analytics', 'Analytics', BarChart3, false],
  ['/admin/users', 'Users', Users, false],
];

export default function AdminLayout({ title, subtitle, children }) {
  return (
    <>
      <PageHeader eyebrow="Administration" title={title} subtitle={subtitle} />
      <main className="container section">
        <div className="admin-shell">
          <aside className="admin-nav" aria-label="Admin navigation">
            {navItems.map(([to, label, Icon, exact]) => (
              <NavLink
                key={to}
                to={to}
                end={exact}
                className={({ isActive }) => 'admin-nav-link' + (isActive ? ' active' : '')}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </aside>
          <section style={{ minWidth: 0 }}>{children}</section>
        </div>
      </main>
    </>
  );
}
