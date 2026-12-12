# CargoTrack – Project Plan (read this first)

> This file is the single source of truth for the code structure and the way we work. AI assistants: read it fully before writing code. If a request conflicts with it, ask before deviating. Keep things simple.

## 0. Context

- Course project (CENG454 Database Applications), group of 3, built in a few days.
- A **web-based shipment tracking system** for a cargo company with several branches, on an **Oracle** database.
- Graders look at: DQL, DML and DDL written by the students, a working GUI, and whether every member can explain the SQL of his/her own module. **Every member must own some DDL, DML and DQL.**
- Members: **Furkan** (skeleton + auth + customer module), **Türkay** (branch module), **Hasan** (admin module).
- Changes compared to the proposal (mention them in the report): back end uses **NestJS instead of Express** (still plain SQL with `oracledb`); couriers are records and **do not log in** (branch staff update statuses for them); pricing uses a LOCAL/DOMESTIC zone (same city or different city) instead of a distance in km.

## 1. Hard rules

1. **All SQL is hand-written** and run with `node-oracledb` (`oracledb` package). NO ORM, NO query builder: no TypeORM, Prisma, Sequelize, Knex, MikroORM, `@nestjs/typeorm`.
2. **Always use bind variables** (`:name`) for user input. Exception: DDL, see section 9.
3. **Keep SQL visible.** Every SQL string lives in a `*.repository.ts` file with a comment above it: `// DQL – <one sentence>`, `// DML – ...` or `// DDL – ...`.
4. **Explain what you write.** After each feature, explain every SQL statement in plain language (what it does, why this JOIN / GROUP BY / subquery). The students must be able to explain it.
5. **Keep it simple.** No libraries beyond section 2 without asking. No payment, maps or notifications.
6. **One feature at a time:** SQL → repository → service → controller → React page. Stop after each feature so we can test it.
7. **Schema changes only through `database/` scripts.** Never change a table only in SQL Developer; edit `01_schema.sql` (and `02_seed.sql` if needed) and tell the others.

## 2. Tech stack

| Layer | Choice |
| --- | --- |
| Database | Oracle AI Database 26ai Free in Docker (service `FREEPDB1`, port 1521) |
| DB tool | Oracle SQL Developer (test every query here first) |
| Back end | Node.js + **NestJS** (TypeScript), port 3000, global prefix `/api` |
| DB driver | `oracledb` (Thin mode, no Oracle Client needed) |
| Auth | `bcrypt` + `@nestjs/jwt`; two small hand-written guards (JWT guard, roles guard); no Passport |
| Front end | React + Vite, **JavaScript** (not TypeScript), React Router, axios, Material UI, port 5173 |
| Tools | Git + GitHub, draw.io (ER diagram), Postman (API testing) |

Validation is done with simple manual checks in the services (no extra validation libraries).

If `bcrypt` fails to install (native build problems, mostly on Windows), use `bcryptjs` instead: same API, same hash format.

Run everything at the same time: Oracle (Docker), backend (`npm run start:dev` in `backend/`), frontend (`npm run dev` in `frontend/`). Vite proxies `/api` to `http://localhost:3000`.

Every member runs his own Oracle container locally. The databases stay in sync only through the scripts in `database/`: after pulling a schema change, run `reset.sql` → `01_schema.sql` → `02_seed.sql`.

## 3. Repository structure

```
cargotrack/
├── PLAN.md
├── WORK_GUIDE.md             (optional, may not exist yet) team guide in Turkish
├── README.md                 setup steps: Docker, DB user, .env, run commands
├── .gitignore                node_modules, .env, dist
├── docs/                     ER diagram (draw.io + PNG), report, slides
├── database/
│   ├── 00_create_user.sql    run once as SYSTEM in FREEPDB1: creates the app user and grants
│   ├── 01_schema.sql         sequences, tables, constraints (FKs via ALTER TABLE), indexes
│   ├── 02_seed.sql           branches, tariffs, users, couriers, vehicles, sample shipments
│   └── reset.sql             drops all objects (clean re-install)
├── backend/
│   ├── .env.example
│   └── src/
│       ├── main.ts, app.module.ts
│       ├── database/         database.module.ts, database.service.ts
│       ├── auth/             register, login, guards, @Roles decorator
│       ├── customer/         controller, service, repository  (also public /branches and /track)
│       ├── branch/           controller, service, repository
│       ├── admin/            controller, service, repository
│       └── common/           shared constants (status list, allowed transitions)
└── frontend/
    └── src/
        ├── api/client.js     axios instance with JWT header
        ├── auth/             AuthContext, ProtectedRoute (by role)
        ├── pages/            auth/, customer/, branch/, admin/
        └── components/       shared layout, tables, forms
```

## 4. Roles and work split

Roles: `CUSTOMER`, `STAFF` (branch staff, belongs to one branch), `ADMIN`. Couriers are records managed by admin and assigned by staff; they do not log in.

| Part | Owner | Features |
| --- | --- | --- |
| Skeleton (first, on `main`) | Furkan | Folder structure, `DatabaseService`, `/health`, auth (register/login/JWT/guards), React app with login and role-based layout. The skeleton already registers the empty `CustomerModule`, `BranchModule`, `AdminModule` in `app.module.ts` and placeholder routes for all three roles in `App.jsx`, so later work does not touch shared files. |
| Customer module | Furkan | List branches (for the form); create shipment with price from tariff; track by tracking number (timeline); list/filter own shipments; cancel shipment |
| Branch module | Türkay | Search shipments of own branch; update status (incl. accept, delivery and return); assign courier; list own couriers |
| Admin module | Hasan | Manage branches, couriers, vehicles; update tariffs; reports; create report views; archive old shipments; add indexes |

DDL ownership in `01_schema.sql` (each owner writes and explains these tables, sequences and constraints):

| Owner | Objects |
| --- | --- |
| Furkan | `APP_USER`, `CUSTOMER`, `SHIPMENT`, `seq_tracking_no` |
| Türkay | `SHIPMENT_STATUS`, `DELIVERY`, `RETURN_REQUEST` |
| Hasan | `BRANCH`, `VEHICLE`, `COURIER`, `TARIFF`, the indexes |

Each module owner writes the SQL (repository), endpoints and React pages of his module. Shared work: ER diagram, `02_seed.sql`, testing, report, presentation.

## 5. Database design (Oracle)

Use **sequences** for IDs (`seq_<table>`) and `seq_tracking_no` for tracking numbers. Use `CHAR(1)` `'Y'/'N'` for flags. Avoid reserved words as column names (hence `user_role`, `tariff_zone`, `status_code`).

`01_schema.sql` order: sequences → `CREATE TABLE` (PK, UNIQUE, CHECK, NOT NULL inside the table) → foreign keys added at the end with `ALTER TABLE ... ADD CONSTRAINT fk_... FOREIGN KEY ...` (this avoids table-order problems and shows `ALTER`) → indexes.

**Statuses:** `CREATED`, `ACCEPTED`, `IN_TRANSIT`, `ARRIVED_AT_BRANCH`, `OUT_FOR_DELIVERY`, `DELIVERED`, `RETURNED`.

| Table | Columns |
| --- | --- |
| `BRANCH` | `branch_id` PK, `branch_name` UNIQUE, `city`, `address`, `phone` |
| `APP_USER` | `user_id` PK, `email` UNIQUE, `password_hash`, `user_role` CHECK IN (`CUSTOMER`,`STAFF`,`ADMIN`), `branch_id` FK→BRANCH (only STAFF, else NULL), `created_at` DEFAULT SYSDATE |
| `CUSTOMER` | `customer_id` PK, `user_id` FK→APP_USER UNIQUE, `full_name`, `phone` (REGEXP_LIKE check: 10–11 digits), `address`, `city` |
| `VEHICLE` | `vehicle_id` PK, `plate_no` UNIQUE, `vehicle_type` CHECK IN (`VAN`,`TRUCK`,`MOTORCYCLE`), `branch_id` FK→BRANCH |
| `COURIER` | `courier_id` PK, `full_name`, `phone`, `branch_id` FK→BRANCH, `vehicle_id` FK→VEHICLE (nullable), `is_active` CHAR(1) DEFAULT `'Y'` |
| `TARIFF` | `tariff_id` PK, `tariff_zone` CHECK IN (`LOCAL`,`DOMESTIC`), `weight_min_kg`, `weight_max_kg`, `price`; UNIQUE(`tariff_zone`,`weight_min_kg`); CHECK `weight_max_kg > weight_min_kg` |
| `SHIPMENT` | `shipment_id` PK, `tracking_no` UNIQUE CHECK REGEXP_LIKE `^CT[0-9]{10}$`, `customer_id` FK, `origin_branch_id` FK→BRANCH, `dest_branch_id` FK→BRANCH, `receiver_name`, `receiver_phone`, `receiver_address`, `receiver_city`, `weight_kg` CHECK > 0, `tariff_id` FK, `price`, `current_status` CHECK IN (statuses) DEFAULT `'CREATED'`, `courier_id` FK→COURIER (nullable), `created_at` DEFAULT SYSDATE, `expected_delivery` DATE |
| `SHIPMENT_STATUS` | `status_id` PK, `shipment_id` FK→SHIPMENT ON DELETE CASCADE, `status_code` CHECK IN (statuses), `branch_id` FK→BRANCH (nullable), `note`, `changed_by` FK→APP_USER, `changed_at` TIMESTAMP DEFAULT SYSTIMESTAMP |
| `DELIVERY` | `delivery_id` PK, `shipment_id` FK→SHIPMENT UNIQUE ON DELETE CASCADE, `courier_id` FK→COURIER, `delivered_at` DATE DEFAULT SYSDATE, `received_by_name` |
| `RETURN_REQUEST` | `return_id` PK, `shipment_id` FK→SHIPMENT UNIQUE ON DELETE CASCADE, `reason` NOT NULL, `created_by` FK→APP_USER, `created_at` DATE DEFAULT SYSDATE |

`SHIPMENT_ARCHIVE_<year>` tables are created at runtime by the admin (DDL feature), not in `01_schema.sql`.

Relations: a CUSTOMER has many SHIPMENTs; a SHIPMENT has many SHIPMENT_STATUS rows (its history), at most one DELIVERY and at most one RETURN_REQUEST; a SHIPMENT has an origin and a destination BRANCH; a COURIER belongs to a BRANCH and may use a VEHICLE.

Business rules:
- **Branches of a shipment:** the customer picks the **origin branch** from a dropdown (`GET /branches`). The **destination branch** is the branch in `receiver_city` (the receiver city dropdown only lists cities that have a branch; if a city has several branches, take the one with the smallest `branch_id`).
- **Tariff lookup:** zone is `LOCAL` if origin branch city = destination branch city, else `DOMESTIC`. Price = the `TARIFF` row for that zone where `weight_min_kg < :weight AND :weight <= weight_max_kg` (ranges do not overlap; the first range starts at 0). If no row is found, return error "weight out of tariff range". `expected_delivery` = today + 1 day (LOCAL) or + 3 days (DOMESTIC).
- **Create shipment (one transaction):** INSERT SHIPMENT with `tracking_no = 'CT' || LPAD(seq_tracking_no.NEXTVAL, 10, '0')` (`RETURNING shipment_id, tracking_no INTO ...`), then INSERT the first SHIPMENT_STATUS row `CREATED`.
- **Staff's own branch:** a shipment belongs to a staff member's branch if `origin_branch_id = :branchId OR dest_branch_id = :branchId`. Staff can only see and change these shipments. The new SHIPMENT_STATUS row gets `branch_id = :branchId` (from the JWT).
- **Update status (one transaction):** INSERT a SHIPMENT_STATUS row + UPDATE `shipment.current_status`; for `DELIVERED` also INSERT DELIVERY (needs an assigned courier and `receivedByName`); for `RETURNED` also INSERT RETURN_REQUEST (reason = `note`, required). COMMIT on success, ROLLBACK on error.
- **Allowed flow:** CREATED → ACCEPTED → IN_TRANSIT → ARRIVED_AT_BRANCH → OUT_FOR_DELIVERY → DELIVERED. `RETURNED` is allowed from ARRIVED_AT_BRANCH or OUT_FOR_DELIVERY. Check this in the service (transition map in `common/`).
- **Cancel:** a customer can DELETE his/her own shipment only while `current_status = 'CREATED'` (status rows are removed by the cascade).
- **Delayed shipment:** `expected_delivery < TRUNC(SYSDATE) AND current_status NOT IN ('DELIVERED','RETURNED')`.
- **Users in the seed:** STAFF and ADMIN users exist only in `02_seed.sql` (register creates customers only). The seed contains real bcrypt hashes; all demo users use the password `Test123!`. Generate the hash once in `backend/` with `node -e "console.log(require('bcrypt').hashSync('Test123!', 10))"` (if the quotes cause trouble on Windows, put the code in a small `hash.js` file and run it with `node hash.js`) and paste it into the seed.
- **Seed data must be rich enough to test every module without the others:** 3–4 branches in different cities, tariffs for both zones, 1 admin, 1 staff per branch, 2–3 customers, couriers and vehicles per branch, ~15 shipments in all statuses (some delayed, some delivered with DELIVERY rows, one returned, some from last year for the archive feature).

## 6. SQL features to demonstrate

| Category | Where |
| --- | --- |
| DDL | `01_schema.sql` (sequences, tables, constraints, REGEXP_LIKE checks, `ALTER TABLE ... ADD CONSTRAINT`, indexes); admin actions: `CREATE OR REPLACE VIEW`, `DROP VIEW`, `CREATE TABLE shipment_archive_<year> AS SELECT ...`, `CREATE INDEX` |
| DML | INSERT, UPDATE, DELETE, **MERGE** (tariff upsert), transactions (COMMIT / ROLLBACK) |
| DQL | JOINs (tracking timeline), GROUP BY / HAVING (reports), subquery, outer join, `TRUNC`, `TO_CHAR`, `UPPER`/`LIKE` search, sorting, `FETCH FIRST` |

Who demonstrates what (minimum):

| Owner | DQL highlights | DML highlights |
| --- | --- | --- |
| Furkan | Timeline JOIN (shipment + status + branch); own shipments with filters (`TRUNC`, `TO_CHAR`) and a **scalar subquery** for the last status time; tariff lookup | INSERT user+customer, INSERT shipment+status in a transaction, DELETE (cancel) |
| Türkay | Branch search with `UPPER/LIKE`, `ORDER BY`, `FETCH FIRST`; couriers with **LEFT OUTER JOIN** to vehicle | Status update transaction (INSERT + UPDATE, + DELIVERY / RETURN_REQUEST), UPDATE courier assignment |
| Hasan | Reports with GROUP BY / HAVING, **LEFT OUTER JOIN** (branches with 0 shipments), a subquery (e.g. couriers above the average delivery count) | CRUD INSERT/UPDATE/DELETE, **MERGE** tariffs, archive INSERT/DELETE |

MERGE example for tariffs:

```sql
MERGE INTO tariff t
USING (SELECT :zone AS tariff_zone, :wmin AS weight_min_kg, :wmax AS weight_max_kg, :price AS price FROM dual) s
ON (t.tariff_zone = s.tariff_zone AND t.weight_min_kg = s.weight_min_kg)
WHEN MATCHED THEN UPDATE SET t.weight_max_kg = s.weight_max_kg, t.price = s.price
WHEN NOT MATCHED THEN INSERT (tariff_id, tariff_zone, weight_min_kg, weight_max_kg, price)
  VALUES (seq_tariff.NEXTVAL, s.tariff_zone, s.weight_min_kg, s.weight_max_kg, s.price)
```

Reports (admin): shipments per branch per day; delayed shipments; courier performance (deliveries and average delivery time = `AVG(d.delivered_at - s.created_at)` in days); monthly revenue (`TO_CHAR(created_at,'YYYY-MM')`).

**Archive (admin, `POST /admin/ddl/archive`, body `{ year }`):**
1. DDL: `CREATE TABLE shipment_archive_<year> AS SELECT * FROM shipment WHERE 1 = 0` (only if it does not exist yet; check `user_tables`).
2. DML in a transaction: `INSERT INTO shipment_archive_<year> SELECT * FROM shipment WHERE current_status = 'DELIVERED' AND EXTRACT(YEAR FROM created_at) = :year`, then `DELETE` the same rows from `shipment` (status, delivery and return rows go with the cascade). COMMIT.
3. Return the number of archived rows.

Known limitation: archiving deletes the status history together with the shipment (cascade), so archived shipments are no longer found by `/track`. Do not change this.

## 7. API

Base URL `/api`, JSON in and out, protected routes need `Authorization: Bearer <jwt>`. JWT payload: `{ sub: userId, role, branchId }`. Errors: `{ statusCode, message }`.

| Method & path | Role | Purpose |
| --- | --- | --- |
| `GET /health` | public | Runs `SELECT 1 FROM dual` to check the DB connection |
| `POST /auth/register` | public | Register a customer (APP_USER + CUSTOMER, one transaction) |
| `POST /auth/login` | public | Returns `{ accessToken, user: { id, email, role, branchId } }` |
| `GET /branches` | public | `{ branchId, branchName, city }` list for dropdowns |
| `GET /track/:trackingNo` | public | Tracking no, origin/destination city, current status, expected delivery + status timeline. **No receiver name/phone/address, no price.** |
| `POST /shipments` | CUSTOMER | Body `{ originBranchId, receiverName, receiverPhone, receiverAddress, receiverCity, weightKg }`; returns `{ shipmentId, trackingNo, price, expectedDelivery }` |
| `GET /shipments/my?status=&from=&to=` | CUSTOMER | Own shipments with filters |
| `DELETE /shipments/:id` | CUSTOMER | Cancel (only own and only if `CREATED`) |
| `GET /branch/shipments?q=&status=` | STAFF | Search shipments of own branch (q = tracking no or receiver name) |
| `PATCH /branch/shipments/:id/status` | STAFF | Body `{ status, note, receivedByName? }` |
| `PATCH /branch/shipments/:id/courier` | STAFF | Body `{ courierId }` (active courier of own branch) |
| `GET /branch/couriers` | STAFF | Couriers of own branch (with vehicle plate) |
| `GET/POST/PUT/DELETE /admin/branches`, `/admin/couriers`, `/admin/vehicles` | ADMIN | CRUD |
| `GET /admin/tariffs`, `PUT /admin/tariffs` | ADMIN | List; upsert with MERGE |
| `GET /admin/reports/shipments-per-branch`, `/delayed`, `/courier-performance`, `/monthly-revenue` | ADMIN | Reports |
| `POST /admin/ddl/report-view`, `DELETE /admin/ddl/report-view/:name` | ADMIN | Create / drop a report view (names from a whitelist) |
| `POST /admin/ddl/archive` | ADMIN | Body `{ year }`: archive delivered shipments of that year (section 6) |
| `POST /admin/ddl/index` | ADMIN | Create a predefined index (names from a whitelist) |

## 8. Code conventions

**Back end**
- One Nest module per area. `controller` = HTTP only, `service` = rules and transactions, `repository` = SQL only.
- `DatabaseService` creates one connection pool at startup and exposes `execute(sql, binds, options)` for single statements and `withTransaction(async (conn) => ...)` for multi-statement work (commit on success, rollback on error, always close the connection in `finally`).
- Set `oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT`. Oracle returns column names in UPPERCASE: map rows to camelCase in the repository.
- Protect routes with `@Roles('ADMIN')` and the roles guard. Staff queries must always filter by the branch in the JWT.
- Map Oracle errors to friendly messages in the service (e.g. ORA-00001 unique → 409 "already exists", ORA-02292 child record found → 409 "in use").
- Config in `.env` (`DB_USER`, `DB_PASSWORD`, `DB_CONNECT_STRING=localhost:1521/FREEPDB1`, `JWT_SECRET`). Never commit `.env`; commit `.env.example`.
- Call `app.enableCors()` in `main.ts` as a fallback in case the Vite proxy is not used.

**Front end**
- One axios instance in `api/client.js` (baseURL `/api`, adds the JWT header, goes to login on 401).
- `ProtectedRoute` for role-based pages. Pages per role under `pages/`.
- While an endpoint is not ready, use a small local mock that returns the shape from section 7.

## 9. Oracle gotchas

- No `LIMIT`: use `FETCH FIRST :n ROWS ONLY`.
- Types: `VARCHAR2`, `NUMBER`, `DATE`, `TIMESTAMP`. An empty string `''` is stored as `NULL`.
- Bind variables use `:name`. **Bind variables are NOT allowed in DDL** (error ORA-01027): for views, archive tables and indexes, build the statement only from validated values (a whitelist of names, `parseInt` for the year, e.g. 2000–2100).
- DDL commits implicitly and cannot be rolled back.
- Creating an object that already exists fails with **ORA-00955**: check `user_views` / `user_tables` / `user_indexes` first or catch the error and return "already exists".
- Get a generated ID: `INSERT ... RETURNING shipment_id INTO :id` with `{ id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } }`.
- Case-insensitive search: `UPPER(col) LIKE UPPER(:q)` (add `%` in the service: `'%' + q + '%'`).
- `autoCommit` is off by default: use `autoCommit: true` for single statements, `withTransaction` for several.
- Dates from the front end come as `'YYYY-MM-DD'`: use `TO_DATE(:from, 'YYYY-MM-DD')`.
- The app user (`00_create_user.sql`) needs `CREATE SESSION, CREATE TABLE, CREATE VIEW, CREATE SEQUENCE` and quota on `USERS`, otherwise the admin DDL actions fail.

## 10. Git workflow

- Branches: `main` and one branch per person: `feat/<name>-<topic>` (`feat/furkan-customer`, `feat/turkay-branch`, `feat/hasan-admin`).
- The skeleton is committed directly to `main` by Furkan. Before the skeleton is finished, Türkay and Hasan only commit their own section of `01_schema.sql` / `02_seed.sql` (small, separate sections). After that, everybody works on his own branch.
- Merge into `main` **often** (every time a feature works), not once at the end:
  ```
  git checkout main && git pull
  git checkout feat/<branch> && git merge main      # fix conflicts here, then run the app
  git checkout main && git merge feat/<branch> && git push
  git checkout feat/<branch>
  ```
- Before merging into `main`, the backend and frontend must both start and your feature must work. `main` must always run.
- Do not edit someone else's module files. Shared files (`app.module.ts`, `App.jsx`, `01_schema.sql`, `02_seed.sql`, `common/`): tell the others first and keep the change small.
- Never force-push. Never commit `.env` or `node_modules`. Small commits with clear messages.

## 11. Build order

1. Folder structure, `README.md`, `.gitignore`, `.env.example`. *(Furkan)*
2. `database/00_create_user.sql`, `01_schema.sql`, `02_seed.sql`, `reset.sql` (from section 5). *(each owner writes his DDL section; seed shared, coordinated by Türkay)*
3. NestJS backend with `DatabaseService` and `GET /api/health`. *(Furkan)*
4. React + Vite app with the Vite proxy, calling `/api/health` on a test page. *(Furkan)*
5. Auth: register, login, JWT, guards; login page and role-based layout; empty modules and routes for all roles. *(Furkan)*
   - Meanwhile Türkay and Hasan write and test all SQL of their modules in SQL Developer on the seed data.
6. Customer, branch and admin modules in parallel, feature by feature (section 4).
7. End-to-end test, ER diagram final version, report, presentation.

## 12. If time runs short

Must have: auth, create shipment, tracking timeline, status update transaction, courier assignment, tariff MERGE, at least 2 reports, one report view and the archive (DDL).

Cut first: vehicle screens, monthly-revenue report, index endpoint, date filters, UI polish.

Never cut the SQL features each member owns in section 6.
