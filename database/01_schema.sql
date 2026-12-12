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
-- TODO

-- ---------- [Türkay] seq_shipment_status, seq_delivery, seq_return_request
-- DDL – create sequence for SHIPMENT_STATUS primary keys
CREATE SEQUENCE seq_shipment_status START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for DELIVERY primary keys
CREATE SEQUENCE seq_delivery START WITH 1 INCREMENT BY 1 NOCACHE;

-- DDL – create sequence for RETURN_REQUEST primary keys
CREATE SEQUENCE seq_return_request START WITH 1 INCREMENT BY 1 NOCACHE;

-- ---------- [Hasan] seq_branch, seq_vehicle, seq_courier, seq_tariff
-- TODO


-- =====================================================================
-- 2. TABLES
-- =====================================================================

-- ---------- [Hasan] BRANCH, VEHICLE, COURIER, TARIFF
-- TODO

-- ---------- [Furkan] APP_USER, CUSTOMER, SHIPMENT
-- TODO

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
-- TODO

-- ---------- [Furkan] fk for APP_USER, CUSTOMER, SHIPMENT
-- TODO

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
-- TODO
