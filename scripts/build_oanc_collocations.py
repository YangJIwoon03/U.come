#!/usr/bin/env python3
"""Extract reviewable collocation candidates from the open OANC GrAF corpus.

The output is a candidate dataset, not an automatically verified dictionary:
OANC's POS annotations are automatic, and these bounded POS patterns are not
dependency parses.
"""
from __future__ import annotations

import argparse
import collections
import json
import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path

CORPUS_NAME = "Open American National Corpus (OANC)"
WORD_RE = re.compile(r"^[A-Za-z]+(?:['’-][A-Za-z]+)*$")
NOUN = {"NN", "NNS"}
VERB = {"VB", "VBD", "VBG", "VBN", "VBP", "VBZ"}
ADJECTIVE = {"JJ", "JJR", "JJS"}
FUNCTION_BETWEEN = {"DT", "PDT", "PRP$", "RB", "RBR", "RBS", "IN", "TO", "RP", "JJ", "JJR", "JJS"}


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def features(element: ET.Element) -> dict[str, str]:
    return {
        child.attrib.get("name", ""): child.attrib.get("value", "")
        for child in element.iter()
        if local_name(child.tag) in {"f", "feat"}
    }


def graph_records(path: Path, accepted_labels: set[str]):
    """Yield (start, end, features) from OANC's XCES/GrAF region-node-a graph."""
    regions: dict[str, tuple[int, int]] = {}
    node_regions: dict[str, list[str]] = {}
    records = []
    for _, element in ET.iterparse(path, events=("end",)):
        kind = local_name(element.tag)
        if kind == "region":
            anchors = element.attrib.get("anchors", "").split()
            if len(anchors) >= 2:
                try:
                    regions[element.attrib.get("{http://www.w3.org/XML/1998/namespace}id", element.attrib.get("id", ""))] = (int(anchors[0]), int(anchors[-1]))
                except ValueError:
                    pass
        elif kind == "node":
            node_id = element.attrib.get("{http://www.w3.org/XML/1998/namespace}id", element.attrib.get("id", ""))
            targets = []
            for link in element.iter():
                if local_name(link.tag) == "link":
                    targets.extend(link.attrib.get("targets", "").split())
            if node_id and targets:
                node_regions[node_id] = targets
        elif kind == "a" and element.attrib.get("label", "") in accepted_labels:
            node_id = element.attrib.get("ref", "")
            feat = features(element)
            for region_id in node_regions.get(node_id, []):
                if region_id in regions:
                    start, end = regions[region_id]
                    if end > start:
                        records.append((start, end, feat))
        if kind in {"region", "node", "a"}:
            element.clear()
    yield from sorted(records, key=lambda item: (item[0], item[1]))


def read_primary_text(path: Path) -> str:
    raw = path.read_bytes()
    for encoding in ("utf-8-sig", "utf-8", "utf-16"):
        try:
            return raw.decode(encoding)
        except UnicodeError:
            pass
    raise UnicodeError(f"Cannot decode OANC primary text: {path}")


def sentence_records(pos_path: Path, corpus_root: Path):
    suffix = "-penn.xml" if pos_path.name.endswith("-penn.xml") else "-hepple.xml"
    stem = pos_path.name[:-len(suffix)]
    text_path = pos_path.with_name(stem + ".txt")
    sent_path = pos_path.with_name(stem + "-s.xml")
    if not text_path.exists() or not sent_path.exists():
        return
    text = read_primary_text(text_path)
    tokens = []
    for start, end, feat in graph_records(pos_path, {"tok"}):
        surface = text[start:end].strip()
        lemma = feat.get("base", surface).strip().casefold()
        tag = feat.get("msd", "").strip()
        if surface and tag:
            tokens.append({"start": start, "end": end, "surface": surface, "lemma": lemma, "pos": tag})
    boundaries = [(a, b) for a, b, _ in graph_records(sent_path, {"s"}) if b > a]
    if not boundaries:
        return
    tokens.sort(key=lambda token: (token["start"], token["end"]))
    cursor = 0
    for start, end in sorted(boundaries):
        while cursor < len(tokens) and tokens[cursor]["end"] <= start:
            cursor += 1
        selected = []
        j = cursor
        while j < len(tokens) and tokens[j]["start"] < end:
            if tokens[j]["start"] >= start and tokens[j]["end"] <= end:
                selected.append(tokens[j])
            j += 1
        if selected:
            sentence = re.sub(r"\s+", " ", text[start:end]).strip()
            yield text_path.relative_to(corpus_root).as_posix(), selected, sentence


def logdice(joint: int, left: int, right: int) -> float:
    if min(joint, left, right) <= 0 or joint > min(left, right):
        return 0.0
    return 14 + math.log2(2 * joint / (left + right))


def collect(root: Path, min_count: int):
    unigrams = collections.Counter()
    pairs: dict[tuple[str, str, str, str, str], dict] = {}
    penn_files = set(root.rglob("*-penn.xml"))
    hepple_files = set(root.rglob("*-hepple.xml"))
    penn_stems = {path.with_name(path.name[:-len("-penn.xml")]).as_posix() for path in penn_files}
    pos_files = sorted(penn_files | {
        path for path in hepple_files
        if path.with_name(path.name[:-len("-hepple.xml")]).as_posix() not in penn_stems
    })
    if not pos_files:
        raise ValueError("No OANC -penn.xml or -hepple.xml annotation files found.")

    def add(anchor, partner, partner_pos, relation, direction, form, sentence, source):
        key = (anchor, partner, partner_pos, relation, direction)
        item = pairs.setdefault(key, {"count": 0, "forms": collections.Counter(), "examples": []})
        item["count"] += 1
        item["forms"][form] += 1
        if len(item["examples"]) < 2:
            item["examples"].append({"text": sentence[:700], "source": source})

    for pos_path in pos_files:
        for source, tokens, sentence in sentence_records(pos_path, root):
            for token in tokens:
                if token["pos"] in NOUN | VERB | ADJECTIVE | {"IN", "TO"}:
                    unigrams[(token["lemma"], token["pos"])] += 1
            for i, noun in enumerate(tokens):
                if noun["pos"] not in NOUN or not WORD_RE.fullmatch(noun["lemma"]):
                    continue
                verb_candidates = [
                    j for j in range(max(0, i-5), i)
                    if tokens[j]["pos"] in VERB
                    and all(t["pos"] in FUNCTION_BETWEEN for t in tokens[j+1:i])
                    and WORD_RE.fullmatch(tokens[j]["lemma"])
                ]
                if verb_candidates:
                    j = max(verb_candidates)
                    verb = tokens[j]
                    form = " ".join(t["surface"] for t in tokens[j:i+1])
                    add(noun["lemma"], verb["lemma"], "verb", "verb+noun", "left", form, sentence, source)
                adj_candidates = [
                    j for j in range(max(0, i-3), i)
                    if tokens[j]["pos"] in ADJECTIVE
                    and all(t["pos"] in ADJECTIVE | {"RB", "RBR", "RBS"} for t in tokens[j+1:i])
                    and WORD_RE.fullmatch(tokens[j]["lemma"])
                ]
                if adj_candidates:
                    j = max(adj_candidates)
                    adj = tokens[j]
                    form = " ".join(t["surface"] for t in tokens[j:i+1])
                    add(noun["lemma"], adj["lemma"], "adjective", "adjective+noun", "left", form, sentence, source)
                prep_candidates = [
                    j for j in range(i+1, min(len(tokens), i+4))
                    if tokens[j]["pos"] in {"IN", "TO"}
                    and all(t["pos"] in {"RB", "RBR", "RBS"} for t in tokens[i+1:j])
                    and WORD_RE.fullmatch(tokens[j]["lemma"])
                ]
                if prep_candidates:
                    j = min(prep_candidates)
                    prep = tokens[j]
                    form = " ".join(t["surface"] for t in tokens[i:j+1])
                    add(noun["lemma"], prep["lemma"], "preposition", "noun+preposition", "right", form, sentence, source)
    rows = []
    for (anchor, partner, partner_pos, relation, direction), item in pairs.items():
        if item["count"] < min_count:
            continue
        partner_count = sum(count for (lemma, pos), count in unigrams.items() if lemma == partner)
        anchor_count = sum(count for (lemma, pos), count in unigrams.items() if lemma == anchor)
        rows.append({
            "anchor": anchor,
            "partner": partner,
            "partnerPos": partner_pos,
            "relation": relation,
            "direction": direction,
            "phrase": item["forms"].most_common(1)[0][0],
            "rawFrequency": item["count"],
            "anchorFrequency": anchor_count,
            "partnerFrequency": partner_count,
            "logDice": round(logdice(item["count"], anchor_count, partner_count), 4),
            "dataStatus": "corpus_candidate_needs_editorial_review",
            "corpus": CORPUS_NAME,
            "examples": item["examples"],
        })
    rows.sort(key=lambda row: (-row["logDice"], -row["rawFrequency"], row["anchor"], row["phrase"]))
    return rows, len(pos_files)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("corpus", type=Path, help="Extracted OANC GrAF directory")
    parser.add_argument("--min-count", type=int, default=5)
    parser.add_argument("--output", type=Path, default=Path("data/collocations/oanc_candidates.json"))
    args = parser.parse_args()
    if args.min_count < 2:
        parser.error("--min-count must be at least 2")
    rows, files = collect(args.corpus, args.min_count)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schemaVersion": 1,
        "status": "corpus_candidates_not_editorially_verified",
        "corpus": CORPUS_NAME,
        "corpusWordsApprox": 14_623_927,
        "source": "https://anc.org/data/oanc/",
        "archiveSha256": "5a26559a1becba41a527cb674fff4fb9c4fb70b276f60422c4f07a0ef23fd867",
        "license": "OANC is openly available for use and redistribution; retain source attribution and review the OANC license.",
        "annotationCaveat": "OANC POS annotations are automatic. Extracted POS patterns are candidate evidence, not dependency-verified collocations.",
        "annotationFilesRead": files,
        "minimumFrequency": args.min_count,
        "candidateCount": len(rows),
        "items": rows,
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(rows)} OANC collocation candidates from {files} annotation files to {args.output}")


if __name__ == "__main__":
    main()
