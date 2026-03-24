import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/Dashboards/StudentDashboard';
import HodDashboard from './pages/Dashboards/HodDashboard';
import PrincipalDashboard from './pages/Dashboards/PrincipalDashboard';
import AdminDashboard from './pages/Dashboards/AdminDashboard';
import AnalyticsDashboard from './pages/Dashboards/AnalyticsDashboard';
import FileComplaint from './pages/FileComplaint';
import TrackComplaint from './pages/TrackComplaint';

// 🔐 Protected route
const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" />;
  }

  return children;
};

// 🔁 Role-based redirect
const RootRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" />;

  switch (user.role) {
    case 'Student':
    case 'Anonymous':
      return <Navigate to="/student" />;
    case 'HOD':
      return <Navigate to="/hod" />;
    case 'Principal':
      return <Navigate to="/principal" />;
    case 'Admin':
      return <Navigate to="/admin" />;
    default:
      return <Navigate to="/login" />;
  }
};

// 🎬 Animation wrapper
const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -16 }}
    transition={{ duration: 0.25, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);

// 🔁 Animated routes
const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />
        <Route path="/register" element={<PageWrapper><Register /></PageWrapper>} />

        <Route path="/student" element={
          <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
            <PageWrapper><StudentDashboard /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/student/file-complaint" element={
          <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
            <PageWrapper><FileComplaint /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/student/track" element={
          <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
            <PageWrapper><TrackComplaint /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/hod/*" element={
          <PrivateRoute allowedRoles={['HOD']}>
            <PageWrapper><HodDashboard /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/principal/*" element={
          <PrivateRoute allowedRoles={['Principal']}>
            <PageWrapper><PrincipalDashboard /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/admin/*" element={
          <PrivateRoute allowedRoles={['Admin']}>
            <PageWrapper><AdminDashboard /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/analytics" element={
          <PrivateRoute allowedRoles={['Principal', 'Admin']}>
            <PageWrapper><AnalyticsDashboard /></PageWrapper>
          </PrivateRoute>
        } />

        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </AnimatePresence>
  );
};

// 🚀 App root
function App() {
  return (
    <Router>
      <AnimatedRoutes />
    </Router>
  );
}

export default App;