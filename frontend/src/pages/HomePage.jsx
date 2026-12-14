import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CalculateIcon from '@mui/icons-material/Calculate';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import TimelineIcon from '@mui/icons-material/Timeline';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PaymentsIcon from '@mui/icons-material/Payments';
import client from '../api/client';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';

const SAMPLE_TRACKING = ['CT0000000010', 'CT0000000008', 'CT0000000014'];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [trackingInput, setTrackingInput] = useState('');

  // Quick price estimator state
  const [branches, setBranches] = useState([]);
  const [originBranchId, setOriginBranchId] = useState('');
  const [receiverCity, setReceiverCity] = useState('');
  const [weightKg, setWeightKg] = useState('2.5');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    let active = true;
    client
      .get('/branches')
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setBranches(list);
        if (list.length >= 2) {
          setOriginBranchId(String(list[0].branchId));
          setReceiverCity(list[1].city);
        } else if (list.length === 1) {
          setOriginBranchId(String(list[0].branchId));
          setReceiverCity(list[0].city);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  useEffect(() => {
    const w = Number(weightKg);
    if (!originBranchId || !receiverCity || !Number.isFinite(w) || w <= 0) {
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
          params: { originBranchId, receiverCity, weightKg: w },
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
  }, [originBranchId, receiverCity, weightKg]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track?no=${encodeURIComponent(cleaned)}`);
  };

  return (
    <Stack spacing={4}>
      {/* Hero & Tracking Search */}
      <Paper
        elevation={2}
        sx={{
          p: { xs: 3, md: 5 },
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
          color: 'white',
        }}
      >
        <Stack spacing={3} maxWidth={720}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LocalShippingIcon fontSize="large" />
            <Typography variant="overline" sx={{ letterSpacing: 1.5, opacity: 0.9 }}>
              CargoTrack Logistics Network
            </Typography>
          </Stack>

          <Box>
            <Typography variant="h3" fontWeight={700} sx={{ fontSize: { xs: '1.9rem', md: '2.5rem' } }} gutterBottom>
              Send &amp; Track Your Packages With Full Transparency
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Follow every step of your shipment from branch acceptance to doorstep delivery,
              or estimate your shipping price instantly.
            </Typography>
          </Box>

          <Paper
            component="form"
            onSubmit={handleTrackSubmit}
            sx={{ p: 1, display: 'flex', gap: 1, flexDirection: { xs: 'column', sm: 'row' } }}
          >
            <TextField
              placeholder="Enter tracking number (e.g. CT0000000010)"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              size="small"
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              color="secondary"
              startIcon={<SearchIcon />}
              sx={{ minWidth: 140, fontWeight: 600 }}
            >
              Track
            </Button>
          </Paper>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              Sample tracking numbers:
            </Typography>
            {SAMPLE_TRACKING.map((no) => (
              <Chip
                key={no}
                label={no}
                size="small"
                onClick={() => navigate(`/track?no=${no}`)}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.18)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
                }}
              />
            ))}
          </Stack>

          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            {isAuthenticated ? (
              <Button
                variant="contained"
                color="secondary"
                component={RouterLink}
                to={getHomePathForRole(user.role)}
              >
                Go to My Panel
              </Button>
            ) : (
              <>
                <Button
                  variant="contained"
                  color="secondary"
                  component={RouterLink}
                  to="/register"
                >
                  Send a Shipment (Register)
                </Button>
                <Button
                  variant="outlined"
                  component={RouterLink}
                  to="/login"
                  sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.6)' }}
                >
                  Sign In
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      </Paper>

      {/* Quick Price Estimator */}
      <Paper sx={{ p: 3, borderRadius: 2 }}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} alignItems="center">
            <CalculateIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              Instant Price Estimator
            </Typography>
          </Stack>

          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                select
                label="Origin Branch"
                value={originBranchId}
                onChange={(e) => setOriginBranchId(e.target.value)}
                size="small"
                fullWidth
              >
                {branches.map((b) => (
                  <MenuItem key={b.branchId} value={String(b.branchId)}>
                    {b.branchName} ({b.city})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={3}>
              <TextField
                select
                label="Destination City"
                value={receiverCity}
                onChange={(e) => setReceiverCity(e.target.value)}
                size="small"
                fullWidth
              >
                {cities.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                label="Weight (kg)"
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                slotProps={{ htmlInput: { step: '0.5', min: '0.1' } }}
                size="small"
                fullWidth
              />
            </Grid>

            <Grid item xs={12} md={3}>
              {quote ? (
                <Paper
                  variant="outlined"
                  sx={{ p: 1.5, bgcolor: '#f0f7ff', borderColor: 'primary.light' }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Estimated Price ({quote.zone})
                      </Typography>
                      <Typography variant="h6" fontWeight={700} color="primary.main">
                        {quote.price} TL
                      </Typography>
                    </Box>
                    <Chip
                      label={`+${quote.deliveryDays} day${quote.deliveryDays > 1 ? 's' : ''}`}
                      size="small"
                      color={quote.zone === 'LOCAL' ? 'success' : 'primary'}
                    />
                  </Stack>
                </Paper>
              ) : quoteError ? (
                <Alert severity="warning" sx={{ py: 0.5 }}>
                  {quoteError}
                </Alert>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {quoting ? 'Calculating...' : 'Select route and weight'}
                </Typography>
              )}
            </Grid>
          </Grid>
        </Stack>
      </Paper>

      {/* Feature Highlights */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <TimelineIcon color="primary" sx={{ mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Step-by-Step Timeline
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Every branch scan, transit update, courier handoff, and delivery is recorded with an exact timestamp.
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <StorefrontIcon color="primary" sx={{ mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Multi-Branch Coverage
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Shipments are automatically routed between origin and destination branches across {cities.length || 4} cities.
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <PaymentsIcon color="primary" sx={{ mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Transparent Tariff Pricing
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Clear weight brackets for same-city (LOCAL) and intercity (DOMESTIC) deliveries with no hidden fees.
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}
