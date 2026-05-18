# SEEG Backend (C# / .NET 8)

API minimale exposant la surface OpenAPI v0 définie dans
[contracts/openapi.yaml](../contracts/openapi.yaml). Conçu pour
**2000 utilisateurs simultanés** — voir [SCALING_fr.md](SCALING_fr.md)
pour le modèle de capacité et les choix de middleware/index.

## Stack

* **.NET 8** Minimal API + Kestrel
* **Npgsql** + **Dapper** (SQL brut — adapté au domaine majoritairement en lecture)
* **JWT bearer** (RS256) — voir [contracts/auth-design_fr.md](../contracts/auth-design_fr.md)
* **Minio SDK** pour l'object store des PDF
* **Serilog** pour les logs structurés
* `RateLimiter` / `OutputCache` / `ResponseCompression` natifs + AspNetCoreRateLimit

## Arborescence

```
backend/
├── README.md / README_fr.md
├── SCALING.md / SCALING_fr.md   ← modèle de capacité + design perf
├── docker-compose.dev.yml       ← postgres + pgbouncer + minio pour le dev local
├── db/
│   ├── make_seed_dump.py        ← régénère la seed (lecture seule sur la prod)
│   ├── seed.sql                 ← bundle lisible (≈17 Mo)
│   ├── seed.sql.gz              ← artefact versionné (≈2,3 Mo)
│   ├── SEED_MANIFEST.txt        ← compte de lignes par table
│   ├── README.md / README_fr.md ← contenu de la seed
│   └── restore.sh               ← drop+create de la base dev et chargement
└── Seeg.Api/
    ├── Program.cs               ← composition root
    ├── Auth/
    ├── Endpoints/               ← un fichier par groupe de ressources
    ├── Models/Dtos.cs
    ├── Storage/MinioStorage.cs
    ├── appsettings.json
    └── Seeg.Api.csproj
```

## Démarrage rapide (zéro dépendance à la prod)

```bash
cd backend

# 1) Démarrer postgres + pgbouncer + minio
docker compose -f docker-compose.dev.yml up -d

# 2) Restaurer la seed embarquée (~100 employés, 24 mois de paie)
PG_TARGET=local PG_HOST=localhost PG_PORT=5432 \
  ./db/restore.sh

# 3) Générer une paire RSA pour signer les JWT en dev
openssl genrsa -out jwt-private.pem 2048
openssl rsa -pubout -in jwt-private.pem -out jwt-public.pem
# Coller dans Seeg.Api/appsettings.Development.json sous Jwt.PrivateKeyPem / PublicKeyPem

# 4) Lancer l'API
cd Seeg.Api
dotnet restore
dotnet run
# → http://localhost:5000   Swagger sur /swagger
```

Les chaînes de connexion par défaut dans `appsettings.json` ciblent
**PgBouncer** sur `localhost:6432` (ce qu'expose `docker-compose.dev.yml`).
Pour bypasser PgBouncer en debug, modifier les chaînes pour le port `5432`
**et** retirer `No Reset On Close=true`.

## Build / Run / Stop / Clean

Toutes les commandes supposent que le répertoire courant est `backend/`.

### Build

```bash
# Restaurer + compiler tous les projets (Engine, EngineRunner, Api, Tests).
dotnet restore
dotnet build -c Release

# Build d'un seul projet.
dotnet build Seeg.Api/Seeg.Api.csproj          -c Release
dotnet build Seeg.Engine/Seeg.Engine.csproj    -c Release
dotnet build Seeg.EngineRunner/Seeg.EngineRunner.csproj -c Release

# Lancer la suite de tests (29 tests couvrant le DSL + le moteur).
dotnet test  Seeg.Engine.Tests/Seeg.Engine.Tests.csproj -c Release
```

### Lancer l'API

```bash
# En foreground (auto-restart sur changement de fichier).
dotnet watch --project Seeg.Api run

# En arrière-plan, port et environnement fixés.
ASPNETCORE_ENVIRONMENT=Development \
ASPNETCORE_URLS=http://localhost:5000 \
  dotnet run --project Seeg.Api -c Release --no-build
```

### Lancer le harnais de précision moteur

```bash
# Rejouer tous les bulletins de la période 291 (mars 2026) et comparer à META4.
dotnet run --project Seeg.EngineRunner -c Release -- 291

# Limiter aux N premiers employés ou cibler un employé.
dotnet run --project Seeg.EngineRunner -c Release -- 291 --limit 200
dotnet run --project Seeg.EngineRunner -c Release -- 291 --employee 5849

# Calcul moteur pur (ignore les intermédiaires capturés depuis META4).
dotnet run --project Seeg.EngineRunner -c Release -- 291 --no-inputs
```

### Conteneurs — start / stop / status

```bash
# Démarrer postgres + pgbouncer + minio en arrière-plan.
docker compose -f docker-compose.dev.yml up -d

# Surveiller la santé et les logs.
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs -f postgres
docker compose -f docker-compose.dev.yml logs -f minio

# Arrêter la pile en conservant les volumes (les données survivent).
docker compose -f docker-compose.dev.yml stop

# Arrêter + supprimer les conteneurs, conserver les volumes.
docker compose -f docker-compose.dev.yml down

# Arrêter + supprimer conteneurs ET volumes (⚠ efface la base et le bucket minio).
docker compose -f docker-compose.dev.yml down -v
```

### Nettoyer les artefacts de build

```bash
# Supprimer bin/ et obj/ de chaque projet.
dotnet clean -c Release
dotnet clean -c Debug

# Reset dur (supprime tout ce que dotnet aurait pu laisser).
find . -type d \( -name bin -o -name obj \) -prune -exec rm -rf {} +

# Vider le cache HTTP NuGet local pour ce dépôt seulement.
dotnet nuget locals http-cache --clear
```

### Régénérer le dump de seed

Nécessaire uniquement quand le schéma ou les données de référence changent.
Lit depuis un `seeg-pg` vivant (source de vérité, non modifiée) :

```bash
PG_HOST=localhost PG_PORT=5432 PG_DB=seeg PG_USER=seeg PG_PWD=ChangeMe_2026 \
  python backend/db/make_seed_dump.py
```

Produit `backend/db/seed.sql`, `seed.sql.gz` et un manifeste à committer.

## Endpoints implémentés

| Verbe | Chemin                            | RBAC / notes                       |
|-------|-----------------------------------|------------------------------------|
| POST  | `/v1/auth/token`                  | anonyme (valide un code IdP)       |
| GET   | `/v1/me`                          | tout authentifié                   |
| GET   | `/v1/employees`                   | tous (employé voit lui-même)       |
| GET   | `/v1/employees/{id}`              | self OU `admin/hr/paie/manager`    |
| GET   | `/v1/employees/{id}/payslips`     | self OU `admin/hr/paie`            |
| GET   | `/v1/periods`                     | cache 5 min, tout authentifié      |
| GET   | `/v1/periods/{id}/payslips`       | `CanReadAllPayslips`               |
| GET   | `/v1/payslips/{id}`               | self OU `admin/hr/paie`            |
| GET   | `/v1/payslips/{id}/document`      | self OU `admin/hr/paie`, rate "pdf"|
| POST  | `/v1/payslips/{id}/document`      | `CanManageDocuments`               |
| GET   | `/v1/documents/search`            | tout authentifié                   |

## Santé & observabilité

* `GET /health/live`  — liveness (process up, sans dépendance)
* `GET /health/ready` — readiness (Postgres joignable)
* Serilog → JSON sur stdout, prêt pour Loki/ELK
* OpenTelemetry : positionner `OTEL_EXPORTER_OTLP_ENDPOINT` vers un collector

## TODO connus (laissés en `// TODO:` dans le code)

* `AuthEndpoints.cs` — appeler le vrai `/token` et `/userinfo` de l'IdP ; mapper groupes → rôles
* `AddProblemDetails` pour des enveloppes d'erreur RFC-7807
* Helper d'écriture audit qui rejoint la transaction de la requête
