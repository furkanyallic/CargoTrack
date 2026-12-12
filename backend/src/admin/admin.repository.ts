import { Injectable } from '@nestjs/common';
import oracledb from 'oracledb';
import { DatabaseService } from '../database/database.service';

// Whitelist of allowed report views (DDL cannot use bind variables)
export const REPORT_VIEW_DEFINITIONS: Record<string, string> = {
  v_delayed_shipments: `
    CREATE OR REPLACE VIEW v_delayed_shipments AS
    SELECT s.shipment_id,
           s.tracking_no,
           s.current_status,
           ob.branch_name AS origin_branch,
           db.branch_name AS dest_branch,
           s.receiver_name,
           s.expected_delivery,
           TRUNC(SYSDATE) - TRUNC(s.expected_delivery) AS days_delayed
    FROM shipment s
    JOIN branch ob ON ob.branch_id = s.origin_branch_id
    JOIN branch db ON db.branch_id = s.dest_branch_id
    WHERE s.expected_delivery < TRUNC(SYSDATE)
      AND s.current_status NOT IN ('DELIVERED', 'RETURNED')
  `,
  v_branch_summary: `
    CREATE OR REPLACE VIEW v_branch_summary AS
    SELECT b.branch_id,
           b.branch_name,
           b.city,
           COUNT(s.shipment_id) AS total_shipments,
           NVL(SUM(CASE WHEN s.current_status <> 'RETURNED' THEN s.price ELSE 0 END), 0) AS total_revenue
    FROM branch b
    LEFT OUTER JOIN shipment s ON s.origin_branch_id = b.branch_id
    GROUP BY b.branch_id, b.branch_name, b.city
  `,
};

// Whitelist of allowed runtime indexes (not created in 01_schema.sql)
export const RUNTIME_INDEX_DEFINITIONS: Record<string, string> = {
  idx_shipment_created_at:
    'CREATE INDEX idx_shipment_created_at ON shipment (created_at)',
  idx_shipment_expected_del:
    'CREATE INDEX idx_shipment_expected_del ON shipment (expected_delivery)',
  idx_shipment_courier:
    'CREATE INDEX idx_shipment_courier ON shipment (courier_id)',
};

@Injectable()
export class AdminRepository {
  constructor(private readonly db: DatabaseService) {}

  // ===================================================================
  // 1. BRANCHES CRUD
  // ===================================================================

  async findAllBranches() {
    // DQL – list all branches ordered by city and branch name
    const sql = `
      SELECT branch_id, branch_name, city, address, phone
      FROM branch
      ORDER BY city, branch_name
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      branchId: r.BRANCH_ID,
      branchName: r.BRANCH_NAME,
      city: r.CITY,
      address: r.ADDRESS,
      phone: r.PHONE ?? null,
    }));
  }

  async createBranch(data: {
    branchName: string;
    city: string;
    address: string;
    phone: string | null;
  }) {
    // DML – insert a new branch and return its generated primary key
    const sql = `
      INSERT INTO branch (branch_id, branch_name, city, address, phone)
      VALUES (seq_branch.NEXTVAL, :branchName, :city, :address, :phone)
      RETURNING branch_id INTO :id
    `;
    const result = await this.db.execute(sql, {
      branchName: data.branchName,
      city: data.city,
      address: data.address,
      phone: data.phone,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    });
    const branchId = (result.outBinds as { id: number[] }).id[0];
    return { branchId, ...data };
  }

  async updateBranch(
    branchId: number,
    data: { branchName: string; city: string; address: string; phone: string | null },
  ) {
    // DML – update an existing branch record by ID
    const sql = `
      UPDATE branch
      SET branch_name = :branchName,
          city = :city,
          address = :address,
          phone = :phone
      WHERE branch_id = :branchId
    `;
    const result = await this.db.execute(sql, {
      branchId,
      branchName: data.branchName,
      city: data.city,
      address: data.address,
      phone: data.phone,
    });
    return result.rowsAffected ?? 0;
  }

  async deleteBranch(branchId: number) {
    // DML – delete a branch by ID (raises ORA-02292 if referenced by child tables)
    const sql = `DELETE FROM branch WHERE branch_id = :branchId`;
    const result = await this.db.execute(sql, { branchId });
    return result.rowsAffected ?? 0;
  }

  // ===================================================================
  // 2. VEHICLES CRUD
  // ===================================================================

  async findAllVehicles() {
    // DQL – list all vehicles joined with their owning branch name
    const sql = `
      SELECT v.vehicle_id, v.plate_no, v.vehicle_type, v.branch_id, b.branch_name
      FROM vehicle v
      JOIN branch b ON b.branch_id = v.branch_id
      ORDER BY b.branch_name, v.plate_no
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      vehicleId: r.VEHICLE_ID,
      plateNo: r.PLATE_NO,
      vehicleType: r.VEHICLE_TYPE,
      branchId: r.BRANCH_ID,
      branchName: r.BRANCH_NAME,
    }));
  }

  async createVehicle(data: { plateNo: string; vehicleType: string; branchId: number }) {
    // DML – insert a new vehicle and return its generated primary key
    const sql = `
      INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
      VALUES (seq_vehicle.NEXTVAL, :plateNo, :vehicleType, :branchId)
      RETURNING vehicle_id INTO :id
    `;
    const result = await this.db.execute(sql, {
      plateNo: data.plateNo,
      vehicleType: data.vehicleType,
      branchId: data.branchId,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    });
    const vehicleId = (result.outBinds as { id: number[] }).id[0];
    return { vehicleId, ...data };
  }

  async updateVehicle(
    vehicleId: number,
    data: { plateNo: string; vehicleType: string; branchId: number },
  ) {
    // DML – update an existing vehicle record by ID
    const sql = `
      UPDATE vehicle
      SET plate_no = :plateNo,
          vehicle_type = :vehicleType,
          branch_id = :branchId
      WHERE vehicle_id = :vehicleId
    `;
    const result = await this.db.execute(sql, {
      vehicleId,
      plateNo: data.plateNo,
      vehicleType: data.vehicleType,
      branchId: data.branchId,
    });
    return result.rowsAffected ?? 0;
  }

  async deleteVehicle(vehicleId: number) {
    // DML – delete a vehicle by ID (raises ORA-02292 if assigned to a courier)
    const sql = `DELETE FROM vehicle WHERE vehicle_id = :vehicleId`;
    const result = await this.db.execute(sql, { vehicleId });
    return result.rowsAffected ?? 0;
  }

  // ===================================================================
  // 3. COURIERS CRUD
  // ===================================================================

  async findAllCouriers() {
    // DQL – list all couriers with branch and optional vehicle via LEFT OUTER JOIN
    const sql = `
      SELECT c.courier_id, c.full_name, c.phone, c.branch_id, b.branch_name,
             c.vehicle_id, v.plate_no, c.is_active
      FROM courier c
      JOIN branch b ON b.branch_id = c.branch_id
      LEFT OUTER JOIN vehicle v ON v.vehicle_id = c.vehicle_id
      ORDER BY b.branch_name, c.full_name
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      courierId: r.COURIER_ID,
      fullName: r.FULL_NAME,
      phone: r.PHONE,
      branchId: r.BRANCH_ID,
      branchName: r.BRANCH_NAME,
      vehicleId: r.VEHICLE_ID ?? null,
      plateNo: r.PLATE_NO ?? null,
      isActive: r.IS_ACTIVE,
    }));
  }

  async createCourier(data: {
    fullName: string;
    phone: string;
    branchId: number;
    vehicleId: number | null;
    isActive: string;
  }) {
    // DML – insert a new courier record and return its generated primary key
    const sql = `
      INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
      VALUES (seq_courier.NEXTVAL, :fullName, :phone, :branchId, :vehicleId, :isActive)
      RETURNING courier_id INTO :id
    `;
    const result = await this.db.execute(sql, {
      fullName: data.fullName,
      phone: data.phone,
      branchId: data.branchId,
      vehicleId: data.vehicleId,
      isActive: data.isActive,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    });
    const courierId = (result.outBinds as { id: number[] }).id[0];
    return { courierId, ...data };
  }

  async updateCourier(
    courierId: number,
    data: {
      fullName: string;
      phone: string;
      branchId: number;
      vehicleId: number | null;
      isActive: string;
    },
  ) {
    // DML – update an existing courier record by ID
    const sql = `
      UPDATE courier
      SET full_name = :fullName,
          phone = :phone,
          branch_id = :branchId,
          vehicle_id = :vehicleId,
          is_active = :isActive
      WHERE courier_id = :courierId
    `;
    const result = await this.db.execute(sql, {
      courierId,
      fullName: data.fullName,
      phone: data.phone,
      branchId: data.branchId,
      vehicleId: data.vehicleId,
      isActive: data.isActive,
    });
    return result.rowsAffected ?? 0;
  }

  async deleteCourier(courierId: number) {
    // DML – delete a courier by ID (raises ORA-02292 if referenced by shipments or deliveries)
    const sql = `DELETE FROM courier WHERE courier_id = :courierId`;
    const result = await this.db.execute(sql, { courierId });
    return result.rowsAffected ?? 0;
  }

  // ===================================================================
  // 4. TARIFFS (LIST + MERGE UPSERT)
  // ===================================================================

  async findAllTariffs() {
    // DQL – list all tariff brackets ordered by zone and minimum weight
    const sql = `
      SELECT tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price
      FROM tariff
      ORDER BY tariff_zone, weight_min_kg
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      tariffId: r.TARIFF_ID,
      tariffZone: r.TARIFF_ZONE,
      weightMinKg: r.WEIGHT_MIN_KG,
      weightMaxKg: r.WEIGHT_MAX_KG,
      price: r.PRICE,
    }));
  }

  async upsertTariff(data: {
    tariffZone: string;
    weightMinKg: number;
    weightMaxKg: number;
    price: number;
  }) {
    // DML – upsert a tariff bracket with MERGE (update on zone + weight_min_kg match, else insert)
    const sql = `
      MERGE INTO tariff t
      USING (
        SELECT :zone AS tariff_zone,
               :wmin AS weight_min_kg,
               :wmax AS weight_max_kg,
               :price AS price
        FROM dual
      ) s
      ON (t.tariff_zone = s.tariff_zone AND t.weight_min_kg = s.weight_min_kg)
      WHEN MATCHED THEN
        UPDATE SET t.weight_max_kg = s.weight_max_kg,
                   t.price = s.price
      WHEN NOT MATCHED THEN
        INSERT (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
        VALUES (seq_tariff.NEXTVAL, s.tariff_zone, s.weight_min_kg, s.weight_max_kg, s.price)
    `;
    await this.db.execute(sql, {
      zone: data.tariffZone,
      wmin: data.weightMinKg,
      wmax: data.weightMaxKg,
      price: data.price,
    });
  }

  // ===================================================================
  // 5. OPERATIONAL REPORTS (DQL)
  // ===================================================================

  async getShipmentsPerBranchReport() {
    // DQL – count daily shipments per branch, including 0-shipment branches via LEFT OUTER JOIN
    const sql = `
      SELECT b.branch_id,
             b.branch_name,
             b.city,
             TO_CHAR(TRUNC(s.created_at), 'YYYY-MM-DD') AS shipment_day,
             COUNT(s.shipment_id) AS shipment_count
      FROM branch b
      LEFT OUTER JOIN shipment s ON s.origin_branch_id = b.branch_id
      GROUP BY b.branch_id, b.branch_name, b.city, TRUNC(s.created_at)
      ORDER BY b.branch_name, TRUNC(s.created_at) DESC NULLS LAST
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      branchId: r.BRANCH_ID,
      branchName: r.BRANCH_NAME,
      city: r.CITY,
      shipmentDay: r.SHIPMENT_DAY ?? null,
      shipmentCount: r.SHIPMENT_COUNT,
    }));
  }

  async getDelayedShipmentsReport() {
    // DQL – list active shipments past their expected delivery date
    const sql = `
      SELECT s.shipment_id,
             s.tracking_no,
             s.current_status,
             ob.branch_name AS origin_branch,
             db.branch_name AS dest_branch,
             s.receiver_name,
             TO_CHAR(s.created_at, 'YYYY-MM-DD') AS created_at,
             TO_CHAR(s.expected_delivery, 'YYYY-MM-DD') AS expected_delivery,
             TRUNC(SYSDATE) - TRUNC(s.expected_delivery) AS days_delayed
      FROM shipment s
      JOIN branch ob ON ob.branch_id = s.origin_branch_id
      JOIN branch db ON db.branch_id = s.dest_branch_id
      WHERE s.expected_delivery < TRUNC(SYSDATE)
        AND s.current_status NOT IN ('DELIVERED', 'RETURNED')
      ORDER BY days_delayed DESC, s.expected_delivery ASC
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      shipmentId: r.SHIPMENT_ID,
      trackingNo: r.TRACKING_NO,
      currentStatus: r.CURRENT_STATUS,
      originBranch: r.ORIGIN_BRANCH,
      destBranch: r.DEST_BRANCH,
      receiverName: r.RECEIVER_NAME,
      createdAt: r.CREATED_AT,
      expectedDelivery: r.EXPECTED_DELIVERY,
      daysDelayed: r.DAYS_DELAYED,
    }));
  }

  async getCourierPerformanceReport() {
    // DQL – list delivery counts and average delivery days for all couriers
    const allSql = `
      SELECT c.courier_id,
             c.full_name,
             b.branch_name,
             COUNT(d.delivery_id) AS delivery_count,
             ROUND(AVG(d.delivered_at - s.created_at), 2) AS avg_delivery_days
      FROM courier c
      JOIN branch b ON b.branch_id = c.branch_id
      LEFT OUTER JOIN delivery d ON d.courier_id = c.courier_id
      LEFT OUTER JOIN shipment s ON s.shipment_id = d.shipment_id
      GROUP BY c.courier_id, c.full_name, b.branch_name
      ORDER BY delivery_count DESC, c.full_name
    `;
    // DQL – find couriers strictly above the average delivery count (GROUP BY + HAVING + subquery)
    const aboveAvgSql = `
      SELECT c.courier_id,
             c.full_name,
             b.branch_name,
             COUNT(d.delivery_id) AS delivery_count,
             ROUND(AVG(d.delivered_at - s.created_at), 2) AS avg_delivery_days
      FROM courier c
      JOIN branch b ON b.branch_id = c.branch_id
      JOIN delivery d ON d.courier_id = c.courier_id
      JOIN shipment s ON s.shipment_id = d.shipment_id
      GROUP BY c.courier_id, c.full_name, b.branch_name
      HAVING COUNT(d.delivery_id) > (
        SELECT AVG(courier_deliveries)
        FROM (
          SELECT COUNT(*) AS courier_deliveries
          FROM delivery
          GROUP BY courier_id
        )
      )
      ORDER BY delivery_count DESC
    `;

    const [allRes, aboveRes] = await Promise.all([
      this.db.execute(allSql),
      this.db.execute(aboveAvgSql),
    ]);

    const mapRow = (r: any) => ({
      courierId: r.COURIER_ID,
      fullName: r.FULL_NAME,
      branchName: r.BRANCH_NAME,
      deliveryCount: r.DELIVERY_COUNT,
      avgDeliveryDays: r.AVG_DELIVERY_DAYS ?? null,
    });

    return {
      couriers: (allRes.rows || []).map(mapRow),
      aboveAverageCouriers: (aboveRes.rows || []).map(mapRow),
    };
  }

  async getMonthlyRevenueReport() {
    // DQL – aggregate monthly shipment count and revenue using TO_CHAR, GROUP BY and HAVING
    const sql = `
      SELECT TO_CHAR(created_at, 'YYYY-MM') AS revenue_month,
             COUNT(*) AS shipment_count,
             SUM(price) AS total_revenue,
             ROUND(AVG(price), 2) AS avg_price
      FROM shipment
      WHERE current_status <> 'RETURNED'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      HAVING SUM(price) > 0
      ORDER BY revenue_month DESC
    `;
    const result = await this.db.execute(sql);
    return (result.rows || []).map((r: any) => ({
      revenueMonth: r.REVENUE_MONTH,
      shipmentCount: r.SHIPMENT_COUNT,
      totalRevenue: r.TOTAL_REVENUE,
      avgPrice: r.AVG_PRICE,
    }));
  }

  // ===================================================================
  // 6. RUNTIME DDL OPERATIONS (views, archive, indexes)
  // ===================================================================

  async getDdlStatus() {
    // DQL – inspect existing report views, yearly archive tables, and runtime indexes in Oracle data dictionary
    const [viewsRes, tablesRes, indexesRes] = await Promise.all([
      this.db.execute(`SELECT view_name FROM user_views ORDER BY view_name`),
      this.db.execute(
        `SELECT table_name FROM user_tables WHERE table_name LIKE 'SHIPMENT_ARCHIVE_%' ORDER BY table_name`,
      ),
      this.db.execute(`SELECT index_name FROM user_indexes ORDER BY index_name`),
    ]);

    const existingViews = new Set((viewsRes.rows || []).map((r: any) => r.VIEW_NAME));
    const existingIndexes = new Set((indexesRes.rows || []).map((r: any) => r.INDEX_NAME));

    return {
      views: Object.keys(REPORT_VIEW_DEFINITIONS).map((name) => ({
        name,
        exists: existingViews.has(name.toUpperCase()),
      })),
      archiveTables: (tablesRes.rows || []).map((r: any) => r.TABLE_NAME),
      indexes: Object.keys(RUNTIME_INDEX_DEFINITIONS).map((name) => ({
        name,
        exists: existingIndexes.has(name.toUpperCase()),
      })),
    };
  }

  async viewExists(viewName: string): Promise<boolean> {
    // DQL – check whether a view exists in user_views
    const sql = `SELECT view_name FROM user_views WHERE view_name = UPPER(:viewName)`;
    const result = await this.db.execute(sql, { viewName });
    return (result.rows || []).length > 0;
  }

  async createReportView(whitelistedName: string) {
    // DDL – create or replace a whitelisted report view
    const ddl = REPORT_VIEW_DEFINITIONS[whitelistedName];
    await this.db.execute(ddl);
  }

  async dropReportView(whitelistedName: string) {
    // DDL – drop a whitelisted report view
    const ddl = `DROP VIEW ${whitelistedName}`;
    await this.db.execute(ddl);
  }

  async previewReportView(whitelistedName: string) {
    // DQL – query rows directly from a whitelisted report view for live preview
    const sql = `SELECT * FROM ${whitelistedName} FETCH FIRST 25 ROWS ONLY`;
    const result = await this.db.execute(sql);
    const rows = result.rows || [];
    const columns =
      (result.metaData || []).map((m) => m.name) ||
      (rows[0] ? Object.keys(rows[0]) : []);
    return { viewName: whitelistedName.toUpperCase(), columns, rows };
  }

  async previewArchiveTable(year: number) {
    // DQL – query archived shipment rows from SHIPMENT_ARCHIVE_<year> for live preview
    const tableName = `shipment_archive_${year}`;
    const sql = `
      SELECT shipment_id,
             tracking_no,
             current_status,
             receiver_name,
             price,
             TO_CHAR(created_at, 'YYYY-MM-DD') AS created_at
      FROM ${tableName}
      ORDER BY shipment_id
      FETCH FIRST 25 ROWS ONLY
    `;
    const result = await this.db.execute(sql);
    const rows = result.rows || [];
    const columns = (result.metaData || []).map((m) => m.name);
    return { tableName: tableName.toUpperCase(), columns, rows };
  }

  async tableExists(tableName: string): Promise<boolean> {
    // DQL – check whether an archive table exists in user_tables
    const sql = `SELECT table_name FROM user_tables WHERE table_name = UPPER(:tableName)`;
    const result = await this.db.execute(sql, { tableName });
    return (result.rows || []).length > 0;
  }

  async createArchiveTable(year: number) {
    // DDL – create an empty yearly archive table with the same structure as SHIPMENT
    const tableName = `shipment_archive_${year}`;
    const ddl = `CREATE TABLE ${tableName} AS SELECT * FROM shipment WHERE 1 = 0`;
    await this.db.execute(ddl);
  }

  async archiveDeliveredShipmentsInTransaction(year: number): Promise<number> {
    const tableName = `shipment_archive_${year}`;
    return this.db.withTransaction(async (conn) => {
      // DML – copy delivered shipments of the given year into the archive table
      const insertSql = `
        INSERT INTO ${tableName}
        SELECT * FROM shipment
        WHERE current_status = 'DELIVERED'
          AND EXTRACT(YEAR FROM created_at) = :year
      `;
      const insertResult = await conn.execute(insertSql, { year });

      // DML – delete archived shipments from SHIPMENT (cascades status/delivery/return rows)
      const deleteSql = `
        DELETE FROM shipment
        WHERE current_status = 'DELIVERED'
          AND EXTRACT(YEAR FROM created_at) = :year
      `;
      await conn.execute(deleteSql, { year });

      return insertResult.rowsAffected ?? 0;
    });
  }

  async indexExists(indexName: string): Promise<boolean> {
    // DQL – check whether an index exists in user_indexes
    const sql = `SELECT index_name FROM user_indexes WHERE index_name = UPPER(:indexName)`;
    const result = await this.db.execute(sql, { indexName });
    return (result.rows || []).length > 0;
  }

  async createRuntimeIndex(whitelistedName: string) {
    // DDL – create a whitelisted index on SHIPMENT
    const ddl = RUNTIME_INDEX_DEFINITIONS[whitelistedName];
    await this.db.execute(ddl);
  }
}
