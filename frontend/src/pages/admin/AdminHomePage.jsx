import { Paper, Typography } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';

export default function AdminHomePage() {
  const { user } = useAuth();
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={600} gutterBottom>
        Admin Panel
      </Typography>
      <Typography color="text.secondary">
        Logged in as {user?.email}. Admin module pages (branches, couriers, vehicles, tariffs, reports, DDL) will be added here by Hasan.
      </Typography>
    </Paper>
  );
}
