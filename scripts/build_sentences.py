#!/usr/bin/env python3
"""Validate editorial sentence source and build stable, sharded JSON.

Important: One canonical sentence per reusable pattern_key. Editorial scores are
relative estimates, NOT measured corpus frequencies or CEFR certifications.
"""
import csv
import hashlib
import json
import re
import shutil
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data' / 'sentences' / 'seed_catalog.psv'
DEST = ROOT / 'data' / 'sentences'
FRONTEND_DEST = ROOT / 'frontend' / 'data' / 'sentences'
FIELDS = ('pattern_key','text','ko','pattern','explanation_ko','youglish_query',
          'difficulty','practicality','situation7_ko','answer7','situation50_ko','answer50','cefr')


def normalize_text(s: str) -> str:
    s = unicodedata.normalize('NFKC', s).casefold()
    s = re.sub(r"[‘’]", "'", s)
    s = re.sub(r'[^\w\s\']', '', s)
    return re.sub(r'\s+', ' ', s).strip()


def validate_rows(rows):
    errors = []
    keys = [r.get('pattern_key','') for r in rows]
    seen = Counter(keys)
    for key, count in seen.items():
        if count != 1:
            errors.append(f'duplicate pattern_key {key!r}: {count}')
    texts = Counter(normalize_text(r.get('text','')) for r in rows)
    for text, count in texts.items():
        if count != 1:
            errors.append(f'duplicate literal sentence {text!r}: {count}')
    for i, r in enumerate(rows, 2):
        for field in FIELDS:
            if not r.get(field, '').strip():
                errors.append(f'line {i}: missing {field}')
        if not re.fullmatch(r'[a-z][a-z0-9_]+', r['pattern_key']):
            errors.append(f'line {i}: invalid pattern_key')
        if r.get('cefr') not in ('B1','B2','C1'):
            errors.append(f"line {i}: invalid CEFR label {r.get('cefr')!r}")
        for field in ('difficulty','practicality'):
            try:
                val = int(r[field])
                if not 0 <= val <= 100:
                    errors.append(f'line {i}: {field} out of range: {val}')
            except (TypeError, ValueError):
                errors.append(f'line {i}: {field} must be integer')
        if normalize_text(r['answer7']) == normalize_text(r['answer50']):
            errors.append(f'line {i}: 7 and 50 answer identical')
        if normalize_text(r['text']) in (normalize_text(r['answer7']), normalize_text(r['answer50'])):
            errors.append(f'line {i}: review answer copies original sentence')
    return errors


def record(r):
    d, p = int(r['difficulty']), int(r['practicality'])
    return {
      'id': 'sent_' + r['pattern_key'],
      'patternKey': r['pattern_key'],
      'text': r['text'],
      'ko': r['ko'],
      'cefr': r['cefr'],
      'pattern': r['pattern'],
      'patternExplanation': r['explanation_ko'],
      'youglishQuery': r['youglish_query'],
      'difficulty': d,
      'practicality': p,
      'scoreMethod': 'editorial_recalibrated_v1_4_not_corpus_measured',
      'scoreRubricVersion': 'v1.4',
      'scoreReason': {
        'difficulty': '핵심 표현 구조 40%, 의미·뉘앙스 25%, 문장 전체 문법 20%, 어휘 15%를 기준으로 한 편집 평가(코퍼스 실측 아님).',
        'practicality': f"'{r['pattern']}' 표현의 일상 필요성과 다른 상황에서의 재사용 가능성을 고려해 v1.4에서 보정한 편집 평가(실측 아님)."
      },
      'reviewPrompts': {
        '7': {'situationKo':r['situation7_ko'], 'modelAnswers':[r['answer7']]},
        '50': {'situationKo':r['situation50_ko'], 'modelAnswers':[r['answer50']]}
      },
      'source': {'type':'original_editorial_example', 'license':'project_original', 'needsNativeSpeakerReview':True}
    }


def build():
    with SOURCE.open('r',encoding='utf-8-sig',newline='') as f:
        rows = list(csv.DictReader(f, delimiter='|'))
    if rows and set(rows[0]) != set(FIELDS):
        raise ValueError(f'Source fields mismatch: {list(rows[0])}')
    errs = validate_rows(rows)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        raise SystemExit(f'{len(errs)} validation errors')
    records = [record(r) for r in rows]
    # Separate files by manageable chunks, leaving immutable identifiers untouched.
    content_hash = hashlib.sha256(json.dumps(records,ensure_ascii=False,sort_keys=True).encode('utf-8')).hexdigest()
    for level in ('B1','B2','C1'):
        for stale in DEST.glob(f'{level}_*.json'):
            stale.unlink()
    shards = []
    for level in ('B1','B2','C1'):
        subset = [r for r in records if r['cefr']==level]
        for offset in range(0,len(subset),25):
            batch = subset[offset:offset+25]
            filename = f'{level}_{offset+1:03d}_{min(offset+25,len(subset)):03d}.json'
            (DEST / filename).write_text(json.dumps({'schemaVersion':1, 'sentences':batch},ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
            shards.append({'path':'/data/sentences/'+filename,'count':len(batch)})
    manifest = {
      'schemaVersion':1,
      'contentVersion':content_hash[:16],
      'contentSha256':content_hash,
      'editorialStatus':'prototype_unverified',
      'scoreMethod':'editorial_recalibrated_v1_4_not_corpus_measured',
      'scoreRubricVersion':'v1.4',
      'difficultyWeights': {'coreStructure':40,'meaningNuance':25,'sentenceGrammar':20,'vocabulary':15},
      'practicalityGuide': '90+ reserved for nearly indispensable everyday patterns; editorial judgment, not corpus frequency.',
      'source':'project-original examples; CEFR labels and scores provisional',
      'totalSentences':len(records),
      'canonicalPatternCount':len({r['patternKey'] for r in records}),
      'shards':shards
    }
    (DEST/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    # Keep the static frontend bundle synchronized whenever the JSON source is rebuilt.
    if (ROOT / 'frontend').exists():
        FRONTEND_DEST.mkdir(parents=True, exist_ok=True)
        for level in ('B1','B2','C1'):
            for stale in FRONTEND_DEST.glob(f'{level}_*.json'):
                stale.unlink()
        for name in [*(shard['path'].rsplit('/', 1)[-1] for shard in shards), 'manifest.json']:
            shutil.copy2(DEST / name, FRONTEND_DEST / name)
    distribution = {'difficulty':(min(r['difficulty'] for r in records), max(r['difficulty'] for r in records)),
      'practicality':(min(r['practicality'] for r in records), max(r['practicality'] for r in records))}
    print(f"Built {len(records)} unique patterns across {len(shards)} JSON shards; ranges: {distribution}")
    return records

if __name__=='__main__':
    build()
