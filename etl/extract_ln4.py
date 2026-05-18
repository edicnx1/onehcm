#!/usr/bin/env python3
"""extract_ln4.py — pull the META4 calculation metadata out of the Oracle dump.

Outputs four artefacts under ./out/ln4/:
  - functions.json    — 292 LN4 built-in primitives + their argument signatures
  - sentences.json    — 1,650 calculation sentences (tokenised: #F/#I/#C)
  - rules_inventory.csv — rule TI/method/item counts (which rule sets touch payroll)
  - payroll_rules.json  — the SFR_HRPERIOD_CALC + SCO_HRPERIOD_CALC + CGA_*_2018 subset

These are reference artefacts for engine porting (they are NOT runnable code).
The actual computation logic lives in META4's compiled engin.dll which we do not
have access to; we use these dumps to reconstruct the *intent* of each rubrique
and then re-express it in our own DSL (see docs/DSL_GRAMMAR.md).
"""
from __future__ import annotations
import csv
import json
import os
from pathlib import Path

import oracledb

ORA = dict(
    user=os.environ.get('ORA_USER', 'system'),
    password=os.environ.get('ORA_PWD', 'ChangeMe_2026'),
    dsn=os.environ.get('ORA_DSN', 'localhost:1521/FREEPDB1'),
)
OUT = Path(__file__).resolve().parent.parent / 'out' / 'ln4'
OUT.mkdir(parents=True, exist_ok=True)

PAYROLL_TIS = ('SFR_HRPERIOD_CALC', 'SCO_HRPERIOD_CALC',
               'SFR_DIF_HRPERIOD_CALC', 'SCO_DIF_HRPERIOD_CALC',
               'SCO_HRROLE_CALC')


def fetch_functions(cur) -> list[dict]:
    cur.execute("""
        SELECT f.id_ln4_function, f.n_ln4_function, f.function_level, f.id_func_group,
               f.variable_arguments
          FROM m4prod72.m4rch_ln4_function f
         ORDER BY f.id_ln4_function""")
    funcs = {r[0]: dict(id=r[0], name=r[1], level=r[2], group=r[3],
                        var_args=bool(r[4]), args=[]) for r in cur.fetchall()}
    cur.execute("""
        SELECT id_ln4_function, position, n_ln4_arguments, id_argument_type, optional
          FROM m4prod72.m4rch_ln4_func_arg ORDER BY id_ln4_function, position""")
    for fid, pos, name, t, opt in cur.fetchall():
        if fid in funcs:
            funcs[fid]['args'].append(dict(pos=pos, name=name, type=t, optional=bool(opt)))
    return list(funcs.values())


def fetch_sentences(cur) -> list[dict]:
    cur.execute("""
        SELECT id_sentence, id_calculus, id_type, n_calculus, calculus, prec, scala
          FROM m4prod72.m4rch_sent_calculu
         ORDER BY id_sentence, id_calculus""")
    rows = []
    for s, c, t, n, calc, prec, scala in cur.fetchall():
        rows.append(dict(sentence=s, slot=c, type=t, name=n,
                         calculus=calc, prec=prec, scala=scala))
    return rows


def fetch_rule_inventory(cur) -> list[dict]:
    cur.execute("""
        SELECT id_ti, id_method,
               count(*) AS n_rules,
               count(distinct id_item)  AS n_items,
               count(distinct id_rule)  AS n_distinct_rules
          FROM m4prod72.m4rch_rules
         GROUP BY id_ti, id_method
         ORDER BY n_rules DESC""")
    return [dict(ti=r[0], method=r[1], n_rules=r[2], n_items=r[3],
                 n_distinct_rules=r[4]) for r in cur.fetchall()]


def fetch_payroll_rules(cur) -> list[dict]:
    placeholders = ','.join(f':{i}' for i in range(len(PAYROLL_TIS)))
    cur.execute(f"""
        SELECT id_ti, id_item, id_rule, rule_order, id_method, id_resource,
               buffer1, buffer2, buffer3,
               TO_CHAR(dt_start,'YYYY-MM-DD') AS dt_start,
               TO_CHAR(dt_end,  'YYYY-MM-DD') AS dt_end,
               condition_execute, is_metarule, is_total
          FROM m4prod72.m4rch_rules
         WHERE id_ti IN ({placeholders})
         ORDER BY id_ti, id_item, rule_order
    """, list(PAYROLL_TIS))
    cols = [d[0].lower() for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def main() -> None:
    conn = oracledb.connect(**ORA)
    cur = conn.cursor()

    print('[1/4] LN4 primitives…', flush=True)
    funcs = fetch_functions(cur)
    (OUT / 'functions.json').write_text(json.dumps(funcs, indent=2, ensure_ascii=False))
    print(f'      → {len(funcs)} functions, '
          f'{sum(len(f["args"]) for f in funcs)} arguments')

    print('[2/4] Calculation sentences…', flush=True)
    sents = fetch_sentences(cur)
    (OUT / 'sentences.json').write_text(json.dumps(sents, indent=2, ensure_ascii=False))
    distinct = len({s['sentence'] for s in sents})
    print(f'      → {len(sents)} slots across {distinct} distinct sentences')

    print('[3/4] Rule TI inventory…', flush=True)
    inv = fetch_rule_inventory(cur)
    with (OUT / 'rules_inventory.csv').open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(inv[0].keys()))
        w.writeheader(); w.writerows(inv)
    print(f'      → {len(inv)} (TI, method) buckets')

    print('[4/4] Payroll rules subset…', flush=True)
    pr = fetch_payroll_rules(cur)
    (OUT / 'payroll_rules.json').write_text(json.dumps(pr, indent=2,
                                                       ensure_ascii=False, default=str))
    print(f'      → {len(pr)} payroll rules')

    print(f'\nArtefacts written under {OUT}/')


if __name__ == '__main__':
    main()
