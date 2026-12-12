import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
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
import client from '../../api/client';

const EMPTY_FORM = { plateNo: '', vehicleType: 'VAN', branchId: '' };

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const [vRes, bRes] = await Promise.all([
        client.get('/admin/vehicles'),
        client.get('/admin/branches'),
      ]);
      setVehicles(vRes.data);
      setBranches(bRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vehicles');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = { ...form, branchId: Number(form.branchId) };
      if (editingId) {
        await client.put(`/admin/vehicles/${editingId}`, payload);
        setSuccess('Vehicle updated.');
      } else {
        await client.post('/admin/vehicles', payload);
        setSuccess('Vehicle created.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const startEdit = (v) => {
    setError('');
    setSuccess('');
    setEditingId(v.vehicleId);
    setForm({
      plateNo: v.plateNo,
      vehicleType: v.vehicleType,
      branchId: String(v.branchId),
    });
  };

  const handleDelete = async (vehicleId) => {
    setError('');
    setSuccess('');
    try {
      await client.delete(`/admin/vehicles/${vehicleId}`);
      setSuccess('Vehicle deleted.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete vehicle');
    }
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          {editingId ? `Edit Vehicle #${editingId}` : 'Add New Vehicle'}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Plate No"
              size="small"
              required
              value={form.plateNo}
              onChange={(e) => setForm({ ...form, plateNo: e.target.value })}
            />
            <TextField
              select
              label="Vehicle Type"
              size="small"
              sx={{ minWidth: 160 }}
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
            >
              <MenuItem value="VAN">VAN</MenuItem>
              <MenuItem value="TRUCK">TRUCK</MenuItem>
              <MenuItem value="MOTORCYCLE">MOTORCYCLE</MenuItem>
            </TextField>
            <TextField
              select
              label="Branch"
              size="small"
              required
              sx={{ minWidth: 200 }}
              value={form.branchId}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
            >
              {branches.map((b) => (
                <MenuItem key={b.branchId} value={String(b.branchId)}>
                  {b.branchName} ({b.city})
                </MenuItem>
              ))}
            </TextField>
            <Button type="submit" variant="contained" sx={{ minWidth: 110 }}>
              {editingId ? 'Update' : 'Create'}
            </Button>
            {editingId && (
              <Button
                variant="outlined"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
              >
                Cancel
              </Button>
            )}
          </Stack>
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Plate No</strong></TableCell>
              <TableCell><strong>Type</strong></TableCell>
              <TableCell><strong>Branch</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {vehicles.map((v) => (
              <TableRow key={v.vehicleId}>
                <TableCell>{v.vehicleId}</TableCell>
                <TableCell>{v.plateNo}</TableCell>
                <TableCell>
                  <Chip label={v.vehicleType} size="small" variant="outlined" />
                </TableCell>
                <TableCell>{v.branchName}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button size="small" onClick={() => startEdit(v)}>
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDelete(v.vehicleId)}
                    >
                      Delete
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
