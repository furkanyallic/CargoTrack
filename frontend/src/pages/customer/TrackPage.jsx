import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Step,
  StepContent,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import client from '../../api/client';
import { formatStatus } from '../../utils/statusLabels';

const STATUS_COLOR = {
  CREATED: 'default',
  ACCEPTED: 'info',
  IN_TRANSIT: 'primary',
  ARRIVED_AT_BRANCH: 'secondary',
  OUT_FOR_DELIVERY: 'warning',
  DELIVERED: 'success',
  RETURNED: 'error',
};

const SAMPLE_NUMBERS = ['CT0000000010', 'CT0000000008', 'CT0000000014'];

export default function TrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialNo = searchParams.get('no') || '';

  const [trackingNo, setTrackingNo] = useState(initialNo);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchTracking = async (no) => {
    const cleaned = no.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await client.get(`/track/${encodeURIComponent(cleaned)}`);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Shipment not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialNo) {
      setTrackingNo(initialNo);
      fetchTracking(initialNo);
    }
  }, [initialNo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackingNo.trim().toUpperCase();
    if (!cleaned) return;
    setSearchParams({ no: cleaned });
    fetchTracking(cleaned);
  };

  const handleQuickPick = (no) => {
    setTrackingNo(no);
    setSearchParams({ no });
    fetchTracking(no);
  };

  return (
    <Stack spacing={3} maxWidth={760} mx="auto">
      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LocalShippingIcon color="primary" />
            <Typography variant="h5" fontWeight={600}>
              Track Your Shipment
            </Typography>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Enter a tracking number (e.g. <code>CT0000000010</code>) to view its route and status timeline.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} component="form" onSubmit={handleSubmit}>
            <TextField
              label="Tracking Number"
              value={trackingNo}
              onChange={(e) => setTrackingNo(e.target.value)}
              placeholder="CT0000000010"
              fullWidth
              size="small"
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<SearchIcon />}
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              Track
            </Button>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="caption" color="text.secondary">
              Try sample:
            </Typography>
            {SAMPLE_NUMBERS.map((no) => (
              <Chip
                key={no}
                label={no}
                size="small"
                variant="outlined"
                onClick={() => handleQuickPick(no)}
              />
            ))}
          </Stack>
        </Stack>
      </Paper>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      {result && (
        <Paper sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={1}
            >
              <Box>
                <Typography variant="overline" color="text.secondary">
                  Tracking Number
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  {result.trackingNo}
                </Typography>
              </Box>
              <Chip
                label={formatStatus(result.currentStatus)}
                color={STATUS_COLOR[result.currentStatus] || 'default'}
                sx={{ fontWeight: 600 }}
              />
            </Stack>

            <Divider />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
              <Box flex={1}>
                <Typography variant="caption" color="text.secondary">
                  Origin
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {result.originCity}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {result.originBranchName}
                </Typography>
              </Box>
              <Box flex={1}>
                <Typography variant="caption" color="text.secondary">
                  Destination
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {result.destCity}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {result.destBranchName}
                </Typography>
              </Box>
              <Box flex={1}>
                <Typography variant="caption" color="text.secondary">
                  Expected Delivery
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {result.expectedDelivery || '—'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Created: {result.createdAt}
                </Typography>
              </Box>
            </Stack>

            <Divider />

            <Box>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                Status Timeline ({result.timeline.length})
              </Typography>

              {result.timeline.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No status events recorded yet.
                </Typography>
              ) : (
                <Stepper orientation="vertical" activeStep={result.timeline.length - 1}>
                  {result.timeline.map((step) => (
                    <Step key={step.statusId} completed active>
                      <StepLabel>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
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
              )}
            </Box>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
