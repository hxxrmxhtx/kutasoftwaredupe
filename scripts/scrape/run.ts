/**
 * Tier 3: targeted, polite scraping of open educational resources.
 *
 *   npx tsx scripts/scrape/run.ts [--source name] [--config scripts/scrape/sources.json] [--offline] [--fresh]
 *   npx tsx scripts/pipeline/validate.ts scripts/output/scrape/<name>/raw.json --out scripts/output/scrape/<name>
 *
 * For each enabled source: check robots.txt, fetch start pages (1 req/s per host,
 * or the site's Crawl-delay), follow same-host links that match the pattern up to
 * maxPages, and extract exercises with raw LaTeX recovered from KaTeX/MathJax/MathML
 * sources. Every page is cached in scripts/.cache/pages, so `--offline` re-parses
 * from the cache only and makes no network requests at all. Crawl state is saved
 * after every page (state.json), so an interrupted run resumes where it stopped.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { RawItem } from "../lib/types";
import { PoliteFetcher, RobotsDisallowed } from "./lib/fetcher";
import { attribution, extractHtmlItems, parseWorksheetText, type SourceConfig } from "./lib/extractProblems";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

interface CrawlState {
  queue: string[];
  done: string[];
  items: RawItem[];
}

export function pdfPages(bytes: Buffer): string[] {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "okpdf-")), "in.pdf");
  fs.writeFileSync(tmp, bytes);
  try {
    const out = execFileSync("python3", ["-I", path.resolve("scripts/scrape/pdf_extract.py"), tmp], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    return (JSON.parse(out) as { pages: string[] }).pages;
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  }
}

export async function scrapeSource(cfg: SourceConfig, fetcher: PoliteFetcher, outDir: string, offline = false): Promise<RawItem[]> {
  fs.mkdirSync(outDir, { recursive: true });
  const stateFile = path.join(outDir, "state.json");
  if (process.argv.includes("--fresh")) fs.rmSync(stateFile, { force: true });
  const state: CrawlState = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : { queue: [...cfg.startUrls], done: [], items: [] };
  const done = new Set(state.done);
  const max = cfg.maxPages ?? 25;
  const follow = cfg.follow ? new RegExp(cfg.follow.pattern) : null;

  while (state.queue.length && done.size < max) {
    const url = state.queue.shift()!;
    if (done.has(url)) continue;
    try {
      let page: { body: string; bytes?: Buffer } | null;
      if (offline) {
        const hit = fetcher.cached(url, Boolean(cfg.render));
        page = hit && { body: hit.body, bytes: hit.meta.bodyFile.endsWith(".pdf") ? fs.readFileSync(path.join("scripts/.cache/pages", hit.meta.bodyFile)) : undefined };
        if (!page) {
          console.log(`offline: not cached, skipping ${url}`);
          done.add(url);
          continue;
        }
      } else page = cfg.render ? await fetcher.render(url, cfg.license, cfg.waitForSelector) : await fetcher.get(url, cfg.license);

      if (cfg.kind === "pdf") {
        const pages = pdfPages(page.bytes ?? Buffer.from(page.body));
        for (const q of parseWorksheetText(pages, cfg.pdf?.answerHeading)) {
          state.items.push({
            sourceType: "scraped_oer",
            sourceId: `${url}#${q.n}`,
            sourceUrl: url,
            license: cfg.license,
            attribution: attribution(cfg, path.basename(new URL(url).pathname), url),
            context: [cfg.hints?.section, cfg.hints?.chapter].filter(Boolean).join(" | "),
            promptLatex: q.prompt,
            answerLatex: q.answer,
            hints: cfg.hints,
          });
        }
      } else {
        const { items, $ } = extractHtmlItems(cfg, url, page.body);
        state.items.push(...items);
        if (follow) {
          $(cfg.follow!.selector ?? "a[href]").each((_i, a) => {
            const href = $(a).attr("href");
            if (!href) return;
            const next = new URL(href, url);
            next.hash = "";
            const s = next.toString();
            if (next.host === new URL(url).host && follow.test(s) && !done.has(s) && !state.queue.includes(s)) state.queue.push(s);
          });
        }
      }
    } catch (err) {
      if (err instanceof RobotsDisallowed) console.warn(`skip: ${err.message}`);
      else console.warn(`error on ${url}: ${(err as Error).message}`);
    }
    done.add(url);
    state.done = [...done];
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
  }
  fs.writeFileSync(path.join(outDir, "raw.json"), JSON.stringify(state.items, null, 1));
  return state.items;
}

async function main() {
  const configPath = arg("--config") ?? "scripts/scrape/sources.json";
  const only = arg("--source");
  const offline = process.argv.includes("--offline");
  // "file:///REPO/..." in the config points at this checkout (used by the local fixtures).
  const repoUrl = new URL(`file://${path.resolve(".")}/`).toString().replace(/\/$/, "");
  const sources = (JSON.parse(fs.readFileSync(configPath, "utf8").replaceAll("file:///REPO", repoUrl)) as { sources: SourceConfig[] }).sources;
  const fetcher = new PoliteFetcher();
  for (const cfg of sources) {
    if (only ? cfg.name !== only : !cfg.enabled) continue;
    if (!cfg.license) throw new Error(`${cfg.name}: a licence is required before scraping`);
    const items = await scrapeSource(cfg, fetcher, path.join("scripts/output/scrape", cfg.name), offline);
    console.log(`${cfg.name}: ${items.length} raw items (${fetcher.requests} network requests so far)`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve("scripts/scrape/run.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
