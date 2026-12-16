import { defineGenerator, type Built } from "../define";
import { formatCombo, formatFraction, formatLinear, formatPoint, frac, fracDiv, fracEq, fracMul } from "@/lib/mathFormat";

/** MTH1W Linear relations: slope, intercepts and forms of a line. */
export const graphingLines = defineGenerator(
  {
    lessonId: "mth1w-graphing-lines",
    course: "MTH1W",
    unitId: "mth1w-linear",
    title: "Graphing linear relations",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const m = frac(rng.nonZero(-6, 6), rng.pick([1, 1, 2, 3]));
      const b = rng.int(-9, 9);
      return {
        ktca: "K",
        promptLatex: `State the slope and the $y$-intercept of $y = ${formatLinear(m, b)}$.`,
        answerLatex: `m = ${formatFraction(m.n, m.d)}, \\ b = ${b}`,
        check: { kind: "equation", lhs: `(${m.n}/${m.d})*x + (${b})`, rhs: `${b}`, scope: { x: "0" } },
      };
    }

    if (difficulty === "medium") {
      // Ax + By = C with integer intercepts (answer-first: choose intercepts p, q, then A = q/g, B = p/g).
      const p = rng.nonZero(-8, 8); // x-intercept
      const q = rng.nonZero(-8, 8); // y-intercept
      // x/p + y/q = 1  ->  q x + p y = p q
      let A = q, B = p, C = p * q;
      if (A < 0) [A, B, C] = [-A, -B, -C];
      const slope = fracDiv(-A, B);
      if (rng.chance(0.5)) {
        return {
          ktca: "K",
          promptLatex: `Find the $x$- and $y$-intercepts of $${formatCombo([[A, "x"], [B, "y"]])} = ${C}$.`,
          answerLatex: `x\\text{-int} = ${p}, \\ y\\text{-int} = ${q}`,
          check: {
            kind: "all",
            checks: [
              { kind: "equation", lhs: `${A}*x + (${B})*y`, rhs: `${C}`, scope: { x: `${p}`, y: "0" } },
              { kind: "equation", lhs: `${A}*x + (${B})*y`, rhs: `${C}`, scope: { x: "0", y: `${q}` } },
            ],
          },
        };
      }
      return {
        ktca: "K",
        promptLatex: `Rewrite $${formatCombo([[A, "x"], [B, "y"]])} = ${C}$ in slope-intercept form.`,
        answerLatex: `y = ${formatLinear(slope, q)}`,
        check: {
          kind: "equivalent",
          a: `(${C} - ${A}*x) / (${B})`,
          b: `(${slope.n}/${slope.d})*x + (${q})`,
          vars: ["x"],
        },
      };
    }

    // Spicy (Thinking): parallel / perpendicular / neither, then a line through a point.
    const m1 = frac(rng.nonZero(-5, 5), rng.pick([1, 2, 3]));
    const kind = rng.pick(["parallel", "perpendicular", "neither"] as const);
    const m2 = kind === "parallel" ? m1 : kind === "perpendicular" ? fracDiv(-1, m1) : fracMul(m1, rng.pick([2, -2, 3]));
    const b1 = rng.int(-6, 6);
    let b2Fixed = rng.int(-6, 6);
    if (kind === "parallel" && b2Fixed === b1) b2Fixed = b1 + 3;
    const x0 = rng.int(-4, 4);
    const y0 = rng.int(-6, 6);
    const perpSlope = fracDiv(-1, m1);
    const bPerp = frac(y0 * perpSlope.d - perpSlope.n * x0, perpSlope.d);
    const isPerp = fracEq(fracMul(m1, m2), -1);
    const isPar = fracEq(m1, m2);
    return {
      ktca: "T",
      promptLatex: `Are the lines $y = ${formatLinear(m1, b1)}$ and $y = ${formatLinear(m2, b2Fixed)}$ parallel, perpendicular, or neither? Then find the equation of the line perpendicular to the first line that passes through $${formatPoint(x0, y0)}$.`,
      answerLatex: `\\text{${kind}}; \\ y = ${formatLinear(perpSlope, bPerp)}`,
      check: {
        kind: "all",
        checks: [
          { kind: "assert", ok: (kind === "parallel") === isPar && (kind === "perpendicular") === isPerp, note: "relationship label" },
          { kind: "equation", lhs: `(${perpSlope.n}/${perpSlope.d})*x + (${bPerp.n}/${bPerp.d})`, rhs: `${y0}`, scope: { x: `${x0}` } },
          { kind: "equation", lhs: `(${perpSlope.n}/${perpSlope.d})*(${m1.n}/${m1.d})`, rhs: "-1", scope: {} },
        ],
      },
    };
  },
);
