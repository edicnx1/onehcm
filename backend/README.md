# SEEG Backend (C# / .NET 8)

Minimal API serving the OpenAPI v0 surface defined in [contracts/openapi.yaml](../contracts/openapi.yaml).
Designed for **2000 concurrent users** — see [SCALING.md](SCALING.md) for the
capacity model and the middleware/index choices that back it up.

## Stack

- **.NET 8** Minimal API + Kestrel
- **Npgsql** + **Dapper** (raw SQL — fits the read-heavy domain better than EF Core)
- **JWT bearer** (RS256) — see [contracts/auth-design.md](../contracts/auth-design.md)
- **Minio SDK** for the PDF object store
- **Serilog** for structured logs
- Built-in `RateLimiter` / `OutputCache` / `ResponseCompression` + AspNetCoreRateLimit

## 🚀 Comment Lancer le Backend (How to Run)

1. **Démarrer l'infrastructure Docker (Postgres, Minio) :**
   ```bash
   cd backend
   docker compose -f docker-compose.dev.yml up -d
   ```
2. **Restaurer la base de données de dev :**
   ```bash
   PG_TARGET=local PGHOST=localhost PGPORT=15432 ./db/restore.sh
   ```
3. **Lancer l'API :**
   ```bash
   cd Seeg.Api
   dotnet restore
   dotnet run
   ```
   L'API sera disponible sur `http://localhost:5000` et Swagger sur `http://localhost:5000/swagger`.

## Layout

```
backend/
├── README.md
├── SCALING.md                ← capacity model + perf design
├── docker-compose.dev.yml    ← postgres + pgbouncer + minio for local dev
├── db/
│   ├── make_seed_dump.py     ← regenerates the seed (read-only on prod DB)
│   ├── seed.sql              ← human-readable bundle (≈17 MB)
│   ├── seed.sql.gz           ← committed artefact (≈2.3 MB)
│   ├── SEED_MANIFEST.txt     ← row counts per table
│   ├── README.md             ← what is in the seed and why
│   └── restore.sh            ← drop+create the dev DB and load the seed
└── Seeg.Api/
    ├── Program.cs            ← composition root
    ├── Auth/
    ├── Endpoints/            ← one file per resource group
    ├── Models/Dtos.cs
    ├── Storage/MinioStorage.cs
    ├── appsettings.json
    └── Seeg.Api.csproj
```

## Quick start (zero dependency on the production DB)

```bash
cd backend

# 1) Bring up postgres + pgbouncer + minio
docker compose -f docker-compose.dev.yml up -d

# 2) Restore the bundled seed (~100 employees, 24 months of payroll)
PG_TARGET=local PG_HOST=localhost PG_PORT=5432 \
  ./db/restore.sh

# 3) Generate dev RSA keys for JWT signing
openssl genrsa -out jwt-private.pem 2048
openssl rsa -pubout -in jwt-private.pem -out jwt-public.pem
# Paste them into Seeg.Api/appsettings.Development.json under Jwt.PrivateKeyPem / PublicKeyPem

# 4) Run the API
cd Seeg.Api
dotnet restore
dotnet run
# → http://localhost:5000   Swagger at /swagger
```

The default `appsettings.json` connection strings target **PgBouncer** on
`localhost:6432` (which is what `docker-compose.dev.yml` exposes). If you
want to bypass PgBouncer for debugging, edit the strings to use port `5432`
**and** remove `No Reset On Close=true`.

## Build / Run / Stop / Clean

All commands assume the working directory is `backend/`.

### Build

```bash
# Restore + compile every project (Engine, EngineRunner, Api, Tests).
dotnet restore
dotnet build -c Release

# Build a single project.
dotnet build Seeg.Api/Seeg.Api.csproj          -c Release
dotnet build Seeg.Engine/Seeg.Engine.csproj    -c Release
dotnet build Seeg.EngineRunner/Seeg.EngineRunner.csproj -c Release

# Run the unit tests (29 tests covering the DSL + engine).
dotnet test  Seeg.Engine.Tests/Seeg.Engine.Tests.csproj -c Release
```

### Run the API

```bash
# Foreground (auto-restarts on file change).
dotnet watch --project Seeg.Api run

# Background, pinned port + environment.
ASPNETCORE_ENVIRONMENT=Development \
ASPNETCORE_URLS=http://localhost:5000 \
  dotnet run --project Seeg.Api -c Release --no-build
```

### Run the engine accuracy harness

```bash
# Replay every payslip of period 291 (March 2026) and compare to META4.
dotnet run --project Seeg.EngineRunner -c Release -- 291

# Limit to the first N employees, or focus on one.
dotnet run --project Seeg.EngineRunner -c Release -- 291 --limit 200
dotnet run --project Seeg.EngineRunner -c Release -- 291 --employee 5849

# Pure-engine run (ignore META4-captured intermediates).
dotnet run --project Seeg.EngineRunner -c Release -- 291 --no-inputs
```

### Containers — start / stop / status

```bash
# Start postgres + pgbouncer + minio in the background.
docker compose -f docker-compose.dev.yml up -d

# Watch container health + logs.
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs -f postgres
docker compose -f docker-compose.dev.yml logs -f minio

# Stop the stack but keep the volumes (data survives).
docker compose -f docker-compose.dev.yml stop

# Stop + remove containers, keep the volumes.
docker compose -f docker-compose.dev.yml down

# Stop + remove containers AND volumes (⚠ wipes the DB and the minio bucket).
docker compose -f docker-compose.dev.yml down -v
```

### Clean build artefacts

```bash
# Drop bin/ and obj/ from every project.
dotnet clean -c Release
dotnet clean -c Debug

# Hard reset (removes anything dotnet may have left behind).
find . -type d \( -name bin -o -name obj \) -prune -exec rm -rf {} +

# Remove the local NuGet HTTP cache for this repo only.
dotnet nuget locals http-cache --clear
```

### Re-generating the seed dump

Only needed when the schema or reference data changes. Reads from a live
`seeg-pg` (production source-of-truth, untouched):

```bash
PG_HOST=localhost PG_PORT=5432 PG_DB=seeg PG_USER=seeg PG_PWD=ChangeMe_2026 \
  python backend/db/make_seed_dump.py
```

Outputs `backend/db/seed.sql`, `seed.sql.gz`, and a manifest. Commit them.

## Endpoints implemented

| Verb | Path                          | RBAC / notes                        |
| ---- | ----------------------------- | ----------------------------------- |
| POST | `/v1/auth/token`              | anonymous (validates IdP code)      |
| GET  | `/v1/me`                      | any authenticated                   |
| GET  | `/v1/employees`               | any (employee sees self only)       |
| GET  | `/v1/employees/{id}`          | self OR `admin/hr/paie/manager`     |
| GET  | `/v1/employees/{id}/payslips` | self OR `admin/hr/paie`             |
| GET  | `/v1/periods`                 | cached 5 min, any authenticated     |
| GET  | `/v1/periods/{id}/payslips`   | `CanReadAllPayslips`                |
| GET  | `/v1/payslips/{id}`           | self OR `admin/hr/paie`             |
| GET  | `/v1/payslips/{id}/document`  | self OR `admin/hr/paie`, rate "pdf" |
| POST | `/v1/payslips/{id}/document`  | `CanManageDocuments`                |
| GET  | `/v1/documents/search`        | any authenticated                   |

## Health & observability

- `GET /health/live` — liveness (process is up, no deps)
- `GET /health/ready` — readiness (Postgres reachable)
- Serilog → JSON on stdout, ready for Loki/ELK
- OpenTelemetry: set `OTEL_EXPORTER_OTLP_ENDPOINT` to a collector

## Known TODOs (left as `// TODO:` in code)

- `AuthEndpoints.cs` — call the real IdP `/token` and `/userinfo`; map groups → roles
- `AddProblemDetails` for RFC-7807 error envelopes
- Audit-write helper that joins the request transaction

## Notification Mail Simulation

- la variable `IsEmailEnabled` est utilise pour activer/desactiver l'envoi des mails

## Commandes pour Runs les tests (Kevin)

# Chef de Secteur

- Pour executer uniquement les tests concernes - `dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj --filter "FullyQualifiedName~SectorHeadIntegrationTests|FullyQualifiedName~TimeIntegrationTests FullyQualifiedName~SirhWorkflowIntegrationTests"`

- Pour executer toute la suite API - `dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj`

# Chef de service/Gestionnaire Paie

- Pour les tests cibes Paie - `dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj --filter "FullyQualifiedName~PayrollManagerIntegrationTests|FullyQualifiedName~PaymentIntegrationTests"`

- Pour inclure aussi les calculs réels plus lourds/dépendants des données - `dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj --filter "FullyQualifiedName~PayrollManagerIntegrationTests|FullyQualifiedName~PaymentIntegrationTests|FullyQualifiedName~RealPayrollCalculationTests|FullyQualifiedName~MassPayrollCalculationTests"`

# Core RH

- Pour les tests du Core RH uniquement - `dotnet test Seeg.Api.Tests --filter "RhIntegrationTests"`

# Suite complète

Pour les tests Globaux (tout) - `dotnet test backend/Seeg.Api.Tests/Seeg.Api.Tests.csproj`
