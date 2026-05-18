# Rapport de rétro-ingénierie de la base SEEG META4-PeopleNet

**Compilé :** mai 2026
**Périmètre :** documenter la base de données paie/RH SEEG actuelle (Oracle, schéma
`M4PROD72`, ~1500 tables) découverte lors de l'import live de
`Met4Dump_03042026_080000.dmp`, de la documentation META4, et de la reproduction
réussie de l'intégralité des six bulletins de `cnx2603.pdf` (période février 2026).
**Audience :** Ingénieurs préparant la nouvelle architecture de données pour la
cible de migration.

---

## 1. Résumé exécutif

SEEG exécute **Meta4 PeopleNet** sur Oracle 11.2 (maintenant 23ai en laboratoire).
La base de données est une **suite paie/RH pilotée par métadonnées** : ~1500 tables
groupées par préfixe familial (`STD_`, `M4SCO_`, `M4SFR_`, `M4RCH_`, `M4RDC_`,
`M4RWF_`, `M4RJS_`, `M4RSC_`, `M4CGA_`).

La paie pour SEEG (Gabon) est implémentée comme **~356 rubriques** sur un petit
moteur générique. Chaque rubrique est matérialisée comme une ou plusieurs
**colonnes** sur deux tables accumulateurs très larges :

- `M4SCO_AC_HR_PERIOD` — 250 cols, 539 121 lignes (en-tête par salarié/période)
- `M4SFR_AC_HR_PERIOD` — **679 cols**, 524 300 lignes (le stockage du « bulletin »
  réel ; chaque gain, assiette, taux, montant, cotisation, tranche IRPP est une
  colonne préfixée `CGA_BAS_*`, `CGA_RTE_*`, `CGA_MNT_*`, `CGA_TOT_*`)

La logique de calcul vit en tant que code **source LN4** dans
`M4RCH_RULES3.SOURCE_CODE` (CLOB) avec un **flux de bytes compilé en notation
polonaise** dans `M4RCH_RULES2.POLISH_CODE`. Approximativement **34 014 lignes
de règles** gouvernent le moteur, dont ~1 700 sont des règles paie
(`SFR_HRPERIOD_CALC`, `SCO_HRPERIOD_CALC`, `SFR_DIF_HRPERIOD_CALC`,
`SCO_HRROLE_CALC`).

Les bulletins ne sont **pas** assemblés au moment de l'impression à partir d'une
table normalisée de « lignes de paie ». Au lieu de cela, `M4SFR_AC_HR_PERIOD`
stocke l'intégralité du snapshot calculé colonne par colonne ; le modèle
d'impression lit simplement les colonnes `CGA_*` et les formate. C'est pourquoi
`M4SFR_HR_PER_B_PAY` (la table documentée de « lignes de paie ») est **vide**
dans la base SEEG.

Nous avons vérifié cela en reproduisant indépendamment les **6 bulletins** de
`cnx2603.pdf` purement à partir de `M4SFR_AC_HR_PERIOD + M4SCO_AC_HR_PERIOD` :

| Page | Bulletin | Mat. | Nom | Net (PDF) | Net (DB) |
|------|----------|------|------|-----------|----------|
| 3 | 1018849 | 8141 | BOUGNOMBO Eudes Ulrich       |   347 147 |   347 147 ✓ |
| 4 | 1018501 | 5745 | ELLA NZOLO Hervé             |   520 198 |   520 198 ✓ |
| 5 | 1018852 | 5633 | MOUSSADJI MATSOUGOU Roger    | 1 636 618 | 1 636 618 ✓ |
| 6 | 1018851 | 5843 | DINZAMBOU MBOULA Roland      | 1 810 630 | 1 810 630 ✓ |
| 7 | 1018850 | 5849 | ANGOUE BEKALE Thierry        | 4 412 359 | 4 412 359 ✓ |
| 8 | 1018848 | 5625 | SIPAMIO BERRE Jean Michel    | 1 440 381 | 1 440 381 ✓ |

Code de reproduction : [.tools/render_bulletin.py](.tools/render_bulletin.py).
Résultats : [.bulletins/](.bulletins).

---

## 2. Environnement de laboratoire de la base de données

Utilisé lors de l'audit ; reproductible par quiconque réimporterait le dump.

| Élément | Valeur |
|---|---|
| SGBDR                | Oracle Database 23ai Free (image `gvenzl/oracle-free:23-slim`) |
| Conteneur            | `seeg-ora`, port 1521 publié |
| Schéma source        | `M4PROD72` (était Oracle 11.2.0.4 AIX64, charset `WE8MSWIN1252`) |
| Charset cible        | `AL32UTF8` (quelques avertissements lors d'impdp, aucun fonctionnel) |
| Tablespaces          | `META4_DATA` (bigfile, 1G→60G autoextend), `META4_INDX` |
| Utilisateur import   | `seeg_imp` (DBA + `IMP_FULL_DATABASE`) |
| Stratégie import     | `expdp full → impdp` avec `REMAP_TABLESPACE M4PROD72→META4_DATA`, `EXCLUDE statistics/db_link/audit/profile`, `PARALLEL=1`, `TABLE_EXISTS_ACTION=SKIP` |
| Connexion lab        | `system/ChangeMe_2026 @ localhost:1521/FREEPDB1` |
| Assistant requête    | [.tools/orq.py](.tools/orq.py) (driver thin `oracledb` Python) |
| Extracteur bulletin  | [.tools/dump_bulletins.py](.tools/dump_bulletins.py) |
| Moteur bulletin      | [.tools/render_bulletin.py](.tools/render_bulletin.py) |

> **Conseil pour les travaux ultérieurs :** la chaîne `sg docker -c "docker exec ... sqlplus … <<EOF"` déforme les guillemets simples et les expansions de signe dollar ; utilisez plutôt l'assistant Python — il est beaucoup plus fiable pour les requêtes ad hoc.

---

## 3. Conventions transversales de la base de données

Ces motifs apparaissent sur presque toutes les tables ; la migration doit les
accommoder tous.

| Motif | Mécanisme |
|---|---|
| Multi-location | `ID_ORGANIZATION CHAR(4)` sur chaque ligne opérationnelle (SEEG = `0000`/`0001`). |
| Datation effective | `DT_START` / `DT_END` (fin par défaut héritée = `4000-01-01`). Suppression logique = fixer `DT_END`. |
| Historique bitemporal | Tables jumelles : `M4SCO_X` (courant) + `M4SCO_H_X` ou `M4SCO_AC_*` (versionnée). |
| Trio d'audit | `ID_APPROLE`, `ID_SECUSER`, `DT_LAST_UPDATE` sur chaque ligne. |
| Dénormalisn 7 langues | Les colonnes de nom sont répétées avec suffixes `ENG/FRA/ESP/GER/BRA/ITA/GEN`. |
| Groupes répétitifs | p.ex. `M4SCO_HR_ROLE` embarque des sous-entités `SCO_01_…SCO_08_` (emploi, position, centre de coûts, localisation, manager, équipe, responsabilité, salaire base). |
| Clés étrangères logicielles | Les clés étrangères sont documentées dans `M4RDC_RELATIONS` mais **rarement appliquées** au niveau DB — soyez défensif à l'ETL. |
| Triplets de devises | `(ID_CURRENCY, CUR_DATE, EX_TYPE)` répétés partout où un montant est stocké. |
| Tables larges | `M4SFR_AC_HR_PERIOD` a 679 colonnes ; `M4SCO_HR_ROLE` ~150. |
| Tables aux dump-only | `RAUD_*`, `_OWR`, `_AVAP202409`, `_OLD`, `TEMP_*` — snapshots pré-import ; ignorer pour le nouveau modèle. |

---

## 4. Domaines fonctionnels — carte des tables (uniquement les tables importantes pour la paie)

### 4.1  Personnes / salariés

| Table | Lignes | Rôle |
|---|---|---|
| `STD_PERSON`        | 26 570 | Identité civile (nom, DOB, SSN, CNSS, CNAMGS, adresses indirectes). |
| `STD_HR`            |  8 146 | En-tête salarié (mince : `STD_ID_HR`, `CGA_NB_ENFANT`, `CGA_NB_CONJOINT`, `STD_ID_SS_CENTER`). |
| `STD_HR_PERIOD`     |  8 264 | Périodes d'emploi avec datation effective : date embauche, ancienneté, motifs de fin. |
| `M4SCO_HR_ROLE`     | 24 447 | Attribution de rôle avec datation effective : emploi, position, centre coûts, manager, salaire base, etc. (groupe répétitif 8 voies). |
| `M4SFR_H_HR_CAT_SP` |   ?    | Historique de CSP (Catégorie Socio-Professionnelle) pour un salarié. |
| `M4SCO_PERSON_BANK` |  4 582 | Instructions bancaires par salarié. |
| `STD_PHONE_FAX` / `STD_ADDRESS` / `STD_EMAIL` | 5 188 / 4 080 / 603 | Données de contact. |

**Découverte critique pour SEEG :** `STD_ID_PERSON == STD_ID_HR == SCO_ID_HR`.
Il existe **une clé salarié global unique** utilisée partout. Nous avons confirmé
cela pour les 6 matricules du bulletin. Cela simplifie dramatiquement le nouveau
modèle.

### 4.2  Données de référence (listes blanches pilotant la paie)

| Table | Lignes | But |
|---|---|---|
| `M4SFR_X_CAT_LAB_AG`   |    26 | Catégories Conventionnelles (1..7). |
| `M4CGA_H_ECHELON`      |   267 | Liste blanche Cat-Échelon (CSP × Échelon → grille). |
| `M4CGA_CAT_EMPLOI`     |   745 | Catalogue des emplois. |
| `M4SCO_SALARY_PLAN`    |   --- | Plans de rémunération. |
| `M4SCO_GRADE_BY_PLA` / `M4SCO_STEP_VALUES` | --- | Grille salariale. |
| `M4CGA_H_BAR_IRPP`     |  ~24  | Barème IRPP par tranche (avec datation effective, depuis 2010-03-01). |
| `STD_LEG_ENT`          |  ---  | Entités légales. |
| `STD_WORK_UNIT`        |  ---  | Unités d'œuvre (hiérarchique). |
| `STD_JOB`              |  ---  | Emplois standard. |

Le barème IRPP 2026 (celui actif) siège dans `M4CGA_H_BAR_IRPP` avec
`CGA_OR_BAREME` 12..19, `DT_START='2010-03-01'`. Tranches :

```
0      — 125 000      0 %     mino 0
125 001 — 160 000     5 %     mino 6 250
160 001 — 225 000    10 %     mino 14 250
225 001 — 300 000    15 %     mino 25 500
300 001 — 430 000    20 %     mino 40 500
430 001 — 625 000    25 %     mino 62 000
625 001 — 916 667    30 %     mino 93 250
916 668 — ∞          35 %     mino 139 083
```

### 4.3  Calendrier et périodes

| Table | Rôle |
|---|---|
| `M4SCO_HT_PAYS`            | En-tête période de paie. **294 lignes total** (une par (entité-légale, fréquence, mois)). Pour février 2026 : `SCO_DT_ACCRUED='2026-02-25'`, `SCO_DT_START='2026-02-01'`, `SCO_DATE_END='2026-02-28'`, `SCO_NM_PAYFRA='Fevrier 2026'`, `SCO_ID_PAY_STATUS='03'`. |
| `M4SCO_DAY_CALENDAR`       | Jours ouvrés et fériés. |
| `M4SCO_SHIFT*`             | Cycles horaires. |

> Remarquez que le nom de période `Fevrier 2026` est purement textuel — la clé
> réelle est `SCO_DT_ACCRUED` (c'est-à-dire la date de paiement 25 du mois).

### 4.4  Temps, absences, congés (entrées de la paie)

| Table | Lignes | Rôle |
|---|---|---|
| `M4SFR_H_HR_WKH`        | 1 836 100 | Historique heures travaillées (théorique + réelles). |
| `M4SCO_REAL_TM_PRD`     | 1 800 600 | Saisies temps réel. |
| `M4SFR_H_HR_OVERTIM`    | 1 012 034 | Heures supplémentaires (8 taux majoration : 115/135/140/160/225/325 …). |
| `M4SFR_H_DETAIL_VAC`    |   967 092 | Détail congés. |
| `M4SCO_INCIDEN_PER`     |   748 000 | Incidences (absences) par période. |
| `M4SCO_INCIDENCE`       |    ---    | Catalogue des incidences. |
| `M4SCO_LN_QUOTAS`       |   369 900 | Soldes congés / quotas. |

Ceux-ci alimentent la paie en tant qu'**assiettes** (`SFR_NUM_HRS_MON_SA = 173.33`,
`SFR_NUM_WEEKLY_DAY = 22`, `SFR_DAYS_N_VAC_*`, etc.).

### 4.5  Rubriques et moteur paie

| Table | Lignes | Rôle |
|---|---|---|
| `M4RCH_PAYROLL_ITEM`   |    356 | **Catalogue rubrique** — nom + classification. Distribution : 159 `80_ELEMENTS_NETS`, 148 `10_ELEMENTS_BRUTS`, 46 `50_COTISATIONS`, 3 `90_AUTRES`. |
| `M4RCH_PI_CLASSIF`     |    ---  | Classifications au niveau supérieur. |
| `M4RCH_PI_SUBCLASS`    |    ---  | Sous-classifications (p.ex. `570_AUTRES_CHARGES`). |
| `M4RCH_PI_TEMPLATES`   |    ---  | Modèles rubrique (8 types structurels, voir §6.4 ci-dessous). |
| `M4RCH_RULES`          | 34 014 | **Registre de règles.** Une ligne par (`ID_TI`, `ID_ITEM`, `ID_RULE`, `DT_START`). Top `ID_TI` : `SFR_HRPERIOD_CALC` (802), `SCO_HRPERIOD_CALC` (739), `SFR_DIF_HRPERIOD_CALC` (147), `SCO_HRROLE_CALC` (77). |
| `M4RCH_RULES2`         |  same  | **Flux de bytes compilé en notation polonaise** (`POLISH_CODE` CLOB). |
| `M4RCH_RULES3`         |  same  | **Source LN4** (`SOURCE_CODE` CLOB). |
| `M4RCH_PI_TMPL_RU1`    |  ---  | Règles modèle (`SOURCE_CODE` CLOB). |
| `M4RCH_ITEMS` / `_1` / `_OWR` | 155k | Métadonnées concernant chaque élément/symbole que le moteur connaît. |

### 4.6  Sorties paie (les bulletins eux-mêmes)

C'est la section la plus importante pour la migration.

| Table | Cols × Lignes | Rôle |
|---|---|---|
| **`M4SCO_AC_HR_PERIOD`**  | **250 × 539 121** | **En-tête** bulletin par (salarié, date-paiement, tranche). Champs standard (`SCO_NET`, `SFR_TOT_GROSS_MONT`, `SFR_BASE_SALARY`, `SFR_HRLY_RTE_BAS_S`, `SFR_NUM_HRS_MON_SA`, `SFR_TOT_GR_MAL_PAY`, `SFR_TOT_GRO_VAC_PA`). Remarque : `SCO_TOT_EARNINGS` et `SCO_TOT_DEDUCTIONS` sont **toujours 0** — SEEG ne les remplit jamais. |
| **`M4SFR_AC_HR_PERIOD`**  | **679 × 524 300** | Le **corps** du bulletin. Chaque valeur de rubrique est une colonne. |
| `M4SCO_AC_HR_PERIO2`      | 189 × 529 100 | En-tête frère — champs supplémentaires (remboursement prêt, `SFR_TRENTIEME_VISU`, etc.). |
| `M4SCO_AC_HR_ROLE`        | --- × 515 424 | Accumulateur par-rôle × période. |
| `M4SFR_AC_HR_ROLE`        | --- × 518 600 | Côté français/Gabon par-rôle. |
| `M4SCO_PERIO_VALUES`      | --- × 56 613 | **Entrées variables** pour la période (utilise `STD_ID_HR`, clé par `ID_DMD`/`ID_DMD_COMPONENT`). Vide pour les 6 bulletins (pas de remplacement). |
| `M4SFR_HR_PER_B_PAY`      | --- × 0 | Table documentée de « lignes de paie » — **vide** dans SEEG. |
| `M4SCO_PAYS`              | --- × 1 | Stockage documenté par-ligne — **jamais utilisé**. |
| `M4SCO_PAYMENT`           | 451 633 | Paiements émis. |
| `M4SCO_PAYMEN_ORDER`      | 466 300 | Ordres de paiement. |
| `M4SCO_GL_*`              | --- | Comptabilisation paie → GL. |

#### Anatomie des colonnes `M4SFR_AC_HR_PERIOD`

Trois préfixes déterministes encodent la valeur de rubrique :

| Préfixe | Signification | Exemple |
|--------|---------|---------|
| `CGA_BAS_<x>` | Assiette | `CGA_BAS_ANC = 353 000` |
| `CGA_RTE_<x>` | Taux             | `CGA_RTE_ANC = 0.03` |
| `CGA_MNT_<x>` | Montant          | `CGA_MNT_ANC = 10 590` |
| `CGA_TOT_<x>` | Cumul / total    | `CGA_TOT_BRUT = 369 590` |
| `CGA_NBR_<x>` | Nombre / quantité | `CGA_NB_PAIE_ANNUEL = 2` |
| `CGA_ID_<x>`  | Identifiant      | `CGA_ID_COLLEGE = 'E'` |

Plus les champs d'identification : `CGA_ID_COLLEGE` (E/M/C), `CGA_ID_CAT_CONV` (1..7),
`CGA_ID_CAT_SALAIRE`, `CGA_ID_DIRECTION`, `CGA_ID_CODE_SERVIC`,
`CGA_ID_WORK_UNIT`, `CGA_ID_ECH_SALAIRE`, `CGA_NB_PART_FISCAL`.

L'en-tête du bulletin est identifié par la clé composite
`(ID_ORGANIZATION, SCO_ID_HR, SCO_OR_HR_PERIOD, SCO_DT_PAY,
 SCO_PAY_FREQ_PAY, ID_CURRENCY)`, avec `SCO_DT_START_SLICE` discriminant
les tranches quand le bulletin contient un **rappel** (ajustement rétroactif).

### 4.7  Banque et débours

| Table | Lignes | Rôle |
|---|---|---|
| `M4SCO_PERSON_BANK` |  4 582 | Coordonnées bancaires salarié. |
| `M4SCO_COMPANY_BANK`|  ---   | Comptes bancaires SEEG émetteurs. |
| `M4SCO_PAYMENT`     | 451 633 | Lignes de paiement. |
| `M4SCO_PAYMEN_ORDER`| 466 300 | Ordres de paiement par batch. |
| `M4SCO_PAY_TRANSMIS`|  ---   | Transmissions bancaires. |

### 4.8  CGA-specific (comptabilité des services publics Gabon)

Il s'agit d'extensions spécifiques à SEEG alimentant les avantages
« non-imposables » et les rapprochements de facturation.

| Table | Lignes | Rôle |
|---|---|---|
| `M4CGA_ITI_ELEC_EAU`  | 682 800 | Itinéraires eau/électricité (avantage en nature). |
| `M4CGA_ITI_ASSURANC`  | 126 756 | Itinéraires assurance. |
| `M4CGA_PERIM_ROLE`    |  10 800 | Périmètres par rôle. |
| `M4CGA_H_BAR_IRPP`    |     24  | Barème IRPP. |
| `M4CGA_H_ECHELON`     |    267  | Échelons salaire. |
| `M4CGA_CAT_EMPLOI`    |    745  | Catégories d'emploi. |

---

## 5. Le moteur paie — pseudo-code

### 5.1  Structure du moteur (modèle META4)

```
ExecuteGroup("SCO_HRPERIOD_CALC")  -- moteur générique, ~739 règles
ExecuteGroup("SFR_HRPERIOD_CALC")  -- localisation français/Gabon, ~802 règles
ExecuteGroup("SFR_DIF_HRPERIOD_CALC") -- rétroactivité / rappels, ~147 règles
ExecuteGroup("SCO_HRROLE_CALC")    -- pré-agrégations par-rôle, ~77 règles
```

Chaque « règle » est une seule instruction LN4 (souvent `Return(<expr>)`) liée
à un élément cible via `(ID_TI, ID_ITEM)`. Le moteur résout les dépendances
parmi les éléments par nom et parcourt le graphique de règles dans l'ordre
topologique. Une ligne de règle typique dans `M4RCH_RULES` :

```
ID_TI    = 'SFR_HRPERIOD_CALC'
ID_ITEM  = 'CGA_MNT_ANC'
ID_RULE  = 'RULE_MNT_BAS_C_TX_NC'
DT_START = 2005-05-25
RULE_ORDER = NULL    -- le moteur dérive du graphique de dépendance d'élément
ID_PRIORITY = 0
IS_RETROACTIVITY = 0
```

### 5.2  Exemples réels de source LN4 (depuis `M4RCH_RULES3`)

```ln4
-- CGA_BAS_ANC (assiette ancienneté = salaire théorique de base)
'return(round((CGA_COEF_EMPLOI*CGA_COEF_ENT_SORT*CGA_COEF_PRES_EFF
              * SFR_HRROLE_CALC.SFR_BASE_SALARY_FULL_TIME_THEO),2))
return(Round(SFR_BASE_SALARY, CGA_NUM_DEC_ROUND))

-- CGA_MNT_ANC (montant ancienneté)
Return(Round((CGA_RTE_ANC * CGA_BAS_ANC * CGA_DRT_ANC), CGA_NUM_DEC_ROUND))

-- CGA_MNT_CNSS_EMP (CNSS salariale)
ret = Round((CGA_RTE_CNSS_EMP * CGA_BAS_CNSS_MOIS), CGA_NUM_DEC_ROUND)
Return(ret)

-- CGA_MNT_CNAMGS_EMP (CNAMGS salariale, portes par type de contrat)
ret = 0
if SFR_ID_CONT_TYPE = "CDI" or SFR_ID_CONT_TYPE = "CDD" then
    ret = Round((CGA_RTE_CNAMGS_EMP * CGA_BAS_CNAMGS), CGA_NUM_DEC_ROUND)
endif
Return(ret)

-- CGA_ISR (IRPP/ISR)
if CGA_HR_PERIOD.STD_ID_HR_TYPE = "03" then return(0)
if SFR_PR_INT_WORK_CONTRACT.STD_ID_CONT_TYPE <> "CDI" then return(0)
ddb = SCO_HR_PERIOD.STD_DT_START
dfn = SCO_HR_PERIOD.STD_DT_END
tau_isr = round(SFR_HRROLE_CALC.CGA_RTE_ISR/100, SFR_NUM_DEC_ROUND_RATES)
CGA_MOY_12_DERN_MOIS.begin()
If CGA_MOY_12_DERN_MOIS.count() <> 0 then
    if DateDiff(ddb, dfn, m4_month) >= 12 then
        baseisr    = CGA_MOY_12_DERN_MOIS.CGA_TOT_BAS_ISR
        anc_isr_cp = CGA_ANC_ISR_CP
        Mnt_isr    = baseisr * tau_isr * anc_isr_cp
        return(round(Mnt_isr, CGA_NUM_DEC_ROUND))
    endif
endif
Return(0)
```

> **Leçon :** les règles sont courtes et composables. La plupart sont des
> une-lignes sur des assiettes et des taux déjà résolus. La partie difficile
> est **le calcul des assiettes** (plafond légal, prorata absence, ETP, tranches
> rétroactives) — ces assiettes sont elles-mêmes le résultat de règles en amont.

### 5.3  Pseudo-code du moteur de haut niveau

Ce qui suit décrit comment un bulletin est produit pour un salarié × une
période, de bout en bout :

```pseudo
function calc_period(emp_id, period):
    -- 1. Charger le contexte
    hr        = STD_HR[emp_id]
    role      = current(M4SCO_HR_ROLE,    emp_id, period.dt_pay)
    contract  = current(M4SFR_PR_INT_WORK_CONTRACT, emp_id, period.dt_pay)
    cat_conv  = current(M4SFR_X_CAT_LAB_AG, role.cat_conv)
    grid      = current(M4SCO_STEP_VALUES,  role.salary_plan, role.grade, role.step)
    parts     = compute_parts_fiscales(hr.NB_CONJOINT, hr.NB_ENFANT)

    -- 2. Entrées pour la période
    inputs    = M4SCO_PERIO_VALUES   where emp_id, period       -- variables
    presence  = aggregate(M4SFR_H_HR_WKH, emp_id, period)       -- heures
    overtime  = aggregate(M4SFR_H_HR_OVERTIM, emp_id, period)   -- heures sup
    absences  = aggregate(M4SCO_INCIDEN_PER, emp_id, period)    -- jours absence

    -- 3. Déterminer les tranches (courante + rétro)
    slices    = build_slices(emp_id, period, M4SFR_DIF_HRPERIOD_CALC.find_retros())
    for slice in slices:
        ctx = init_ctx(emp_id, slice, role, contract, grid, inputs, presence, overtime, absences)

        -- 4. Exécuter chaque groupe de règles en ordre des dépend. (le moteur résout DAG sur CGA_*)
        run_group("SCO_HRROLE_CALC",     ctx)   -- 77 règles : SFR_BASE_SALARY_FULL_TIME, coefs ETP, etc.
        run_group("SCO_HRPERIOD_CALC",   ctx)   -- 739 règles : échafaudage
        run_group("SFR_HRPERIOD_CALC",   ctx)   -- 802 règles : gains, cotisations, IRPP, totaux
        if slice.is_retro:
            run_group("SFR_DIF_HRPERIOD_CALC", ctx)  -- diffs vs original

        -- 5. Persister la ligne du bulletin
        write M4SCO_AC_HR_PERIOD  from ctx
        write M4SCO_AC_HR_PERIO2  from ctx
        write M4SFR_AC_HR_PERIOD  from ctx           -- 679 cols!
        write M4SCO_AC_HR_ROLE    per role from ctx
        write M4SFR_AC_HR_ROLE    per role from ctx

    -- 6. Paiement + GL
    write M4SCO_PAYMENT          (somme des slices.SCO_NET, coords bancaires)
    write M4SCO_PAYMEN_ORDER     (enveloppe batch)
    write M4SCO_GL_HR_PERIOD     (postings)
```

### 5.4  Ordre de calcul de référence (SEEG, Gabon)

Par `Documentation parametrage moteur paie.pdf` et vérifié contre les
bulletins :

```
01. Salaire de base (SFR_BASE_SALARY) ← grille [CSP × Échelon × CatSal]
02. Coefficients (CGA_COEF_EMPLOI, CGA_COEF_ENT_SORT, CGA_COEF_PRES_EFF)
03. Ancienneté: CGA_BAS_ANC = SFR_BASE_SALARY
                CGA_RTE_ANC = barème(années_anc)         (typ. 0.03)
                CGA_MNT_ANC = bas × rte × droit
04. Prime d'assiduité, prime d'ancienneté, prime de rendement (Assiette × Taux)
05. Avantages en nature (logement 6%, domesticité 5%, eau-élec 5%)
   - imposable: CGA_MNT_AV_NAT
   - non imposable: CGA_MNT_LOG_T_NIMP, CGA_MNT_VEH_T_NIMP
06. Indemnités fixes (transport, formation, fonction, casi)
07. Heures supplémentaires (8 taux : 115/135/140/160/225/325 …)
08. Congés (1/26 × assiette × jours pris)
09. Primes & événements exceptionnels (entrées variables depuis M4SCO_PERIO_VALUES)

10. CGA_TOT_BRUT  = Σ rubriques imposables (Tableau 1)

11. Cotisations sociales (avec plafonds 2026) :
    CGA_BAS_CNSS_MOIS = min(CGA_TOT_BRUT, 1 500 000)
    CGA_MNT_CNSS_EMP  = CGA_BAS_CNSS_MOIS * 0.05
    CGA_MNT_CNSS_COMP = CGA_BAS_CNSS_MOIS * 0.18
    CGA_BAS_CNAMGS    = min(CGA_TOT_BRUT, 2 500 000)
    CGA_MNT_CNAMGS_EMP= CGA_BAS_CNAMGS * 0.02      -- portes CDI/CDD uniquement
    CGA_MNT_CNAMGS_COM= CGA_BAS_CNAMGS * 0.041
    CGA_BAS_TCS       = (CGA_TOT_BRUT - CGA_MNT_CNSS_EMP - CGA_MNT_AV_NAT) plafonné 1 800 000
    CGA_MNT_TCS       = barème_TCS(CGA_BAS_TCS)
    CGA_MNT_FNH       = CGA_BAS_CNSS_MOIS * 0.02   -- patronal
    CGA_MNT_CFP       = CGA_BAS_CNSS_MOIS * 0.005  -- patronal

12. IRPP / ISR :
    base_imp = (CGA_TOT_BRUT - CGA_MNT_CNSS_EMP - CGA_MNT_AV_NAT) * 0.80
    base_par_part = base_imp / CGA_NB_PART_FISCAL
    tranche = lookup M4CGA_H_BAR_IRPP for base_par_part
    irpp_par_part = base_par_part * tranche.RTE - tranche.MINO
    CGA_ISR = round(irpp_par_part * CGA_NB_PART_FISCAL)
    CGA_MNT_PROV_ISR = provision (cf. règle CGA_ISR avec lissage 12 mois)

13. CGA_TOT_NET = CGA_TOT_BRUT - Σ(cotisations salariales) - CGA_ISR
14. CGA_TOT_NET_MOIS = CGA_TOT_NET
                     + Σ(non imposables : transport, logement nimp, véhicule nimp)
                     - Σ(retenues : acomptes, prêts, ticket resto)
                     ≡  M4SCO_AC_HR_PERIOD.SCO_NET    (vérifié sur 6 bulletins)
```

### 5.5  Rappels (ajustements rétroactifs)

Quand le moteur détecte des éléments rétroactifs (indexation convention
collective, mises à jour d'assiduité tardives), il produit des lignes
supplémentaires sur le **même `SCO_DT_PAY`** avec `SCO_DT_START_SLICE`
différents :

| Exemple : matricule 5849, date paiement 2026-02-25 | `SCO_DT_START_SLICE` | `SCO_NET` |
|----|----|---:|
| Mois courant     | 2026-02-01 | (net février 2026) |
| Rappel juin 2025  | 2025-06-01 |  (diff vs juin 2025) |
| Rappel juillet 25 | 2025-07-01 |  (diff) |
| Rappel août 2025  | 2025-08-01 |  (diff) |
| **TOTAL bulletin**| —          | **4 412 359** |

Le bulletin somme toutes les tranches pour le même `SCO_DT_PAY`. Notre moteur
reproduit cette agrégation par `SUM` sur les colonnes numériques, en prenant
le premier non-null pour les champs d'identification.

---

## 6. Le bulletin — ce qui est imprimé et d'où vient chaque valeur

Le bulletin SEEG (cnx2603.pdf) est composé de :

### 6.1  En-tête (identification)

| Champ bulletin | Source |
|---|---|
| Numéro de bulletin    | (Séquence au moment de l'impression ; pas dans les tables DB que nous avons besoin) |
| Période               | `M4SCO_HT_PAYS` joint sur `SCO_DT_ACCRUED = SCO_DT_PAY` (`SCO_NM_PAYFRA`) |
| Date de paiement      | `M4SCO_AC_HR_PERIOD.SCO_DT_PAY` |
| Matricule             | `STD_PERSON.STD_ID_PERSON` (= `STD_ID_HR` = `SCO_ID_HR`) |
| Nom et prénoms        | `STD_PERSON.STD_N_FAM_NAME_1` + `STD_N_FIRST_NAME` |
| Date de naissance     | `STD_PERSON.STD_DT_BIRTH` |
| N° CNSS               | `STD_PERSON.CGA_CNSS` |
| N° CNAMGS             | `STD_PERSON.STD_SS_NUMBER` |
| Date d'embauche       | `STD_HR_PERIOD.STD_DT_START` (min) |
| Ancienneté            | `STD_HR_PERIOD.SFR_DT_SENIORITY` |
| Conjoints / Enfants   | `STD_HR.CGA_NB_CONJOINT` / `CGA_NB_ENFANT` |
| Parts fiscales        | `M4SFR_AC_HR_PERIOD.CGA_NB_PART_FISCAL` |
| Collège (E/M/C)       | `M4SFR_AC_HR_PERIOD.CGA_ID_COLLEGE` |
| Cat. conv.            | `M4SFR_AC_HR_PERIOD.CGA_ID_CAT_CONV` |
| Échelon               | `M4SFR_AC_HR_PERIOD.CGA_ID_ECH_SALAIRE` |
| Direction / Service   | `CGA_ID_DIRECTION` / `CGA_ID_CODE_SERVIC` |
| Unité                 | `CGA_ID_WORK_UNIT` |
| Province              | `CGA_ID_PROVINCE` |
| Banque                | `M4SCO_PERSON_BANK` |

### 6.2  Tableau 1 — Gains imposables (BRUT IMPOSABLE)

| Rubrique | Assiette | Taux | Montant |
|---|---|---|---|
| Salaire de base                | `CGA_BAS_SAL_DU_MOI`     |  —                  | `CGA_MNT_SAL_DU_MOI` |
| Ancienneté                     | `CGA_BAS_ANC`            | `CGA_RTE_ANC`       | `CGA_MNT_ANC`        |
| Prime d'assiduité              | `CGA_BAS_PRM_ASSIDU`     | `CGA_RTE_PRM_ASSIDU`| `CGA_MNT_PRM_ASSIDU` |
| Indemnité de fonction          | `CGA_BAS_FONCTION`       | `CGA_RTE_INDEM_FONC`| `CGA_MNT_FONCTION`   |
| Indemnité de représentation    | `CGA_BAS_INDEM_REPR`     | `CGA_RTE_INDEM_REPR`| `CGA_MNT_INDEM_REPR` |
| Indemnité de formation         | `CGA_BAS_IDEM_FORM`      | `CGA_RTE_INDEM_FORM`| `CGA_MNT_IDEM_FORM`  |
| Indemnité de stage             | …                        | `CGA_RTE_INDEM_STAGE`| …                   |
| Avantages en nature (imposable)| `CGA_BAS_AV_NAT`         | `CGA_RTE_AV_NAT`    | `CGA_MNT_AV_NAT`     |
| Heures supplémentaires (×8 taux)| `CGA_RT_MAJO_HRS_N_`, …  | divers              | divers               |
| Congés payés                   | `CGA_BAS_PROV_CP_*`      | `CGA_RTE_RET_ANT_CP`| `CGA_BRUT_CP`        |
| **TOTAL BRUT**                 |                          |                     | **`CGA_TOT_BRUT`**   |

### 6.3  Tableau 2 — Cotisations salariales

| Rubrique | Assiette | Taux | Montant |
|---|---|---|---|
| CNSS salariale  | `CGA_MNT_BASE_CNSS`  | `CGA_RTE_CNSS_EMP`   (5%)   | `CGA_MNT_CNSS_EMP` |
| CNAMGS salariale| `CGA_TOT_BAS_CNSS`   | `CGA_RTE_CNAMGS_EMP` (2%)   | `CGA_MNT_CNAMGS_EMP` |
| TCS             | `CGA_BAS_TCS`        | (barème)                    | `CGA_MNT_TCS` |
| IRPP / ISR      | `CGA_BAS_IRPP`       | `CGA_RTE_ISR_TOT`   (35%)   | `CGA_ISR` |
| **TOTAL retenues**|                    |                             | (somme) |

### 6.4  Tableau 5 — Indemnités non imposables (rajoutées au net)

| Rubrique | Montant |
|---|---|
| Indemnité de transport            | `CGA_MNT_INDEM_TRAN` |
| Indemnité de logement non imposable| `CGA_MNT_LOG_T_NIMP` |
| Indemnité de véhicule non imposable| `CGA_MNT_VEH_T_NIMP` |
| Indemnité de représentation/CASI  | `CGA_MNT_CASI_RS` |
| Total non imposables              | `CGA_TOT_IND_N_IMP` |

### 6.5  Tableau 9 — Cotisations patronales (pour mémoire)

| Rubrique | Assiette | Taux | Montant |
|---|---|---|---|
| CNSS patronale  | `CGA_MNT_BASE_CNSS` | `CGA_RTE_CNSS_COMP`  (18%)  | `CGA_MNT_CNSS_COMP` |
| CNAMGS patronale| `CGA_TOT_BAS_CNSS`  | `CGA_RTE_CNAMGS_COM` (4.1%) | `CGA_MNT_CNAMGS_COM` |
| FNH             | `CGA_BAS_COTIS_FNH` | `CGA_RTE_COTIS_FNH`  (2%)   | `CGA_MNT_COTIS_FNH` |
| CFP             | `CGA_BAS_CFP_COMP`  | `CGA_RTE_CFP_COMP`   (0.5%) | `CGA_MNT_CFP_COMP` |
| Allocations familiales | (taux affiché) | `CGA_RTE_ALLOC_FAM` |  — |

### 6.6  Pied de bulletin — Récapitulatif

| Ligne | Source |
|---|---|
| TOTAL BRUT             | `CGA_TOT_BRUT` |
| TOTAL RETENUES         | Σ Tableau 2 |
| TOTAL NON IMPOSABLES   | `CGA_TOT_IND_N_IMP` |
| NET IMPOSABLE          | `CGA_TOT_NET` |
| **NET À PAYER**        | `M4SCO_AC_HR_PERIOD.SCO_NET` ≡ `M4SFR_AC_HR_PERIOD.CGA_TOT_NET_MOIS` |
| Cumul DAS (annuel)     | `CGA_CUM_DAS_TCS`, `CNSS_E`, `IND_NI`, `CONGES`, `INDIMP`, `AV_NAT`, `SALAIR` |

### 6.7  Pseudo-requête de génération (état actuel)

```sql
-- Un bulletin = un (salarié, date-paiement), sommant les tranches
WITH slices AS (
    SELECT *
      FROM M4PROD72.M4SFR_AC_HR_PERIOD
     WHERE SCO_ID_HR = :emp_id
       AND SCO_DT_PAY = :pay_date
)
SELECT
    -- Identification (constantes sur les tranches)
    MAX(CGA_ID_COLLEGE)        AS college,
    MAX(CGA_ID_CAT_CONV)       AS cat_conv,
    MAX(CGA_ID_ECH_SALAIRE)    AS echelon,
    MAX(CGA_ID_DIRECTION)      AS direction,
    MAX(CGA_NB_PART_FISCAL)    AS parts_fiscales,

    -- Gains
    SUM(CGA_MNT_SAL_DU_MOI)    AS salaire_base,
    SUM(CGA_MNT_ANC)           AS anciennete,
    SUM(CGA_MNT_PRM_ASSIDU)    AS prime_assiduite,
    SUM(CGA_MNT_AV_NAT)        AS av_nature,
    SUM(CGA_MNT_INDEM_TRAN)    AS transport,
    SUM(CGA_MNT_LOG_T_NIMP)    AS logement_nimp,
    SUM(CGA_MNT_VEH_T_NIMP)    AS vehicule_nimp,
    SUM(CGA_MNT_CASI_RS)       AS casi,
    SUM(CGA_TOT_BRUT)          AS total_brut,
    SUM(CGA_TOT_IND_N_IMP)     AS total_nimp,

    -- Cotisations salariales
    SUM(CGA_MNT_CNSS_EMP)      AS cnss_sal,
    SUM(CGA_MNT_CNAMGS_EMP)    AS cnamgs_sal,
    SUM(CGA_MNT_TCS)           AS tcs,
    SUM(CGA_ISR)               AS irpp,

    -- Cotisations patronales
    SUM(CGA_MNT_CNSS_COMP)     AS cnss_pat,
    SUM(CGA_MNT_CNAMGS_COM)    AS cnamgs_pat,
    SUM(CGA_MNT_COTIS_FNH)     AS fnh,
    SUM(CGA_MNT_CFP_COMP)      AS cfp,

    -- Net
    SUM(CGA_TOT_NET)           AS net_imposable,
    SUM(CGA_TOT_NET_MOIS)      AS net_a_payer
FROM slices;
```

---

## 7. Typologie structurelle des rubriques (modèles META4)

Par `Rubriqu_Paie.pdf` et confirmé par navigation dans `M4RCH_PI_TEMPLATES`,
chaque rubrique se conforme à **l'un des 8 modèles** :

| # | Modèle | Stocké comme | Exemple |
|---|---|---|---|
| a | Montant seul                       | `CGA_MNT_<x>` uniquement                | retenue ticket-resto |
| b | Droit + Montant                    | `CGA_DRT_<x>`, `CGA_MNT_<x>`           | acompte |
| c | Assiette × Taux                    | `CGA_BAS_<x>`, `CGA_RTE_<x>`, `CGA_MNT_<x>` | CNSS salariale |
| d | Droit + Assiette × Taux            | `CGA_DRT_<x>`, … | prime conditionnelle |
| e | Droit + Assiette + (NonImp/Imp split) | assiette + 2 montants                | indemnité logement |
| f | Droit + Assiette × Taux ETP        | + coef ETP                             | salaire de base ETP |
| g | Nombre × Taux                      | `CGA_NB_<x>`, `CGA_RTE_<x>`, `CGA_MNT_<x>` | heures sup |
| h | Assiette → Montant via formule complexe| LN4 dans `M4RCH_RULES3`             | IRPP, TCS |

---

## 8. Découvertes, anomalies et risques pour la migration

### 8.1  Choses qui sont plus simples que prévu

1. **Clé salarié unique.** `STD_ID_PERSON = STD_ID_HR = SCO_ID_HR`. Pas
   de soupe de jointures, pas d'ambiguïté clé-substituée-vs-métier.
2. **Le modèle de période est une table d'en-tête.** `M4SCO_HT_PAYS` est le registre
   de périodes canonique ; date de paiement = identité de période. Seulement
   **294 lignes** au total.
3. **La reproduction du bulletin est une requête.** Comme montré au §6.7 —
   pas besoin de ré-exécuter le moteur pour ré-imprimer.
4. **Le catalogue de rubriques est petit.** 356 rubriques dans
   `M4RCH_PAYROLL_ITEM`, dont seulement ~80 alimentent réellement le bulletin.

### 8.2  Choses qui sont plus difficiles que prévu

1. **Le stockage du bulletin est colonne-sage, pas ligne-sage.** La migration vers
   un modèle normal `payslip_lines(payslip_id, rubrique_code, base, taux, montant)`
   requiert le **dépivotage `M4SFR_AC_HR_PERIOD`** colonne par colonne. La convention
   de nommage (`CGA_BAS_<x>` / `CGA_RTE_<x>` / `CGA_MNT_<x>`) rend cela automatisable,
   mais plusieurs rubriques (p.ex. `CGA_BRUT_CP`, `CGA_NET_A_COMPTE`,
   `CGA_TOT_BS_RTE_JCP`) dévient du motif et doivent être mappées manuellement.
2. **La table « documentée » de lignes de paie est vide.** `M4SFR_HR_PER_B_PAY`
   a 0 lignes ; `M4SCO_PAYS` a 1. SEEG contourne les deux.
3. **Les champs de résumé standard ne sont pas remplis.** `SCO_TOT_EARNINGS` et
   `SCO_TOT_DEDUCTIONS` sur `M4SCO_AC_HR_PERIOD` sont toujours 0. Utilisez
   `SCO_NET` + `CGA_TOT_*` à la place.
4. **Les rappels vivent sur la même date de paiement.** Les bulletins multi-lignes
   (p.ex. 5849 avec 4 tranches) doivent être agrégés par `SCO_DT_PAY` et
   discriminés par `SCO_DT_START_SLICE`. Clé de tranche :
   `(ID_ORGANIZATION, SCO_ID_HR, SCO_OR_HR_PERIOD, SCO_DT_PAY, SCO_PAY_FREQ_PAY,
   ID_CURRENCY, SCO_DT_START_SLICE)`.
5. **Dénormalisation 8 voies dans `M4SCO_HR_ROLE`.** Les colonnes `SCO_01_…SCO_08_`
   effondrent 8 sous-entités (emploi, position, centre coûts, localisation, manager,
   équipe, responsabilité, salaire base) en une ligne. Le fractionnement sans risques
   requiert l'honneur de la sémantique d'ordre encodée dans le suffixe.
6. **Un transpileur LN4 → langage cible est nécessaire.** ~1 700 règles paie en
   source LN4. La plupart sont 1-3 lignes ; un transpileur compétent peut ingérer 80%+
   automatiquement. La règle IRPP au §5.2 est parmi les plus complexes.
7. **Datation effective + bitemporalité doivent être une décision modèle de première
   classe** avant la conception du schéma (utilisez `tstzrange` dans PostgreSQL, ou
   colonnes bi-temporelles).
8. **Clés étrangères logicielles.** Les clés étrangères sont documentées dans
   `M4RDC_RELATIONS` mais souvent pas appliquées. Ajoutez des contraintes explicites
   lors de l'ETL et rejetez les orphelins.
9. **Plusieurs tables aux supplémentaires.** Des tables comme `M4SCO_PAYMEN_ORDER_AP202410`,
   `M4SFR_AC_HR_PERIOD_AVAP202409`, `RAUD_*_20250513`, `_OWR`, `_OLD`,
   `TEMP_*` sont des snapshots pré-import — excluez du nouveau modèle.
10. **Migration charset.** `WE8MSWIN1252 → AL32UTF8` avertissements lors d'impdp.
    Vérifiez les accents français (é, è, à, ô, ç) dans les noms de personnes
    avant de déclarer complète.

### 8.3  Questions ouvertes (besoin de contribution SEEG avant verrouillage du modèle)

- Toutes les rubriques sont-elles en périmètre, ou seulement les ~80 réellement
  utilisées sur les bulletins ?
- Y a-t-il des remplacements dans `M4SCO_PERIO_VALUES` que nous n'avons pas vus
  en février 2026 ? Échantillonnez d'autres mois et salariés.
- Déclarations DSN/URSSAF-équivalentes — Gabon a-t-il un dépôt réglementaire ?
  Les tables `M4SCO_GL_*` le suggèrent ; besoin de spec.
- Gestion prêt / avance — candidats table : `M4SCO_LOAN_*` (pas encore inspectés).
  Le bulletin affiche `SCO_LOAN_PAY_OFF=164 000` pour le matricule 8141.
- Intégration temps-et-assiduité : y a-t-il un flux depuis un système TA séparé,
  ou `M4SFR_H_HR_WKH` est-il la source de vérité ?
- Fichier paramètre Conf.Paie.France6.0.pdf manquant — demander à SEEG pour
  valider le comportement réglementaire du côté français que nous pourrions avoir
  déduit.

---

## 9. Outillage produit pendant cet audit

| Chemin | But |
|---|---|
| [.tools/orq.py](.tools/orq.py)                | Assistant requête Oracle léger (driver thin `oracledb` Python). |
| [.tools/dump_bulletins.py](.tools/dump_bulletins.py) | Décharge toutes les colonnes non-zéro/null de `M4SCO_AC_HR_PERIOD` + `M4SFR_AC_HR_PERIOD` + `M4SCO_AC_HR_PERIO2` + données maître par salarié, par date paiement, dans `.bulletins/emp_<id>.json`. |
| [.tools/render_bulletin.py](.tools/render_bulletin.py) | Reproduit les bulletins texte depuis les données déchargées (validé contre cnx2603.pdf). |
| [.bulletins/](.bulletins)                     | Artefacts générés : 6 bulletins `.txt` + 6 décharges brutes `.json`. |
| [impdp_full.par](impdp_full.par)              | Fichier paramètre impdp avec `REMAP_TABLESPACE` + exclusions. |

---

## 10. Recommandations pour la nouvelle architecture (aperçu)

Ce sont des conclusions, pas des spécifications — la phase suivante les
transformera en schéma cible complet.

1. **Adopter un modèle normalisé de ligne de paie.** Remplacer la table
   large 679 colonnes par `payslip(id, employee_id, period_id, slice_index, …, total_*)`
   + `payslip_line(payslip_id, rubrique_code, base, taux, montant,
   classification)`. Générer depuis les colonnes `CGA_*` existantes par
   dépivotage piloté-par-préfixe.
2. **Adopter PostgreSQL avec modèles bitemporal.** Utilisez les colonnes
   `tstzrange` pour la datation effective ; multi-location native via `tenant_id` +
   sécurité au niveau des lignes ; JSONB pour la charge `CGA_*` creuse durant la
   fenêtre de migration.
3. **Externaliser le moteur de règles.** Transposer les règles LN4 vers un moteur
   de formule langage cible (tables de décision TypeScript, ou un petit DSL).
   Conserver les ~80 rubriques utilisées dans les bulletins en tant que
   formules de première classe avec tests unitaires utilisant les 6 bulletins
   de référence comme fixtures.
4. **Données de référence en premier, transactions en second.** Les 26
   Catégories Conventionnelles, 267 Échelons, barème IRPP, calendrier de
   périodes — ce sont des petits, à changement lent, et soutiennent tout.
   Transposer et geler avant les données transactionnelles.
5. **Traiter le mécanisme de rappel comme de première classe.** Modéliser la
   rétroactivité comme des tranches de première classe (`payslip.original_period_id`,
   `slice_kind ∈ {'current','retro'}`) — ne le cachez pas dans les totaux.
6. **Utiliser les 6 bulletins reproduits comme fixtures de régression.** Tout
   changement aux formules de rubrique doit re-reproduire les 6 bulletins au franc.

---

## Appendix A — Faits vérifiés en un coup d'œil

- Schéma source : `M4PROD72`, Oracle 11.2.0.4 AIX64, charset `WE8MSWIN1252`.
- Règles totales : **34 014** dans `M4RCH_RULES` ; **802 + 739 + 147 + 77 = 1 765**
  règles paie sur les quatre groupes `*_CALC`.
- Rubriques totales : **356** dans `M4RCH_PAYROLL_ITEM`.
- Largeur bulletin : **679 colonnes** dans `M4SFR_AC_HR_PERIOD`, dont ~170-200
  sont remplies par bulletin dans notre échantillon.
- Période : `Fevrier 2026` = `SCO_DT_ACCRUED='2026-02-25'` =
  `SCO_DT_PAY='2026-02-25'`.
- Barème IRPP (actif depuis 2010-03-01) : 8 tranches, taux supérieur 35% au-dessus
  de 916 668 FCFA par part fiscale.
- Cycle paie : mensuel (`SCO_ID_PAY_FREQ='004'`), jour paiement 25.
- Sources montant net (équivalentes) : `M4SCO_AC_HR_PERIOD.SCO_NET` =
  `M4SFR_AC_HR_PERIOD.CGA_TOT_NET_MOIS`.
