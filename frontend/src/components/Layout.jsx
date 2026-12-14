import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Container,
  Link,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../auth/AuthContext';

const ROLE_LINKS = {
  CUSTOMER: [
    { label: 'My Shipments', to: '/customer' },
    { label: 'Create Shipment', to: '/customer/new' },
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

const ROLE_BADGE_TEXT = {
  STAFF: 'Branch Staff',
  ADMIN: 'Administrator',
};

export default function Layout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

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
            to="/"
            sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 700, mr: 3 }}
          >
            CargoTrack
          </Typography>

          <Stack direction="row" spacing={0.5} sx={{ flexGrow: 1 }}>
            {navLinks.map((item) => {
              const isActive =
                item.to === '/customer'
                  ? pathname === '/customer'
                  : pathname.startsWith(item.to);
              return (
                <Button
                  key={item.to}
                  color="inherit"
                  component={RouterLink}
                  to={item.to}
                  sx={{
                    bgcolor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Stack>

          {isAuthenticated ? (
            <Stack direction="row" spacing={1} alignItems="center">
              {user.role === 'CUSTOMER' ? (
                <Button
                  color="inherit"
                  component={RouterLink}
                  to="/customer/profile"
                  startIcon={<AccountCircleIcon />}
                  sx={{
                    bgcolor:
                      pathname === '/customer/profile'
                        ? 'rgba(255,255,255,0.16)'
                        : 'transparent',
                  }}
                >
                  My Profile
                </Button>
              ) : (
                <Typography
                  variant="body2"
                  sx={{ opacity: 0.9, mr: 1, fontWeight: 500 }}
                >
                  {ROLE_BADGE_TEXT[user.role] || user.role}
                </Typography>
              )}

              <Button
                color="inherit"
                variant="outlined"
                size="small"
                startIcon={<LogoutIcon />}
                onClick={handleLogout}
                sx={{ borderColor: 'rgba(255,255,255,0.5)' }}
              >
                Logout
              </Button>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button color="inherit" component={RouterLink} to="/login">
                Sign In
              </Button>
              <Button
                color="inherit"
                variant="outlined"
                size="small"
                component={RouterLink}
                to="/register"
                sx={{ borderColor: 'rgba(255,255,255,0.5)' }}
              >
                Register
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }}>
        <Outlet />
      </Container>

      <Box
        component="footer"
        sx={{
          py: 2,
          px: 3,
          mt: 'auto',
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'white',
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            CargoTrack Shipment Tracking System
          </Typography>
          <Link
            component={RouterLink}
            to="/health"
            variant="caption"
            underline="hover"
            color="text.secondary"
          >
            System Status
          </Link>
        </Container>
      </Box>
    </Box>
  );
}
