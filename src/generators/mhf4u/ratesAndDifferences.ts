import { defineGenerator, type Built } from "../define";
import { formatFixed, formatPolynomial } from "@/lib/mathFormat";

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const evalPoly = (c: number[], x: number) => c.reduce((acc, k) => acc * x + k, 0);

/** Finite differences: degree and leading coefficient from a table of values. */
export const finiteDifferences = defineGenerator(
  { lessonId: "mhf4u-d4", course: "MHF4U", unitId: "mhf4u-u1", title: "Finite differences", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const deg = difficulty === "mild" ? 2 : difficulty === "medium" ? 3 : rng.int(3, 4);
    const coeffs = [rng.nonZero(-4, 4), ...Array.from({ length: deg }, () => rng.int(-6, 6))];
    const ys = Array.from({ length: deg + 3 }, (_, x) => evalPoly(coeffs, x));
    // Independent finite-difference computation for the check.
    let diffs = ys;
    for (let k = 0; k < deg; k++) diffs = diffs.slice(1).map((v, i) => v - diffs[i]);
    const constant = coeffs[0] * fact(deg);
    const table = ys.map((y, x) => `$f(${x}) = ${y}$`).join(", ");
    const ask = difficulty === "mild" ? "State the degree of the polynomial function and the value of the constant finite differences." : "Determine the degree of the polynomial function and its leading coefficient.";
    return {
      ktca: difficulty === "spicy" ? "T" : "K",
      promptLatex: `A polynomial function has these values: ${table}. ${ask}`,
      answerLatex:
        difficulty === "mild"
          ? `\\text{degree } ${deg}, \\text{ constant 2nd differences } = ${constant}`
          : `\\text{degree } ${deg}, a = ${coeffs[0]}`,
      check: { kind: "assert", ok: diffs.every((d) => d === constant) && constant / fact(deg) === coeffs[0], note: "nth differences constant and equal to a·n!" },
    };
  },
);

/** Instantaneous rate of change (estimated with a small interval, then exact for polynomials). */
export const instantaneousRate = defineGenerator(
  { lessonId: "mhf4u-d66", course: "MHF4U", unitId: "mhf4u-u7", title: "Instantaneous rate of change", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const a = rng.nonZero(-5, 5), b = rng.int(-8, 8), c = rng.int(-10, 10);
    const x0 = rng.int(-3, 4);
    const f = formatPolynomial([a, b, c]);
    if (difficulty === "mild") {
      const h = 0.01;
      const est = (evalPoly([a, b, c], x0 + h) - evalPoly([a, b, c], x0)) / h;
      return {
        ktca: "K",
        promptLatex: `Estimate the instantaneous rate of change of $f(x) = ${f}$ at $x = ${x0}$ using the interval $${x0} \\le x \\le ${x0 + h}$.`,
        answerLatex: `\\approx ${formatFixed(est, 2)}`,
        check: { kind: "numeric", expr: `((${a})*(${x0 + h})^2 + (${b})*(${x0 + h}) - ((${a})*(${x0})^2 + (${b})*(${x0})))/${h}`, expected: Number(est.toFixed(2)), tol: 0.005 + 1e-9 },
      };
    }
    if (difficulty === "medium") {
      const v = 2 * a * x0 + b;
      return {
        ktca: "K",
        promptLatex: `Use a centred interval to find the instantaneous rate of change of $f(x) = ${f}$ at $x = ${x0}$.`,
        answerLatex: `${v}`,
        check: { kind: "numeric", expr: `((${a})*(${x0}+0.001)^2 + (${b})*(${x0}+0.001) - ((${a})*(${x0}-0.001)^2 + (${b})*(${x0}-0.001)))/0.002`, expected: v, tol: 1e-6 },
      };
    }
    const p = rng.int(2, 6) * 100, k = rng.int(2, 9) / 100;
    const t = rng.int(2, 8);
    const rate = p * Math.log(1 + k) * (1 + k) ** t;
    return {
      ktca: "A",
      promptLatex: `A bacteria population is modelled by $P(t) = ${p}(${formatFixed(1 + k, 2)})^t$, where $t$ is in hours. Estimate how fast the population is growing at $t = ${t}$ h, using a centred interval with $h = 0.001$. Round to one decimal place.`,
      answerLatex: `\\approx ${formatFixed(rate, 1)} \\text{ bacteria/h}`,
      check: { kind: "numeric", expr: `(${p}*${1 + k}^(${t}+0.001) - ${p}*${1 + k}^(${t}-0.001))/0.002`, expected: Number(rate.toFixed(1)), tol: 0.05 + 1e-6 },
    };
  },
);
