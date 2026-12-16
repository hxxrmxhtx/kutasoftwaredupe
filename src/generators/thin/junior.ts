import { defineGenerator, type Built } from "../define";
import type { Rng } from "@/lib/rng";
import { formatFraction, formatLinear, formatPoint, formatPolynomial, frac, textFrac } from "@/lib/mathFormat";

/**
 * Generators for MTH1W, MPM2D and MCR3U lessons that the ingested banks cover too
 * thinly to fill a worksheet. Every problem is built answer-first.
 */

const money = (x: number) => `\\$${Number.isInteger(x) ? x : x.toFixed(2)}`;
const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

// ---------------------------------------------------------------- MTH1W

/** MTH1W Day 53: vertical and horizontal lines. */
export const specialLines = defineGenerator(
  { lessonId: "mth1w-d53", course: "MTH1W", unitId: "mth1w-u6", title: "Vertical and horizontal lines", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const a = rng.nonZero(-9, 9), b = rng.nonZero(-9, 9);
    if (difficulty === "mild") {
      const t = rng.int(0, 2);
      if (t === 0) return { ktca: "K", promptLatex: `State the slope of the line $x = ${a}$.`, answerLatex: `\\text{not defined (vertical line)}`, check: { kind: "assert", ok: true, note: "vertical line: run is 0" } };
      if (t === 1) return { ktca: "K", promptLatex: `State the slope of the line $y = ${b}$.`, answerLatex: `0`, check: { kind: "assert", ok: true, note: "horizontal line: rise is 0" } };
      return { ktca: "K", promptLatex: `Write the equation of the horizontal line through $${formatPoint(a, b)}$.`, answerLatex: `y = ${b}`, check: { kind: "assert", ok: true, note: "horizontal line keeps y" } };
    }
    if (difficulty === "medium") {
      let c = rng.nonZero(-9, 9);
      while (c === b) c = rng.nonZero(-9, 9);
      if (rng.chance(0.5))
        return { ktca: "K", promptLatex: `Write the equation of the line through $${formatPoint(a, b)}$ and $${formatPoint(a, c)}$.`, answerLatex: `x = ${a}`, check: { kind: "assert", ok: b !== c, note: "same x, different y: vertical" } };
      return { ktca: "K", promptLatex: `Write the equation of the line through $${formatPoint(b, a)}$ and $${formatPoint(c, a)}$.`, answerLatex: `y = ${a}`, check: { kind: "assert", ok: b !== c, note: "same y, different x: horizontal" } };
    }
    if (rng.chance(0.5)) {
      const A = Math.abs(a * b);
      return {
        ktca: "T",
        promptLatex: `The lines $x = ${a}$ and $y = ${b}$ and the two axes enclose a rectangle. Find the point where the two lines meet and the area of the rectangle.`,
        answerLatex: `${formatPoint(a, b)}, \\ ${A} \\text{ square units}`,
        check: { kind: "equation", lhs: `abs((${a})*(${b}))`, rhs: `${A}`, scope: {} },
      };
    }
    const m = rng.nonZero(-5, 5);
    return {
      ktca: "T",
      promptLatex: `Write the equation of the horizontal line that passes through the $y$-intercept of $y = ${formatLinear(m, b)}$, and the equation of the vertical line through the point $${formatPoint(a, m * a + b)}$.`,
      answerLatex: `y = ${b}, \\ x = ${a}`,
      check: { kind: "equation", lhs: `(${m})*0 + (${b})`, rhs: `${b}`, scope: {} },
    };
  },
);

const WORDS = ["MATH", "TIGER", "PLANET", "ORANGE", "FRIDGE", "NUMBER", "CAMPUS", "BLOCK", "SQUARE", "CLOUDY"];

/** MTH1W Enhanced 11: counting and probability. */
export const countingIntro = defineGenerator(
  { lessonId: "mth1w-e11", course: "MTH1W", unitId: "mth1w-u7", title: "Introduction to counting and probability", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      if (rng.chance(0.5)) {
        const n = rng.int(3, 7);
        return { ktca: "K", promptLatex: `Evaluate $${n}!$.`, answerLatex: `${factorial(n)}`, check: { kind: "equation", lhs: `${n}!`, rhs: `${factorial(n)}`, scope: {} } };
      }
      const s = rng.int(3, 8), p = rng.int(2, 6);
      return { ktca: "A", promptLatex: `Jordan has ${s} shirts and ${p} pairs of pants. How many different outfits of one shirt and one pair of pants can Jordan make?`, answerLatex: `${s * p}`, check: { kind: "equation", lhs: `${s}*${p}`, rhs: `${s * p}`, scope: {} } };
    }
    if (difficulty === "medium") {
      if (rng.chance(0.5)) {
        const a = rng.int(2, 5), m = rng.int(3, 6), d = rng.int(2, 4);
        return { ktca: "A", promptLatex: `A restaurant offers ${a} appetizers, ${m} main courses and ${d} desserts. How many different three-course meals are possible?`, answerLatex: `${a * m * d}`, check: { kind: "equation", lhs: `${a}*${m}*${d}`, rhs: `${a * m * d}`, scope: {} } };
      }
      const n = rng.int(4, 7);
      return { ktca: "A", promptLatex: `In how many different orders can ${n} different books be arranged on a shelf?`, answerLatex: `${n}! = ${factorial(n)}`, check: { kind: "equation", lhs: `${n}!`, rhs: `${factorial(n)}`, scope: {} } };
    }
    const w = rng.pick(WORDS);
    const vowels = [...w].filter((ch) => "AEIOU".includes(ch)).length;
    return {
      ktca: "T",
      promptLatex: `The letters of the word ${w} are arranged in a random order. What is the probability that the arrangement begins with a vowel?`,
      answerLatex: formatFraction(vowels, w.length),
      check: { kind: "equation", lhs: `${vowels * factorial(w.length - 1)}/${factorial(w.length)}`, rhs: textFrac(frac(vowels, w.length)), scope: {} },
    };
  },
);

// ---------------------------------------------------------------- MPM2D

/** MPM2D Day 11: rate and travel word problems. */
export const travelProblems = defineGenerator(
  { lessonId: "mpm2d-d11", course: "MPM2D", unitId: "mpm2d-u1", title: "Word problems: rates and travel", defaultKtca: "A" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const t = rng.int(2, 5), a = 10 * rng.int(5, 9), b = 10 * rng.int(6, 11);
      const D = (a + b) * t;
      return {
        ktca: "A",
        promptLatex: `Two cars leave the same town at the same time and drive in opposite directions, one at ${a} km/h and the other at ${b} km/h. After how many hours are they ${D} km apart?`,
        answerLatex: `${t} \\text{ h}`,
        check: { kind: "equation", lhs: `(${a} + ${b})*t`, rhs: `${D}`, scope: { t: `${t}` } },
      };
    }
    if (difficulty === "medium") {
      const t1 = rng.int(2, 3), t2 = t1 + rng.int(1, 2), k = 2 * rng.int(2, 6);
      const p = (k * (t1 + t2)) / 2, w = (k * (t2 - t1)) / 2, D = k * t1 * t2;
      return {
        ktca: "A",
        promptLatex: `A boat travels ${D} km downstream (with the current) in ${t1} h. The return trip upstream takes ${t2} h. Find the speed of the boat in still water and the speed of the current.`,
        answerLatex: `\\text{boat } ${p} \\text{ km/h, current } ${w} \\text{ km/h}`,
        check: { kind: "all", checks: [
          { kind: "equation", lhs: `(p + w)*${t1}`, rhs: `${D}`, scope: { p: `${p}`, w: `${w}` } },
          { kind: "equation", lhs: `(p - w)*${t2}`, rhs: `${D}`, scope: { p: `${p}`, w: `${w}` } },
        ] },
      };
    }
    const x = 10 * rng.int(3, 20), r1 = rng.int(3, 6) / 2 + 0.5, r2 = r1 - rng.pick([0.5, 1]);
    const F1 = 5 * rng.int(4, 12), F2 = F1 + (r1 - r2) * x, cost = F1 + r1 * x;
    return {
      ktca: "T",
      promptLatex: `Truck rental A charges ${money(F1)} plus ${money(r1)} per kilometre. Rental B charges ${money(F2)} plus ${money(r2)} per kilometre. For what distance do the two rentals cost the same, and what is that cost?`,
      answerLatex: `${x} \\text{ km}, \\ ${money(cost)}`,
      check: { kind: "equation", lhs: `${F1} + ${r1}*x`, rhs: `${F2} + ${r2}*x`, scope: { x: `${x}` } },
    };
  },
);

/** Number of real roots from the discriminant: shared by MPM2D Day 55 and MCR3U Day 28. */
function rootsProblem(difficulty: "mild" | "medium" | "spicy", rng: Rng): Built {
  if (difficulty === "spicy") {
    const b = 2 * rng.nonZero(-6, 6), bound = (b * b) / 4;
    const want = rng.pick(["no real roots", "two distinct real roots"] as const);
    return {
      ktca: "T",
      promptLatex: `For what values of $k$ does $x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x + k = 0$ have ${want}?`,
      answerLatex: want === "no real roots" ? `k > ${bound}` : `k < ${bound}`,
      check: { kind: "assert", ok: b * b - 4 * (bound + 1) < 0 && b * b - 4 * (bound - 1) > 0, note: "discriminant changes sign at b^2/4" },
    };
  }
  const kind = rng.pick(["two", "one", "none"] as const);
  const a = rng.pick([1, 1, 2, 3, -1, -2]);
  let coeffs: number[];
  if (kind === "two") {
    const r = rng.int(-6, 6);
    let s = rng.int(-6, 6);
    while (s === r) s = rng.int(-6, 6);
    coeffs = [a, -a * (r + s), a * r * s];
  } else if (kind === "one") {
    const r = rng.nonZero(-6, 6);
    coeffs = [a, -2 * a * r, a * r * r];
  } else {
    const b = rng.int(-6, 6);
    const c = Math.sign(a) * (Math.floor((b * b) / (4 * Math.abs(a))) + rng.int(1, 6));
    coeffs = [a, b, c];
  }
  const D = coeffs[1] ** 2 - 4 * coeffs[0] * coeffs[2];
  const words = D > 0 ? "two real roots" : D === 0 ? "one real root" : "no real roots";
  const prompt =
    difficulty === "mild"
      ? `Use the discriminant to determine how many real roots $${formatPolynomial(coeffs)} = 0$ has.`
      : `Without graphing, determine how many $x$-intercepts the parabola $y = ${formatPolynomial(coeffs)}$ has.`;
  const answer = difficulty === "mild" ? `D = ${D}, \\text{ so ${words}}` : `D = ${D}, \\text{ so ${D > 0 ? "two" : D === 0 ? "one" : "no"} } x\\text{-intercept${D === 0 ? "" : "s"}}`;
  return {
    ktca: "K",
    promptLatex: prompt,
    answerLatex: answer,
    check: { kind: "all", checks: [
      { kind: "equation", lhs: `(${coeffs[1]})^2 - 4*(${coeffs[0]})*(${coeffs[2]})`, rhs: `${D}`, scope: {} },
      { kind: "assert", ok: (kind === "two") === D > 0 && (kind === "one") === (D === 0), note: "built to the intended root count" },
    ] },
  };
}

export const natureOfRoots = defineGenerator(
  { lessonId: "mpm2d-d55", course: "MPM2D", unitId: "mpm2d-u5", title: "Nature of the roots", defaultKtca: "K" },
  (difficulty, rng) => rootsProblem(difficulty, rng),
);

/** MPM2D Day 59: number and geometry problems that lead to quadratics. */
export const numberGeometry = defineGenerator(
  { lessonId: "mpm2d-d59", course: "MPM2D", unitId: "mpm2d-u5", title: "Number and geometry problems", defaultKtca: "A" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const even = rng.chance(0.5);
      const n = even ? 2 * rng.int(3, 12) : rng.int(5, 20);
      const m = n + (even ? 2 : 1), P = n * m;
      return {
        ktca: "A",
        promptLatex: `The product of two consecutive positive ${even ? "even " : ""}integers is ${P}. Find the integers.`,
        answerLatex: `${n} \\text{ and } ${m}`,
        check: { kind: "equation", lhs: `n*(n + ${even ? 2 : 1})`, rhs: `${P}`, scope: { n: `${n}` } },
      };
    }
    if (difficulty === "medium") {
      const w = 2 * rng.int(5, 15), h = w + 2 * rng.int(1, 5), x = rng.int(1, 5);
      const A = (w + 2 * x) * (h + 2 * x);
      return {
        ktca: "A",
        promptLatex: `A photo ${w} cm by ${h} cm is surrounded by a frame of uniform width. The total area of the photo and frame is ${A} cm². Find the width of the frame.`,
        answerLatex: `${x} \\text{ cm}`,
        check: { kind: "equation", lhs: `(${w} + 2*x)*(${h} + 2*x)`, rhs: `${A}`, scope: { x: `${x}` } },
      };
    }
    const [p, q, r] = rng.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const);
    const k = rng.int(1, q - p === 1 ? 2 : 3);
    const a = k * p, b = k * q, c = k * r;
    return {
      ktca: "T",
      promptLatex: `One leg of a right triangle is ${b - a} cm longer than the other leg. The hypotenuse is ${c} cm. Find the lengths of the two legs.`,
      answerLatex: `${a} \\text{ cm and } ${b} \\text{ cm}`,
      check: { kind: "equation", lhs: `x^2 + (x + ${b - a})^2`, rhs: `${c * c}`, scope: { x: `${a}` } },
    };
  },
);

// ---------------------------------------------------------------- MCR3U

export const discriminantZeros = defineGenerator(
  { lessonId: "mcr3u-d28", course: "MCR3U", unitId: "mcr3u-u3", title: "Discriminant and zeros", defaultKtca: "K" },
  (difficulty, rng) => rootsProblem(difficulty, rng),
);

/** MCR3U Day 31 (and MPM2D Day 58): quadratic applications. */
export const quadraticApplications = defineGenerator(
  { lessonId: "mcr3u-d31", course: "MCR3U", unitId: "mcr3u-u3", title: "Quadratic applications", defaultKtca: "A" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const tv = rng.int(1, 5), c = rng.int(0, 30), b = 10 * tv, H = 5 * tv * tv + c;
      return {
        ktca: "A",
        promptLatex: `A ball is thrown upward. Its height in metres after $t$ seconds is $h = ${formatPolynomial([-5, b, c], "t")}$. Find the maximum height and the time it occurs.`,
        answerLatex: `${H} \\text{ m at } t = ${tv} \\text{ s}`,
        check: { kind: "equation", lhs: `-5*t^2 + ${b}*t + ${c}`, rhs: `${H}`, scope: { t: `${tv}` } },
      };
    }
    if (difficulty === "medium") {
      const p0 = rng.int(8, 20), k = rng.int(5, 20), xs = rng.int(1, 6);
      const n0 = k * (p0 + 2 * xs), price = p0 + xs, R = price * (n0 - k * xs);
      return {
        ktca: "A",
        promptLatex: `A theatre sells ${n0} tickets a night at ${money(p0)} each. For every ${money(1)} increase in price, it sells ${k} fewer tickets. What ticket price gives the maximum revenue, and what is that revenue?`,
        answerLatex: `\\$${price} \\text{ per ticket, for revenue of } ${R} \\text{ dollars}`,
        check: { kind: "all", checks: [
          { kind: "equation", lhs: `(${p0} + x)*(${n0} - ${k}*x)`, rhs: `${R}`, scope: { x: `${xs}` } },
          { kind: "assert", ok: [xs - 1, xs + 1].every((y) => (p0 + y) * (n0 - k * y) < R), note: "neighbouring prices give less revenue" },
        ] },
      };
    }
    const L = 4 * rng.int(10, 50);
    return {
      ktca: "T",
      promptLatex: `A farmer has ${L} m of fencing to enclose a rectangular field beside a river. No fence is needed along the river. Find the dimensions that give the largest area, and that area.`,
      answerLatex: `${L / 4} \\text{ m by } ${L / 2} \\text{ m (side parallel to the river)}, \\ ${(L * L) / 8} \\text{ m}^2`,
      check: { kind: "all", checks: [
        { kind: "equation", lhs: `w*(${L} - 2*w)`, rhs: `${(L * L) / 8}`, scope: { w: `${L / 4}` } },
        { kind: "assert", ok: [L / 4 - 1, L / 4 + 1].every((w) => w * (L - 2 * w) < (L * L) / 8), note: "vertex is the maximum" },
      ] },
    };
  },
);

/** MCR3U Day 61: amplitude and vertical shift. */
export const amplitudeShift = defineGenerator(
  { lessonId: "mcr3u-d61", course: "MCR3U", unitId: "mcr3u-u6", title: "Amplitude and vertical shift", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const a = rng.nonZero(-6, 6), c = rng.int(-8, 8), fn = rng.pick(["sin", "cos"]);
    const eq = `y = ${a === 1 ? "" : a === -1 ? "-" : a}\\${fn} x${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}`;
    const A = Math.abs(a);
    if (difficulty === "mild")
      return { ktca: "K", promptLatex: `State the amplitude and the equation of the axis of $${eq}$.`, answerLatex: `\\text{amplitude } ${A}, \\ y = ${c}`, check: { kind: "assert", ok: A > 0, note: "amplitude |a|, axis y = c" } };
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `State the maximum value, the minimum value and the range of $${eq}$.`,
        answerLatex: `\\max ${c + A}, \\ \\min ${c - A}, \\ \\{y \\in \\mathbb{R} \\mid ${c - A} \\le y \\le ${c + A}\\}`,
        check: { kind: "numeric", expr: `max(${a}*${fn}(0), ${a}*${fn}(pi/2), ${a}*${fn}(pi), ${a}*${fn}(3*pi/2)) + ${c}`, expected: c + A, tol: 1e-9 },
      };
    const M = c + A, m = c - A;
    return {
      ktca: "T",
      promptLatex: `A sine function has a maximum value of ${M} and a minimum value of ${m}. It has no reflection, phase shift or change in period. Write its equation.`,
      answerLatex: `y = ${A === 1 ? "" : A}\\sin x${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}`,
      check: { kind: "all", checks: [
        { kind: "equation", lhs: `(${M} - (${m}))/2`, rhs: `${A}`, scope: {} },
        { kind: "equation", lhs: `(${M} + (${m}))/2`, rhs: `${c}`, scope: {} },
      ] },
    };
  },
);

/** MCR3U Day 62: period and phase shift (degrees). */
export const periodPhase = defineGenerator(
  { lessonId: "mcr3u-d62", course: "MCR3U", unitId: "mcr3u-u6", title: "Period and phase shift", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const k = rng.pick([2, 3, 4, 5, 6, 8, 9, 10, 12]);
    const fn = rng.pick(["sin", "cos"]);
    const P = 360 / k;
    if (difficulty === "mild") {
      if (rng.chance(0.25)) return { ktca: "K", promptLatex: `State the period of $y = \\${fn}\\left(\\frac{1}{2}x\\right)$.`, answerLatex: `720^\\circ`, check: { kind: "equation", lhs: `360/(1/2)`, rhs: `720`, scope: {} } };
      return { ktca: "K", promptLatex: `State the period of $y = \\${fn}(${k}x)$.`, answerLatex: `${P}^\\circ`, check: { kind: "equation", lhs: `360/${k}`, rhs: `${P}`, scope: {} } };
    }
    const d = 5 * rng.nonZero(-12, 12);
    const shift = `${Math.abs(d)}^\\circ \\text{ ${d > 0 ? "right" : "left"}}`;
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `State the period and the phase shift of $y = \\${fn}\\left(${k}(x ${d > 0 ? "-" : "+"} ${Math.abs(d)}^\\circ)\\right)$.`,
        answerLatex: `\\text{period } ${P}^\\circ, \\ \\text{phase shift } ${shift}`,
        check: { kind: "equation", lhs: `360/${k}`, rhs: `${P}`, scope: {} },
      };
    const kd = k * d;
    return {
      ktca: "T",
      promptLatex: `Factor first, then state the period and the phase shift of $y = \\${fn}(${k}x ${kd > 0 ? "-" : "+"} ${Math.abs(kd)}^\\circ)$.`,
      answerLatex: `y = \\${fn}\\left(${k}(x ${d > 0 ? "-" : "+"} ${Math.abs(d)}^\\circ)\\right); \\ \\text{period } ${P}^\\circ, \\ \\text{phase shift } ${shift}`,
      check: { kind: "equation", lhs: `${kd}/${k}`, rhs: `${d}`, scope: {} },
    };
  },
);
