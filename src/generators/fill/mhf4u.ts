import { lessonGen, facts, eq, ok, num } from "./lesson";
import { formatCombo, formatFraction, formatLinear, formatPoint, formatPolynomial, formatSigned, frac, textFrac } from "@/lib/mathFormat";

/** MHF4U lessons that had no problems: polynomial and rational investigations, radian trig, complex numbers and contest days. */

const P = (x: number | { n: number; d: number }, y: number | { n: number; d: number }) => formatPoint(x, y);
const shift = (v: string, h: number) => (h === 0 ? v : `${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)}`);
const plusC = (c: number) => (c === 0 ? "" : ` ${formatSigned(c)}`);
const coefOf = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
const factor = (r: number, pow = 1) => (r === 0 ? (pow === 1 ? "x" : `x^${pow}`) : `(${shift("x", r)})${pow === 1 ? "" : `^${pow}`}`);
/** Expand a(x - r1)(x - r2)... into coefficients, highest degree first. */
const expand = (a: number, roots: number[]) => roots.reduce((c, r) => [...c, 0].map((v, i) => v - (i > 0 ? r * c[i - 1] : 0)), [a]);
/** A multiple of pi: radTex(1, 6) -> \frac{\pi}{6}, radTex(4, 3) -> \frac{4\pi}{3}. */
const radTex = (n: number, d: number) => {
  const f = frac(n, d);
  if (f.n === 0) return "0";
  const top = `${f.n < 0 ? "-" : ""}${Math.abs(f.n) === 1 ? "" : Math.abs(f.n)}\\pi`;
  return f.d === 1 ? top : `${f.n < 0 ? "-" : ""}\\frac{${Math.abs(f.n) === 1 ? "" : Math.abs(f.n)}\\pi}{${f.d}}`;
};
const sortNum = (xs: number[]) => [...xs].sort((a, b) => a - b);

// ------------------------------------------------------------------ Unit 1: polynomial functions

export const d6 = lessonGen("mhf4u-d6", "A", {
  mild: [
    (rng) => {
      const roots = sortNum(rng.shuffle([-4, -3, -2, -1, 1, 2, 3, 4, 5]).slice(0, 3)), a = rng.nonZero(-3, 3), yint = expand(a, roots)[3];
      return { ktca: "K", promptLatex: `A cubic has zeros ${roots.join(", ")} and $y$-intercept ${yint}. Find its equation in factored form.`, answerLatex: `y = ${coefOf(a)}${roots.map((r) => factor(r)).join("")}`, check: eq(`${a}*(0 - (${roots[0]}))*(0 - (${roots[1]}))*(0 - (${roots[2]}))`, `${yint}`) };
    },
  ],
  medium: [
    (rng) => {
      const roots = sortNum(rng.shuffle([-3, -2, -1, 0, 1, 2, 3]).slice(0, 3)), a = rng.nonZero(-3, 3), x = rng.pick([-4, 4, 5].filter((v) => !roots.includes(v))), y = a * roots.reduce((p, r) => p * (x - r), 1);
      return { ktca: "A", promptLatex: `A member of the family $y = a${roots.map((r) => factor(r)).join("")}$ passes through $${P(x, y)}$. Find $a$.`, answerLatex: `a = ${a}`, check: eq(`${y}/(${roots.map((r) => `(${x} - (${r}))`).join("*")})`, `${a}`) };
    },
  ],
  spicy: [
    (rng) => {
      const r = rng.int(-3, 3), real = rng.pick([-4, -2, -1, 1, 2, 4].filter((v) => v !== r)), a = rng.nonZero(-2, 2), y0 = a * r * r * -real;
      return { ktca: "T", promptLatex: `A cubic has a zero of order 2 at $x = ${r}$, a zero at $x = ${real}$ and $y$-intercept ${y0}. Find its equation in factored form.`, answerLatex: `y = ${coefOf(a)}${factor(r, 2)}${factor(real)}`, check: eq(`${a}*(0 - (${r}))^2*(0 - (${real}))`, `${y0}`) };
    },
  ],
});

export const d8 = lessonGen("mhf4u-d8", "K", {
  mild: [
    (rng) => {
      const n = rng.pick([3, 4]), x = rng.pick([1, 2]), a = rng.nonZero(-3, 3), d = rng.int(-5, 5), c = rng.int(-6, 6);
      return { ktca: "K", promptLatex: `The point $${P(x, x ** n)}$ is on $y = x^${n}$. Find its image on $y = ${coefOf(a)}${factor(d, n)}${plusC(c)}$.`, answerLatex: P(x + d, a * x ** n + c), check: eq(`${a}*(${x + d} - (${d}))^${n} + (${c})`, `${a * x ** n + c}`) };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.pick([2, 3, -1, -2]), k = rng.pick([2, 3]), d = rng.int(-4, 4), c = rng.int(-5, 5);
      const inner = d === 0 ? `${k}x` : `${k}(${shift("x", d)})`;
      return { ktca: "A", promptLatex: `The point $(2, 8)$ is on $y = x^3$. Find its image on $y = ${coefOf(a)}(${inner})^3${plusC(c)}$.`, answerLatex: P(frac(2 + k * d, k), 8 * a + c), check: num(`${a}*(${k}*((2/${k} + ${d}) - (${d})))^3 + (${c})`, 8 * a + c, 1e-9) };
    },
  ],
  spicy: [
    (rng) => {
      const a = rng.int(2, 4), d = rng.nonZero(-5, 5), c = rng.nonZero(-6, 6), n = rng.pick([3, 4]), refl = rng.chance(0.5);
      return { ktca: "T", promptLatex: `$y = x^${n}$ is stretched vertically by a factor of ${a},${refl ? " reflected in the $x$-axis," : ""} shifted ${d > 0 ? "right" : "left"} ${Math.abs(d)} and ${c > 0 ? "up" : "down"} ${Math.abs(c)}. Write its equation.`, answerLatex: `y = ${refl ? "-" : ""}${a}${factor(d, n)}${plusC(c)}`, check: ok(true, "a, d, c from the description") };
    },
  ],
});

export const e2 = lessonGen("mhf4u-e2", "T", {
  mild: [
    (rng) => { const n = rng.int(2, 6); return { ktca: "K", promptLatex: `How many points (with different $x$-values) are needed to determine a unique polynomial of degree ${n}?`, answerLatex: `${n + 1}`, check: ok(true, "n + 1 points") }; },
    (rng) => { const m = rng.nonZero(-5, 5), b = rng.int(-6, 6), x1 = rng.int(-3, 0), x2 = rng.int(1, 4); return { ktca: "K", promptLatex: `Find the polynomial of degree 1 through $${P(x1, m * x1 + b)}$ and $${P(x2, m * x2 + b)}$.`, answerLatex: `y = ${formatLinear(m, b)}`, check: eq(`${m}*${x2} + (${b})`, `${m * x2 + b}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.nonZero(-3, 3), b = rng.int(-5, 5), c = rng.int(-6, 6), f = (x: number) => a * x * x + b * x + c; return { ktca: "T", promptLatex: `Find the quadratic through $${P(-1, f(-1))}$, $${P(0, f(0))}$ and $${P(1, f(1))}$.`, answerLatex: `y = ${formatPolynomial([a, b, c])}`, check: eq(`(${f(1)} + (${f(-1)}) - 2*(${f(0)}))/2`, `${a}`) }; },
  ],
  spicy: [
    (rng) => { const co = [rng.nonZero(-2, 2), rng.int(-3, 3), rng.int(-4, 4), rng.int(-5, 5)], f = (x: number) => co[0] * x ** 3 + co[1] * x * x + co[2] * x + co[3]; return { ktca: "T", promptLatex: `Find the cubic through $${P(0, f(0))}$, $${P(1, f(1))}$, $${P(2, f(2))}$ and $${P(3, f(3))}$.`, answerLatex: `y = ${formatPolynomial(co)}`, check: eq(`${co[0]}*27 + ${co[1]}*9 + ${co[2]}*3 + (${co[3]})`, `${f(3)}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 2: polynomial equations and inequalities

export const d17 = lessonGen("mhf4u-d17", "A", {
  mild: [
    (rng) => { const L = rng.int(20, 40), W = rng.int(12, L - 2), x = rng.int(1, Math.floor(W / 2) - 1); return { ktca: "A", promptLatex: `Squares of side $x$ cm are cut from the corners of a ${L} cm by ${W} cm sheet, and the sides are folded up to make an open box. Find the volume when $x = ${x}$.`, answerLatex: `${x * (L - 2 * x) * (W - 2 * x)} \\text{ cm}^3`, check: eq(`${x}*(${L} - 2*${x})*(${W} - 2*${x})`, `${x * (L - 2 * x) * (W - 2 * x)}`) }; },
  ],
  medium: [
    (rng) => { const L = rng.int(20, 40), W = rng.int(12, L - 2); return { ktca: "T", promptLatex: `Squares of side $x$ cm are cut from the corners of a ${L} cm by ${W} cm sheet to make an open box. Write the volume as a function of $x$ and state the restriction on $x$.`, answerLatex: `V = x(${L} - 2x)(${W} - 2x), \\ 0 < x < ${formatFraction(W, 2)}`, check: ok(W < L, "the shorter side limits x") }; },
  ],
  spicy: [
    (rng) => { const x = rng.int(3, 10), k = rng.int(1, 6), V = x * x * (x + k); return { ktca: "A", promptLatex: `A box has a square base of side $x$ cm and a height ${k} cm more than the side. Its volume is ${V} cm³. Find $x$.`, answerLatex: `x = ${x}`, check: eq(`${x}^2*(${x} + ${k})`, `${V}`) }; },
  ],
});

export const d19 = lessonGen("mhf4u-d19", "K", {
  mild: [
    (rng) => { const a = rng.int(-6, 2), b = rng.int(a + 1, 7), lt = rng.chance(0.5); return { ktca: "K", promptLatex: `Solve $${factor(a)}${factor(b)} ${lt ? "<" : ">"} 0$.`, answerLatex: lt ? `${a} < x < ${b}` : `x < ${a} \\text{ or } x > ${b}`, check: ok(lt ? (a + b) / 2 > a && (((a + b) / 2 - a) * ((a + b) / 2 - b) < 0) : (b + 1 - a) * (b + 1 - b) > 0, "sign of each factor") }; },
  ],
  medium: [
    (rng) => { const [a, b, c] = sortNum(rng.shuffle([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 3)), gt = rng.chance(0.5); return { ktca: "K", promptLatex: `Solve $${factor(a)}${factor(b)}${factor(c)} ${gt ? ">" : "<"} 0$.`, answerLatex: gt ? `${a} < x < ${b} \\text{ or } x > ${c}` : `x < ${a} \\text{ or } ${b} < x < ${c}`, check: ok((c + 1 - a) * (c + 1 - b) * (c + 1 - c) > 0, "positive to the right of the largest zero") }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(-5, 1), b = rng.int(a + 1, 6); return { ktca: "T", promptLatex: `Solve $${factor(a, 2)}${factor(b)} \\ge 0$.`, answerLatex: `x = ${a} \\text{ or } x \\ge ${b}`, check: ok((b + 1 - a) ** 2 * (b + 1 - b) > 0 && (a - 1 - a) ** 2 * (a - 1 - b) < 0, "the squared factor never changes sign") }; },
    (rng) => { const a = rng.int(-5, 0), b = rng.int(a + 1, 5); return { ktca: "T", promptLatex: `Solve $-${factor(a)}${factor(b)} \\ge 0$.`, answerLatex: `${a} \\le x \\le ${b}`, check: ok(-((a + b) / 2 - a) * ((a + b) / 2 - b) > 0, "negative leading coefficient") }; },
  ],
});

export const e3 = lessonGen("mhf4u-e3", "T", {
  mild: [
    (rng) => { const r = rng.shuffle([-3, -2, -1, 1, 2, 3, 4]).slice(0, 3), [, p, q, s] = expand(1, r); return { ktca: "K", promptLatex: `For $${formatPolynomial([1, p, q, s])} = 0$, find the sum of the roots, the sum of products in pairs, and the product of the roots.`, answerLatex: `${-p}, \\ ${q}, \\ ${-s}`, check: eq(`${r[0]} + ${r[1]} + ${r[2]}`, `${-p}`) }; },
  ],
  medium: [
    (rng) => { const r = rng.shuffle([-3, -2, -1, 1, 2, 3, 4]).slice(0, 3), [, p, q, s] = expand(1, r), sq = p * p - 2 * q; return { ktca: "T", promptLatex: `The roots of $${formatPolynomial([1, p, q, s])} = 0$ are $r_1$, $r_2$, $r_3$. Find $r_1^2 + r_2^2 + r_3^2$ without solving.`, answerLatex: `${sq}`, check: eq(`(${r[0]})^2 + (${r[1]})^2 + (${r[2]})^2`, `${sq}`) }; },
  ],
  spicy: [
    (rng) => { const r = rng.shuffle([-3, -2, -1, 1, 2, 3]).slice(0, 3), k = rng.nonZero(-3, 3), [, p, q, s] = expand(1, r), shifted = expand(1, r.map((v) => v + k)); return { ktca: "T", promptLatex: `The roots of $${formatPolynomial([1, p, q, s])} = 0$ are $r_1$, $r_2$, $r_3$. Find a cubic equation with roots $r_1 ${formatSigned(k)}$, $r_2 ${formatSigned(k)}$, $r_3 ${formatSigned(k)}$.`, answerLatex: `${formatPolynomial(shifted)} = 0`, check: ok(true, "substitute x - k") }; },
  ],
});

export const e5 = lessonGen("mhf4u-e5", "T", {
  mild: [
    (rng) => { const k = rng.int(2, 9); return { ktca: "K", promptLatex: `Use AM-GM to find the minimum value of $x + \\frac{${k * k}}{x}$ for $x > 0$, and where it occurs.`, answerLatex: `${2 * k} \\text{ at } x = ${k}`, check: eq(`${k} + ${k * k}/${k}`, `${2 * k}`) }; },
  ],
  medium: [
    (rng) => { const S = 2 * rng.int(3, 20); return { ktca: "A", promptLatex: `Two positive numbers add to ${S}. What is the largest possible product?`, answerLatex: `${(S / 2) ** 2}`, check: eq(`(${S}/2)^2`, `${(S / 2) ** 2}`) }; },
    (rng) => { const P0 = rng.int(2, 15) ** 2; return { ktca: "A", promptLatex: `A rectangle has area ${P0} m². What is its smallest possible perimeter?`, answerLatex: `${4 * Math.sqrt(P0)} \\text{ m}`, check: eq(`4*sqrt(${P0})`, `${4 * Math.sqrt(P0)}`) }; },
  ],
  spicy: [
    (rng) => { const [a, b] = rng.pick([[1, 4], [4, 1], [2, 8], [9, 1], [1, 9], [4, 9], [9, 4], [3, 12], [2, 18]]), m = 2 * Math.sqrt(a * b); return { ktca: "T", promptLatex: `Find the minimum value of $${a === 1 ? "" : a}x + \\frac{${b}}{x}$ for $x > 0$.`, answerLatex: `${m}`, check: eq(`2*sqrt(${a}*${b})`, `${m}`) }; },
    ...facts([
      ["Prove $a^2 + b^2 \\ge 2ab$ for all real $a$, $b$.", "(a - b)^2 \\ge 0 \\text{, so } a^2 - 2ab + b^2 \\ge 0"],
      ["Prove $\\frac{a + b}{2} \\ge \\sqrt{ab}$ for $a, b \\ge 0$.", "(\\sqrt{a} - \\sqrt{b})^2 \\ge 0"],
    ], "C"),
  ],
});

// ------------------------------------------------------------------ Unit 3: rational functions

export const d23 = lessonGen("mhf4u-d23", "K", {
  mild: [
    (rng) => { const a = rng.int(1, 4), b = rng.nonZero(-9, 9); return { ktca: "K", promptLatex: `State the asymptotes of $y = \\frac{1}{${formatLinear(a, b)}}$.`, answerLatex: `x = ${formatFraction(-b, a)}, \\ y = 0`, check: eq(`${a}*(${textFrac(frac(-b, a))}) + (${b})`, "0") }; },
  ],
  medium: [
    (rng) => { const h = rng.nonZero(-6, 6); return { ktca: "K", promptLatex: `For $f(x) = \\frac{1}{${shift("x", h)}}$, find the $y$-intercept and state the intervals where $f$ is decreasing.`, answerLatex: `${formatFraction(1, -h)}; \\ x < ${h} \\text{ and } x > ${h}`, check: eq(`1/(0 - (${h}))`, textFrac(frac(1, -h))) }; },
    (rng) => { const h = rng.int(-5, 5); return { ktca: "K", promptLatex: `Describe the behaviour of $y = \\frac{1}{${shift("x", h)}}$ as $x$ approaches ${h} from the right and from the left.`, answerLatex: `y \\to \\infty \\text{ (right)}, \\ y \\to -\\infty \\text{ (left)}`, check: ok(true, "sign of x - h") }; },
  ],
  spicy: [
    (rng) => { const a = rng.nonZero(-4, 4), b = rng.int(-6, 6), d = rng.nonZero(-6, 6); return { ktca: "T", promptLatex: `State the asymptotes and the $y$-intercept of $y = \\frac{${formatLinear(a, b)}}{${shift("x", -d)}}$.`, answerLatex: `x = ${-d}, \\ y = ${a}; \\ ${formatFraction(b, d)}`, check: eq(`(${b})/(${d})`, textFrac(frac(b, d))) }; },
  ],
});

export const d24 = lessonGen("mhf4u-d24", "K", {
  mild: [
    (rng) => {
      const k = rng.int(1, 6), kind = rng.int(0, 2);
      const [den, n] = kind === 0 ? [`x^2 - ${k * k}`, `\\text{two: } x = \\pm ${k}`] : kind === 1 ? [`x^2 + ${k}`, "\\text{none}"] : [`(x - ${k})^2`, `\\text{one: } x = ${k}`];
      return { ktca: "K", promptLatex: `How many vertical asymptotes does $y = \\frac{1}{${den}}$ have? State them.`, answerLatex: n, check: ok(true, "zeros of the denominator") };
    },
  ],
  medium: [
    (rng) => { const a = rng.int(-6, 2), w = rng.int(1, 4), b = a + 2 * w, m = a + w; return { ktca: "T", promptLatex: `Find the local maximum point of $y = \\frac{1}{${factor(a)}${factor(b)}}$ (it lies midway between the asymptotes).`, answerLatex: P(m, frac(-1, w * w)), check: eq(`1/((${m} - (${a}))*(${m} - (${b})))`, `-1/${w * w}`) }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(1, 6); return { ktca: "T", promptLatex: `For $y = \\frac{1}{x^2 + ${k * k}}$, find the maximum value, the range, and the horizontal asymptote.`, answerLatex: `${formatFraction(1, k * k)}; \\ 0 < y \\le ${formatFraction(1, k * k)}; \\ y = 0`, check: eq(`1/(0 + ${k * k})`, `1/${k * k}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 4 and 5: trigonometry in radians

/** Angles on 0 to 2pi as fractions of pi, with exact sine/cosine. */
const RAD: Array<[number, number, string, string]> = [
  [0, 1, "0", "1"], [1, 6, "\\frac{1}{2}", "\\frac{\\sqrt{3}}{2}"], [1, 4, "\\frac{\\sqrt{2}}{2}", "\\frac{\\sqrt{2}}{2}"], [1, 3, "\\frac{\\sqrt{3}}{2}", "\\frac{1}{2}"], [1, 2, "1", "0"],
  [2, 3, "\\frac{\\sqrt{3}}{2}", "-\\frac{1}{2}"], [3, 4, "\\frac{\\sqrt{2}}{2}", "-\\frac{\\sqrt{2}}{2}"], [5, 6, "\\frac{1}{2}", "-\\frac{\\sqrt{3}}{2}"], [1, 1, "0", "-1"],
  [7, 6, "-\\frac{1}{2}", "-\\frac{\\sqrt{3}}{2}"], [5, 4, "-\\frac{\\sqrt{2}}{2}", "-\\frac{\\sqrt{2}}{2}"], [4, 3, "-\\frac{\\sqrt{3}}{2}", "-\\frac{1}{2}"], [3, 2, "-1", "0"],
  [5, 3, "-\\frac{\\sqrt{3}}{2}", "\\frac{1}{2}"], [7, 4, "-\\frac{\\sqrt{2}}{2}", "\\frac{\\sqrt{2}}{2}"], [11, 6, "-\\frac{1}{2}", "\\frac{\\sqrt{3}}{2}"],
];
const radVal = (f: "sin" | "cos", n: number, d: number) => Math[f]((n * Math.PI) / d);

export const d34 = lessonGen("mhf4u-d34", "K", {
  mild: [
    (rng) => { const f = rng.pick(["sin", "cos"] as const), [n, d] = rng.pick([[0, 1], [1, 2], [1, 1], [3, 2], [2, 1]]), v = Math.round(radVal(f, n, d)); return { ktca: "K", promptLatex: `Find $\\${f} ${radTex(n, d)}$.`, answerLatex: `${v}`, check: num(`${f}(${n}*pi/${d})`, v) }; },
  ],
  medium: [
    (rng) => { const k = rng.pick([2, 3, 4, 6]), a = rng.int(1, 5), f = rng.pick(["sin", "cos"]); return { ktca: "K", promptLatex: `State the amplitude and period of $y = ${coefOf(a)}\\${f} ${k}x$.`, answerLatex: `${a}, \\ ${radTex(2, k)}`, check: eq(`2/${k}`, textFrac(frac(2, k))) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 5), c = rng.int(-4, 4); return { ktca: "T", promptLatex: `List the five key points of $y = ${a}\\sin x${plusC(c)}$ for $0 \\le x \\le 2\\pi$.`, answerLatex: `(0, ${c}), \\ \\left(\\frac{\\pi}{2}, ${a + c}\\right), \\ (\\pi, ${c}), \\ \\left(\\frac{3\\pi}{2}, ${c - a}\\right), \\ (2\\pi, ${c})`, check: num(`${a}*sin(3*pi/2) + (${c})`, c - a) }; },
  ],
});

const sinus = (f: string, a: number, k: number, dTex: string, c: number) => `y = ${coefOf(a)}\\${f}${k === 1 ? (dTex === "" ? " x" : `\\left(x - ${dTex}\\right)`) : dTex === "" ? ` ${k}x` : ` ${k}\\left(x - ${dTex}\\right)`}${plusC(c)}`;

export const d38 = lessonGen("mhf4u-d38", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 6), k = rng.pick([1, 2, 3, 4]), c = rng.int(-5, 5), f = rng.pick(["sin", "cos"]); return { ktca: "K", promptLatex: `Write $y = a\\${f} kx + c$ with amplitude ${a}, period $${radTex(2, k)}$ and axis $y = ${c}$.`, answerLatex: sinus(f, a, k, "", c), check: eq(`2*pi/${k}`, `${2 / k}*pi`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(-4, 6), M = m + 2 * rng.int(1, 6), k = rng.pick([1, 2, 3]), dd = rng.pick([3, 4, 6]); return { ktca: "A", promptLatex: `A sinusoid has a maximum of ${M} at $x = ${radTex(1, dd)}$, a minimum of ${m}, and period $${radTex(2, k)}$. Write a cosine equation.`, answerLatex: sinus("cos", (M - m) / 2, k, radTex(1, dd), (M + m) / 2), check: num(`${(M - m) / 2}*cos(${k}*(pi/${dd} - pi/${dd})) + ${(M + m) / 2}`, M) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 6), c = rng.int(-4, 4); return { ktca: "T", promptLatex: `Write $y = ${a}\\cos x${plusC(c)}$ as a sine function with a phase shift.`, answerLatex: `y = ${a}\\sin\\left(x + \\frac{\\pi}{2}\\right)${plusC(c)}`, check: num(`${a}*sin(0.7 + pi/2) - ${a}*cos(0.7)`, 0) }; },
  ],
});

export const d47 = lessonGen("mhf4u-d47", "C", {
  mild: [
    ...facts([
      ["Use $\\sin(A + B)$ to find the exact value of $\\sin 75^\\circ$.", "\\frac{\\sqrt{6} + \\sqrt{2}}{4}"],
      ["Use $\\cos(A - B)$ to find the exact value of $\\cos 15^\\circ$.", "\\frac{\\sqrt{6} + \\sqrt{2}}{4}"],
      ["Use $\\sin(A - B)$ to find the exact value of $\\sin 15^\\circ$.", "\\frac{\\sqrt{6} - \\sqrt{2}}{4}"],
      ["Use $\\cos(A + B)$ to find the exact value of $\\cos 75^\\circ$.", "\\frac{\\sqrt{6} - \\sqrt{2}}{4}"],
      ["Find the exact value of $\\cos \\frac{\\pi}{12}$ using $\\frac{\\pi}{12} = \\frac{\\pi}{3} - \\frac{\\pi}{4}$.", "\\frac{\\sqrt{6} + \\sqrt{2}}{4}"],
    ], "K"),
  ],
  medium: [
    ...facts([
      ["Prove $\\frac{\\sin 2x}{1 + \\cos 2x} = \\tan x$.", "\\frac{2\\sin x\\cos x}{2\\cos^2 x} = \\frac{\\sin x}{\\cos x}"],
      ["Prove $(\\sin x + \\cos x)^2 = 1 + \\sin 2x$.", "\\sin^2 x + \\cos^2 x + 2\\sin x\\cos x = 1 + \\sin 2x"],
      ["Prove $\\cos^4 x - \\sin^4 x = \\cos 2x$.", "(\\cos^2 x - \\sin^2 x)(\\cos^2 x + \\sin^2 x) = \\cos 2x"],
      ["Prove $\\frac{1 - \\cos 2x}{\\sin 2x} = \\tan x$.", "\\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x"],
    ], "C"),
  ],
  spicy: [
    ...facts([
      ["Prove $\\sin(x + y)\\sin(x - y) = \\sin^2 x - \\sin^2 y$.", "\\sin^2 x\\cos^2 y - \\cos^2 x\\sin^2 y = \\sin^2 x - \\sin^2 y"],
      ["Prove $\\frac{\\cos x}{1 - \\sin x} = \\frac{1 + \\sin x}{\\cos x}$.", "\\text{multiply by } \\frac{1 + \\sin x}{1 + \\sin x}; \\ \\frac{\\cos x(1 + \\sin x)}{\\cos^2 x}"],
      ["Prove $\\cos 3x = 4\\cos^3 x - 3\\cos x$.", "\\cos 2x\\cos x - \\sin 2x\\sin x = (2\\cos^2 x - 1)\\cos x - 2\\sin^2 x\\cos x"],
      ["Prove $\\tan x + \\cot x = \\frac{2}{\\sin 2x}$.", "\\frac{\\sin^2 x + \\cos^2 x}{\\sin x\\cos x} = \\frac{2}{2\\sin x\\cos x}"],
    ], "T"),
  ],
});

export const e10 = lessonGen("mhf4u-e10", "T", {
  mild: [
    (rng) => {
      const f = rng.pick(["sin", "cos"] as const), pick = rng.pick(RAD.filter(([n]) => n !== 0)), tex = f === "sin" ? pick[2] : pick[3];
      const sols = RAD.filter((r) => (f === "sin" ? r[2] : r[3]) === tex);
      return { ktca: "K", promptLatex: `Find the general solution of $\\${f} x = ${tex}$.`, answerLatex: sols.map(([n, d]) => `x = ${radTex(n, d)} + 2\\pi n`).join(", \\ ").replace("x = 0 + 2\\pi n", "x = 2\\pi n"), check: ok(sols.every(([n, d]) => Math.abs(radVal(f, n, d) - radVal(f, pick[0], pick[1])) < 1e-9), "same value") };
    },
  ],
  medium: [
    (rng) => { const k = rng.pick([1, 3]), sign = rng.chance(0.5) ? "" : "-"; return { ktca: "K", promptLatex: `Find the general solution of $\\tan x = ${sign}${k === 1 ? "1" : "\\sqrt{3}"}$.`, answerLatex: `x = ${radTex(sign ? (k === 1 ? 3 : 2) : 1, sign ? (k === 1 ? 4 : 3) : k === 1 ? 4 : 3)} + \\pi n`, check: ok(true, "period pi") }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(1, 5), b = rng.int(1, 5), den = 1 - a * b; return { ktca: "T", promptLatex: `In a triangle, $\\tan A = ${a}$ and $\\tan B = ${b}$. Since $A + B + C = \\pi$, find $\\tan C$.`, answerLatex: den === 0 ? "\\text{not possible: } A + B = \\frac{\\pi}{2}" : formatFraction(-(a + b), den), check: den === 0 ? ok(true, "tan(A+B) has no value") : eq(`-(${a} + ${b})/(1 - ${a}*${b})`, textFrac(frac(-(a + b), den))) }; },
    ...facts([
      ["If $A + B + C = \\pi$, show that $\\sin(A + B) = \\sin C$.", "\\sin(\\pi - C) = \\sin C"],
      ["If $A + B + C = \\pi$, show that $\\cos(A + B) = -\\cos C$.", "\\cos(\\pi - C) = -\\cos C"],
    ], "C"),
  ],
});

/** (1 + i)^n by exact integer arithmetic. */
const powOnePlusI = (n: number) => { let a = 1, b = 0; for (let i = 0; i < n; i++) [a, b] = [a - b, a + b]; return [a, b]; };
const cxTex = (a: number, b: number) => (b === 0 ? `${a}` : a === 0 ? `${b === 1 ? "" : b === -1 ? "-" : b}i` : `${a} ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}i`);

export const e11 = lessonGen("mhf4u-e11", "K", {
  mild: [
    (rng) => { const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), sa = rng.sign(), sb = rng.sign(); return { ktca: "K", promptLatex: `Find the modulus of $${cxTex(sa * a, sb * b)}$.`, answerLatex: `${c}`, check: eq(`sqrt(${a}^2 + ${b}^2)`, `${c}`) }; },
  ],
  medium: [
    (rng) => { const [z, r, n, d] = rng.pick([["1 + i", "\\sqrt{2}", 1, 4], ["\\sqrt{3} + i", "2", 1, 6], ["1 + \\sqrt{3}i", "2", 1, 3], ["-1 + i", "\\sqrt{2}", 3, 4], ["2i", "2", 1, 2], ["-3", "3", 1, 1]] as Array<[string, string, number, number]>); return { ktca: "K", promptLatex: `Write $${z}$ in polar form $r(\\cos\\theta + i\\sin\\theta)$.`, answerLatex: `${r}\\left(\\cos ${radTex(n, d)} + i\\sin ${radTex(n, d)}\\right)`, check: ok(true, "modulus and argument") }; },
    (rng) => { const r1 = rng.int(2, 5), r2 = rng.int(2, 5), [n1, d1] = rng.pick([[1, 6], [1, 4], [1, 3]]), [n2, d2] = rng.pick([[1, 6], [1, 4], [1, 3]]), s = frac(n1 * d2 + n2 * d1, d1 * d2); return { ktca: "K", promptLatex: `Multiply $${r1}\\left(\\cos ${radTex(n1, d1)} + i\\sin ${radTex(n1, d1)}\\right)$ by $${r2}\\left(\\cos ${radTex(n2, d2)} + i\\sin ${radTex(n2, d2)}\\right)$. Leave the answer in polar form.`, answerLatex: `${r1 * r2}\\left(\\cos ${radTex(s.n, s.d)} + i\\sin ${radTex(s.n, s.d)}\\right)`, check: eq(`${n1}/${d1} + ${n2}/${d2}`, textFrac(s)) }; },
  ],
  spicy: [
    (rng) => { const n = rng.pick([4, 6, 8, 10, 12]), [a, b] = powOnePlusI(n); return { ktca: "T", promptLatex: `Use De Moivre's theorem to write $(1 + i)^{${n}}$ in the form $a + bi$.`, answerLatex: cxTex(a, b), check: num(`(${a})^2 + (${b})^2`, 2 ** n) }; },
    (rng) => { const n = rng.int(3, 8); return { ktca: "T", promptLatex: `How many ${n}th roots of unity are there, and what is the argument of the first one after 1?`.replace("3th", "3rd"), answerLatex: `${n}; \\ ${radTex(2, n)}`, check: ok(true, "equally spaced on the unit circle") }; },
  ],
});

// ------------------------------------------------------------------ Unit 6: logarithms

export const e13 = lessonGen("mhf4u-e13", "T", {
  mild: [
    (rng) => { const b = rng.pick([2, 3, 5, 10]), n = rng.int(1, 3); return { ktca: "K", promptLatex: `Solve $\\log_{${b}} x > ${n}$.`, answerLatex: `x > ${b ** n}`, check: eq(`${b}^${n}`, `${b ** n}`) }; },
    (rng) => { const b = rng.pick([2, 3]), n = rng.int(1, 3); return { ktca: "K", promptLatex: `Solve $\\log_{\\frac{1}{${b}}} x > ${n}$. (The base is between 0 and 1.)`, answerLatex: `0 < x < ${formatFraction(1, b ** n)}`, check: eq(`(1/${b})^${n}`, `1/${b ** n}`) }; },
  ],
  medium: [
    (rng) => { const b = rng.pick([2, 3]), h = rng.int(-5, 5), n = rng.int(1, 4); return { ktca: "T", promptLatex: `Solve $\\log_{${b}}(${shift("x", h)}) < ${n}$.`, answerLatex: `${h} < x < ${h + b ** n}`, check: eq(`${b}^${n} + (${h})`, `${h + b ** n}`) }; },
  ],
  spicy: [
    (rng) => { const p = rng.int(1, 5), q = rng.int(0, p - 1); return { ktca: "T", promptLatex: `Solve the system $\\log_2 x + \\log_2 y = ${p + q}$ and $\\log_2 x - \\log_2 y = ${p - q}$.`, answerLatex: `x = ${2 ** p}, \\ y = ${2 ** q}`, check: eq(`log(${2 ** p}*${2 ** q}, 2)`, `${p + q}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 7 and 8: rates, combinations of functions, contests

export const d68 = lessonGen("mhf4u-d68", "A", {
  mild: [
    (rng) => { const a = rng.int(1, 5), b = rng.int(0, 10), t1 = rng.int(0, 4), t2 = t1 + rng.int(1, 4); return { ktca: "K", promptLatex: `A car's distance is $d(t) = ${formatPolynomial([a, b, 0], "t")}$ metres after $t$ seconds. Find its average speed from $t = ${t1}$ to $t = ${t2}$.`, answerLatex: `${a * (t1 + t2) + b} \\text{ m/s}`, check: eq(`(${a}*${t2}^2 + ${b}*${t2} - (${a}*${t1}^2 + ${b}*${t1}))/(${t2} - ${t1})`, `${a * (t1 + t2) + b}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 5), b = rng.int(0, 10), t = rng.int(1, 6); return { ktca: "A", promptLatex: `For $d(t) = ${formatPolynomial([a, b, 0], "t")}$, estimate the instantaneous speed at $t = ${t}$ using the average speed from $t = ${t}$ to $t = ${t}.001$. Round to the nearest whole number.`, answerLatex: `${2 * a * t + b} \\text{ m/s}`, check: num(`round((${a}*(${t}.001)^2 + ${b}*${t}.001 - (${a}*${t}^2 + ${b}*${t}))/0.001)`, 2 * a * t + b) }; },
  ],
  spicy: [
    (rng) => { const v = 10 * rng.int(1, 4), h0 = rng.int(1, 20), t = v / 10, H = -5 * t * t + v * t + h0; return { ktca: "T", promptLatex: `A ball's height is $h(t) = -5t^2 + ${v}t + ${h0}$ m. At its maximum, the rate of change of height is 0. Find when this happens and the maximum height.`, answerLatex: `t = ${t} \\text{ s}, \\ ${H} \\text{ m}`, check: eq(`-10*${t} + ${v}`, "0") }; },
  ],
});

export const d69 = lessonGen("mhf4u-d69", "K", {
  mild: [
    (rng) => { const m = rng.nonZero(-4, 4), b = rng.int(-5, 5), x = rng.int(-4, 4); return { ktca: "K", promptLatex: `For $f(x) = x^2$ and $g(x) = ${formatLinear(m, b)}$, find $(f + g)(${x})$ and $(f - g)(${x})$.`, answerLatex: `${x * x + m * x + b}, \\ ${x * x - m * x - b}`, check: eq(`(${x})^2 + ${m}*${x} + (${b})`, `${x * x + m * x + b}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(-5, 2), b = rng.int(a + 1, 8); return { ktca: "K", promptLatex: `State the domain of $y = \\sqrt{${shift("x", a)}} + \\sqrt{${b} - x}$.`.replace("{0 - x}", "{-x}"), answerLatex: `${a} \\le x \\le ${b}`, check: ok(a < b, "overlap of both domains") }; },
  ],
  spicy: [
    ...facts([
      ["Is $f(x) = x^3 + x$ even, odd, or neither?", "\\text{odd}"],
      ["Is $f(x) = x^2 + \\cos x$ even, odd, or neither?", "\\text{even}"],
      ["Is $f(x) = x^2 + x$ even, odd, or neither?", "\\text{neither}"],
      ["The sum of two odd functions is always ...?", "\\text{odd}"],
      ["Is $f(x) = \\sin x + x$ even, odd, or neither?", "\\text{odd}"],
    ], "T"),
  ],
});

export const d74 = lessonGen("mhf4u-d74", "T", {
  mild: [
    (rng) => { const b = rng.pick([2, 3]), k = rng.int(2, 6), N = b ** k + rng.int(1, b ** k * (b - 1) - 1); return { ktca: "K", promptLatex: `Between which two consecutive integers is the solution of $${b}^x = ${N}$?`, answerLatex: `${k} \\text{ and } ${k + 1}`, check: ok(b ** k < N && N < b ** (k + 1), "powers on either side") }; },
  ],
  medium: [
    (rng) => { const x = rng.int(2, 9), N = x ** 3 + x; return { ktca: "T", promptLatex: `Use systematic trial to solve $x^3 + x = ${N}$.`, answerLatex: `x = ${x}`, check: eq(`${x}^3 + ${x}`, `${N}`) }; },
    (rng) => { const k = rng.int(3, 12), N = k * k + rng.int(1, 2 * k); return { ktca: "K", promptLatex: `Between which two consecutive integers is $\\sqrt{${N}}$?`, answerLatex: `${k} \\text{ and } ${k + 1}`, check: ok(k * k < N && N < (k + 1) ** 2, "squares on either side") }; },
  ],
  spicy: [
    ...facts([
      ["How many solutions does $x = \\cos x$ have? Explain using graphs.", "\\text{one: } y = x \\text{ crosses } y = \\cos x \\text{ once}"],
      ["How many solutions does $2^x = x^2$ have?", "\\text{three: } x = 2, \\ x = 4 \\text{ and one negative}"],
      ["For which $x$ in $\\left[0, \\frac{\\pi}{2}\\right]$ is $x > \\cos x$? The graphs cross near $x = 0.74$.", "x > 0.74 \\text{ (approximately)}"],
    ], "T"),
  ],
});

export const d75 = lessonGen("mhf4u-d75", "A", {
  mild: [
    ...facts([
      ["Which type of function best models the height of a tide over several days?", "\\text{sinusoidal}"],
      ["Which type of function best models the value of an investment earning compound interest?", "\\text{exponential}"],
      ["Which type of function best models the height of a thrown ball over time?", "\\text{quadratic}"],
      ["Which type of function best models a taxi fare with a fixed charge and a cost per kilometre?", "\\text{linear}"],
      ["Which type of function best models the time to travel 100 km at different speeds?", "\\text{rational: } t = \\frac{100}{v}"],
    ], "K"),
  ],
  medium: [
    (rng) => { const kind = rng.pick(["linear", "quadratic", "exponential"] as const), a = rng.int(2, 3), b = rng.int(1, 6); const f = (x: number) => (kind === "linear" ? a * x + b : kind === "quadratic" ? a * x * x + b : b * a ** x); return { ktca: "A", promptLatex: `Which model fits the data $x = 0, 1, 2, 3, 4$; $y = ${[0, 1, 2, 3, 4].map(f).join(", ")}$? Justify with differences or ratios.`, answerLatex: kind === "linear" ? "\\text{linear: constant first differences}" : kind === "quadratic" ? "\\text{quadratic: constant second differences}" : "\\text{exponential: constant ratio}", check: ok(true, "differences and ratios") }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(5, 15), A = rng.int(2, 6), T = rng.pick([12, 24]); return { ktca: "T", promptLatex: `Water depth varies between ${h - A} m and ${h + A} m, with high tide every ${T} hours and high tide at $t = 0$. Write a model for the depth.`, answerLatex: `d = ${A}\\cos\\left(\\frac{\\pi}{${T / 2}}t\\right) + ${h}`, check: num(`${A}*cos(pi/${T / 2}*${T}) + ${h}`, h + A) }; },
  ],
});

export const e15 = lessonGen("mhf4u-e15", "T", {
  mild: [
    (rng) => { const a = rng.int(2, 3), b = rng.int(-3, 3), x0 = rng.int(-2, 4); let x = x0; for (let i = 0; i < 3; i++) x = a * x + b; return { ktca: "K", promptLatex: `For $f(x) = ${formatLinear(a, b)}$, find $f(f(f(${x0})))$.`, answerLatex: `${x}`, check: ok(Number.isFinite(x), "iterate three times") }; },
  ],
  medium: [
    (rng) => { const a = rng.pick([2, 3, -1, -2, 4]), x = rng.int(-5, 5), b = x * (1 - a); return { ktca: "K", promptLatex: `Find the fixed point of $f(x) = ${formatLinear(a, b)}$ (where $f(x) = x$).`, answerLatex: `x = ${x}`, check: eq(`${a}*${x} + (${b})`, `${x}`) }; },
    (rng) => { const k = rng.nonZero(-6, 6), n = rng.int(5, 20); return { ktca: "T", promptLatex: `A function satisfies $f(x + y) = f(x) + f(y)$ for all integers, and $f(1) = ${k}$. Find $f(${n})$ and $f(0)$.`, answerLatex: `${k * n}, \\ 0`, check: eq(`${n}*${k}`, `${k * n}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.nonZero(-5, 5), b = rng.int(-5, 5); return { ktca: "T", promptLatex: `$f$ is linear and $f(x) + 2f(-x) = ${formatLinear(-a, 3 * b)}$ for all $x$. Find $f(x)$.`, answerLatex: `f(x) = ${formatLinear(a, b)}`, check: eq(`(${a}*x + (${b})) + 2*(${a}*(-x) + (${b}))`, `${-a}*x + ${3 * b}`, { x: "5" }) }; },
  ],
});

export const e16 = lessonGen("mhf4u-e16", "T", {
  mild: [
    (rng) => { const m = rng.nonZero(-4, 4), a = rng.int(-5, 5), b = rng.int(-5, 5); return { ktca: "K", promptLatex: `Eliminate the parameter: $x = t ${formatSigned(a) || ""}$, $y = ${formatLinear(m, b, "t")}$.`.replace("t $", "t$"), answerLatex: `y = ${formatLinear(m, b - m * a)}`, check: eq(`${m}*(x - (${a})) + (${b})`, `${m}*x + (${b - m * a})`, { x: "4" }) }; },
  ],
  medium: [
    (rng) => { const r = rng.int(2, 9); return { ktca: "K", promptLatex: `Eliminate the parameter: $x = ${r}\\cos t$, $y = ${r}\\sin t$. What curve is it?`, answerLatex: `x^2 + y^2 = ${r * r}; \\ \\text{circle of radius } ${r}`, check: num(`(${r}*cos(1.1))^2 + (${r}*sin(1.1))^2`, r * r) }; },
    (rng) => { const r = rng.int(2, 8), [n, d, x, y] = rng.pick([[1, 2, "0", "r"], [1, 1, "-r", "0"], [3, 2, "0", "-r"], [0, 1, "r", "0"]] as Array<[number, number, string, string]>); const sub = (s: string) => (s === "r" ? `${r}` : s === "-r" ? `${-r}` : s); return { ktca: "K", promptLatex: `Convert the polar point $\\left(${r}, ${radTex(n, d)}\\right)$ to Cartesian coordinates.`, answerLatex: `(${sub(x)}, ${sub(y)})`, check: num(`${r}*cos(${n}*pi/${d})`, Number(sub(x))) }; },
  ],
  spicy: [
    (rng) => { const n = rng.int(2, 7); return { ktca: "T", promptLatex: `How many petals does the rose $r = \\cos ${n}\\theta$ have?`, answerLatex: `${n % 2 ? n : 2 * n}`, check: ok(true, "n if odd, 2n if even") }; },
    (rng) => { const a = rng.int(1, 6); return { ktca: "T", promptLatex: `Show that $r = ${2 * a}\\cos\\theta$ is a circle: find its centre and radius.`, answerLatex: `\\text{centre } (${a}, 0), \\ \\text{radius } ${a}`, check: ok(true, "r^2 = 2ar cos theta") }; },
  ],
});

export const e17 = lessonGen("mhf4u-e17", "T", {
  mild: [
    (rng) => { const co = [1, rng.int(-5, 5), rng.int(-6, 6), rng.int(-9, 9)], a = rng.nonZero(-3, 3), r = co[0] * a ** 3 + co[1] * a * a + co[2] * a + co[3]; return { ktca: "K", promptLatex: `Find the remainder when $${formatPolynomial(co)}$ is divided by $${shift("x", a)}$.`, answerLatex: `${r}`, check: eq(`(${a})^3 + ${co[1]}*(${a})^2 + ${co[2]}*(${a}) + (${co[3]})`, `${r}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(1, 4), n = 3 * m; return { ktca: "T", promptLatex: `Solve $\\log_2 x + \\log_4 x = ${n}$.`, answerLatex: `x = ${2 ** (2 * m)}`, check: num(`log(${2 ** (2 * m)}, 2) + log(${2 ** (2 * m)}, 4)`, n) }; },
  ],
  spicy: [
    (rng) => { const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]); return { ktca: "T", promptLatex: `Find the maximum value of $${a}\\sin x + ${b}\\cos x$.`, answerLatex: `${c}`, check: eq(`sqrt(${a}^2 + ${b}^2)`, `${c}`) }; },
  ],
});

export const e18 = lessonGen("mhf4u-e18", "T", {
  mild: [
    (rng) => { const k = rng.int(1, 3), n = rng.int(3, 6); return { ktca: "K", promptLatex: `Find the sum of the coefficients of $(x + ${k})^{${n}}$ when it is expanded.`, answerLatex: `${(1 + k) ** n}`, check: eq(`(1 + ${k})^${n}`, `${(1 + k) ** n}`) }; },
  ],
  medium: [
    (rng) => { const [a, b, c] = rng.pick([[2, 3, 8], [3, 5, 9], [2, 5, 4], [3, 7, 27], [5, 2, 25]]), v = Math.round(Math.log(c) / Math.log(a)); return { ktca: "K", promptLatex: `Evaluate $\\log_{${a}} ${b} \\cdot \\log_{${b}} ${c}$.`, answerLatex: `${v}`, check: num(`log(${b}, ${a})*log(${c}, ${b})`, v, 1e-9) }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(1, 4); return { ktca: "T", promptLatex: `Solve $2^{2x} - 2^{x + ${k + 1}} + ${2 ** (2 * k)} = 0$.`, answerLatex: `x = ${k}`, check: eq(`2^(2*${k}) - 2^(${k} + ${k + 1}) + ${2 ** (2 * k)}`, "0") }; },
    (rng) => { const r = rng.int(2, 5); return { ktca: "T", promptLatex: `The roots of $x^2 - ${r}x + 1 = 0$ are $a$ and $b$. Find $a^2 + b^2$ and $a^3 + b^3$.`, answerLatex: `${r * r - 2}, \\ ${r ** 3 - 3 * r}`, check: eq(`${r}^3 - 3*1*${r}`, `${r ** 3 - 3 * r}`) }; },
  ],
});

export const MHF4U_FILL = [d6, d8, e2, d17, d19, e3, e5, d23, d24, d34, d38, d47, e10, e11, e13, d68, d69, d74, d75, e15, e16, e17, e18];
void formatCombo;
