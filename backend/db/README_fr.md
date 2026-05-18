# `backend/db/` — seed pour le développement local

Ce répertoire embarque un **instantané en lecture seule** de la base de paie
de production, restreint à ~100 employés et aux 24 derniers mois de bulletins.
Il existe pour que les développeurs backend et frontend puissent faire
tourner toute la pile sans aucun accès aux serveurs Oracle/PostgreSQL
de l'entreprise.

## Fichiers

| Fichier             | Rôle                                                           |
|---------------------|----------------------------------------------------------------|
| `make_seed_dump.py` | Régénérateur — lit depuis un `seeg-pg` vivant ; produit les artefacts ci-dessous |
| `seed.sql`          | Bundle SQL : DDL complète + données de référence + sous-ensemble employés (~17 Mo) |
| `seed.sql.gz`       | Version gzip versionnée (~2,3 Mo)                              |
| `SEED_MANIFEST.txt` | Comptes de lignes par table + date de coupure                  |
| `restore.sh`        | Drop & recrée la base de dev, puis charge la seed              |
| `README.md` / `README_fr.md` | Ce fichier                                            |

## Que contient la seed ?

* **Schéma** — concaténation de `sql/01_schema.sql`…`sql/04_legacy_compat_views.sql`
* **Données de référence** (intégrales) : `core.*`, `pay.period`, `pay.rubrique`, `rules.formula`
* **Sous-ensemble employés** — 99 identifiants uniques, composés de :
  * les 6 employés de référence du `cnx2603.pdf` (8141, 5745, 5633, 5843, 5849, 5625)
  * les 94 employés ayant le plus de lignes de bulletin en production
* **Sous-ensemble paie** — bulletins et lignes pour les employés sélectionnés,
  restreints à `pay_date >= max(pay_date) - INTERVAL '24 months'`.
* **Réinitialisation des séquences** pour éviter les collisions d'identifiants
* **Index de performance** issus de `sql/05_perf_indexes.sql`

Les 6 bulletins de référence sont garantis **byte-equal** sur le net à payer
contre `cnx2603.pdf` ; cela est vérifié à la fin de `restore.sh`.

## Comment la charger

```bash
# Option A — conteneur de dev dédié (crée seeg-pg-dev sur le port 5432)
PG_TARGET=docker ./db/restore.sh

# Option B — un Postgres que vous gérez déjà
PG_TARGET=local PG_HOST=localhost PG_PORT=5432 PG_USER=seeg \
  PGPASSWORD=ChangeMe_2026 ./db/restore.sh
```

Les deux modes :

1. font `DROP DATABASE … WITH (FORCE)` puis recréent la base
2. suppriment les rôles applicatifs hérités pour rendre les `GRANT` idempotents
3. appliquent `seed.sql.gz` (ou `seed.sql` si présent décompressé)
4. affichent un comptage de contrôle

## Comment la régénérer

Nécessaire uniquement quand le schéma ou les données de référence changent.

```bash
# depuis la racine du dépôt, avec .venv activé
python backend/db/make_seed_dump.py
```

Le script lit la production via psycopg. Il **n'écrit jamais** rien sur la
base source.

> Astuce : gardez `seed.sql.gz` versionné. `seed.sql` lui-même est dans le
> .gitignore — générez-le à la demande depuis la copie gzippée si besoin.
