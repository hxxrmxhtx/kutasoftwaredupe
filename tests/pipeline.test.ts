import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tryAutoVerify } from "../scripts/lib/autoVerify";
import { classify } from "../scripts/lib/classify";
import { checkPrompt, normalizeLatex } from "../scripts/lib/latexCheck";
import { mathmlToLatex } from "../scripts/lib/mathml";
import { instantiatePg, parsePgMeta, PgUnsupported, tidyMath } from "../scripts/lib/pg";
import { lowValueAnswer, validateItems } from "../scripts/lib/validation";
import type { RawItem } from "../scripts/lib/types";
import { isAllowed, parseRobots } from "../scripts/scrape/lib/robots";
import { PoliteFetcher, RobotsDisallowed } from "../scripts/scrape/lib/fetcher";
import { replaceMath, textOf } from "../scripts/scrape/lib/extractMath";
import { answerToLatex, extractHtmlItems, liftPlainMath, parseWorksheetText, type SourceConfig } from "../scripts/scrape/lib/extractProblems";

const FIX = path.resolve("tests/fixtures/scrape");

describe("robots.txt", () => {
  const txt = `User-agent: *\nDisallow: /private/\nAllow: /private/open$\nCrawl-delay: 3\n\nUser-agent: PracticeProblemBot\nDisallow: /no-bots`;
  it("uses the specific group when one names us", () => {
    const r = parseRobots(txt, "PracticeProblemBot/0.1");
    expect(isAllowed(r, "/no-bots/page")).toBe(false);
    expect(isAllowed(r, "/private/x")).toBe(true);
  });
  it("applies longest match, Allow on ties, $ anchors and crawl-delay", () => {
    const r = parseRobots(txt, "SomeOtherBot");
    expect(isAllowed(r, "/private/x")).toBe(false);
    expect(isAllowed(r, "/private/open")).toBe(true);
    expect(isAllowed(r, "/private/open/more")).toBe(false);
    expect(isAllowed(r, "/public")).toBe(true);
    expect(r.crawlDelaySeconds).toBe(3);
  });
});

describe("PoliteFetcher", () => {
  const makeFetch = (calls: string[], robots = "User-agent: *\nDisallow: /secret") =>
    (async (url: string | URL | Request) => {
      const u = String(url);
      calls.push(u);
      const body = u.endsWith("/robots.txt") ? robots : `<html><body>${u}</body></html>`;
      return new Response(body, { status: 200, headers: { "content-type": "text/html" } });
    }) as typeof fetch;

  it("throttles to 1 request/second per host, caches pages and obeys robots.txt", async () => {
    const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "okcache-"));
    let clock = 0;
    const sleeps: number[] = [];
    const calls: string[] = [];
    const f = new PoliteFetcher({
      cacheDir,
      fetchImpl: makeFetch(calls),
      now: () => clock,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
      log: () => {},
    });
    await f.get("https://oer.example/a");
    await f.get("https://oer.example/b");
    expect(calls).toEqual(["https://oer.example/robots.txt", "https://oer.example/a", "https://oer.example/b"]);
    expect(sleeps).toEqual([1000, 1000]);
    // Cached: no new request.
    await f.get("https://oer.example/a");
    expect(calls).toHaveLength(3);
    await expect(f.get("https://oer.example/secret/x")).rejects.toBeInstanceOf(RobotsDisallowed);
    expect(calls).toHaveLength(3);
    // A fresh fetcher reads the disk cache and makes no requests at all.
    const calls2: string[] = [];
    const f2 = new PoliteFetcher({ cacheDir, fetchImpl: makeFetch(calls2), log: () => {} });
    expect((await f2.get("https://oer.example/b")).body).toContain("oer.example/b");
    expect(calls2).toHaveLength(0);
  });

  it("honours a longer Crawl-delay", async () => {
    const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "okcache-"));
    let clock = 0;
    const sleeps: number[] = [];
    const f = new PoliteFetcher({
      cacheDir,
      fetchImpl: makeFetch([], "User-agent: *\nCrawl-delay: 2"),
      now: () => clock,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
      log: () => {},
    });
    await f.get("https://slow.example/1");
    await f.get("https://slow.example/2");
    expect(sleeps).toEqual([2000, 2000]);
  });
});

describe("math extraction from rendered pages", () => {
  it("reads LaTeX sources, never rendered spans", () => {
    const $ = replaceMath(fs.readFileSync(path.join(FIX, "linear.html"), "utf8"));
    const text = textOf($, $("body"));
    expect(text).toContain("Solve $3x + 5 = 20$.");
    expect(text).toContain("$$\\frac{y}{4} - 2 = 1$$");
    expect(text).toContain("Solve $2x - 1 = 7$."); // MathJax v2 script source
    expect(text).toContain("Solve $4x = 28$."); // MathML converted
    expect(text).not.toContain("garbled");
    expect($(".katex-html").length).toBe(0);
  });

  it("extracts exercises with licence, attribution and media flags", () => {
    const cfg: SourceConfig = {
      name: "t",
      enabled: true,
      license: "CC BY 4.0",
      attributionTemplate: "{title}, {site} ({license}). {url}",
      site: "Fixture",
      kind: "html",
      startUrls: [],
      html: { item: ".exercise", prompt: ".problem", answer: ".answer", context: "h1" },
    };
    const { items } = extractHtmlItems(cfg, "https://oer.example/linear", fs.readFileSync(path.join(FIX, "linear.html"), "utf8"));
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ promptLatex: "Solve $3x + 5 = 20$.", answerLatex: "x = 5", license: "CC BY 4.0", context: "Solving Linear Equations in One Variable" });
    expect(items[0].attribution).toBe("Solving Linear Equations - Practice, Fixture (CC BY 4.0). https://oer.example/linear");
    expect(items[4].needsMedia).toBe(true);
  });

  it("turns answers into LaTeX", () => {
    expect(answerToLatex("Answer: $x = 3$")).toBe("x = 3");
    expect(answerToLatex("x = 2")).toBe("x=2");
    expect(answerToLatex("no solution")).toBe("\\text{no solution}");
  });
});

describe("worksheet PDFs", () => {
  it("pairs numbered problems with the answer key", () => {
    const pages = ["Practice\nSolve each equation.\n 1)  3x + 4 = 19      2)  x/2 + 1 = 6\n", "Answers\n1)  x = 5    2)  x = 10"];
    expect(parseWorksheetText(pages)).toEqual([
      { n: 1, prompt: "Solve each equation: $3x+4=19$", answer: "x=5" },
      { n: 2, prompt: "Solve each equation: $\\frac{x}{2}+1=6$", answer: "x=10" },
    ]);
  });
  it("lifts plain-text math but leaves words", () => {
    expect(liftPlainMath("Find x if 2x - 3 = 5 today")).toBe("Find x if $2x-3=5$ today");
  });
  it("reads the fixture PDF with pdfplumber", () => {
    let out: string;
    try {
      out = execFileSync("python3", ["-I", "scripts/scrape/pdf_extract.py", path.join(FIX, "worksheet.pdf")], { encoding: "utf8" });
    } catch {
      return; // python3/pdfplumber not installed: the parser itself is covered above
    }
    const items = parseWorksheetText((JSON.parse(out) as { pages: string[] }).pages);
    expect(items.map((i) => i.answer)).toEqual(["x=5", "x=8", "x=9", "x=10"]);
    expect(items[0].prompt).toBe("Solve each equation: $3x+4=19$");
  });
});

describe("WeBWorK PG reader", () => {
  const pg = (body: string) => `## DBsubject(Algebra)\n## DBchapter(Linear equations)\n## DBsection(Solving)\n## Level(2)\n## KEYWORDS('linear','solve')\nDOCUMENT();   # first line\nloadMacros("PGstandard.pl");\nTEXT(beginproblem());\n${body}\nENDDOCUMENT();`;

  it("parses the tagging header", () => {
    expect(parsePgMeta(pg(""))).toMatchObject({ subject: "Algebra", chapter: "Linear equations", section: "Solving", level: 2, keywords: ["linear", "solve"] });
  });

  it("instantiates a simple template with exact answers", () => {
    const src = pg(`$a = random(2,9,1);\n$x = non_zero_random(-5,5,1);\n$b = random(1,9,1);\n$c = $a*$x + $b;\nBEGIN_TEXT\nSolve \\( $a x + $b = $c \\) for \\(x\\). \\{ans_rule(10)\\}\nEND_TEXT\nANS(num_cmp($x));`);
    const a = instantiatePg(src, 1);
    const b = instantiatePg(src, 1);
    expect(a).toEqual(b); // deterministic per seed
    const m = a.promptLatex.match(/^Solve \$(\d) x \+ (\d) = (-?\d+)\$ for \$x\$\.$/);
    expect(m, a.promptLatex).toBeTruthy();
    const [, av, bv, cv] = m!.map(Number);
    expect(av * Number(a.answerLatex) + bv).toBe(cv);
  });

  it("handles PGML blanks, retry loops and fractions", () => {
    const src = pg(`do { $p = random(2,7,1); $q = random(2,7,1); } until ($p != $q);\n$ans = $p/$q;\nBEGIN_PGML\nWhat is [\`\\frac{[$p]}{[$q]}\`] as a fraction in lowest terms?\n\n[_____]{$ans}\nEND_PGML`);
    const inst = instantiatePg(src, 3);
    expect(inst.promptLatex).toMatch(/^What is \$\\frac\{\d\}\{\d\}\$ as a fraction in lowest terms\?$/);
    expect(inst.answerLatex).toMatch(/^(\d+|\\frac\{\d+\}\{\d+\})$/);
  });

  it("refuses what it cannot run safely", () => {
    expect(() => instantiatePg(pg(`$f = Formula("x^2");\nBEGIN_TEXT\nDifferentiate \\{ans_rule()\\}\nEND_TEXT\nANS($f->cmp());`), 1)).toThrow(PgUnsupported);
    expect(() => instantiatePg(pg(`$a = 2;\nsystem("rm -rf /");\nBEGIN_TEXT\nx \\{ans_rule()\\}\nEND_TEXT\nANS(num_cmp($a));`), 1)).toThrow(PgUnsupported);
    expect(() => instantiatePg(pg(`$a = 2;\nBEGIN_TEXT\n\\{ ans_rule() \\} \\{ ans_rule() \\}\nEND_TEXT\nANS(num_cmp($a));`), 1)).toThrow(PgUnsupported);
  });

  it("tidies interpolated signs and rejects 1x coefficients", () => {
    expect(tidyMath("x + -3 = 2")).toBe("x - 3 = 2");
    expect(tidyMath("x - -3")).toBe("x + 3");
    expect(() => tidyMath("1 x + 2")).toThrow(PgUnsupported);
  });
});

describe("validation pipeline", () => {
  const base: RawItem = {
    sourceType: "openstax",
    sourceId: "a",
    sourceUrl: "https://example.org",
    license: "CC BY 4.0",
    attribution: "Book, OpenStax (CC BY 4.0).",
    context: "Solve Equations with Variables and Constants on Both Sides | Solve equations",
    promptLatex: "Solve: $2x+3=11$",
    answerLatex: "x = 4",
  };

  it("accepts, verifies and tags a good item", () => {
    const { accepted } = validateItems([base]);
    // One copy per course whose outline has a matching day (MTH1W multi-step equations, MPM2D review of equations).
    expect(accepted.map((a) => a.problem.lessonId)).toEqual(["mth1w-d31", "mpm2d-d1"]);
    expect(accepted[0].problem).toMatchObject({ course: "MTH1W", unitId: "mth1w-u3", ktca: "K", sourceType: "openstax" });
    expect(accepted[0].review.verification).toBe("verified");
  });

  it("rejects wrong answers, duplicates, missing answers and unsupported LaTeX", () => {
    const { accepted, rejected } = validateItems([
      { ...base, sourceId: "wrong", answerLatex: "x = 5" },
      { ...base, sourceId: "ok" },
      { ...base, sourceId: "dup", promptLatex: "Solve:  $2x + 3 = 11$" },
      { ...base, sourceId: "noans", promptLatex: "Solve: $3x=9$", answerLatex: "" },
      { ...base, sourceId: "int", promptLatex: "Evaluate $\\int_0^1 x\\,dx$", answerLatex: "\\frac{1}{2}" },
      { ...base, sourceId: "vary", promptLatex: "Explain why $x=2$ works", answerLatex: "\\text{Answers will vary}" },
    ]);
    expect([...new Set(accepted.map((a) => a.review.sourceId))]).toEqual(["ok"]);
    const reason = (id: string) => rejected.find((r) => r.sourceId === id)?.reason;
    expect(reason("wrong")).toMatch(/automatic check/);
    expect(reason("dup")).toBe("duplicate");
    expect(reason("noans")).toBe("missing answer");
    expect(reason("int")).toMatch(/\\int/);
    expect(reason("vary")).toBe("open-ended answer");
  });

  it("flags low-value answers", () => {
    expect(lowValueAnswer("x = 3")).toBeNull();
    expect(lowValueAnswer("2+3i")).toMatch(/complex/);
    expect(lowValueAnswer("\\text{The graph is a line through the origin}")).toBe("prose-only answer");
  });

  it("auto-verify only judges solve-style prompts", () => {
    expect(tryAutoVerify("Solve $3x-4=11$", "x = 5")).toBe(true);
    expect(tryAutoVerify("Solve $3x-4=11$", "x = 6")).toBe(false);
    expect(tryAutoVerify("Find the line parallel to $y=2x+1$", "x = -3")).toBeNull();
  });

  it("normalizes LaTeX and catches unsupported macros", () => {
    expect(normalizeLatex("\\dfrac{1}{2}\\quad \\lvert x\\rvert")).toBe("\\frac{1}{2}\\ |x|");
    // A negative numerator moves out of the fraction only when it is a single term.
    expect(normalizeLatex("\\frac{-3}{4}")).toBe("-\\frac{3}{4}");
    expect(normalizeLatex("\\frac{-6+6}{8+4}")).toBe("\\frac{-6+6}{8+4}");
    expect(checkPrompt("Find $\\sum_{i=1}^n i$").problems[0]).toMatch(/\\sum/);
  });

  it("classifies by section title and refuses out-of-scope topics", () => {
    const ids = classify({ context: "Elementary Algebra 2e :: Factor Trinomials of the Form x2+bx+c | Factor trinomials", prompt: "Factor: $x^2+5x+6$" }).map((t) => t.lessonId);
    expect(ids).toContain("mpm2d-d30");
    expect(classify({ context: "Cooking :: Recipes", prompt: "Simplify $(2+3i)^2$" })).toEqual([]);
  });

  it("converts MathML to LaTeX", () => {
    expect(mathmlToLatex("<math><mfrac><mn>1</mn><mi>x</mi></mfrac></math>")).toBe("\\frac{1}{x}");
  });
});
