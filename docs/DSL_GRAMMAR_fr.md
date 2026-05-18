# DSL Paie SEEG — grammaire (v1)

## Objectifs

* **Formules à expression unique.** Une formule renvoie une valeur numérique
  ou booléenne. Pas d'instructions, de boucles ni de récursion.
* **Pure et déterministe.** Pas d'I/O, pas d'aléa, pas d'heure courante. Le
  seul contexte externe est ce que le runner injecte (entrées, look-ups,
  sorties précédentes).
* **Identifiants en français.** `salaire_brut`, `prime_anciennete`, etc.
* **Décimaux exacts.** Tous les nombres sont `decimal(30, 8)` jusqu'à
  l'arrondi ; l'arrondi est explicite.
* **Stable et machine-parsable.** Un parser à descente récursive de 200
  lignes suffit.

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
            | ident                       (* référence à une variable *)
            | "(" expr ")"
            ;

call        = ident "(" [ arg { "," arg } ] ")" ;
arg         = expr ;

number      = digit { digit | "_" } [ "." digit { digit | "_" } ] ;
string      = '"' { any-char-except-"\" } '"' ;
ident       = letter { letter | digit | "_" } ;
```

## Mots-clés réservés

`formula`, `let`, `in`, `if`, `then`, `else`, `and`, `or`, `not`, `true`,
`false`, `null`, `v` (dans `vN` du numéro de version).

## Fonctions intégrées (whitelist)

| Fonction                    | Signature                               | Rôle |
|-----------------------------|-----------------------------------------|------|
| `min(a, b, …)`              | `(num, num, …) → num`                   | minimum |
| `max(a, b, …)`              | `(num, num, …) → num`                   | maximum |
| `abs(x)`                    | `(num) → num`                           | valeur absolue |
| `round(x, dp = 0)`          | `(num, int?) → num`                     | arrondi banquier |
| `floor(x)` / `ceil(x)`      | `(num) → num`                           | trunc / arrondi haut |
| `sign(x)`                   | `(num) → num`                           | -1 / 0 / 1 |
| `pow(x, n)`                 | `(num, num) → num`                      | exposant |
| `coalesce(a, b, …)`         | `(num?, num?, …) → num`                 | premier non-null |
| `irpp_bracket(income, dt)`  | `(num, date) → num`                     | look-up `core.tax_irpp_bracket` |
| `cnss_rate(category, dt)`   | `(string, date) → num`                  | look-up `core.contribution_rate` |
| `cnamgs_rate(category, dt)` | `(string, date) → num`                  | look-up `core.contribution_rate` |
| `salary_grid(cat, ech, dt)` | `(int, int, date) → num`                | look-up `core.salary_grid` |
| `cat_conv_indemnity(code[, dt])` | `(string[, date]) → num`            | look-up `core.cat_conv_indemnity` pour l'agent courant |
| `months_between(a, b)`      | `(date, date) → num`                    | mois calendaires |
| `years_between(a, b)`       | `(date, date) → num`                    | années calendaires (pleines) |
| `prior(rubrique_code)`      | `(string) → num`                        | résultat d'une rubrique précédente du même bulletin |
| `cumul_ytd(rubrique_code)`  | `(string) → num`                        | cumul depuis le début de l'année (`pay.cumul_das`) |
| `sum_section(section_code)` | `(string) → num`                        | somme des rubriques d'une section (GAIN_IMP, COT_SAL…) |
| `fiscal_parts()`            | `() → num`                              | parts fiscales (situation familiale + enfants) |

Tout autre nom parse mais **échoue à l'évaluation** avec
`unknown_function`. La whitelist vit dans
[Seeg.Engine/Builtins/](../backend/Seeg.Engine/Builtins/).

## Entrées (variables résolvables depuis le contexte)

Noms disponibles à toute formule (le *contexte d'évaluation*) :

| Nom                | Type   | Origine                                  |
|--------------------|--------|------------------------------------------|
| `pay_date`         | date   | `pay.period.pay_date`                    |
| `period_start`     | date   | `pay.period.period_start`                |
| `period_end`       | date   | `pay.period.period_end`                  |
| `salaire_grille`   | num    | look-up `core.salary_grid` via affectation |
| `fte_ratio`        | num    | `hr.assignment.fte_ratio`                |
| `cat_conv_id`      | int    | `hr.assignment.cat_conv_id`              |
| `echelon`          | int    | `hr.assignment.echelon`                  |
| `csp_code`         | string | `hr.assignment.csp_code` (`college`)     |
| `anciennete_years` | num    | `years_between(date_embauche, pay_date)` |
| `nbr_enfants`      | int    | `hr.person.nb_dependants`                |
| `brut_imposable`   | num    | `prior('BRUT_IMPOSABLE')`                |
| `net_imposable`    | num    | `prior('NET_IMPOSABLE')`                 |

La liste complète est générée depuis `pay.rubrique` au moment de la
**compilation** ⇒ une faute (`net_immposable`) échoue immédiatement.

## Exemples

```
# 1.  Base × FTE
formula salaire_base v1 :
    salaire_grille * fte_ratio

# 2.  Ancienneté : +1 % par année pleine, plafonné à 30 %
formula prime_anciennete v1 :
    salaire_base * min(anciennete_years, 30) / 100

# 3.  CNSS salarié 2,5 % plafonné à 1 500 000 XAF
formula cnss_salarie v1 :
    round(min(brut_imposable, 1_500_000) * cnss_rate(csp_code, pay_date) / 100, 0)

# 4.  IRPP via tranche
formula irpp v1 :
    irpp_bracket(net_imposable, pay_date)

# 5.  Gain conditionnel (uniquement en décembre)
formula prime_noel v1 :
    if months_between(pay_date, period_end) = 0
       and round(pay_date, 0) >= round(make_date(year(pay_date), 12, 1), 0)
    then salaire_base
    else 0
```

## Pipeline de compilation

```
texte ──Lexer──> Tokens ──Parser──> AST (record immuable)
                                        │
                                        ├─ Validateur : entrées existent,
                                        │              fonctions whitelistées,
                                        │              types alignés.
                                        ▼
                                AST compilé en cache
                                        │
                                        ▼
                       Évaluateur(context: IContext)
                                        │
                                        ▼
                                     decimal
```

Le validateur s'exécute au démarrage (et sur
`POST /v1/admin/formulas/reload`), gardant l'évaluation par bulletin
zéro-allocation pour les primitifs.

## Versionning et effective-dating

Chaque formule est clé `(code, version)` avec un `daterange` de validité :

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

Le runner choisit la formule dont `effective_period @> pay_date`.
Les chevauchements sur le même code sont interdits par une contrainte
`EXCLUDE USING gist` ajoutée dans
[sql/06_engine.sql](../sql/06_engine.sql).
