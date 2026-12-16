import { defineGenerator, type Built } from "../define";
import { formatFraction, formatLinear, formatPolynomial, frac, textPolynomial } from "@/lib/mathFormat";

/** Multiply polynomials given as coefficient arrays (highest degree first). */
function mul(p: number[], q: number[]): number[] {
  const out = new Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)));
  return out;
}
function add(p: number[], q: number[]): number[] {
  const n = Math.max(p.length, q.length);
  const pp = [...new Array(n - p.length).fill(0), ...p];
  const qq = [...new Array(n - q.length).fill(0), ...q];
  return pp.map((a, i) => a + qq[i]);
}
const deriv = (p: number[]) => p.slice(0, -1).map((c, i) => c * (p.length - 1 - i));
const evalPoly = (c: number[], x: number) => c.reduce((acc, k) => acc * x + k, 0);

/** MCV4U Derivatives: product and quotient rules. */
export const productQuotient = defineGenerator(
  {
    lessonId: "mcv4u-product-quotient",
    course: "MCV4U",
    unitId: "mcv4u-derivatives",
    title: "Product and quotient rules",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // Product rule: (a x + b)(c x^2 + d)
      const f = [rng.nonZero(-5, 5), rng.int(-6, 6)];
      const g = [rng.nonZero(-4, 4), 0, rng.int(-7, 7)];
      const d = add(mul(deriv(f), g), mul(f, deriv(g)));
      return {
        ktca: "K",
        promptLatex: `Use the product rule to differentiate $f(x) = (${formatPolynomial(f)})(${formatPolynomial(g)})$. Simplify your answer.`,
        answerLatex: `f'(x) = ${formatPolynomial(d)}`,
        check: { kind: "derivative", f: `(${textPolynomial(f)})*(${textPolynomial(g)})`, df: textPolynomial(d), variable: "x" },
      };
    }

    if (difficulty === "medium") {
      // Quotient rule: (a x + b)/(c x + d)  ->  (ad - bc)/(cx + d)^2
      let a = 0, b = 0, c = 0, d = 0;
      do {
        a = rng.nonZero(-6, 6);
        b = rng.int(-8, 8);
        c = rng.nonZero(-4, 4);
        d = rng.nonZero(-8, 8);
      } while (a * d - b * c === 0);
      const num = a * d - b * c;
      return {
        ktca: "K",
        promptLatex: `Use the quotient rule to differentiate $y = \\frac{${formatLinear(a, b)}}{${formatLinear(c, d)}}$.`,
        answerLatex: `\\frac{dy}{dx} = ${num < 0 ? "-" : ""}\\frac{${Math.abs(num)}}{\\left(${formatLinear(c, d)}\\right)^2}`,
        check: { kind: "derivative", f: `(${a}*x + (${b}))/(${c}*x + (${d}))`, df: `(${num})/((${c}*x + (${d}))^2)`, variable: "x" },
      };
    }

    // Spicy (Thinking): slope of the tangent to a quotient at a point; answer rational.
    const p = [1, 0, rng.int(-5, 5)]; // x^2 + k
    const q = [1, rng.nonZero(-4, 4)]; // x + m
    let x0 = rng.int(-3, 3);
    if (evalPoly(q, x0) === 0) x0 += 1;
    // (p' q - p q') / q^2 at x0
    const top = evalPoly(deriv(p), x0) * evalPoly(q, x0) - evalPoly(p, x0) * evalPoly(deriv(q), x0);
    const bottom = evalPoly(q, x0) ** 2;
    const slope = frac(top, bottom);
    return {
      ktca: "T",
      promptLatex: `Find the slope of the tangent to $f(x) = \\frac{${formatPolynomial(p)}}{${formatPolynomial(q)}}$ at $x = ${x0}$.`,
      answerLatex: `f'(${x0}) = ${formatFraction(slope.n, slope.d)}`,
      check: {
        kind: "all",
        checks: [
          {
            kind: "derivative",
            f: `(${textPolynomial(p)})/(${textPolynomial(q)})`,
            df: `((${textPolynomial(deriv(p))})*(${textPolynomial(q)}) - (${textPolynomial(p)})*(${textPolynomial(deriv(q))}))/((${textPolynomial(q)})^2)`,
            variable: "x",
          },
          {
            kind: "equation",
            lhs: `((${textPolynomial(deriv(p))})*(${textPolynomial(q)}) - (${textPolynomial(p)})*(${textPolynomial(deriv(q))}))/((${textPolynomial(q)})^2)`,
            rhs: `${slope.n}/${slope.d}`,
            scope: { x: `${x0}` },
          },
        ],
      },
    };
  },
);
