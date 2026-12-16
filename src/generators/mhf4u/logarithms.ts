import { defineGenerator, type Built } from "../define";
import { formatFraction, frac } from "@/lib/mathFormat";

const logBase = (b: number) => (b === 10 ? "\\log" : `\\log_{${b}}`);

/** MHF4U Exponential & logarithmic functions: evaluating logarithms and simple log equations. */
export const logarithms = defineGenerator(
  {
    lessonId: "mhf4u-evaluate-logs",
    course: "MHF4U",
    unitId: "mhf4u-exponential-log",
    title: "Evaluating logarithms",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    const b = rng.pick([2, 3, 4, 5, 10]);

    if (difficulty === "mild") {
      const maxK = b === 2 ? 7 : b >= 5 ? 3 : 4;
      const k = rng.int(0, maxK);
      const arg = b ** k;
      return {
        ktca: "K",
        promptLatex: `Evaluate: $${logBase(b)} ${arg}$`,
        answerLatex: String(k),
        check: { kind: "numeric", expr: `log(${arg}, ${b})`, expected: k, tol: 1e-9 },
      };
    }

    if (difficulty === "medium") {
      const kind = rng.pick(["reciprocal", "root", "sum"] as const);
      if (kind === "reciprocal") {
        const k = rng.int(1, b === 2 ? 5 : 3);
        return {
          ktca: "K",
          promptLatex: `Evaluate: $${logBase(b)} \\frac{1}{${b ** k}}$`,
          answerLatex: String(-k),
          check: { kind: "numeric", expr: `log(1/${b ** k}, ${b})`, expected: -k, tol: 1e-9 },
        };
      }
      if (kind === "root") {
        const n = rng.pick([2, 3]);
        const k = rng.int(1, 2);
        const val = frac(k, n);
        const rootSym = n === 2 ? `\\sqrt{${b ** k}}` : `\\sqrt[3]{${b ** k}}`;
        return {
          ktca: "K",
          promptLatex: `Evaluate: $${logBase(b)} ${rootSym}$`,
          answerLatex: formatFraction(val.n, val.d),
          check: { kind: "numeric", expr: `log(nthRoot(${b ** k}, ${n}), ${b})`, expected: val.n / val.d, tol: 1e-9 },
        };
      }
      // Log laws: log_b(f * b^k) - log_b(f) = k
      const k = rng.int(1, b === 2 ? 5 : 3);
      const f = rng.pick([3, 6, 7].filter((p) => p !== b));
      return {
        ktca: "K",
        promptLatex: `Evaluate using the laws of logarithms: $${logBase(b)} ${f * b ** k} - ${logBase(b)} ${f}$`,
        answerLatex: String(k),
        check: { kind: "numeric", expr: `log(${f * b ** k}, ${b}) - log(${f}, ${b})`, expected: k, tol: 1e-9 },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: solve log_b(x + a) = k  ->  x = b^k - a.
      const k = rng.int(1, b === 2 ? 5 : 3);
      const a = rng.nonZero(-9, 9);
      const x = b ** k - a;
      const inside = a > 0 ? `x + ${a}` : `x - ${-a}`;
      return {
        ktca: "T",
        promptLatex: `Solve for $x$: $${logBase(b)}(${inside}) = ${k}$`,
        answerLatex: `x = ${x}`,
        check: { kind: "numeric", expr: `log(${x} + (${a}), ${b})`, expected: k, tol: 1e-9 },
      };
    }
    // Application: doubling growth, t = log base 2 of ratio.
    const start = rng.pick([100, 200, 250, 500]);
    const doublings = rng.int(3, 8);
    const period = rng.pick([2, 3, 4, 5, 6]);
    const final = start * 2 ** doublings;
    return {
      ktca: "A",
      promptLatex: `A bacteria culture starts with ${start} cells and doubles every ${period} hours, so $N(t) = ${start}(2)^{\\frac{t}{${period}}}$. Use logarithms to find how long it takes to reach ${final} cells.`,
      answerLatex: `t = ${doublings * period} \\text{ hours}`,
      check: { kind: "numeric", expr: `${start} * 2^(${doublings * period}/${period})`, expected: final, tol: 1e-6 },
    };
  },
);
