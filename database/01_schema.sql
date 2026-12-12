-- =====================================================================
-- 01_schema.sql  (run as CARGOTRACK)
-- Order (PLAN.md section 5):
--   1. sequences
--   2. CREATE TABLE (PK, UNIQUE, CHECK, NOT NULL inside the table)
--   3. foreign keys with ALTER TABLE ... ADD CONSTRAINT fk_...
--   4. indexes
-- Each part has one section per owner. Only edit your own section;
-- shared file -> tell the others before changing anything else.
-- Every statement gets a comment:  -- DDL – <one sentence>
-- =====================================================================


-- =====================================================================
-- 1. SEQUENCES
-- =====================================================================

-- ---------- [Furkan] seq_app_user, seq_customer, seq_shipment, seq_tracking_no

-- DDL – generates user_id values for APP_USER
CREATE SEQUENCE seq_app_user START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – generates customer_id values for CUSTOMER
CREATE SEQUENCE seq_customer START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – generates shipment_id values for SHIPMENT
CREATE SEQUENCE seq_shipment START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – number part of tracking numbers: 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0') -> CT0000000001
CREATE SEQUENCE seq_tracking_no START WITH 1 INCREMENT BY 1 NOCACHE;

-- ---------- [Türkay] seq_shipment_status, seq_delivery, seq_return_request
-- DDL – create sequence for SHIPMENT_STATUS primary keys
CREATE SEQUENCE seq_shipment_status START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for DELIVERY primary keys
CREATE SEQUENCE seq_delivery START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for RETURN_REQUEST primary keys
CREATE SEQUENCE seq_return_request START WITH 1 INCREMENT BY 1 NOCACHE;

-- ---------- [Hasan] seq_branch, seq_vehicle, seq_courier, seq_tariff
-- DDL – create sequence for BRANCH primary keys
CREATE SEQUENCE seq_branch START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for VEHICLE primary keys
CREATE SEQUENCE seq_vehicle START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for COURIER primary keys
CREATE SEQUENCE seq_courier START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for TARIFF primary keys
CREATE SEQUENCE seq_tariff START WITH 1 INCREMENT BY 1 NOCACHE;


-- =====================================================================
-- 2. TABLES
-- =====================================================================

-- ---------- [Hasan] BRANCH, VEHICLE, COURIER, TARIFF
-- DDL – create BRANCH table to store company branch locations and contact details
CREATE TABLE branch (
  branch_id    NUMBER         NOT NULL,
  branch_name  VARCHAR2(100)  NOT NULL,
  city         VARCHAR2(60)   NOT NULL,
  address      VARCHAR2(255)  NOT NULL,
  phone        VARCHAR2(20),
  CONSTRAINT pk_branch PRIMARY KEY (branch_id),
  CONSTRAINT uq_branch_name UNIQUE (branch_name)
);

-- DDL – create VEHICLE table to store delivery vehicles belonging to branches
CREATE TABLE vehicle (
  vehicle_id    NUMBER        NOT NULL,
  plate_no      VARCHAR2(20)  NOT NULL,
  vehicle_type  VARCHAR2(20)  NOT NULL,
  branch_id     NUMBER        NOT NULL,
  CONSTRAINT pk_vehicle PRIMARY KEY (vehicle_id),
  CONSTRAINT uq_vehicle_plate UNIQUE (plate_no),
  CONSTRAINT chk_vehicle_type CHECK (vehicle_type IN ('VAN', 'TRUCK', 'MOTORCYCLE'))
);

-- DDL – create COURIER table to store courier records assigned to branches and optional vehicles
CREATE TABLE courier (
  courier_id  NUMBER         NOT NULL,
  full_name   VARCHAR2(100)  NOT NULL,
  phone       VARCHAR2(20)   NOT NULL,
  branch_id   NUMBER         NOT NULL,
  vehicle_id  NUMBER,
  is_active   CHAR(1)        DEFAULT 'Y' NOT NULL,
  CONSTRAINT pk_courier PRIMARY KEY (courier_id),
  CONSTRAINT chk_courier_active CHECK (is_active IN ('Y', 'N'))
);

-- DDL – create TARIFF table to store weight-based pricing rules for LOCAL and DOMESTIC zones
CREATE TABLE tariff (
  tariff_id      NUMBER        NOT NULL,
  tariff_zone    VARCHAR2(20)  NOT NULL,
  weight_min_kg  NUMBER(8, 2)  NOT NULL,
  weight_max_kg  NUMBER(8, 2)  NOT NULL,
  price          NUMBER(10, 2) NOT NULL,
  CONSTRAINT pk_tariff PRIMARY KEY (tariff_id),
  CONSTRAINT chk_tariff_zone CHECK (tariff_zone IN ('LOCAL', 'DOMESTIC')),
  CONSTRAINT chk_tariff_weight_min CHECK (weight_min_kg >= 0),
  CONSTRAINT chk_tariff_weight_range CHECK (weight_max_kg > weight_min_kg),
  CONSTRAINT chk_tariff_price CHECK (price > 0),
  CONSTRAINT uq_tariff_zone_min UNIQUE (tariff_zone, weight_min_kg)
);

-- ---------- [Furkan] APP_USER, CUSTOMER, SHIPMENT

-- DDL – login accounts of all roles; branch_id is filled only for STAFF
CREATE TABLE app_user (
  user_id        NUMBER(10)     CONSTRAINT pk_app_user PRIMARY KEY,
  email          VARCHAR2(100)  NOT NULL CONSTRAINT uq_app_user_email UNIQUE,
  password_hash  VARCHAR2(100)  NOT NULL,
  user_role      VARCHAR2(10)   NOT NULL
                 CONSTRAINT ck_app_user_role CHECK (user_role IN ('CUSTOMER', 'STAFF', 'ADMIN')),
  branch_id      NUMBER(10),
  created_at     DATE           DEFAULT SYSDATE NOT NULL,
  -- table-level CHECK: STAFF must have a branch, CUSTOMER and ADMIN must not
  CONSTRAINT ck_app_user_branch CHECK (
    (user_role = 'STAFF' AND branch_id IS NOT NULL)
    OR (user_role <> 'STAFF' AND branch_id IS NULL)
  )
);

-- DDL – profile data of customers; exactly one APP_USER per customer (1:1 through UNIQUE user_id)
CREATE TABLE customer (
  customer_id  NUMBER(10)     CONSTRAINT pk_customer PRIMARY KEY,
  user_id      NUMBER(10)     NOT NULL CONSTRAINT uq_customer_user UNIQUE,
  full_name    VARCHAR2(100)  NOT NULL,
  phone        VARCHAR2(11)   NOT NULL
               CONSTRAINT ck_customer_phone CHECK (REGEXP_LIKE(phone, '^[0-9]{10,11}$')),
  address      VARCHAR2(250)  NOT NULL,
  city         VARCHAR2(50)   NOT NULL
);

-- DDL – one row per shipment; current_status is the latest status, the full history is in SHIPMENT_STATUS
CREATE TABLE shipment (
  shipment_id        NUMBER(10)     CONSTRAINT pk_shipment PRIMARY KEY,
  tracking_no        VARCHAR2(12)   NOT NULL
                     CONSTRAINT uq_shipment_tracking_no UNIQUE
                     CONSTRAINT ck_shipment_tracking_no CHECK (REGEXP_LIKE(tracking_no, '^CT[0-9]{10}$')),
  customer_id        NUMBER(10)     NOT NULL,
  origin_branch_id   NUMBER(10)     NOT NULL,
  dest_branch_id     NUMBER(10)     NOT NULL,
  receiver_name      VARCHAR2(100)  NOT NULL,
  receiver_phone     VARCHAR2(11)   NOT NULL
                     CONSTRAINT ck_shipment_receiver_phone CHECK (REGEXP_LIKE(receiver_phone, '^[0-9]{10,11}$')),
  receiver_address   VARCHAR2(250)  NOT NULL,
  receiver_city      VARCHAR2(50)   NOT NULL,
  weight_kg          NUMBER(7,2)    NOT NULL
                     CONSTRAINT ck_shipment_weight CHECK (weight_kg > 0),
  tariff_id          NUMBER(10)     NOT NULL,
  price              NUMBER(10,2)   NOT NULL
                     CONSTRAINT ck_shipment_price CHECK (price >= 0),
  current_status     VARCHAR2(20)   DEFAULT 'CREATED' NOT NULL
                     CONSTRAINT ck_shipment_status CHECK (current_status IN (
                       'CREATED', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED_AT_BRANCH',
                       'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED')),
  courier_id         NUMBER(10),
  created_at         DATE           DEFAULT SYSDATE NOT NULL,
  expected_delivery  DATE
);

-- ---------- [Türkay] SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST
-- DDL – create SHIPMENT_STATUS table to store timestamped status history of each shipment
CREATE TABLE shipment_status (
  status_id    NUMBER        NOT NULL,
  shipment_id  NUMBER        NOT NULL,
  status_code  VARCHAR2(30)  NOT NULL,
  branch_id    NUMBER,
  note         VARCHAR2(500),
  changed_by   NUMBER        NOT NULL,
  changed_at   TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_shipment_status PRIMARY KEY (status_id),
  CONSTRAINT chk_ss_status_code CHECK (
    status_code IN (
      'CREATED',
      'ACCEPTED',
      'IN_TRANSIT',
      'ARRIVED_AT_BRANCH',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'RETURNED'
    )
  )
);

-- DDL – create DELIVERY table to record final delivery details (at most one per shipment)
CREATE TABLE delivery (
  delivery_id       NUMBER         NOT NULL,
  shipment_id       NUMBER         NOT NULL,
  courier_id        NUMBER         NOT NULL,
  delivered_at      DATE           DEFAULT SYSDATE NOT NULL,
  received_by_name  VARCHAR2(100)  NOT NULL,
  CONSTRAINT pk_delivery PRIMARY KEY (delivery_id),
  CONSTRAINT uq_delivery_shipment UNIQUE (shipment_id)
);

-- DDL – create RETURN_REQUEST table to record return reasons (at most one per shipment)
CREATE TABLE return_request (
  return_id    NUMBER         NOT NULL,
  shipment_id  NUMBER         NOT NULL,
  reason       VARCHAR2(500)  NOT NULL,
  created_by   NUMBER         NOT NULL,
  created_at   DATE           DEFAULT SYSDATE NOT NULL,
  CONSTRAINT pk_return_request PRIMARY KEY (return_id),
  CONSTRAINT uq_return_shipment UNIQUE (shipment_id)
);


-- =====================================================================
-- 3. FOREIGN KEYS (ALTER TABLE ... ADD CONSTRAINT fk_...)
-- =====================================================================

-- ---------- [Hasan] fk for VEHICLE, COURIER
-- DDL – link each vehicle to the branch that owns it
ALTER TABLE vehicle
  ADD CONSTRAINT fk_vehicle_branch FOREIGN KEY (branch_id)
  REFERENCES branch (branch_id);

-- DDL – link each courier to the branch they work for
ALTER TABLE courier
  ADD CONSTRAINT fk_courier_branch FOREIGN KEY (branch_id)
  REFERENCES branch (branch_id);

-- DDL – optionally link a courier to a vehicle
ALTER TABLE courier
  ADD CONSTRAINT fk_courier_vehicle FOREIGN KEY (vehicle_id)
  REFERENCES vehicle (vehicle_id);

-- ---------- [Furkan] fk for APP_USER, CUSTOMER, SHIPMENT

-- DDL – a STAFF user belongs to a branch
ALTER TABLE app_user ADD CONSTRAINT fk_app_user_branch
  FOREIGN KEY (branch_id) REFERENCES branch (branch_id);

-- DDL – every customer profile points to its login account
ALTER TABLE customer ADD CONSTRAINT fk_customer_user
  FOREIGN KEY (user_id) REFERENCES app_user (user_id);

-- DDL – the customer who created the shipment
ALTER TABLE shipment ADD CONSTRAINT fk_shipment_customer
  FOREIGN KEY (customer_id) REFERENCES customer (customer_id);

-- DDL – branch where the shipment starts (chosen by the customer)
ALTER TABLE shipment ADD CONSTRAINT fk_shipment_origin_branch
  FOREIGN KEY (origin_branch_id) REFERENCES branch (branch_id);

-- DDL – branch in the receiver's city (two FKs to the same table)
ALTER TABLE shipment ADD CONSTRAINT fk_shipment_dest_branch
  FOREIGN KEY (dest_branch_id) REFERENCES branch (branch_id);

-- DDL – the tariff row that was used to calculate the price
ALTER TABLE shipment ADD CONSTRAINT fk_shipment_tariff
  FOREIGN KEY (tariff_id) REFERENCES tariff (tariff_id);

-- DDL – courier assigned by branch staff (nullable until assigned)
ALTER TABLE shipment ADD CONSTRAINT fk_shipment_courier
  FOREIGN KEY (courier_id) REFERENCES courier (courier_id);

-- ---------- [Türkay] fk for SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST (ON DELETE CASCADE)
-- DDL – link SHIPMENT_STATUS rows to their parent shipment (cascade delete when shipment is removed)
ALTER TABLE shipment_status
  ADD CONSTRAINT fk_ss_shipment FOREIGN KEY (shipment_id)
  REFERENCES shipment (shipment_id) ON DELETE CASCADE;

-- DDL – link SHIPMENT_STATUS to the branch where the status change occurred
ALTER TABLE shipment_status
  ADD CONSTRAINT fk_ss_branch FOREIGN KEY (branch_id)
  REFERENCES branch (branch_id);

-- DDL – link SHIPMENT_STATUS to the user who recorded the status change
ALTER TABLE shipment_status
  ADD CONSTRAINT fk_ss_changed_by FOREIGN KEY (changed_by)
  REFERENCES app_user (user_id);

-- DDL – link DELIVERY to its parent shipment (cascade delete when shipment is removed)
ALTER TABLE delivery
  ADD CONSTRAINT fk_del_shipment FOREIGN KEY (shipment_id)
  REFERENCES shipment (shipment_id) ON DELETE CASCADE;

-- DDL – link DELIVERY to the courier who completed the delivery
ALTER TABLE delivery
  ADD CONSTRAINT fk_del_courier FOREIGN KEY (courier_id)
  REFERENCES courier (courier_id);

-- DDL – link RETURN_REQUEST to its parent shipment (cascade delete when shipment is removed)
ALTER TABLE return_request
  ADD CONSTRAINT fk_ret_shipment FOREIGN KEY (shipment_id)
  REFERENCES shipment (shipment_id) ON DELETE CASCADE;

-- DDL – link RETURN_REQUEST to the user who created the return record
ALTER TABLE return_request
  ADD CONSTRAINT fk_ret_created_by FOREIGN KEY (created_by)
  REFERENCES app_user (user_id);


-- =====================================================================
-- 4. INDEXES
-- =====================================================================

-- ---------- [Hasan] indexes
-- DDL – index BRANCH.city to speed up destination branch lookups by receiver city
CREATE INDEX idx_branch_city ON branch (city);

-- DDL – index VEHICLE.branch_id to speed up branch vehicle listings
CREATE INDEX idx_vehicle_branch ON vehicle (branch_id);

-- DDL – index COURIER.branch_id to speed up branch courier listings
CREATE INDEX idx_courier_branch ON courier (branch_id);

-- DDL – index SHIPMENT.customer_id to speed up customer shipment listing
CREATE INDEX idx_shipment_customer ON shipment (customer_id);

-- DDL – index SHIPMENT.origin_branch_id to speed up branch shipment filtering
CREATE INDEX idx_shipment_origin_branch ON shipment (origin_branch_id);

-- DDL – index SHIPMENT.dest_branch_id to speed up destination branch shipment filtering
CREATE INDEX idx_shipment_dest_branch ON shipment (dest_branch_id);

-- DDL – index SHIPMENT.current_status to speed up status filtering and delayed shipment reports
CREATE INDEX idx_shipment_status ON shipment (current_status);

-- DDL – index SHIPMENT_STATUS.shipment_id to speed up tracking timeline queries
CREATE INDEX idx_ss_shipment ON shipment_status (shipment_id);
