import { Injectable } from '@nestjs/common';
import oracledb from 'oracledb';
import { DatabaseService } from '../database/database.service';

export interface PublicBranchItem {
  branchId: number;
  branchName: string;
  city: string;
}

export interface TariffMatch {
  tariffId: number;
  price: number;
}

export interface CreateShipmentRecordInput {
  customerId: number;
  userId: number;
  originBranchId: number;
  destBranchId: number;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  receiverCity: string;
  weightKg: number;
  tariffId: number;
  price: number;
  deliveryDays: number;
}

export interface CreatedShipmentResult {
  shipmentId: number;
  trackingNo: string;
  price: number;
  expectedDelivery: string;
}

export interface MyShipmentItem {
  shipmentId: number;
  trackingNo: string;
  originBranchName: string;
  originCity: string;
  destBranchName: string;
  destCity: string;
  receiverName: string;
  receiverCity: string;
  weightKg: number;
  price: number;
  currentStatus: string;
  createdAt: string;
  expectedDelivery: string | null;
  lastStatusAt: string | null;
}

export interface MyShipmentsFilter {
  userId: number;
  status: string | null;
  fromDate: string | null;
  toDate: string | null;
}

export interface CustomerProfile {
  customerId: number;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  memberSince: string;
}

export interface UpdateProfileInput {
  userId: number;
  fullName: string;
  phone: string;
  address: string;
  city: string;
}

export interface ShipmentDetailRecord {
  shipmentId: number;
  trackingNo: string;
  senderName: string;
  senderPhone: string;
  senderCity: string;
  originBranchName: string;
  originCity: string;
  destBranchName: string;
  destCity: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  receiverCity: string;
  weightKg: number;
  price: number;
  tariffZone: string;
  currentStatus: string;
  courierName: string | null;
  courierPhone: string | null;
  deliveredAt: string | null;
  receivedByName: string | null;
  returnReason: string | null;
  createdAt: string;
  expectedDelivery: string | null;
}

export interface TrackingHeader {
  trackingNo: string;
  originBranchName: string;
  originCity: string;
  destBranchName: string;
  destCity: string;
  currentStatus: string;
  createdAt: string;
  expectedDelivery: string | null;
}

export interface TrackingTimelineItem {
  statusId: number;
  statusCode: string;
  branchName: string | null;
  branchCity: string | null;
  note: string | null;
  changedAt: string;
}

@Injectable()
export class CustomerRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAllBranches(): Promise<PublicBranchItem[]> {
    // DQL – list all branches ordered by city and id for shipment form dropdowns
    const result = await this.db.execute<{
      BRANCH_ID: number;
      BRANCH_NAME: string;
      CITY: string;
    }>(
      `SELECT branch_id, branch_name, city
       FROM branch
       ORDER BY city ASC, branch_id ASC`,
    );

    return (result.rows ?? []).map((row) => ({
      branchId: row.BRANCH_ID,
      branchName: row.BRANCH_NAME,
      city: row.CITY,
    }));
  }

  async findTrackingHeader(trackingNo: string): Promise<TrackingHeader | null> {
    // DQL – fetch public shipment summary by joining SHIPMENT with origin and destination BRANCH rows (no receiver details or price)
    const result = await this.db.execute<{
      TRACKING_NO: string;
      ORIGIN_BRANCH_NAME: string;
      ORIGIN_CITY: string;
      DEST_BRANCH_NAME: string;
      DEST_CITY: string;
      CURRENT_STATUS: string;
      CREATED_AT: string;
      EXPECTED_DELIVERY: string | null;
    }>(
      `SELECT s.tracking_no,
              ob.branch_name AS origin_branch_name,
              ob.city        AS origin_city,
              db.branch_name AS dest_branch_name,
              db.city        AS dest_city,
              s.current_status,
              TO_CHAR(s.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              TO_CHAR(s.expected_delivery, 'YYYY-MM-DD')  AS expected_delivery
       FROM shipment s
       JOIN branch ob ON ob.branch_id = s.origin_branch_id
       JOIN branch db ON db.branch_id = s.dest_branch_id
       WHERE UPPER(s.tracking_no) = UPPER(:trackingNo)`,
      { trackingNo },
    );

    const row = result.rows?.[0];
    if (!row) {
      return null;
    }

    return {
      trackingNo: row.TRACKING_NO,
      originBranchName: row.ORIGIN_BRANCH_NAME,
      originCity: row.ORIGIN_CITY,
      destBranchName: row.DEST_BRANCH_NAME,
      destCity: row.DEST_CITY,
      currentStatus: row.CURRENT_STATUS,
      createdAt: row.CREATED_AT,
      expectedDelivery: row.EXPECTED_DELIVERY ?? null,
    };
  }

  async findTrackingTimeline(trackingNo: string): Promise<TrackingTimelineItem[]> {
    // DQL – fetch chronological status history by joining SHIPMENT_STATUS with SHIPMENT and LEFT OUTER JOIN to BRANCH
    const result = await this.db.execute<{
      STATUS_ID: number;
      STATUS_CODE: string;
      BRANCH_NAME: string | null;
      BRANCH_CITY: string | null;
      NOTE: string | null;
      CHANGED_AT: string;
    }>(
      `SELECT ss.status_id,
              ss.status_code,
              b.branch_name,
              b.city AS branch_city,
              ss.note,
              TO_CHAR(ss.changed_at, 'YYYY-MM-DD HH24:MI:SS') AS changed_at
       FROM shipment_status ss
       JOIN shipment s ON s.shipment_id = ss.shipment_id
       LEFT OUTER JOIN branch b ON b.branch_id = ss.branch_id
       WHERE UPPER(s.tracking_no) = UPPER(:trackingNo)
       ORDER BY ss.changed_at ASC, ss.status_id ASC`,
      { trackingNo },
    );

    return (result.rows ?? []).map((row) => ({
      statusId: row.STATUS_ID,
      statusCode: row.STATUS_CODE,
      branchName: row.BRANCH_NAME ?? null,
      branchCity: row.BRANCH_CITY ?? null,
      note: row.NOTE ?? null,
      changedAt: row.CHANGED_AT,
    }));
  }

  async findCustomerIdByUserId(userId: number): Promise<number | null> {
    // DQL – resolve the CUSTOMER primary key from the logged-in user_id
    const result = await this.db.execute<{ CUSTOMER_ID: number }>(
      `SELECT customer_id
       FROM customer
       WHERE user_id = :userId`,
      { userId },
    );

    return result.rows?.[0]?.CUSTOMER_ID ?? null;
  }

  async findBranchById(branchId: number): Promise<PublicBranchItem | null> {
    // DQL – look up the selected origin branch to validate it and get its city
    const result = await this.db.execute<{
      BRANCH_ID: number;
      BRANCH_NAME: string;
      CITY: string;
    }>(
      `SELECT branch_id, branch_name, city
       FROM branch
       WHERE branch_id = :branchId`,
      { branchId },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      branchId: row.BRANCH_ID,
      branchName: row.BRANCH_NAME,
      city: row.CITY,
    };
  }

  async findDestBranchByCity(city: string): Promise<PublicBranchItem | null> {
    // DQL – pick the destination branch in receiver_city (smallest branch_id if multiple exist)
    const result = await this.db.execute<{
      BRANCH_ID: number;
      BRANCH_NAME: string;
      CITY: string;
    }>(
      `SELECT branch_id, branch_name, city
       FROM branch
       WHERE LOWER(city) = LOWER(:city)
       ORDER BY branch_id ASC
       FETCH FIRST 1 ROWS ONLY`,
      { city },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      branchId: row.BRANCH_ID,
      branchName: row.BRANCH_NAME,
      city: row.CITY,
    };
  }

  async findTariffForWeight(
    zone: 'LOCAL' | 'DOMESTIC',
    weightKg: number,
  ): Promise<TariffMatch | null> {
    // DQL – find the matching tariff bracket for zone and weight (weight_min_kg < weight <= weight_max_kg)
    const result = await this.db.execute<{
      TARIFF_ID: number;
      PRICE: number;
    }>(
      `SELECT tariff_id, price
       FROM tariff
       WHERE tariff_zone = :zone
         AND weight_min_kg < :weightKg
         AND :weightKg <= weight_max_kg
       FETCH FIRST 1 ROWS ONLY`,
      { zone, weightKg },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      tariffId: row.TARIFF_ID,
      price: row.PRICE,
    };
  }

  async createShipmentWithInitialStatus(
    input: CreateShipmentRecordInput,
  ): Promise<CreatedShipmentResult> {
    return this.db.withTransaction(async (conn) => {
      // DML – insert the new shipment with a generated CT tracking number and return shipment_id, tracking_no and expected_delivery
      const shipmentResult = await conn.execute(
        `INSERT INTO shipment (
           shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
           receiver_name, receiver_phone, receiver_address, receiver_city,
           weight_kg, tariff_id, price, current_status, courier_id,
           created_at, expected_delivery
         )
         VALUES (
           seq_shipment.NEXTVAL,
           'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'),
           :customerId, :originBranchId, :destBranchId,
           :receiverName, :receiverPhone, :receiverAddress, :receiverCity,
           :weightKg, :tariffId, :price, 'CREATED', NULL,
           SYSDATE, TRUNC(SYSDATE) + :deliveryDays
         )
         RETURNING shipment_id, tracking_no, TO_CHAR(expected_delivery, 'YYYY-MM-DD')
         INTO :shipmentId, :trackingNo, :expectedDelivery`,
        {
          customerId: input.customerId,
          originBranchId: input.originBranchId,
          destBranchId: input.destBranchId,
          receiverName: input.receiverName,
          receiverPhone: input.receiverPhone,
          receiverAddress: input.receiverAddress,
          receiverCity: input.receiverCity,
          weightKg: input.weightKg,
          tariffId: input.tariffId,
          price: input.price,
          deliveryDays: input.deliveryDays,
          shipmentId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          trackingNo: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 20 },
          expectedDelivery: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 20 },
        },
      );

      const outBinds = shipmentResult.outBinds as {
        shipmentId: number[];
        trackingNo: string[];
        expectedDelivery: string[];
      };

      const shipmentId = outBinds.shipmentId[0];
      const trackingNo = outBinds.trackingNo[0];
      const expectedDelivery = outBinds.expectedDelivery[0];

      // DML – insert the initial CREATED status record into SHIPMENT_STATUS in the same transaction
      await conn.execute(
        `INSERT INTO shipment_status (
           status_id, shipment_id, status_code, branch_id, note, changed_by
         )
         VALUES (
           seq_shipment_status.NEXTVAL, :shipmentId, 'CREATED', :originBranchId,
           'Shipment created by customer', :userId
         )`,
        {
          shipmentId,
          originBranchId: input.originBranchId,
          userId: input.userId,
        },
      );

      return {
        shipmentId,
        trackingNo,
        price: input.price,
        expectedDelivery,
      };
    });
  }

  async findMyShipments(filter: MyShipmentsFilter): Promise<MyShipmentItem[]> {
    // DQL – list logged-in customer's shipments with status/date filters (TRUNC, TO_CHAR) and a correlated scalar subquery for the latest status timestamp
    const result = await this.db.execute<{
      SHIPMENT_ID: number;
      TRACKING_NO: string;
      ORIGIN_BRANCH_NAME: string;
      ORIGIN_CITY: string;
      DEST_BRANCH_NAME: string;
      DEST_CITY: string;
      RECEIVER_NAME: string;
      RECEIVER_CITY: string;
      WEIGHT_KG: number;
      PRICE: number;
      CURRENT_STATUS: string;
      CREATED_AT: string;
      EXPECTED_DELIVERY: string | null;
      LAST_STATUS_AT: string | null;
    }>(
      `SELECT s.shipment_id,
              s.tracking_no,
              ob.branch_name AS origin_branch_name,
              ob.city        AS origin_city,
              db.branch_name AS dest_branch_name,
              db.city        AS dest_city,
              s.receiver_name,
              s.receiver_city,
              s.weight_kg,
              s.price,
              s.current_status,
              TO_CHAR(s.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              TO_CHAR(s.expected_delivery, 'YYYY-MM-DD')  AS expected_delivery,
              (
                SELECT TO_CHAR(MAX(ss.changed_at), 'YYYY-MM-DD HH24:MI')
                FROM shipment_status ss
                WHERE ss.shipment_id = s.shipment_id
              ) AS last_status_at
       FROM shipment s
       JOIN customer c ON c.customer_id = s.customer_id
       JOIN branch ob  ON ob.branch_id  = s.origin_branch_id
       JOIN branch db  ON db.branch_id  = s.dest_branch_id
       WHERE c.user_id = :userId
         AND (:status IS NULL OR s.current_status = :status)
         AND (:fromDate IS NULL OR TRUNC(s.created_at) >= TO_DATE(:fromDate, 'YYYY-MM-DD'))
         AND (:toDate   IS NULL OR TRUNC(s.created_at) <= TO_DATE(:toDate,   'YYYY-MM-DD'))
       ORDER BY s.created_at DESC, s.shipment_id DESC`,
      {
        userId: filter.userId,
        status: filter.status,
        fromDate: filter.fromDate,
        toDate: filter.toDate,
      },
    );

    return (result.rows ?? []).map((row) => ({
      shipmentId: row.SHIPMENT_ID,
      trackingNo: row.TRACKING_NO,
      originBranchName: row.ORIGIN_BRANCH_NAME,
      originCity: row.ORIGIN_CITY,
      destBranchName: row.DEST_BRANCH_NAME,
      destCity: row.DEST_CITY,
      receiverName: row.RECEIVER_NAME,
      receiverCity: row.RECEIVER_CITY,
      weightKg: row.WEIGHT_KG,
      price: row.PRICE,
      currentStatus: row.CURRENT_STATUS,
      createdAt: row.CREATED_AT,
      expectedDelivery: row.EXPECTED_DELIVERY ?? null,
      lastStatusAt: row.LAST_STATUS_AT ?? null,
    }));
  }

  async findOwnedShipmentStatus(
    shipmentId: number,
    userId: number,
  ): Promise<{ shipmentId: number; customerId: number; currentStatus: string } | null> {
    // DQL – verify shipment ownership and check its current status before cancellation
    const result = await this.db.execute<{
      SHIPMENT_ID: number;
      CUSTOMER_ID: number;
      CURRENT_STATUS: string;
    }>(
      `SELECT s.shipment_id, s.customer_id, s.current_status
       FROM shipment s
       JOIN customer c ON c.customer_id = s.customer_id
       WHERE s.shipment_id = :shipmentId
         AND c.user_id = :userId`,
      { shipmentId, userId },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      shipmentId: row.SHIPMENT_ID,
      customerId: row.CUSTOMER_ID,
      currentStatus: row.CURRENT_STATUS,
    };
  }

  async deleteCreatedShipment(
    shipmentId: number,
    customerId: number,
  ): Promise<number> {
    // DML – cancel (delete) a customer's own shipment while it is still CREATED (status rows are removed via ON DELETE CASCADE)
    const result = await this.db.execute(
      `DELETE FROM shipment
       WHERE shipment_id = :shipmentId
         AND customer_id = :customerId
         AND current_status = 'CREATED'`,
      { shipmentId, customerId },
    );

    return result.rowsAffected ?? 0;
  }

  async findProfileByUserId(userId: number): Promise<CustomerProfile | null> {
    // DQL – fetch customer profile joined with APP_USER for email and registration date
    const result = await this.db.execute<{
      CUSTOMER_ID: number;
      EMAIL: string;
      FULL_NAME: string;
      PHONE: string;
      ADDRESS: string;
      CITY: string;
      MEMBER_SINCE: string;
    }>(
      `SELECT c.customer_id,
              u.email,
              c.full_name,
              c.phone,
              c.address,
              c.city,
              TO_CHAR(u.created_at, 'YYYY-MM-DD') AS member_since
       FROM customer c
       JOIN app_user u ON u.user_id = c.user_id
       WHERE c.user_id = :userId`,
      { userId },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      customerId: row.CUSTOMER_ID,
      email: row.EMAIL,
      fullName: row.FULL_NAME,
      phone: row.PHONE,
      address: row.ADDRESS,
      city: row.CITY,
      memberSince: row.MEMBER_SINCE,
    };
  }

  async updateProfileByUserId(input: UpdateProfileInput): Promise<number> {
    // DML – update the logged-in customer's contact and address information in CUSTOMER
    const result = await this.db.execute(
      `UPDATE customer
       SET full_name = :fullName,
           phone     = :phone,
           address   = :address,
           city      = :city
       WHERE user_id = :userId`,
      {
        userId: input.userId,
        fullName: input.fullName,
        phone: input.phone,
        address: input.address,
        city: input.city,
      },
    );

    return result.rowsAffected ?? 0;
  }

  async findPasswordHashByUserId(userId: number): Promise<string | null> {
    // DQL – retrieve the current bcrypt password hash from APP_USER to verify before password change
    const result = await this.db.execute<{ PASSWORD_HASH: string }>(
      `SELECT password_hash
       FROM app_user
       WHERE user_id = :userId`,
      { userId },
    );

    return result.rows?.[0]?.PASSWORD_HASH ?? null;
  }

  async updatePasswordHashByUserId(
    userId: number,
    passwordHash: string,
  ): Promise<number> {
    // DML – update the logged-in user's bcrypt password hash in APP_USER
    const result = await this.db.execute(
      `UPDATE app_user
       SET password_hash = :passwordHash
       WHERE user_id = :userId`,
      { userId, passwordHash },
    );

    return result.rowsAffected ?? 0;
  }

  async findOwnedShipmentDetail(
    shipmentId: number,
    userId: number,
  ): Promise<ShipmentDetailRecord | null> {
    // DQL – fetch full shipment details owned by the customer using JOINs (customer, branches, tariff) and LEFT OUTER JOINs (courier, delivery, return_request)
    const result = await this.db.execute<{
      SHIPMENT_ID: number;
      TRACKING_NO: string;
      SENDER_NAME: string;
      SENDER_PHONE: string;
      SENDER_CITY: string;
      ORIGIN_BRANCH_NAME: string;
      ORIGIN_CITY: string;
      DEST_BRANCH_NAME: string;
      DEST_CITY: string;
      RECEIVER_NAME: string;
      RECEIVER_PHONE: string;
      RECEIVER_ADDRESS: string;
      RECEIVER_CITY: string;
      WEIGHT_KG: number;
      PRICE: number;
      TARIFF_ZONE: string;
      CURRENT_STATUS: string;
      COURIER_NAME: string | null;
      COURIER_PHONE: string | null;
      DELIVERED_AT: string | null;
      RECEIVED_BY_NAME: string | null;
      RETURN_REASON: string | null;
      CREATED_AT: string;
      EXPECTED_DELIVERY: string | null;
    }>(
      `SELECT s.shipment_id,
              s.tracking_no,
              c.full_name   AS sender_name,
              c.phone       AS sender_phone,
              c.city        AS sender_city,
              ob.branch_name AS origin_branch_name,
              ob.city        AS origin_city,
              db.branch_name AS dest_branch_name,
              db.city        AS dest_city,
              s.receiver_name,
              s.receiver_phone,
              s.receiver_address,
              s.receiver_city,
              s.weight_kg,
              s.price,
              t.tariff_zone,
              s.current_status,
              cr.full_name   AS courier_name,
              cr.phone       AS courier_phone,
              TO_CHAR(d.delivered_at, 'YYYY-MM-DD HH24:MI') AS delivered_at,
              d.received_by_name,
              rr.reason      AS return_reason,
              TO_CHAR(s.created_at, 'YYYY-MM-DD HH24:MI')   AS created_at,
              TO_CHAR(s.expected_delivery, 'YYYY-MM-DD')    AS expected_delivery
       FROM shipment s
       JOIN customer c ON c.customer_id = s.customer_id
       JOIN branch ob  ON ob.branch_id  = s.origin_branch_id
       JOIN branch db  ON db.branch_id  = s.dest_branch_id
       JOIN tariff t   ON t.tariff_id   = s.tariff_id
       LEFT OUTER JOIN courier cr        ON cr.courier_id  = s.courier_id
       LEFT OUTER JOIN delivery d        ON d.shipment_id  = s.shipment_id
       LEFT OUTER JOIN return_request rr ON rr.shipment_id = s.shipment_id
       WHERE s.shipment_id = :shipmentId
         AND c.user_id = :userId`,
      { shipmentId, userId },
    );

    const row = result.rows?.[0];
    if (!row) return null;

    return {
      shipmentId: row.SHIPMENT_ID,
      trackingNo: row.TRACKING_NO,
      senderName: row.SENDER_NAME,
      senderPhone: row.SENDER_PHONE,
      senderCity: row.SENDER_CITY,
      originBranchName: row.ORIGIN_BRANCH_NAME,
      originCity: row.ORIGIN_CITY,
      destBranchName: row.DEST_BRANCH_NAME,
      destCity: row.DEST_CITY,
      receiverName: row.RECEIVER_NAME,
      receiverPhone: row.RECEIVER_PHONE,
      receiverAddress: row.RECEIVER_ADDRESS,
      receiverCity: row.RECEIVER_CITY,
      weightKg: row.WEIGHT_KG,
      price: row.PRICE,
      tariffZone: row.TARIFF_ZONE,
      currentStatus: row.CURRENT_STATUS,
      courierName: row.COURIER_NAME ?? null,
      courierPhone: row.COURIER_PHONE ?? null,
      deliveredAt: row.DELIVERED_AT ?? null,
      receivedByName: row.RECEIVED_BY_NAME ?? null,
      returnReason: row.RETURN_REASON ?? null,
      createdAt: row.CREATED_AT,
      expectedDelivery: row.EXPECTED_DELIVERY ?? null,
    };
  }
}
