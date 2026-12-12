import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ShipmentStatus } from '../common/constants';

export interface BranchShipmentItem {
  shipmentId: number;
  trackingNo: string;
  receiverName: string;
  receiverPhone: string;
  receiverCity: string;
  weightKg: number;
  price: number;
  currentStatus: ShipmentStatus;
  createdAt: Date;
  expectedDelivery: Date | null;
  isDelayed: boolean;
  originBranchId: number;
  originBranchName: string;
  destBranchId: number;
  destBranchName: string;
  courierId: number | null;
  courierName: string | null;
}

export interface BranchCourierItem {
  courierId: number;
  fullName: string;
  phone: string;
  isActive: boolean;
  vehicleId: number | null;
  plateNo: string | null;
  vehicleType: string | null;
}

@Injectable()
export class BranchRepository {
  constructor(private readonly db: DatabaseService) {}

  async findBranchShipments(params: {
    branchId: number;
    searchPattern: string | null;
    status: ShipmentStatus | null;
    limit: number;
  }): Promise<BranchShipmentItem[]> {
    // DQL – search and filter shipments belonging to the staff member's branch (origin or destination)
    const result = await this.db.execute<{
      SHIPMENT_ID: number;
      TRACKING_NO: string;
      RECEIVER_NAME: string;
      RECEIVER_PHONE: string;
      RECEIVER_CITY: string;
      WEIGHT_KG: number;
      PRICE: number;
      CURRENT_STATUS: ShipmentStatus;
      CREATED_AT: Date;
      EXPECTED_DELIVERY: Date | null;
      IS_DELAYED: string;
      ORIGIN_BRANCH_ID: number;
      ORIGIN_BRANCH_NAME: string;
      DEST_BRANCH_ID: number;
      DEST_BRANCH_NAME: string;
      COURIER_ID: number | null;
      COURIER_NAME: string | null;
    }>(
      `SELECT
         s.shipment_id,
         s.tracking_no,
         s.receiver_name,
         s.receiver_phone,
         s.receiver_city,
         s.weight_kg,
         s.price,
         s.current_status,
         s.created_at,
         s.expected_delivery,
         CASE
           WHEN s.expected_delivery < TRUNC(SYSDATE)
            AND s.current_status NOT IN ('DELIVERED', 'RETURNED')
           THEN 'Y'
           ELSE 'N'
         END AS is_delayed,
         s.origin_branch_id,
         ob.branch_name AS origin_branch_name,
         s.dest_branch_id,
         db.branch_name AS dest_branch_name,
         s.courier_id,
         c.full_name    AS courier_name
       FROM shipment s
       JOIN branch ob ON ob.branch_id = s.origin_branch_id
       JOIN branch db ON db.branch_id = s.dest_branch_id
       LEFT OUTER JOIN courier c ON c.courier_id = s.courier_id
       WHERE (s.origin_branch_id = :branchId OR s.dest_branch_id = :branchId)
         AND (:status IS NULL OR s.current_status = :status)
         AND (
           :searchPattern IS NULL
           OR UPPER(s.tracking_no) LIKE UPPER(:searchPattern)
           OR UPPER(s.receiver_name) LIKE UPPER(:searchPattern)
         )
       ORDER BY s.created_at DESC
       FETCH FIRST :limit ROWS ONLY`,
      {
        branchId: params.branchId,
        status: params.status,
        searchPattern: params.searchPattern,
        limit: params.limit,
      },
    );

    return (result.rows || []).map((row) => ({
      shipmentId: row.SHIPMENT_ID,
      trackingNo: row.TRACKING_NO,
      receiverName: row.RECEIVER_NAME,
      receiverPhone: row.RECEIVER_PHONE,
      receiverCity: row.RECEIVER_CITY,
      weightKg: row.WEIGHT_KG,
      price: row.PRICE,
      currentStatus: row.CURRENT_STATUS,
      createdAt: row.CREATED_AT,
      expectedDelivery: row.EXPECTED_DELIVERY ?? null,
      isDelayed: row.IS_DELAYED === 'Y',
      originBranchId: row.ORIGIN_BRANCH_ID,
      originBranchName: row.ORIGIN_BRANCH_NAME,
      destBranchId: row.DEST_BRANCH_ID,
      destBranchName: row.DEST_BRANCH_NAME,
      courierId: row.COURIER_ID ?? null,
      courierName: row.COURIER_NAME ?? null,
    }));
  }

  async findBranchCouriers(branchId: number): Promise<BranchCourierItem[]> {
    // DQL – list couriers of the staff member's branch with optional vehicle info (LEFT OUTER JOIN)
    const result = await this.db.execute<{
      COURIER_ID: number;
      FULL_NAME: string;
      PHONE: string;
      IS_ACTIVE: string;
      VEHICLE_ID: number | null;
      PLATE_NO: string | null;
      VEHICLE_TYPE: string | null;
    }>(
      `SELECT
         c.courier_id,
         c.full_name,
         c.phone,
         c.is_active,
         v.vehicle_id,
         v.plate_no,
         v.vehicle_type
       FROM courier c
       LEFT OUTER JOIN vehicle v ON v.vehicle_id = c.vehicle_id
       WHERE c.branch_id = :branchId
       ORDER BY c.is_active DESC, c.full_name ASC`,
      { branchId },
    );

    return (result.rows || []).map((row) => ({
      courierId: row.COURIER_ID,
      fullName: row.FULL_NAME,
      phone: row.PHONE,
      isActive: row.IS_ACTIVE === 'Y',
      vehicleId: row.VEHICLE_ID ?? null,
      plateNo: row.PLATE_NO ?? null,
      vehicleType: row.VEHICLE_TYPE ?? null,
    }));
  }
}
