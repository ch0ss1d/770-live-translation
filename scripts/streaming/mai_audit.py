"""Offline audit of MAI-Transcribe-2.5 responses. No model calls or transcript export.

Usage: python mai_audit.py PRIVATE_RESULTS > mai_checks.csv
Each file is the JSON from Stream's TranscribeRecording operation, optionally
wrapped as {"data": <response>, "elapsed": <client seconds>}. Never commit
the input files or the accompanying zeira-reference.txt. Filenames, offsets and hint sets are defined in cases().

The source-title and phonetic checks were added AFTER listening and reviewing
the results. They document this run. Held-out speech requires new checks.
"""
import csv
import json
from pathlib import Path
import sys
import unicodedata

from inputs import CASES
from markers import CHECK, has, norm


# Relative to the start of each original excerpt. All offsets in centiseconds.
CUTS = {"zeira": (410, 595), "braun": (745, 1200),
        "paltiel": (666, 830), "tanya": (10020, 10420)}
ENDS = {"zeira": 800, "braun": 1200, "paltiel": 1000, "tanya": 10600}
CONFIGS = {0: "sttbench", 36: "sttterms", 35: "stttrim"}
# One unassisted and one assisted run per file. All 36 terms are in compare.py.
# The 35-term group simply omits the negative control "Chanukah Gelt".



def cases():
    for name, spec in CASES.items():
        for n in (0, 36):
            yield "full", name, 0, spec[3], n, ""
    for prefix, n in (("", 35), ("repeat/", 36), ("repeat/", 35)):
        yield "source_check", "tanya", 0, CASES["tanya"][3], n, prefix
    for name, (start, stop) in CUTS.items():
        for n in (0, 35):
            yield "short", name, start, stop, n, "excerpt-"
            yield "context", name, ENDS[name] - 800, ENDS[name], n, "window-"


def words(text):
    return "".join(c if c.isalnum() else " " for c in unicodedata.normalize(
        "NFKD", text.casefold()) if not unicodedata.category(c).startswith("M")).split()


def edits(text, reference):
    hyp = words(text)
    prev = list(range(len(hyp) + 1))
    for i, a in enumerate(words(reference), 1):
        row = [i]
        for j, b in enumerate(hyp, 1):
            row.append(min(prev[j] + 1, row[-1] + 1, prev[j-1] + int(a != b)))
        prev = row
    return prev[-1]


def probe(clip, text):
    t = norm(text)
    if clip == "zeira":
        return "pair" if has(t, CHECK[clip]["pair_variant"]) else "no_pair"
    if clip == "braun":
        return "119_marker" if has(t, CHECK[clip]["number"]) else "no_119_marker"
    if clip == "paltiel":
        return ("phonetic_negated_idiom" if has(t, CHECK[clip]["idiom"] + "|spil sich nisht arum")
                else "no_idiom_marker")
    found = [label for label, forms in (
        ("nefesh", CHECK[clip]["nefesh"]), ("hisgalus", CHECK[clip]["revelation"]),
        ("shechinah", "shechinah|שכינה"), ("tanchuma", "medrash tanchuma"),
        ("wrong_source", "medrash chanukah"), ("hebrew_phrase", CHECK[clip]["quote"])
    ) if has(t, forms)]
    return "+".join(found) or "no_listed_marker"


def audit(folder):
    reference = (folder / "zeira-reference.txt").read_text()
    if len(words(reference)) != 16:
        raise ValueError("Expected the private 16-word Zeira listening reference")
    for test, name, start, end, hints, prefix in cases():
        src = folder / f"{prefix}{CONFIGS[hints]}-{name}.json"
        obj = json.loads(src.read_text())
        data = obj.get("data", obj)
        # The response may truncate a fractional millisecond.
        if not (data["status"] == "completed" and data["provider"] == "microsoft"
                and data["model"] == "MAI-Transcribe-2.5"
                and abs(data["audio_duration_ms"] - (end - start) * 10) <= 1
                and data["language"] in {"he", "en", "de"}
                and data["text"].strip()):
            raise ValueError(f"Review response for {src.name}")
        text = data["text"]
        score = edits(text, reference) if name == "zeira" and test == "full" else ""
        yield [name, test, start*10, end*10, hints, data["language"], score, probe(name, text)]


if __name__ == "__main__":
    rows = list(audit(Path(sys.argv[1])))
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(["clip", "check", "start_ms", "end_ms", "hints", "label", "word_edits", "markers"])
    out.writerows(rows)
