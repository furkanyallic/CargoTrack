-- =====================================================================
-- 02_seed.sql  (run as CARGOTRACK, after 01_schema.sql)
-- Shared file, coordinated by Türkay (PLAN.md section 11).
-- Must be rich enough to test every module alone (PLAN.md section 5):
--   3–4 branches in different cities, tariffs for both zones,
--   1 admin, 1 staff per branch, 2–3 customers, couriers + vehicles per branch,
--   ~15 shipments in all statuses (some delayed, some delivered with DELIVERY
--   rows, one returned, some from last year for the archive feature).
-- All demo users use the password Test123! (real bcrypt hash, see PLAN.md).
-- Insert order follows the foreign keys.
-- =====================================================================


-- ---------- [Hasan] BRANCH
-- DML – seed 4 branches in different cities (IDs 1..4; branch 4 Bursa intentionally has 0 shipments for LEFT JOIN report)
INSERT INTO branch (branch_id, branch_name, city, address, phone)
VALUES (seq_branch.NEXTVAL, 'Ankara Merkez', 'Ankara', 'Atatürk Bulvarı No: 45, Çankaya', '03121110001');

INSERT INTO branch (branch_id, branch_name, city, address, phone)
VALUES (seq_branch.NEXTVAL, 'İstanbul Kadıköy', 'İstanbul', 'Bağdat Caddesi No: 120, Kadıköy', '02161110002');

INSERT INTO branch (branch_id, branch_name, city, address, phone)
VALUES (seq_branch.NEXTVAL, 'İzmir Konak', 'İzmir', 'Cumhuriyet Bulvarı No: 80, Konak', '02321110003');

INSERT INTO branch (branch_id, branch_name, city, address, phone)
VALUES (seq_branch.NEXTVAL, 'Bursa Nilüfer', 'Bursa', 'Fatih Sultan Mehmet Bulvarı No: 30, Nilüfer', '02241110004');

-- ---------- [Hasan] TARIFF (LOCAL + DOMESTIC)
-- DML – seed non-overlapping LOCAL weight brackets (IDs 1..3)
INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'LOCAL', 0, 2, 60);

INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'LOCAL', 2, 10, 100);

INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'LOCAL', 10, 30, 180);

-- DML – seed non-overlapping DOMESTIC weight brackets (IDs 4..6)
INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'DOMESTIC', 0, 2, 110);

INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'DOMESTIC', 2, 10, 190);

INSERT INTO tariff (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
VALUES (seq_tariff.NEXTVAL, 'DOMESTIC', 10, 30, 320);

-- ---------- [Hasan] VEHICLE, COURIER
-- DML – seed 5 vehicles covering all vehicle_type values across branches 1..3 (IDs 1..5)
INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
VALUES (seq_vehicle.NEXTVAL, '06TRK01', 'VAN', 1);

INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
VALUES (seq_vehicle.NEXTVAL, '06TRK02', 'MOTORCYCLE', 1);

INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
VALUES (seq_vehicle.NEXTVAL, '34TRK01', 'VAN', 2);

INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
VALUES (seq_vehicle.NEXTVAL, '34TRK02', 'TRUCK', 2);

INSERT INTO vehicle (vehicle_id, plate_no, vehicle_type, branch_id)
VALUES (seq_vehicle.NEXTVAL, '35TRK01', 'VAN', 3);

-- DML – seed 6 couriers (IDs 1..6; courier 2 has NULL vehicle for LEFT OUTER JOIN test, courier 3 is inactive 'N')
INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Ahmet Kaya', '05321000001', 1, 1, 'Y');

INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Burak Tekin', '05321000002', 1, NULL, 'Y');

INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Caner Sarı', '05321000003', 1, 2, 'N');

INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Deniz Yıldız', '05321000004', 2, 3, 'Y');

INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Emre Aydın', '05321000005', 2, 4, 'Y');

INSERT INTO courier (courier_id, full_name, phone, branch_id, vehicle_id, is_active)
VALUES (seq_courier.NEXTVAL, 'Fatih Mert', '05321000006', 3, 5, 'Y');

-- ---------- [Furkan] APP_USER (admin, staff, customers), CUSTOMER
-- TODO

-- ---------- [Furkan] SHIPMENT
-- TODO

-- ---------- [Türkay] SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST
-- TODO


COMMIT;
