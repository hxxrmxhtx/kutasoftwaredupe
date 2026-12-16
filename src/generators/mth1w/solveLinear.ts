import { defineGenerator, type Built } from "../define";
import { formatFraction, formatLinear, formatTerm, frac, joinTerms, textFrac } from "@/lib/mathFormat";

/** MTH1W Algebra: solving linear equations (answer-first). */
export const solveLinear = defineGenerator(
  {
    lessonId: "mth1w-solve-linear",
    course: "MTH1W",
    unitId: "mth1w-algebra",
    title: "Solving linear equations",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // ax + b = c with an integer answer.
      const x = rng.int(-10, 10);
      const a = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, -2, -3, -4, -5]);
      const b = rng.nonZero(-15, 15);
      const c = a * x + b;
      return {
        ktca: "K",
        promptLatex: `Solve for $x$: $${formatLinear(a, b)} = ${c}$`,
        answerLatex: `x = ${x}`,
        solutionSteps: [`${formatTerm(a, "x")} = ${c - b}`, `x = ${x}`],
        check: { kind: "equation", lhs: `${a}*x + ${textFrac(b)}`, rhs: `${c}`, scope: { x: `${x}` } },
      };
    }

    if (difficulty === "medium") {
      const x = rng.int(-8, 8);
      if (rng.chance(0.3)) {
        // Application: flat fee + per-unit rate.
        const fee = rng.pick([3, 4, 5, 6, 8]);
        const rate = rng.pick([2, 3, 4, 5]);
        const km = rng.int(4, 18);
        const total = fee + rate * km;
        return {
          ktca: "A",
          promptLatex: `A taxi charges a flat fee of \\$${fee} plus \\$${rate} per kilometre. A trip cost \\$${total}. Write and solve an equation to find the length of the trip, $d$, in kilometres.`,
          answerLatex: `${rate}d + ${fee} = ${total}, \\ d = ${km} \\text{ km}`,
          check: { kind: "equation", lhs: `${rate}*d + ${fee}`, rhs: `${total}`, scope: { d: `${km}` } },
        };
      }
      if (rng.chance(0.5)) {
        // Variables on both sides: ax + b = cx + d.
        const a = rng.nonZero(-9, 9);
        let c = rng.nonZero(-9, 9);
        if (a === c) c = a > 0 ? a - 3 : a + 3;
        if (c === 0) c = 2;
        const b = rng.nonZero(-12, 12);
        const d = a * x + b - c * x;
        return {
          ktca: "K",
          promptLatex: `Solve for $x$: $${formatLinear(a, b)} = ${formatLinear(c, d)}$`,
          answerLatex: `x = ${x}`,
          check: { kind: "equation", lhs: `${a}*x + ${textFrac(b)}`, rhs: `${c}*x + ${textFrac(d)}`, scope: { x: `${x}` } },
        };
      }
      // Brackets: k(x + p) = m
      const k = rng.pick([2, 3, 4, 5, -2, -3]);
      const p = rng.nonZero(-9, 9);
      const m = k * (x + p);
      return {
        ktca: "K",
        promptLatex: `Solve for $x$: $${k}(${formatLinear(1, p)}) = ${m}$`,
        answerLatex: `x = ${x}`,
        check: { kind: "equation", lhs: `${k}*(x + ${textFrac(p)})`, rhs: `${m}`, scope: { x: `${x}` } },
      };
    }

    // Spicy
    if (rng.chance(0.35)) {
      // Communication: find and fix the error in a worked solution.
      const x = rng.int(-6, 9);
      const a = rng.pick([2, 3, 4, 5]);
      const b = rng.int(2, 12);
      const c = a * x - b;
      const wrong = c - b; // error: subtracted b instead of adding it
      return {
        ktca: "C",
        promptLatex:
          `A student solved $${formatLinear(a, -b)} = ${c}$ like this:\n\n` +
          `Step 1: $${formatTerm(a, "x")} = ${wrong}$\n\n` +
          `Step 2: $x = ${formatFraction(wrong, a)}$\n\n` +
          `Explain the student's error and give the correct solution.`,
        answerLatex: `\\text{Step 1 should add } ${b} \\text{ to both sides: } ${formatTerm(a, "x")} = ${c + b}, \\text{ so } x = ${x}`,
        check: {
          kind: "all",
          checks: [
            { kind: "equation", lhs: `${a}*x - ${b}`, rhs: `${c}`, scope: { x: `${x}` } },
            { kind: "assert", ok: wrong !== c + b, note: "error step must differ from correct step" },
          ],
        },
      };
    }
    // Thinking: rational coefficients (x + p)/m = (x + q)/n, possibly a fractional answer.
    const m = rng.pick([2, 3, 4, 5]);
    let n = rng.pick([2, 3, 4, 5, 6]);
    if (n === m) n = m + 1;
    const p = rng.nonZero(-7, 7);
    const q = rng.nonZero(-7, 7);
    const ans = frac(m * q - n * p, n - m);
    const lhs = `\\frac{${formatLinear(1, p)}}{${m}}`;
    const rhs = `\\frac{${formatLinear(1, q)}}{${n}}`;
    return {
      ktca: "T",
      promptLatex: `Solve for $x$: $${lhs} = ${rhs}$`,
      answerLatex: `x = ${formatFraction(ans.n, ans.d)}`,
      solutionSteps: [
        `${n}(${formatLinear(1, p)}) = ${m}(${formatLinear(1, q)})`,
        `${joinTerms([formatTerm(n, "x"), formatTerm(n * p)])} = ${joinTerms([formatTerm(m, "x"), formatTerm(m * q)])}`,
        `x = ${formatFraction(ans.n, ans.d)}`,
      ],
      check: {
        kind: "equation",
        lhs: `(x + ${textFrac(p)})/${m}`,
        rhs: `(x + ${textFrac(q)})/${n}`,
        scope: { x: `${ans.n}/${ans.d}` },
      },
    };
  },
);
