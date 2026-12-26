#!/usr/bin/env python3
"""Build idempotent SQL from manually curated, *unmeasured* collocation seed."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data/collocations/editorial_seed.json'
DEST=ROOT/'supabase/002_collocations_seed.sql'

def sql(s): return "'"+str(s).replace("'","''")+"'"

def build():
    data=json.loads(SOURCE.read_text(encoding='utf-8'))
    words={w['lemma']:w['pos'] for w in data['words']}
    phrases=set(data['phrases'])
    assert len(words)==len(data['words'])
    assert len(phrases)==len(data['phrases'])
    edge_keys=set()
    for edge in data['connections']:
        assert edge['from'] in phrases and edge['to'] in phrases
        assert edge['word'] in words and edge['direction'] in ('left','right')
        k=(edge['from'],edge['word'],edge['direction'],edge['to'])
        assert k not in edge_keys,k
        edge_keys.add(k)
    defs=[d['phrase'] for d in data['definitions']]
    assert len(defs)==len(set(defs)) and set(defs).issubset(phrases)
    script=['-- Auto-generated from editorial_seed.json. No measured corpus frequencies.', 'BEGIN;']
    for w in data['words']:
        script.append(f"INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ({sql(w['lemma'])},{sql(w['pos'])}) ON CONFLICT (lemma,part_of_speech) DO NOTHING;")
    for p in data['phrases']:
        study='TRUE' if p in defs else 'FALSE'
        script.append(f"INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ({sql(p)},{study}) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;")
    for e in data['connections']:
        script.append(f"""INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,{sql(e['direction'])},t.id,{int(e['priority'])}
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase={sql(e['from'])} AND w.lemma={sql(e['word'])} AND w.part_of_speech={sql(words[e['word']])} AND t.phrase={sql(e['to'])}
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;""")
    for d in data['definitions']:
        script.append(f"""INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,{sql(d['en'])},{sql(d['ko'])},{int(d['difficulty'])},{int(d['practicality'])}
          FROM public.collocation_phrases WHERE phrase={sql(d['phrase'])}
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;""")
        for en,ko in d['examples']:
            script.append(f"""INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,{sql(en)},{sql(ko)} FROM public.collocation_phrases WHERE phrase={sql(d['phrase'])}
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;""")
    script.append('COMMIT;')
    DEST.write_text('\n'.join(script)+'\n',encoding='utf-8')
    print(f'Built {DEST}: {len(words)} words, {len(phrases)} phrases, {len(edge_keys)} directed expansion edges, {len(defs)} study definitions')

if __name__=='__main__':build()
