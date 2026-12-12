import { Link as RouterLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';

const ROLE_LINKS = {
  CUSTOMER: [
    { label: 'My Shipments', to: '/customer' },
    { label: 'Track', to: '/track' },
  ],
  STAFF: [
    { label: 'Branch Panel', to: '/branch' },
    { label: 'Track', to: '/track' },
  ],
  ADMIN: [
    { label: 'Admin Panel', to: '/admin' },
    { label: 'Track', to: '/track' },
  ],
};

export default function Layout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = isAuthenticated
    ? ROLE_LINKS[user.role] || []
    : [{ label: 'Track', to: '/track' }];

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fa', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <LocalShippingIcon sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component={RouterLink}
            to={isAuthenticated ? getHomePathForRole(user.role) : '/login'}
            sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 700, mr: 3 }}
          >
            CargoTrack
          </Typography>

          <Stack direction="row" spacing={1} sx={{ flexGrow: 1 }}>
            {navLinks.map((item) => (
              <Button key={item.to} color="inherit" component={RouterLink} to={item.to}>
                {item.label}
              </Button>
            ))}
            <Button color="inherit" component={RouterLink} to="/health">
              Health
            </Button>
          </Stack>

          {isAuthenticated ? (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Chip
                label={`${user.email} (${user.role})`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: 'white' }}
              />
              <Button color="inherit" variant="outlined" size="small" onClick={handleLogout}>
                Logout
              </Button>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button color="inherit" component={RouterLink} to="/login">
                Login
              </Button>
              <Button color="inherit" variant="outlined" size="small" component={RouterLink} to="/register">
                Register
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
