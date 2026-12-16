import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPower, frac, type Frac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** A monomial c * x^a * y^b (exponents may be negative). */
interface Mono {
  c: Frac;
  e: Record<string, number>;
}

const VARS = ["x", "y"] as const;

/** LaTeX with positive exponents only: 3x^2/y^4 becomes \frac{3x^2}{y^4}. */
function monoLatex(m: Mono): string {
  const num = VARS.map((v) => ((m.e[v] ?? 0) > 0 ? formatPower(v, m.e[v]) : "")).join("");
  const den = VARS.map((v) => ((m.e[v] ?? 0) < 0 ? formatPower(v, -m.e[v]) : "")).join("");
  const sign = m.c.n < 0 ? "-" : "";
  const cn = Math.abs(m.c.n);
  const cd = m.c.d;
  const numStr = (cn === 1 && num ? "" : String(cn)) + num;
  const denStr = (cd === 1 ? "" : String(cd)) + den;
  if (!denStr) return sign + numStr;
  return `${sign}\\frac{${numStr}}{${denStr}}`;
}

/** Raw LaTeX that may show negative/zero exponents (used in prompts). */
function monoRaw(c: number, e: Record<string, number>): string {
  const vars = VARS.map((v) =>
    e[v] === undefined ? "" : e[v] === 1 ? v : e[v] >= 2 && e[v] <= 9 ? `${v}^${e[v]}` : `${v}^{${e[v]}}`,
  ).join("");
  if (c === 1 && vars) return vars;
  if (c === -1 && vars) return `-${vars}`;
  return `${c}${vars}`;
}

function monoText(c: Frac, e: Record<string, number>): string {
  return [`(${c.n}/${c.d})`, ...VARS.filter((v) => e[v] !== undefined).map((v) => `${v}^(${e[v]})`)].join("*");
}

function rawText(c: number, e: Record<string, number>): string {
  return monoText(frac(c), e);
}

function expPair(rng: Rng, lo: number, hi: number): [number, number] {
  return [rng.int(lo, hi), rng.int(lo, hi)];
}

/** MTH1W Number: exponent laws with integer exponents. */
export const exponentLaws = defineGenerator(
  {
    lessonId: "mth1w-exponent-laws",
    course: "MTH1W",
    unitId: "mth1w-number",
    title: "Exponent laws",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const [a, b] = expPair(rng, 2, 9);
      const kind = rng.pick(["product", "quotient", "power"] as const);
      if (kind === "product") {
        return {
          ktca: "K",
          promptLatex: `Simplify: $${formatPower("x", a)} \\cdot ${formatPower("x", b)}$`,
          answerLatex: formatPower("x", a + b),
          check: { kind: "equivalent", a: `x^${a} * x^${b}`, b: `x^${a + b}`, vars: ["x"] },
        };
      }
      if (kind === "quotient") {
        const big = a + b;
        return {
          ktca: "K",
          promptLatex: `Simplify: $\\frac{${formatPower("x", big)}}{${formatPower("x", b)}}$`,
          answerLatex: formatPower("x", a),
          check: { kind: "equivalent", a: `x^${big} / x^${b}`, b: `x^${a}`, vars: ["x"] },
        };
      }
      const p = rng.int(2, 5);
      return {
        ktca: "K",
        promptLatex: `Simplify: $\\left(${formatPower("x", a)}\\right)^${p}$`,
        answerLatex: formatPower("x", a * p),
        check: { kind: "equivalent", a: `(x^${a})^${p}`, b: `x^${a * p}`, vars: ["x"] },
      };
    }

    if (difficulty === "medium") {
      if (rng.chance(0.5)) {
        // (c1 x^a y^b)(c2 x^c y^d)
        const c1 = rng.nonZero(-6, 6);
        const c2 = rng.pick([2, 3, 4, 5, -2, -3]);
        const e1 = { x: rng.int(1, 6), y: rng.int(1, 5) };
        const e2 = { x: rng.int(1, 6), y: rng.int(1, 5) };
        const res: Mono = { c: frac(c1 * c2), e: { x: e1.x + e2.x, y: e1.y + e2.y } };
        return {
          ktca: "K",
          promptLatex: `Simplify: $\\left(${monoRaw(c1, e1)}\\right)\\left(${monoRaw(c2, e2)}\\right)$`,
          answerLatex: monoLatex(res),
          check: {
            kind: "equivalent",
            a: `(${rawText(c1, e1)})*(${rawText(c2, e2)})`,
            b: monoText(res.c, res.e),
            vars: ["x", "y"],
          },
        };
      }
      // (c x^a y^b)^p
      const c = rng.pick([2, 3, -2, -1]);
      const e = { x: rng.int(1, 5), y: rng.int(2, 4) };
      const p = rng.int(2, 4);
      const res: Mono = { c: frac(c ** p), e: { x: e.x * p, y: e.y * p } };
      return {
        ktca: "K",
        promptLatex: `Simplify: $\\left(${monoRaw(c, e)}\\right)^${p}$`,
        answerLatex: monoLatex(res),
        check: { kind: "equivalent", a: `(${rawText(c, e)})^${p}`, b: monoText(res.c, res.e), vars: ["x", "y"] },
      };
    }

    // Spicy: quotient with zero/negative exponents, answer with positive exponents only.
    const k = rng.pick([2, 3, 4, 5, 6]);
    const cDen = rng.pick([2, 3, 4, 6]);
    const cNum = k * cDen * rng.pick([1, 1, -1]);
    const top = { x: rng.int(-3, 7), y: rng.int(-2, 5) };
    const bottom = { x: rng.int(-2, 5), y: rng.int(1, 7) };
    if (top.x === bottom.x) bottom.x += 1;
    const powOuter = rng.chance(0.4) ? -1 : 1;
    let res: Mono = { c: frac(cNum, cDen), e: { x: top.x - bottom.x, y: top.y - bottom.y } };
    if (powOuter === -1) res = { c: frac(res.c.d, res.c.n), e: { x: -res.e.x, y: -res.e.y } };
    // Drop variables whose exponent cancels to 0.
    const cleanE: Record<string, number> = {};
    for (const v of VARS) if (res.e[v] !== 0) cleanE[v] = res.e[v];
    res = { c: res.c, e: cleanE };
    const inner = `\\frac{${monoRaw(cNum, top)}}{${monoRaw(cDen, bottom)}}`;
    const promptExpr = powOuter === -1 ? `\\left(${inner}\\right)^{-1}` : inner;
    const textInner = `(${rawText(cNum, top)})/(${rawText(cDen, bottom)})`;
    return {
      ktca: "T",
      promptLatex: `Simplify. Write your answer using positive exponents only: $${promptExpr}$`,
      answerLatex: Object.keys(cleanE).length === 0 ? formatFraction(res.c.n, res.c.d) : monoLatex(res),
      check: {
        kind: "equivalent",
        a: powOuter === -1 ? `(${textInner})^(-1)` : textInner,
        b: monoText(res.c, res.e),
        vars: ["x", "y"],
      },
    };
  },
);
