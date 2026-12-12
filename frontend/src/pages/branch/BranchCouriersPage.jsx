import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import client from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import BranchNav from './BranchNav';

export default function BranchCouriersPage() {
  const { user } = useAuth();

  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await client.get('/branch/couriers');
        if (active) setCouriers(res.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load branch couriers');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Stack spacing={3}>
      <BranchNav />

      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Branch Couriers (Branch #{user?.branchId})
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Couriers assigned to your branch along with their vehicle information (if any).
        </Typography>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper>
        {loading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <CircularProgress />
          </Box>
        ) : couriers.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">No couriers registered for this branch.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f5f7fa' }}>
                  <TableCell><strong>ID</strong></TableCell>
                  <TableCell><strong>Full Name</strong></TableCell>
                  <TableCell><strong>Phone</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Vehicle Plate</strong></TableCell>
                  <TableCell><strong>Vehicle Type</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {couriers.map((c) => (
                  <TableRow key={c.courierId} hover>
                    <TableCell>#{c.courierId}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{c.fullName}</TableCell>
                    <TableCell>{c.phone}</TableCell>
                    <TableCell>
                      <Chip
                        label={c.isActive ? 'ACTIVE' : 'INACTIVE'}
                        color={c.isActive ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>
                      {c.plateNo || (
                        <Typography variant="body2" color="text.secondary" component="span">
                          No vehicle
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{c.vehicleType || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
