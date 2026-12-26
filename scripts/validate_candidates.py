#!/usr/bin/env python3
"""Audit unapproved B1+/B2 candidates; never adds them to live manifest."""
import csv, json, sys
from pathlib import Path
from build_sentences import SOURCE, FIELDS, normalize_text, validate_rows, record

ROOT=Path(__file__).resolve().parents[1]
CAND=ROOT/'data/sentences/candidates/B1plus_B2_review_30.psv'

def audit():
    with SOURCE.open(encoding='utf-8',newline='') as f: existing=list(csv.DictReader(f,delimiter='|'))
    with CAND.open(encoding='utf-8',newline='') as f: candidates=list(csv.DictReader(f,delimiter='|'))
    errors=validate_rows(candidates)
    keys={x['pattern_key'] for x in existing}
    texts={normalize_text(x['text']) for x in existing}
    for x in candidates:
        if x['pattern_key'] in keys:errors.append('same existing key: '+x['pattern_key'])
        if normalize_text(x['text']) in texts:errors.append('same existing text: '+x['text'])
    if errors:raise ValueError('\n'.join(errors))
    result={'status':'editorial_candidates_unapproved','count':len(candidates),
       'notice':'Do not mix into production shards until reviewed.',
       'sentences': [record(row) for row in candidates]}
    dest=CAND.with_suffix('.json')
    dest.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    table=['# 영어 표현 후보 30개 — 검수 대기','',
      '이 파일의 후보는 현재 학습용 100개 문장에 **추가되지 않았습니다.**','',
      '| # | 원문 | 핵심 표현 | 난이도 | 실용성 |','|---:|---|---|---:|---:|']
    for i,r in enumerate(candidates,1):
        table.append(f"| {i} | {r['text']} | `{r['pattern']}` | {r['difficulty']} | {r['practicality']} |")
    (CAND.parent/'REVIEW_QUEUE.md').write_text('\n'.join(table)+'\n',encoding='utf-8')
    print(f'Audited {len(candidates)} candidate patterns; none moved to live catalog.')

if __name__=='__main__': audit()
