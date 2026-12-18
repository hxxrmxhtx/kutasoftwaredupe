/**
 * Validation pipeline core (CLI: scripts/pipeline/validate.ts).
 *
 * Steps: normalize LaTeX -> reject unsupported macros / KaTeX errors -> require an
 * answer -> dedupe by normalized hash (also against existing bank shards) ->
 * auto-verify where the shape allows -> auto-tag course/unit/lesson/difficulty/KTCA.
 */
import fs from "node:fs";
import path from "node:path";
import type { MathProblem } from "../../src/lib/types";
import { tryAutoVerify } from "./autoVerify";
import { classify } from "./classify";
import { checkAnswer, checkPrompt, promptHash } from "./latexCheck";
import { outOfScope } from "./gradeRules";
import { effectiveContext } from "./lessonRules";
import { LESSON_INDEX } from "../../src/data/curriculum";
import type { AcceptedItem, RawItem, RejectedItem } from "./types";

export interface ValidationResult {
  accepted: AcceptedItem[];
  rejected: RejectedItem[];
}

export function existingBankHashes(bankDir: string): Set<string> {
  const hashes = new Set<string>();
  if (!fs.existsSync(bankDir)) return hashes;
  for (const course of fs.readdirSync(bankDir)) {
    const dir = path.join(bankDir, course);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      for (const p of JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as MathProblem[]) hashes.add(promptHash(p.promptLatex));
    }
  }
  return hashes;
}

/** Answers a teacher cannot use as a key: open-ended, prose-only or out-of-course (complex roots). */
export function lowValueAnswer(answer: string): string | null {
  const plain = answer.replace(/\\text\{([^{}]*)\}/g, "$1").replace(/[$]/g, "").trim();
  if (/answers? (will )?vary|answers may vary|explanations? (will )?vary|see (the )?(graph|figure|explanation)/i.test(plain))
    return "open-ended answer";
  if (/^\s*(\\text\{[^{}]*\}\s*)+$/.test(answer.replace(/\$/g, "")) && plain.split(/\s+/).length > 3) return "prose-only answer";
  const textWords = (answer.match(/\\text\{([^{}]*)\}/g) ?? []).join(" ").split(/\s+/).filter((w) => /[a-z]{2,}/i.test(w)).length;
  if (textWords > 8) return "worked explanation instead of a final answer";
  if (/(^|[^a-z\\])i($|[^a-z])/.test(answer.replace(/\\text\{[^{}]*\}/g, "").replace(/\\[a-zA-Z]+/g, "")) && /\d\s*i\b|[+-]\s*i\b|\bi\s*\\sqrt/.test(answer))
    return "complex-number answer (not in Ontario 9-12)";
  return null;
}

/** Prompts that lean on something we did not import (a figure, an earlier question, a spinner). */
export function missingContext(prompt: string): string | null {
  const words = prompt.replace(/\$[^$]*\$/g, " ").trim();
  if (/\b(the (family|spinner|table|graph|figure|diagram|chart|picture|map|dartboard)|shown|pictured|below|above|this (graph|table|figure)|previous (question|exercise|problem)|preceding (exercise|example|problem)|following (graphs?|figures?|table|functions)|match each|exercise \d+|landing on|winning numbers)\b/i.test(words))
    return "refers to a figure or earlier question";
  // Probability stems split from a shared setup ("A coin is tossed three times…").
  if (/\b(tossing|tossed|flipping)\b/i.test(words) && !/\b(coins?|die|dice|cubes?)\b/i.test(words)) return "depends on a missing setup";
  if (/\b(rolling|rolled) a (pair|sum|total)\b/i.test(words) && !/\b(dice|die|cubes?)\b/i.test(words)) return "depends on a missing setup";
  if (/\bthe (photographer|player|team|class|committee|club|band|actors)\b/i.test(words) && words.split(/\s+/).length < 16) return "depends on a missing setup";
  if (/\b(miles?|feet|foot|ft|inch(es)?|pounds?|lbs?|yards?|gallons?|ounces?|oz|mph|°F|Fahrenheit)\b/i.test(words))
    return "imperial units (Ontario uses metric)";
  if (/\[T\]/.test(prompt)) return "needs specific technology";
  if (/^(What is the IQR|On average|[a-h]\.|\([a-h]\))/i.test(words)) return "depends on a missing setup";
  if (/^Find the [a-z ]+\.?$/i.test(words) && !/\d/.test(prompt)) return "depends on a missing setup";
  if (/\\text\{\s*(ft|in\.|mi|mph|yd|lb|lbs)\s*\}/.test(prompt)) return "imperial units (Ontario uses metric)";
  if (/\b(calculator|TI-\d+|ClassPad|graphing utility|spreadsheet|technology)\b/i.test(words)) return "needs specific technology";
  return null;
}

export function validateItems(raw: RawItem[], seen: Set<string> = new Set()): ValidationResult {
  const accepted: AcceptedItem[] = [];
  const rejected: RejectedItem[] = [];
  const reject = (r: RawItem, reason: string) =>
    rejected.push({ sourceId: r.sourceId, sourceUrl: r.sourceUrl, reason, promptLatex: r.promptLatex, answerLatex: r.answerLatex });

  // OpenStax chapter reviews name their section in the objective; these are the known section titles.
  const sectionTitles = new Set(raw.filter((r) => r.sourceType === "openstax").map((r) => r.context.split(" | ")[0].trim()));
  for (const r of raw) {
    if (r.needsMedia) {
      reject(r, "needs a figure, table or graph");
      continue;
    }
    if (!r.answerLatex || !r.answerLatex.trim()) {
      reject(r, "missing answer");
      continue;
    }
    if (!r.promptLatex.trim() || r.promptLatex.length > 900 || r.answerLatex.length > 400) {
      reject(r, "empty or too long");
      continue;
    }
    if (/[\u24d0-\u24e9]|\([a-d]\)\s/.test(r.promptLatex)) {
      reject(r, "multi-part question");
      continue;
    }
    const context = missingContext(r.promptLatex);
    if (context) {
      reject(r, context);
      continue;
    }
    // Teachers want final answers, not worked solutions, and nothing tied to a calculator model.
    if (r.answerLatex.length > 160 || /\\text\{[^}]*\bthen\b/.test(r.answerLatex)) {
      reject(r, "answer is a worked solution, not a final answer");
      continue;
    }
    if (/(pdf|cdf)\(|invNorm/i.test(r.answerLatex + r.promptLatex)) {
      reject(r, "needs a specific calculator");
      continue;
    }
    const lowValue = lowValueAnswer(r.answerLatex);
    if (lowValue) {
      reject(r, lowValue);
      continue;
    }
    if (!r.attribution || !r.license) {
      reject(r, "missing licence / attribution");
      continue;
    }
    const prompt = checkPrompt(r.promptLatex);
    const answer = checkAnswer(r.answerLatex);
    const problems = [...prompt.problems, ...answer.problems];
    if (problems.length) {
      reject(r, problems[0]);
      continue;
    }
    if (/\\\$(?![\d.])/.test(prompt.text)) {
      // A literal "$" that is not money ("the symbols #, @, $, %") confuses the Word export's math parser.
      reject(r, "stray dollar sign");
      continue;
    }
    const hash = promptHash(prompt.text);
    // Same exercise under a different instruction ("Solve each system..." / "Solve the systems..."): compare the math alone.
    const math = (prompt.text.match(/\$[^$]+\$/g) ?? []).join(" ");
    const mathHash = math.replace(/\s/g, "").length >= 12 ? `m:${promptHash(math)}` : null;
    if (seen.has(hash) || (mathHash && seen.has(mathHash))) {
      reject(r, "duplicate");
      continue;
    }
    const verified = tryAutoVerify(prompt.text, answer.tex) ?? (r.verifiedBySource ? true : null);
    if (verified === false) {
      reject(r, "answer failed automatic check");
      continue;
    }
    const book = r.attribution.split(",")[0];
    const sortContext = r.sourceType === "openstax" ? effectiveContext(book, r.context, sectionTitles) : r.context;
    const tags = classify({ context: sortContext, prompt: prompt.text, answer: answer.tex, level: r.hints?.level }).filter((tag) => {
      const ref = LESSON_INDEX[tag.lessonId];
      return !ref || !outOfScope({ course: tag.course, ...ref.lesson }, prompt.text, answer.tex);
    });
    if (!tags.length) {
      reject(r, "no matching Ontario lesson");
      continue;
    }
    seen.add(hash);
    if (mathHash) seen.add(mathHash);
    for (const tag of tags) {
      const problem: MathProblem = {
        id: tags.length > 1 ? `${r.sourceType}:${hash}-${tag.course.toLowerCase()}` : `${r.sourceType}:${hash}`,
        course: tag.course,
        unitId: tag.unitId,
        lessonId: tag.lessonId,
        difficulty: tag.difficulty,
        ktca: tag.ktca,
        sourceType: r.sourceType,
        promptLatex: prompt.text,
        answerLatex: answer.tex,
        attribution: r.attribution,
      };
      accepted.push({
        problem,
        review: {
          sourceId: r.sourceId,
          sourceUrl: r.sourceUrl,
          verification: verified ? "verified" : "unchecked",
          classifier: { score: tag.score, matched: tag.matched },
          hash,
        },
      });
    }
  }
  return { accepted, rejected };
}

export function reportMarkdown(title: string, res: ValidationResult, rawCount: number): string {
  const count = <T,>(xs: T[], key: (x: T) => string) => {
    const m = new Map<string, number>();
    for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const table = (rows: Array<[string, number]>) => rows.map(([k, v]) => `| ${k} | ${v} |`).join("\n");
  const a = res.accepted;
  return [
    `# ${title}`,
    "",
    `Raw items: ${rawCount} · accepted: ${a.length} · rejected: ${res.rejected.length}`,
    `Automatically verified answers: ${a.filter((x) => x.review.verification === "verified").length}`,
    "",
    "## Accepted by lesson",
    "| lesson | items |\n|---|---|",
    table(count(a, (x) => `${x.problem.course} ${x.problem.lessonId}`)),
    "",
    "## Accepted by difficulty / KTCA",
    "| tag | items |\n|---|---|",
    table([...count(a, (x) => x.problem.difficulty), ...count(a, (x) => `KTCA ${x.problem.ktca}`)]),
    "",
    "## Rejection reasons",
    "| reason | items |\n|---|---|",
    table(count(res.rejected, (x) => x.reason.replace(/:.*/, ""))),
    "",
  ].join("\n");
}

