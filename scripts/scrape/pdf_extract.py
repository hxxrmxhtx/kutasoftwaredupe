#!/usr/bin/env python3
"""Extract page text from a worksheet PDF for scripts/scrape (Tier 3).

    python3 -I scripts/scrape/pdf_extract.py file.pdf  ->  {"pages": ["...", ...]}

Uses pdfplumber; text is kept in reading order with layout spacing so that
numbered problems laid out in columns stay separated by runs of spaces.
"""
import json
import sys

import pdfplumber


def main() -> None:
    if len(sys.argv) != 2:
        print("usage: pdf_extract.py file.pdf", file=sys.stderr)
        sys.exit(2)
    pages = []
    with pdfplumber.open(sys.argv[1]) as pdf:
        for page in pdf.pages:
            pages.append(page.extract_text(layout=True) or "")
    json.dump({"pages": pages}, sys.stdout)


if __name__ == "__main__":
    main()
