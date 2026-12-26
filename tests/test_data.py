#!/usr/bin/env python3
"""Offline unit checks: run with python -m unittest discover -s tests -v."""
import csv
import json
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from build_sentences import normalize_text, validate_rows, record
from check_candidate import check

class DataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with (ROOT/'data/sentences/seed_catalog.psv').open(encoding='utf-8',newline='') as f:
            cls.rows=list(csv.DictReader(f,delimiter='|'))
        cls.manifest=json.loads((ROOT/'data/sentences/manifest.json').read_text(encoding='utf-8'))
        cls.records=[]
        for shard in cls.manifest['shards']:
            file=ROOT/shard['path'].lstrip('/')
            cls.records.extend(json.loads(file.read_text(encoding='utf-8'))['sentences'])
        cls.coll=json.loads((ROOT/'data/collocations/editorial_seed.json').read_text(encoding='utf-8'))

    def test_100_distinct_pattern_families(self):
        self.assertGreaterEqual(len(self.rows),100)
        self.assertEqual(len({r['pattern_key'] for r in self.rows}),len(self.rows))
        self.assertEqual(validate_rows(self.rows),[])

    def test_shards_match_source(self):
        self.assertEqual(len(self.records),len(self.rows))
        self.assertEqual(self.manifest['totalSentences'],len(self.records))
        self.assertEqual(len({r['id'] for r in self.records}),len(self.records))
        self.assertEqual(set('sent_'+r['pattern_key'] for r in self.rows),set(r['id'] for r in self.records))

    def test_correct_review_formats(self):
        for r in self.records:
            with self.subTest(r['id']):
                self.assertEqual(set(r['reviewPrompts']),{'7','50'})
                self.assertGreater(len(r['reviewPrompts']['7']['situationKo']),8)
                self.assertGreater(len(r['reviewPrompts']['50']['situationKo']),8)
                self.assertNotEqual(r['reviewPrompts']['7']['situationKo'],r['reviewPrompts']['50']['situationKo'])
                self.assertTrue(r['youglishQuery'])
                self.assertNotIn('3',r['reviewPrompts'])
                self.assertNotIn('20',r['reviewPrompts'])
                self.assertIn('editorial_recalibrated_v1_4',r['scoreMethod'])

    def test_scores_not_inflated_to_90_for_all(self):
        self.assertLess(min(r['practicality'] for r in self.records),60)
        original = {r['pattern_key'] for r in self.rows[:100]}
        initial_records = [r for r in self.records if r['patternKey'] in original]
        self.assertLess(max(r['difficulty'] for r in initial_records),75) # first B1 seed
        self.assertLessEqual(max(r['practicality'] for r in initial_records),89)
        self.assertGreater(len(set(r['practicality'] for r in self.records)),20)

    def test_same_pattern_variant_is_rejected(self):
        result=check("You've been meaning to report it.")
        self.assertEqual(result['status'],'reject_pattern_duplicate')
        self.assertEqual(result['patternKey'],'have_been_meaning_to')
        self.assertEqual(check("I've been meaning to call you.")['status'],'reject_exact_duplicate')

    def test_same_structure_varied_subject_is_rejected(self):
        self.assertEqual(check("She would rather stay home.")['patternKey'],'would_rather')
        self.assertEqual(check("We are supposed to meet at seven.")['patternKey'],'be_supposed_to')

    def test_semantic_equivalent_distinct_syntax_allowed(self):
        keys={r['pattern_key'] for r in self.rows}
        self.assertIn('not_anymore',keys)
        self.assertIn('no_longer',keys)
        self.assertIn('used_to',keys)
        self.assertIn('be_used_to',keys)

    def test_b2_metadata_supported_without_ui_change(self):
        # New sentence families can have different CEFR levels in the same data schema.
        candidate = dict(self.rows[0], pattern_key='new_distinct_b2_pattern', text='A distinct future example.', cefr='B2')
        self.assertEqual(validate_rows([candidate]),[])
        self.assertEqual(record(candidate)['cefr'],'B2')

    def test_no_made_up_corpus_frequency(self):
        self.assertIn('no_corpus_statistics',self.coll['status'])
        for edge in self.coll['connections']:
            self.assertNotIn('frequency',edge)
            self.assertNotIn('logdice',edge)
            self.assertIn(edge['direction'],('left','right'))

    def test_valid_expansion_graph(self):
        phrases=set(self.coll['phrases'])
        words=set(w['lemma'] for w in self.coll['words'])
        for edge in self.coll['connections']:
            self.assertIn(edge['from'],phrases)
            self.assertIn(edge['to'],phrases)
            self.assertIn(edge['word'],words)
        self.assertTrue(any(e['from']=='responsibility' and e['word']=='take' and e['to']=='take responsibility' for e in self.coll['connections']))
        self.assertTrue(any(e['from']=='take responsibility' and e['word']=='for' and e['to']=='take responsibility for' for e in self.coll['connections']))

if __name__=='__main__': unittest.main()
