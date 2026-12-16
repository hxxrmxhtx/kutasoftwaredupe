import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPolynomial, frac, fracAdd, fracMul, textFrac, textPolynomial, type Frac } from "@/lib/mathFormat";

/** Evaluate a polynomial (highest degree first) exactly at a rational x. */
function evalPoly(coeffs: number[], x: Frac): Frac {
  return coeffs.reduce<Frac>((acc, c) => fracAdd(fracMul(acc, x), c), frac(0));
}

/** MCR3U Characteristics of functions: function notation. */
export const functionNotation = defineGenerator(
  {
    lessonId: "mcr3u-function-notation",
    course: "MCR3U",
    unitId: "mcr3u-functions",
    title: "Function notation",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const f = rng.chance(0.5) ? [rng.nonZero(-6, 6), rng.int(-9, 9)] : [rng.nonZero(-3, 3), rng.int(-6, 6), rng.int(-9, 9)];
      const a = rng.int(-5, 5);
      const v = evalPoly(f, frac(a));
      return {
        ktca: "K",
        promptLatex: `If $f(x) = ${formatPolynomial(f)}$, find $f(${a})$.`,
        answerLatex: `f(${a}) = ${formatFraction(v.n, v.d)}`,
        solutionSteps: [`f(${a}) = ${formatPolynomial(f).replace(/x/g, `\\left(${a}\\right)`)}`],
        check: { kind: "equation", lhs: textPolynomial(f), rhs: textFrac(v), scope: { x: `${a}` } },
      };
    }

    if (difficulty === "medium") {
      const f = [rng.nonZero(-3, 3), rng.int(-6, 6), rng.int(-9, 9)];
      const g = [rng.nonZero(-5, 5), rng.int(-8, 8)];
      const a = rng.int(-4, 4);
      const b = frac(rng.nonZero(-3, 3), 2);
      const fa = evalPoly(f, frac(a));
      const gb = evalPoly(g, b);
      const total = fracAdd(fracMul(2, fa), fracMul(-1, gb));
      return {
        ktca: "K",
        promptLatex: `Given $f(x) = ${formatPolynomial(f)}$ and $g(x) = ${formatPolynomial(g)}$, evaluate $2f(${a}) - g\\left(${formatFraction(b.n, b.d)}\\right)$.`,
        answerLatex: formatFraction(total.n, total.d),
        check: {
          kind: "equation",
          lhs: `2*(${textPolynomial(f).replace(/x/g, `(${a})`)}) - (${textPolynomial(g).replace(/x/g, `(${b.n}/${b.d})`)})`,
          rhs: textFrac(total),
          scope: {},
        },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: find f(x + h) - simplify to a polynomial in x.
      const a = rng.nonZero(-3, 3);
      const b = rng.int(-6, 6);
      const c = rng.int(-9, 9);
      const k = rng.nonZero(-4, 4);
      // f(x + k) = a(x + k)^2 + b(x + k) + c
      const res = [a, 2 * a * k + b, a * k * k + b * k + c];
      const shifted = formatPolynomial([1, k]);
      return {
        ktca: "T",
        promptLatex: `If $f(x) = ${formatPolynomial([a, b, c])}$, find and simplify $f(${shifted})$.`,
        answerLatex: `f(${shifted}) = ${formatPolynomial(res)}`,
        check: {
          kind: "equivalent",
          a: `${a}*(x + (${k}))^2 + (${b})*(x + (${k})) + (${c})`,
          b: textPolynomial(res),
          vars: ["x"],
        },
      };
    }
    // Application/Thinking: solve f(x) = k for a quadratic with integer roots.
    const r1 = rng.int(-6, 6);
    let r2 = rng.int(-6, 6);
    if (r2 === r1) r2 = r1 + 2;
    const shift = rng.int(-10, 10);
    // f(x) = (x - r1)(x - r2) + shift, ask f(x) = shift
    const f = [1, -(r1 + r2), r1 * r2 + shift];
    const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
    return {
      ktca: "T",
      promptLatex: `If $f(x) = ${formatPolynomial(f)}$, find all values of $x$ for which $f(x) = ${shift}$.`,
      answerLatex: `x = ${lo} \\text{ or } x = ${hi}`,
      check: {
        kind: "all",
        checks: [lo, hi].map((r) => ({ kind: "equation" as const, lhs: textPolynomial(f), rhs: `${shift}`, scope: { x: `${r}` } })),
      },
    };
  },
);
