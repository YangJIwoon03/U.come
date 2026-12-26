#!/usr/bin/env python3
"""Promote ONLY explicitly approved candidate keys to the live PSV + JSON.
Existing canonical IDs and rows are left unchanged. Creates a dated backup.
"""
import argparse, csv, shutil, datetime, sys
from pathlib import Path
from build_sentences import SOURCE, FIELDS, validate_rows, build
ROOT=Path(__file__).resolve().parents[1]
CAND=ROOT/'data/sentences/candidates/B1plus_B2_review_30.psv'

def load(path):
    with path.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter='|'))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--keys',required=True,help='comma-separated approved pattern keys')
    parser.add_argument('--apply',action='store_true',help='actually modify live catalog after review')
    args=parser.parse_args()
    keys=[x.strip() for x in args.keys.split(',') if x.strip()]
    if not keys or len(set(keys))!=len(keys):raise SystemExit('Use distinct nonempty keys')
    rows=load(SOURCE);candidates=load(CAND);lookup={x['pattern_key']:x for x in candidates}
    missing=set(keys)-set(lookup)
    if missing:raise SystemExit('Unknown candidate keys: '+str(sorted(missing)))
    if any(k in {r['pattern_key'] for r in rows} for k in keys):raise SystemExit('Already in live catalog')
    newrows=rows+[lookup[k] for k in keys]
    errors=validate_rows(newrows)
    if errors:raise SystemExit('\n'.join(errors))
    print(f'Live {len(rows)} -> {len(newrows)}; approved keys: {", ".join(keys)}')
    if not args.apply:print('DRY RUN only. --apply required to change JSON.');return
    stamp=datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
    backup=SOURCE.with_name('seed_catalog.backup_'+stamp+'.psv')
    shutil.copy2(SOURCE,backup)
    tmp=SOURCE.with_suffix('.psv.tmp')
    with tmp.open('w',encoding='utf-8',newline='') as f:
      w=csv.DictWriter(f,fieldnames=FIELDS,delimiter='|');w.writeheader();w.writerows(newrows)
    tmp.replace(SOURCE)
    build()
    print('Applied approved candidates; original backed up to '+str(backup))
if __name__=='__main__':main()
