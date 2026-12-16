import { defineGenerator, type Built } from "../define";

/**
 * A number m x 10^e where m = k / 100 with 100 <= k <= 999 (three significant digits).
 * Everything is kept as integers so no floating-point noise reaches the answer.
 */
interface Sci {
  k: number;
  e: number;
}

/** "4.56", "4.5", "4" from k = 456, 450, 400. */
function mantissa(k: number): string {
  const s = (k / 100).toFixed(2);
  return s.replace(/\.?0+$/, "");
}

const sciLatex = ({ k, e }: Sci) => `${mantissa(k)} \\times 10^{${e}}`;
const sciText = ({ k, e }: Sci) => `((${k}/100) * 10^(${e}))`;

/** Plain decimal form with thin spaces between digit groups, e.g. 45\ 600 or 0.000\ 123. */
function decimalLatex({ k, e }: Sci): string {
  const digits = String(k).replace(/0+$/, "") || "0";
  const pointPos = e + 1; // digits before the decimal point
  let intPart: string;
  let fracPart: string;
  if (pointPos <= 0) {
    intPart = "0";
    fracPart = "0".repeat(-pointPos) + digits;
  } else if (pointPos >= digits.length) {
    intPart = digits + "0".repeat(pointPos - digits.length);
    fracPart = "";
  } else {
    intPart = digits.slice(0, pointPos);
    fracPart = digits.slice(pointPos);
  }
  const groupInt = intPart.length > 4 ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, "\\ ") : intPart;
  const groupFrac = fracPart.length > 4 ? fracPart.replace(/(\d{3})(?=\d)/g, "$1\\ ") : fracPart;
  return groupFrac ? `${groupInt}.${groupFrac}` : groupInt;
}

/** Normalize k (any positive integer with an implied /100) back into 100..999. */
function normalize(k: number, e: number): Sci {
  while (k >= 1000) {
    if (k % 10 !== 0) throw new Error("precision loss");
    k /= 10;
    e += 1;
  }
  while (k < 100) {
    k *= 10;
    e -= 1;
  }
  return { k, e };
}

const CLEAN = [120, 150, 200, 250, 300, 400, 500, 600, 800];

/**
 * Real-world sizes, so the numbers students compute are believable. `ks` are the
 * mantissas x100 and `es` the exponents allowed for one item; `counts` the
 * exponents allowed for how many there are.
 */
const CONTEXTS = [
  { thing: "grain of sand", unit: "g", each: "has a mass of about", many: "grains", ks: [120, 200, 250, 400, 500], es: [-5, -4], counts: [6, 9] },
  { thing: "red blood cell", unit: "mm", each: "is about", many: "cells laid end to end", after: " across", ks: [600, 700, 800], es: [-3], counts: [6, 10] },
  { thing: "bacterium", unit: "mm", each: "is about", many: "bacteria laid end to end", after: " long", ks: [120, 150, 200, 250, 300, 500], es: [-3], counts: [6, 10] },
  { thing: "water molecule", unit: "g", each: "has a mass of about", many: "molecules", ks: [300], es: [-23], counts: [20, 26] },
  { thing: "sheet of paper", unit: "mm", each: "is about", many: "sheets stacked", after: " thick", ks: [800, 120], es: [-1, -2], counts: [3, 6] },
];

/** MTH1W Number: scientific notation. */
export const scientificNotation = defineGenerator(
  {
    lessonId: "mth1w-scientific-notation",
    course: "MTH1W",
    unitId: "mth1w-number",
    title: "Scientific notation",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const k = rng.int(101, 999);
      const e = rng.chance(0.6) ? rng.int(3, 8) : -rng.int(2, 6);
      const n = { k, e };
      if (rng.chance(0.5)) {
        return {
          ktca: "K",
          promptLatex: `Write in scientific notation: $${decimalLatex(n)}$`,
          answerLatex: sciLatex(n),
          check: { kind: "numeric", expr: sciText(n), expected: k * 10 ** (e - 2), tol: Math.abs(k * 10 ** (e - 2)) * 1e-12 },
        };
      }
      return {
        ktca: "K",
        promptLatex: `Write in standard (decimal) form: $${sciLatex(n)}$`,
        answerLatex: decimalLatex(n),
        check: { kind: "numeric", expr: sciText(n), expected: k * 10 ** (e - 2), tol: Math.abs(k * 10 ** (e - 2)) * 1e-12 },
      };
    }

    if (difficulty === "medium") {
      const a: Sci = { k: rng.pick(CLEAN), e: rng.int(-6, 9) };
      const b: Sci = { k: rng.pick(CLEAN), e: rng.int(-6, 9) };
      if (rng.chance(0.5)) {
        // Product: (a/100)(b/100) = ab/10000 -> k = ab/100 with exponent a.e + b.e
        const prod = normalize((a.k * b.k) / 100, a.e + b.e);
        return {
          ktca: "K",
          promptLatex: `Evaluate. Write your answer in scientific notation: $\\left(${sciLatex(a)}\\right)\\left(${sciLatex(b)}\\right)$`,
          answerLatex: sciLatex(prod),
          check: { kind: "equation", lhs: `${sciText(a)} * ${sciText(b)}`, rhs: sciText(prod), scope: {} },
        };
      }
      // Quotient built answer-first: (q * b) / b = q
      const q: Sci = { k: rng.pick(CLEAN), e: rng.int(-5, 6) };
      const top = normalize((q.k * b.k) / 100, q.e + b.e);
      return {
        ktca: "K",
        promptLatex: `Evaluate. Write your answer in scientific notation: $\\frac{${sciLatex(top)}}{${sciLatex(b)}}$`,
        answerLatex: sciLatex(q),
        check: { kind: "equation", lhs: `${sciText(top)} / ${sciText(b)}`, rhs: sciText(q), scope: {} },
      };
    }

    // Spicy (Application): scale a tiny measurement up by a huge count.
    const ctx = rng.pick(CONTEXTS);
    let each: Sci, count: Sci, total: Sci;
    let tries = 0;
    do {
      each = { k: rng.pick(ctx.ks), e: rng.pick(ctx.es) };
      count = { k: rng.pick(CLEAN), e: rng.int(ctx.counts[0], ctx.counts[1]) };
      total = normalize((each.k * count.k) / 100, each.e + count.e);
    } while (total.e === 0 && ++tries < 20); // "x 10^0" reads oddly; pick again
    return {
      ktca: "A",
      promptLatex: `A ${ctx.thing} ${ctx.each} $${sciLatex(each)}$ ${ctx.unit}${"after" in ctx ? ctx.after : ""}. What is the total for $${sciLatex(count)}$ ${ctx.many}? Give your answer in scientific notation.`,
      answerLatex: `${sciLatex(total)} \\text{ ${ctx.unit}}`,
      check: { kind: "equation", lhs: `${sciText(each)} * ${sciText(count)}`, rhs: sciText(total), scope: {} },
    };
  },
);
