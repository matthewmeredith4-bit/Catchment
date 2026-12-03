#!/usr/bin/env python3
"""Adds or updates rows in bank/figures.csv from a JSON list, and logs each change in bank/changelog.csv.
Usage: python3 v1/tools/bank_add.py rows.json "who"
Each item: id, label, value, unit, year, geography, grade, source_title, source_url, page, notes, reason."""
import csv, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BANK = os.path.join(HERE, '..', '..', 'bank')
items = json.load(open(sys.argv[1])); who = sys.argv[2] if len(sys.argv) > 2 else 'Claude (v1 build)'; today = __import__('os').environ.get('BANK_DATE', '2026-11-30')
fp = os.path.join(BANK, 'figures.csv')
with open(fp, newline='', encoding='utf-8-sig') as f: rd = csv.DictReader(f); cols = rd.fieldnames; rows = list(rd)
idx = {r['id']: r for r in rows}; log = []
for it in items:
    new = {'id': it['id'], 'label': it['label'], 'value': str(it['value']), 'unit': it['unit'], 'year_or_period': it.get('year', '2026'), 'geography': it.get('geography', 'Northern Ireland'),
           'grade': it['grade'], 'source_title': it['source_title'], 'source_url': it['source_url'], 'table_or_page': it.get('page', ''), 'date_checked': today, 'notes': it.get('notes', '')}
    old = idx.get(it['id'])
    if old:
        if all(old[k] == new[k] for k in cols if k != 'date_checked'): continue
        log.append([today, 'figures.csv', it['id'], old['value'], new['value'], it.get('reason', 'Updated for the v1 engine.'), who]); old.update(new)
    else:
        rows.append(new); idx[it['id']] = new; log.append([today, 'figures.csv', it['id'], '', new['value'], it.get('reason', 'New row for the v1 engine.'), who])
with open(fp, 'w', newline='', encoding='utf-8-sig') as f: w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n'); w.writeheader(); w.writerows(rows)
with open(os.path.join(BANK, 'changelog.csv'), 'a', newline='', encoding='utf-8') as f: csv.writer(f, lineterminator='\n').writerows(log)
print('figures.csv:', len(log), 'row(s) added or changed')
