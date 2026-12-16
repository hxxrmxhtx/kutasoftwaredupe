import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPolynomial, frac, textPolynomial } from "@/lib/mathFormat";

/** MPM2D Quadratics: solving quadratic equations by factoring (answer-first roots). */
export const solveQuadratic = defineGenerator(
  {
    lessonId: "mpm2d-solve-quadratic",
    course: "MPM2D",
    unitId: "mpm2d-quadratics",
    title: "Solving quadratic equations by factoring",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const r1 = rng.int(-9, 9);
      let r2 = rng.int(-9, 9);
      if (r2 === r1) r2 = r1 === 9 ? -9 : r1 + 1;
      const coeffs = [1, -(r1 + r2), r1 * r2];
      const roots = [r1, r2].sort((a, b) => a - b);
      return {
        ktca: "K",
        promptLatex: `Solve: $${formatPolynomial(coeffs)} = 0$`,
        answerLatex: `x = ${roots[0]} \\text{ or } x = ${roots[1]}`,
        check: {
          kind: "all",
          checks: roots.map((r) => ({ kind: "equation" as const, lhs: textPolynomial(coeffs), rhs: "0", scope: { x: `${r}` } })),
        },
      };
    }

    if (difficulty === "medium") {
      // (a x - p)(x - q) = 0 with a rational root p/a, then move a term to the right side.
      const a = rng.pick([2, 3, 4, 5]);
      let p = rng.nonZero(-7, 7);
      while (p % a === 0) p = rng.nonZero(-7, 7);
      const q = rng.int(-6, 6);
      const coeffs = [a, -(p + a * q), p * q];
      // Present as ax^2 + bx = -c (rearranging is part of the skill).
      const lhs = formatPolynomial([coeffs[0], coeffs[1], 0]);
      const rhs = -coeffs[2];
      const r1 = frac(p, a);
      const rootsLatex = [formatFraction(r1.n, r1.d), String(q)];
      const ordered = r1.n / r1.d < q ? rootsLatex : [rootsLatex[1], rootsLatex[0]];
      return {
        ktca: "K",
        promptLatex: `Solve: $${lhs} = ${rhs}$`,
        answerLatex: `x = ${ordered[0]} \\text{ or } x = ${ordered[1]}`,
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: textPolynomial([coeffs[0], coeffs[1], 0]), rhs: `${rhs}`, scope: { x: `${p}/${a}` } },
            { kind: "equation", lhs: textPolynomial([coeffs[0], coeffs[1], 0]), rhs: `${rhs}`, scope: { x: `${q}` } },
          ],
        },
      };
    }

    // Spicy (Application): projectile h = -5(t + s)(t - T) where T is the landing time.
    const T = rng.int(3, 9);
    const s = rng.int(1, 3);
    const coeffs = [-5, -5 * (s - T), 5 * s * T]; // -5t^2 + 5(T - s)t + 5sT
    if (rng.chance(0.5)) {
      return {
        ktca: "A",
        promptLatex: `A ball is thrown from the top of a building. Its height in metres after $t$ seconds is $h = ${formatPolynomial(coeffs, "t")}$. How long does it take the ball to hit the ground?`,
        answerLatex: `t = ${T} \\text{ s}`,
        solutionSteps: [`${formatPolynomial(coeffs, "t")} = 0`, `-5(t + ${s})(t - ${T}) = 0`, `t = ${T} \\text{ (reject } t = -${s}\\text{)}`],
        check: { kind: "equation", lhs: textPolynomial(coeffs, "t"), rhs: "0", scope: { t: `${T}` } },
      };
    }
    // Thinking: build the equation from its roots.
    const den = rng.pick([2, 3]);
    let num = rng.nonZero(-5, 5);
    while (num % den === 0) num = rng.nonZero(-5, 5);
    const r1 = frac(num, den);
    const r2 = rng.int(-6, 6);
    // (d x - n)(x - r2) = 0
    const eq = [r1.d, -(r1.n + r1.d * r2), r1.n * r2];
    return {
      ktca: "T",
      promptLatex: `Find a quadratic equation with integer coefficients whose roots are $x = ${formatFraction(r1.n, r1.d)}$ and $x = ${r2}$. Write it in the form $ax^2 + bx + c = 0$.`,
      answerLatex: `${formatPolynomial(eq)} = 0 \\text{ (or any non-zero multiple)}`,
      check: {
        kind: "all",
        checks: [
          { kind: "equation", lhs: textPolynomial(eq), rhs: "0", scope: { x: `${r1.n}/${r1.d}` } },
          { kind: "equation", lhs: textPolynomial(eq), rhs: "0", scope: { x: `${r2}` } },
        ],
      },
    };
  },
);
