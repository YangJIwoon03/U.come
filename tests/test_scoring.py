#!/usr/bin/env python3
"""Regression checks for v1.4 editorial scoring and data sync."""
import csv
import json
import statistics
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class ScoreCalibrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source=ROOT/'data/sentences/seed_catalog.psv'
        with source.open(encoding='utf-8',newline='') as f:
            cls.rows=list(csv.DictReader(f,delimiter='|'))
        with (ROOT/'data/sentences/score_review_v1.4.csv').open(encoding='utf-8-sig',newline='') as f:
            cls.audit=list(csv.DictReader(f))
        with (ROOT/'data/sentences/scores_v1.3_snapshot.csv').open(encoding='utf-8-sig',newline='') as f:
            cls.snap=list(csv.DictReader(f))
        cls.manifest=json.loads((ROOT/'data/sentences/manifest.json').read_text(encoding='utf-8'))

    def test_all_100_rows_preserve_ids_and_text(self):
        self.assertGreaterEqual(len(self.rows),100)
        self.assertEqual(len(self.snap),100)
        for current,old in zip(self.rows[:100],self.snap):
            self.assertEqual(current['pattern_key'],old['pattern_key'])
            self.assertEqual(current['text'],old['text'])

    def test_practicality_downshift_and_examples(self):
        self.assertTrue(all(int(a['practicality_after'])<int(a['practicality_before']) for a in self.audit))
        self.assertEqual(int(self.rows[84]['practicality']),76)
        self.assertEqual(int(self.rows[24]['difficulty']),46)
        self.assertAlmostEqual(statistics.mean(int(a['practicality_before']) for a in self.audit),81.89,places=2)
        self.assertAlmostEqual(statistics.mean(int(a['practicality_after']) for a in self.audit),69.98,places=2)
        self.assertLess(max(int(r['practicality']) for r in self.rows[:100]),90)

    def test_all_shards_synced_to_frontend(self):
        self.assertEqual(self.manifest['scoreRubricVersion'],'v1.4')
        self.assertEqual(self.manifest['difficultyWeights'],dict(coreStructure=40,meaningNuance=25,sentenceGrammar=20,vocabulary=15))
        for shard in self.manifest['shards']:
            filename=shard['path'].rsplit('/',1)[-1]
            main=ROOT/'data/sentences'/filename
            frontend=ROOT/'frontend/data/sentences'/filename
            self.assertEqual(main.read_bytes(),frontend.read_bytes(),filename)
        self.assertEqual((ROOT/'data/sentences/manifest.json').read_bytes(),
            (ROOT/'frontend/data/sentences/manifest.json').read_bytes())

    def test_audit_reflects_current_scores(self):
        self.assertEqual(len(self.audit),100)
        for current,a in zip(self.rows[:100],self.audit):
            self.assertEqual(current['pattern_key'],a['pattern_key'])
            self.assertEqual(int(current['difficulty']),int(a['difficulty_after']))
            self.assertEqual(int(current['practicality']),int(a['practicality_after']))

if __name__=='__main__':
    unittest.main()
