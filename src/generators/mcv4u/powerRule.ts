import { defineGenerator, type Built } from "../define";
import { formatLinear, formatPolynomial, formatPower, joinTerms, textPolynomial } from "@/lib/mathFormat";

/** A term c * x^n with integer c and n (n may be negative). */
type PowerTerm = [coef: number, exp: number];

/** LaTeX for c*x^n, writing negative powers as fractions: -2x^{-3} -> -\frac{2}{x^3}. */
function termLatex([c, n]: PowerTerm): string {
  if (c === 0) return "";
  if (n >= 0) {
    const v = formatPower("x", n);
    if (!v) return String(c);
    return c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`;
  }
  const body = `\\frac{${Math.abs(c)}}{${formatPower("x", -n)}}`;
  return c < 0 ? `-${body}` : body;
}

const sumLatex = (terms: PowerTerm[]) => joinTerms(terms.map(termLatex));
const sumText = (terms: PowerTerm[]) => terms.map(([c, n]) => `(${c})*x^(${n})`).join(" + ") || "0";
const differentiate = (terms: PowerTerm[]): PowerTerm[] =>
  terms.filter(([c, n]) => c !== 0 && n !== 0).map(([c, n]) => [c * n, n - 1]);

/** MCV4U Derivatives: the power rule. */
export const powerRule = defineGenerator(
  {
    lessonId: "mcv4u-power-rule",
    course: "MCV4U",
    unitId: "mcv4u-derivatives",
    title: "Power rule for derivatives",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const deg = rng.int(2, 4);
      const coeffs = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rng.nonZero(-6, 6) : rng.int(-9, 9)));
      const terms: PowerTerm[] = coeffs.map((c, i) => [c, deg - i]);
      const d = differentiate(terms);
      return {
        ktca: "K",
        promptLatex: `Differentiate: $f(x) = ${sumLatex(terms)}$`,
        answerLatex: `f'(x) = ${sumLatex(d)}`,
        check: { kind: "derivative", f: textPolynomial(coeffs), df: sumText(d), variable: "x" },
      };
    }

    if (difficulty === "medium") {
      // Mix positive and negative integer exponents.
      const terms: PowerTerm[] = [
        [rng.nonZero(-5, 5), rng.int(2, 5)],
        [rng.nonZero(-6, 6), rng.int(-3, -1)],
        [rng.int(-9, 9), 0],
      ];
      const d = differentiate(terms);
      return {
        ktca: "K",
        promptLatex: `Differentiate: $y = ${sumLatex(terms)}$`,
        answerLatex: `\\frac{dy}{dx} = ${sumLatex(d)}`,
        check: { kind: "derivative", f: sumText(terms), df: sumText(d), variable: "x" },
      };
    }

    // Spicy: equation of the tangent line at x = a (answer-first: integer point and slope).
    const terms: PowerTerm[] = [
      [rng.nonZero(-3, 3), rng.int(2, 3)],
      [rng.int(-6, 6), 1],
      [rng.int(-8, 8), 0],
    ];
    const a = rng.int(-3, 3);
    const fa = terms.reduce((s, [c, n]) => s + c * a ** n, 0);
    const slope = differentiate(terms).reduce((s, [c, n]) => s + c * a ** n, 0);
    const intercept = fa - slope * a;
    const isApplication = rng.chance(0.4);
    if (isApplication) {
      // Instantaneous rate of change in context.
      const t = rng.int(1, 5);
      const h = [-5, rng.int(15, 30), rng.int(1, 20)]; // h(t) = -5t^2 + v t + h0
      const v = 2 * h[0] * t + h[1];
      return {
        ktca: "A",
        promptLatex: `A ball's height in metres is $h(t) = ${formatPolynomial(h, "t")}$. Find its instantaneous velocity at $t = ${t}$ s.`,
        answerLatex: `h'(${t}) = ${v} \\text{ m/s}`,
        check: {
          kind: "all",
          checks: [
            { kind: "derivative", f: `${h[0]}*t^2 + ${h[1]}*t + ${h[2]}`, df: `${2 * h[0]}*t + ${h[1]}`, variable: "t" },
            { kind: "equation", lhs: `${2 * h[0]}*t + ${h[1]}`, rhs: `${v}`, scope: { t: `${t}` } },
          ],
        },
      };
    }
    return {
      ktca: "T",
      promptLatex: `Find the equation of the tangent line to $f(x) = ${sumLatex(terms)}$ at $x = ${a}$.`,
      answerLatex: `y = ${formatLinear(slope, intercept)}`,
      solutionSteps: [`f(${a}) = ${fa}`, `f'(${a}) = ${slope}`],
      check: {
        kind: "all",
        checks: [
          { kind: "equation", lhs: sumText(terms), rhs: `${slope}*x + (${intercept})`, scope: { x: `${a}` } },
          { kind: "derivative", f: sumText(terms), df: sumText(differentiate(terms)), variable: "x" },
          { kind: "equation", lhs: sumText(differentiate(terms)), rhs: `${slope}`, scope: { x: `${a}` } },
        ],
      },
    };
  },
);
