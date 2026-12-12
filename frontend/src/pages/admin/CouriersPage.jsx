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

const EMPTY_FORM = {
  fullName: '',
  phone: '',
  branchId: '',
  vehicleId: '',
  isActive: 'Y',
};

export default function CouriersPage() {
  const [couriers, setCouriers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const [cRes, bRes, vRes] = await Promise.all([
        client.get('/admin/couriers'),
        client.get('/admin/branches'),
        client.get('/admin/vehicles'),
      ]);
      setCouriers(cRes.data);
      setBranches(bRes.data);
      setVehicles(vRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load couriers');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const branchVehicles = form.branchId
    ? vehicles.filter((v) => String(v.branchId) === String(form.branchId))
    : vehicles;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        branchId: Number(form.branchId),
        vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
        isActive: form.isActive,
      };
      if (editingId) {
        await client.put(`/admin/couriers/${editingId}`, payload);
        setSuccess('Courier updated.');
      } else {
        await client.post('/admin/couriers', payload);
        setSuccess('Courier created.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const startEdit = (c) => {
    setError('');
    setSuccess('');
    setEditingId(c.courierId);
    setForm({
      fullName: c.fullName,
      phone: c.phone,
      branchId: String(c.branchId),
      vehicleId: c.vehicleId ? String(c.vehicleId) : '',
      isActive: c.isActive,
    });
  };

  const handleDelete = async (courierId) => {
    setError('');
    setSuccess('');
    try {
      await client.delete(`/admin/couriers/${courierId}`);
      setSuccess('Courier deleted.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete courier');
    }
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          {editingId ? `Edit Courier #${editingId}` : 'Add New Courier'}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} flexWrap="wrap">
            <TextField
              label="Full Name"
              size="small"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <TextField
              label="Phone"
              size="small"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <TextField
              select
              label="Branch"
              size="small"
              required
              sx={{ minWidth: 180 }}
              value={form.branchId}
              onChange={(e) =>
                setForm({ ...form, branchId: e.target.value, vehicleId: '' })
              }
            >
              {branches.map((b) => (
                <MenuItem key={b.branchId} value={String(b.branchId)}>
                  {b.branchName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Vehicle (Optional)"
              size="small"
              sx={{ minWidth: 170 }}
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
            >
              <MenuItem value="">No vehicle</MenuItem>
              {branchVehicles.map((v) => (
                <MenuItem key={v.vehicleId} value={String(v.vehicleId)}>
                  {v.plateNo} ({v.vehicleType})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Status"
              size="small"
              sx={{ minWidth: 120 }}
              value={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.value })}
            >
              <MenuItem value="Y">Active (Y)</MenuItem>
              <MenuItem value="N">Inactive (N)</MenuItem>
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
              <TableCell><strong>Full Name</strong></TableCell>
              <TableCell><strong>Phone</strong></TableCell>
              <TableCell><strong>Branch</strong></TableCell>
              <TableCell><strong>Vehicle (LEFT JOIN)</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {couriers.map((c) => (
              <TableRow key={c.courierId}>
                <TableCell>{c.courierId}</TableCell>
                <TableCell>{c.fullName}</TableCell>
                <TableCell>{c.phone}</TableCell>
                <TableCell>{c.branchName}</TableCell>
                <TableCell>{c.plateNo || '—'}</TableCell>
                <TableCell>
                  <Chip
                    label={c.isActive === 'Y' ? 'Active' : 'Inactive'}
                    size="small"
                    color={c.isActive === 'Y' ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button size="small" onClick={() => startEdit(c)}>
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDelete(c.courierId)}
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
