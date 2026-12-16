import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Popover,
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
import VisibilityIcon from '@mui/icons-material/Visibility';
import client from '../../api/client';
import { formatStatus } from '../../utils/statusLabels';

export default function DdlPage() {
  const [archiveTables, setArchiveTables] = useState([]);
  const [year, setYear] = useState('2025');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Floating mini-preview popover state (hover or click)
  const [anchorEl, setAnchorEl] = useState(null);
  const [pinned, setPinned] = useState(false);
  const [previewYear, setPreviewYear] = useState('');
  const [previewRows, setPreviewRows] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const loadArchiveStatus = async () => {
    try {
      const { data } = await client.get('/admin/ddl/status');
      setArchiveTables(data.archiveTables || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load archive status');
    }
  };

  useEffect(() => {
    loadArchiveStatus();
  }, []);

  const openPreview = async (event, yr, shouldPin = false) => {
    const target = event.currentTarget;
    setAnchorEl(target);
    if (shouldPin) setPinned(true);
    setPreviewYear(yr);
    setPreviewError('');
    setPreviewLoading(true);
    try {
      const { data } = await client.get(`/admin/ddl/archive/${yr}/preview`);
      setPreviewRows(data.rows || []);
    } catch (err) {
      setPreviewError(err.response?.data?.message || 'Failed to load archived shipments');
      setPreviewRows([]);
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setAnchorEl(null);
    setPinned(false);
  };

  const handleArchive = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const { data } = await client.post('/admin/ddl/archive', {
        year: parseInt(year, 10),
      });
      setSuccess(
        `Archived ${data.archivedCount} delivered shipment(s) for year ${data.year}.`,
      );
      await loadArchiveStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Archive failed');
    }
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          Archive Delivered Shipments
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Move completed shipments from a selected year into a yearly archive so active
          shipment lists and operational reports stay fast and focused on current records.
        </Typography>

        <Box component="form" onSubmit={handleArchive}>
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              label="Year"
              type="number"
              size="small"
              sx={{ width: 140 }}
              inputProps={{ min: 2000, max: 2100 }}
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
            <Button type="submit" variant="contained" color="warning">
              Archive Year {year}
            </Button>
          </Stack>
        </Box>

        {archiveTables.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="subtitle2" gutterBottom>
              Archived Years
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
              Hover or click an archive to preview its shipments:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {archiveTables.map((t) => {
                const yr = t.replace('SHIPMENT_ARCHIVE_', '');
                return (
                  <Chip
                    key={t}
                    icon={<VisibilityIcon />}
                    label={`${yr} Archive`}
                    color="info"
                    variant="outlined"
                    clickable
                    onMouseEnter={(e) => {
                      if (!pinned) openPreview(e, yr, false);
                    }}
                    onMouseLeave={() => {
                      if (!pinned) closePreview();
                    }}
                    onClick={(e) => openPreview(e, yr, true)}
                  />
                );
              })}
            </Stack>
          </Box>
        )}
      </Paper>

      {/* Floating Archive Preview Popover */}
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={closePreview}
        disableRestoreFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        sx={!pinned ? { pointerEvents: 'none' } : undefined}
        slotProps={{
          paper: {
            sx: {
              p: 2,
              mt: 1,
              maxWidth: 720,
              maxHeight: 360,
              overflow: 'auto',
              boxShadow: 6,
              border: '1px solid #d0d7de',
            },
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700}>
            {previewYear} Archive ({previewRows.length} shipments)
          </Typography>
          {pinned && (
            <Button size="small" onClick={closePreview}>
              Close
            </Button>
          )}
        </Stack>

        {previewLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : previewError ? (
          <Alert severity="error">{previewError}</Alert>
        ) : previewRows.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No archived shipments for this year.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Tracking No</strong></TableCell>
                  <TableCell><strong>Receiver</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell align="right"><strong>Price</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {previewRows.map((row) => (
                  <TableRow key={row.shipmentId}>
                    <TableCell><code>{row.trackingNo}</code></TableCell>
                    <TableCell>{row.receiverName}</TableCell>
                    <TableCell>
                      <Chip label={formatStatus(row.currentStatus)} size="small" />
                    </TableCell>
                    <TableCell>{row.createdAt}</TableCell>
                    <TableCell align="right">{row.price} TL</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Popover>
    </Stack>
  );
}
