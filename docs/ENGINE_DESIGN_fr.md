# Moteur de paie SEEG — conception

## 1. Ce que META4 a réellement livré (et pourquoi on ne peut pas transpiler)

Le dump Oracle (extrait par
[etl/extract_ln4.py](../etl/extract_ln4.py)) révèle que le moteur de calcul
de META4-PeopleNet a **trois couches**, dont seule la troisième est lisible :

| Couche | Table | Lignes | Contenu |
|---|---|---|---|
| 1. Primitives intégrées  | `M4RCH_LN4_FUNCTION` (+ `M4RCH_LN4_FUNC_ARG`) | 292 (+539 args) | Signatures uniquement — `Begin`, `End`, `Count`, `IfThenElse`, `clcSourceToNumber`, `curGetCurrencyExchangeRounded`, `ExecuteSQL`, … |
| 2. Phrases de calcul     | `M4RCH_SENT_CALCULU` | 1 650 emplacements / **216 distinctes** | Expressions tokenisées : `( -1 ) * #I`, `#F ( #C 3 , '-01-01' )`. `#F` = appel à une primitive, `#I` = entrée, `#C n` = constante |
| 3. Règles de paie | `M4RCH_RULES` filtré sur `SFR_HRPERIOD_CALC`/`SCO_HRPERIOD_CALC`/`CGA_*_2018` | 1 838 | Méta d'ordre/dispatch — `id_resource = engindll` confirme que le calcul réel tourne dans **une DLL C++ compilée (`engin.dll`) à laquelle nous n'avons pas accès**. |

Autrement dit : META4 stocke la **configuration**, mais le code exécutable
de ces primitives vit dans une DLL closed-source. Impossible donc de
« transpiler LN4 → C# » — il n'existe pas de source en clair.

### Ce que nous *pouvons* exploiter

Nous avons les **sorties** de ces calculs pour 506 156 bulletins × 47,5 M
lignes (déjà chargées dans `pay.payslip_line`). Pour chaque rubrique
calculée historiquement par META4 pour SEEG, on peut miner les données
pour reconstituer sa formule. C'est notre approche.

## 2. Stratégie de portage — trois pistes en parallèle

```
   ┌────────────────────────────────────────────────────────────────┐
   │ P I S T E   A — DSL (rules.formula)                            │
   │   Coder à la main ou miner la formule de chaque rubrique       │
   │   dans notre petit DSL. Voir §3 pour la grammaire.             │
   ├────────────────────────────────────────────────────────────────┤
   │ P I S T E   B — Données de référence déjà dans core.*          │
   │   Tranches IRPP, taux CNSS/CNAMGS, grille salariale, change…   │
   │   Déjà importées par la phase 1 d'ETL ; le moteur lit core.*   │
   ├────────────────────────────────────────────────────────────────┤
   │ P I S T E   C — Harnais de validation                          │
   │   Pour chaque (employé, période) historiquement calculée par   │
   │   META4, rejouer dans notre moteur et asserter l'égalité       │
   │   octet-à-octet sur `payslip_line.amount`. ≥ 99,99 % = GA.     │
   └────────────────────────────────────────────────────────────────┘
```

### Bootstrap depuis les données (Piste A)

Pour chaque rubrique avec N échantillons (`base, rate, quantity, amount`),
on teste des formules candidates par simplicité décroissante :

1. **Constante**         `amount = k`                         (variance < 1 XAF)
2. **Pass-through**      `amount = base`
3. **Quantité × taux**   `amount = quantity × rate`
4. **Base × taux /100**  `amount = base × rate / 100`         (rubrique en %)
5. **Base × taux**       `amount = base × rate`
6. **Tranche IRPP**      `amount = irpp(base)`                (matche `core.tax_irpp_bracket`)
7. **Plafond/seuil**     `amount = min(base, plafond) × rate / 100`
8. **Conditionnel**      `amount = base × rate / 100  if … else 0`
9. **Inconnu**           → revue humaine

Quand ≥ 99,5 % des échantillons collent à un candidat, on l'adopte et on
stocke la source DSL dans `rules.formula`. Le minage est dans
[etl/bootstrap_formulas.py](../etl/bootstrap_formulas.py).

La queue à 0,5 % est instruite cas par cas (pro-rata, embauche/départ,
corrections rétro — gérées par formules effective-datées dans
`rules.formula(code, version, effective_period)`).

## 3. Le DSL — voir [DSL_GRAMMAR_fr.md](DSL_GRAMMAR_fr.md)

Une formule est une expression unique produisant un numérique (ou booléen).
Les entrées sont référencées par nom (`base`, `rate`, `qty`, `fte`,
`salaire_de_base`, …) ; les tables de référence et les rubriques
précédentes sont aussi adressables.

Exemples :

```
# Salaire de base × FTE
formula salaire_base v1 :
    salaire_grille * fte_ratio

# CNSS salarié 2,5 % capé à 1 500 000 XAF
formula cnss_salarie v1 :
    min(brut_imposable, 1_500_000) * 0.025

# IRPP — par table (look-up dans core.tax_irpp_bracket effectif à pay_date)
formula irpp v1 :
    irpp_bracket(net_imposable, pay_date)

# Rappel conditionnel
formula rappel_anciennete v1 :
    if anciennete_years >= 10 then base * 0.05 else 0
```

Pourquoi un *petit* DSL plutôt que des arbres d'expressions SQL/C# ?

* **Auditabilité** — le calcul de paie doit être lu par les financiers, pas
  par des devs C#.
* **Effective-dating** — les formules changent chaque exercice ; les stocker
  en texte dans `rules.formula(code, version, effective_period)` rend le
  versionning trivial.
* **Sandboxé** — pas d'I/O, pas de récursion, déterministe ; sûr à évaluer
  en plein milieu d'une requête.
* **Testable** — `rules.formula_test` stocke `(inputs_json → output_attendu)` ;
  la CI les rejoue.

## 4. Architecture moteur (C#)

```
backend/Seeg.Engine/                     ← projet bibliothèque
 ├── Dsl/
 │    ├── Lexer.cs                       ← tokenisation
 │    ├── Parser.cs                      ← descente récursive → AST
 │    ├── Ast.cs                         ← Number, Var, BinOp, Call, If, Let
 │    └── Evaluator.cs                   ← parcours d'AST contre IContext
 ├── Builtins/
 │    ├── Math.cs                        ← min, max, round, abs, …
 │    ├── Brackets.cs                    ← irpp_bracket, cnss_bracket
 │    └── Date.cs                        ← months_between, years_between, …
 ├── Runner/
 │    ├── FormulaRepo.cs                 ← charge rules.formula par code+date
 │    ├── PayslipBuilder.cs              ← orchestre un (employé, période)
 │    └── EvaluationContext.cs           ← scope : entrées, sorties, refs
 └── Seeg.Engine.csproj
```

Surface HTTP — un seul endpoint :

```
POST /v1/periods/{periodId}/calculate   { employees?: [id, …], dryRun: bool }
GET  /v1/calculations/{runId}           → status, errors, byte-match summary
```

Implémenté dans
`backend/Seeg.Api/Endpoints/CalculationsEndpoints.cs`.
Les écritures passent par le rôle DB `seeg_engine` (pool dédié déjà
déclaré dans
[sql/02_roles_and_grants.sql](../sql/02_roles_and_grants.sql)).

## 5. Contrat de validation

Le moteur est « prêt » quand :

| Métrique                                                | Cible |
|---------------------------------------------------------|-------|
| `payslip.net_a_payer` byte-equal à META4                | ≥ 99,99 % |
| `payslip_line.amount` byte-equal à META4                | ≥ 99,95 % |
| Rubriques avec formule `unknown`                        | 0 (ou explicitement waivered) |
| Suite de régression `formula_test`                      | 100 % |
| Performance : recalcul plein-période, 8 146 employés    | ≤ 5 min (cible ≤ 90 s avec 8 workers) |

Les 6 bulletins de référence du `cnx2603.pdf` restent le smoke-test plancher.

## 6. Hors scope (différé)

* Conversion multi-devises (XAF en dur ; SEEG est mono-devise).
* Chaînes de rappel rétroactifs (`IS_RETROACTIVITY` / `ID_RETROAC`) —
  gérées par **périodes séparées** plutôt qu'un moteur de back-pay inline.
* Workflow / approbations (`M4RWF_*`) — couvert par le code applicatif.
* Reporting / DUCS / DSN — pipeline séparé.
