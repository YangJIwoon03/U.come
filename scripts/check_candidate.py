#!/usr/bin/env python3
"""Conservative duplicate-pattern triage before a new sentence enters JSON.

Confirmed duplication requires same canonical pattern_key. Regexes are hints,
not a complete grammar parser; unknown/ambiguous cases require manual review.
"""
import argparse
import csv
import json
import re
from pathlib import Path
from build_sentences import normalize_text, SOURCE

PATTERN_RULES = {
  'have_been_meaning_to':r"^(?:i|you|we|they|he|she)(?:'ve|'s| have| has) been meaning to\b",
  'would_rather':r"^(?:i|you|he|she|we|they)(?:'d| would) rather\b",
  'used_to':r"^(?:i|you|he|she|we|they) used to\b",
  'be_used_to':r"\b(?:am|is|are|was|were) used to\b",
  'get_used_to':r"\b(?:get|gets|got|getting) used to\b",
  'look_forward_to':r"\b(?:looking|look|looks|looked) forward to\b",
  'be_supposed_to':r"\b(?:am|is|are|was|were) supposed to\b",
  'i_wonder_if':r"^i wonder if\b",
  'do_you_mind_if':r"^do you mind if\b",
  'would_you_mind_ing':r"^would you mind\b",
  'make_sure_that':r"\bmake sure\b",
  'it_depends_on':r"\b(?:it )?depends on\b",
  'it_turns_out_that':r"\bit turns out that\b",
  'as_far_as_i_know':r"\bas far as i know\b",
  'get_something_done':r"\bget (?:my|your|his|her|our|their|this|the) \w+ (?:fixed|done|finished|cleaned|repaired)\b",
  'no_longer':r"\bno longer\b",
  'not_anymore':r"\b(?:not|n't)\b.*\banymore\b",
  'take_into_account':r"\btake\b.+\binto account\b",
  'make_up_mind':r"\b(?:make|made|making|makes) up (?:my|your|his|her|our|their) mind\b",
  'be_responsible_for':r"\b(?:am|is|are|was|were|be) responsible for\b",
  'run_out_of':r"\b(?:run|ran|running) out of\b",
  'come_up_with':r"\b(?:come|came|coming|comes) up with\b",
  'take_care_of':r"\btake care of\b",
  'look_into':r"\blook(?:ed|s|ing)? into\b",
}


def check(sentence, explicit_key=None):
    with SOURCE.open(encoding='utf-8',newline='') as f:
        existing = list(csv.DictReader(f,delimiter='|'))
    text = normalize_text(sentence)
    for r in existing:
        if normalize_text(r['text']) == text:
            return {'status':'reject_exact_duplicate','patternKey':r['pattern_key'], 'existing':r['text']}
    if explicit_key:
        found = [r for r in existing if r['pattern_key'] == explicit_key]
        if found:
            return {'status':'reject_pattern_duplicate','patternKey':explicit_key,'existing':found[0]['text']}
        return {'status':'manual_review_new_pattern','candidatePatternKey':explicit_key,'reason':'new key is not proof of distinct structure'}
    matches = [key for key,rx in PATTERN_RULES.items() if re.search(rx,text)]
    if len(matches) == 1:
        matched = next((r for r in existing if r['pattern_key']==matches[0]),None)
        return {'status':'reject_pattern_duplicate' if matched else 'manual_review_new_pattern',
                'patternKey':matches[0], 'existing': matched['text'] if matched else None,
                'reason':'regex pattern-family hint; confirm manually'}
    return {'status':'manual_review', 'matchedPatternKeys':matches,
            'reason':'No single reliable signature; editorial pattern assignment required'}

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--sentence',required=True)
    ap.add_argument('--pattern-key')
    args = ap.parse_args()
    print(json.dumps(check(args.sentence,args.pattern_key),ensure_ascii=False,indent=2))
