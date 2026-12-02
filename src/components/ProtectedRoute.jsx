import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from './PageHeader';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="container section">
        <div className="state">
          <div className="spinner" />
          Verifying session…
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return children;
}

export function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="container section">
        <div className="state">
          <div className="spinner" />
          Verifying administrator access…
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (user.role !== 'admin') {
    return (
      <>
        <PageHeader
          eyebrow="Restricted Area"
          title="Administrator Access Required"
          subtitle="This section is restricted to platform administrators."
        />
        <main className="container section">
          <div className="card card-body state" style={{ maxWidth: 540, marginInline: 'auto' }}>
            <ShieldAlert size={36} color="var(--gold-700)" style={{ marginInline: 'auto', marginBottom: '.8rem' }} />
            <p>Your account ({user.email}) has tourist permissions. Administrator privileges are required.</p>
            <Link className="btn btn-primary" to="/explore">
              Return to Explore India
            </Link>
          </div>
        </main>
      </>
    );
  }

  return children;
}
