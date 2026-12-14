import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
  Divider,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepContent,
  StepLabel,
  Stepper,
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
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PrintIcon from '@mui/icons-material/Print';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import PaymentsIcon from '@mui/icons-material/Payments';
import client from '../../api/client';
import { formatStatus } from '../../utils/statusLabels';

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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPrintableLabel(detail) {
  const win = window.open('', '_blank', 'width=720,height=600');
  if (!win) return;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Shipping Label – ${escapeHtml(detail.trackingNo)}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
    .label { border: 2px solid #111; padding: 20px; max-width: 620px; margin: 0 auto; }
    .top { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: 1px; }
    .zone { border: 1px solid #111; padding: 4px 10px; font-weight: 700; font-size: 13px; }
    .tracking { text-align: center; padding: 14px; background: #f4f4f4; border: 1px dashed #333; margin-bottom: 16px; }
    .tracking-no { font-family: monospace; font-size: 26px; font-weight: 700; letter-spacing: 3px; }
    .grid { display: flex; gap: 16px; margin-bottom: 16px; }
    .box { flex: 1; border: 1px solid #999; padding: 12px; }
    .box h4 { margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #555; }
    .box p { margin: 2px 0; font-size: 14px; }
    .meta { display: flex; justify-content: space-between; border-top: 1px solid #999; padding-top: 10px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="label">
    <div class="top">
      <div class="brand">CARGOTRACK</div>
      <div class="zone">${escapeHtml(detail.tariffZone)}</div>
    </div>
    <div class="tracking">
      <div style="font-size:12px;color:#555;margin-bottom:4px;">TRACKING NUMBER</div>
      <div class="tracking-no">${escapeHtml(detail.trackingNo)}</div>
    </div>
    <div class="grid">
      <div class="box">
        <h4>From (Sender)</h4>
        <p><strong>${escapeHtml(detail.senderName)}</strong></p>
        <p>${escapeHtml(detail.senderPhone)}</p>
        <p>${escapeHtml(detail.originBranchName)} (${escapeHtml(detail.originCity)})</p>
      </div>
      <div class="box">
        <h4>To (Receiver)</h4>
        <p><strong>${escapeHtml(detail.receiverName)}</strong></p>
        <p>${escapeHtml(detail.receiverPhone)}</p>
        <p>${escapeHtml(detail.receiverAddress)}</p>
        <p><strong>${escapeHtml(detail.receiverCity)}</strong> – ${escapeHtml(detail.destBranchName)}</p>
      </div>
    </div>
    <div class="meta">
      <div><strong>Weight:</strong> ${escapeHtml(detail.weightKg)} kg</div>
      <div><strong>Fee:</strong> ${escapeHtml(detail.price)} TL</div>
      <div><strong>Created:</strong> ${escapeHtml(detail.createdAt)}</div>
      <div><strong>Est. Delivery:</strong> ${escapeHtml(detail.expectedDelivery || '—')}</div>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export default function CustomerHomePage() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Detail modal state
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detail, setDetail] = useState(null);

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

  const kpis = useMemo(() => {
    const total = shipments.length;
    const delivered = shipments.filter((s) => s.currentStatus === 'DELIVERED').length;
    const inProgress = shipments.filter(
      (s) => s.currentStatus !== 'DELIVERED' && s.currentStatus !== 'RETURNED',
    ).length;
    const totalSpent = shipments.reduce((sum, s) => sum + Number(s.price || 0), 0);
    return { total, delivered, inProgress, totalSpent };
  }, [shipments]);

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

  const handleOpenDetail = async (shipmentId) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError('');
    setDetail(null);
    try {
      const { data } = await client.get(`/shipments/${shipmentId}`);
      setDetail(data);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load shipment details');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      {/* KPI Summary Cards */}
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Total Shipments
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
        <Grid item xs={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Total Spent
                </Typography>
                <Typography variant="h5" fontWeight={700} color="primary.main">
                  {kpis.totalSpent} TL
                </Typography>
              </Box>
              <PaymentsIcon color="primary" fontSize="large" />
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Filter Bar */}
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
                {formatStatus(s)}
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

      {/* Shipments Table */}
      <Paper>
        <Box
          sx={{
            p: 2.5,
            pb: 1.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="h6" fontWeight={600}>
            My Shipments ({shipments.length})
          </Typography>
          <Button variant="contained" size="small" component={RouterLink} to="/customer/new">
            New Shipment
          </Button>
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
                        label={formatStatus(s.currentStatus)}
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
                          startIcon={<InfoOutlinedIcon />}
                          onClick={() => handleOpenDetail(s.shipmentId)}
                        >
                          Details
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

      {/* Shipment Detail & Printable Label Dialog */}
      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              Shipment Details {detail ? `– ${detail.trackingNo}` : ''}
            </Typography>
            {detail && (
              <Chip
                label={formatStatus(detail.currentStatus)}
                size="small"
                color={STATUS_COLOR[detail.currentStatus] || 'default'}
              />
            )}
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          )}
          {detailError && <Alert severity="error">{detailError}</Alert>}
          {detail && !detailLoading && (
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                    <Typography variant="overline" color="text.secondary">
                      Sender &amp; Origin
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {detail.senderName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {detail.senderPhone}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {detail.originBranchName} ({detail.originCity})
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                    <Typography variant="overline" color="text.secondary">
                      Receiver &amp; Destination
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      {detail.receiverName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {detail.receiverPhone}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      {detail.receiverAddress}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {detail.destBranchName} ({detail.destCity})
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Paper variant="outlined" sx={{ p: 2 }}>
                <Grid container spacing={2}>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" color="text.secondary">
                      Weight
                    </Typography>
                    <Typography fontWeight={600}>{detail.weightKg} kg</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" color="text.secondary">
                      Price ({detail.tariffZone})
                    </Typography>
                    <Typography fontWeight={600}>{detail.price} TL</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" color="text.secondary">
                      Created
                    </Typography>
                    <Typography fontWeight={600}>{detail.createdAt}</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" color="text.secondary">
                      Expected Delivery
                    </Typography>
                    <Typography fontWeight={600}>{detail.expectedDelivery || '—'}</Typography>
                  </Grid>
                </Grid>
              </Paper>

              {detail.courierName && (
                <Alert severity="info">
                  Assigned Courier: <strong>{detail.courierName}</strong> ({detail.courierPhone})
                </Alert>
              )}

              {detail.receivedByName && (
                <Alert severity="success">
                  Delivered on <strong>{detail.deliveredAt}</strong> — Received by{' '}
                  <strong>{detail.receivedByName}</strong>
                </Alert>
              )}

              {detail.returnReason && (
                <Alert severity="error">
                  Return Reason: <strong>{detail.returnReason}</strong>
                </Alert>
              )}

              <Divider />

              <Box>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Status Timeline ({detail.timeline?.length || 0})
                </Typography>
                <Stepper orientation="vertical" activeStep={(detail.timeline?.length || 1) - 1}>
                  {(detail.timeline || []).map((step) => (
                    <Step key={step.statusId} completed active>
                      <StepLabel>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Chip
                            label={formatStatus(step.statusCode)}
                            size="small"
                            color={STATUS_COLOR[step.statusCode] || 'default'}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {step.changedAt}
                          </Typography>
                        </Stack>
                      </StepLabel>
                      <StepContent>
                        {step.branchName && (
                          <Typography variant="body2" fontWeight={500}>
                            {step.branchName} ({step.branchCity})
                          </Typography>
                        )}
                        {step.note && (
                          <Typography variant="body2" color="text.secondary">
                            {step.note}
                          </Typography>
                        )}
                      </StepContent>
                    </Step>
                  ))}
                </Stepper>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {detail && (
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => openPrintableLabel(detail)}
            >
              Print Label
            </Button>
          )}
          <Button variant="contained" onClick={() => setDetailOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
