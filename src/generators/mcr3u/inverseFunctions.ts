import { defineGenerator, type Built } from "../define";
import { formatLinear, frac, fracDiv, textFrac } from "@/lib/mathFormat";

/** MCR3U Characteristics of functions: inverse of a linear function. */
export const inverseFunctions = defineGenerator(
  {
    lessonId: "mcr3u-inverse-linear",
    course: "MCR3U",
    unitId: "mcr3u-functions",
    title: "Inverse of a linear function",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    const a = difficulty === "mild" ? rng.pick([1, 2, 3, 4, 5]) : rng.pick([2, 3, 4, 5, -2, -3, -4]);
    const b = rng.nonZero(-9, 9);
    // f(x) = a x + b  ->  f^{-1}(x) = (1/a) x - b/a
    const m = frac(1, a);
    const c = fracDiv(-b, a);
    const inverse = formatLinear(m, c);
    const invTxt = `${textFrac(m)}*x + ${textFrac(c)}`;
    const composeCheck = {
      kind: "equivalent" as const,
      a: `${a}*(${invTxt}) + (${b})`,
      b: "x",
      vars: ["x"],
    };

    if (difficulty === "spicy") {
      // Thinking: find f^{-1}(k) without finding the inverse first, or verify by composition.
      const target = rng.int(-6, 6);
      const k = a * target + b; // f(target) = k, so f^{-1}(k) = target
      return {
        ktca: "T",
        promptLatex: `Given $f(x) = ${formatLinear(a, b)}$, find $f^{-1}(x)$, then evaluate $f^{-1}(${k})$. Verify your inverse by showing $f\\left(f^{-1}(x)\\right) = x$.`,
        answerLatex: `f^{-1}(x) = ${inverse}, \\ f^{-1}(${k}) = ${target}`,
        check: {
          kind: "all",
          checks: [composeCheck, { kind: "equation", lhs: invTxt, rhs: `${target}`, scope: { x: `${k}` } }],
        },
      };
    }
    return {
      ktca: "K",
      promptLatex: `Find the inverse of $f(x) = ${formatLinear(a, b)}$.`,
      answerLatex: `f^{-1}(x) = ${inverse}`,
      solutionSteps: [`x = ${formatLinear(a, b, "y")}`, `y = ${inverse}`],
      check: composeCheck,
    };
  },
);
