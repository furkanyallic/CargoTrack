import { Paper, Typography } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';

export default function CustomerHomePage() {
  const { user } = useAuth();
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={600} gutterBottom>
        Customer Panel
      </Typography>
      <Typography color="text.secondary">
        Logged in as {user?.email}. Customer module pages (create shipment, my shipments) will be added here.
      </Typography>
    </Paper>
  );
}
