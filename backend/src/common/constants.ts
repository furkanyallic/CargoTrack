export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  STAFF: 'STAFF',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const SHIPMENT_STATUSES = [
  'CREATED',
  'ACCEPTED',
  'IN_TRANSIT',
  'ARRIVED_AT_BRANCH',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

// Allowed status flow (PLAN.md section 5):
// CREATED -> ACCEPTED -> IN_TRANSIT -> ARRIVED_AT_BRANCH -> OUT_FOR_DELIVERY -> DELIVERED
// RETURNED is allowed from ARRIVED_AT_BRANCH or OUT_FOR_DELIVERY.
export const ALLOWED_STATUS_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  CREATED: ['ACCEPTED'],
  ACCEPTED: ['IN_TRANSIT'],
  IN_TRANSIT: ['ARRIVED_AT_BRANCH'],
  ARRIVED_AT_BRANCH: ['OUT_FOR_DELIVERY', 'RETURNED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'RETURNED'],
  DELIVERED: [],
  RETURNED: [],
};
