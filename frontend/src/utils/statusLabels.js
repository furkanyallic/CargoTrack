export const STATUS_LABELS = {
  CREATED: 'Created',
  ACCEPTED: 'Accepted',
  IN_TRANSIT: 'In Transit',
  ARRIVED_AT_BRANCH: 'Arrived at Branch',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  RETURNED: 'Returned',
};

export function formatStatus(status) {
  return STATUS_LABELS[status] || status || '—';
}
