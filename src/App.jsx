import { Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout';
import PageHeader from './components/PageHeader';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Explore from './pages/Explore';
import RoutesPage from './pages/RoutesPage';
import MapPage from './pages/MapPage';
import LandmarkDetails from './pages/LandmarkDetails';
import ARExperience from './pages/ARExperience';
import TimelinePage from './pages/TimelinePage';
import ProfilePage from './pages/ProfilePage';

import AdminOverview from './pages/admin/AdminOverview';
import AdminLandmarks from './pages/admin/AdminLandmarks';
import AdminTimelines from './pages/admin/AdminTimelines';
import AdminRoutes from './pages/admin/AdminRoutes';
import AdminARContent from './pages/admin/AdminARContent';
import AdminMedia from './pages/admin/AdminMedia';
import AdminLanguages from './pages/admin/AdminLanguages';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminUsers from './pages/admin/AdminUsers';

function NotFound() {
  return (
    <>
      <PageHeader eyebrow="404" title="Page not found" subtitle="The requested page does not exist." />
      <main className="container section">
        <div className="state">
          <Link className="btn btn-primary" to="/">
            Return Home
          </Link>
        </div>
      </main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/map/:routeId" element={<MapPage />} />
        <Route path="/landmark/:id" element={<LandmarkDetails />} />
        <Route path="/ar/:landmarkId" element={<ARExperience />} />
        <Route path="/timeline/:landmarkId" element={<TimelinePage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="/admin" element={<AdminRoute><AdminOverview /></AdminRoute>} />
        <Route path="/admin/landmarks" element={<AdminRoute><AdminLandmarks /></AdminRoute>} />
        <Route path="/admin/timeline" element={<AdminRoute><AdminTimelines /></AdminRoute>} />
        <Route path="/admin/routes" element={<AdminRoute><AdminRoutes /></AdminRoute>} />
        <Route path="/admin/ar-content" element={<AdminRoute><AdminARContent /></AdminRoute>} />
        <Route path="/admin/media" element={<AdminRoute><AdminMedia /></AdminRoute>} />
        <Route path="/admin/languages" element={<AdminRoute><AdminLanguages /></AdminRoute>} />
        <Route path="/admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
