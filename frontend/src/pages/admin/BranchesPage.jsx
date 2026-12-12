import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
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

const EMPTY_FORM = { branchName: '', city: '', address: '', phone: '' };

export default function BranchesPage() {
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadBranches = async () => {
    try {
      const { data } = await client.get('/admin/branches');
      setBranches(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load branches');
    }
  };

  useEffect(() => {
    loadBranches();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingId) {
        await client.put(`/admin/branches/${editingId}`, form);
        setSuccess('Branch updated.');
      } else {
        await client.post('/admin/branches', form);
        setSuccess('Branch created.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadBranches();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const startEdit = (b) => {
    setError('');
    setSuccess('');
    setEditingId(b.branchId);
    setForm({
      branchName: b.branchName,
      city: b.city,
      address: b.address,
      phone: b.phone || '',
    });
  };

  const handleDelete = async (branchId) => {
    setError('');
    setSuccess('');
    try {
      await client.delete(`/admin/branches/${branchId}`);
      setSuccess('Branch deleted.');
      await loadBranches();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete branch');
    }
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          {editingId ? `Edit Branch #${editingId}` : 'Add New Branch'}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              label="Branch Name"
              size="small"
              required
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
            />
            <TextField
              label="City"
              size="small"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <TextField
              label="Address"
              size="small"
              required
              fullWidth
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <TextField
              label="Phone"
              size="small"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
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
              <TableCell><strong>Branch Name</strong></TableCell>
              <TableCell><strong>City</strong></TableCell>
              <TableCell><strong>Address</strong></TableCell>
              <TableCell><strong>Phone</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {branches.map((b) => (
              <TableRow key={b.branchId}>
                <TableCell>{b.branchId}</TableCell>
                <TableCell>{b.branchName}</TableCell>
                <TableCell>{b.city}</TableCell>
                <TableCell>{b.address}</TableCell>
                <TableCell>{b.phone || '-'}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button size="small" onClick={() => startEdit(b)}>
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDelete(b.branchId)}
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
