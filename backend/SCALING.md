# SEEG — Scaling & performance design (target: 2000 concurrent users)

This document describes the capacity model, the configuration choices made in
the backend (.NET 8 + PostgreSQL 16) and the frontend (Next.js 15 + TanStack
Query) to support the target load, and the operational levers to adjust if
the load changes.

> Concurrency target: **2000 simultaneous authenticated users** during the
> "consult my bulletin" peak of every payday + month-end HR work.

## 1.  Capacity model

| Metric                              | Assumption | Source |
|-------------------------------------|------------|--------|
| Logged-in users                     | 2 000      | Requirement |
| Active users (<5 s page interaction)| 5 %        | UX rule of thumb |
| Avg API calls per active user / s   | 1.5        | 3 calls per page-load × 0.5 page/s |
| ⇒ Steady-state RPS                  | **150**    | 2 000 × 0.05 × 1.5 |
| Burst RPS (page reload storm)       | 600        | 2× safety margin × 2 (caches cold) |
| Avg query latency                   | 15 ms      | After indexes (see §3) |
| ⇒ Concurrent SQL ops at burst       | **9**      | 600 × 0.015 |

The bottleneck at this scale is **not raw CPU on the API box**, it is
**Postgres connections** and **N+1 chatter**.  We address both below.

## 2.  PostgreSQL & PgBouncer

* `seeg-pg-dev` (or production cluster) is sized for `max_connections = 200`.
* Application traffic does **not** hit Postgres directly — every connection
  goes through **PgBouncer in transaction-pooling mode** on port 6432.
* PgBouncer pool: `default_pool_size = 20` per database/user, `max_client_conn = 1000`.
* Two dedicated app users so we can split read/write and reason about pool math:
  | Pool       | Driver pool | PgBouncer pool | Postgres backends |
  |------------|-------------|----------------|-------------------|
  | `seeg_api` (RW) | 30 | 20 | 20 |
  | `seeg_api_ro`   | 70 | 20 | 20 |
* Total Postgres backends used by the API at any instant ≤ 40.  This leaves
  ample headroom inside `max_connections = 200` for reporting (`seeg_bi`),
  ETL (`seeg_etl_svc`), and ad-hoc DBA sessions.

### Npgsql tuning

The connection strings in [Seeg.Api/appsettings.json](backend/Seeg.Api/appsettings.json)
include:

* `Maximum Pool Size` per the table above
* `Minimum Pool Size` to keep warmed-up connections (avoid cold-start latency)
* `No Reset On Close=true` — required when fronted by PgBouncer txn-pooling
* `Multiplexing=false` — also required by PgBouncer txn-pooling
* `Timeout=10` (acquire) and `Command Timeout=30` to fail fast under contention

If the API is moved off PgBouncer (direct Postgres), set `No Reset On Close=false`
and consider enabling `Multiplexing=true`.

## 3.  Hot-path indexes

[sql/05_perf_indexes.sql](sql/05_perf_indexes.sql) adds the indexes used by every
endpoint hot path.  They are applied automatically by [backend/db/restore.sh](backend/db/restore.sh)
because they are appended to [backend/db/seed.sql](backend/db/seed.sql).

| Index                                  | Purpose / endpoint                    |
|----------------------------------------|---------------------------------------|
| `person_family_name_trgm` (GIN trgm)   | `GET /v1/employees?q=…` ILIKE search |
| `person_first_name_trgm`               | idem                                  |
| `employee_matricule_trgm`              | matricule fuzzy match                 |
| `assignment_active_idx` (partial)      | resolve active assignment per employee|
| `payslip_employee_period_idx`          | `/v1/employees/{id}/payslips`         |
| `payslip_line_payslip_section_idx`     | bulletin viewer (`v_payslip_pdf`)     |
| `period_year_idx`                      | `/v1/periods?year=…`                  |

Run `EXPLAIN ANALYZE` on the slow log (`log_min_duration_statement = 500`) to
check that these indexes are picked.

## 4.  ASP.NET Core middleware stack

`Program.cs` order matters:

1. `UseForwardedHeaders` — trust the LB's `X-Forwarded-*`
2. `UseSerilogRequestLogging` — structured JSON, fed into Loki/ELK
3. `UseResponseCompression` — Brotli + gzip on JSON/CSV (≈4× smaller payloads)
4. `UseCors`
5. `UseRateLimiter` — see §5
6. `UseAuthentication` / `UseAuthorization`
7. `UseOutputCache`

### Output cache policies

| Policy   | TTL   | Endpoints                       |
|----------|-------|---------------------------------|
| `periods`| 5 min | `GET /v1/periods` (rarely changes)|
| `lookup` | 15 min| Static lookups (CSP, IRPP brackets) |
| default  | 15 s  | Everything else **opted-in**    |

Output cache is keyed by URL + `Authorization` so multi-tenant safety is
preserved.  We do **not** cache HR-write endpoints or per-user payslip lists.

## 5.  Rate limiting

Defined globally in `Program.cs`:

| Bucket              | Capacity | Refill          | Scope            |
|---------------------|----------|-----------------|------------------|
| Authenticated user  | 240 tok  | 120 tok / min   | Per `sub` claim  |
| Anonymous (login)   | 60 tok   | 30 tok / min    | Per IP           |
| Named "pdf" policy  | 30 req   | fixed window 1m | PDF download/presign |

Rejection returns `429 Too Many Requests` with `Retry-After`.  This protects
the database and MinIO from runaway scripts or login-spam.

## 6.  Observability

* **Metrics:** the host process exposes the standard ASP.NET metrics over
  OTLP (`OTEL_EXPORTER_OTLP_ENDPOINT`).  Add a Prometheus scraper or push to
  Grafana/Tempo.
* **Logs:** Serilog → console (JSON) — pipe to your shipper (Loki/ELK).
* **Health:**
  * `GET /health/live` — process liveness (no deps)
  * `GET /health/ready` — readiness, includes Postgres reachability
* **Slow queries:** `log_min_duration_statement = 500` in `docker-compose.dev.yml`.

## 7.  Front-end performance

`frontend/next.config.mjs`:

* `output: 'standalone'` — small Docker image, fast cold start
* `compress: true`
* Long-lived `Cache-Control: immutable` for static assets
* `optimizePackageImports` for `lucide-react`, `@tanstack/react-query`, `zustand`
  — turns barrel imports into per-icon/per-hook imports (≈30 % JS bundle cut)

`frontend/src/app/providers.tsx`:

* `staleTime: 60 s`, `gcTime: 5 min` — long enough to dedupe across navigations
* `placeholderData: keepPreviousData` — paginated lists do not blank out
* `retry: 0 on 4xx` — no retry storm on auth failures

Recommended additional patterns (already in code where applicable):

* **Server Components** for read-mostly pages (employee detail header).
* **`<Link prefetch>`** on the dashboard cards (employees / periods).
* **List virtualization**: install [`@tanstack/react-virtual`](https://tanstack.com/virtual)
  before showing a 6 000-row period payslip table.
* **Suspense streaming** for the bulletin viewer so the header paints before
  the line items.

## 8.  Load test recipe

A starter k6 script lives at [`scripts/k6-2000-users.js`](scripts/k6-2000-users.js):

```bash
k6 run -u 2000 -d 5m \
  -e BASE=http://localhost:5000 \
  -e TOKEN=$JWT  scripts/k6-2000-users.js
```

The script mixes:

* 60 % `GET /v1/periods` (cached)
* 25 % `GET /v1/employees?q=…&page=…`
* 10 % `GET /v1/employees/{id}/payslips`
* 5 %  `GET /v1/payslips/{id}` (bulletin)

p95 latency target: `< 250 ms` end-to-end, `< 50 ms` for cached endpoints.

## 9.  When you outgrow this

| Symptom                     | First lever to pull                          |
|-----------------------------|----------------------------------------------|
| PgBouncer client-conn waits | Increase `default_pool_size` 20 → 40         |
| Postgres CPU > 80 %         | Move `seeg_bi` to a logical replica          |
| API CPU > 80 %              | Scale horizontally; the API is stateless     |
| MinIO bandwidth saturation  | Add a CDN in front (long-TTL presigned URLs) |
| 429s under normal traffic   | Raise the per-user token bucket              |
| Front-end TTFB > 500 ms     | Move dashboard to RSC + edge runtime         |
