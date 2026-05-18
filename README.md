# cnx40onepaie — Clean SEEG payroll repository

This repository is the consolidated, production-track snapshot of the SEEG
payroll modernisation programme. It contains everything needed to **build,
run, test and deploy the new payroll stack** — and nothing else.

The historical migration tooling (Oracle dump extraction, Oracle/PostgreSQL
parallel-run scripts, Meta4 ETL) lives in a separate `migration-kit/` folder
outside of this repo and is **not** included here.

## Top-level layout

```text
cnx40onepaie/
├── backend/      ← C# / .NET 8 minimal API + DSL engine + tests
├── frontend/     ← Next.js 15 App Router (React 19, TanStack, Zustand)
├── sql/          ← canonical PostgreSQL schema, roles, indexes, formulas
├── contracts/    ← OpenAPI v0 + auth design
├── docs/         ← engine + DSL design notes
├── etl/          ← formula-mining utilities (bootstrap, mine, replay)
├── scripts/      ← operational scripts (k6 load test, …)
├── mendzim.sln   ← Visual Studio solution
├── RAPPORT_MOTEUR_PAIE_EXEC.md   ← executive report (FR, canonical)
├── SEEG_DB_REPORT.md             ← database audit report (EN)
└── SEEG_NEW_ARCHITECTURE.md      ← target architecture (EN)
```

Every `<file>.md` ships with a French companion `<file>_fr.md`.

## Where to start

| You are…                         | Open                                                           |
| -------------------------------- | -------------------------------------------------------------- |
| A backend developer              | [backend/README.md](backend/README.md)                         |
| A frontend developer             | [frontend/README.md](frontend/README.md)                       |
| A DBA / data engineer            | [SEEG_DB_REPORT.md](SEEG_DB_REPORT.md), [sql/](sql/)           |
| Reading the architecture         | [SEEG_NEW_ARCHITECTURE.md](SEEG_NEW_ARCHITECTURE.md)           |
| Reading the engine design        | [docs/ENGINE_DESIGN.md](docs/ENGINE_DESIGN.md)                 |
| Reading the DSL grammar          | [docs/DSL_GRAMMAR.md](docs/DSL_GRAMMAR.md)                     |
| Configuring auth & RBAC          | [contracts/auth-design.md](contracts/auth-design.md)           |
| Reviewing the engine accuracy    | [RAPPORT_MOTEUR_PAIE_EXEC.md](RAPPORT_MOTEUR_PAIE_EXEC.md)     |
| Sizing for 2000 concurrent users | [backend/SCALING.md](backend/SCALING.md)                       |

## 🚀 Comment Lancer le Projet (How to Run)

Pour démarrer l'ensemble du projet (Base de données, Backend et Frontend) en local :

```bash
# 1. Démarrer l'infrastructure (Postgres + PgBouncer + Minio)
cd backend
docker-compose -f docker-compose.dev.yml up -d

# 2. Restaurer les données de test (Seed)
PG_TARGET=local PGHOST=localhost PGPORT=15432 ./db/restore.sh

# 3. Lancer le Backend (.NET 8)
dotnet run --project Seeg.Api
# Le backend sera accessible sur http://localhost:5000 (Swagger: /swagger)

# 4. Lancer le Frontend (Next.js 15) - dans un nouveau terminal
cd ../frontend
pnpm install
pnpm dev
# Le frontend sera accessible sur http://localhost:3000
```

---

## Quick start (local dev)

Les commandes ci-dessous incluent également l'application des scripts SQL au besoin.

```bash
# 1. Bring up Postgres + PgBouncer + Minio
cd backend
docker-compose -f docker-compose.dev.yml up -d

# 2. Restore the bundled seed (~100 employees, 24 months of payroll)
PG_TARGET=local PGHOST=localhost PGPORT=15432 ./db/restore.sh

# 3. Apply the SQL bundles in order (schemas, roles, perf, engine, formulas)
psql "$PG_DSN" -f ../sql/01_schema.sql
psql "$PG_DSN" -f ../sql/02_roles_and_grants.sql
psql "$PG_DSN" -f ../sql/03_audit_and_documents.sql
psql "$PG_DSN" -f ../sql/04_legacy_compat_views.sql
psql "$PG_DSN" -f ../sql/05_perf_indexes.sql
psql "$PG_DSN" -f ../sql/06_engine.sql
psql "$PG_DSN" -f ../sql/07_baseline_formulas.sql
psql "$PG_DSN" -f ../sql/08_diagram_alignment.sql
psql "$PG_DSN" -f ../sql/09_system_notifications.sql

# 4. Run the API + the front-end
dotnet run --project Seeg.Api
( cd ../frontend && pnpm install && pnpm dev )
```

## Build / test / clean

See the per-project READMEs:

* [backend/README.md](backend/README.md#build--run--stop--clean)
* [frontend/README.md](frontend/README.md#build--run--stop--clean)
* [backend/db/README.md](backend/db/README.md)

## What lives outside this repo

* `migration-kit/` — Oracle import + Meta4 → PostgreSQL ETL. One-shot tooling.
* `seeg-migration-kit.tar.gz` — distributable archive of the migration kit.
* Source dumps (`*.dmp`, `*.rar`, `dbdump.sql`) and reference PDFs — stored
  in the secure share, not in version control.
