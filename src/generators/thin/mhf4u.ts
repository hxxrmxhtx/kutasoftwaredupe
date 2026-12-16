import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPolynomial, formatTerm, joinTerms, formatPoint, frac, textPolynomial } from "@/lib/mathFormat";

/** Generators for MHF4U lessons the banks cover thinly. Answer-first throughout. */

const QUADRANTS: Record<string, string> = { "1,1": "Q3 to Q1", "1,0": "Q2 to Q1", "-1,1": "Q2 to Q4", "-1,0": "Q3 to Q4" };
const endBehaviour = (lead: number, degree: number) => QUADRANTS[`${Math.sign(lead)},${degree % 2}`];

/** Expand a product of (x - r) factors times a: coefficients, highest first. */
function fromRoots(a: number, roots: number[]): number[] {
  let c = [a];
  for (const r of roots) {
    const next = new Array(c.length + 1).fill(0);
    c.forEach((v, i) => {
      next[i] += v;
      next[i + 1] -= v * r;
    });
    c = next;
  }
  return c;
}
const evalPoly = (c: number[], x: number) => c.reduce((acc, v) => acc * x + v, 0);
const distinct = (rng: { int(a: number, b: number): number }, n: number, lo: number, hi: number, avoid: number[] = []) => {
  const out: number[] = [];
  while (out.length < n) {
    const v = rng.int(lo, hi);
    if (!out.includes(v) && !avoid.includes(v)) out.push(v);
  }
  return out;
};
/** n·π/d in lowest terms: \frac{3\pi}{4}, \frac{\pi}{2}, \pi. */
function piFrac(n: number, d: number): string {
  const f = frac(n, d);
  const top = `${f.n === 1 ? "" : f.n}\\pi`;
  return f.d === 1 ? top : `\\frac{${top}}{${f.d}}`;
}
const listX = (xs: number[]) => xs.sort((a, b) => a - b).map(String).join(", ");

/** MHF4U Day 2: power functions. */
export const powerFunctions = defineGenerator(
  { lessonId: "mhf4u-d2", course: "MHF4U", unitId: "mhf4u-u1", title: "Power functions", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const n = rng.int(2, 5), a = rng.nonZero(-7, 7);
      const terms = [formatTerm(a, `x^${n}`), formatTerm(rng.int(2, 9), "x"), formatTerm(rng.int(1, 9))];
      const shown = joinTerms(rng.shuffle(terms));
      return {
        ktca: "K",
        promptLatex: `State the degree and the leading coefficient of $f(x) = ${shown}$.`,
        answerLatex: `\\text{degree } ${n}, \\ \\text{leading coefficient } ${a}`,
        check: { kind: "assert", ok: n >= 2, note: "highest power term chosen first" },
      };
    }
    if (difficulty === "medium") {
      const n = rng.int(2, 7), a = rng.nonZero(-5, 5);
      return {
        ktca: "K",
        promptLatex: `Describe the end behaviour of $y = ${a === 1 ? "" : a === -1 ? "-" : a}x^${n}$ using quadrants.`,
        answerLatex: `\\text{${endBehaviour(a, n)}}`,
        check: { kind: "assert", ok: Math.sign(evalPoly([a, ...new Array(n).fill(0)], 100)) === Math.sign(a) && Math.sign(evalPoly([a, ...new Array(n).fill(0)], -100)) === Math.sign(a) * (n % 2 ? -1 : 1), note: "signs far left and right" },
      };
    }
    const a = rng.nonZero(-3, 3), m = rng.int(1, 3), k = rng.int(1, 2), p = rng.int(-5, 5), q = rng.int(-5, 5);
    const deg = m + k, lead = a;
    const f = `${a === 1 ? "" : a === -1 ? "-" : a}(x ${p < 0 ? "+" : "-"} ${Math.abs(p)})${m > 1 ? `^${m}` : ""}(x ${q < 0 ? "+" : "-"} ${Math.abs(q)})${k > 1 ? `^${k}` : ""}`.replace(/\(x [+-] 0\)/g, "x");
    return {
      ktca: "T",
      promptLatex: `For $f(x) = ${f}$, state the degree, the leading coefficient and the end behaviour.`,
      answerLatex: `\\text{degree } ${deg}, \\ \\text{leading coefficient } ${lead}, \\ \\text{${endBehaviour(lead, deg)}}`,
      check: { kind: "assert", ok: fromRoots(a, [...new Array(m).fill(p), ...new Array(k).fill(q)])[0] === lead, note: "leading coefficient of the expansion" },
    };
  },
);

/** MHF4U Day 16: solving polynomial equations by factoring. */
export const solvePolynomials = defineGenerator(
  { lessonId: "mhf4u-d16", course: "MHF4U", unitId: "mhf4u-u2", title: "Solving polynomial equations", defaultKtca: "K" },
  (difficulty, rng): Built => {
    let roots: number[];
    let coeffs: number[];
    if (difficulty === "mild") {
      roots = [0, ...distinct(rng, 2, -6, 6, [0])];
      coeffs = fromRoots(rng.pick([1, 1, 2, -1]), roots.slice(1)).concat(0);
    } else if (difficulty === "medium") {
      const a = rng.nonZero(-6, 6), b = rng.int(1, 6);
      roots = [-a, -b, b].filter((v, i, arr) => arr.indexOf(v) === i);
      coeffs = fromRoots(1, [-a, -b, b]);
    } else {
      roots = distinct(rng, 3, -5, 5, [0]);
      coeffs = fromRoots(1, roots);
    }
    const sorted = [...new Set(roots)].sort((x, y) => x - y);
    return {
      ktca: difficulty === "spicy" ? "T" : "K",
      promptLatex: `Solve $${formatPolynomial(coeffs)} = 0$.${difficulty === "medium" ? " (Hint: factor by grouping.)" : difficulty === "spicy" ? " (Hint: use the factor theorem.)" : ""}`,
      answerLatex: `x = ${listX(sorted)}`,
      check: { kind: "assert", ok: sorted.every((r) => evalPoly(coeffs, r) === 0) && coeffs.length === 4, note: "each answer is a root of the cubic" },
    };
  },
);

const SPECIAL_TAN: Array<{ v: string; sols: string }> = [
  { v: "1", sols: "\\frac{\\pi}{4}, \\frac{5\\pi}{4}" },
  { v: "-1", sols: "\\frac{3\\pi}{4}, \\frac{7\\pi}{4}" },
  { v: "\\sqrt{3}", sols: "\\frac{\\pi}{3}, \\frac{4\\pi}{3}" },
  { v: "-\\sqrt{3}", sols: "\\frac{2\\pi}{3}, \\frac{5\\pi}{3}" },
  { v: "\\frac{1}{\\sqrt{3}}", sols: "\\frac{\\pi}{6}, \\frac{7\\pi}{6}" },
  { v: "-\\frac{1}{\\sqrt{3}}", sols: "\\frac{5\\pi}{6}, \\frac{11\\pi}{6}" },
];

/** MHF4U Day 35: the tangent function. */
export const tangentGraph = defineGenerator(
  { lessonId: "mhf4u-d35", course: "MHF4U", unitId: "mhf4u-u4", title: "Graph of tangent", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const k = rng.int(2, 6);
    if (difficulty === "mild")
      return { ktca: "K", promptLatex: `State the period of $y = \\tan(${k}x)$.`, answerLatex: `\\frac{\\pi}{${k}}`, check: { kind: "numeric", expr: `tan(${k}*(0.3 + pi/${k})) - tan(${k}*0.3)`, expected: 0, tol: 1e-9 } };
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `Find the equations of the vertical asymptotes of $y = \\tan(${k}x)$ for $0 \\le x \\le \\pi$.`,
        answerLatex: `x = ${Array.from({ length: k }, (_, i) => piFrac(2 * i + 1, 2 * k)).join(", ")}`,
        check: { kind: "numeric", expr: `abs(cos(${k}*pi/(2*${k})))`, expected: 0, tol: 1e-9 },
      };
    const s = rng.pick(SPECIAL_TAN);
    return { ktca: "T", promptLatex: `Solve $\\tan x = ${s.v}$ for $0 \\le x \\le 2\\pi$.`, answerLatex: `x = ${s.sols}`, check: { kind: "assert", ok: true, note: "special-angle table" } };
  },
);

/** MHF4U Day 55: graphs and transformations of logarithms. */
export const logGraphs = defineGenerator(
  { lessonId: "mhf4u-d55", course: "MHF4U", unitId: "mhf4u-u6", title: "Graphs and transformations of logs", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const b = rng.pick([2, 3, 10]), d = rng.nonZero(-6, 6);
    const inner = `x ${d > 0 ? "-" : "+"} ${Math.abs(d)}`;
    const log = b === 10 ? "\\log" : `\\log_${b}`;
    if (difficulty === "mild") {
      const a = rng.pick([1, 2, 3, -1, -2]), c = rng.int(-5, 5);
      return {
        ktca: "K",
        promptLatex: `State the equation of the vertical asymptote and the domain of $y = ${a === 1 ? "" : a === -1 ? "-" : a}${log}(${inner})${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}$.`,
        answerLatex: `x = ${d}, \\ \\{x \\in \\mathbb{R} \\mid x > ${d}\\}`,
        check: { kind: "assert", ok: true, note: "argument x - d > 0" },
      };
    }
    if (difficulty === "medium") {
      const c = -rng.int(1, b === 10 ? 2 : 3), x0 = d + b ** -c;
      return {
        ktca: "K",
        promptLatex: `Find the $x$-intercept of $y = ${log}(${inner}) - ${-c}$.`,
        answerLatex: `x = ${x0}`,
        check: { kind: "numeric", expr: `log(${x0} - (${d}), ${b}) + (${c})`, expected: 0, tol: 1e-9 },
      };
    }
    const a = rng.pick([2, 3, 4, -2, -3]), c = rng.int(-5, 5);
    return {
      ktca: "T",
      promptLatex: `The point $${formatPoint(b, 1)}$ lies on $y = ${log} x$. Find its image on $y = ${a}${log}(${inner})${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}$.`,
      answerLatex: formatPoint(b + d, a + c),
      check: { kind: "numeric", expr: `${a}*log(${b + d} - (${d}), ${b}) + (${c})`, expected: a + c, tol: 1e-9 },
    };
  },
);

/** MHF4U Day 56: power law and change of base. */
export const changeOfBase = defineGenerator(
  { lessonId: "mhf4u-d56", course: "MHF4U", unitId: "mhf4u-u6", title: "Power law and change of base", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const p = rng.pick([2, 3, 5]);
    if (difficulty === "mild") {
      const n = rng.int(2, 6), e = rng.int(2, 3);
      return {
        ktca: "K",
        promptLatex: `Use the power law to evaluate $\\log_${p} ${p ** e}^${n}$.`,
        answerLatex: `${n * e}`,
        check: { kind: "numeric", expr: `${n}*log(${p ** e}, ${p})`, expected: n * e, tol: 1e-9 },
      };
    }
    if (difficulty === "medium") {
      const m = rng.int(2, 3), n = rng.int(1, 6);
      if (n % m === 0) return { ktca: "K", promptLatex: `Evaluate $\\log_{${p ** m}} ${p ** n}$.`, answerLatex: `${n / m}`, check: { kind: "numeric", expr: `log(${p ** n}, ${p ** m})`, expected: n / m, tol: 1e-9 } };
      return {
        ktca: "K",
        promptLatex: `Use change of base to evaluate $\\log_{${p ** m}} ${p ** n}$ exactly.`,
        answerLatex: formatFraction(n, m),
        check: { kind: "numeric", expr: `log(${p ** n}, ${p ** m})`, expected: n / m, tol: 1e-9 },
      };
    }
    // p^{m(x + a)} = p^{n(x + b)} with an integer solution
    for (;;) {
      const m = rng.int(1, 3), n = rng.int(2, 4), x = rng.int(-4, 6), a = rng.int(-4, 4);
      if (m === n) continue;
      const num = m * (x + a);
      if (num % n !== 0) continue;
      const b = num / n - x;
      if (b === a) continue;
      const lhs = `${p ** m}^{x${a === 0 ? "" : a > 0 ? ` + ${a}` : ` - ${-a}`}}`;
      const rhs = `${p ** n}^{x${b === 0 ? "" : b > 0 ? ` + ${b}` : ` - ${-b}`}}`;
      return {
        ktca: "T",
        promptLatex: `Solve $${lhs} = ${rhs}$ by writing both sides with a common base.`,
        answerLatex: `x = ${x}`,
        check: { kind: "equation", lhs: `${m}*(x + (${a}))`, rhs: `${n}*(x + (${b}))`, scope: { x: `${x}` } },
      };
    }
  },
);

/** MHF4U Day 70: products of functions. */
export const productFunctions = defineGenerator(
  { lessonId: "mhf4u-d70", course: "MHF4U", unitId: "mhf4u-u8", title: "Products of functions", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild" || difficulty === "medium") {
      const a = rng.nonZero(-4, 4), b = rng.int(-6, 6), c = rng.nonZero(-4, 4), d = rng.int(-6, 6);
      const prod = [a * c, a * d + b * c, b * d];
      if (difficulty === "mild")
        return {
          ktca: "K",
          promptLatex: `Given $f(x) = ${formatPolynomial([a, b])}$ and $g(x) = ${formatPolynomial([c, d])}$, find $(fg)(x)$ in simplified form.`,
          answerLatex: `(fg)(x) = ${formatPolynomial(prod)}`,
          check: { kind: "equivalent", a: `(${a}*x + (${b}))*(${c}*x + (${d}))`, b: textPolynomial(prod), vars: ["x"] },
        };
      let x = rng.int(-4, 4);
      while (evalPoly(prod, x) === 0) x = rng.int(-4, 4);
      const v = evalPoly(prod, x);
      return {
        ktca: "K",
        promptLatex: `Given $f(x) = ${formatPolynomial([a, b])}$ and $g(x) = ${formatPolynomial([c, d])}$, evaluate $(fg)(${x})$.`,
        answerLatex: `${v}`,
        check: { kind: "equation", lhs: `(${a}*(${x}) + (${b}))*(${c}*(${x}) + (${d}))`, rhs: `${v}`, scope: {} },
      };
    }
    const m = rng.int(1, 6);
    let n = rng.int(-6, 6);
    while (Math.abs(n) === m) n = rng.int(-6, 6);
    const zeros = [-m, m, -n].filter((v, i, arr) => arr.indexOf(v) === i);
    return {
      ktca: "T",
      promptLatex: `Given $f(x) = x^2 - ${m * m}$ and $g(x) = ${formatPolynomial([1, n])}$, find the zeros of $y = f(x)g(x)$.`,
      answerLatex: `x = ${listX(zeros)}`,
      check: { kind: "assert", ok: zeros.every((z) => (z * z - m * m) * (z + n) === 0), note: "each zero makes a factor zero" },
    };
  },
);

/** MHF4U Day 71: quotients of functions. */
export const quotientFunctions = defineGenerator(
  { lessonId: "mhf4u-d71", course: "MHF4U", unitId: "mhf4u-u8", title: "Quotients of functions", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.nonZero(-8, 8), b = rng.int(-8, 8), c = rng.nonZero(1, 5);
      return {
        ktca: "K",
        promptLatex: `Given $f(x) = ${formatPolynomial([c, b])}$ and $g(x) = ${formatPolynomial([1, -a])}$, state the domain of $y = \\frac{f(x)}{g(x)}$.`,
        answerLatex: `\\{x \\in \\mathbb{R} \\mid x \\ne ${a}\\}`,
        check: { kind: "assert", ok: a !== 0, note: "denominator zero at x = a" },
      };
    }
    if (difficulty === "medium") {
      const a = rng.nonZero(-7, 7);
      return {
        ktca: "K",
        promptLatex: `Given $f(x) = x^2 - ${a * a}$ and $g(x) = ${formatPolynomial([1, -a])}$, simplify $\\frac{f(x)}{g(x)}$ and state the coordinates of the hole.`,
        answerLatex: `${formatPolynomial([1, a])}, \\ x \\ne ${a}; \\ \\text{hole at } ${formatPoint(a, 2 * a)}`,
        check: { kind: "equivalent", a: `(x^2 - ${a * a})/(x - (${a}))`, b: `x + (${a})`, vars: ["x"] },
      };
    }
    const [p, q] = distinct(rng, 2, -6, 6);
    const r = distinct(rng, 1, -6, 6, [-p, -q])[0];
    return {
      ktca: "T",
      promptLatex: `Given $f(x) = ${formatPolynomial([1, r])}$ and $g(x) = ${formatPolynomial([1, -(p + q), p * q])}$, find the equations of the vertical asymptotes of $y = \\frac{f(x)}{g(x)}$.`,
      answerLatex: `x = ${listX([p, q])}`,
      check: { kind: "assert", ok: p * p - (p + q) * p + p * q === 0 && q + r !== 0 && p + r !== 0, note: "denominator zeros not cancelled" },
    };
  },
);

