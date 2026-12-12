import { Route, Routes } from 'react-router-dom';
import BranchCouriersPage from './BranchCouriersPage';
import BranchHomePage from './BranchHomePage';

// Türkay adds branch sub-routes here without modifying App.jsx
export default function BranchRoutes() {
  return (
    <Routes>
      <Route index element={<BranchHomePage />} />
      <Route path="couriers" element={<BranchCouriersPage />} />
    </Routes>
  );
}
