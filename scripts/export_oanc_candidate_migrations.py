#!/usr/bin/env python3
"""Turn OANC candidate JSON into small, idempotent Supabase migrations."""
from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path


def q(value: str) -> str:
    return "'" + str(value).replace("'", "''") + "'"


def build(source: Path, output_dir: Path, batch_size: int = 500) -> list[Path]:
    data = json.loads(source.read_text(encoding="utf-8"))
    if data.get("status") != "corpus_candidates_not_editorially_verified":
        raise ValueError("Input is not an unverified corpus candidate dataset.")
    items = data.get("items")
    if not isinstance(items, list) or not items:
        raise ValueError("No corpus candidates to import.")
    required = {"anchor", "partner", "partnerPos", "relation", "direction", "phrase", "rawFrequency", "logDice", "examples"}
    for row in items:
        if not required.issubset(row):
            raise ValueError("Candidate row is missing required fields.")
        if row["direction"] not in {"left", "right"} or int(row["rawFrequency"]) < 1:
            raise ValueError("Invalid candidate direction or frequency.")

    output_dir.mkdir(parents=True, exist_ok=True)
    base = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
    existing_versions = []
    for existing in output_dir.glob("*.sql"):
        prefix = existing.name.split("_", 1)[0]
        if len(prefix) == 14 and prefix.isdigit():
            try:
                existing_versions.append(dt.datetime.strptime(prefix, "%Y%m%d%H%M%S").replace(tzinfo=dt.timezone.utc))
            except ValueError:
                pass
    if existing_versions and base <= max(existing_versions):
        base = max(existing_versions) + dt.timedelta(seconds=1)
    files = []
    for batch_index, offset in enumerate(range(0, len(items), batch_size)):
        batch = items[offset:offset + batch_size]
        stamp = (base + dt.timedelta(seconds=batch_index)).strftime("%Y%m%d%H%M%S")
        path = output_dir / f"{stamp}_oanc_collocation_candidates_{batch_index + 1:03d}.sql"
        sql = ["-- Additive OANC-derived candidate data; no user progress tables are touched.", "BEGIN;"]
        if batch_index == 0:
            sql += [
                "ALTER TABLE public.collocation_connections ADD COLUMN IF NOT EXISTS relation_type text;",
                "ALTER TABLE public.collocation_connections DROP CONSTRAINT IF EXISTS collocation_connections_data_status_check;",
                "ALTER TABLE public.collocation_connections ADD CONSTRAINT collocation_connections_data_status_check CHECK (data_status IN ('editorial_seed','corpus_candidate','corpus_verified'));",
            ]
        words = sorted({(str(row["partner"]).casefold(), str(row["partnerPos"])) for row in batch})
        phrases = sorted({str(row["anchor"]).casefold() for row in batch} | {str(row["phrase"]).strip().casefold() for row in batch})
        for lemma, pos in words:
            sql.append(
                "INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES "
                f"({q(lemma)},{q(pos)}) ON CONFLICT(lemma,part_of_speech) DO NOTHING;"
            )
        for phrase in phrases:
            sql.append(
                "INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES "
                f"({q(phrase)},FALSE) ON CONFLICT(phrase) DO NOTHING;"
            )
        for row in batch:
            anchor = str(row["anchor"]).casefold()
            phrase = str(row["phrase"]).strip().casefold()
            partner = str(row["partner"]).casefold()
            relation = str(row["relation"])
            corpus = str(row.get("corpus") or data.get("corpus") or "OANC")
            count = int(row["rawFrequency"])
            score = float(row["logDice"])
            sql.append(f"""INSERT INTO public.collocation_connections
(source_phrase_id,added_word_id,direction,result_phrase_id,raw_frequency,logdice,corpus_name,editorial_priority,data_status,relation_type)
SELECT s.id,w.id,{q(row['direction'])},t.id,{count},{score},{q(corpus)},NULL,'corpus_candidate',{q(relation)}
FROM public.collocation_phrases s, public.collocation_words w, public.collocation_phrases t
WHERE s.phrase={q(anchor)} AND w.lemma={q(partner)} AND w.part_of_speech={q(row['partnerPos'])} AND t.phrase={q(phrase)}
ON CONFLICT(source_phrase_id,added_word_id,direction,result_phrase_id) DO UPDATE SET
raw_frequency=EXCLUDED.raw_frequency, logdice=EXCLUDED.logdice, corpus_name=EXCLUDED.corpus_name,
relation_type=EXCLUDED.relation_type,
data_status=CASE WHEN collocation_connections.data_status='editorial_seed'
THEN 'editorial_seed' ELSE 'corpus_candidate' END;""")
            for example in row.get("examples", [])[:2]:
                text = str(example.get("text", "")).strip()
                source_note = f"OANC source file: {example.get('source','unknown')}"
                if text:
                    sql.append(f"""INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko,source_note)
SELECT id,{q(text)},NULL,{q(source_note)} FROM public.collocation_phrases WHERE phrase={q(phrase)}
ON CONFLICT(phrase_id,sentence_en) DO NOTHING;""")
        sql.append("COMMIT;")
        path.write_text("\n".join(sql) + "\n", encoding="utf-8")
        files.append(path)
    return files


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("candidates", type=Path)
    parser.add_argument("--output-dir", type=Path, default=Path("supabase/migrations"))
    parser.add_argument("--batch-size", type=int, default=500)
    args = parser.parse_args()
    if args.batch_size < 1 or args.batch_size > 1000:
        parser.error("--batch-size must be between 1 and 1000")
    files = build(args.candidates, args.output_dir, args.batch_size)
    print(f"Prepared {len(files)} additive OANC migration batches; no database was contacted.")


if __name__ == "__main__":
    main()
