import { useEffect, useState } from 'react';
import { Alert, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import client from '../api/client';

export default function HealthPage() {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const checkHealth = async () => {
    setStatus('loading');
    setError('');
    try {
      const res = await client.get('/health');
      setData(res.data);
      setStatus('ok');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Connection failed');
      setStatus('error');
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <Paper sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={600}>
          System Health Check
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Calls <code>GET /api/health</code> through the Vite proxy to verify the NestJS API and Oracle DB connection.
        </Typography>

        {status === 'loading' && (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CircularProgress size={20} />
            <Typography>Checking backend &amp; Oracle database...</Typography>
          </Stack>
        )}

        {status === 'ok' && (
          <Alert severity="success">
            API &amp; Oracle DB connected — {JSON.stringify(data)}
          </Alert>
        )}

        {status === 'error' && <Alert severity="error">{error}</Alert>}

        <div>
          <Button variant="contained" onClick={checkHealth}>
            Re-check
          </Button>
        </div>
      </Stack>
    </Paper>
  );
}
