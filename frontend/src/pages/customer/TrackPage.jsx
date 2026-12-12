import { Paper, Typography } from '@mui/material';

export default function TrackPage() {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={600} gutterBottom>
        Track Shipment
      </Typography>
      <Typography color="text.secondary">
        Public shipment tracking page placeholder (Customer module – Furkan).
      </Typography>
    </Paper>
  );
}
