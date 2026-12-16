import { describe, expect, it } from "vitest";
import { GENERATORS } from "@/generators";
import { runCheck } from "@/lib/verify";
import { DIFFICULTIES } from "@/lib/types";
import { LESSON_INDEX } from "@/data/curriculum";
import { LESSON_SOURCES } from "@/generators/lessonSources";
import { answerToMixed, mathErrors } from "@/lib/renderMath";

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 1);

/** Patterns that should never appear in generated LaTeX. */
const UGLY: Array<[RegExp, string]> = [
  [/(^|[^0-9.])1[a-z](?![a-z])/, "coefficient 1"],
  [/\+ ?-/, "plus-minus"],
  [/- ?-\d/, "double negative"],
  [/\^1(?![0-9])/, "power of one"],
  [/\+ 0(?![0-9.])/, "plus zero"],
  [/(?<!10)\^\{?0\}?(?![0-9.])/, "power zero"],
  [/NaN|undefined|Infinity|\[object/, "bad value"],
];

describe.each(Object.values(GENERATORS))("$lessonId", (gen) => {
  it("serves a lesson in the curriculum tree", () => {
    const ref = LESSON_INDEX[gen.lessonId];
    if (ref) {
      expect(ref.course.code).toBe(gen.course);
      expect(ref.unit.id).toBe(gen.unitId);
    } else {
      // Older skill generators are keyed by a skill id and lent to daily lessons.
      const users = Object.values(LESSON_SOURCES).filter((srcs) => srcs.some((s) => s.gen === gen.lessonId));
      expect(users.length, `${gen.lessonId} is not used by any lesson`).toBeGreaterThan(0);
    }
  });

  it.each(DIFFICULTIES)("%s: every answer verifies with mathjs", (difficulty) => {
    for (const seed of SEEDS) {
      const { problem, check } = gen.generateChecked(difficulty, seed);
      const result = runCheck(check);
      expect(result.ok, `${problem.id}: ${problem.promptLatex} => ${problem.answerLatex}\n${result.reason}`).toBe(true);
    }
  });

  it.each(DIFFICULTIES)("%s: output is deterministic and clean", (difficulty) => {
    for (const seed of SEEDS) {
      const a = gen.generate(difficulty, seed);
      const b = gen.generate(difficulty, seed);
      expect(a).toEqual(b);
      expect(a.difficulty).toBe(difficulty);
      expect(a.answerLatex.length).toBeGreaterThan(0);
      const wrapped = answerToMixed(a.answerLatex);
      expect(mathErrors(wrapped), `${a.id} wrapped answer`).toBeNull();
      expect(wrapped.replace(/\\\$/g, "").split("$").length % 2, `${a.id} unbalanced $: ${wrapped}`).toBe(1);
      if (!a.answerLatex.includes("\\$")) expect(wrapped, `${a.id} escaped $`).not.toMatch(/\\\$/);
      for (const text of [a.promptLatex, a.answerLatex]) {
        // Exponent-law prompts intentionally show zero/negative exponents.
        const rules = gen.lessonId === "mth1w-exponent-laws" && text === a.promptLatex ? UGLY.slice(0, 3) : UGLY;
        for (const [re, label] of rules) {
          expect(re.test(text), `${label} in ${a.id}: ${text}`).toBe(false);
        }
        expect(text).not.toMatch(/\\begin\{/);
        // Outside math, "\%" would show its backslash.
        if (text === a.promptLatex) expect(text.replace(/\$[^$]*\$/g, ""), `${a.id} \\% in text`).not.toMatch(/\\%/);
        // Balanced $ delimiters (ignoring escaped \$).
        expect(text.replace(/\\\$/g, "").split("$").length % 2, `unbalanced $ in ${text}`).toBe(1);
      }
    }
  });
});
