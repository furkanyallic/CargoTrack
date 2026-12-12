import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import client from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import BranchNav from './BranchNav';

const STATUS_OPTIONS = [
  'CREATED',
  'ACCEPTED',
  'IN_TRANSIT',
  'ARRIVED_AT_BRANCH',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
];

const STATUS_COLORS = {
  CREATED: 'default',
  ACCEPTED: 'info',
  IN_TRANSIT: 'primary',
  ARRIVED_AT_BRANCH: 'secondary',
  OUT_FOR_DELIVERY: 'warning',
  DELIVERED: 'success',
  RETURNED: 'error',
};

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('tr-TR');
}

export default function BranchHomePage() {
  const { user } = useAuth();

  const [shipments, setShipments] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchShipments = async (searchQ = query, searchStatus = status) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchQ.trim()) params.q = searchQ.trim();
      if (searchStatus) params.status = searchStatus;
      const res = await client.get('/branch/shipments', { params });
      setShipments(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load branch shipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchShipments(query, status);
  };

  const handleClear = () => {
    setQuery('');
    setStatus('');
    fetchShipments('', '');
  };

  return (
    <Stack spacing={3}>
      <BranchNav />

      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Branch Shipments (Branch #{user?.branchId})
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Search and filter shipments whose origin or destination is your branch.
        </Typography>

        <Stack
          component="form"
          onSubmit={handleSearch}
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ sm: 'center' }}
        >
          <TextField
            label="Search tracking no or receiver name"
            size="small"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ minWidth: 280, flexGrow: 1 }}
          />

          <TextField
            select
            label="Status"
            size="small"
            value={status}
            onChange={(e) => {
              const next = e.target.value;
              setStatus(next);
              fetchShipments(query, next);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </TextField>

          <Button type="submit" variant="contained" startIcon={<SearchIcon />}>
            Search
          </Button>
          <Button variant="outlined" onClick={handleClear}>
            Reset
          </Button>
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper>
        {loading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <CircularProgress />
          </Box>
        ) : shipments.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No shipments found matching the current filters.
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f5f7fa' }}>
                  <TableCell><strong>Tracking No</strong></TableCell>
                  <TableCell><strong>Route</strong></TableCell>
                  <TableCell><strong>Receiver</strong></TableCell>
                  <TableCell><strong>Weight / Price</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Courier</strong></TableCell>
                  <TableCell><strong>Expected Delivery</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shipments.map((s) => (
                  <TableRow key={s.shipmentId} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {s.trackingNo}
                    </TableCell>
                    <TableCell>
                      {s.originBranchName} → {s.destBranchName}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{s.receiverName}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {s.receiverPhone}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {s.weightKg} kg · {s.price} TL
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Chip
                          label={s.currentStatus}
                          color={STATUS_COLORS[s.currentStatus] || 'default'}
                          size="small"
                        />
                        {s.isDelayed && (
                          <Chip label="DELAYED" color="error" variant="outlined" size="small" />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {s.courierName || (
                        <Typography variant="body2" color="text.secondary">
                          Unassigned
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(s.expectedDelivery)}</TableCell>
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
