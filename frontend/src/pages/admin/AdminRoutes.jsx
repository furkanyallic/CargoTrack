import { Route, Routes } from 'react-router-dom';
import AdminHomePage from './AdminHomePage';

// Hasan adds admin sub-routes here without modifying App.jsx
export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminHomePage />} />
    </Routes>
  );
}
