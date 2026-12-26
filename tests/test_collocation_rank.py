import sys,unittest,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from collocation_rank import logdice,rank
class RankTests(unittest.TestCase):
 def test_logdice_formula(self):
  self.assertAlmostEqual(logdice(20,100,80),14+math.log2(40/180))
 def test_impossible_count_rejected(self):
  with self.assertRaises(ValueError):logdice(90,80,100)
 def test_rank_is_not_fabricated(self):
  uni={('take',):100,('responsibility',):80,('accept',):200}
  bi={('take','responsibility'):20,('accept','responsibility'):10}
  data=rank(uni,bi,10)
  self.assertEqual(data[0]['before'],'take')
  self.assertEqual(data[0]['count'],20)
  self.assertEqual(data[0]['dataStatus'],'corpus_candidate_needs_editorial_review')
if __name__=='__main__':unittest.main()
