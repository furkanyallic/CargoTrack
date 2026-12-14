import { Route, Routes } from 'react-router-dom';
import CustomerHomePage from './CustomerHomePage';
import CreateShipmentPage from './CreateShipmentPage';
import ProfilePage from './ProfilePage';

// Furkan adds customer sub-routes here without modifying App.jsx
export default function CustomerRoutes() {
  return (
    <Routes>
      <Route index element={<CustomerHomePage />} />
      <Route path="new" element={<CreateShipmentPage />} />
      <Route path="profile" element={<ProfilePage />} />
    </Routes>
  );
}
