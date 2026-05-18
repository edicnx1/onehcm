# SEEG Payroll DSL — grammar (v1)

## Goals

* **Single-expression formulas.** A formula evaluates to one numeric/boolean
  value. No statements, no loops, no recursion.
* **Pure & deterministic.** No I/O, no random, no time-of-day. The only
  external context is what the runner injects (inputs, look-ups, prior outputs).
* **French-friendly identifiers.** `salaire_brut`, `prime_anciennete`, etc.
* **Exact decimals.** All numbers are `decimal(30, 8)` until rounded; rounding
  is explicit.
* **Stable, machine-parseable.** A 200-line recursive-descent parser is
  enough.

## EBNF

```ebnf
program     = decl { decl } ;
decl        = "formula" ident "v" integer ":" expr ;

expr        = let_expr | if_expr | or_expr ;

let_expr    = "let" ident "=" expr "in" expr ;

if_expr     = "if" expr "then" expr "else" expr ;

or_expr     = and_expr   { ( "or" )  and_expr } ;
and_expr    = not_expr   { ( "and" ) not_expr } ;
not_expr    = [ "not" ] cmp_expr ;
cmp_expr    = add_expr [ ( "=" | "<>" | "<" | "<=" | ">" | ">=" ) add_expr ] ;
add_expr    = mul_expr   { ( "+" | "-" ) mul_expr } ;
mul_expr    = unary_expr { ( "*" | "/" ) unary_expr } ;
unary_expr  = [ "-" | "+" ] primary ;
primary     = number
            | string
            | "true" | "false" | "null"
            | call
            | ident                       (* variable reference *)
            | "(" expr ")"
            ;

call        = ident "(" [ arg { "," arg } ] ")" ;
arg         = expr ;

number      = digit { digit | "_" } [ "." digit { digit | "_" } ] ;
string      = '"' { any-char-except-"\" } '"' ;
ident       = letter { letter | digit | "_" } ;
```

## Reserved keywords

`formula`, `let`, `in`, `if`, `then`, `else`, `and`, `or`, `not`, `true`,
`false`, `null`, `v` (in `vN` formula version).

## Built-in functions (whitelist)

| Function | Signature | Purpose |
|---|---|---|
| `min(a, b, …)`              | `(num, num, …) → num`                    | minimum |
| `max(a, b, …)`              | `(num, num, …) → num`                    | maximum |
| `abs(x)`                    | `(num) → num`                            | absolute value |
| `round(x, dp = 0)`          | `(num, int?) → num`                      | bankers' rounding |
| `floor(x)` / `ceil(x)`      | `(num) → num`                            | trunc/round-up |
| `sign(x)`                   | `(num) → num`                            | -1 / 0 / 1 |
| `pow(x, n)`                 | `(num, num) → num`                       | exponent |
| `coalesce(a, b, …)`         | `(num?, num?, …) → num`                  | first non-null |
| `irpp_bracket(income, dt)`  | `(num, date) → num`                      | look-up `core.tax_irpp_bracket` |
| `cnss_rate(category, dt)`   | `(string, date) → num`                   | look-up `core.contribution_rate` |
| `cnamgs_rate(category, dt)` | `(string, date) → num`                   | look-up `core.contribution_rate` |
| `salary_grid(cat, ech, dt)` | `(int, int, date) → num`                 | look-up `core.salary_grid` |
| `months_between(a, b)`      | `(date, date) → num`                     | calendar months |
| `years_between(a, b)`       | `(date, date) → num`                     | calendar years (full) |
| `prior(rubrique_code)`      | `(string) → num`                         | result of an earlier rubrique in the same payslip |
| `cumul_ytd(rubrique_code)`  | `(string) → num`                         | year-to-date sum from `pay.cumul_das` |

Anything else parses but **fails at evaluation** with `unknown_function`.
The whitelist lives in [Seeg.Engine/Builtins/](../backend/Seeg.Engine/Builtins/).

## Inputs (variables resolvable from context)

Names available to every formula (the *evaluation context*):

| Name              | Type   | Origin                                  |
|-------------------|--------|-----------------------------------------|
| `pay_date`        | date   | `pay.period.pay_date`                   |
| `period_start`    | date   | `pay.period.period_start`               |
| `period_end`      | date   | `pay.period.period_end`                 |
| `salaire_grille`  | num    | `core.salary_grid` look-up via assignment |
| `fte_ratio`       | num    | `hr.assignment.fte_ratio`               |
| `cat_conv_id`     | int    | `hr.assignment.cat_conv_id`             |
| `echelon`         | int    | `hr.assignment.echelon`                 |
| `csp_code`        | string | `hr.assignment.csp_code` (`college`)    |
| `anciennete_years`| num    | `years_between(date_embauche, pay_date)`|
| `nbr_enfants`     | int    | `hr.person.nb_dependants`               |
| `brut_imposable`  | num    | `prior('BRUT_IMPOSABLE')`               |
| `net_imposable`   | num    | `prior('NET_IMPOSABLE')`                |

The full list is generated from the `pay.rubrique` catalog at
**formula-compile** time, so a typo (`net_immposable`) fails fast.

## Examples

```
# 1.  Simple base × FTE
formula salaire_base v1 :
    salaire_grille * fte_ratio

# 2.  Anciennete: +1% per full year, capped at 30%
formula prime_anciennete v1 :
    salaire_base * min(anciennete_years, 30) / 100

# 3.  CNSS salarié 2.5% capped at 1 500 000 XAF
formula cnss_salarie v1 :
    round(min(brut_imposable, 1_500_000) * cnss_rate(csp_code, pay_date) / 100, 0)

# 4.  IRPP via bracket lookup
formula irpp v1 :
    irpp_bracket(net_imposable, pay_date)

# 5.  Conditional gain (only paid in December)
formula prime_noel v1 :
    if months_between(pay_date, period_end) = 0
       and round(pay_date, 0) >= round(make_date(year(pay_date), 12, 1), 0)
    then salaire_base
    else 0
```

## Compilation pipeline

```
text  ──Lexer──>  Tokens  ──Parser──>  AST (immutable record)
                                          │
                                          ├─ Validator: input names exist,
                                          │             called functions are
                                          │             whitelisted, types
                                          │             align.
                                          ▼
                                   Cached compiled AST
                                          │
                                          ▼
                          Evaluator(context: IContext)
                                          │
                                          ▼
                                       decimal
```

The validator runs once at startup (and on `POST /v1/admin/formulas/reload`),
keeping the per-payslip eval path zero-allocation for primitives.

## Versioning & effective-dating

Each formula is keyed by `(code, version)` with a `daterange` of validity:

```sql
INSERT INTO rules.formula (code, version, dsl_source, output_kind, effective_period)
VALUES ('CNSS_SAL', 1,
        'min(brut_imposable, 1_500_000) * 0.025',
        'amount',
        '[2023-01-01,2026-01-01)');
INSERT INTO rules.formula (code, version, dsl_source, output_kind, effective_period)
VALUES ('CNSS_SAL', 2,
        'round(min(brut_imposable, 2_000_000) * 0.025, 0)',
        'amount',
        '[2026-01-01,)');
```

The runner picks the formula whose `effective_period @> pay_date`. Ambiguity
(overlapping periods on the same code) is forbidden by an `EXCLUDE USING gist`
constraint we add in [sql/06_engine.sql](../sql/06_engine.sql).
