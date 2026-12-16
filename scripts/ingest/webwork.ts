/**
 * Tier 2: WeBWorK Open Problem Library ingestion.
 *
 *   npx tsx scripts/ingest/webwork.ts [--dirs Rochester,PCC] [--seeds 2] [--limit 0]
 *   npx tsx scripts/pipeline/validate.ts scripts/output/webwork/raw.json --out scripts/output/webwork
 *
 * Sparse-clones openwebwork/webwork-open-problem-library (only the chosen
 * institution folders' .pg files) into scripts/.cache/repos, reads each file's
 * DBsubject / DBchapter / DBsection / Level / KEYWORDS header and then:
 *   - runs simple single-answer templates with a few seeds (scripts/lib/pg.ts)
 *     -> raw.json static items whose answers come from the file's own formulas;
 *   - writes everything else in an in-scope subject to blueprints.json, with the
 *     random variables, the text and the answer lines, as a porting list for new
 *     TypeScript generators.
 * Licence: CC BY-NC-SA 3.0 unless a folder says otherwise (OPL_LICENSE).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { classify } from "../lib/classify";
import { instantiatePg, parsePgMeta, PgUnsupported, type PgMeta } from "../lib/pg";
import type { RawItem } from "../lib/types";

const REPO = "openwebwork/webwork-open-problem-library";
const CACHE = "scripts/.cache/repos/webwork-open-problem-library";
const OUT = "scripts/output/webwork";
const LICENSE = "CC BY-NC-SA 3.0";
const IN_SCOPE = /^(algebra|trigonometry|calculus - single variable|calculus|precalculus|probability|statistics|middle school|geometry)$/i;

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

function ensureRepo(dirs: string[]): string {
  if (!fs.existsSync(path.join(CACHE, ".git"))) {
    console.log(`cloning ${REPO} (sparse)...`);
    execFileSync("git", ["clone", "--depth", "1", "--filter=blob:none", "--sparse", `https://github.com/${REPO}.git`, CACHE], { stdio: "inherit" });
  }
  execFileSync(
    "git",
    ["-C", CACHE, "sparse-checkout", "set", "--no-cone", "/OPL_LICENSE", "/README.md", ...dirs.map((d) => `/OpenProblemLibrary/${d}/**/*.pg`)],
    { stdio: "inherit" },
  );
  return CACHE;
}

function* pgFiles(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* pgFiles(p);
    else if (e.name.endsWith(".pg")) yield p;
  }
}

export interface Blueprint {
  path: string;
  url: string;
  meta: PgMeta;
  lessonGuess: string | null;
  reason: string;
  randomVariables: string[];
  answerLines: string[];
  textPreview: string;
}

/** A folder-level licence file overrides the library default. */
function folderLicense(repo: string, rel: string): string {
  let dir = path.dirname(path.join(repo, rel));
  while (dir.startsWith(path.join(repo, "OpenProblemLibrary"))) {
    for (const f of ["LICENSE", "LICENSE.md", "LICENSE.txt"]) {
      const p = path.join(dir, f);
      if (fs.existsSync(p)) return fs.readFileSync(p, "utf8").split("\n").find((l) => l.trim())?.trim() ?? LICENSE;
    }
    dir = path.dirname(dir);
  }
  return LICENSE;
}

function main(): void {
  const dirs = arg("--dirs", "Rochester,PCC").split(",").filter(Boolean);
  const seeds = Number(arg("--seeds", "2"));
  const limit = Number(arg("--limit", "0"));
  const repo = ensureRepo(dirs);
  const raw: RawItem[] = [];
  const blueprints: Blueprint[] = [];
  const reasons = new Map<string, number>();
  let files = 0;
  let inScope = 0;
  let instantiated = 0;

  for (const d of dirs) {
    const base = path.join(repo, "OpenProblemLibrary", d);
    if (!fs.existsSync(base)) continue;
    for (const file of pgFiles(base)) {
      if (limit && files >= limit) break;
      files++;
      const src = fs.readFileSync(file, "utf8");
      const meta = parsePgMeta(src);
      if (!meta.subject || !IN_SCOPE.test(meta.subject)) continue;
      inScope++;
      const rel = path.relative(repo, file).split(path.sep).join("/");
      const url = `https://github.com/${REPO}/blob/main/${rel}`;
      const context = [meta.subject, meta.chapter, meta.section].filter(Boolean).join(" | ");
      const license = folderLicense(repo, rel);
      const by = [meta.author, meta.institution].filter(Boolean).join(", ");
      const attribution = `WeBWorK Open Problem Library, ${rel.replace(/^OpenProblemLibrary\//, "")}${by ? ` (${by})` : ""}, ${license}. ${url}`;
      try {
        const seen = new Set<string>();
        for (let s = 1; s <= seeds; s++) {
          const inst = instantiatePg(src, s * 7919);
          if (seen.has(inst.promptLatex)) continue;
          seen.add(inst.promptLatex);
          raw.push({
            sourceType: "webwork",
            sourceId: `${rel}#seed${s}`,
            sourceUrl: url,
            license,
            attribution,
            context,
            promptLatex: inst.promptLatex,
            answerLatex: inst.answerLatex,
            hints: { level: meta.level, subject: meta.subject, chapter: meta.chapter, section: meta.section, keywords: meta.keywords },
            verifiedBySource: true,
          });
        }
        instantiated++;
      } catch (err) {
        if (!(err instanceof PgUnsupported)) throw err;
        const reason = err.message.split(":")[0];
        reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
        const tag = classify({ context, prompt: src, level: meta.level, keywords: meta.keywords });
        blueprints.push({
          path: rel,
          url,
          meta,
          lessonGuess: tag?.lessonId ?? null,
          reason: err.message,
          randomVariables: (src.match(/^\s*\$\w+\s*=\s*(?:non_zero_)?random\([^)]*\)/gm) ?? []).map((l) => l.trim()),
          answerLines: (src.match(/^\s*ANS\(.*$|\[_+\]\{[^}]*\}/gm) ?? []).map((l) => l.trim()).slice(0, 6),
          textPreview: (src.match(/BEGIN_(?:PGML|TEXT)([\s\S]*?)END_(?:PGML|TEXT)/)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 300),
        });
      }
    }
  }

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "raw.json"), JSON.stringify(raw, null, 1));
  const useful = blueprints.filter((b) => b.lessonGuess);
  fs.writeFileSync(path.join(OUT, "blueprints.json"), JSON.stringify(useful, null, 1));
  const summary = [
    `# WeBWorK OPL ingestion`,
    ``,
    `Folders: ${dirs.join(", ")} · files: ${files} · in-scope subjects: ${inScope}`,
    `Instantiated as static items: ${instantiated} files -> ${raw.length} raw items`,
    `Blueprints (unsupported but mapped to a lesson): ${useful.length} of ${blueprints.length}`,
    ``,
    `## Why files became blueprints`,
    `| reason | files |`,
    `|---|---|`,
    ...[...reasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([r, n]) => `| ${r.replace(/\|/g, "\\|")} | ${n} |`),
    ``,
    `## Blueprints by lesson`,
    `| lesson | files |`,
    `|---|---|`,
    ...Object.entries(
      useful.reduce<Record<string, number>>((acc, b) => ((acc[b.lessonGuess!] = (acc[b.lessonGuess!] ?? 0) + 1), acc), {}),
    )
      .sort((a, b) => b[1] - a[1])
      .map(([l, n]) => `| ${l} | ${n} |`),
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "summary.md"), summary + "\n");
  console.log(summary.split("\n").slice(0, 6).join("\n"));
}

main();
