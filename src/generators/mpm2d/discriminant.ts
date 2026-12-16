import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPolynomial, frac, textFrac } from "@/lib/mathFormat";

/** MPM2D enhanced: discriminant conditions and sum/product of roots (Vieta). */
export const discriminant = defineGenerator(
  { lessonId: "mpm2d-e11", course: "MPM2D", unitId: "mpm2d-u5", title: "Discriminant and Vieta’s formulas", defaultKtca: "T" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const m = rng.int(1, 9);
      return {
        ktca: "K",
        promptLatex: `Find the values of $k$ for which $x^2 + kx + ${m * m} = 0$ has exactly one solution.`,
        answerLatex: `k = \\pm ${2 * m}`,
        check: { kind: "equation", lhs: `k^2 - 4*${m * m}`, rhs: "0", scope: { k: `${2 * m}` } },
      };
    }
    if (difficulty === "medium") {
      const a = rng.nonZero(-5, 5), b = rng.int(-12, 12), c = rng.nonZero(-12, 12);
      return {
        ktca: "K",
        promptLatex: `Without solving, find the sum and the product of the roots of $${formatPolynomial([a, b, c])} = 0$.`,
        answerLatex: `\\text{sum} = ${formatFraction(-b, a)}, \\text{ product} = ${formatFraction(c, a)}`,
        check: { kind: "all", checks: [
          { kind: "equation", lhs: `-(${b})/(${a})`, rhs: textFrac(frac(-b, a)), scope: {} },
          { kind: "equation", lhs: `(${c})/(${a})`, rhs: textFrac(frac(c, a)), scope: {} },
        ] },
      };
    }
    // Spicy: k for two distinct real roots of kx^2 + bx + c = 0  ->  b^2 - 4kc > 0
    const b = rng.nonZero(-9, 9), c = rng.int(1, 6);
    const bound = (b * b) / (4 * c);
    return {
      ktca: "T",
      promptLatex: `For what values of $k$ does $kx^2 ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x + ${c} = 0$ have two distinct real roots?`,
      answerLatex: `k < ${formatFraction(b * b, 4 * c)}, k \\ne 0`,
      check: { kind: "all", checks: [
        { kind: "assert", ok: b * b - 4 * (bound - 0.01) * c > 0 && b * b - 4 * (bound + 0.01) * c < 0, note: "discriminant changes sign at the bound" },
      ] },
    };
  },
);
