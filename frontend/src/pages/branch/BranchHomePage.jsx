import { Paper, Typography } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';

export default function BranchHomePage() {
  const { user } = useAuth();
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={600} gutterBottom>
        Branch Staff Panel (Branch #{user?.branchId})
      </Typography>
      <Typography color="text.secondary">
        Logged in as {user?.email}. Branch module pages (shipments, status update, couriers) will be added here by Türkay.
      </Typography>
    </Paper>
  );
}
