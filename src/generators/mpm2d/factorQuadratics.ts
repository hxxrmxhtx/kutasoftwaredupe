import { defineGenerator, type Built } from "../define";
import { formatFactor, formatPolynomial, gcd, textPolynomial } from "@/lib/mathFormat";

/** Expand (a x + b)(c x + d) -> [ac, ad + bc, bd]. */
const expand = (a: number, b: number, c: number, d: number) => [a * c, a * d + b * c, b * d];

/** Order two factors so the output is canonical: (x - 3)(x + 2). */
function orderFactors(f: Array<[number, number]>): Array<[number, number]> {
  return [...f].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

function factorLatex(factors: Array<[number, number]>): string {
  const ord = orderFactors(factors);
  if (ord.length === 2 && ord[0][0] === ord[1][0] && ord[0][1] === ord[1][1]) {
    return `${formatFactor(ord[0][0], ord[0][1])}^2`;
  }
  return ord.map(([a, b]) => formatFactor(a, b)).join("");
}

const textFactor = (a: number, b: number) => `(${a}*x + (${b}))`;

/** MPM2D Quadratics: factoring trinomials. */
export const factorQuadratics = defineGenerator(
  {
    lessonId: "mpm2d-factor-quadratics",
    course: "MPM2D",
    unitId: "mpm2d-quadratics",
    title: "Factoring quadratic expressions",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // Monic: (x + p)(x + q), occasionally a difference of squares.
      const p = rng.nonZero(-9, 9);
      const q = rng.chance(0.2) ? -p : rng.nonZero(-9, 9);
      const coeffs = expand(1, p, 1, q);
      const ans = factorLatex([
        [1, p],
        [1, q],
      ]);
      return {
        ktca: "K",
        promptLatex: `Factor fully: $${formatPolynomial(coeffs)}$`,
        answerLatex: ans,
        check: { kind: "equivalent", a: textPolynomial(coeffs), b: `${textFactor(1, p)}*${textFactor(1, q)}`, vars: ["x"] },
      };
    }

    if (difficulty === "medium") {
      // Common factor first: k(x + p)(x + q).
      const k = rng.pick([2, 3, 4, 5, -2, -3]);
      const p = rng.nonZero(-8, 8);
      const q = rng.nonZero(-8, 8);
      const coeffs = expand(1, p, 1, q).map((c) => c * k);
      const lead = k === -1 ? "-" : String(k);
      return {
        ktca: "K",
        promptLatex: `Factor fully: $${formatPolynomial(coeffs)}$`,
        answerLatex: `${lead}${factorLatex([
          [1, p],
          [1, q],
        ])}`,
        check: {
          kind: "equivalent",
          a: textPolynomial(coeffs),
          b: `${k}*${textFactor(1, p)}*${textFactor(1, q)}`,
          vars: ["x"],
        },
      };
    }

    // Spicy
    if (rng.chance(0.3)) {
      // Thinking: integer values of k so that x^2 + kx + c factors.
      const c = rng.pick([6, 8, 10, 12, 15, 18, 20, -6, -8, -10, -12]);
      const ks = new Set<number>();
      for (let r = -Math.abs(c); r <= Math.abs(c); r++) {
        if (r !== 0 && c % r === 0) ks.add(r + c / r);
      }
      const sorted = [...ks].sort((a, b) => a - b);
      // Independent check: x^2 + kx + c factors over Z iff k^2 - 4c is a perfect square.
      const brute: number[] = [];
      for (let k = -60; k <= 60; k++) {
        const disc = k * k - 4 * c;
        if (disc >= 0 && Number.isInteger(Math.sqrt(disc))) brute.push(k);
      }
      return {
        ktca: "T",
        promptLatex: `Find all integer values of $k$ so that $x^2 + kx ${c < 0 ? "-" : "+"} ${Math.abs(c)}$ can be factored over the integers.`,
        answerLatex: `k = ${sorted.join(", ")}`,
        check: { kind: "assert", ok: brute.join(",") === sorted.join(","), note: `k-set mismatch for c=${c}` },
      };
    }
    // Non-monic: (a x + b)(c x + d) with gcd(a, b) = gcd(c, d) = 1, at least one leading coefficient > 1.
    let a = rng.pick([2, 3, 4, 5, 6]);
    let b = rng.nonZero(-7, 7);
    while (gcd(a, b) !== 1) b = rng.nonZero(-7, 7);
    const c = rng.pick([1, 2, 3]);
    let d = rng.nonZero(-7, 7);
    while (gcd(c, d) !== 1 || (c === a && d === b)) d = rng.nonZero(-7, 7);
    if (a * c === 1) a = 2;
    const coeffs = expand(a, b, c, d);
    return {
      ktca: "T",
      promptLatex: `Factor fully: $${formatPolynomial(coeffs)}$`,
      answerLatex: factorLatex([
        [a, b],
        [c, d],
      ]),
      check: { kind: "equivalent", a: textPolynomial(coeffs), b: `${textFactor(a, b)}*${textFactor(c, d)}`, vars: ["x"] },
    };
  },
);
