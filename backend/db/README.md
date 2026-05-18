# `backend/db/` — local-dev seed

This directory bundles a **read-only snapshot** of the production payroll
database, scoped to ~100 employees and the last 24 months of payslips.  It
exists so backend and frontend developers can run the full stack with no
access to the corporate Oracle/PostgreSQL servers.

## Files

| File                | Purpose                                                        |
|---------------------|----------------------------------------------------------------|
| `make_seed_dump.py` | Regenerator — reads from a live `seeg-pg`; writes the artefacts below |
| `seed.sql`          | Plain-SQL bundle: full DDL + reference data + employee subset (~17 MB) |
| `seed.sql.gz`       | The committed gzipped version (~2.3 MB)                        |
| `SEED_MANIFEST.txt` | Per-table row counts + cutoff date                             |
| `restore.sh`        | Drop & recreate a dev database, then load the seed             |
| `README.md`         | This file                                                      |

## What is in the seed?

* **Schema** — concatenation of `sql/01_schema.sql`…`sql/04_legacy_compat_views.sql`
* **Reference data** (full): `core.*`, `pay.period`, `pay.rubrique`, `rules.formula`
* **Employee subset** — 99 unique IDs, made of:
  * the 6 reference employees from `cnx2603.pdf` (8141, 5745, 5633, 5843, 5849, 5625)
  * the 94 employees with the most payslip rows in production
* **Payroll subset** — payslips & payslip-lines for the selected employees,
  restricted to `pay_date >= max(pay_date) - INTERVAL '24 months'`.
* **Sequence resets** so future writes don't collide with seeded ids
* **Performance indexes** from `sql/05_perf_indexes.sql`

The 6 reference bulletins are guaranteed to **byte-match** their net pay
against `cnx2603.pdf`; this is verified at the end of `restore.sh`.

## How to load it

```bash
# Option A — dedicated dev container (creates seeg-pg-dev on port 5432)
PG_TARGET=docker ./db/restore.sh

# Option B — a Postgres you already manage
PG_TARGET=local PG_HOST=localhost PG_PORT=5432 PG_USER=seeg \
  PGPASSWORD=ChangeMe_2026 ./db/restore.sh
```

Both modes will:

1. `DROP DATABASE … WITH (FORCE)` and recreate it
2. Drop legacy app roles to keep the GRANT statements idempotent
3. Apply `seed.sql.gz` (or `seed.sql` if present uncompressed)
4. Print a sanity-check row count

## How to regenerate it

Only needed when the schema or production reference data changes.

```bash
# from repo root, with .venv activated
python backend/db/make_seed_dump.py
```

The script reads from production via psycopg.  It **never writes** anything
to the source database.

> Tip: keep `seed.sql.gz` committed.  `seed.sql` itself is .gitignored —
> generate it on demand from the gzipped copy if you need to inspect it.
