import { describe, expect, it } from "vitest";
import { GENERATORS } from "@/generators";
import { runCheck } from "@/lib/verify";
import { DIFFICULTIES } from "@/lib/types";
import { LESSON_INDEX } from "@/data/curriculum";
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
  it("is registered in the curriculum tree", () => {
    const ref = LESSON_INDEX[gen.lessonId];
    expect(ref).toBeDefined();
    expect(ref.course.code).toBe(gen.course);
    expect(ref.unit.id).toBe(gen.unitId);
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
        // Balanced $ delimiters (ignoring escaped \$).
        expect(text.replace(/\\\$/g, "").split("$").length % 2, `unbalanced $ in ${text}`).toBe(1);
      }
    }
  });
});
