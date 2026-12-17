import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PersonIcon from '@mui/icons-material/Person';
import LockResetIcon from '@mui/icons-material/LockReset';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import client from '../../api/client';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    city: '',
    address: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Change password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => {
    let active = true;
    client
      .get('/profile')
      .then((res) => {
        if (!active) return;
        setProfile(res.data);
        setForm({
          fullName: res.data.fullName || '',
          phone: res.data.phone || '',
          city: res.data.city || '',
          address: res.data.address || '',
        });
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const { data } = await client.put('/profile', form);
      setProfile(data);
      setSuccess('Your profile information has been updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePwChange = (field) => (e) => {
    setPwForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New password and confirmation do not match');
      return;
    }

    setPwSaving(true);
    try {
      await client.put('/profile/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess('Your password has been updated.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setPwSaving(false);
    }
  };

  const pwAdornment = {
    input: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton
            aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
            onClick={() => setShowPw((prev) => !prev)}
            edge="end"
          >
            {showPw ? <VisibilityOff /> : <Visibility />}
          </IconButton>
        </InputAdornment>
      ),
    },
  };

  return (
    <Stack spacing={3} maxWidth={680} mx="auto">
      <Paper sx={{ p: 3.5 }}>
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={1}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <PersonIcon color="primary" />
              <Typography variant="h5" fontWeight={600}>
                My Profile
              </Typography>
            </Stack>
            {profile?.memberSince && (
              <Chip
                label={`Member since ${profile.memberSince}`}
                size="small"
                variant="outlined"
              />
            )}
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <Stack spacing={2} component="form" onSubmit={handleSubmit}>
              <TextField
                label="Email"
                value={profile?.email || ''}
                disabled
                helperText="Account email cannot be changed"
                fullWidth
              />

              <TextField
                label="Full Name"
                value={form.fullName}
                onChange={handleChange('fullName')}
                required
                fullWidth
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

              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={<SaveIcon />}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </Box>
            </Stack>
          )}
        </Stack>
      </Paper>

      <Paper sx={{ p: 3.5 }}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LockResetIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              Change Password
            </Typography>
          </Stack>

          {pwError && <Alert severity="error">{pwError}</Alert>}
          {pwSuccess && <Alert severity="success">{pwSuccess}</Alert>}

          <Stack spacing={2} component="form" onSubmit={handlePwSubmit}>
            <TextField
              label="Current Password"
              type={showPw ? 'text' : 'password'}
              value={pwForm.currentPassword}
              onChange={handlePwChange('currentPassword')}
              required
              fullWidth
              slotProps={pwAdornment}
            />

            <TextField
              label="New Password"
              type={showPw ? 'text' : 'password'}
              value={pwForm.newPassword}
              onChange={handlePwChange('newPassword')}
              helperText="At least 6 characters"
              required
              fullWidth
              slotProps={pwAdornment}
            />

            <TextField
              label="Confirm New Password"
              type={showPw ? 'text' : 'password'}
              value={pwForm.confirmPassword}
              onChange={handlePwChange('confirmPassword')}
              required
              fullWidth
              slotProps={pwAdornment}
            />

            <Box>
              <Button
                type="submit"
                variant="outlined"
                size="large"
                startIcon={<LockResetIcon />}
                disabled={pwSaving}
              >
                {pwSaving ? 'Updating...' : 'Update Password'}
              </Button>
            </Box>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
