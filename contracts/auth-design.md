# Authentication, Authorization & Connection Pooling

## 1. Authentication — JWT issued via the corporate IdP

```
┌──────────┐  1. /authorize        ┌─────────────┐
│ Browser  │ ────────────────────► │     IdP     │  (Keycloak / Entra ID / OIDC-compatible)
│ (Next.js)│ ◄──────auth_code──── │             │
└────┬─────┘                       └─────────────┘
     │ 2. POST /v1/auth/token  { code, redirect_uri }
     ▼
┌──────────┐  3. validates code w/ IdP        ┌──────────┐
│  C# API  │ ──────────────────────────────► │   IdP    │
│  Kestrel │ ◄── id_token + access_token ─── │ (back-ch)│
└────┬─────┘                                  └──────────┘
     │ 4. mints SEEG JWT (signed RS256)
     │    embeds: sub, email, roles[], employee_id?, exp 60min
     ▼
   Browser stores access_token in memory (NOT localStorage),
   refresh_token in HttpOnly + Secure + SameSite=Lax cookie.
```

### JWT claims (issued by the C# API)
```json
{
  "iss": "https://api.seeg.local",
  "aud": "seeg-frontend",
  "sub": "u_4f9c…",                 // stable user id from IdP
  "email": "user@seeg.ga",
  "name": "Eudes Ulrich BOUGNOMBO",
  "roles": ["paie", "manager"],     // resolved server-side
  "employee_id": 8141,              // null for non-employees (e.g. external HR consultant)
  "iat": 1746360000,
  "exp": 1746363600,                // 60 min
  "jti": "…"                        // for revocation list (Redis)
}
```

* **Algorithm:** RS256. Private key in vault, public JWKS at `/.well-known/jwks.json`.
* **Refresh:** rotating refresh tokens, 8 h TTL, stored in HttpOnly cookie.
* **Revocation:** `jti` blacklist in Redis (TTL = remaining `exp`). Logout adds to blacklist.
* **Why mint our own JWT instead of forwarding the IdP token?** Embeds resolved
  `roles` and `employee_id` so every downstream call is O(1) (no per-request IdP roundtrip).

### IdP requirements
- OIDC/OAuth2 with PKCE.
- Required scopes: `openid email profile groups`.
- Group → role mapping is configured in the C# API config (`appsettings.json`):
  ```json
  "RoleMapping": {
    "seeg-payroll-admins": "admin",
    "seeg-hr":             "hr",
    "seeg-paie":           "paie",
    "seeg-managers":       "manager",
    "seeg-employees":      "employee",
    "seeg-bi":             "bi"
  }
  ```

## 2. Authorization — RBAC matrix

| Role     | Scope                                                                 |
|----------|-----------------------------------------------------------------------|
| admin    | Everything. Includes user/role admin and replay of audit events.      |
| hr       | Read all employees + payslips. Edit hr.* (person, employee, bank).    |
| paie     | Read all payslips, edit `pay.period_input`, trigger engine recalc.    |
| manager  | Read employees & payslips for direct reports only (work-unit scoped). |
| employee | Read only own employee record + own payslips + own documents.         |
| bi       | Read access to `reporting` schema only (no PII through joins).        |

Authorization is enforced at **two layers**:

1. **API layer (C#)** — `[Authorize(Policy = "CanReadPayslip")]` attributes that
   evaluate the JWT claims + the requested resource (e.g. `payslip.employee_id == jwt.employee_id || jwt.roles ∩ {hr,paie,admin}`).
2. **DB layer** — separate Postgres login users per scope (see §4). The C# app
   selects the right pool based on the request type (read-only vs write vs engine).

> **Defence in depth.** If an API authz check is missed, the worst a `seeg_api_ro`
> connection can do is `SELECT` on non-`audit` tables. Privilege escalation
> requires both an API bug **and** a misconfigured DB user.

## 3. Frontend handling

- Tokens never touch `localStorage`.
- `access_token` lives in memory (Zustand store, cleared on tab close).
- `refresh_token` lives in an HttpOnly cookie set by the API on `/auth/token`.
- A silent refresh runs at `exp - 60s`; failure → redirect to IdP.
- TanStack Query `queryFn` injects `Authorization: Bearer …`.
- 401 → run refresh once, retry; if it still fails → redirect to login.

## 4. PostgreSQL roles & connection pooling

### Roles already created by [sql/02_roles_and_grants.sql](../sql/02_roles_and_grants.sql)

| Group role     | Scope                                                                  |
|----------------|------------------------------------------------------------------------|
| `seeg_app_ro`  | `SELECT` on core/hr/time_/pay/rules/legacy_compat/reporting (no audit) |
| `seeg_app_rw`  | CUD on `hr.*`, `time_.*`, `pay.period_input`, `pay.payment_batch`, `pay.payslip_document`. SELECT elsewhere. |
| `seeg_engine`  | Full CUD on `pay.*` and `rules.*`, SELECT on hr/core/time_              |
| `seeg_etl`     | Full CUD on every schema except `audit`                                |
| `seeg_reporter`| `SELECT` on `reporting` only                                           |

Login users (member of one group each):
`seeg_api`, `seeg_api_ro`, `seeg_engine_svc`, `seeg_etl_svc`, `seeg_bi`.

### Pooler topology

```
┌──────────────┐   ┌──────────────┐
│  C# API      │   │ Engine (C++) │
└──────┬───────┘   └──────┬───────┘
       │                   │
       │   transaction-mode pools
       ▼                   ▼
┌────────────────────────────────────┐
│        PgBouncer (one process)     │
│  ┌────────┐ ┌────────┐ ┌─────────┐ │
│  │seeg_api│ │seeg_api│ │seeg_eng…│ │
│  │_rw     │ │_ro     │ │ine_svc  │ │
│  │ pool=20│ │ pool=40│ │ pool= 8 │ │
│  └────────┘ └────────┘ └─────────┘ │
└──────────────┬─────────────────────┘
               ▼
        ┌────────────┐
        │ PostgreSQL │  max_connections = 200
        │     16     │  shared_buffers  = 25% RAM
        └────────────┘
```

Recommended `pgbouncer.ini` skeleton:
```ini
[databases]
seeg_rw     = host=pg port=5432 dbname=seeg user=seeg_api        pool_mode=transaction
seeg_ro     = host=pg port=5432 dbname=seeg user=seeg_api_ro     pool_mode=transaction
seeg_engine = host=pg port=5432 dbname=seeg user=seeg_engine_svc pool_mode=session
seeg_bi     = host=pg port=5432 dbname=seeg user=seeg_bi         pool_mode=transaction

[pgbouncer]
listen_port  = 6432
listen_addr  = 0.0.0.0
auth_type    = scram-sha-256
auth_file    = /etc/pgbouncer/userlist.txt
max_client_conn = 1000
default_pool_size = 20
reserve_pool_size = 5
server_idle_timeout = 600
query_wait_timeout = 30
```

### C# pool configuration (Npgsql)

`appsettings.json` (per environment, secrets injected from vault):
```jsonc
{
  "ConnectionStrings": {
    "Pg_RW":     "Host=pgbouncer;Port=6432;Database=seeg_rw;Username=seeg_api;Password=$(SEEG_API_PWD);Pooling=true;Maximum Pool Size=40;Minimum Pool Size=2;No Reset On Close=true",
    "Pg_RO":     "Host=pgbouncer;Port=6432;Database=seeg_ro;Username=seeg_api_ro;Password=$(SEEG_API_RO_PWD);Pooling=true;Maximum Pool Size=80;Minimum Pool Size=4;No Reset On Close=true"
  }
}
```

Heuristics:
- Use `Pg_RO` for every `GET` (read-only via `seeg_api_ro` Postgres login).
- Use `Pg_RW` for `POST/PUT/PATCH/DELETE` and any read inside a write transaction.
- Always set `No Reset On Close=true` when pooling through PgBouncer in
  transaction mode (Npgsql sends `DISCARD ALL` otherwise — fights PgBouncer).
- `statement_timeout=30s` is set on the role (in 02_roles_and_grants.sql),
  so individual queries cannot hold a slot indefinitely.

### Engine (C++) pool

The recalculation engine is long-running and needs prepared statements,
session-level temp tables, and `SET LOCAL` for batch tuning. So:

* Use **session-mode** pool (`seeg_engine`).
* Lower count (`pool_size=8`), each connection long-lived.
* Engine borrows one connection per worker thread for the duration of a
  period recalculation, then releases.

## 5. Audit trail

Every state-changing call writes a row to `audit.event_log` (table created in
[sql/03_audit_and_documents.sql](../sql/03_audit_and_documents.sql)):

```c#
await _audit.LogAsync(new AuditEvent {
    Action     = "EMPLOYEE_UPDATE",
    TargetKind = "employee",
    TargetId   = employeeId.ToString(),
    Diff       = JsonSerializer.SerializeToDocument(new { before, after }),
    RequestId  = HttpContext.TraceIdentifier
});
```

Read access is also logged for sensitive endpoints (employee detail with PII,
payslip download). The audit writer uses the same `seeg_api_rw` connection so
it participates in the surrounding transaction.

## 6. Open questions to confirm before sprint-1 freeze

1. **IdP product.** Keycloak self-hosted, or corporate Entra ID (Azure AD)?
   Both implement OIDC the same way; just changes the discovery URL and
   group-claim name. (Default in scaffold: Keycloak realm `seeg`.)
2. **Manager → reports relationship.** `hr.assignment` doesn't yet store the
   manager link. Options: (a) introduce `hr.assignment.reports_to_employee_id`,
   (b) derive from `work_unit` hierarchy. Pick before building the
   "manager sees own team" feature.
3. **PII export rights.** Should `bi` role really be allowed to see employee
   names in any reporting view, or do we hash/mask in `reporting` views?
   Recommended: mask by default; add a separate `seeg_bi_pii` role if
   names are needed for a specific report.
