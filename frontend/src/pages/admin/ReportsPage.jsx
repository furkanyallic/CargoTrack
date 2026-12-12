import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import client from '../../api/client';

export default function ReportsPage() {
  const [tab, setTab] = useState(0);
  const [perBranch, setPerBranch] = useState([]);
  const [delayed, setDelayed] = useState([]);
  const [courierPerf, setCourierPerf] = useState({
    couriers: [],
    aboveAverageCouriers: [],
  });
  const [monthlyRev, setMonthlyRev] = useState([]);
  const [error, setError] = useState('');

  const loadAllReports = async () => {
    setError('');
    try {
      const [bRes, dRes, cRes, mRes] = await Promise.all([
        client.get('/admin/reports/shipments-per-branch'),
        client.get('/admin/reports/delayed'),
        client.get('/admin/reports/courier-performance'),
        client.get('/admin/reports/monthly-revenue'),
      ]);
      setPerBranch(bRes.data);
      setDelayed(dRes.data);
      setCourierPerf(cRes.data);
      setMonthlyRev(mRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reports');
    }
  };

  useEffect(() => {
    loadAllReports();
  }, []);

  return (
    <Stack spacing={2.5}>
      {error && <Alert severity="error">{error}</Alert>}

      <Paper sx={{ p: 2 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
        >
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="Shipments / Branch (LEFT JOIN)" />
            <Tab label={`Delayed (${delayed.length})`} />
            <Tab label="Courier Performance (Subquery)" />
            <Tab label="Monthly Revenue" />
          </Tabs>
          <Button size="small" variant="outlined" onClick={loadAllReports}>
            Refresh
          </Button>
        </Stack>
      </Paper>

      {tab === 0 && (
        <TableContainer component={Paper}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Daily Shipments per Branch (LEFT OUTER JOIN + GROUP BY)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Branches with 0 shipments (e.g. Bursa Nilüfer) are preserved via LEFT OUTER JOIN.
            </Typography>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Branch</strong></TableCell>
                <TableCell><strong>City</strong></TableCell>
                <TableCell><strong>Day</strong></TableCell>
                <TableCell align="right"><strong>Shipments</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {perBranch.map((r, i) => (
                <TableRow key={`${r.branchId}-${r.shipmentDay || i}`}>
                  <TableCell>{r.branchName}</TableCell>
                  <TableCell>{r.city}</TableCell>
                  <TableCell>{r.shipmentDay || '—'}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={r.shipmentCount}
                      size="small"
                      color={r.shipmentCount === 0 ? 'default' : 'primary'}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Delayed Shipments
            </Typography>
            <Typography variant="caption" color="text.secondary">
              expected_delivery &lt; TRUNC(SYSDATE) AND current_status NOT IN (&apos;DELIVERED&apos;, &apos;RETURNED&apos;)
            </Typography>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Tracking No</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Origin → Dest</strong></TableCell>
                <TableCell><strong>Receiver</strong></TableCell>
                <TableCell><strong>Expected</strong></TableCell>
                <TableCell align="right"><strong>Days Delayed</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {delayed.map((r) => (
                <TableRow key={r.shipmentId}>
                  <TableCell><code>{r.trackingNo}</code></TableCell>
                  <TableCell><Chip label={r.currentStatus} size="small" /></TableCell>
                  <TableCell>{r.originBranch} → {r.destBranch}</TableCell>
                  <TableCell>{r.receiverName}</TableCell>
                  <TableCell>{r.expectedDelivery}</TableCell>
                  <TableCell align="right">
                    <Chip label={`${r.daysDelayed} d`} size="small" color="error" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 2 && (
        <Stack spacing={3}>
          <TableContainer component={Paper}>
            <Box sx={{ p: 2, pb: 1 }}>
              <Typography variant="subtitle1" fontWeight={600} color="primary">
                Top Couriers — Strictly Above Average Deliveries (GROUP BY + HAVING + Subquery)
              </Typography>
            </Box>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Courier</strong></TableCell>
                  <TableCell><strong>Branch</strong></TableCell>
                  <TableCell align="right"><strong>Deliveries</strong></TableCell>
                  <TableCell align="right"><strong>Avg Delivery Days</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {courierPerf.aboveAverageCouriers.map((c) => (
                  <TableRow key={c.courierId}>
                    <TableCell><strong>{c.fullName}</strong></TableCell>
                    <TableCell>{c.branchName}</TableCell>
                    <TableCell align="right">
                      <Chip label={c.deliveryCount} size="small" color="success" />
                    </TableCell>
                    <TableCell align="right">{c.avgDeliveryDays ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TableContainer component={Paper}>
            <Box sx={{ p: 2, pb: 1 }}>
              <Typography variant="subtitle1" fontWeight={600}>
                All Couriers Performance (LEFT OUTER JOIN)
              </Typography>
            </Box>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Courier</strong></TableCell>
                  <TableCell><strong>Branch</strong></TableCell>
                  <TableCell align="right"><strong>Deliveries</strong></TableCell>
                  <TableCell align="right"><strong>Avg Delivery Days</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {courierPerf.couriers.map((c) => (
                  <TableRow key={c.courierId}>
                    <TableCell>{c.fullName}</TableCell>
                    <TableCell>{c.branchName}</TableCell>
                    <TableCell align="right">{c.deliveryCount}</TableCell>
                    <TableCell align="right">{c.avgDeliveryDays ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      )}

      {tab === 3 && (
        <TableContainer component={Paper}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Monthly Revenue (TO_CHAR YYYY-MM + GROUP BY / HAVING)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Excludes RETURNED shipments.
            </Typography>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Month</strong></TableCell>
                <TableCell align="right"><strong>Shipments</strong></TableCell>
                <TableCell align="right"><strong>Total Revenue (TL)</strong></TableCell>
                <TableCell align="right"><strong>Average Price (TL)</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {monthlyRev.map((m) => (
                <TableRow key={m.revenueMonth}>
                  <TableCell><strong>{m.revenueMonth}</strong></TableCell>
                  <TableCell align="right">{m.shipmentCount}</TableCell>
                  <TableCell align="right"><strong>{m.totalRevenue} TL</strong></TableCell>
                  <TableCell align="right">{m.avgPrice} TL</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}
