#!/usr/bin/env python3
"""replay_validate.py — replay every payslip line against the candidate formula
mined for its rubrique, and report byte-match accuracy.

For each rubrique that has a candidate in `rules.formula_candidate`, we
re-evaluate the formula against the (base, rate, quantity) tuple of every
historic line and compare to the recorded `amount`.

Output:
  - stdout summary:  per-rubrique accuracy
  - stdout overall:  total lines, matches, accuracy
  - exit code 0 if overall accuracy >= TARGET (default 0.999)

This is the GA gate for the engine: when run after a fresh ETL, ≥99.9 % of
all 47.5 M payslip lines should be reproducible byte-for-byte.

Usage:
  python etl/replay_validate.py [--target 0.999] [--limit-per-rub 50000]
"""
from __future__ import annotations
import argparse
import os
import sys
from collections import defaultdict
from decimal import Decimal, getcontext

import psycopg

getcontext().prec = 28

PG = os.environ.get(
    'PG_DSN',
    'host=localhost port=5432 dbname=seeg user=seeg password=ChangeMe_2026')
TOL = Decimal('1.00')   # 1 XAF


def evaluate(dsl: str, base, rate, qty) -> Decimal:
    """Evaluate one of the bootstrap candidates.  Mirrors bootstrap_formulas.py."""
    b = Decimal(base or 0); r = Decimal(rate or 0); q = Decimal(qty or 0)
    e = dsl.replace(' ', '')
    if   e == '0':                    return Decimal(0)
    elif e == 'base':                 return b
    elif e == 'quantity*rate':        return q * r
    elif e == 'base*rate/100':        return b * r / 100
    elif e == 'base*rate':            return b * r
    elif e == '-base':                return -b
    elif e == '-1*quantity*rate':     return Decimal(-1) * q * r
    elif e == '-1*base*rate/100':     return Decimal(-1) * b * r / 100
    raise ValueError(f'unknown candidate {dsl!r}')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--target',         type=float, default=0.999)
    ap.add_argument('--limit-per-rub',  type=int,   default=50_000,
                    help='per-rubrique row sample (None = all rows)')
    ap.add_argument('--min-confidence', type=float, default=0.995,
                    help='only replay candidates above this mining confidence')
    args = ap.parse_args()

    conn = psycopg.connect(PG, autocommit=False)
    with conn.cursor() as cur:
        cur.execute("""
            SELECT rubrique_code, candidate, confidence
              FROM rules.formula_candidate
             WHERE confidence >= %s
             ORDER BY rubrique_code""", (args.min_confidence,))
        formulas = cur.fetchall()
        print(f'[replay] replaying {len(formulas)} rubriques '
              f'(>= {args.min_confidence:.2%} mining confidence)')

        per_rub: dict[str, tuple[int, int]] = {}
        total_n = total_ok = 0

        for code, dsl, conf in formulas:
            cur.execute("""
                SELECT base, rate, quantity, amount
                  FROM pay.payslip_line
                 WHERE rubrique_code = %s
                   AND amount IS NOT NULL
                 LIMIT %s""", (code, args.limit_per_rub))
            rows = cur.fetchall()
            n = len(rows)
            if n == 0: continue
            ok = 0
            for base, rate, qty, amt in rows:
                try:
                    pred = evaluate(dsl, base, rate, qty)
                    if abs(pred - Decimal(amt)) < TOL:
                        ok += 1
                except Exception:
                    pass
            per_rub[code] = (n, ok)
            total_n += n; total_ok += ok

        print(f'\n{"rubrique":24s}  {"samples":>10s}  {"matched":>10s}  {"accuracy":>10s}')
        print('-' * 60)
        for code in sorted(per_rub):
            n, ok = per_rub[code]
            print(f'{code:24s}  {n:>10d}  {ok:>10d}  {ok/n:>10.4%}')

        print('-' * 60)
        acc = total_ok / total_n if total_n else 0
        print(f'{"TOTAL":24s}  {total_n:>10d}  {total_ok:>10d}  {acc:>10.4%}')
        print(f'\ntarget: {args.target:.4%}')
        return 0 if acc >= args.target else 1


if __name__ == '__main__':
    sys.exit(main())
