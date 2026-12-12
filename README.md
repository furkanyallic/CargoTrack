# CargoTrack

Web-based shipment tracking system for a cargo company with several branches.
CENG454 Database Applications – course project.

> **Read [PLAN.md](PLAN.md) first.** It is the single source of truth for the structure, rules and work split.

## Team

| Member | Module | Branch |
| --- | --- | --- |
| Furkan | Skeleton + auth + customer module | `feat/furkan-customer` |
| Türkay | Branch module | `feat/turkay-branch` |
| Hasan | Admin module | `feat/hasan-admin` |

## Tech stack

Oracle AI Database 26ai Free (Docker) · NestJS + `oracledb` (hand-written SQL, no ORM) · React + Vite + Material UI

## Folder structure

```
database/   SQL scripts (user, schema, seed, reset)
backend/    NestJS API (port 3000, prefix /api)
frontend/   React + Vite app (port 5173, proxies /api to the backend)
docs/       ER diagram, report, slides
```

## Setup

### 1. Oracle in Docker

```bash
docker run -d --name oracle-free -p 1521:1521 -e ORACLE_PWD=<system_password> container-registry.oracle.com/database/free:latest
```

Wait until `docker logs -f oracle-free` shows `DATABASE IS READY TO USE!`.

### 2. Database user and schema

In SQL Developer:

1. Connect as `SYSTEM` to `localhost:1521/FREEPDB1` and run `database/00_create_user.sql` (once).
2. Connect as `cargotrack` / `cargotrack` to `localhost:1521/FREEPDB1` and run, in order:
   `database/reset.sql` → `database/01_schema.sql` → `database/02_seed.sql`.

After pulling a schema change, run these three scripts again.

### 3. Backend

```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run start:dev         # http://localhost:3000/api/health
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Demo users (from the seed) all use the password `Test123!`.

## Git workflow (short)

```bash
git checkout main && git pull
git checkout feat/<branch> && git merge main      # fix conflicts here, run the app
git checkout main && git merge feat/<branch> && git push
git checkout feat/<branch>
```

`main` must always run. Never force-push, never commit `.env` or `node_modules`. Details: PLAN.md section 10.
