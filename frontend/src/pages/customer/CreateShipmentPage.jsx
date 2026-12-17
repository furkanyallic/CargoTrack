import { useEffect, useMemo, useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import client from '../../api/client';
import CustomerNav from './CustomerNav';

const DRAFT_KEY = 'cargotrack_create_shipment_draft';

const EMPTY_FORM = {
  originBranchId: '',
  receiverCity: '',
  receiverName: '',
  receiverPhone: '',
  receiverAddress: '',
  weightKg: '',
};

function readDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY_FORM, ...JSON.parse(raw) } : EMPTY_FORM;
  } catch {
    return EMPTY_FORM;
  }
}

export default function CreateShipmentPage() {
  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [form, setForm] = useState(readDraft);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    let active = true;
    client
      .get('/branches')
      .then((res) => {
        if (active) setBranches(res.data || []);
      })
      .catch(() => {
        if (active) setError('Could not load branches list');
      })
      .finally(() => {
        if (active) setLoadingBranches(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Receiver city dropdown only lists cities that have at least one branch
  const cities = useMemo(() => {
    const unique = [];
    const seen = new Set();
    for (const b of branches) {
      if (!seen.has(b.city)) {
        seen.add(b.city);
        unique.push(b.city);
      }
    }
    return unique;
  }, [branches]);

  const selectedOrigin = branches.find(
    (b) => String(b.branchId) === String(form.originBranchId),
  );

  const zonePreview =
    selectedOrigin && form.receiverCity
      ? selectedOrigin.city === form.receiverCity
        ? 'LOCAL (+1 day)'
        : 'DOMESTIC (+3 days)'
      : null;

  useEffect(() => {
    const w = Number(form.weightKg);
    if (!form.originBranchId || !form.receiverCity || !Number.isFinite(w) || w <= 0) {
      setQuote(null);
      setQuoteError('');
      return;
    }

    let active = true;
    setQuoting(true);
    setQuoteError('');

    const timer = setTimeout(() => {
      client
        .get('/tariffs/quote', {
          params: {
            originBranchId: form.originBranchId,
            receiverCity: form.receiverCity,
            weightKg: w,
          },
        })
        .then((res) => {
          if (active) setQuote(res.data);
        })
        .catch((err) => {
          if (active) {
            setQuote(null);
            setQuoteError(err.response?.data?.message || 'Could not calculate price');
          }
        })
        .finally(() => {
          if (active) setQuoting(false);
        });
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.originBranchId, form.receiverCity, form.weightKg]);

  const handleChange = (field) => (e) => {
    setForm((prev) => {
      const next = { ...prev, [field]: e.target.value };
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCreated(null);
    setSubmitting(true);
    try {
      const { data } = await client.post('/shipments', {
        originBranchId: Number(form.originBranchId),
        receiverCity: form.receiverCity,
        receiverName: form.receiverName,
        receiverPhone: form.receiverPhone,
        receiverAddress: form.receiverAddress,
        weightKg: Number(form.weightKg),
      });
      setCreated(data);
      setForm(EMPTY_FORM);
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create shipment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box maxWidth={680} mx="auto">
      <CustomerNav />

      <Paper sx={{ p: 3.5 }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h5" fontWeight={600}>
              Create New Shipment
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Price and expected delivery date are calculated automatically from the tariff table.
            </Typography>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          {created && (
            <Alert
              severity="success"
              action={
                <Button
                  color="inherit"
                  size="small"
                  component={RouterLink}
                  to={`/track?no=${encodeURIComponent(created.trackingNo)}`}
                >
                  Track
                </Button>
              }
            >
              Shipment created! Tracking No: <strong>{created.trackingNo}</strong> — Price:{' '}
              <strong>{created.price} TL</strong> — Expected Delivery:{' '}
              <strong>{created.expectedDelivery}</strong>
            </Alert>
          )}

          {loadingBranches ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <Stack spacing={2} component="form" onSubmit={handleSubmit}>
              <TextField
                select
                label="Origin Branch"
                value={form.originBranchId}
                onChange={handleChange('originBranchId')}
                required
                fullWidth
              >
                {branches.map((b) => (
                  <MenuItem key={b.branchId} value={b.branchId}>
                    {b.branchName} ({b.city})
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Receiver City"
                value={form.receiverCity}
                onChange={handleChange('receiverCity')}
                helperText="Only cities served by a CargoTrack branch are listed"
                required
                fullWidth
              >
                {cities.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>

              {zonePreview && (
                <Box>
                  <Chip
                    label={`Tariff Zone: ${zonePreview}`}
                    color={zonePreview.startsWith('LOCAL') ? 'success' : 'primary'}
                    size="small"
                    variant="outlined"
                  />
                </Box>
              )}

              <TextField
                label="Receiver Full Name"
                value={form.receiverName}
                onChange={handleChange('receiverName')}
                required
                fullWidth
              />

              <TextField
                label="Receiver Phone"
                value={form.receiverPhone}
                onChange={handleChange('receiverPhone')}
                placeholder="05321234567"
                helperText="10 or 11 digits, numbers only"
                required
                fullWidth
              />

              <TextField
                label="Receiver Address"
                value={form.receiverAddress}
                onChange={handleChange('receiverAddress')}
                multiline
                minRows={2}
                required
                fullWidth
              />

              <TextField
                label="Weight (kg)"
                type="number"
                value={form.weightKg}
                onChange={handleChange('weightKg')}
                slotProps={{ htmlInput: { step: '0.1', min: '0.1' } }}
                helperText="Current tariffs cover weights from > 0 kg up to 30 kg"
                required
                fullWidth
              />

              {quoting && (
                <Typography variant="body2" color="text.secondary">
                  Calculating estimated price...
                </Typography>
              )}

              {quote && !quoting && (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, bgcolor: '#f0f7ff', borderColor: 'primary.light' }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ sm: 'center' }}
                    spacing={1}
                  >
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Estimated Shipping Fee ({quote.zone})
                      </Typography>
                      <Typography variant="h5" fontWeight={700} color="primary.main">
                        {quote.price} TL
                      </Typography>
                    </Box>
                    <Box textAlign={{ sm: 'right' }}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Expected Delivery
                      </Typography>
                      <Typography variant="body1" fontWeight={600}>
                        {quote.expectedDelivery} (+{quote.deliveryDays} day
                        {quote.deliveryDays > 1 ? 's' : ''})
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              )}

              {quoteError && !quoting && <Alert severity="warning">{quoteError}</Alert>}

              <Button type="submit" variant="contained" size="large" disabled={submitting || Boolean(quoteError)}>
                {submitting ? 'Creating Shipment...' : 'Create Shipment'}
              </Button>
            </Stack>
          )}
        </Stack>
      </Paper>
    </Box>
  );
}
