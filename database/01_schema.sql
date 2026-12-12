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
-- TODO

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
-- TODO


-- =====================================================================
-- 3. FOREIGN KEYS (ALTER TABLE ... ADD CONSTRAINT fk_...)
-- =====================================================================

-- ---------- [Hasan] fk for VEHICLE, COURIER
-- TODO

-- ---------- [Furkan] fk for APP_USER, CUSTOMER, SHIPMENT
-- TODO

-- ---------- [Türkay] fk for SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST (ON DELETE CASCADE)
-- TODO


-- =====================================================================
-- 4. INDEXES
-- =====================================================================

-- ---------- [Hasan] indexes
-- TODO
