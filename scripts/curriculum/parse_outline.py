"""Parse the Ontario course outline PDF (units and daily lessons) into JSON.

Usage: python3 scripts/curriculum/parse_outline.py <outline.pdf> scripts/curriculum/outline.json

Each table row is "Day | Lesson | Concepts to teach, in order". Column positions are read
from each table's header line, so wrapped cells are joined correctly.
"""
import json
import re
import subprocess
import sys

COURSES = ["MTH1W", "MPM2D", "MCR3U", "MHF4U", "MDM4U", "MCV4U"]


def slug(s: str) -> str:
    s = s.lower().replace("’", "").replace("'", "")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48].strip("-")


def main(pdf: str, out: str) -> None:
    text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    unit_re = re.compile(r"^\s*([A-Z]{3}\d[A-Z]) Unit (\d+): (.+?)\s*$")
    header_re = re.compile(r"^(\s*)Day\s+Lesson\s+Concepts")
    row_re = re.compile(r"^\s*(\d+|E\d+)\s{2,}\S")
    courses: dict[str, dict] = {c: {"code": c, "units": []} for c in COURSES}
    unit = None
    lesson_col = concept_col = None
    for raw in text.splitlines():
        line = raw.rstrip()
        m = unit_re.match(line)
        if m:
            code, num, title = m.groups()
            unit = {"number": int(num), "title": title, "lessons": []}
            courses[code]["units"].append(unit)
            courses[code].setdefault("_cur", code)
            lesson_col = concept_col = None
            continue
        h = header_re.match(line)
        if h:
            lesson_col = line.index("Lesson")
            concept_col = line.index("Concepts")
            continue
        if unit is None or lesson_col is None or not line.strip():
            continue
        if re.match(r"^\s*\d+ / \d+$", line):
            continue
        if re.match(r"^[A-Z]{3}\d[A-Z]:", line.strip()):
            unit = None
            continue
        # Text in each column, by position (allow a few characters of drift).
        def col(a: int, b: int | None) -> str:
            return line[max(0, a - 2) : (b - 2) if b else None].strip()

        if row_re.match(line):
            day = line.split()[0]
            lesson = {"day": day, "title": col(lesson_col, concept_col), "concepts": col(concept_col, None)}
            unit["lessons"].append(lesson)
        elif unit["lessons"]:
            last = unit["lessons"][-1]
            t, c = col(lesson_col, concept_col), col(concept_col, None)
            if t:
                last["title"] += " " + t
            if c:
                last["concepts"] += " " + c

    result = []
    for code in COURSES:
        c = courses[code]
        units = []
        for u in c["units"]:
            lessons = []
            for l in u["lessons"]:
                title = re.sub(r"\s+", " ", l["title"]).strip()
                enhanced = title.startswith("Enhanced:")
                title = title.removeprefix("Enhanced:").strip()
                concepts = re.sub(r"\s+", " ", l["concepts"]).strip()
                kind = "lesson"
                if re.search(r"\b(unit test|review and unit test|unit review|presentations?|culminating|course review)\b", title, re.I):
                    kind = "review"
                lessons.append({"day": l["day"], "title": title, "concepts": concepts, "enhanced": enhanced, "kind": kind})
            units.append({"number": u["number"], "title": u["title"], "lessons": lessons})
        result.append({"code": code, "units": units})
    json.dump(result, open(out, "w"), indent=1, ensure_ascii=False)
    n = sum(len(u["lessons"]) for c in result for u in c["units"])
    e = sum(l["enhanced"] for c in result for u in c["units"] for l in u["lessons"])
    print(f"{len(result)} courses, {sum(len(c['units']) for c in result)} units, {n} rows ({e} enhanced)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
