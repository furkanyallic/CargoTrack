-- =====================================================================
-- 00_create_user.sql
-- Run ONCE as SYSTEM, connected to the FREEPDB1 pluggable database.
-- Creates the application user and gives it the privileges it needs
-- (the admin DDL features need CREATE TABLE / CREATE VIEW).
-- =====================================================================

-- DDL – create the application schema/user
CREATE USER cargotrack IDENTIFIED BY cargotrack
  DEFAULT TABLESPACE users
  QUOTA UNLIMITED ON users;

-- DDL – privileges needed by the app (login, tables, views, sequences)
GRANT CREATE SESSION, CREATE TABLE, CREATE VIEW, CREATE SEQUENCE TO cargotrack;
