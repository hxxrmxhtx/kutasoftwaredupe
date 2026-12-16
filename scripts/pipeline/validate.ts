/**
 * Validation pipeline for ingested / scraped items.
 *
 *   npx tsx scripts/pipeline/validate.ts scripts/output/openstax/raw.json [more raw.json ...] --out scripts/output/openstax
 *
 * Normalizes LaTeX, strips/rejects macros KaTeX or Word can't handle, dedupes by
 * normalized hash (also against existing bank shards), rejects items without an
 * answer, auto-verifies simple equations with mathjs, and auto-tags course / unit /
 * lesson / difficulty / KTCA. Writes accepted.json (reviewable), rejected.json and report.md.
 */
import fs from "node:fs";
import path from "node:path";
import type { RawItem } from "../lib/types";
import { existingBankHashes, reportMarkdown, validateItems } from "../lib/validation";

function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf("--out");
  const out = outIdx >= 0 ? args[outIdx + 1] : "scripts/output/validated";
  const inputs = args.filter((a, i) => a !== "--out" && i !== outIdx + 1);
  if (!inputs.length) {
    console.error("usage: validate.ts <raw.json...> [--out dir]");
    process.exit(1);
  }
  const raw = inputs.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")) as RawItem[]);
  const res = validateItems(raw, existingBankHashes("src/data/bank"));
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "accepted.json"), JSON.stringify(res.accepted, null, 2));
  fs.writeFileSync(path.join(out, "rejected.json"), JSON.stringify(res.rejected, null, 2));
  fs.writeFileSync(path.join(out, "report.md"), reportMarkdown(`Validation report: ${inputs.join(", ")}`, res, raw.length));
  console.log(`accepted ${res.accepted.length}, rejected ${res.rejected.length} -> ${out}`);
}

main();
