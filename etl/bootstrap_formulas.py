#!/usr/bin/env python3
"""bootstrap_formulas.py — derive a candidate DSL formula for every rubrique.

For every code in `pay.rubrique`, sample up to N rows from `pay.payslip_line`
(latest first) and test a small list of candidate formulas in order of
increasing complexity. The best (≥ MIN_CONFIDENCE) is recorded into
`rules.formula_candidate` with confidence and sample counts.

Candidates considered (in order):
    1. amount = 0                                               (zero)
    2. amount = base                                            (passthrough)
    3. amount = quantity * rate                                 (per-unit)
    4. amount = base * rate / 100                               (percent)
    5. amount = base * rate                                     (factor)
    6. amount = -base                                           (sign-flip)
    7. amount = -1 * quantity * rate                            (deduction qty)
    8. amount = -1 * base * rate / 100                          (deduction %)

A row "matches" a candidate if `|expected - actual| < TOL`. TOL is
1 XAF for amounts (whole-franc rounding in production).

Usage:
    python etl/bootstrap_formulas.py [--samples N] [--min-conf 0.995]
"""
from __future__ import annotations
import argparse
import math
import os
from collections import Counter
from decimal import Decimal, getcontext

import psycopg

getcontext().prec = 28
TOL = Decimal('1.00')

PG = os.environ.get(
    'PG_DSN',
    'host=localhost port=5432 dbname=seeg user=seeg password=ChangeMe_2026')


def candidates() -> list[tuple[str, str]]:
    """(label, dsl_expression) — order matters: simpler first."""
    return [
        ('zero',         '0'),
        ('passthrough',  'base'),
        ('quantity_rate','quantity * rate'),
        ('percent',      'base * rate / 100'),
        ('factor',       'base * rate'),
        ('neg_base',     '-base'),
        ('neg_qty_rate', '-1 * quantity * rate'),
        ('neg_percent',  '-1 * base * rate / 100'),
    ]


def evaluate(label: str, base, rate, qty, amount) -> bool:
    """Return True if the candidate matches this row."""
    b = Decimal(base or 0)
    r = Decimal(rate or 0)
    q = Decimal(qty  or 0)
    a = Decimal(amount or 0)
    try:
        if   label == 'zero':         pred = Decimal(0)
        elif label == 'passthrough':  pred = b
        elif label == 'quantity_rate':pred = q * r
        elif label == 'percent':      pred = b * r / 100
        elif label == 'factor':       pred = b * r
        elif label == 'neg_base':     pred = -b
        elif label == 'neg_qty_rate': pred = Decimal(-1) * q * r
        elif label == 'neg_percent':  pred = Decimal(-1) * b * r / 100
        else: return False
    except Exception:
        return False
    return abs(pred - a) < TOL


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--samples', type=int, default=2_000,
                    help='max rows per rubrique to sample')
    ap.add_argument('--min-conf', type=float, default=0.995,
                    help='minimum confidence to record a candidate')
    args = ap.parse_args()

    conn = psycopg.connect(PG, autocommit=False)
    with conn.cursor() as cur:
        cur.execute("SELECT code FROM pay.rubrique ORDER BY code")
        codes = [r[0] for r in cur.fetchall()]
        print(f'[mine] {len(codes)} rubriques in catalog')

        # Speed: sample once with a window function rather than N round-trips.
        cur.execute("TRUNCATE rules.formula_candidate")
        wrote = 0
        for code in codes:
            cur.execute("""
                SELECT base, rate, quantity, amount
                  FROM pay.payslip_line
                 WHERE rubrique_code = %s
                   AND amount IS NOT NULL
                 ORDER BY payslip_id DESC
                 LIMIT %s
            """, (code, args.samples))
            rows = cur.fetchall()
            if not rows:
                continue

            scores: list[tuple[str, str, int]] = []
            for label, dsl in candidates():
                hits = sum(1 for r in rows if evaluate(label, *r))
                scores.append((label, dsl, hits))

            scores.sort(key=lambda x: -x[2])
            label, dsl, hits = scores[0]
            conf = hits / len(rows)
            if conf >= args.min_conf:
                cur.execute("""
                    INSERT INTO rules.formula_candidate
                        (rubrique_code, candidate, confidence,
                         samples_total, samples_matched, notes)
                    VALUES (%s, %s, %s, %s, %s, %s::jsonb)
                """, (code, dsl, conf, len(rows), hits,
                       f'{{"label":"{label}"}}'))
                wrote += 1
            else:
                # Record best-effort even if below threshold (so analysts can review)
                cur.execute("""
                    INSERT INTO rules.formula_candidate
                        (rubrique_code, candidate, confidence,
                         samples_total, samples_matched, notes)
                    VALUES (%s, %s, %s, %s, %s, %s::jsonb)
                """, (code, dsl, conf, len(rows), hits,
                       f'{{"label":"{label}","status":"low_confidence"}}'))
        conn.commit()
        print(f'[mine] wrote candidates for {wrote} rubriques '
              f'(>= {args.min_conf:.2%} confidence)')

        # Summary by best candidate label
        cur.execute("""
            SELECT notes->>'label' AS label,
                   count(*) FILTER (WHERE confidence >= %s) AS strong,
                   count(*) FILTER (WHERE confidence <  %s) AS weak
              FROM rules.formula_candidate
             GROUP BY notes->>'label'
             ORDER BY strong DESC
        """, (args.min_conf, args.min_conf))
        print(f'\n{"label":18s}  {"strong":>8s}  {"weak":>8s}')
        for label, strong, weak in cur.fetchall():
            print(f'{label or "?":18s}  {strong:>8d}  {weak:>8d}')


if __name__ == '__main__':
    main()
