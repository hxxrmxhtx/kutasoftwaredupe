import { defineGenerator, type Built } from "../define";
import { formatFraction, formatLinear, formatPolynomial, formatSigned, frac, textPolynomial } from "@/lib/mathFormat";

const evalPoly = (c: number[], x: number) => c.reduce((acc, k) => acc * x + k, 0);

/** MHF4U Polynomial functions: remainder and factor theorems. */
export const remainderTheorem = defineGenerator(
  {
    lessonId: "mhf4u-remainder-theorem",
    course: "MHF4U",
    unitId: "mhf4u-polynomial",
    title: "Remainder and factor theorems",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const p = [rng.nonZero(-3, 3), rng.int(-6, 6), rng.int(-9, 9), rng.int(-12, 12)];
      const a = rng.nonZero(-3, 3);
      const r = evalPoly(p, a);
      return {
        ktca: "K",
        promptLatex: `Use the remainder theorem to find the remainder when $${formatPolynomial(p)}$ is divided by $${formatLinear(1, -a)}$.`,
        answerLatex: `R = ${r}`,
        check: { kind: "equation", lhs: textPolynomial(p), rhs: `${r}`, scope: { x: `${a}` } },
      };
    }

    if (difficulty === "medium") {
      // Factor theorem: build P(x) = (x - a)(x^2 + bx + c) + e, with e = 0 about half the time.
      const a = rng.nonZero(-4, 4);
      const b = rng.int(-5, 5);
      const c = rng.int(-6, 6);
      const e = rng.chance(0.5) ? 0 : rng.nonZero(-5, 5);
      const p = [1, b - a, c - a * b, -a * c + e];
      const isFactor = e === 0;
      return {
        ktca: "K",
        promptLatex: `Is $${formatLinear(1, -a)}$ a factor of $P(x) = ${formatPolynomial(p)}$? Justify your answer.`,
        answerLatex: `P(${a}) = ${e}, \\text{ so ${isFactor ? "it is a factor" : "it is not a factor"}}`,
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: textPolynomial(p), rhs: `${e}`, scope: { x: `${a}` } },
            { kind: "assert", ok: (evalPoly(p, a) === 0) === isFactor, note: "factor verdict" },
          ],
        },
      };
    }

    // Spicy (Thinking): find k so that dividing by (x - a) leaves remainder r.
    const a = rng.nonZero(-3, 3);
    const b = rng.int(-6, 6);
    const c = rng.int(-8, 8);
    // Answer-first: choose an integer k, then the remainder r = P(a) it produces.
    const kInt = rng.nonZero(-5, 5);
    const r = a ** 3 + kInt * a * a + b * a + c;
    const k = frac(kInt, 1);
    const shown = ["x^3 + kx^2", formatSigned(b, "x"), formatSigned(c)].filter(Boolean).join(" ");
    return {
      ktca: "T",
      promptLatex: `When $${shown}$ is divided by $${formatLinear(1, -a)}$, the remainder is $${r}$. Find $k$.`,
      answerLatex: `k = ${formatFraction(k.n, k.d)}`,
      check: { kind: "equation", lhs: `x^3 + k*x^2 + (${b})*x + (${c})`, rhs: `${r}`, scope: { x: `${a}`, k: `${k.n}/${k.d}` } },
    };
  },
);
