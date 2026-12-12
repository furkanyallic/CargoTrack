import { Navigate, Route, Routes } from 'react-router-dom';
import { getHomePathForRole, useAuth } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import HealthPage from './pages/HealthPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import TrackPage from './pages/customer/TrackPage';
import CustomerRoutes from './pages/customer/CustomerRoutes';
import BranchRoutes from './pages/branch/BranchRoutes';
import AdminRoutes from './pages/admin/AdminRoutes';

function HomeRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/health" element={<HealthPage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/customer/*"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerRoutes />
            </ProtectedRoute>
          }
        />

        <Route
          path="/branch/*"
          element={
            <ProtectedRoute allowedRoles={['STAFF']}>
              <BranchRoutes />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminRoutes />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
