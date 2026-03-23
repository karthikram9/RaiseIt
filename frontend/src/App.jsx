import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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

function App() {
  return (
    <Router>
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/student" element={
            <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
                <StudentDashboard />
            </PrivateRoute>
            } />
            <Route path="/student/file-complaint" element={
            <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
                <FileComplaint />
            </PrivateRoute>
            } />
            <Route path="/student/track" element={
            <PrivateRoute allowedRoles={['Student', 'Anonymous']}>
                <TrackComplaint />
            </PrivateRoute>
            } />
            
            <Route path="/hod/*" element={
            <PrivateRoute allowedRoles={['HOD']}>
                <HodDashboard />
            </PrivateRoute>
            } />

            <Route path="/principal/*" element={
            <PrivateRoute allowedRoles={['Principal']}>
                <PrincipalDashboard />
            </PrivateRoute>
            } />

            <Route path="/admin/*" element={
            <PrivateRoute allowedRoles={['Admin']}>
                <AdminDashboard />
            </PrivateRoute>
            } />

            <Route path="/analytics" element={
            <PrivateRoute allowedRoles={['Principal', 'Admin']}>
                <AnalyticsDashboard />
            </PrivateRoute>
            } />

            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
    </Router>
  );
}

export default App;
