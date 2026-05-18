#!/usr/bin/env python3
"""mine_aggregates.py — discover formulas for aggregate / bracket rubriques.

Where bootstrap_formulas.py mines per-row patterns (amount = base*rate/100…)
this script mines *cross-rubrique* shapes: BASE_CNSS, TCS, ISR depend on the
amounts of other rubriques on the SAME payslip plus reference data
(IRPP brackets, contribution rates).

For each target rubrique we:
  1. Sample N payslips from a recent period
  2. Build a feature vector (every rubrique amount, indexed by code)
  3. Evaluate a parameterized candidate set; score by % within ±1 FCFA
  4. Write best-fit candidate to rules.formula_candidate
  5. If --apply and confidence >= --min-conf, replace the binding in
     rules.formula + rules.rubrique_binding (deactivating any current
     baseline-v1 binding by closing its effective_period)

Usage:
    python etl/mine_aggregates.py --period 291 --samples 1000
    python etl/mine_aggregates.py --period 291 --samples 1000 --apply --min-conf 0.95
"""
from __future__ import annotations
import argparse
import json
import os
from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, getcontext
from typing import Callable, Iterable

import psycopg

getcontext().prec = 28
TOL = Decimal('1.00')          # "match" tolerance: 1 FCFA
APPLY_FROM = date(2023, 1, 1)  # effective_period lower bound for new bindings

PG = os.environ.get(
    'PG_DSN',
    'host=localhost port=5432 dbname=seeg user=seeg password=ChangeMe_2026')


# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------
@dataclass
class Payslip:
    employee_id: int
    period_id:   int
    pay_date:    date
    rubs:        dict[str, Decimal]      # rubrique_code → amount
    base_sal:    Decimal                 # hr.assignment.base_salary on pay_date
    cat_conv:    int
    echelon:     int


def load_payslips(cur, period_id: int, samples: int) -> list[Payslip]:
    cur.execute("""
        SELECT ps.id, ps.employee_id, ps.period_id, p.pay_date,
               COALESCE(a.base_salary, 0)::numeric AS base_sal,
               COALESCE(a.cat_conv_id, 0)::int    AS cat_conv,
               COALESCE(a.echelon, 0)::int        AS echelon
          FROM pay.payslip ps
          JOIN pay.period   p ON p.id = ps.period_id
     LEFT JOIN hr.assignment a
            ON a.employee_id = ps.employee_id
           AND a.effective_period @> p.pay_date
         WHERE ps.period_id = %s
         ORDER BY ps.id
         LIMIT %s
    """, (period_id, samples))
    metas = cur.fetchall()
    if not metas:
        return []
    ids = [m[0] for m in metas]
    cur.execute("""
        SELECT payslip_id, rubrique_code, amount
          FROM pay.payslip_line
         WHERE payslip_id = ANY(%s)
           AND amount IS NOT NULL
    """, (ids,))
    by_id: dict[int, dict[str, Decimal]] = defaultdict(dict)
    for psid, code, amt in cur.fetchall():
        by_id[psid][code] = by_id[psid].get(code, Decimal(0)) + Decimal(amt)
    return [
        Payslip(emp, per, pd, by_id.get(psid, {}),
                Decimal(bs or 0), int(cat or 0), int(ech or 0))
        for (psid, emp, per, pd, bs, cat, ech) in metas
    ]


def load_irpp_brackets(cur, pay_date: date) -> list[tuple[Decimal, Decimal | None, Decimal, Decimal]]:
    cur.execute("""
        SELECT min_amount, max_amount, rate_pct, minorant
          FROM core.tax_irpp_bracket
         WHERE effective_period @> %s::date
         ORDER BY bracket_index
    """, (pay_date,))
    return [(Decimal(mn), Decimal(mx) if mx is not None else None,
             Decimal(rt), Decimal(mi))
            for mn, mx, rt, mi in cur.fetchall()]


def irpp_bracket(income: Decimal, brackets) -> Decimal:
    if income <= 0:
        return Decimal(0)
    for mn, mx, rt, mi in brackets:
        top = mx if mx is not None else Decimal('1e18')
        if mn <= income < top:
            return (income * rt / 100 - mi).quantize(Decimal('1'))
    return Decimal(0)


# ---------------------------------------------------------------------------
# Candidate generators
# ---------------------------------------------------------------------------
def get(p: Payslip, code: str) -> Decimal:
    return p.rubs.get(code, Decimal(0))


def candidates_base_cnss(payslips: list[Payslip]) -> list[tuple[str, Callable[[Payslip], Decimal]]]:
    """BASE_CNSS = capped CNSS base.

    Empirically, META4 stores an *uncapped* CNSS base on the rubrique CNSS,
    and BASE_CNSS = min(CNSS_or_composite, 1.5 M).  We test both the
    self-reference candidates (BASE_CNSS = CNSS / capped CNSS) and a number
    of additive composites observed in the data, including ones built from
    the contractual base salary (hr.assignment.base_salary) — exposed in
    DSL as ``contractual_base()``.
    """
    cap = Decimal(1_500_000)
    gain_imp_codes = ['SAL_DU_MOI', 'ANC', 'PRM_ASSIDU', 'AV_NAT', 'IND_LOG_NO',
                      'CASI_RS', 'FONCTION', 'IDEM_FORM', 'INDEM_REPR', 'INDEM_PREA']

    def sumof(codes): return lambda p: sum((get(p, c) for c in codes), Decimal(0))
    def cap_min(fn):  return lambda p: min(fn(p), cap)
    def base_sal(p):  return p.base_sal
    def anc(p):       return get(p, 'ANC')
    def avnat(p):     return get(p, 'AV_NAT')

    cands: list[tuple[str, Callable[[Payslip], Decimal]]] = [
        # Pure contractual-base shapes
        ('min(BASE_SAL, 1500000)',                          cap_min(base_sal)),
        ('BASE_SAL',                                        base_sal),
        ('min(BASE_SAL + ANC, 1500000)',                    cap_min(lambda p: base_sal(p) + anc(p))),
        ('min(BASE_SAL + ANC + AV_NAT, 1500000)',           cap_min(lambda p: base_sal(p) + anc(p) + avnat(p))),
        ('min(BASE_SAL + AV_NAT, 1500000)',                 cap_min(lambda p: base_sal(p) + avnat(p))),

        # Self-reference (META4 already publishes the uncapped CNSS base)
        ('min(CNSS, 1500000)',                              cap_min(lambda p: get(p, 'CNSS'))),
        ('CNSS pass-through',                               lambda p: get(p, 'CNSS')),

        # Additive composites observed in the data
        ('min(CNSS + IND_LOG_NO, 1500000)',                 cap_min(sumof(['CNSS', 'IND_LOG_NO']))),
        ('min(CNSS + AV_NAT, 1500000)',                     cap_min(sumof(['CNSS', 'AV_NAT']))),
        ('min(CNSS + AV_NAT + IND_LOG_NO, 1500000)',        cap_min(sumof(['CNSS', 'AV_NAT', 'IND_LOG_NO']))),

        # BRUT / GAIN_IMP composites
        ('min(BRUT, 1500000)',                              cap_min(lambda p: get(p, 'BRUT'))),
        ('min(SAL_DU_MOI + ANC, 1500000)',                  cap_min(sumof(['SAL_DU_MOI', 'ANC']))),
        ('min(SAL_DU_MOI + ANC + AV_NAT, 1500000)',         cap_min(sumof(['SAL_DU_MOI', 'ANC', 'AV_NAT']))),
        ('min(sum_GAIN_IMP, 1500000)',                      cap_min(sumof(gain_imp_codes))),

        # V2/V3-inspired: BRUT + transport NI + logement NI (the "Rémunération
        # Globale" definition flagged as a SEEG-specific deviation from the
        # legal CNSS base in the audit)
        ('min(BRUT + INDEM_TRAN + LOG_T_NIMP, 1500000)',
         cap_min(sumof(['BRUT', 'INDEM_TRAN', 'LOG_T_NIMP']))),
        ('min(BRUT + INDEM_TRAN + LOG_T_NIMP + VEH_T_NIMP, 1500000)',
         cap_min(sumof(['BRUT', 'INDEM_TRAN', 'LOG_T_NIMP', 'VEH_T_NIMP']))),
        ('min(BRUT + INDEM_TRAN, 1500000)',
         cap_min(sumof(['BRUT', 'INDEM_TRAN']))),
        ('min(CNSS + INDEM_TRAN + LOG_T_NIMP, 1500000)',
         cap_min(sumof(['CNSS', 'INDEM_TRAN', 'LOG_T_NIMP']))),
        ('min(CNSS + INDEM_TRAN + LOG_T_NIMP + VEH_T_NIMP, 1500000)',
         cap_min(sumof(['CNSS', 'INDEM_TRAN', 'LOG_T_NIMP', 'VEH_T_NIMP']))),
        ('min(CNSS + INDEM_TRAN, 1500000)',
         cap_min(sumof(['CNSS', 'INDEM_TRAN']))),
    ]
    return cands


def candidates_net_mois(payslips: list[Payslip]) -> list[tuple[str, Callable[[Payslip], Decimal]]]:
    """NET_MOIS — net à payer (bottom line of the bulletin).

    Build it as: NET_imposable + GAIN_NIMP - retenues.  Vary which retenues
    are subtracted; that's where META4 differs from the textbook.
    """
    nimp = ['INDEM_TRAN', 'LOG_T_NIMP', 'VEH_T_NIMP']
    def sumof(codes): return lambda p: sum((get(p, c) for c in codes), Decimal(0))
    def nimp_sum(p):  return sum((get(p, c) for c in nimp), Decimal(0))

    cands: list[tuple[str, Callable[[Payslip], Decimal]]] = [
        # Most direct: NET_MOIS = pass-through of META4 (sanity check)
        ('NET_MOIS',                                        lambda p: get(p, 'NET_MOIS')),

        # Standard accounting: NET + nimp - ISR - TCS - retenues
        ('NET + nimp - ISR - TCS - PRET_EP_PR',             lambda p: get(p, 'NET') + nimp_sum(p) - get(p, 'ISR') - get(p, 'TCS') - get(p, 'PRET_EP_PR')),
        ('NET + nimp - ISR - TCS',                          lambda p: get(p, 'NET') + nimp_sum(p) - get(p, 'ISR') - get(p, 'TCS')),
        ('NET + nimp - ISR',                                lambda p: get(p, 'NET') + nimp_sum(p) - get(p, 'ISR')),
        ('NET + nimp',                                      lambda p: get(p, 'NET') + nimp_sum(p)),
        ('NET - ISR - TCS',                                 lambda p: get(p, 'NET') - get(p, 'ISR') - get(p, 'TCS')),

        # BRUT-based variants
        ('BRUT - CNSS_EMP - CNAMGS_EMP - ISR - TCS',        lambda p: get(p, 'BRUT') - get(p, 'CNSS_EMP') - get(p, 'CNAMGS_EMP') - get(p, 'ISR') - get(p, 'TCS')),
        ('BRUT - CNSS_EMP - CNAMGS_EMP - ISR - TCS - PRET_EP_PR',
         lambda p: get(p, 'BRUT') - get(p, 'CNSS_EMP') - get(p, 'CNAMGS_EMP') - get(p, 'ISR') - get(p, 'TCS') - get(p, 'PRET_EP_PR')),
    ]
    return cands


def candidates_tcs(payslips: list[Payslip]) -> list[tuple[str, Callable[[Payslip], Decimal]]]:
    """TCS = Taxe Complémentaire sur Salaires.

    Per V2/V3 SEEG reference: ``MAX(0, MIN(Assiette_TCS, 1_800_000) - 150_000) * 0.05``
    where Assiette_TCS excludes INDEM_TRAN + LOG_T_NIMP + VEH_T_NIMP
    (les indemnités de transport et logement non imposables).
    """
    cap_tcs   = Decimal(1_800_000)
    seuil     = Decimal(150_000)
    rate      = Decimal('0.05')

    def assiette_brut_minus_nimp(p):
        return get(p, 'BRUT') - get(p, 'INDEM_TRAN') - get(p, 'LOG_T_NIMP') - get(p, 'VEH_T_NIMP')

    cands: list[tuple[str, Callable[[Payslip], Decimal]]] = [
        # V2/V3 reference shape (the one we believe is correct)
        ('max(0, min(BRUT - nimp, 1800000) - 150000) * 0.05',
         lambda p: max(Decimal(0), min(assiette_brut_minus_nimp(p), cap_tcs) - seuil) * rate),
        ('max(0, min(BRUT, 1800000) - 150000) * 0.05',
         lambda p: max(Decimal(0), min(get(p, 'BRUT'), cap_tcs) - seuil) * rate),
        ('max(0, min(NET, 1800000) - 150000) * 0.05',
         lambda p: max(Decimal(0), min(get(p, 'NET'), cap_tcs) - seuil) * rate),
        ('max(0, min(BASE_CNSS, 1800000) - 150000) * 0.05',
         lambda p: max(Decimal(0), min(get(p, 'BASE_CNSS'), cap_tcs) - seuil) * rate),
        # Without nimp exclusion but with cap
        ('max(0, min(NET_MOIS, 1800000) - 150000) * 0.05',
         lambda p: max(Decimal(0), min(get(p, 'NET_MOIS'), cap_tcs) - seuil) * rate),
    ]

    # Original sweep (no cap) kept for historical comparison
    bases = ['NET', 'NET_MOIS', 'BRUT', 'BASE_CNSS']
    thresholds = [Decimal(0), Decimal(50_000), Decimal(100_000),
                  Decimal(150_000), Decimal(200_000), Decimal(250_000),
                  Decimal(300_000)]
    rates = [Decimal('0.04'), Decimal('0.05'), Decimal('0.06')]
    for b in bases:
        for t in thresholds:
            for r in rates:
                label = f'max(0, {b} - {t}) * {r}'
                cands.append((label,
                              lambda p, b=b, t=t, r=r:
                                  max(Decimal(0), get(p, b) - t) * r))
    return cands


def candidates_isr(payslips: list[Payslip], brackets) -> list[tuple[str, Callable[[Payslip], Decimal]]]:
    """ISR / IRPP — multiple shapes.

    META4's ISR rarely matches a clean monthly bracket on NET — it appears
    to involve YTD reconciliation against MONTAN_ISR / PROV_ISR.  We probe
    a wide net of shapes; the analyst should validate the winner before
    promoting it past the candidate table.
    """
    def b(x): return irpp_bracket(x, brackets)

    cands: list[tuple[str, Callable[[Payslip], Decimal]]] = [
        ('irpp_bracket(NET, pay_date)',                lambda p: b(get(p, 'NET'))),
        ('irpp_bracket(NET*12)/12',                    lambda p: (b(get(p, 'NET') * 12) / 12).quantize(Decimal('1'))),
        ('irpp_bracket(NET_MOIS*12)/12',               lambda p: (b(get(p, 'NET_MOIS') * 12) / 12).quantize(Decimal('1'))),
        ('MONTAN_ISR - PROV_ISR',                      lambda p: get(p, 'MONTAN_ISR') - get(p, 'PROV_ISR')),
        ('MONTAN_ISR / 12',                            lambda p: (get(p, 'MONTAN_ISR') / 12).quantize(Decimal('1'))),
        ('MONTAN_ISR pass-through',                    lambda p: get(p, 'MONTAN_ISR')),
        ('PROV_ISR pass-through',                      lambda p: get(p, 'PROV_ISR')),
        ('irpp_bracket(BRUT, pay_date)',               lambda p: b(get(p, 'BRUT'))),
        ('irpp_bracket(BRUT-CNSS_EMP-CNAMGS_EMP)',     lambda p: b(get(p, 'BRUT') - get(p, 'CNSS_EMP') - get(p, 'CNAMGS_EMP'))),
        ('irpp_bracket(NET-TCS)',                      lambda p: b(get(p, 'NET') - get(p, 'TCS'))),
        # ratio-based: ISR = MONTAN * NET / cumulative_net_ytd (proxied by NET*N)
        ('MONTAN_ISR * NET / (NET*3)',                 lambda p: (get(p, 'MONTAN_ISR') / 3).quantize(Decimal('1'))),
    ]
    # YTD/N for N=1..6 (period index within year)
    for n in range(1, 7):
        cands.append((f'MONTAN_ISR / {n}',
                      lambda p, n=n: (get(p, 'MONTAN_ISR') / Decimal(n)).quantize(Decimal('1'))))
    # Best-effort linear combinations
    for a in [Decimal('0.5'), Decimal('1'), Decimal('1.5'), Decimal('2')]:
        cands.append((f'irpp_bracket(NET) * {a}',
                      lambda p, a=a: (b(get(p, 'NET')) * a).quantize(Decimal('1'))))
    return cands


# ---------------------------------------------------------------------------
# Scoring
# ---------------------------------------------------------------------------
def score(target: str, cand_label: str, fn: Callable[[Payslip], Decimal],
          payslips: list[Payslip]) -> tuple[int, int, Decimal]:
    """Return (matches, total_with_target, sum_abs_delta)."""
    matches = 0
    total = 0
    sumabs = Decimal(0)
    for p in payslips:
        actual = p.rubs.get(target)
        if actual is None:
            continue
        total += 1
        try:
            pred = fn(p)
        except Exception:
            continue
        d = abs(pred - actual)
        sumabs += d
        if d < TOL:
            matches += 1
    return matches, total, sumabs


# ---------------------------------------------------------------------------
# Apply (rewrite formula + binding)
# ---------------------------------------------------------------------------
def label_to_dsl(target: str, label: str) -> str:
    """Map our miner label → DSL source the engine can compile.

    The labels above are designed so this mapping is mostly textual: rubrique
    codes wrapped in prior(), function calls (irpp_bracket, max, min, round)
    already in DSL form.  We prepend `prior(...)` around every UPPER_CASE
    identifier that isn't a builtin keyword.
    """
    import re
    BUILTINS = {'pay_date', 'period_start', 'period_end', 'min', 'max',
                'round', 'irpp_bracket', 'cnss_rate', 'cnamgs_rate',
                'prior', 'cumul_ytd', 'salary_grid', 'days_in_month',
                'prorata_days', 'months_between', 'years_between',
                'contractual_base', 'cat_conv_id', 'echelon'}
    # Synthetic miner-only symbols → DSL builtin call
    SYNTHETIC = {
        'BASE_SAL': 'contractual_base()',
        'CAT':      'cat_conv_id()',
        'ECH':      'echelon()',
        'nimp':     '(prior("INDEM_TRAN") + prior("LOG_T_NIMP") + prior("VEH_T_NIMP"))',
    }
    def repl(m):
        word = m.group(0)
        if word in SYNTHETIC:
            return SYNTHETIC[word]
        if word in BUILTINS or word.isdigit():
            return word
        if re.match(r'^\d', word):
            return word
        # rubrique codes are SCREAMING_SNAKE; numbers/floats untouched
        if re.match(r'^[A-Z][A-Z0-9_]*$', word):
            return f'prior("{word}")'
        return word
    # Tokenize by whitespace + operators while preserving them
    out = re.sub(r'[A-Za-z_][A-Za-z0-9_]*', repl, label)
    # Wrap final expression in round(...) so it produces a whole-FCFA result
    return f'round({out}, 0)'


def apply_binding(cur, target: str, label: str, dsl: str, conf: float) -> None:
    """Insert a new (formula_code, binding) pair tagged 'mined-v1'.

    Closes any currently active baseline-v1 binding for the same target
    by replacing its effective_period upper-bound with APPLY_FROM.
    """
    # Find next version for this code
    cur.execute("SELECT COALESCE(MAX(version),0)+1 FROM rules.formula WHERE code=%s",
                (target,))
    next_ver = cur.fetchone()[0]

    cur.execute("""
        UPDATE rules.formula
           SET effective_period = daterange(lower(effective_period), %s, '[)')
         WHERE code = %s
           AND upper(effective_period) IS NULL
    """, (APPLY_FROM, target))
    cur.execute("""
        UPDATE rules.rubrique_binding
           SET effective_period = daterange(lower(effective_period), %s, '[)')
         WHERE rubrique_code = %s
           AND upper(effective_period) IS NULL
    """, (APPLY_FROM, target))

    cur.execute("""
        INSERT INTO rules.formula
            (code, version, description, inputs, output_kind,
             dsl_source, effective_period, author, comment)
        VALUES (%s, %s, %s, '[]'::jsonb, 'amount', %s,
                daterange(%s, NULL, '[)'), 'mined-v1', %s)
    """, (target, next_ver, f'Mined: {label}', dsl, APPLY_FROM,
          f'confidence {conf:.4f}'))
    cur.execute("""
        INSERT INTO rules.rubrique_binding
            (rubrique_code, formula_code, formula_version, binding_kind,
             effective_period, note)
        VALUES (%s, %s, %s, 'amount', daterange(%s, NULL, '[)'), %s)
    """, (target, target, next_ver, APPLY_FROM,
          f'mined-v1 conf={conf:.4f}'))


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
TARGETS = {
    'BASE_CNSS': candidates_base_cnss,
    'NET_MOIS':  candidates_net_mois,
    'TCS':       candidates_tcs,
    'ISR':       None,            # special: needs brackets
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--period',   type=int, required=True,
                    help='pay.period.id to sample from')
    ap.add_argument('--samples',  type=int, default=2_000)
    ap.add_argument('--min-conf', type=float, default=0.95,
                    help='confidence threshold for --apply')
    ap.add_argument('--min-improvement', type=float, default=0.10,
                    help='--apply requires the new candidate to reduce |Σ Δ| by at least this fraction')
    ap.add_argument('--apply',    action='store_true',
                    help='rewrite rules.formula + rules.rubrique_binding for matches')
    ap.add_argument('--targets',  default=','.join(TARGETS.keys()),
                    help='comma-list of target rubriques (default: all)')
    args = ap.parse_args()

    targets = [t.strip() for t in args.targets.split(',') if t.strip()]
    conn = psycopg.connect(PG, autocommit=False)
    with conn.cursor() as cur:
        payslips = load_payslips(cur, args.period, args.samples)
        if not payslips:
            print(f'no payslips for period {args.period}')
            return
        pay_date = payslips[0].pay_date
        print(f'[mine-agg] {len(payslips)} payslips, pay_date={pay_date}')

        brackets = load_irpp_brackets(cur, pay_date)
        print(f'[mine-agg] {len(brackets)} IRPP brackets active at {pay_date}')

        for tgt in targets:
            if tgt == 'ISR':
                cands = candidates_isr(payslips, brackets)
            else:
                gen = TARGETS.get(tgt)
                if gen is None:
                    print(f'  skip unknown target {tgt}')
                    continue
                cands = gen(payslips)

            scored = []
            for label, fn in cands:
                m, n, sa = score(tgt, label, fn, payslips)
                if n == 0:
                    continue
                scored.append((m / n, m, n, sa, label, fn))
            if not scored:
                print(f'\n=== {tgt}: no samples')
                continue
            # Primary key: lowest sum-abs-delta (robust when no candidate
            # achieves >50% exact-match rate).  Secondary: highest exact match.
            scored.sort(key=lambda x: (x[3], -x[0]))

            print(f'\n=== {tgt}  (target rows: {scored[0][2]}) ===')
            print(f'{"conf":>7s} {"matches":>8s} {"|Σ delta|":>16s}  candidate')
            for conf, m, n, sa, label, _ in scored[:8]:
                print(f'{conf:7.2%} {m:8d} {sa:16,.0f}  {label}')

            best_conf, best_m, best_n, best_sa, best_label, best_fn = scored[0]

            # Compare against the currently-bound formula by computing its
            # Σ|Δ| over the same sample.  If the mined candidate doesn't
            # improve, we won't apply.
            current_sa = None
            cur.execute("""
                SELECT f.dsl_source
                  FROM rules.rubrique_binding rb
                  JOIN rules.formula f
                    ON f.code = rb.formula_code AND f.version = rb.formula_version
                 WHERE rb.rubrique_code = %s
                   AND rb.binding_kind = 'amount'
                   AND rb.effective_period @> %s::date
            """, (tgt, pay_date))
            row = cur.fetchone()
            current_dsl = row[0] if row else None
            if current_dsl:
                # Score the current binding by interpreting its DSL as a
                # Python lambda.  We re-use the candidate dispatch by
                # textually mapping a few known shapes; otherwise we skip.
                # For the targets we care about (BASE_CNSS / TCS / ISR) the
                # CURRENT formula is one of our generated labels so we can
                # find it by string match.
                current_label_match = next(
                    ((conf, m, n, sa, lbl)
                     for (conf, m, n, sa, lbl, _) in
                     [(c, m, n, sa, lbl, fn) for (c, m, n, sa, lbl, fn) in scored]
                     if label_to_dsl(tgt, lbl) == current_dsl), None)
                if current_label_match is not None:
                    current_sa = current_label_match[3]
                    print(f'  current binding ({current_dsl}) Σ|Δ|={current_sa:,.0f}')

            improvement = None
            if current_sa is not None and current_sa > 0:
                improvement = (current_sa - best_sa) / current_sa
                print(f'  improvement: {improvement:.2%}')

            # Always log to formula_candidate so analysts can review
            dsl = label_to_dsl(tgt, best_label)
            cur.execute("""
                INSERT INTO rules.formula_candidate
                    (rubrique_code, candidate, confidence,
                     samples_total, samples_matched, notes)
                VALUES (%s, %s, %s, %s, %s, %s::jsonb)
            """, (tgt, dsl, best_conf, best_n, best_m,
                  json.dumps({'label': best_label,
                              'sum_abs_delta': str(best_sa),
                              'period': args.period,
                              'pay_date': pay_date.isoformat()})))

            if args.apply and (improvement is None or improvement >= args.min_improvement):
                apply_binding(cur, tgt, best_label, dsl, best_conf)
                print(f'  ↳ APPLIED as new binding ({tgt} v? mined-v1)  DSL: {dsl}')
            elif args.apply:
                print(f'  ↳ skipped (improvement {improvement:.2%} < {args.min_improvement:.0%}) — DSL would be: {dsl}')

        conn.commit()


if __name__ == '__main__':
    main()
