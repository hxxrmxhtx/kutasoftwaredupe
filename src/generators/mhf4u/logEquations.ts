import { defineGenerator, type Built } from "../define";
import { formatFixed, formatLinear } from "@/lib/mathFormat";

/** MHF4U Exponential & logarithmic functions: solving exponential and logarithmic equations. */
export const logEquations = defineGenerator(
  {
    lessonId: "mhf4u-log-equations",
    course: "MHF4U",
    unitId: "mhf4u-exponential-log",
    title: "Solving exponential and log equations",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // b^(x + p) = b^k  (shown as an integer power)
      const b = rng.pick([2, 3, 5]);
      const k = rng.int(2, b === 2 ? 7 : 4);
      const p = rng.nonZero(-3, 3);
      const x = k - p;
      return {
        ktca: "K",
        promptLatex: `Solve: $${b}^{${formatLinear(1, p)}} = ${b ** k}$`,
        answerLatex: `x = ${x}`,
        check: { kind: "equation", lhs: `${b}^(x + (${p}))`, rhs: `${b ** k}`, scope: { x: `${x}` } },
      };
    }

    if (difficulty === "medium") {
      if (rng.chance(0.5)) {
        // Common base: (b^m)^(x + p) = (b^n)^(x + q)  ->  m(x + p) = n(x + q)
        const b = 2;
        const [m, n] = rng.pick([[2, 3], [3, 2], [2, 4], [4, 3], [3, 4]] as const);
        const x = rng.int(-4, 6);
        const p = rng.int(-3, 3);
        // q chosen so the equation holds at x: n(x + q) = m(x + p)  ->  q = (m(x + p) - n x)/n must be an integer
        let q = (m * (x + p) - n * x) / n;
        let pp = p;
        for (let tries = 0; !Number.isInteger(q) && tries < 10; tries++) {
          pp += 1;
          q = (m * (x + pp) - n * x) / n;
        }
        if (!Number.isInteger(q)) {
          pp = 0;
          q = ((m - n) * x) / n;
        }
        if (Number.isInteger(q) && m !== n) {
          const lhsLatex = `${b ** m}^{${formatLinear(1, pp)}}`;
          const rhsLatex = `${b ** n}^{${formatLinear(1, q)}}`;
          return {
            ktca: "K",
            promptLatex: `Solve by writing both sides with a common base: $${lhsLatex} = ${rhsLatex}$`,
            answerLatex: `x = ${x}`,
            check: { kind: "equation", lhs: `${b ** m}^(x + (${pp}))`, rhs: `${b ** n}^(x + (${q}))`, scope: { x: `${x}` } },
          };
        }
      }
      // log_b(x) + log_b(x - c) = k  with integer root r: r(r - c) = b^k
      const options = [
        { b: 2, k: 3, c: 2, r: 4 },
        { b: 2, k: 4, c: 6, r: 8 },
        { b: 2, k: 5, c: 4, r: 8 },
        { b: 3, k: 2, c: 8, r: 9 },
        { b: 2, k: 4, c: 15, r: 16 },
        { b: 6, k: 1, c: 1, r: 3 },
        { b: 10, k: 2, c: 15, r: 20 },
        { b: 10, k: 2, c: 21, r: 25 },
      ];
      const o = rng.pick(options);
      const base = o.b === 10 ? "\\log" : `\\log_{${o.b}}`;
      return {
        ktca: "K",
        promptLatex: `Solve: $${base} x + ${base}(x - ${o.c}) = ${o.k}$`,
        answerLatex: `x = ${o.r} \\ (\\text{reject } x = ${o.c - o.r} \\text{, outside the domain})`,
        check: {
          kind: "all",
          checks: [
            { kind: "numeric", expr: `log(${o.r}, ${o.b}) + log(${o.r} - ${o.c}, ${o.b})`, expected: o.k, tol: 1e-9 },
            // The other root of x^2 - c x - b^k = 0 is c - r, which must be negative (rejected).
            { kind: "equation", lhs: textQuad(o.c, o.b ** o.k), rhs: "0", scope: { x: `${o.c - o.r}` } },
            { kind: "assert", ok: o.c - o.r <= 0, note: "rejected root must be outside the domain" },
          ],
        },
      };
    }

    // Spicy (Application): solve a^x = N with logs (decimal answer).
    const rate = rng.pick([3, 4, 5, 6, 8]);
    const principal = rng.pick([500, 1000, 2000, 5000]);
    const target = principal * rng.pick([2, 3]);
    const years = Math.log(target / principal) / Math.log(1 + rate / 100);
    return {
      ktca: "A",
      promptLatex: `\\$${principal} is invested at ${rate}% per year, compounded annually, so $A = ${principal}(${1 + rate / 100})^t$. How many years until it grows to \\$${target}? Round to two decimal places.`,
      answerLatex: `t = \\frac{\\log ${target / principal}}{\\log ${1 + rate / 100}} \\approx ${formatFixed(years, 2)} \\text{ years}`,
      check: { kind: "numeric", expr: `log(${target / principal}) / log(${1 + rate / 100})`, expected: Number(years.toFixed(2)), tol: 0.005 + 1e-9 },
    };
  },
);

/** x^2 - c x - n as mathjs text. */
function textQuad(c: number, n: number): string {
  return `x^2 - (${c})*x - (${n})`;
}
