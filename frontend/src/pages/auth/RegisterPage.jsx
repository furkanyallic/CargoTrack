import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useAuth } from '../../auth/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    address: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/customer', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 500, mx: 'auto' }}>
      <Stack spacing={2} component="form" onSubmit={handleSubmit}>
        <Typography variant="h5" fontWeight={600}>
          Customer Registration
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          label="Full Name"
          value={form.fullName}
          onChange={handleChange('fullName')}
          required
          fullWidth
        />

        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          required
          fullWidth
        />

        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={form.password}
          onChange={handleChange('password')}
          helperText="At least 6 characters"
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

        <TextField
          label="Phone"
          value={form.phone}
          onChange={handleChange('phone')}
          placeholder="05321234567"
          helperText="10 or 11 digits, numbers only"
          required
          fullWidth
        />

        <TextField
          label="City"
          value={form.city}
          onChange={handleChange('city')}
          placeholder="Ankara"
          required
          fullWidth
        />

        <TextField
          label="Address"
          value={form.address}
          onChange={handleChange('address')}
          multiline
          minRows={2}
          required
          fullWidth
        />

        <Button type="submit" variant="contained" size="large" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </Button>

        <Typography variant="body2" textAlign="center">
          Already have an account?{' '}
          <RouterLink to="/login">Sign in</RouterLink>
        </Typography>
      </Stack>
    </Paper>
  );
}
