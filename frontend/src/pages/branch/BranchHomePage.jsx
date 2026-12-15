import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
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
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import UpdateIcon from '@mui/icons-material/Update';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import client from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { formatStatus } from '../../utils/statusLabels';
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

const ALLOWED_TRANSITIONS = {
  CREATED: ['ACCEPTED'],
  ACCEPTED: ['IN_TRANSIT'],
  IN_TRANSIT: ['ARRIVED_AT_BRANCH'],
  ARRIVED_AT_BRANCH: ['OUT_FOR_DELIVERY', 'RETURNED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'RETURNED'],
  DELIVERED: [],
  RETURNED: [],
};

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
  const [activeCouriers, setActiveCouriers] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Assign Courier dialog state
  const [courierDialogShipment, setCourierDialogShipment] = useState(null);
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [savingCourier, setSavingCourier] = useState(false);
  const [courierError, setCourierError] = useState('');

  // Update Status dialog state
  const [statusDialogShipment, setStatusDialogShipment] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [receivedByName, setReceivedByName] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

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
    client
      .get('/branch/couriers')
      .then((res) => {
        setActiveCouriers(res.data.filter((c) => c.isActive));
      })
      .catch(() => {
        // Non-blocking: shipments table still loads even if couriers fail
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kpis = useMemo(() => {
    const total = shipments.length;
    const inProgress = shipments.filter(
      (s) => s.currentStatus !== 'DELIVERED' && s.currentStatus !== 'RETURNED',
    ).length;
    const delayed = shipments.filter((s) => s.isDelayed).length;
    const delivered = shipments.filter((s) => s.currentStatus === 'DELIVERED').length;
    return { total, inProgress, delayed, delivered };
  }, [shipments]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchShipments(query, status);
  };

  const handleClear = () => {
    setQuery('');
    setStatus('');
    fetchShipments('', '');
  };

  // --- Assign Courier handlers ---
  const openCourierDialog = (shipment) => {
    setCourierDialogShipment(shipment);
    setSelectedCourierId(shipment.courierId ? String(shipment.courierId) : '');
    setCourierError('');
  };

  const closeCourierDialog = () => {
    setCourierDialogShipment(null);
    setSelectedCourierId('');
    setCourierError('');
  };

  const handleAssignCourier = async (e) => {
    e.preventDefault();
    if (!selectedCourierId) {
      setCourierError('Please select an active courier');
      return;
    }

    setSavingCourier(true);
    setCourierError('');
    setSuccessMsg('');
    try {
      const res = await client.patch(
        `/branch/shipments/${courierDialogShipment.shipmentId}/courier`,
        { courierId: Number(selectedCourierId) },
      );
      setSuccessMsg(
        `Assigned ${res.data.courierName} to shipment ${res.data.trackingNo}.`,
      );
      closeCourierDialog();
      fetchShipments(query, status);
    } catch (err) {
      setCourierError(
        err.response?.data?.message || 'Failed to assign courier',
      );
    } finally {
      setSavingCourier(false);
    }
  };

  // --- Update Status handlers ---
  const openStatusDialog = (shipment) => {
    const allowed = ALLOWED_TRANSITIONS[shipment.currentStatus] || [];
    setStatusDialogShipment(shipment);
    setNextStatus(allowed[0] || '');
    setStatusNote('');
    setReceivedByName(shipment.receiverName || '');
    setStatusError('');
  };

  const closeStatusDialog = () => {
    setStatusDialogShipment(null);
    setNextStatus('');
    setStatusNote('');
    setReceivedByName('');
    setStatusError('');
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!nextStatus) {
      setStatusError('Please select a new status');
      return;
    }

    setSavingStatus(true);
    setStatusError('');
    setSuccessMsg('');
    try {
      const payload = {
        status: nextStatus,
        note: statusNote.trim(),
      };
      if (nextStatus === 'DELIVERED') {
        payload.receivedByName = receivedByName.trim();
      }

      const res = await client.patch(
        `/branch/shipments/${statusDialogShipment.shipmentId}/status`,
        payload,
      );
      setSuccessMsg(
        `Shipment ${res.data.trackingNo} updated: ${formatStatus(res.data.previousStatus)} → ${formatStatus(res.data.currentStatus)}.`,
      );
      closeStatusDialog();
      fetchShipments(query, status);
    } catch (err) {
      setStatusError(
        err.response?.data?.message || 'Failed to update shipment status',
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const allowedNextStatuses = statusDialogShipment
    ? ALLOWED_TRANSITIONS[statusDialogShipment.currentStatus] || []
    : [];

  return (
    <Stack spacing={2.5}>
      <BranchNav />

      {/* KPI Summary Cards */}
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Branch Shipments
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  {kpis.total}
                </Typography>
              </Box>
              <Inventory2Icon color="primary" fontSize="large" />
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  In Progress
                </Typography>
                <Typography variant="h5" fontWeight={700} color="warning.main">
                  {kpis.inProgress}
                </Typography>
              </Box>
              <LocalShippingIcon color="warning" fontSize="large" />
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Delayed
                </Typography>
                <Typography variant="h5" fontWeight={700} color="error.main">
                  {kpis.delayed}
                </Typography>
              </Box>
              <WarningAmberIcon color="error" fontSize="large" />
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Delivered
                </Typography>
                <Typography variant="h5" fontWeight={700} color="success.main">
                  {kpis.delivered}
                </Typography>
              </Box>
              <CheckCircleOutlineIcon color="success" fontSize="large" />
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Branch Shipments (Branch #{user?.branchId})
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Search shipments, assign active couriers, and update shipment statuses.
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
                {formatStatus(opt)}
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
      {successMsg && (
        <Alert severity="success" onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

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
                  <TableCell align="right"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shipments.map((s) => {
                  const isFinished =
                    s.currentStatus === 'DELIVERED' || s.currentStatus === 'RETURNED';
                  return (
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
                        <Stack spacing={0.5}>
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <Chip
                              label={formatStatus(s.currentStatus)}
                              color={STATUS_COLORS[s.currentStatus] || 'default'}
                              size="small"
                            />
                            {s.isDelayed && (
                              <Chip
                                label="Delayed"
                                color="error"
                                variant="outlined"
                                size="small"
                              />
                            )}
                          </Stack>
                          {s.lastNote && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ maxWidth: 220, display: 'block' }}
                            >
                              {s.lastNote}
                            </Typography>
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
                      <TableCell align="right">
                        {!isFinished && (
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<LocalShippingIcon />}
                              onClick={() => openCourierDialog(s)}
                            >
                              {s.courierId ? 'Courier' : 'Assign'}
                            </Button>
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<UpdateIcon />}
                              onClick={() => openStatusDialog(s)}
                            >
                              Status
                            </Button>
                          </Stack>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Assign Courier Dialog */}
      <Dialog
        open={Boolean(courierDialogShipment)}
        onClose={closeCourierDialog}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleAssignCourier}>
          <DialogTitle>Assign Courier</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {courierDialogShipment && (
                <Typography variant="body2" color="text.secondary">
                  Shipment <strong>{courierDialogShipment.trackingNo}</strong> (
                  {courierDialogShipment.receiverName})
                </Typography>
              )}

              {courierError && <Alert severity="error">{courierError}</Alert>}

              <TextField
                select
                label="Active Branch Courier"
                value={selectedCourierId}
                onChange={(e) => setSelectedCourierId(e.target.value)}
                required
                fullWidth
              >
                {activeCouriers.map((c) => (
                  <MenuItem key={c.courierId} value={String(c.courierId)}>
                    {c.fullName} {c.plateNo ? `(${c.plateNo})` : '(No vehicle)'}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeCourierDialog} disabled={savingCourier}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={savingCourier}>
              {savingCourier ? 'Saving...' : 'Save'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog
        open={Boolean(statusDialogShipment)}
        onClose={closeStatusDialog}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={handleUpdateStatus}>
          <DialogTitle>Update Shipment Status</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {statusDialogShipment && (
                <Stack spacing={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Shipment <strong>{statusDialogShipment.trackingNo}</strong> (
                    {statusDialogShipment.receiverName})
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" color="text.secondary">
                      Current:
                    </Typography>
                    <Chip
                      label={formatStatus(statusDialogShipment.currentStatus)}
                      color={STATUS_COLORS[statusDialogShipment.currentStatus] || 'default'}
                      size="small"
                    />
                  </Stack>
                </Stack>
              )}

              {statusError && <Alert severity="error">{statusError}</Alert>}

              <TextField
                select
                label="Next Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                required
                fullWidth
              >
                {allowedNextStatuses.map((st) => (
                  <MenuItem key={st} value={st}>
                    {formatStatus(st)}
                  </MenuItem>
                ))}
              </TextField>

              {nextStatus === 'DELIVERED' && !statusDialogShipment?.courierId && (
                <Alert severity="warning">
                  No courier is assigned to this shipment yet. Assign a courier first.
                </Alert>
              )}

              {nextStatus === 'DELIVERED' && (
                <TextField
                  label="Received By Name"
                  value={receivedByName}
                  onChange={(e) => setReceivedByName(e.target.value)}
                  required
                  fullWidth
                />
              )}

              <TextField
                label={nextStatus === 'RETURNED' ? 'Return Reason (Required)' : 'Note (Optional)'}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                required={nextStatus === 'RETURNED'}
                multiline
                rows={2}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeStatusDialog} disabled={savingStatus}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={savingStatus}>
              {savingStatus ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
