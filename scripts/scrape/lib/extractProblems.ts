import type { CheerioAPI } from "cheerio";
import type { RawItem } from "../../lib/types";
import { replaceMath, textOf, UNRECOVERABLE } from "./extractMath";

/** One site in scripts/scrape/sources.json. */
export interface SourceConfig {
  name: string;
  /** Sources are off until a person has checked the licence and robots.txt. */
  enabled: boolean;
  /** SPDX-ish licence name; items without one are rejected by validation. */
  license: string;
  licenseUrl?: string;
  /** e.g. "{title}, {site} ({license}). {url}" */
  attributionTemplate: string;
  site: string;
  kind: "html" | "pdf";
  startUrls: string[];
  /** Follow links matching this pattern (same host only), up to maxPages. */
  follow?: { selector?: string; pattern: string };
  maxPages?: number;
  /** Render with Playwright first (pages that build their math with JavaScript). */
  render?: boolean;
  waitForSelector?: string;
  html?: {
    /** Container of one exercise; prompt/answer selectors are relative to it. */
    item: string;
    prompt: string;
    answer: string;
    /** Page-level selector for the topic title used by the classifier. */
    context?: string;
  };
  pdf?: {
    /** Heading that starts the answer key (default "Answers"). */
    answerHeading?: string;
  };
  /** Free-text reviewer notes (licence checks, robots.txt findings). */
  notes?: string;
  /** Optional hints passed to the classifier. */
  hints?: RawItem["hints"];
}

export function attribution(cfg: SourceConfig, title: string, url: string): string {
  return cfg.attributionTemplate
    .replace("{title}", title || cfg.site)
    .replace("{site}", cfg.site)
    .replace("{license}", cfg.license)
    .replace("{url}", url);
}

/** Exercises from an HTML page, math already turned back into LaTeX. */
export function extractHtmlItems(cfg: SourceConfig, url: string, html: string): { items: RawItem[]; title: string; $: CheerioAPI } {
  if (!cfg.html) throw new Error(`${cfg.name}: html selectors missing`);
  const $ = replaceMath(html);
  const title = $("title").first().text().trim();
  const context = cfg.html.context ? textOf($, $(cfg.html.context).first()) : title;
  const items: RawItem[] = [];
  $(cfg.html.item).each((i, el) => {
    const node = $(el);
    const prompt = textOf($, node.find(cfg.html!.prompt).first());
    const answer = textOf($, node.find(cfg.html!.answer).first());
    const needsMedia = node.find("img, svg, canvas, table, iframe, video").length > 0;
    items.push({
      sourceType: "scraped_oer",
      sourceId: `${url}#${node.attr("id") ?? i}`,
      sourceUrl: url,
      license: cfg.license,
      attribution: attribution(cfg, title, url),
      context,
      promptLatex: prompt,
      answerLatex: answerToLatex(answer),
      hints: cfg.hints,
      needsMedia: needsMedia || prompt.includes(UNRECOVERABLE) || answer.includes(UNRECOVERABLE),
    });
  });
  return { items, title, $ };
}

/** "Answer: $x = 4$" → "x = 4"; prose answers become \text{...}. */
export function answerToLatex(answer: string): string {
  const a = answer.replace(/^\s*(answer|solution|ans)\s*[:.]\s*/i, "").trim();
  if (!a) return "";
  const only = a.match(/^\$\$?([^$]+)\$\$?\.?$/);
  if (only) return only[1].trim();
  if (!a.includes("$")) {
    if (/^[-+0-9.,/ ]+$/.test(a) || /^[a-z]\s*=\s*-?[0-9./]+$/i.test(a)) return plainToLatex(a);
    return `\\text{${a.replace(/[{}\\]/g, "")}}`;
  }
  // Mixed text and math: keep the math, wrap the words.
  return a
    .split(/(\$\$?[^$]+\$\$?)/)
    .filter((s) => s.trim())
    .map((s) => (s.startsWith("$") ? s.replace(/^\$\$?|\$\$?$/g, "") : `\\text{${s.replace(/[{}\\]/g, "")}}`))
    .join("");
}

/**
 * Worksheet PDFs (text pulled by pdf_extract.py): numbered problems "1) ..." or
 * "1. ..." before the answer heading, answers numbered the same way after it.
 * Plain-text math is lifted into $...$ conservatively; validation re-checks it.
 */
export function parseWorksheetText(pages: string[], answerHeading = "Answers"): Array<{ n: number; prompt: string; answer: string }> {
  const text = pages.join("\n");
  const headingRe = new RegExp(`^\\s*${answerHeading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b.*$`, "im");
  const split = text.search(headingRe);
  if (split < 0) return [];
  const numbered = (s: string) => {
    const out = new Map<number, string>();
    const re = /(?:^|\n|\s{2,})(\d{1,3})[).]\s+([\s\S]*?)(?=(?:\n|\s{2,})\d{1,3}[).]\s|$)/g;
    for (const m of s.matchAll(re)) {
      const n = Number(m[1]);
      if (!out.has(n)) out.set(n, m[2].replace(/\s+/g, " ").trim());
    }
    return out;
  };
  const before = text.slice(0, split);
  const qs = numbered(before);
  // The instruction line just above the first problem ("Solve each equation.") prefixes every prompt.
  const firstQ = before.search(/(?:^|\n|\s{2,})\d{1,3}[).]\s/);
  const instruction = (firstQ > 0 ? before.slice(0, firstQ) : "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .reverse()
    .find((l) => /^(?=[A-Z])[^.]*\b(solve|simplify|evaluate|factor|find|expand|write|graph|determine)\b[^.]*\.$/i.test(l));
  const as = numbered(text.slice(split).replace(headingRe, ""));
  return [...qs.entries()]
    .filter(([n]) => as.has(n))
    .map(([n, prompt]) => ({
      n,
      prompt: `${instruction ? `${instruction.replace(/\.$/, ":")} ` : ""}${liftPlainMath(prompt)}`,
      answer: plainToLatex(as.get(n)!),
    }));
}

const MATH_TOKEN = "[0-9a-z().^]+";
const MATH_RUN = new RegExp(`(?<![A-Za-z])${MATH_TOKEN}(?:\\s*[+\\-=*/<>]\\s*${MATH_TOKEN})+(?![A-Za-z])|(?<![A-Za-z])[0-9]*[a-z]\\^[0-9a-z()]+`, "g");

function plainToLatex(s: string): string {
  return s
    .trim()
    .replace(/\*/g, "\\cdot ")
    .replace(/\^\(([^()]+)\)/g, "^{$1}")
    .replace(/\^(-?\d+)/g, "^{$1}")
    .replace(/sqrt\(([^()]+)\)/g, "\\sqrt{$1}")
    .replace(/(?<![\w}])([0-9a-z]+)\/([0-9a-z]+)(?![\w{])/g, "\\frac{$1}{$2}")
    .replace(/\s*([=+])\s*/g, "$1")
    .replace(/\s+-\s+/g, "-");
}

/** Wrap runs like "3x + 5 = 20" or "x^2 - 4" in $...$, leaving words alone. */
export function liftPlainMath(s: string): string {
  return s.replace(MATH_RUN, (m) => (/[0-9^]/.test(m) ? `$${plainToLatex(m)}$` : m));
}
