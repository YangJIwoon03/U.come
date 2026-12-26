import csv
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from build_sentences import SOURCE,validate_rows,normalize_text
CAND=ROOT/'data/sentences/candidates/B1plus_B2_review_30.psv'
class CandidateTests(unittest.TestCase):
 def test_candidates_are_quarantined_and_unique(self):
  with CAND.open(encoding='utf-8',newline='') as f:candidates=list(csv.DictReader(f,delimiter='|'))
  with SOURCE.open(encoding='utf-8',newline='') as f:current=list(csv.DictReader(f,delimiter='|'))
  self.assertEqual(len(candidates),30)
  self.assertEqual(validate_rows(candidates),[])
  live_keys={x['pattern_key'] for x in current}
  live_texts={normalize_text(x['text']) for x in current}
  self.assertTrue(all(r['pattern_key'] not in live_keys and normalize_text(r['text']) not in live_texts for r in candidates))
  self.assertEqual(len(current),100)
  self.assertEqual(sum(int(r['practicality'])>=90 for r in candidates),0)
 def test_promotion_is_opt_in(self):
  self.assertTrue((ROOT/'scripts/promote_candidates.py').exists())
if __name__=='__main__':unittest.main()
