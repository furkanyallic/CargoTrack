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

export default function TariffsPage() {
  const [tariffs, setTariffs] = useState([]);
  const [form, setForm] = useState({
    tariffZone: 'LOCAL',
    weightMinKg: '0',
    weightMaxKg: '2',
    price: '60',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadTariffs = async () => {
    try {
      const { data } = await client.get('/admin/tariffs');
      setTariffs(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tariffs');
    }
  };

  useEffect(() => {
    loadTariffs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await client.put('/admin/tariffs', {
        tariffZone: form.tariffZone,
        weightMinKg: Number(form.weightMinKg),
        weightMaxKg: Number(form.weightMaxKg),
        price: Number(form.price),
      });
      setSuccess(
        `Tariff merged (${form.tariffZone}, ${form.weightMinKg}–${form.weightMaxKg} kg = ${form.price} TL).`,
      );
      await loadTariffs();
    } catch (err) {
      setError(err.response?.data?.message || 'MERGE failed');
    }
  };

  const fillFromRow = (t) => {
    setForm({
      tariffZone: t.tariffZone,
      weightMinKg: String(t.weightMinKg),
      weightMaxKg: String(t.weightMaxKg),
      price: String(t.price),
    });
  };

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          Upsert Tariff (Oracle MERGE)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          If a row with the same <strong>Zone + Min Weight</strong> exists, Oracle{' '}
          <code>MERGE</code> updates its max weight &amp; price; otherwise it inserts a new bracket.
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              select
              label="Zone"
              size="small"
              sx={{ minWidth: 150 }}
              value={form.tariffZone}
              onChange={(e) => setForm({ ...form, tariffZone: e.target.value })}
            >
              <MenuItem value="LOCAL">LOCAL</MenuItem>
              <MenuItem value="DOMESTIC">DOMESTIC</MenuItem>
            </TextField>
            <TextField
              label="Min Weight (kg)"
              type="number"
              size="small"
              required
              inputProps={{ step: '0.01', min: 0 }}
              value={form.weightMinKg}
              onChange={(e) => setForm({ ...form, weightMinKg: e.target.value })}
            />
            <TextField
              label="Max Weight (kg)"
              type="number"
              size="small"
              required
              inputProps={{ step: '0.01', min: 0.01 }}
              value={form.weightMaxKg}
              onChange={(e) => setForm({ ...form, weightMaxKg: e.target.value })}
            />
            <TextField
              label="Price (TL)"
              type="number"
              size="small"
              required
              inputProps={{ step: '0.01', min: 0.01 }}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Button type="submit" variant="contained" sx={{ minWidth: 140 }}>
              Save (MERGE)
            </Button>
          </Stack>
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Zone</strong></TableCell>
              <TableCell><strong>Min Weight (kg)</strong></TableCell>
              <TableCell><strong>Max Weight (kg)</strong></TableCell>
              <TableCell><strong>Price (TL)</strong></TableCell>
              <TableCell align="right"><strong>Fill Form</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tariffs.map((t) => (
              <TableRow key={t.tariffId}>
                <TableCell>{t.tariffId}</TableCell>
                <TableCell>
                  <Chip
                    label={t.tariffZone}
                    size="small"
                    color={t.tariffZone === 'LOCAL' ? 'primary' : 'secondary'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{t.weightMinKg}</TableCell>
                <TableCell>{t.weightMaxKg}</TableCell>
                <TableCell><strong>{t.price} TL</strong></TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => fillFromRow(t)}>
                    Edit
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
