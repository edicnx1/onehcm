# SEEG — Conception scalabilité & performance (cible : 2000 utilisateurs simultanés)

Ce document décrit le modèle de capacité, les choix de configuration faits
dans le backend (.NET 8 + PostgreSQL 16) et le frontend (Next.js 15 +
TanStack Query) pour soutenir la charge cible, et les leviers
opérationnels en cas d'évolution.

> Cible de concurrence : **2 000 utilisateurs authentifiés simultanés**
> au moment du pic « consultation de mon bulletin » à chaque jour de paie
> + travaux RH de fin de mois.

## 1. Modèle de capacité

| Métrique                                    | Hypothèse | Source |
|---------------------------------------------|-----------|--------|
| Utilisateurs connectés                      | 2 000     | Exigence |
| Utilisateurs actifs (interaction <5 s)      | 5 %       | Règle empirique UX |
| Appels API moyens / utilisateur actif / s   | 1,5       | 3 appels par page × 0,5 page/s |
| ⇒ RPS en régime établi                      | **150**   | 2 000 × 0,05 × 1,5 |
| RPS en burst (vague de rechargements)       | 600       | marge ×2 × cache froid ×2 |
| Latence requête moyenne                     | 15 ms     | Après index (voir §3) |
| ⇒ Opérations SQL concurrentes en burst      | **9**     | 600 × 0,015 |

À cette échelle, le goulot n'est **pas le CPU brut de l'API**, mais les
**connexions Postgres** et les **chatters N+1**. On traite les deux ci-dessous.

## 2. PostgreSQL & PgBouncer

* `seeg-pg-dev` (ou la prod) est dimensionné `max_connections = 200`.
* Le trafic applicatif **ne touche pas** Postgres directement — toute connexion
  passe par **PgBouncer en mode transaction-pooling** sur le port 6432.
* Pool PgBouncer : `default_pool_size = 20` par base/utilisateur,
  `max_client_conn = 1000`.
* Deux logins applicatifs séparés pour scinder lecture/écriture :

  | Pool             | Pool driver | Pool PgBouncer | Backends Postgres |
  |------------------|-------------|----------------|-------------------|
  | `seeg_api` (RW)  | 30          | 20             | 20                |
  | `seeg_api_ro`    | 70          | 20             | 20                |
* Total backends utilisés par l'API à un instant ≤ 40. Marge ample dans
  `max_connections = 200` pour le reporting (`seeg_bi`), l'ETL
  (`seeg_etl_svc`) et les sessions DBA ad hoc.

### Tuning Npgsql

Les chaînes de connexion dans
[Seeg.Api/appsettings.json](Seeg.Api/appsettings.json) incluent :

* `Maximum Pool Size` selon le tableau ci-dessus
* `Minimum Pool Size` pour conserver des connexions chaudes
* `No Reset On Close=true` — requis derrière PgBouncer txn-pooling
* `Multiplexing=false` — également requis par PgBouncer txn-pooling
* `Timeout=10` (acquisition) et `Command Timeout=30` pour échouer vite

Si l'API est sortie de derrière PgBouncer (Postgres direct), repasser
`No Reset On Close=false` et envisager `Multiplexing=true`.

## 3. Index sur les chemins critiques

[sql/05_perf_indexes.sql](../sql/05_perf_indexes.sql) ajoute les index utilisés
par chaque endpoint critique. Ils sont appliqués automatiquement par
[backend/db/restore.sh](db/restore.sh) car ajoutés à
[backend/db/seed.sql](db/seed.sql).

| Index                                  | But / endpoint                         |
|----------------------------------------|----------------------------------------|
| `person_family_name_trgm` (GIN trgm)   | `GET /v1/employees?q=…` recherche ILIKE |
| `person_first_name_trgm`               | idem                                   |
| `employee_matricule_trgm`              | matricule fuzzy                        |
| `assignment_active_idx` (partial)      | affectation active courante            |
| `payslip_employee_period_idx`          | `/v1/employees/{id}/payslips`          |
| `payslip_line_payslip_section_idx`     | visualiseur de bulletin (`v_payslip_pdf`) |
| `period_year_idx`                      | `/v1/periods?year=…`                   |

Vérifier via le slow log (`log_min_duration_statement = 500`) et `EXPLAIN ANALYZE`.

## 4. Pile middleware ASP.NET Core

L'ordre dans `Program.cs` compte :

1. `UseForwardedHeaders` — confiance dans `X-Forwarded-*` du LB
2. `UseSerilogRequestLogging` — JSON structuré, vers Loki/ELK
3. `UseResponseCompression` — Brotli + gzip sur JSON/CSV (≈4× plus petit)
4. `UseCors`
5. `UseRateLimiter` — voir §5
6. `UseAuthentication` / `UseAuthorization`
7. `UseOutputCache`

### Politiques d'output cache

| Politique | TTL    | Endpoints                              |
|-----------|--------|----------------------------------------|
| `periods` | 5 min  | `GET /v1/periods` (peu changeant)      |
| `lookup`  | 15 min | Lookups statiques (CSP, tranches IRPP) |
| défaut    | 15 s   | Tout le reste **sur opt-in**           |

Cache clé URL + `Authorization` ⇒ sécurité multi-tenant préservée. Pas de
cache sur les écritures RH ni sur la liste de bulletins par utilisateur.

## 5. Limitation de débit (rate limiting)

Définie globalement dans `Program.cs` :

| Bucket              | Capacité  | Refill          | Portée            |
|---------------------|-----------|-----------------|-------------------|
| Utilisateur authentifié | 240 jetons | 120 jetons / min | Par claim `sub` |
| Anonyme (login)     | 60 jetons | 30 jetons / min | Par IP            |
| Politique nommée "pdf" | 30 req | fenêtre fixe 1 min | Téléchargement PDF / presign |

Rejet ⇒ `429 Too Many Requests` avec `Retry-After`. Protège la base et
MinIO d'un script qui s'emballe ou d'un bourrage de login.

## 6. Observabilité

* **Métriques :** le process expose les métriques ASP.NET standard via
  OTLP (`OTEL_EXPORTER_OTLP_ENDPOINT`).
* **Logs :** Serilog → console (JSON) — à pousser vers Loki/ELK.
* **Health :**
  * `GET /health/live` — process alive
  * `GET /health/ready` — readiness, vérifie Postgres
* **Requêtes lentes :** `log_min_duration_statement = 500` dans
  `docker-compose.dev.yml`.

## 7. Performance front-end

`frontend/next.config.mjs` :

* `output: 'standalone'` — image Docker légère, démarrage rapide
* `compress: true`
* `Cache-Control: immutable` long pour les assets statiques
* `optimizePackageImports` pour `lucide-react`, `@tanstack/react-query`,
  `zustand` — convertit les imports barrel en imports unitaires
  (≈30 % de bundle JS en moins)

`frontend/src/app/providers.tsx` :

* `staleTime: 60 s`, `gcTime: 5 min`
* `placeholderData: keepPreviousData`
* `retry: 0` sur 4xx — pas de tempête de retry sur erreurs d'auth

Patterns recommandés (déjà en place quand applicable) :

* **Server Components** pour les pages majoritairement en lecture.
* **`<Link prefetch>`** sur les cartes du dashboard.
* **Virtualisation de liste** : installer
  [`@tanstack/react-virtual`](https://tanstack.com/virtual)
  avant d'afficher 6 000 lignes de bulletins.
* **Streaming Suspense** pour le visualiseur de bulletin.

## 8. Recette de test de charge

Un script k6 de démarrage est fourni dans
[`scripts/k6-2000-users.js`](../scripts/k6-2000-users.js) :

```bash
k6 run -u 2000 -d 5m \
  -e BASE=http://localhost:5000 \
  -e TOKEN=$JWT  scripts/k6-2000-users.js
```

Le script mélange :

* 60 % `GET /v1/periods` (caché)
* 25 % `GET /v1/employees?q=…&page=…`
* 10 % `GET /v1/employees/{id}/payslips`
* 5 %  `GET /v1/payslips/{id}` (bulletin)

Cible p95 : `< 250 ms` end-to-end, `< 50 ms` pour les endpoints cachés.

## 9. Quand vous dépasserez ce design

| Symptôme                          | Premier levier                                  |
|-----------------------------------|-------------------------------------------------|
| Attentes client PgBouncer         | Augmenter `default_pool_size` 20 → 40           |
| CPU Postgres > 80 %               | Déplacer `seeg_bi` sur un réplica logique       |
| CPU API > 80 %                    | Scaler horizontalement ; l'API est stateless    |
| Saturation bande passante MinIO   | Ajouter un CDN (URLs signées long-TTL)          |
| 429 en trafic normal              | Augmenter le bucket par utilisateur             |
| TTFB front > 500 ms               | Migrer le dashboard en RSC + edge runtime       |
