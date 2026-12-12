import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Button, Stack } from '@mui/material';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AddBoxIcon from '@mui/icons-material/AddBox';

export default function CustomerNav() {
  const { pathname } = useLocation();

  return (
    <Stack direction="row" spacing={1.5} sx={{ mb: 2.5 }}>
      <Button
        component={RouterLink}
        to="/customer"
        variant={pathname === '/customer' ? 'contained' : 'outlined'}
        startIcon={<Inventory2Icon />}
      >
        My Shipments
      </Button>
      <Button
        component={RouterLink}
        to="/customer/new"
        variant={pathname === '/customer/new' ? 'contained' : 'outlined'}
        startIcon={<AddBoxIcon />}
      >
        Create Shipment
      </Button>
    </Stack>
  );
}
