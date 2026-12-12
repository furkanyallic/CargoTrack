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
-- All users: password Test123!  (bcrypt hash, cost 10).
-- created_at is set to an old date so it is earlier than the 2025 archive shipment.

-- DML – user 1: administrator (no branch)
INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'admin@cargotrack.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'ADMIN', NULL, DATE '2025-01-15');

-- DML – users 2..5: one staff member per branch (branch_id 1..4)
INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'staff.ankara@cargotrack.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'STAFF', 1, DATE '2025-01-15');

INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'staff.istanbul@cargotrack.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'STAFF', 2, DATE '2025-01-15');

INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'staff.izmir@cargotrack.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'STAFF', 3, DATE '2025-01-15');

INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'staff.bursa@cargotrack.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'STAFF', 4, DATE '2025-01-15');

-- DML – users 6..8: customer accounts (no branch)
INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'ali@example.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'CUSTOMER', NULL, DATE '2025-02-01');

INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'ayse@example.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'CUSTOMER', NULL, DATE '2025-02-01');

INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id, created_at)
VALUES (seq_app_user.NEXTVAL, 'mehmet@example.com',
        '$2a$10$6eQx3AlD8rr7Z4kQ/WZsVu8jMiaelYe2oZmkZGM33Yk8Mcvl.h0aW', 'CUSTOMER', NULL, DATE '2025-02-01');

-- DML – customers 1..3: profiles of users 6..8
INSERT INTO customer (customer_id, user_id, full_name, phone, address, city)
VALUES (seq_customer.NEXTVAL, 6, 'Ali Yılmaz', '05321234567', 'Kızılay Mah. Gazi Cad. No: 12, Çankaya', 'Ankara');

INSERT INTO customer (customer_id, user_id, full_name, phone, address, city)
VALUES (seq_customer.NEXTVAL, 7, 'Ayşe Demir', '05339876543', 'Moda Cad. No: 34, Kadıköy', 'İstanbul');

INSERT INTO customer (customer_id, user_id, full_name, phone, address, city)
VALUES (seq_customer.NEXTVAL, 8, 'Mehmet Kaya', '05441112233', 'Alsancak Mah. Kıbrıs Şehitleri Cad. No: 7, Konak', 'İzmir');

-- ---------- [Furkan] SHIPMENT
-- Shipment IDs 1..15 = tracking numbers CT0000000001..CT0000000015 (inserted in this order).
-- Tariff IDs: LOCAL 1 (0-2 kg, 60), 2 (2-10, 100), 3 (10-30, 180)
--             DOMESTIC 4 (0-2 kg, 110), 5 (2-10, 190), 6 (10-30, 320)
-- LOCAL = same city -> expected_delivery = created day + 1; DOMESTIC -> + 3.
-- Active shipments (1..9) use dates relative to SYSDATE, so "delayed" stays correct on any day.
-- Finished shipments (10..15) use fixed dates (monthly revenue report, 2025 archive test).
-- No shipment uses branch 4 (Bursa) -> 0 shipments in the LEFT OUTER JOIN report.

-- DML – 1: CREATED, Ankara -> İstanbul (DOMESTIC, 1.5 kg) – cancel test / accept test
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 2,
        'Zeynep Arslan', '05351112201', 'Caferağa Mah. Moda Cad. No: 5, Kadıköy', 'İstanbul',
        1.5, 4, 110, 'CREATED', NULL, SYSDATE - 2/24, TRUNC(SYSDATE) + 3);

-- DML – 2: CREATED, Ankara -> Ankara (LOCAL, 5 kg)
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 1,
        'Murat Öztürk', '05361112202', 'Bahçelievler Mah. 7. Cad. No: 18, Çankaya', 'Ankara',
        5, 2, 100, 'CREATED', NULL, SYSDATE - 1/24, TRUNC(SYSDATE) + 1);

-- DML – 3: ACCEPTED, Ankara -> İstanbul (DOMESTIC, 12 kg)
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 2,
        'Elif Şahin', '05371112203', 'Fenerbahçe Mah. Bağdat Cad. No: 210, Kadıköy', 'İstanbul',
        12, 6, 320, 'ACCEPTED', NULL, TRUNC(SYSDATE) - 1 + 10/24, TRUNC(SYSDATE) + 2);

-- DML – 4: IN_TRANSIT (on time), İstanbul -> İzmir (DOMESTIC, 3 kg)
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 2, 2, 3,
        'Can Aksoy', '05381112204', 'Bornova Mah. Ankara Cad. No: 44, Bornova', 'İzmir',
        3, 5, 190, 'IN_TRANSIT', NULL, TRUNC(SYSDATE) - 2 + 10/24, TRUNC(SYSDATE) + 1);

-- DML – 5: IN_TRANSIT (DELAYED: expected 3 days ago), İstanbul -> Ankara (DOMESTIC, 0.8 kg)
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 2, 2, 1,
        'Selin Koç', '05391112205', 'Kavaklıdere Mah. Tunalı Hilmi Cad. No: 60, Çankaya', 'Ankara',
        0.8, 4, 110, 'IN_TRANSIT', NULL, TRUNC(SYSDATE) - 6 + 11/24, TRUNC(SYSDATE) - 3);

-- DML – 6: ARRIVED_AT_BRANCH (on time, no courier yet), İstanbul -> Ankara (DOMESTIC, 7 kg) – live courier assignment demo
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 2, 2, 1,
        'Burcu Polat', '05301112206', 'Ümitköy Mah. 8. Cad. No: 3, Çankaya', 'Ankara',
        7, 5, 190, 'ARRIVED_AT_BRANCH', NULL, TRUNC(SYSDATE) - 3 + 14/24, TRUNC(SYSDATE));

-- DML – 7: ARRIVED_AT_BRANCH (DELAYED: expected 2 days ago), İzmir -> Ankara (DOMESTIC, 2 kg)
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 3, 3, 1,
        'Hakan Çelik', '05311112207', 'Batıkent Mah. Kardelen Cad. No: 21, Yenimahalle', 'Ankara',
        2, 4, 110, 'ARRIVED_AT_BRANCH', NULL, TRUNC(SYSDATE) - 5 + 9/24, TRUNC(SYSDATE) - 2);

-- DML – 8: OUT_FOR_DELIVERY, Ankara -> Ankara (LOCAL, 1 kg), courier 1 – live DELIVERED demo
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 1,
        'Gökhan Yurt', '05321112208', 'Emek Mah. Bişkek Cad. No: 90, Çankaya', 'Ankara',
        1, 1, 60, 'OUT_FOR_DELIVERY', 1, TRUNC(SYSDATE) - 1 + 10/24, TRUNC(SYSDATE));

-- DML – 9: OUT_FOR_DELIVERY, İstanbul -> Ankara (DOMESTIC, 15 kg), courier 2 – live RETURNED demo
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 2, 2, 1,
        'Derya Kılıç', '05331112209', 'Keçiören Mah. Fatih Cad. No: 15, Keçiören', 'Ankara',
        15, 6, 320, 'OUT_FOR_DELIVERY', 2, TRUNC(SYSDATE) - 3 + 9/24, TRUNC(SYSDATE));

-- DML – 10: DELIVERED (October), İzmir -> Ankara (DOMESTIC, 4 kg), courier 1
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 3, 3, 1,
        'Oya Erdem', '05341112210', 'Mustafa Kemal Mah. Eskişehir Yolu No: 100, Çankaya', 'Ankara',
        4, 5, 190, 'DELIVERED', 1, TO_DATE('2026-10-08 10:00', 'YYYY-MM-DD HH24:MI'), DATE '2026-10-11');

-- DML – 11: DELIVERED (November), Ankara -> Ankara (LOCAL, 0.5 kg), courier 1
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 1,
        'Kemal Aydemir', '05351112211', 'Ayrancı Mah. Hoşdere Cad. No: 33, Çankaya', 'Ankara',
        0.5, 1, 60, 'DELIVERED', 1, TO_DATE('2026-11-05 09:30', 'YYYY-MM-DD HH24:MI'), DATE '2026-11-06');

-- DML – 12: DELIVERED (November), İstanbul -> Ankara (DOMESTIC, 25 kg), courier 1
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 2, 2, 1,
        'Nur Tekin', '05361112212', 'Dikmen Mah. Dikmen Cad. No: 250, Çankaya', 'Ankara',
        25, 6, 320, 'DELIVERED', 1, TO_DATE('2026-11-20 13:00', 'YYYY-MM-DD HH24:MI'), DATE '2026-11-23');

-- DML – 13: DELIVERED (December), Ankara -> İstanbul (DOMESTIC, 9 kg), courier 4
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 2,
        'Serkan Doğan', '05371112213', 'Acıbadem Mah. Çeçen Sok. No: 9, Üsküdar', 'İstanbul',
        9, 5, 190, 'DELIVERED', 4, TO_DATE('2026-12-02 11:00', 'YYYY-MM-DD HH24:MI'), DATE '2026-12-05');

-- DML – 14: RETURNED, Ankara -> İzmir (DOMESTIC, 3.5 kg), courier 6
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 1, 1, 3,
        'Pınar Güler', '05381112214', 'Karşıyaka Mah. Cemal Gürsel Cad. No: 150, Karşıyaka', 'İzmir',
        3.5, 5, 190, 'RETURNED', 6, TO_DATE('2026-11-25 10:00', 'YYYY-MM-DD HH24:MI'), DATE '2026-11-28');

-- DML – 15: DELIVERED in 2025 (archive test, year 2025), İzmir -> İzmir (LOCAL, 1.2 kg), courier 6
INSERT INTO shipment (shipment_id, tracking_no, customer_id, origin_branch_id, dest_branch_id,
                      receiver_name, receiver_phone, receiver_address, receiver_city,
                      weight_kg, tariff_id, price, current_status, courier_id, created_at, expected_delivery)
VALUES (seq_shipment.NEXTVAL, 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0'), 3, 3, 3,
        'Tolga Ersoy', '05391112215', 'Göztepe Mah. Mithatpaşa Cad. No: 400, Karabağlar', 'İzmir',
        1.2, 1, 60, 'DELIVERED', 6, TO_DATE('2025-06-10 10:00', 'YYYY-MM-DD HH24:MI'), DATE '2025-06-11');

-- ---------- [Türkay] SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST
-- TODO


COMMIT;
