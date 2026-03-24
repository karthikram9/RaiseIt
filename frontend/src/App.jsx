import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContext } from 'react';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/Dashboards/StudentDashboard';
import HodDashboard from './pages/Dashboards/HodDashboard';
import PrincipalDashboard from './pages/Dashboards/PrincipalDashboard';
import AdminDashboard from './pages/Dashboards/AdminDashboard';
import AnalyticsDashboard from './pages/Dashboards/AnalyticsDashboard';
import FileComplaint from './pages/FileComplaint';
import TrackComplaint from './pages/TrackComplaint';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);
  
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" />;
  }
  return children;
};

const RootRedirect = () => {
    const { user, loading } = useContext(AuthContext);
    if(loading) return null;
    if(!user) return <Navigate to="/login" />;
    
    switch(user.role) {
        case 'Student':
        case 'Anonymous': return <Navigate to="/student" />;
        case 'HOD': return <Navigate to="/hod" />;
        case 'Principal': return <Navigate to="/principal" />;
        case 'Admin': return <Navigate to="/admin" />;
        default: return <Navigate to="/login" />;
    }
}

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

function App() {
  if (!navigator.onLine) {
    return (
        <div style={{ padding: '40px', color: 'white', background: '#020817', height: '100vh', fontFamily: 'sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <h1>No internet connection. Please check your network.</h1>
        </div>
    );
  }

  return (
    <Router>
        <AnimatedRoutes />
    </Router>
  );
}

export default App;
