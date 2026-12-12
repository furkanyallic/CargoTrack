import { Box, Paper, Tab, Tabs, Typography } from '@mui/material';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

const ADMIN_TABS = [
  { label: 'Branches', path: '/admin/branches' },
  { label: 'Couriers', path: '/admin/couriers' },
  { label: 'Vehicles', path: '/admin/vehicles' },
  { label: 'Tariffs (MERGE)', path: '/admin/tariffs' },
  { label: 'Reports', path: '/admin/reports' },
  { label: 'Database DDL', path: '/admin/ddl' },
];

export default function AdminHomePage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const currentTab =
    ADMIN_TABS.find((t) => location.pathname.startsWith(t.path))?.path ||
    '/admin/branches';

  return (
    <Box>
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Admin Panel
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Signed in as <strong>{user?.email}</strong> — Manage branches, couriers,
          vehicles, tariffs (MERGE), operational reports (DQL), and Oracle DDL actions.
        </Typography>
        <Tabs
          value={currentTab}
          onChange={(_, val) => navigate(val)}
          variant="scrollable"
          scrollButtons="auto"
        >
          {ADMIN_TABS.map((tab) => (
            <Tab key={tab.path} label={tab.label} value={tab.path} />
          ))}
        </Tabs>
      </Paper>

      <Outlet />
    </Box>
  );
}
