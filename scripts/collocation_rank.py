#!/usr/bin/env python3
"""Score candidate adjacent collocations from LICENSED corpus counts.

Inputs are caller-provided measured counts, not generated language model guesses.
No production DB writes are performed. The output needs editorial review for
naturalness, POS, syntactic dependency and discontinuous constructions.

Usage:
  python scripts/collocation_rank.py --unigrams data/corpus/unigrams.tsv \
      --bigrams data/corpus/bigrams.tsv --min-count 10 --output out.json
unigrams.tsv: word<TAB>frequency
bigrams.tsv: first_word<TAB>second_word<TAB>frequency
"""
import argparse,csv,json,math
from pathlib import Path

def logdice(joint,left,right):
  if min(joint,left,right)<=0 or joint>min(left,right):
    raise ValueError('invalid measured counts')
  return 14+math.log2(2*joint/(left+right))

def load_counts(path,columns):
  result={}
  with Path(path).open(encoding='utf-8',newline='') as f:
    reader=csv.reader(f,delimiter='\t')
    for i,row in enumerate(reader,1):
      if len(row)!=columns+1:raise ValueError(f'line {i}: expected {columns+1} columns')
      key=tuple(x.strip().casefold() for x in row[:columns]);val=int(row[-1]);
      if val<1 or not all(key):raise ValueError(f'line {i}: bad words or count')
      result[key]=result.get(key,0)+val
  return result

def rank(uni,bi,min_count=10):
  results=[]
  for (before,after),count in bi.items():
    if count<min_count:continue
    f_before=uni.get((before,),0)
    f_after=uni.get((after,),0)
    try:association=logdice(count,f_before,f_after)
    except ValueError:continue
    results.append({'before':before,'after':after,'count':count,
      'countBefore':f_before,'countAfter':f_after,'logDice':round(association,4),
      'dataStatus':'corpus_candidate_needs_editorial_review'})
  return sorted(results,key=lambda r:(-r['logDice'],-r['count'],r['before'],r['after']))

if __name__=='__main__':
  ap=argparse.ArgumentParser()
  ap.add_argument('--unigrams',required=True);ap.add_argument('--bigrams',required=True)
  ap.add_argument('--min-count',type=int,default=10);ap.add_argument('--output',required=True)
  args=ap.parse_args()
  result=rank(load_counts(args.unigrams,1),load_counts(args.bigrams,2),args.min_count)
  Path(args.output).write_text(json.dumps({'status':'measured_counts_unverified_as_collocations',
    'items':result},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
  print(f'Wrote {len(result)} statistical candidates; no DB writes performed')
