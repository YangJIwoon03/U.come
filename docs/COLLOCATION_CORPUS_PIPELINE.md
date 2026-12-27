# Corpus-based Collocation pipeline

## Scope

The project now has a first OANC candidate-extraction step in
`scripts/build_oanc_collocations.py`. It reads the official OANC GrAF
annotations (`-penn.xml` or `-hepple.xml` plus matching `-s.xml` and
`.txt` files) and emits measured frequency candidates with up to two source
sentences. The original corpus is not copied into this repository.

OANC is approximately 15 million words of contemporary American English.
Its official project says the OANC data is available for use and
redistribution, including commercial development. Keep attribution and check
the license bundled with the particular download. Sources:
- https://anc.org/data/oanc/
- https://anc.org/data/oanc/download/
- https://anc.org/data/oanc/annotations/

## Build

Download and extract the **Open** ANC GrAF distribution from the official ANC
download page. Do not substitute the full ANC Second Release frequency files:
that release includes material under separate licenses.

From the repository root:

```bash
python scripts/build_oanc_collocations.py /path/to/OANC-GrAF \
  --min-count 5 \
  --output data/collocations/oanc_candidates.json
```

The extraction uses OANC's sentence boundaries, lemmas and Penn POS tags. It
collects these candidate patterns:

- verb + noun, allowing a short intervening sequence such as an article
- adjective + noun
- noun + preposition

The resulting frequency and logDice values are corpus measurements for these
POS-window patterns. OANC's POS/chunk annotations are automatic, and these
patterns are not dependency-parsed. Therefore each row is marked
`corpus_candidate_needs_editorial_review`; it must not be labelled a verified
collocation until reviewed. Corpus examples are evidence, not dictionary
definitions or Korean translations.

## Current integration boundary

This script creates a reviewable candidate JSON file. It does not overwrite
the existing editorial seed or write to Supabase. Importing the generated
candidates into production requires the separate schema/API integration and
review step; do not present the old hand-curated entries as OANC-derived.
