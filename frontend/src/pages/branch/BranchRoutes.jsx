import { Route, Routes } from 'react-router-dom';
import BranchHomePage from './BranchHomePage';

// Türkay adds branch sub-routes here without modifying App.jsx
export default function BranchRoutes() {
  return (
    <Routes>
      <Route index element={<BranchHomePage />} />
    </Routes>
  );
}
