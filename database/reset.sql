-- =====================================================================
-- reset.sql
-- Run as the CARGOTRACK user. Drops ALL views, tables (including the
-- runtime SHIPMENT_ARCHIVE_<year> tables) and sequences of this schema,
-- so 01_schema.sql and 02_seed.sql can be run again on a clean schema.
-- Order after pulling a schema change: reset.sql -> 01_schema.sql -> 02_seed.sql
-- =====================================================================

BEGIN
  -- DDL – drop all views
  FOR v IN (SELECT view_name FROM user_views) LOOP
    EXECUTE IMMEDIATE 'DROP VIEW "' || v.view_name || '"';
  END LOOP;

  -- DDL – drop all tables (CASCADE CONSTRAINTS removes the foreign keys first)
  FOR t IN (SELECT table_name FROM user_tables) LOOP
    EXECUTE IMMEDIATE 'DROP TABLE "' || t.table_name || '" CASCADE CONSTRAINTS PURGE';
  END LOOP;

  -- DDL – drop all sequences
  FOR s IN (SELECT sequence_name FROM user_sequences) LOOP
    EXECUTE IMMEDIATE 'DROP SEQUENCE "' || s.sequence_name || '"';
  END LOOP;
END;
/
