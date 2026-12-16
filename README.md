# OpenKuta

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

## What's in this first slice

| Area | Where |
| --- | --- |
| Universal schema (`MathProblem`, `ProceduralGenerator`, …) | `src/lib/types.ts` |
| Curriculum tree: Course → Unit → Lesson | `src/data/curriculum.ts` |
| LaTeX formatting helpers (`formatPolynomial`, `formatFraction`, `formatLinear`, …) | `src/lib/mathFormat.ts` |
| Tier 1 procedural generators (13 lessons across all 6 courses) | `src/generators/<course>/*.ts` |
| Static problem bank shards, lazy-loaded per unit | `src/data/bank/<COURSE>/<unit>.json`, registered in `src/data/bank/index.ts` |
| Shared problem engine (builder + practice) | `src/engine/problemEngine.ts` |
| Worksheet modes (Daily, Tiered, KTCA, Custom), keep/swap logic | `src/engine/worksheet.ts` |
| Word export (mdast2docx + @m2d/math → native OMML equations) | `src/lib/exportDocx.ts` |
| Teacher builder UI | `src/components/builder/` (route `/builder`) |
| Student practice UI | `src/components/practice/` (route `/practice`) |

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

## Roadmap

- **Tier 2 ingestion** (`scripts/ingest/`): OpenStax CNXML bundles and the WeBWorK Open Problem Library → JSON bank shards with
  attribution.
- **Tier 3 scraping** (`scripts/scrape/`): polite, cached Playwright/Cheerio pipeline for open OER word problems, with the
  validation pipeline in `scripts/pipeline/validate.ts`.
- More generators for the lessons marked “soon” in the tree.

Content from CC-licensed sources must carry the `attribution` field and keep its licence terms.
