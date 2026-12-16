import { defineGenerator, type Built } from "../define";
import { formatCombo, formatFraction, formatLinear, formatPoint, frac } from "@/lib/mathFormat";

/** MPM2D Linear systems: solving by substitution / elimination (answer-first intersection point). */
export const linearSystems = defineGenerator(
  {
    lessonId: "mpm2d-linear-systems",
    course: "MPM2D",
    unitId: "mpm2d-linear-systems",
    title: "Solving linear systems",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    const x = rng.int(-6, 6);
    const y = rng.int(-6, 6);

    if (difficulty === "mild") {
      // y = m1 x + b1 and y = m2 x + b2 (substitution).
      const m1 = rng.nonZero(-4, 4);
      let m2 = rng.nonZero(-4, 4);
      if (m2 === m1) m2 = -m1;
      const b1 = y - m1 * x;
      const b2 = y - m2 * x;
      return {
        ktca: "K",
        promptLatex: `Solve the linear system:\n\n$$y = ${formatLinear(m1, b1)}$$\n\n$$y = ${formatLinear(m2, b2)}$$`,
        answerLatex: formatPoint(x, y),
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: "y", rhs: `${m1}*x + (${b1})`, scope: { x: `${x}`, y: `${y}` } },
            { kind: "equation", lhs: "y", rhs: `${m2}*x + (${b2})`, scope: { x: `${x}`, y: `${y}` } },
          ],
        },
      };
    }

    if (difficulty === "medium") {
      // a1 x + b1 y = c1, a2 x + b2 y = c2 (elimination), non-parallel.
      let a1 = 0, b1 = 0, a2 = 0, b2 = 0;
      do {
        a1 = rng.nonZero(-5, 5);
        b1 = rng.nonZero(-5, 5);
        a2 = rng.nonZero(-5, 5);
        b2 = rng.nonZero(-5, 5);
      } while (a1 * b2 - a2 * b1 === 0);
      const c1 = a1 * x + b1 * y;
      const c2 = a2 * x + b2 * y;
      return {
        ktca: "K",
        promptLatex: `Solve by elimination:\n\n$$${formatCombo([[a1, "x"], [b1, "y"]])} = ${c1}$$\n\n$$${formatCombo([[a2, "x"], [b2, "y"]])} = ${c2}$$`,
        answerLatex: formatPoint(x, y),
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: `${a1}*x + (${b1})*y`, rhs: `${c1}`, scope: { x: `${x}`, y: `${y}` } },
            { kind: "equation", lhs: `${a2}*x + (${b2})*y`, rhs: `${c2}`, scope: { x: `${x}`, y: `${y}` } },
          ],
        },
      };
    }

    // Spicy
    if (rng.chance(0.55)) {
      // Application: ticket sales.
      const adultPrice = rng.pick([12, 14, 15, 16, 18]);
      const studentPrice = rng.pick([6, 7, 8, 9, 10]);
      const adults = rng.int(40, 160);
      const students = rng.int(60, 220);
      const total = adults + students;
      const revenue = adults * adultPrice + students * studentPrice;
      return {
        ktca: "A",
        promptLatex: `A school play sold ${total} tickets for a total of \\$${revenue}. Adult tickets cost \\$${adultPrice} and student tickets cost \\$${studentPrice}. Write and solve a linear system to find how many of each type were sold.`,
        answerLatex: `a + s = ${total}, \\ ${adultPrice}a + ${studentPrice}s = ${revenue}; \\ ${adults} \\text{ adult}, \\ ${students} \\text{ student}`,
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: "a + s", rhs: `${total}`, scope: { a: `${adults}`, s: `${students}` } },
            { kind: "equation", lhs: `${adultPrice}*a + ${studentPrice}*s`, rhs: `${revenue}`, scope: { a: `${adults}`, s: `${students}` } },
          ],
        },
      };
    }
    // Thinking: value of k for which the system has no solution.
    // a x + b y = c and k x + d y = e are parallel when a*d = b*k -> k = a*d/b.
    const a = rng.nonZero(-6, 6);
    const b = rng.pick([1, 2, 3, 4, -2, -3]);
    const d = rng.pick([2, 3, 4, 6, -2, -4]);
    const k = frac(a * d, b);
    const c = rng.nonZero(-9, 9);
    // Choose e so the lines are distinct (not the same line): need e != c*d/b.
    let e = rng.nonZero(-9, 9);
    if (e * b === c * d) e += 1;
    return {
      ktca: "T",
      promptLatex: `For what value of $k$ does this system have no solution? Explain.\n\n$$${formatCombo([[a, "x"], [b, "y"]])} = ${c}$$\n\n$$kx ${d < 0 ? "-" : "+"} ${Math.abs(d)}y = ${e}$$`,
      answerLatex: `k = ${formatFraction(k.n, k.d)} \\text{ (the lines are then parallel and distinct)}`,
      check: {
        kind: "all",
        checks: [
          { kind: "equation", lhs: `${a}*${d}`, rhs: `${b}*k`, scope: { k: `${k.n}/${k.d}` } },
          { kind: "assert", ok: e * b !== c * d, note: "lines must be distinct" },
        ],
      },
    };
  },
);
