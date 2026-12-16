/**
 * Tier 2: OpenStax CNXML ingestion.
 *
 *   npx tsx scripts/ingest/openstax.ts [bundle ...]       (default: the three bundles below)
 *   npx tsx scripts/pipeline/validate.ts scripts/output/openstax/raw.json --out scripts/output/openstax
 *
 * Clones each bundle sparsely (CNXML + collections only, no images) into
 * scripts/.cache/repos, walks every collection's modules, extracts <exercise>
 * problem/solution pairs, converts MathML to LaTeX and writes raw items with the
 * book's licence and attribution. Exercises without a solution are dropped here.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { moduleExercises, solutionToAnswerLatex } from "../lib/cnxml";
import type { RawItem } from "../lib/types";
import { findAll, first, parseXml, textContent } from "../lib/xml";

const DEFAULT_BUNDLES = [
  "osbooks-prealgebra-bundle",
  "osbooks-college-algebra-bundle",
  "osbooks-calculus-bundle",
  "osbooks-introductory-statistics-bundle",
  "osbooks-contemporary-mathematics",
];
const CACHE = "scripts/.cache/repos";
const OUT = "scripts/output/openstax";

function ensureRepo(name: string): string {
  const dir = path.join(CACHE, name);
  if (fs.existsSync(path.join(dir, ".git"))) return dir;
  fs.mkdirSync(CACHE, { recursive: true });
  console.log(`cloning openstax/${name} (sparse, CNXML only)...`);
  execFileSync("git", ["clone", "--depth", "1", "--filter=blob:none", "--sparse", `https://github.com/openstax/${name}`, dir], { stdio: "inherit" });
  execFileSync("git", ["-C", dir, "sparse-checkout", "set", "--no-cone", "collections/*", "modules/*/index.cnxml", "LICENSE*"], { stdio: "inherit" });
  return dir;
}

interface Book {
  title: string;
  slug: string;
  license: string;
  licenseName: string;
  modules: string[];
}

function readCollections(dir: string): Book[] {
  const cdir = path.join(dir, "collections");
  return fs
    .readdirSync(cdir)
    .filter((f) => f.endsWith(".xml"))
    .map((f) => {
      const doc = parseXml(fs.readFileSync(path.join(cdir, f), "utf8"));
      const meta = first(doc, "metadata")!;
      const lic = first(meta, "license");
      return {
        title: textContent(first(meta, "title") ?? "").trim(),
        slug: textContent(first(meta, "slug") ?? "").trim() || f.replace(/\.collection\.xml$/, ""),
        license: lic?.attrs.url ?? "",
        licenseName: textContent(lic ?? "").trim(),
        modules: findAll(doc, "module").map((m) => m.attrs.document),
      };
    });
}

export function ingestBundle(name: string): RawItem[] {
  const dir = ensureRepo(name);
  const items: RawItem[] = [];
  const seenModules = new Set<string>();
  for (const book of readCollections(dir)) {
    for (const moduleId of book.modules) {
      // Bundles share modules between books; attribute each module to the first book that lists it.
      if (seenModules.has(moduleId)) continue;
      seenModules.add(moduleId);
      const file = path.join(dir, "modules", moduleId, "index.cnxml");
      if (!fs.existsSync(file)) continue;
      const { title, exercises } = moduleExercises(parseXml(fs.readFileSync(file, "utf8")));
      for (const ex of exercises) {
        if (!ex.solution.text || ex.prompt.unsupported || ex.solution.unsupported) continue;
        const url = `https://openstax.org/books/${book.slug}/pages/${moduleId}`;
        items.push({
          sourceType: "openstax",
          sourceId: `${name}/${moduleId}#${ex.exerciseId}`,
          sourceUrl: url,
          license: book.license,
          attribution: `${book.title}, OpenStax (${book.licenseName || book.license}). ${url}`,
          context: `${title} | ${ex.sectionTitle}`,
          promptLatex: ex.prompt.text,
          answerLatex: solutionToAnswerLatex(ex.solution.text),
          needsMedia: ex.prompt.needsMedia || ex.solution.needsMedia || /\b(graph|sketch|plot|table|figure)\b/i.test(ex.prompt.text),
        });
      }
    }
  }
  return items;
}

function main() {
  const bundles = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_BUNDLES;
  const all: RawItem[] = [];
  for (const b of bundles) {
    try {
      const items = ingestBundle(b);
      console.log(`${b}: ${items.length} exercises with solutions`);
      all.push(...items);
    } catch (e) {
      console.error(`${b}: failed (${e instanceof Error ? e.message : e})`);
    }
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "raw.json"), JSON.stringify(all, null, 2));
  console.log(`wrote ${all.length} raw items to ${OUT}/raw.json`);
}

main();
