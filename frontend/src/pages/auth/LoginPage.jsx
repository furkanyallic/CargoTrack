import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { getHomePathForRole, useAuth } from '../../auth/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 440, mx: 'auto' }}>
      <Stack spacing={2.5} component="form" onSubmit={handleSubmit}>
        <Typography variant="h5" fontWeight={600}>
          Sign in to CargoTrack
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          fullWidth
        />

        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          fullWidth
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        <Button type="submit" variant="contained" size="large" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>

        <Typography variant="body2" textAlign="center">
          New customer?{' '}
          <RouterLink to="/register">Create an account</RouterLink>
        </Typography>

        <Divider />

        <Box sx={{ bgcolor: '#f5f7fa', p: 1.5, borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
            Demo accounts (password: <strong>Test123!</strong>):
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Customer: ali@example.com
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Branch Staff: staff.ankara@cargotrack.com
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Admin: admin@cargotrack.com
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}
