import { defineGenerator, type Built } from "../define";
import { formatFraction, formatLinear, formatPoint, frac, paren } from "@/lib/mathFormat";

/** MTH1W Linear relations: slope and equations of lines. */
export const slope = defineGenerator(
  {
    lessonId: "mth1w-slope",
    course: "MTH1W",
    unitId: "mth1w-linear",
    title: "Slope from two points",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    // Answer first: pick the slope, then a run, then derive the rise.
    const m = difficulty === "mild" ? frac(rng.nonZero(-5, 5)) : frac(rng.nonZero(-6, 6), rng.pick([2, 3, 4, 5]));
    const run = m.d * rng.pick([1, 2]) * rng.sign();
    const rise = (m.n * run) / m.d;
    const x1 = rng.int(-6, 6);
    const y1 = rng.int(-8, 8);
    const x2 = x1 + run;
    const y2 = y1 + rise;
    const mLatex = formatFraction(m.n, m.d);

    if (difficulty === "mild" || difficulty === "medium") {
      return {
        ktca: "K",
        promptLatex: `Find the slope of the line through $${formatPoint(x1, y1)}$ and $${formatPoint(x2, y2)}$.`,
        answerLatex: `m = ${mLatex}`,
        solutionSteps: [`m = \\frac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = \\frac{${rise}}{${run}} = ${mLatex}`],
        check: { kind: "equation", lhs: `(${y2} - (${y1})) / (${x2} - (${x1}))`, rhs: `${m.n}/${m.d}`, scope: {} },
      };
    }

    // Spicy: equation of the line in y = mx + b form (b may be fractional).
    const b = frac(y1 * m.d - m.n * x1, m.d);
    if (rng.chance(0.4)) {
      // Application: rate of change in context.
      const rate = rng.pick([12, 15, 18, 20, 25]);
      const start = rng.pick([40, 50, 60, 75, 100]);
      const t1 = rng.int(2, 4);
      const t2 = t1 + rng.int(2, 5);
      return {
        ktca: "A",
        promptLatex: `A plant is $${start + rate * t1}$ mm tall after ${t1} weeks and $${start + rate * t2}$ mm tall after ${t2} weeks. Assuming it grows at a constant rate, write an equation for its height $h$ (mm) after $t$ weeks, and state its height when planted.`,
        answerLatex: `h = ${formatLinear(rate, start, "t")}, \\text{ planted at } ${start} \\text{ mm}`,
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: `${rate}*t + ${start}`, rhs: `${start + rate * t1}`, scope: { t: `${t1}` } },
            { kind: "equation", lhs: `${rate}*t + ${start}`, rhs: `${start + rate * t2}`, scope: { t: `${t2}` } },
          ],
        },
      };
    }
    return {
      ktca: "T",
      promptLatex: `Find the equation of the line through $${formatPoint(x1, y1)}$ and $${formatPoint(x2, y2)}$ in the form $y = mx + b$.`,
      answerLatex: `y = ${formatLinear(m, b)}`,
      check: {
        kind: "all",
        checks: [
          { kind: "equation", lhs: `(${m.n}/${m.d})*x + (${b.n}/${b.d})`, rhs: `${y1}`, scope: { x: `${x1}` } },
          { kind: "equation", lhs: `(${m.n}/${m.d})*x + (${b.n}/${b.d})`, rhs: `${y2}`, scope: { x: `${x2}` } },
        ],
      },
    };
  },
);
