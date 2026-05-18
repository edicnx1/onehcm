# cnx40onepaie — Dépôt SEEG paie consolidé

Ce dépôt est l'instantané consolidé, en piste de production, du programme de
modernisation de la paie SEEG. Il contient tout ce qu'il faut pour
**construire, exécuter, tester et déployer la nouvelle chaîne de paie** —
et rien d'autre.

L'outillage historique de migration (extraction du dump Oracle, scripts de
fonctionnement en parallèle Oracle/PostgreSQL, ETL Meta4) se trouve dans le
dossier séparé `migration-kit/` en dehors de ce dépôt et n'est **pas**
inclus ici.

## Arborescence racine

```
cnx40onepaie/
├── backend/      ← API minimale C# / .NET 8 + moteur DSL + tests
├── frontend/     ← Next.js 15 App Router (React 19, TanStack, Zustand)
├── sql/          ← schéma PostgreSQL canonique, rôles, index, formules
├── contracts/    ← OpenAPI v0 + design d'authentification
├── docs/         ← notes de conception du moteur + DSL
├── etl/          ← utilitaires de minage de formules (bootstrap, mine, replay)
├── scripts/      ← scripts d'exploitation (test de charge k6, …)
├── mendzim.sln   ← solution Visual Studio
├── RAPPORT_MOTEUR_PAIE_EXEC.md   ← rapport exécutif (FR, canonique)
├── SEEG_DB_REPORT.md             ← rapport d'audit base de données (EN)
└── SEEG_NEW_ARCHITECTURE.md      ← architecture cible (EN)
```

Chaque `<fichier>.md` est accompagné d'une version française `<fichier>_fr.md`.

## Par où commencer

| Vous êtes…                          | Ouvrir                                                        |
|-------------------------------------|---------------------------------------------------------------|
| Développeur backend                 | [backend/README_fr.md](backend/README_fr.md)                  |
| Développeur frontend                | [frontend/README_fr.md](frontend/README_fr.md)                |
| DBA / data engineer                 | [SEEG_DB_REPORT_fr.md](SEEG_DB_REPORT_fr.md), [sql/](sql/)    |
| Lecture de l'architecture           | [SEEG_NEW_ARCHITECTURE_fr.md](SEEG_NEW_ARCHITECTURE_fr.md)    |
| Lecture du design moteur            | [docs/ENGINE_DESIGN_fr.md](docs/ENGINE_DESIGN_fr.md)          |
| Lecture de la grammaire DSL         | [docs/DSL_GRAMMAR_fr.md](docs/DSL_GRAMMAR_fr.md)              |
| Configuration auth & RBAC           | [contracts/auth-design_fr.md](contracts/auth-design_fr.md)    |
| Revue de la précision moteur        | [RAPPORT_MOTEUR_PAIE_EXEC_fr.md](RAPPORT_MOTEUR_PAIE_EXEC_fr.md) |
| Dimensionnement 2000 utilisateurs   | [backend/SCALING_fr.md](backend/SCALING_fr.md)                |

## Démarrage rapide (dev local)

```bash
# 1. Lancer Postgres + PgBouncer + Minio
cd backend
docker compose -f docker-compose.dev.yml up -d

# 2. Restaurer la seed embarquée (~100 employés, 24 mois de paie)
PG_TARGET=local PG_HOST=localhost PG_PORT=5432 ./db/restore.sh

# 3. Appliquer les bundles SQL dans l'ordre (schémas, rôles, perf, moteur, formules)
psql "$PG_DSN" -f ../sql/01_schema.sql
psql "$PG_DSN" -f ../sql/02_roles_and_grants.sql
psql "$PG_DSN" -f ../sql/03_audit_and_documents.sql
psql "$PG_DSN" -f ../sql/04_legacy_compat_views.sql
psql "$PG_DSN" -f ../sql/05_perf_indexes.sql
psql "$PG_DSN" -f ../sql/06_engine.sql
psql "$PG_DSN" -f ../sql/07_baseline_formulas.sql
psql "$PG_DSN" -f ../sql/08_diagram_alignment.sql

# 4. Lancer l'API et le front-end
dotnet run --project Seeg.Api
( cd ../frontend && pnpm install && pnpm dev )
```

## Build / test / clean

Voir les README de chaque projet :

* [backend/README_fr.md](backend/README_fr.md#build--run--stop--clean)
* [frontend/README_fr.md](frontend/README_fr.md#build--run--stop--clean)
* [backend/db/README_fr.md](backend/db/README_fr.md)

## Ce qui vit hors de ce dépôt

* `migration-kit/` — import Oracle + ETL Meta4 → PostgreSQL. Outillage à usage unique.
* `seeg-migration-kit.tar.gz` — archive distribuable du kit de migration.
* Dumps sources (`*.dmp`, `*.rar`, `dbdump.sql`) et PDF de référence —
  stockés dans le partage sécurisé, hors du contrôle de version.
