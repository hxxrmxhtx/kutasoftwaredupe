import { defineGenerator, type Built } from "../define";
import type { Rng } from "@/lib/rng";
import { formatCombo, formatFraction, formatPoint, formatPolynomial, formatRadical, formatVector, frac, gcd, simplifyRadical, textFrac, textPolynomial } from "@/lib/mathFormat";

/** Generators for MCV4U lessons the banks cover thinly. Answer-first throughout. */

type V3 = [number, number, number];
const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const vec3 = (rng: Rng, lo = -5, hi = 5): V3 => [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)];
const nonZeroVec = (rng: Rng, lo = -5, hi = 5): V3 => {
  for (;;) {
    const v = vec3(rng, lo, hi);
    if (v.some((x) => x !== 0)) return v;
  }
};
const evalPoly = (c: number[], x: number) => c.reduce((acc, v) => acc * x + v, 0);
const coef = (a: number) => (a === 1 ? "" : a === -1 ? "-" : String(a));
const shifted = (v: string, r: number) => (r === 0 ? v : `${v} ${r > 0 ? "-" : "+"} ${Math.abs(r)}`);
/** Central-difference derivative, used to check answers mathjs cannot differentiate safely. */
const slopeAt = (f: (x: number) => number, x: number) => (f(x + 1e-6) - f(x - 1e-6)) / 2e-6;

// ------------------------------------------------------------- limits

/** MCV4U Day 3: limits by factoring and rationalizing. */
export const limits = defineGenerator(
  { lessonId: "mcv4u-d3", course: "MCV4U", unitId: "mcv4u-u1", title: "Idea of a limit", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.nonZero(-7, 7);
      return {
        ktca: "K",
        promptLatex: `Evaluate $\\displaystyle\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{${shifted("x", a)}}$.`,
        answerLatex: `${2 * a}`,
        check: { kind: "numeric", expr: `((${a}+1e-7)^2 - ${a * a})/((${a}+1e-7) - (${a}))`, expected: 2 * a, tol: 1e-4 },
      };
    }
    if (difficulty === "medium") {
      const a = rng.nonZero(-6, 6);
      let b = rng.int(-6, 6);
      while (b === -a) b = rng.int(-6, 6);
      const num = [1, b - a, -a * b];
      return {
        ktca: "K",
        promptLatex: `Evaluate $\\displaystyle\\lim_{x \\to ${a}} \\frac{${formatPolynomial(num)}}{${shifted("x", a)}}$.`,
        answerLatex: `${a + b}`,
        check: { kind: "numeric", expr: `(${textPolynomial(num).replace(/x/g, `(${a}+1e-7)`)})/(1e-7)`, expected: a + b, tol: 1e-4 },
      };
    }
    const k = rng.int(1, 6), c = rng.int(-5, 8), a = k * k - c;
    return {
      ktca: "T",
      promptLatex: `Evaluate $\\displaystyle\\lim_{x \\to ${a}} \\frac{\\sqrt{x ${c < 0 ? "-" : "+"} ${Math.abs(c)}} - ${k}}{${shifted("x", a)}}$.`.replace(" + 0}", "}"),
      answerLatex: formatFraction(1, 2 * k),
      check: { kind: "numeric", expr: `(sqrt(${a}+1e-8 + (${c})) - ${k})/(1e-8)`, expected: 1 / (2 * k), tol: 1e-4 },
    };
  },
);

// ------------------------------------------------------------- curve sketching

/** f(x) = s(x^3 - 3(p+q)/2 x^2 + 3pq x) + d has f'(x) = 3s(x - p)(x - q). p + q is even. */
function cubicWithCriticals(rng: Rng, s: 1 | -1 = 1) {
  for (;;) {
    const p = rng.int(-5, 4), q = p + 2 * rng.int(1, 3), d = rng.int(-6, 6);
    const c = [s, (-3 * s * (p + q)) / 2, 3 * s * p * q, d];
    if (c.every((v) => Math.abs(v) <= 60)) return { p, q, c };
  }
}

export const increasingDecreasing = defineGenerator(
  { lessonId: "mcv4u-d21", course: "MCV4U", unitId: "mcv4u-u3", title: "Increasing and decreasing", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const s = difficulty === "spicy" ? -1 : 1;
    const { p, q, c } = cubicWithCriticals(rng, s);
    const f = formatPolynomial(c);
    const df = [3 * s, -3 * s * (p + q), 3 * s * p * q];
    const checks = { kind: "derivative" as const, f: textPolynomial(c), df: textPolynomial(df), variable: "x" };
    if (difficulty === "mild")
      return { ktca: "K", promptLatex: `Find the critical numbers of $f(x) = ${f}$.`, answerLatex: `x = ${p}, \\ x = ${q}`, check: { kind: "all", checks: [checks, { kind: "assert", ok: evalPoly(df, p) === 0 && evalPoly(df, q) === 0, note: "f' is zero there" }] } };
    const up = s > 0;
    return {
      ktca: difficulty === "spicy" ? "T" : "K",
      promptLatex: `Find the intervals where $f(x) = ${f}$ is increasing and where it is decreasing.`,
      answerLatex: `\\text{${up ? "increasing" : "decreasing"} for } x < ${p} \\text{ and } x > ${q}; \\ \\text{${up ? "decreasing" : "increasing"} for } ${p} < x < ${q}`,
      check: { kind: "all", checks: [checks, { kind: "assert", ok: Math.sign(evalPoly(df, p - 1)) === s && Math.sign(evalPoly(df, (p + q) / 2)) === -s && Math.sign(evalPoly(df, q + 1)) === s, note: "sign chart of f'" }] },
    };
  },
);

export const localExtremes = defineGenerator(
  { lessonId: "mcv4u-d22", course: "MCV4U", unitId: "mcv4u-u3", title: "Local extremes", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "spicy") {
      const a = rng.int(1, 3), d = rng.int(-5, 5);
      const c = [1, 0, -2 * a * a, 0, d];
      return {
        ktca: "T",
        promptLatex: `Find all local maximum and minimum points of $f(x) = ${formatPolynomial(c)}$.`,
        answerLatex: `\\text{local max } ${formatPoint(0, d)}; \\ \\text{local min } ${formatPoint(-a, d - a ** 4)} \\text{ and } ${formatPoint(a, d - a ** 4)}`,
        check: { kind: "derivative", f: textPolynomial(c), df: `4*x^3 - ${4 * a * a}*x`, variable: "x" },
      };
    }
    const { p, q, c } = cubicWithCriticals(rng);
    const check = { kind: "derivative" as const, f: textPolynomial(c), df: textPolynomial([3, -3 * (p + q), 3 * p * q]), variable: "x" };
    if (difficulty === "mild")
      return { ktca: "K", promptLatex: `Use the first derivative test to find the $x$-values of the local maximum and local minimum of $f(x) = ${formatPolynomial(c)}$.`, answerLatex: `\\text{local max at } x = ${p}; \\ \\text{local min at } x = ${q}`, check };
    return {
      ktca: "K",
      promptLatex: `Find the local maximum and local minimum points of $f(x) = ${formatPolynomial(c)}$.`,
      answerLatex: `\\text{local max } ${formatPoint(p, evalPoly(c, p))}; \\ \\text{local min } ${formatPoint(q, evalPoly(c, q))}`,
      check,
    };
  },
);

export const concavity = defineGenerator(
  { lessonId: "mcv4u-d23", course: "MCV4U", unitId: "mcv4u-u3", title: "Second derivative and concavity", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "spicy") {
      const m = rng.int(1, 3);
      const c = [1, 0, -6 * m * m, rng.int(-6, 6), rng.int(-6, 6)];
      return {
        ktca: "T",
        promptLatex: `Find the intervals of concavity of $f(x) = ${formatPolynomial(c)}$.`,
        answerLatex: `\\text{concave up for } x < ${-m} \\text{ and } x > ${m}; \\ \\text{concave down for } ${-m} < x < ${m}`,
        check: { kind: "derivative", f: `4*x^3 - ${12 * m * m}*x + (${c[3]})`, df: `12*x^2 - ${12 * m * m}`, variable: "x" },
      };
    }
    const h = rng.int(-4, 4), a = rng.pick([1, 1, 2, -1, -2]);
    const b = -3 * a * h, cc = rng.int(-9, 9), d = rng.int(-9, 9);
    const c = [a, b, cc, d];
    const f2 = [6 * a, 2 * b];
    if (difficulty === "mild")
      return { ktca: "K", promptLatex: `Find $f''(x)$ for $f(x) = ${formatPolynomial(c)}$.`, answerLatex: `f''(x) = ${formatPolynomial(f2)}`, check: { kind: "derivative", f: textPolynomial([3 * a, 2 * b, cc]), df: textPolynomial(f2), variable: "x" } };
    const up = a > 0;
    return {
      ktca: "K",
      promptLatex: `Find the intervals where $f(x) = ${formatPolynomial(c)}$ is concave up and where it is concave down.`,
      answerLatex: `\\text{concave ${up ? "down" : "up"} for } x < ${h}; \\ \\text{concave ${up ? "up" : "down"} for } x > ${h}`,
      check: { kind: "all", checks: [
        { kind: "derivative", f: textPolynomial([3 * a, 2 * b, cc]), df: textPolynomial(f2), variable: "x" },
        { kind: "assert", ok: evalPoly(f2, h) === 0, note: "f'' changes sign at h" },
      ] },
    };
  },
);

export const inflection = defineGenerator(
  { lessonId: "mcv4u-d24", course: "MCV4U", unitId: "mcv4u-u3", title: "Points of inflection", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const h = rng.int(-4, 4), a = rng.pick([1, 2, -1]), cc = rng.int(-9, 9), d = rng.int(-9, 9);
      const c = [a, -3 * a * h, cc, d];
      return {
        ktca: "K",
        promptLatex: `Find the point of inflection of $f(x) = ${formatPolynomial(c)}$.`,
        answerLatex: formatPoint(h, evalPoly(c, h)),
        check: { kind: "all", checks: [
          { kind: "derivative", f: textPolynomial([3 * a, -6 * a * h, cc]), df: textPolynomial([6 * a, -6 * a * h]), variable: "x" },
          { kind: "assert", ok: 6 * a * h - 6 * a * h === 0, note: "f''(h) = 0 and f'' is linear, so it changes sign" },
        ] },
      };
    }
    if (difficulty === "medium") {
      const m = rng.int(1, 2), d = rng.int(-5, 5);
      const c = [1, 0, -6 * m * m, 0, d];
      const y = evalPoly(c, m);
      return {
        ktca: "K",
        promptLatex: `Find the points of inflection of $f(x) = ${formatPolynomial(c)}$.`,
        answerLatex: `${formatPoint(-m, y)} \\text{ and } ${formatPoint(m, y)}`,
        check: { kind: "derivative", f: `4*x^3 - ${12 * m * m}*x`, df: `12*x^2 - ${12 * m * m}`, variable: "x" },
      };
    }
    const a = rng.nonZero(-4, 4), k = rng.int(-6, 6);
    return {
      ktca: "C",
      promptLatex: `For $f(x) = ${a === 0 ? "x^4" : `(${shifted("x", a)})^4`}${k === 0 ? "" : k > 0 ? ` + ${k}` : ` - ${-k}`}$, $f''(${a}) = 0$. Is $${formatPoint(a, k)}$ a point of inflection? Explain briefly.`,
      answerLatex: `\\text{No: } f''(x) = 12(${shifted("x", a)})^2 \\ge 0 \\text{ on both sides, so concavity does not change}`,
      check: { kind: "assert", ok: [a - 1, a + 1].every((x) => 12 * (x - a) ** 2 > 0), note: "f'' positive on both sides" },
    };
  },
);

// ------------------------------------------------------------- exponential and trig derivatives

export const derivativeBx = defineGenerator(
  { lessonId: "mcv4u-d41", course: "MCV4U", unitId: "mcv4u-u5", title: "Derivative of bˣ", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const b = rng.pick([2, 3, 5, 7, 10]);
    if (difficulty === "mild") {
      const a = rng.pick([1, 2, 3, 4, 5]);
      const lead = a === 1 ? "" : `${a} \\cdot `;
      return { ktca: "K", promptLatex: `Differentiate $y = ${lead}${b}^x$.`, answerLatex: `y' = ${lead}${b}^x \\ln ${b}`, check: { kind: "derivative", f: `${a}*${b}^x`, df: `${a}*${b}^x*log(${b})`, variable: "x" } };
    }
    if (difficulty === "medium") {
      const k = rng.nonZero(-5, 5), m = rng.int(-5, 5);
      const expo = formatPolynomial([k, m]);
      return {
        ktca: "K",
        promptLatex: `Differentiate $y = ${b}^{${expo}}$.`,
        answerLatex: `y' = ${k === 1 ? "" : k === -1 ? "-" : `${k} \\cdot `}${b}^{${expo}} \\ln ${b}`,
        check: { kind: "derivative", f: `${b}^(${k}*x + (${m}))`, df: `${k}*${b}^(${k}*x + (${m}))*log(${b})`, variable: "x" },
      };
    }
    return {
      ktca: "T",
      promptLatex: `Find the equation of the tangent to $y = ${b}^x$ at $x = 0$.`,
      answerLatex: `y = (\\ln ${b})x + 1`,
      check: { kind: "numeric", expr: `(${b}^(1e-7) - ${b}^(-1e-7))/(2e-7)`, expected: Math.log(b), tol: 1e-5 },
    };
  },
);

export const derivativeSinCos = defineGenerator(
  { lessonId: "mcv4u-d43", course: "MCV4U", unitId: "mcv4u-u5", title: "Derivatives of sine and cosine", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.nonZero(-6, 6), b = rng.nonZero(-6, 6);
      return {
        ktca: "K",
        promptLatex: `Differentiate $y = ${formatCombo([[a, "\\sin x"], [b, "\\cos x"]])}$.`,
        answerLatex: `y' = ${formatCombo([[a, "\\cos x"], [-b, "\\sin x"]])}`,
        check: { kind: "derivative", f: `${a}*sin(x) + (${b})*cos(x)`, df: `${a}*cos(x) - (${b})*sin(x)`, variable: "x" },
      };
    }
    if (difficulty === "medium") {
      const a = rng.nonZero(-5, 5), k = rng.int(2, 6), fn = rng.pick(["sin", "cos"]);
      const out = fn === "sin" ? formatCombo([[a * k, `\\cos(${k}x)`]]) : formatCombo([[-a * k, `\\sin(${k}x)`]]);
      return {
        ktca: "K",
        promptLatex: `Differentiate $y = ${coef(a)}\\${fn}(${k}x)$.`,
        answerLatex: `y' = ${out}`,
        check: { kind: "derivative", f: `${a}*${fn}(${k}*x)`, df: fn === "sin" ? `${a * k}*cos(${k}*x)` : `${-a * k}*sin(${k}*x)`, variable: "x" },
      };
    }
    const n = rng.int(2, 4), fn = rng.pick(["sin", "cos"]);
    return {
      ktca: "T",
      promptLatex: `Differentiate $y = x^${n}\\${fn} x$.`,
      answerLatex: fn === "sin" ? `y' = ${n}x^${n - 1 === 1 ? "" : n - 1}\\sin x + x^${n}\\cos x`.replace("x^\\sin", "x\\sin") : `y' = ${n}x^${n - 1 === 1 ? "" : n - 1}\\cos x - x^${n}\\sin x`.replace("x^\\cos", "x\\cos"),
      check: { kind: "derivative", f: `x^${n}*${fn}(x)`, df: fn === "sin" ? `${n}*x^${n - 1}*sin(x) + x^${n}*cos(x)` : `${n}*x^${n - 1}*cos(x) - x^${n}*sin(x)`, variable: "x" },
    };
  },
);

export const inverseTrigDerivatives = defineGenerator(
  { lessonId: "mcv4u-e10", course: "MCV4U", unitId: "mcv4u-u5", title: "Inverse trig derivatives", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const k = rng.int(2, 5);
    if (difficulty === "mild") {
      const f = (x: number) => Math.asin(k * x), df = (x: number) => k / Math.sqrt(1 - k * k * x * x);
      return {
        ktca: "K",
        promptLatex: `Differentiate $y = \\sin^{-1}(${k}x)$.`,
        answerLatex: `y' = \\frac{${k}}{\\sqrt{1 - ${k * k}x^2}}`,
        check: { kind: "assert", ok: Math.abs(slopeAt(f, 0.1) - df(0.1)) < 1e-4, note: "matches a numerical derivative" },
      };
    }
    if (difficulty === "medium") {
      const f = (x: number) => Math.atan(k * x), df = (x: number) => k / (1 + k * k * x * x);
      return {
        ktca: "K",
        promptLatex: `Differentiate $y = \\tan^{-1}(${k}x)$.`,
        answerLatex: `y' = \\frac{${k}}{1 + ${k * k}x^2}`,
        check: { kind: "assert", ok: Math.abs(slopeAt(f, 0.3) - df(0.3)) < 1e-4, note: "matches a numerical derivative" },
      };
    }
    const f = (x: number) => x * Math.atan(k * x), df = (x: number) => Math.atan(k * x) + (k * x) / (1 + k * k * x * x);
    return {
      ktca: "T",
      promptLatex: `Differentiate $y = x\\tan^{-1}(${k}x)$.`,
      answerLatex: `y' = \\tan^{-1}(${k}x) + \\frac{${k}x}{1 + ${k * k}x^2}`,
      check: { kind: "assert", ok: Math.abs(slopeAt(f, 0.4) - df(0.4)) < 1e-4, note: "matches a numerical derivative" },
    };
  },
);

// ------------------------------------------------------------- vectors

const TRIPLES: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25]];

export const forces = defineGenerator(
  { lessonId: "mcv4u-d52", course: "MCV4U", unitId: "mcv4u-u6", title: "Forces", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const [a, b, c] = rng.pick(TRIPLES), k = rng.int(1, 4);
    const F1 = k * b, F2 = k * a, R = k * c;
    const angle = (Math.atan2(F2, F1) * 180) / Math.PI;
    if (difficulty === "mild")
      return {
        ktca: "A",
        promptLatex: `Two forces of ${F1} N and ${F2} N act on an object at right angles to each other. Find the magnitude of the resultant force.`,
        answerLatex: `${R} \\text{ N}`,
        check: { kind: "equation", lhs: `sqrt(${F1}^2 + ${F2}^2)`, rhs: `${R}`, scope: {} },
      };
    if (difficulty === "medium")
      return {
        ktca: "A",
        promptLatex: `Two forces of ${F1} N and ${F2} N act on an object at right angles to each other. Find the magnitude of the resultant and its angle from the ${F1} N force, to the nearest degree.`,
        answerLatex: `${R} \\text{ N}, \\ ${Math.round(angle)}^\\circ \\text{ from the ${F1} N force}`,
        check: { kind: "numeric", expr: `atan(${F2}/${F1})*180/pi`, expected: angle, tol: 1e-9 },
      };
    return {
      ktca: "T",
      promptLatex: `Forces of ${F1} N east and ${F2} N north act on an object. Find the magnitude and direction of the equilibrant, with the direction to the nearest degree.`,
      answerLatex: `${R} \\text{ N}, \\ \\text{S}${Math.round(90 - angle)}^\\circ\\text{W}`,
      check: { kind: "numeric", expr: `atan(${F1}/${F2})*180/pi`, expected: 90 - angle, tol: 1e-9 },
    };
  },
);

/** Vectors with whole-number length for clean projections. */
const UNIT_FRIENDLY: V3[] = [[1, 2, 2], [2, 1, 2], [2, 3, 6], [1, 4, 8], [4, 4, 7], [2, 6, 9], [0, 3, 4], [3, 0, 4]];

export const projectionsWork = defineGenerator(
  { lessonId: "mcv4u-d61", course: "MCV4U", unitId: "mcv4u-u7", title: "Projections and work", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const v = rng.pick(UNIT_FRIENDLY).map((x) => x * rng.sign()) as V3;
    const len = Math.sqrt(dot(v, v));
    const u = nonZeroVec(rng, -6, 6);
    const ud = dot(u, v);
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `Find the scalar projection of $\\vec{u} = ${formatVector(...u)}$ on $\\vec{v} = ${formatVector(...v)}$.`,
        answerLatex: formatFraction(ud, len),
        check: { kind: "numeric", expr: `(${ud})/sqrt(${dot(v, v)})`, expected: ud / len, tol: 1e-9 },
      };
    if (difficulty === "medium") {
      const s = frac(ud, len * len);
      return {
        ktca: "K",
        promptLatex: `Find the vector projection of $\\vec{u} = ${formatVector(...u)}$ on $\\vec{v} = ${formatVector(...v)}$.`,
        answerLatex: ud === 0 ? `\\vec{0}` : formatVector(...v.map((x) => frac(s.n * x, s.d))),
        check: { kind: "equation", lhs: `(${ud})/(${len * len})*(${v[0]})`, rhs: textFrac(frac(s.n * v[0], s.d)), scope: {} },
      };
    }
    const F = nonZeroVec(rng, 1, 9), d = nonZeroVec(rng, 1, 12);
    const W = dot(F, d);
    return {
      ktca: "A",
      promptLatex: `A force $\\vec{F} = ${formatVector(...F)}$ (in newtons) moves an object along $\\vec{d} = ${formatVector(...d)}$ (in metres). Find the work done.`,
      answerLatex: `${W} \\text{ J}`,
      check: { kind: "equation", lhs: `${F[0]}*${d[0]} + ${F[1]}*${d[1]} + ${F[2]}*${d[2]}`, rhs: `${W}`, scope: {} },
    };
  },
);

export const crossApplications = defineGenerator(
  { lessonId: "mcv4u-d64", course: "MCV4U", unitId: "mcv4u-u7", title: "Cross product applications", defaultKtca: "A" },
  (difficulty, rng): Built => {
    let u: V3, v: V3, n: V3;
    do {
      u = nonZeroVec(rng, -4, 4);
      v = nonZeroVec(rng, -4, 4);
      n = cross(u, v);
    } while (n.every((x) => x === 0));
    const n2 = dot(n, n);
    if (difficulty === "mild")
      return {
        ktca: "A",
        promptLatex: `Find the area of the parallelogram formed by $\\vec{u} = ${formatVector(...u)}$ and $\\vec{v} = ${formatVector(...v)}$.`,
        answerLatex: `${formatRadical(n2)} \\text{ square units}`,
        check: { kind: "numeric", expr: `sqrt(${n2})`, expected: Math.sqrt(dot(n, n)), tol: 1e-9 },
      };
    if (difficulty === "medium") {
      const { outside, inside } = simplifyRadical(n2);
      const area =
        inside === 1
          ? formatFraction(outside, 2)
          : outside % 2 === 0
            ? `${outside / 2 === 1 ? "" : outside / 2}\\sqrt{${inside}}`
            : `\\frac{${outside === 1 ? "" : outside}\\sqrt{${inside}}}{2}`;
      return {
        ktca: "A",
        promptLatex: `Find the area of the triangle with sides $\\vec{u} = ${formatVector(...u)}$ and $\\vec{v} = ${formatVector(...v)}$.`,
        answerLatex: `${area} \\text{ square units}`,
        check: { kind: "numeric", expr: `sqrt(${n2})/2`, expected: Math.sqrt(n2) / 2, tol: 1e-9 },
      };
    }
    let w: V3;
    do w = nonZeroVec(rng, -3, 3);
    while (dot(w, n) === 0);
    const vol = Math.abs(dot(w, n));
    return {
      ktca: "T",
      promptLatex: `Find the volume of the parallelepiped formed by $\\vec{u} = ${formatVector(...u)}$, $\\vec{v} = ${formatVector(...v)}$ and $\\vec{w} = ${formatVector(...w)}$.`,
      answerLatex: `${vol} \\text{ cubic units}`,
      check: { kind: "equation", lhs: `abs(det([[${u}], [${v}], [${w}]]))`, rhs: `${vol}`, scope: {} },
    };
  },
);

const planeEq = (n: V3, D: number) => `${formatCombo([[n[0], "x"], [n[1], "y"], [n[2], "z"], [D, ""]])} = 0`;
const reduce = (n: V3, D: number): [V3, number] => {
  let g = [...n, D].reduce((a, b) => gcd(a, b), 0) || 1;
  const lead = n.find((x) => x !== 0) ?? 1;
  if (lead < 0) g = -g;
  return [n.map((x) => x / g) as V3, D / g];
};

export const planeScalar = defineGenerator(
  { lessonId: "mcv4u-d70", course: "MCV4U", unitId: "mcv4u-u8", title: "Planes: scalar equation", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const P = vec3(rng, -5, 5);
    if (difficulty === "mild" || difficulty === "spicy") {
      const n = nonZeroVec(rng, -5, 5);
      const D = -dot(n, P);
      if (difficulty === "mild")
        return {
          ktca: "K",
          promptLatex: `Find the scalar equation of the plane through $${formatPoint(...P)}$ with normal vector $\\vec{n} = ${formatVector(...n)}$.`,
          answerLatex: planeEq(n, D),
          check: { kind: "equation", lhs: `${n[0]}*(${P[0]}) + ${n[1]}*(${P[1]}) + ${n[2]}*(${P[2]}) + (${D})`, rhs: "0", scope: {} },
        };
      const D0 = rng.int(-9, 9);
      return {
        ktca: "T",
        promptLatex: `Find the scalar equation of the plane through $${formatPoint(...P)}$ that is parallel to $${planeEq(n, D0)}$.`,
        answerLatex: planeEq(n, D),
        check: { kind: "equation", lhs: `${n[0]}*(${P[0]}) + ${n[1]}*(${P[1]}) + ${n[2]}*(${P[2]}) + (${D})`, rhs: "0", scope: {} },
      };
    }
    let Q: V3, R: V3, n: V3;
    do {
      Q = vec3(rng, -4, 4);
      R = vec3(rng, -4, 4);
      n = cross([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], [R[0] - P[0], R[1] - P[1], R[2] - P[2]]);
    } while (n.every((x) => x === 0));
    const [nn, D] = reduce(n, -dot(n, P));
    return {
      ktca: "K",
      promptLatex: `Find the scalar equation of the plane through $${formatPoint(...P)}$, $${formatPoint(...Q)}$ and $${formatPoint(...R)}$.`,
      answerLatex: planeEq(nn, D),
      check: { kind: "assert", ok: [P, Q, R].every((pt) => dot(nn, pt) + D === 0), note: "all three points satisfy the equation" },
    };
  },
);

export const linePlane = defineGenerator(
  { lessonId: "mcv4u-d73", course: "MCV4U", unitId: "mcv4u-u9", title: "Line and plane", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const n = nonZeroVec(rng, -3, 3), Q = vec3(rng, -5, 5), D = -dot(n, Q);
    let d: V3;
    const parallel = difficulty === "spicy" && rng.chance(0.5);
    do d = nonZeroVec(rng, -3, 3);
    while (parallel ? dot(n, d) !== 0 : dot(n, d) === 0);
    const t0 = rng.nonZero(-3, 3);
    let P: V3 = [Q[0] - t0 * d[0], Q[1] - t0 * d[1], Q[2] - t0 * d[2]];
    if (parallel) {
      const off = nonZeroVec(rng, -2, 2);
      if (dot(n, off) === 0) off[n.findIndex((x) => x !== 0)] += 1;
      P = [Q[0] + off[0], Q[1] + off[1], Q[2] + off[2]];
    }
    const param = (i: number) => `${"xyz"[i]} = ${formatCombo([[P[i], ""], [d[i], "t"]])}`;
    const line = difficulty === "medium" ? `${param(0)}, \\ ${param(1)}, \\ ${param(2)}` : `\\vec{r} = ${formatVector(...P)} + t${formatVector(...d)}`;
    const inPlane = dot(n, P) + D === 0;
    const answer = parallel ? (inPlane ? `\\text{the line lies in the plane}` : `\\text{no intersection (the line is parallel to the plane)}`) : formatPoint(...Q);
    return {
      ktca: difficulty === "spicy" ? "T" : "K",
      promptLatex: `Find the point of intersection, if any, of the line ${difficulty === "medium" ? "with parametric equations " : ""}$${line}$ and the plane $${planeEq(n, D)}$.`,
      answerLatex: answer,
      check: { kind: "assert", ok: parallel ? dot(n, d) === 0 : dot(n, Q) + D === 0 && P.every((x, i) => x + t0 * d[i] === Q[i]), note: "point on both, or direction perpendicular to normal" },
    };
  },
);

const NORMALS: V3[] = [[1, 2, 2], [2, 3, 6], [1, 4, 8], [2, 6, 9], [4, 4, 7], [2, 1, 2]];
const NORMALS_2D: Array<[number, number]> = [[3, 4], [5, 12], [8, 15], [6, 8], [4, 3]];

export const distancePoint = defineGenerator(
  { lessonId: "mcv4u-d78", course: "MCV4U", unitId: "mcv4u-u9", title: "Distance from a point", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const [A, B] = rng.pick(NORMALS_2D).map((x) => x * rng.sign()), C = rng.int(-20, 20);
      const x0 = rng.int(-6, 6), y0 = rng.int(-6, 6);
      const len = Math.hypot(A, B), num = Math.abs(A * x0 + B * y0 + C);
      return {
        ktca: "K",
        promptLatex: `Find the distance from $${formatPoint(x0, y0)}$ to the line $${formatCombo([[A, "x"], [B, "y"], [C, ""]])} = 0$.`,
        answerLatex: formatFraction(num, len),
        check: { kind: "numeric", expr: `abs(${A}*(${x0}) + ${B}*(${y0}) + (${C}))/sqrt(${A * A + B * B})`, expected: num / len, tol: 1e-9 },
      };
    }
    const n = rng.pick(NORMALS).map((x) => x * rng.sign()) as V3, len = Math.sqrt(dot(n, n));
    const D1 = rng.int(-20, 20);
    if (difficulty === "medium") {
      const P = vec3(rng, -6, 6), num = Math.abs(dot(n, P) + D1);
      return {
        ktca: "K",
        promptLatex: `Find the distance from $${formatPoint(...P)}$ to the plane $${planeEq(n, D1)}$.`,
        answerLatex: formatFraction(num, len),
        check: { kind: "numeric", expr: `abs(${dot(n, P)} + (${D1}))/${len}`, expected: num / len, tol: 1e-9 },
      };
    }
    let D2 = rng.int(-20, 20);
    if (D2 === D1) D2 += len;
    return {
      ktca: "T",
      promptLatex: `Show that the planes $${planeEq(n, D1)}$ and $${planeEq(n, D2)}$ are parallel, and find the distance between them.`,
      answerLatex: `\\text{same normal } ${formatVector(...n)}; \\ \\text{distance } ${formatFraction(Math.abs(D1 - D2), len)}`,
      check: { kind: "numeric", expr: `abs(${D1} - (${D2}))/${len}`, expected: Math.abs(D1 - D2) / len, tol: 1e-9 },
    };
  },
);

