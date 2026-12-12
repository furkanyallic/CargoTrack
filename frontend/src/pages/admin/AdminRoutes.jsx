import { Navigate, Route, Routes } from 'react-router-dom';
import AdminHomePage from './AdminHomePage';
import BranchesPage from './BranchesPage';
import CouriersPage from './CouriersPage';
import VehiclesPage from './VehiclesPage';
import TariffsPage from './TariffsPage';
import ReportsPage from './ReportsPage';
import DdlPage from './DdlPage';

// Hasan's admin sub-routes (keeps App.jsx untouched)
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminHomePage />}>
        <Route index element={<Navigate to="branches" replace />} />
        <Route path="branches" element={<BranchesPage />} />
        <Route path="couriers" element={<CouriersPage />} />
        <Route path="vehicles" element={<VehiclesPage />} />
        <Route path="tariffs" element={<TariffsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="ddl" element={<DdlPage />} />
      </Route>
    </Routes>
  );
}
