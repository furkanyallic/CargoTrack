import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, Tab, Tabs } from '@mui/material';

export default function BranchNav() {
  const { pathname } = useLocation();
  const currentTab = pathname.startsWith('/branch/couriers') ? '/branch/couriers' : '/branch';

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Tabs value={currentTab}>
        <Tab label="Shipments" value="/branch" component={RouterLink} to="/branch" />
        <Tab label="Couriers" value="/branch/couriers" component={RouterLink} to="/branch/couriers" />
      </Tabs>
    </Box>
  );
}
