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
-- TODO

-- ---------- [Hasan] TARIFF (LOCAL + DOMESTIC)
-- TODO

-- ---------- [Hasan] VEHICLE, COURIER
-- TODO

-- ---------- [Furkan] APP_USER (admin, staff, customers), CUSTOMER
-- TODO

-- ---------- [Furkan] SHIPMENT
-- TODO

-- ---------- [Türkay] SHIPMENT_STATUS, DELIVERY, RETURN_REQUEST
-- TODO


COMMIT;
