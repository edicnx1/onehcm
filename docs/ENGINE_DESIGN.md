# SEEG Payroll Engine — design

## 1. What META4 actually shipped (and why we cannot transpile)

The Oracle dump (extracted by [etl/extract_ln4.py](../etl/extract_ln4.py)) reveals
META4-PeopleNet's calculation engine has **three layers**, only the third of which
is human-readable:

| Layer | Table | Rows | Content |
|---|---|---|---|
| 1. Built-in primitives  | `M4RCH_LN4_FUNCTION` (+ `M4RCH_LN4_FUNC_ARG`) | 292 (+539 args) | Signatures only — `Begin`, `End`, `Count`, `IfThenElse`, `clcSourceToNumber`, `curGetCurrencyExchangeRounded`, `ExecuteSQL`, … |
| 2. Calculation sentences | `M4RCH_SENT_CALCULU` | 1,650 slots / **216 distinct** | Tokenised expressions: `( -1 ) * #I`, `#F ( #C 3 , '-01-01' )`, `#F ( #I , '1' , 'H' , '2' , 'F' )`. `#F` = call to a primitive, `#I` = input slot, `#C n` = constant slot |
| 3. Payroll rules | `M4RCH_RULES` filtered to `SFR_HRPERIOD_CALC`/`SCO_HRPERIOD_CALC`/`CGA_*_2018` | 1,838 | Order/dispatch metadata — `id_resource = engindll` confirms the actual math runs in **a compiled C++ binary (`engin.dll`) we do not have access to**. |

In other words: META4 stores **configuration**, but the executable code for
those primitives lives in a closed-source DLL. We therefore cannot
"transpile LN4 → C#" — there is no plain-text source to start from.

### What we *can* use

We have the **outputs** of those calculations for 506,156 payslips × 47.5M
lines (already loaded into `pay.payslip_line`). For every rubrique that
META4 ever computed for SEEG, we can mine the data to recover its formula.
That is the direction we take.

## 2. Porting strategy — three parallel tracks

```
   ┌────────────────────────────────────────────────────────────────┐
   │ T R A C K   A — DSL (rules.formula)                            │
   │   Hand-author or mine each rubrique's formula in our small DSL │
   │   See §3 for grammar.                                          │
   ├────────────────────────────────────────────────────────────────┤
   │ T R A C K   B — Reference data already in core.*               │
   │   IRPP brackets, CNSS/CNAMGS rates, salary grid, exchange…     │
   │   Already imported by ETL phase 1; engine reads via core.*     │
   ├────────────────────────────────────────────────────────────────┤
   │ T R A C K   C — Validation harness                             │
   │   For every (employee, period) historically calculated by      │
   │   META4, replay through our engine and assert exact match on   │
   │   `payslip_line.amount`. ≥ 99.99 % byte-match is GA criterion. │
   └────────────────────────────────────────────────────────────────┘
```

### Bootstrap from data (Track A)

For each rubrique with N payslip-line samples (`base, rate, quantity, amount`),
we test candidate formulas in order of decreasing simplicity:

1. **Constant**         `amount = k`                         (k variance < 1 XAF)
2. **Pass-through**     `amount = base`
3. **Quantity × rate**  `amount = quantity × rate`
4. **Base × rate /100** `amount = base × rate / 100`         (% rubrique)
5. **Base × rate**      `amount = base × rate`
6. **IRPP bracket fn**  `amount = irpp(base)`                (matches `core.tax_irpp_bracket`)
7. **Floor/ceil slab**  `amount = min(base, plafond) × rate / 100`
8. **Conditional**      `amount = base × rate / 100  if … else 0`
9. **Unknown**          → flagged for human review

Where ≥ 99.5 % of samples match a candidate, we adopt it and store the
formula's DSL source in `rules.formula`. The mining script is
[etl/bootstrap_formulas.py](../etl/bootstrap_formulas.py).

The 0.5 % tail is investigated case-by-case (typically pro-rata months,
hire/leave, retroactive corrections — handled with effective-dated formula
versions in `rules.formula(code, version, effective_period)`).

## 3. The DSL — see [DSL_GRAMMAR.md](DSL_GRAMMAR.md)

A formula is a single expression that produces a numeric (or boolean) value.
Inputs are referenced by name (`base`, `rate`, `qty`, `fte`, `salaire_de_base`,
…); reference tables and prior rubrique results are also addressable.

Example formulas:

```
# Salaire de base × FTE
formula salaire_base v1 :
    salaire_grille * fte_ratio

# CNSS salarié 2.5 % capé à 1 500 000 XAF
formula cnss_salarie v1 :
    min(brut_imposable, 1_500_000) * 0.025

# IRPP — table-driven (look-up in core.tax_irpp_bracket effective at pay_date)
formula irpp v1 :
    irpp_bracket(net_imposable, pay_date)

# Conditional rappel
formula rappel_anciennete v1 :
    if anciennete_years >= 10 then base * 0.05 else 0
```

Why a *small* DSL rather than re-using SQL/C# expression trees:

* **Auditability** — payroll math has to be readable by a finance team, not by C# devs.
* **Effective-dating** — formulas change every fiscal year; storing them as text in `rules.formula(code, version, effective_period)` makes versioning trivial.
* **Sandboxed** — no I/O, no recursion, deterministic; safe to evaluate inside a request.
* **Cheap to test** — `rules.formula_test` stores `(inputs_json → expected_output)`; CI replays them.

## 4. Engine architecture (C#)

```
backend/Seeg.Engine/                     ← new class library project
 ├── Dsl/
 │    ├── Lexer.cs                       ← tokeniser
 │    ├── Parser.cs                      ← recursive-descent → Expression AST
 │    ├── Ast.cs                         ← Number, Var, BinOp, Call, If, Let
 │    └── Evaluator.cs                   ← tree-walks the AST against IContext
 ├── Builtins/
 │    ├── Math.cs                        ← min, max, round, abs, …
 │    ├── Brackets.cs                    ← irpp_bracket, cnss_bracket
 │    └── Date.cs                        ← months_between, years_between, …
 ├── Runner/
 │    ├── FormulaRepo.cs                 ← loads rules.formula by code+date
 │    ├── PayslipBuilder.cs              ← orchestrates one (employee, period)
 │    └── EvaluationContext.cs           ← scope: inputs, prior outputs, refs
 └── Seeg.Engine.csproj
```

The HTTP surface is one endpoint:

```
POST /v1/periods/{periodId}/calculate   { employees?: [id, …], dryRun: bool }
GET  /v1/calculations/{runId}           → status, errors, byte-match summary
```

Implemented in `backend/Seeg.Api/Endpoints/CalculationsEndpoints.cs`.
Writes go through the `seeg_engine` DB role (separate pool already declared
in [sql/02_roles_and_grants.sql](../sql/02_roles_and_grants.sql)).

## 5. Validation contract

The engine is "ready" when:

| Metric                                          | Target |
|-------------------------------------------------|--------|
| `payslip.net_a_payer` byte-equal to META4       | ≥ 99.99 % |
| `payslip_line.amount`  byte-equal to META4      | ≥ 99.95 % |
| Rubriques with `unknown` formula                | 0 (or explicitly waivered) |
| `formula_test` regression suite                 | 100 % pass |
| Performance: full-period recalc, 8,146 employees| ≤ 5 minutes (target ≤ 90 s with 8 workers) |

The 6 reference bulletins from cnx2603.pdf remain the smoke-test floor.

## 6. Out of scope (deferred)

* Multi-currency conversion (we hard-code XAF; META4's `M4RCH_LN4_FUNCTION` exposes `curGetCurrencyExchangeRounded` but SEEG is single-currency).
* Retro-active rappel chains (META4's `IS_RETROACTIVITY` / `ID_RETROAC`) — handled by **separate periods** in our model rather than in-line back-pay engine.
* Workflow / approval routing (META4's `M4RWF_*`) — covered by application code, not the engine.
* Reporting / DUCS / DSN exports — separate pipeline.
