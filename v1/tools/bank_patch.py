#!/usr/bin/env python3
"""Changes named fields of existing rows in bank/figures.csv and logs each change in bank/changelog.csv.
Usage: BANK_DATE=2026-12-05 python3 v1/tools/bank_patch.py patches.json "who"
Each item: id, reason, and any of label, value, unit, year_or_period, geography, grade, source_title, source_url, table_or_page, notes."""
import csv, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BANK = os.path.join(HERE, '..', '..', 'bank')
items = json.load(open(sys.argv[1])); who = sys.argv[2] if len(sys.argv) > 2 else 'Claude'; today = os.environ.get('BANK_DATE', '2026-12-05')
fp = os.path.join(BANK, 'figures.csv')
with open(fp, newline='', encoding='utf-8-sig') as f: rd = csv.DictReader(f); cols = rd.fieldnames; rows = list(rd)
idx = {r['id']: r for r in rows}; log = []
for it in items:
    old = idx.get(it['id'])
    if not old: sys.exit('no such row: ' + it['id'])
    ch = [k for k in cols if k in it and k != 'id' and str(it[k]) != old[k]]
    if not ch: continue
    was = old['value']
    for k in ch: old[k] = str(it[k])
    old['date_checked'] = today
    log.append([today, 'figures.csv', it['id'], was, old['value'], it.get('reason', 'Corrected.') + ' (changed: ' + ', '.join(ch) + ')', who])
with open(fp, 'w', newline='', encoding='utf-8-sig') as f: w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n'); w.writeheader(); w.writerows(rows)
with open(os.path.join(BANK, 'changelog.csv'), 'a', newline='', encoding='utf-8') as f: csv.writer(f, lineterminator='\n').writerows(log)
print('figures.csv:', len(log), 'row(s) changed')
