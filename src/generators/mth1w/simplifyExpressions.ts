import { defineGenerator, type Built } from "../define";
import { formatCombo, formatLinear, formatPolynomial, textPolynomial } from "@/lib/mathFormat";

/** MTH1W Algebra: collecting like terms, distributing, multiplying binomials. */
export const simplifyExpressions = defineGenerator(
  {
    lessonId: "mth1w-simplify-expressions",
    course: "MTH1W",
    unitId: "mth1w-algebra",
    title: "Simplifying algebraic expressions",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // ax + b + cx + d (+ ey) collected.
      const a = rng.nonZero(-9, 9);
      const b = rng.nonZero(-12, 12);
      let c = rng.nonZero(-9, 9);
      if (a + c === 0) c += 1;
      const d = rng.nonZero(-12, 12);
      const useY = rng.chance(0.5);
      const e = useY ? rng.nonZero(-6, 6) : 0;
      const f = useY ? rng.nonZero(-6, 6) : 0;
      const prompt = formatCombo([
        [a, "x"],
        [b, ""],
        [e, "y"],
        [c, "x"],
        [f, "y"],
        [d, ""],
      ]);
      const answer = formatCombo([
        [a + c, "x"],
        [e + f, "y"],
        [b + d, ""],
      ]);
      return {
        ktca: "K",
        promptLatex: `Simplify by collecting like terms: $${prompt}$`,
        answerLatex: answer,
        check: {
          kind: "equivalent",
          a: `${a}*x + (${b}) + (${e})*y + (${c})*x + (${f})*y + (${d})`,
          b: `${a + c}*x + (${e + f})*y + (${b + d})`,
          vars: ["x", "y"],
        },
      };
    }

    if (difficulty === "medium") {
      // k(ax + b) - m(cx + d)
      const k = rng.pick([2, 3, 4, 5, -2, -3]);
      const m = rng.pick([2, 3, 4, 5, 6]);
      const a = rng.nonZero(-5, 5);
      const b = rng.nonZero(-8, 8);
      const c = rng.nonZero(-5, 5);
      const d = rng.nonZero(-8, 8);
      const res = [k * a - m * c, k * b - m * d];
      return {
        ktca: "K",
        promptLatex: `Expand and simplify: $${k}(${formatLinear(a, b)}) - ${m}(${formatLinear(c, d)})$`,
        answerLatex: formatPolynomial(res),
        check: { kind: "equivalent", a: `${k}*(${a}*x + (${b})) - ${m}*(${c}*x + (${d}))`, b: textPolynomial(res), vars: ["x"] },
      };
    }

    // Spicy
    const a = rng.pick([1, 2, 3]);
    const b = rng.nonZero(-7, 7);
    const c = rng.pick([1, 2, 3, 4]);
    const d = rng.nonZero(-7, 7);
    const res = [a * c, a * d + b * c, b * d];
    if (rng.chance(0.5)) {
      // Application: area of a rectangle with binomial side lengths (keep sides positive-looking).
      const bb = Math.abs(b);
      const dd = Math.abs(d);
      const area = [a * c, a * dd + bb * c, bb * dd];
      return {
        ktca: "A",
        promptLatex: `A rectangle is $(${formatLinear(a, bb)})$ cm long and $(${formatLinear(c, dd)})$ cm wide. Write a simplified expression for its area.`,
        answerLatex: `A = ${formatPolynomial(area)} \\text{ cm}^2`,
        check: { kind: "equivalent", a: `(${a}*x + ${bb})*(${c}*x + ${dd})`, b: textPolynomial(area), vars: ["x"] },
      };
    }
    return {
      ktca: "T",
      promptLatex: `Expand and simplify: $(${formatLinear(a, b)})(${formatLinear(c, d)})$`,
      answerLatex: formatPolynomial(res),
      check: { kind: "equivalent", a: `(${a}*x + (${b}))*(${c}*x + (${d}))`, b: textPolynomial(res), vars: ["x"] },
    };
  },
);
