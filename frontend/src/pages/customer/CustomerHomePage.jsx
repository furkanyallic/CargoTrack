import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import client from '../../api/client';
import CustomerNav from './CustomerNav';

const STATUSES = [
  'CREATED',
  'ACCEPTED',
  'IN_TRANSIT',
  'ARRIVED_AT_BRANCH',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
];

const STATUS_COLOR = {
  CREATED: 'default',
  ACCEPTED: 'info',
  IN_TRANSIT: 'primary',
  ARRIVED_AT_BRANCH: 'secondary',
  OUT_FOR_DELIVERY: 'warning',
  DELIVERED: 'success',
  RETURNED: 'error',
};

export default function CustomerHomePage() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadShipments = useCallback(async (filters = {}) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;

      const { data } = await client.get('/shipments/my', { params });
      setShipments(data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shipments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShipments({});
  }, [loadShipments]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setFeedback('');
    loadShipments({ status, from: fromDate, to: toDate });
  };

  const handleReset = () => {
    setStatus('');
    setFromDate('');
    setToDate('');
    setFeedback('');
    loadShipments({});
  };

  const handleCancel = async (shipment) => {
    const ok = window.confirm(
      `Cancel shipment ${shipment.trackingNo}? This will permanently delete it.`,
    );
    if (!ok) return;

    setError('');
    setFeedback('');
    setCancellingId(shipment.shipmentId);
    try {
      await client.delete(`/shipments/${shipment.shipmentId}`);
      setFeedback(`Shipment ${shipment.trackingNo} has been cancelled.`);
      await loadShipments({ status, from: fromDate, to: toDate });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel shipment');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <Box>
      <CustomerNav />

      <Stack spacing={2.5}>
        <Paper sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            alignItems={{ md: 'center' }}
            component="form"
            onSubmit={handleFilterSubmit}
          >
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              size="small"
              sx={{ minWidth: 190 }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="From Date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="To Date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained">
                Filter
              </Button>
              <Button type="button" variant="outlined" onClick={handleReset}>
                Reset
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {error && <Alert severity="error">{error}</Alert>}
        {feedback && <Alert severity="success">{feedback}</Alert>}

        <Paper>
          <Box sx={{ p: 2.5, pb: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600}>
              My Shipments ({shipments.length})
            </Typography>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress />
            </Box>
          ) : shipments.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary" gutterBottom>
                No shipments found for the selected filters.
              </Typography>
              <Button variant="contained" component={RouterLink} to="/customer/new" sx={{ mt: 1 }}>
                Create Your First Shipment
              </Button>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Tracking No</TableCell>
                    <TableCell>Route</TableCell>
                    <TableCell>Receiver</TableCell>
                    <TableCell align="right">Weight / Price</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Created / Expected</TableCell>
                    <TableCell>Last Update</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {shipments.map((s) => (
                    <TableRow key={s.shipmentId} hover>
                      <TableCell>
                        <Typography
                          component={RouterLink}
                          to={`/track?no=${encodeURIComponent(s.trackingNo)}`}
                          variant="body2"
                          fontWeight={600}
                          sx={{ textDecoration: 'none', color: 'primary.main' }}
                        >
                          {s.trackingNo}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {s.originCity} → {s.destCity}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {s.originBranchName} → {s.destBranchName}
                        </Typography>
                      </TableCell>
                      <TableCell>{s.receiverName}</TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">{s.weightKg} kg</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {s.price} TL
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={s.currentStatus}
                          size="small"
                          color={STATUS_COLOR[s.currentStatus] || 'default'}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{s.createdAt}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Exp: {s.expectedDelivery || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{s.lastStatusAt || '—'}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<TrackChangesIcon />}
                            component={RouterLink}
                            to={`/track?no=${encodeURIComponent(s.trackingNo)}`}
                          >
                            Track
                          </Button>
                          {s.currentStatus === 'CREATED' && (
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<DeleteOutlineIcon />}
                              disabled={cancellingId === s.shipmentId}
                              onClick={() => handleCancel(s)}
                            >
                              Cancel
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>
    </Box>
  );
}
