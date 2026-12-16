# Practice Problem Generator

A free, open-source worksheet generator for **Ontario Grades 9–12 math** (MTH1W, MPM2D, MCR3U, MHF4U, MCV4U, MDM4U).
Teachers build lesson-specific worksheets with Mild / Medium / Spicy tiers, optional KTCA tagging and an answer key, then export an
**editable Word (.docx)** file. Students get a no-login practice mode. There are no runtime AI calls: every question comes from a
deterministic generator or a curated bank, and every generated answer is checked by a math engine in the test suite.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit + generator verification + Word export tests
npm run build      # production build (all pages are static, so it fits Vercel's free tier)
```

## What's inside

| Area | Where |
| --- | --- |
| Universal schema (`MathProblem`, `ProceduralGenerator`, …) | `src/lib/types.ts` |
| Curriculum tree: Course → Unit → Lesson | `src/data/curriculum.ts` |
| LaTeX formatting helpers (`formatPolynomial`, `formatFraction`, `formatLinear`, …) | `src/lib/mathFormat.ts` |
| Tier 1 procedural generators (28 lessons: every lesson in the tree) | `src/generators/<course>/*.ts` |
| Static problem bank shards, lazy-loaded per unit | `src/data/bank/<COURSE>/<unit>.json`, registered in `src/data/bank/index.ts` |
| Shared problem engine (builder + practice) | `src/engine/problemEngine.ts` |
| Worksheet modes (Daily, Tiered, KTCA, Custom), keep/swap logic | `src/engine/worksheet.ts` |
| Word export (mdast2docx + @m2d/math → native OMML equations) | `src/lib/exportDocx.ts` |
| Teacher builder UI | `src/components/builder/` (route `/builder`) |
| Student practice UI | `src/components/practice/` (route `/practice`) |
| Tier 2 importers: OpenStax CNXML, WeBWorK OPL | `scripts/ingest/` |
| Tier 3 polite web/PDF scraper | `scripts/scrape/` |
| Validation, tagging and promotion into the bank | `scripts/pipeline/` |

### Teacher builder

- Select one or more lessons in the sidebar tree.
- Modes: **Daily Practice** (50% Mild K, 35% Medium K/A, 15% Spicy T/C), **Mild / Medium / Spicy** sections,
  **KTCA Quiz / Test** (sections with editable question counts and marks), and **Custom Mix** (sliders + KTCA toggles).
- Per question: **Keep** (survives “Regenerate all”), **Swap** (fresh numbers, same lesson/difficulty/category),
  **Edit** (raw Markdown + LaTeX with live KaTeX check), **Delete**, and **drag to reorder**. “Add my own question” inserts a
  teacher-written item.
- Editable header (school, course code, title, date, name line, KTCA mark grid, instructions). Settings and the sheet are saved in
  the browser.
- Export: single- or two-column Word document; the answer key starts on a new page and always reflects swaps and edits.

### Student practice

Pick a course, lesson and level; the choice is remembered in the browser. Each card shows one question with
**Check answer** and **Skip this one**. After checking, the student marks **I got it** or **Not yet**, and a running
tally (with a streak after 3 in a row) shows progress. No login, no AI, the same engine as the builder.

### How answers are guaranteed

Generators work **answer-first**: they pick a clean answer, then build the question backwards. Each generator also returns a
machine-readable `Check` (an equation that must hold, an equivalence, a derivative, or a numeric value). The test suite evaluates
those checks with **mathjs** (exact fractions where possible) for 150 seeds × 3 difficulties × every generator, and also rejects ugly
output such as `1x`, `+ -3`, `x^1` or unbalanced `$`. mathjs runs only in tests, so it never reaches the browser bundle.

### Word export notes

Equations are compiled to native, editable Word equations. `@m2d/math` supports a subset of LaTeX, so `toDocxSafeLatex` rewrites
things it can't handle (for example `\binom{n}{r}` → `C(n, r)`, `\quad` → a space, `\dfrac` → `\frac`) and `\vec{u}` gets a real
vector-arrow accent. Generators stick to the supported subset; teacher edits are rewritten automatically on export.

## Adding a generator

1. Create `src/generators/<course>/<name>.ts` with `defineGenerator({ lessonId, course, unitId, title, defaultKtca }, (difficulty, rng): Built => …)`.
2. Build every expression with the helpers in `mathFormat.ts` and return a `check`.
3. Register it in `src/generators/index.ts` and make sure the lesson id exists in `src/data/curriculum.ts`.
4. Run `npm run verify`.

## Data pipeline (Tier 2 and Tier 3)

All of this runs on your machine with Node (`npx tsx`) and never at runtime: the app only reads the JSON shards that
`promote.ts` writes. Downloads go to `scripts/.cache/` and outputs to `scripts/output/` (both gitignored apart from the
reports).

```bash
# Tier 2: OpenStax (sparse clones of the CNXML bundles; no images are downloaded)
npx tsx scripts/ingest/openstax.ts
npx tsx scripts/pipeline/validate.ts scripts/output/openstax/raw.json --out scripts/output/openstax

# Tier 2: WeBWorK Open Problem Library (choose institution folders; default Rochester,PCC)
npx tsx scripts/ingest/webwork.ts --dirs Rochester,PCC --seeds 2
npx tsx scripts/pipeline/validate.ts scripts/output/webwork/raw.json --out scripts/output/webwork

# Tier 3: polite scraping of sources you enable in scripts/scrape/sources.json
npx tsx scripts/scrape/run.ts --source fixture-html          # local fixture, no network
npx tsx scripts/scrape/run.ts --offline                      # re-parse from cache only
npx tsx scripts/pipeline/validate.ts scripts/output/scrape/<name>/raw.json --out scripts/output/scrape/<name>

# Review accepted.json (delete entries or add "skip": true), then merge into the bank
npx tsx scripts/pipeline/promote.ts scripts/output/webwork/accepted.json scripts/output/openstax/accepted.json --per-lesson 60
npm test
```

- **Validation** (`validate.ts`) normalizes LaTeX and rejects macros that KaTeX or `@m2d/math` can't handle. It also rejects
  items that need a figure, have no answer, have several parts, have open-ended or complex-number answers, or duplicate an
  item already seen (normalized hash, including items already in the bank). Where it can, it checks the answer by
  substitution with mathjs and rejects wrong ones. Course, unit, lesson, difficulty and KTCA come from rule classifiers in
  `scripts/lib/classify.ts`. Each run writes `accepted.json`, `rejected.json` and `report.md`.
- **WeBWorK**: `scripts/lib/pg.ts` safely runs the simple single-answer subset of PG (random values, arithmetic, retry
  loops, one text block, one numeric answer) through mathjs, never Perl or `eval`. So these answers come from the problem's
  own formulas. Every other file in scope goes to `blueprints.json` with its random variables and answer lines, as a
  list of templates to port into TypeScript generators. Level 1-2 maps to mild, 3 to medium and 4-5 to spicy.
- **Scraper**: before any request it reads robots.txt (an unreachable robots.txt means the site is not crawled). It sends
  at most 1 request per second per host, or slower if the site sets a Crawl-delay. Every page is cached on disk, crawls
  resume from `state.json`, and the licence and URL are logged on every item. Math comes from KaTeX
  `annotation[encoding="application/x-tex"]`, MathJax `script[type^="math/tex"]` and MathML; the rendered spans are never
  read. JS-built pages render in headless Chrome (playwright-core, `render: true`). PDFs go through
  `scripts/scrape/pdf_extract.py` (pdfplumber). Real sources stay `enabled: false` until someone has checked the licence
  and terms of use.
- **Current bank**: 1,024 items. 958 come from OpenStax: Elementary Algebra 2e, Intermediate Algebra 2e, Algebra and
  Trigonometry 2e, Precalculus 2e, Prealgebra 2e, and Calculus Volumes 1 and 3 (all CC BY-NC-SA 4.0). 58 come from the
  WeBWorK OPL (CC BY-NC-SA 3.0) and 8 are hand-written. Each lesson is capped at 60 items. Validation rejects items that
  point to a missing figure or shared scenario, use imperial units or specific calculators, or give an explanation
  instead of a final answer. The builder shows a source badge on each item, and the Word answer key ends with a Sources list.

### Licence note

Most ingested content is **NonCommercial-ShareAlike**. Practice Problem Generator is free and open source, so that fits. If you fork it for
a commercial product, remove the bank shards or re-run `promote.ts` with only commercially licensed sources.

## Roadmap

- Port the most common WeBWorK blueprints (see `scripts/output/webwork/summary.md`) into new generators.
- Hand-review the bank items and tune the classifier (it is rule based and errs on the side of rejecting).
- Enable real Tier 3 sources once their licences and terms of use have been checked.

Content from CC-licensed sources must carry the `attribution` field and keep its licence terms.
