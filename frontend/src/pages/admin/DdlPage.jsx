import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import client from '../../api/client';

export default function DdlPage() {
  const [status, setStatus] = useState({ views: [], archiveTables: [], indexes: [] });
  const [year, setYear] = useState('2025');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  const handleCreateView = async (name) => {
    setError('');
    setSuccess('');
    try {
      await client.post('/admin/ddl/report-view', { name });
      setSuccess(`View '${name}' created (CREATE OR REPLACE VIEW).`);
      await loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create view');
    }
  };

  const handleDropView = async (name) => {
    setError('');
    setSuccess('');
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
        </Typography>
        <Stack spacing={1.5}>
          {status.views.map((v) => (
            <Stack
              key={v.name}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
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
              Existing archive tables in Oracle (<code>user_tables</code>):
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {status.archiveTables.map((t) => (
                <Chip key={t} label={t} size="small" color="info" variant="outlined" />
              ))}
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
    </Stack>
  );
}
