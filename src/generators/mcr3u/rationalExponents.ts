import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPower, frac, fracAdd, fracMul, withArticle } from "@/lib/mathFormat";

/** Perfect powers: base = root^n so base^(m/n) = root^m is an integer. */
const ROOTS: Record<number, number[]> = { 2: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3: [2, 3, 4, 5], 4: [2, 3], 5: [2] };

/** MCR3U Exponential functions: rational exponents. */
export const rationalExponents = defineGenerator(
  {
    lessonId: "mcr3u-rational-exponents",
    course: "MCR3U",
    unitId: "mcr3u-exponential",
    title: "Rational exponents",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild" || difficulty === "medium") {
      const n = rng.pick([2, 2, 3, 3, 4]);
      const root = rng.pick(ROOTS[n]);
      const base = root ** n;
      let m = rng.pick(n === 2 ? [1, 3] : [1, 2, 3].filter((x) => x % n !== 0));
      if (n === 2 && root > 6 && m === 3) m = 1;
      const negative = difficulty === "medium";
      const value = root ** m;
      const exp = frac(negative ? -m : m, n);
      const useFracBase = difficulty === "medium" && rng.chance(0.4) && n === 2;
      if (useFracBase) {
        // (p^2/q^2)^(-m/2) = q^m/p^m
        const p = rng.int(2, 5);
        let q = rng.int(2, 7);
        if (q === p) q += 1;
        const ans = frac(q ** m, p ** m);
        return {
          ktca: "K",
          promptLatex: `Evaluate: $\\left(\\frac{${p * p}}{${q * q}}\\right)^{-\\frac{${m}}{2}}$`,
          answerLatex: formatFraction(ans.n, ans.d),
          check: { kind: "numeric", expr: `(${p * p}/${q * q})^(-${m}/2)`, expected: ans.n / ans.d, tol: 1e-9 },
        };
      }
      const ans = negative ? frac(1, value) : frac(value);
      return {
        ktca: "K",
        promptLatex: `Evaluate without a calculator: $${base}^{${formatFraction(exp.n, exp.d)}}$`,
        answerLatex: formatFraction(ans.n, ans.d),
        check: { kind: "numeric", expr: `${base}^(${exp.n}/${exp.d})`, expected: ans.n / ans.d, tol: 1e-9 * Math.max(1, value) },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: simplify x^(a/b) * x^(c/d) / x^(e/f) to a single power.
      const e1 = frac(rng.nonZero(-5, 5), rng.pick([2, 3]));
      const e2 = frac(rng.nonZero(-5, 5), rng.pick([2, 4, 6]));
      const e3 = frac(rng.nonZero(1, 5), rng.pick([3, 4]));
      const res = fracAdd(fracAdd(e1, e2), fracMul(-1, e3));
      const powLatex = (f: ReturnType<typeof frac>) => (f.d === 1 ? formatPower("x", f.n) || "1" : `x^{${formatFraction(f.n, f.d)}}`);
      const answer = res.n === 0 ? "1" : res.d === 1 ? (formatPower("x", res.n) as string) : `x^{${formatFraction(res.n, res.d)}}`;
      return {
        ktca: "T",
        promptLatex: `Simplify to a single power of $x$: $\\frac{${powLatex(e1)} \\cdot ${powLatex(e2)}}{${powLatex(e3)}}$`,
        answerLatex: answer,
        check: {
          kind: "equivalent",
          a: `x^(${e1.n}/${e1.d}) * x^(${e2.n}/${e2.d}) / x^(${e3.n}/${e3.d})`,
          b: `x^(${res.n}/${res.d})`,
          vars: ["x"],
        },
      };
    }
    // Application: half-life with a rational exponent.
    const half = rng.pick([2, 3, 4, 5, 6, 8]);
    const halvings = rng.int(2, 5);
    const start = rng.pick([80, 96, 160, 200, 320, 400, 640]);
    const t = half * halvings;
    const left = frac(start, 2 ** halvings);
    return {
      ktca: "A",
      promptLatex: `A medical isotope has a half-life of ${half} hours. The amount left from ${withArticle(start)} mg dose is $A = ${start}\\left(\\frac{1}{2}\\right)^{\\frac{t}{${half}}}$. How much is left after ${t} hours?`,
      answerLatex: `${formatFraction(left.n, left.d)} \\text{ mg}`,
      check: { kind: "numeric", expr: `${start} * (1/2)^(${t}/${half})`, expected: left.n / left.d, tol: 1e-9 },
    };
  },
);
