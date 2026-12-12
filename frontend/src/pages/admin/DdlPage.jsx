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

function formatCell(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return value.slice(0, 10);
  }
  return String(value);
}

export default function DdlPage() {
  const [status, setStatus] = useState({ views: [], archiveTables: [], indexes: [] });
  const [year, setYear] = useState('2025');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Floating mini-preview popover state (hover or click)
  const [anchorEl, setAnchorEl] = useState(null);
  const [pinned, setPinned] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewSql, setPreviewSql] = useState('');
  const [previewData, setPreviewData] = useState({ columns: [], rows: [] });
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const loadStatus = async () => {
    try {
      const { data } = await client.get('/admin/ddl/status');
      setStatus(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Oracle DDL status');
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const openPreview = async (event, endpoint, title, sqlText, shouldPin = false) => {
    const target = event.currentTarget;
    setAnchorEl(target);
    if (shouldPin) setPinned(true);
    setPreviewTitle(title);
    setPreviewSql(sqlText);
    setPreviewError('');
    setPreviewLoading(true);
    try {
      const { data } = await client.get(endpoint);
      setPreviewData({ columns: data.columns || [], rows: data.rows || [] });
    } catch (err) {
      setPreviewError(err.response?.data?.message || 'Preview failed');
      setPreviewData({ columns: [], rows: [] });
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setAnchorEl(null);
    setPinned(false);
  };

  const handleCreateView = async (name) => {
    setError('');
    setSuccess('');
    try {
      await client.post('/admin/ddl/report-view', { name });
      setSuccess(`View '${name}' created (CREATE OR REPLACE VIEW). Hover or click Preview to see its live rows!`);
      await loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create view');
    }
  };

  const handleDropView = async (name) => {
    setError('');
    setSuccess('');
    closePreview();
    try {
      await client.delete(`/admin/ddl/report-view/${name}`);
      setSuccess(`View '${name}' dropped (DROP VIEW).`);
      await loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to drop view');
    }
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
        `Archived ${data.archivedCount} delivered shipment(s) into ${data.archiveTable} (table ${
          data.tableCreated ? 'created now' : 'already existed'
        }).`,
      );
      await loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Archive failed');
    }
  };

  const handleCreateIndex = async (name) => {
    setError('');
    setSuccess('');
    try {
      await client.post('/admin/ddl/index', { name });
      setSuccess(`Index '${name}' created (CREATE INDEX).`);
      await loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create index');
    }
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      {/* 1. Report Views */}
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          1. Report Views (CREATE OR REPLACE VIEW / DROP VIEW)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Manage whitelisted Oracle reporting views stored in <code>user_views</code>.
          Once created, hover or click <strong>Preview</strong> to inspect live{' '}
          <code>SELECT *</code> output right inside this page.
        </Typography>
        <Stack spacing={1.5}>
          {status.views.map((v) => (
            <Stack
              key={v.name}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              flexWrap="wrap"
              gap={1}
              sx={{ p: 1.5, bgcolor: '#fafafa', borderRadius: 1 }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <code>{v.name}</code>
                <Chip
                  label={v.exists ? 'EXISTS' : 'NOT CREATED'}
                  size="small"
                  color={v.exists ? 'success' : 'default'}
                />
              </Stack>
              <Stack direction="row" spacing={1}>
                {v.exists && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="info"
                    startIcon={<VisibilityIcon fontSize="small" />}
                    onMouseEnter={(e) => {
                      if (!pinned) {
                        openPreview(
                          e,
                          `/admin/ddl/report-view/${v.name}/preview`,
                          v.name.toUpperCase(),
                          `SELECT * FROM ${v.name}`,
                          false,
                        );
                      }
                    }}
                    onMouseLeave={() => {
                      if (!pinned) closePreview();
                    }}
                    onClick={(e) =>
                      openPreview(
                        e,
                        `/admin/ddl/report-view/${v.name}/preview`,
                        v.name.toUpperCase(),
                        `SELECT * FROM ${v.name}`,
                        true,
                      )
                    }
                  >
                    Preview
                  </Button>
                )}
                <Button
                  size="small"
                  variant="contained"
                  onClick={() => handleCreateView(v.name)}
                >
                  {v.exists ? 'Replace View' : 'Create View'}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  disabled={!v.exists}
                  onClick={() => handleDropView(v.name)}
                >
                  Drop View
                </Button>
              </Stack>
            </Stack>
          ))}
        </Stack>
      </Paper>

      {/* 2. Yearly Archive */}
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          2. Archive Delivered Shipments by Year (DDL + Transaction DML)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Creates <code>SHIPMENT_ARCHIVE_&lt;year&gt;</code> if missing, then moves all{' '}
          <code>DELIVERED</code> shipments of that year in a single transaction (
          <code>INSERT</code> + <code>DELETE</code> + <code>COMMIT</code>).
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
        {status.archiveTables.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Divider sx={{ mb: 1.5 }} />
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
              Existing archive tables in Oracle (<code>user_tables</code>) — hover or click to preview rows:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {status.archiveTables.map((t) => {
                const yr = t.replace('SHIPMENT_ARCHIVE_', '');
                return (
                  <Chip
                    key={t}
                    icon={<VisibilityIcon />}
                    label={t}
                    size="small"
                    color="info"
                    variant="outlined"
                    clickable
                    onMouseEnter={(e) => {
                      if (!pinned) {
                        openPreview(
                          e,
                          `/admin/ddl/archive/${yr}/preview`,
                          t,
                          `SELECT * FROM ${t.toLowerCase()}`,
                          false,
                        );
                      }
                    }}
                    onMouseLeave={() => {
                      if (!pinned) closePreview();
                    }}
                    onClick={(e) =>
                      openPreview(
                        e,
                        `/admin/ddl/archive/${yr}/preview`,
                        t,
                        `SELECT * FROM ${t.toLowerCase()}`,
                        true,
                      )
                    }
                  />
                );
              })}
            </Stack>
          </Box>
        )}
      </Paper>

      {/* 3. Runtime Indexes */}
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          3. Predefined Runtime Indexes (CREATE INDEX)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Create whitelisted B-tree indexes on <code>SHIPMENT</code> and verify in{' '}
          <code>user_indexes</code>.
        </Typography>
        <Stack spacing={1.5}>
          {status.indexes.map((idx) => (
            <Stack
              key={idx.name}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ p: 1.5, bgcolor: '#fafafa', borderRadius: 1 }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <code>{idx.name}</code>
                <Chip
                  label={idx.exists ? 'EXISTS' : 'NOT CREATED'}
                  size="small"
                  color={idx.exists ? 'success' : 'default'}
                />
              </Stack>
              <Button
                size="small"
                variant="contained"
                disabled={idx.exists}
                onClick={() => handleCreateIndex(idx.name)}
              >
                {idx.exists ? 'Created' : 'Create Index'}
              </Button>
            </Stack>
          ))}
        </Stack>
      </Paper>

      {/* Floating Mini-Tab Preview Popover */}
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={closePreview}
        disableRestoreFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={!pinned ? { pointerEvents: 'none' } : undefined}
        slotProps={{
          paper: {
            sx: {
              p: 2,
              mt: 1,
              maxWidth: 760,
              maxHeight: 360,
              overflow: 'auto',
              boxShadow: 6,
              border: '1px solid #d0d7de',
            },
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>
              {previewTitle} ({previewData.rows.length} rows)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              <code>{previewSql}</code>
            </Typography>
          </Box>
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
        ) : previewData.rows.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No rows returned.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {previewData.columns.map((col) => (
                    <TableCell key={col} sx={{ whiteSpace: 'nowrap', fontWeight: 700, fontSize: 12 }}>
                      {col}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {previewData.rows.map((row, idx) => (
                  <TableRow key={idx}>
                    {previewData.columns.map((col) => (
                      <TableCell key={col} sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                        {formatCell(row[col])}
                      </TableCell>
                    ))}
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
