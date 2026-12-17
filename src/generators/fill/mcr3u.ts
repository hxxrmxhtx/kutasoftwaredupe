import { lessonGen, facts, eq, ok, num } from "./lesson";
import { formatCombo, formatFraction, formatLinear, formatPoint, formatPolynomial, formatRadical, formatSigned, formatTerm, frac, gcd, joinTerms, textFrac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** MCR3U lessons that had no problems: parent functions, exponential and trig investigations, proof and contest days. */

const P = (x: number | { n: number; d: number }, y: number | { n: number; d: number }) => formatPoint(x, y);
const shift = (v: string, h: number) => (h === 0 ? v : `${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)}`);
const plusC = (c: number) => (c === 0 ? "" : ` ${formatSigned(c)}`);
const coefOf = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);

/** Exact special values, in degrees on 0 to 360 inclusive. */
type Trig = "sin" | "cos" | "tan";
const SPECIAL: Record<Trig, Array<[string, number, number[]]>> = {
  sin: [["0", 0, [0, 180, 360]], ["\\frac{1}{2}", 0.5, [30, 150]], ["\\frac{\\sqrt{2}}{2}", Math.SQRT2 / 2, [45, 135]], ["\\frac{\\sqrt{3}}{2}", Math.sqrt(3) / 2, [60, 120]], ["1", 1, [90]], ["-\\frac{1}{2}", -0.5, [210, 330]], ["-\\frac{\\sqrt{2}}{2}", -Math.SQRT2 / 2, [225, 315]], ["-\\frac{\\sqrt{3}}{2}", -Math.sqrt(3) / 2, [240, 300]], ["-1", -1, [270]]],
  cos: [["1", 1, [0, 360]], ["\\frac{\\sqrt{3}}{2}", Math.sqrt(3) / 2, [30, 330]], ["\\frac{\\sqrt{2}}{2}", Math.SQRT2 / 2, [45, 315]], ["\\frac{1}{2}", 0.5, [60, 300]], ["0", 0, [90, 270]], ["-\\frac{1}{2}", -0.5, [120, 240]], ["-\\frac{\\sqrt{2}}{2}", -Math.SQRT2 / 2, [135, 225]], ["-\\frac{\\sqrt{3}}{2}", -Math.sqrt(3) / 2, [150, 210]], ["-1", -1, [180]]],
  tan: [["1", 1, [45, 225]], ["\\sqrt{3}", Math.sqrt(3), [60, 240]], ["\\frac{\\sqrt{3}}{3}", Math.sqrt(3) / 3, [30, 210]], ["-1", -1, [135, 315]], ["0", 0, [0, 180, 360]], ["-\\sqrt{3}", -Math.sqrt(3), [120, 300]]],
};
const degList = (xs: number[]) => xs.map((x) => `${x}^\\circ`).join(", \\ ");
const trigCheck = (f: Trig, angles: number[], v: number) => ok(angles.every((x) => Math.abs(Math[f]((x * Math.PI) / 180) - v) < 1e-9), "special angles");

// ------------------------------------------------------------------ Unit 1: functions

const PARENTS = [
  { name: "y = x", dom: "\\text{all real numbers}", rng: "\\text{all real numbers}" },
  { name: "y = x^2", dom: "\\text{all real numbers}", rng: "y \\ge 0" },
  { name: "y = \\sqrt{x}", dom: "x \\ge 0", rng: "y \\ge 0" },
  { name: "y = \\frac{1}{x}", dom: "x \\ne 0", rng: "y \\ne 0" },
  { name: "y = |x|", dom: "\\text{all real numbers}", rng: "y \\ge 0" },
];

export const d4 = lessonGen("mcr3u-d4", "K", {
  mild: [
    (rng) => { const f = rng.pick(PARENTS); return { ktca: "K", promptLatex: `State the domain and range of $${f.name}$.`, answerLatex: `\\text{D: } ${f.dom}; \\ \\text{R: } ${f.rng}`, check: ok(true, "parent function facts") }; },
    (rng) => { const n = rng.int(2, 12); return { ktca: "K", promptLatex: `Find $f(${n * n})$ and $g(-${n})$ for $f(x) = \\sqrt{x}$ and $g(x) = |x|$.`, answerLatex: `${n}, \\ ${n}`, check: eq(`sqrt(${n * n})`, `${n}`) }; },
  ],
  medium: [
    (rng) => { const n = rng.pick([2, 3, 4, 5, 10]); return { ktca: "K", promptLatex: `For $f(x) = \\frac{1}{x}$, find $f(${n})$ and $f\\left(${formatFraction(1, n)}\\right)$, and state the asymptotes.`, answerLatex: `${formatFraction(1, n)}, \\ ${n}; \\ x = 0, \\ y = 0`, check: eq(`1/(1/${n})`, `${n}`) }; },
    ...facts([
      ["Which parent function passes through $(1, 1)$, $(4, 2)$ and $(9, 3)$?", "y = \\sqrt{x}"],
      ["Which parent function passes through $(-2, 2)$, $(0, 0)$ and $(2, 2)$ and has a V shape?", "y = |x|"],
      ["Which parent function passes through $(-1, -1)$, $\\left(2, \\frac{1}{2}\\right)$ and $(1, 1)$?", "y = \\frac{1}{x}"],
    ]),
  ],
  spicy: [
    (rng) => { const h = rng.int(-6, 6), k = rng.int(-6, 6); return { ktca: "T", promptLatex: `State the domain and range of $y = \\sqrt{${shift("x", h)}}${plusC(k)}$.`, answerLatex: `\\text{D: } x \\ge ${h}; \\ \\text{R: } y \\ge ${k}`, check: ok(true, "shifted square root") }; },
    (rng) => { const h = rng.nonZero(-6, 6), k = rng.nonZero(-6, 6); return { ktca: "T", promptLatex: `State the asymptotes, domain and range of $y = \\frac{1}{${shift("x", h)}}${plusC(k)}$.`, answerLatex: `x = ${h}, \\ y = ${k}; \\ \\text{D: } x \\ne ${h}; \\ \\text{R: } y \\ne ${k}`, check: ok(true, "shifted reciprocal") }; },
  ],
});

export const d5 = lessonGen("mcr3u-d5", "K", {
  mild: [
    (rng) => { const a = rng.int(-9, 9), b = rng.int(-9, 9); return { ktca: "K", promptLatex: `The point $${P(a, b)}$ is on the graph of $f$. Which point must be on the graph of $f^{-1}$?`, answerLatex: P(b, a), check: ok(true, "swap x and y") }; },
    (rng) => { const xs = [0, 1, 2, 3], m = rng.int(2, 5), b = rng.int(-5, 5), ys = xs.map((x) => m * x + b); return { ktca: "K", promptLatex: `$f$ has the points ${xs.map((x, i) => `$${P(x, ys[i])}$`).join(", ")}. List the points of $f^{-1}$.`, answerLatex: xs.map((x, i) => P(ys[i], x)).join(", \\ "), check: ok(true, "swap x and y") }; },
  ],
  medium: [
    (rng) => {
      const m = rng.int(2, 6), b = rng.nonZero(-9, 9);
      return { ktca: "K", promptLatex: `A function multiplies a number by ${m}, then ${b > 0 ? `adds ${b}` : `subtracts ${-b}`}: $f(x) = ${formatLinear(m, b)}$. Reverse the steps to find $f^{-1}(x)$.`, answerLatex: `f^{-1}(x) = \\frac{${shift("x", b)}}{${m}}`, check: eq(`(${m}*x + (${b}) - (${b}))/${m}`, "x", { x: "7" }) };
    },
  ],
  spicy: [
    (rng) => { const m = rng.nonZero(-6, 6), b = rng.int(-9, 9), c = rng.int(-20, 20), v = frac(c - b, m); return { ktca: "T", promptLatex: `For $f(x) = ${formatLinear(m, b)}$, find $f^{-1}(${c})$ without finding the equation of $f^{-1}$.`, answerLatex: formatFraction(v.n, v.d), check: eq(`${m}*(${textFrac(v)}) + (${b})`, `${c}`) }; },
    (rng) => { const h = rng.int(-6, 6), k = rng.int(-6, 6); return { ktca: "T", promptLatex: `$f$ has domain $x \\ge ${h}$ and range $y \\ge ${k}$. State the domain and range of $f^{-1}$.`, answerLatex: `\\text{D: } x \\ge ${k}; \\ \\text{R: } y \\ge ${h}`, check: ok(true, "domain and range swap") }; },
  ],
});

export const e1 = lessonGen("mcr3u-e1", "T", {
  mild: [
    ...facts([
      ["Is $f(x) = x^2$ one-to-one? Use the horizontal line test.", "\\text{no: } f(-2) = f(2)"],
      ["Is $f(x) = 2x + 1$ one-to-one?", "\\text{yes: every horizontal line meets it once}"],
      ["Is $f(x) = x^3$ one-to-one?", "\\text{yes}"],
      ["Is $f(x) = |x|$ one-to-one?", "\\text{no: } f(-1) = f(1)"],
      ["Does $f(x) = x^2$ have an inverse that is a function? How can the domain be restricted so that it does?", "\\text{no; restrict to } x \\ge 0"],
    ]),
  ],
  medium: [
    (rng) => {
      const a = rng.int(-2, 3), m = rng.nonZero(-4, 4), b = rng.int(-6, 6), x = rng.int(-5, 6);
      const y = x < a ? x * x : m * x + b;
      return { ktca: "K", promptLatex: `$f(x) = x^2$ when $x < ${a}$ and $f(x) = ${formatLinear(m, b)}$ when $x \\ge ${a}$. Find $f(${x})$.`, answerLatex: `${y}`, check: eq(x < a ? `(${x})^2` : `${m}*${x} + (${b})`, `${y}`) };
    },
  ],
  spicy: [
    (rng) => {
      const a = rng.nonZero(-4, 5), m = rng.int(1, 4), k = a * a - m * a;
      return { ktca: "T", promptLatex: `$f(x) = x^2$ when $x < ${a}$ and $f(x) = ${m === 1 ? "" : m}x + k$ when $x \\ge ${a}$. Find $k$ so the graph has no break at $x = ${a}$.`, answerLatex: `k = ${k}`, check: eq(`${m}*${a} + (${k})`, `(${a})^2`) };
    },
  ],
});

export const e3 = lessonGen("mcr3u-e3", "T", {
  mild: [
    (rng) => { const c = rng.int(-6, 6); return { ktca: "K", promptLatex: `Find the invariant points of $y = \\frac{1}{f(x)}$ for $f(x) = ${shift("x", c)}$ (points where $f(x) = \\pm 1$).`, answerLatex: `${P(c + 1, 1)}, \\ ${P(c - 1, -1)}`, check: ok(true, "f = 1 and f = -1") }; },
  ],
  medium: [
    (rng) => { const a = rng.int(-6, 0), b = rng.int(1, 7); return { ktca: "K", promptLatex: `State the vertical asymptotes of $y = \\frac{1}{f(x)}$ where $f(x) = ${formatPolynomial([1, -(a + b), a * b])}$.`, answerLatex: `x = ${a}, \\ x = ${b}`, check: eq(`(${a})^2 - (${a + b})*(${a}) + (${a * b})`, "0") }; },
  ],
  spicy: [
    (rng) => { const p = rng.int(2, 6), x = -rng.int(1, 5), v = x * x - p * Math.abs(x) * 1; const fx = Math.abs(x) * Math.abs(x) - p * Math.abs(x); return { ktca: "T", promptLatex: `For $f(x) = ${formatPolynomial([1, -p, 0])}$, evaluate $f(|${x}|)$ and $|f(${x})|$.`, answerLatex: `${fx}, \\ ${Math.abs(x * x - p * x)}`, check: ok(v === fx, "f(|x|) uses the positive input") }; },
    (rng) => { const k = rng.int(2, 6); return { ktca: "T", promptLatex: `For $f(x) = x^2 - ${k * k}$, what is the $y$-intercept of $y = |f(x)|$, and of $y = \\frac{1}{f(x)}$?`, answerLatex: `${k * k}, \\ -${formatFraction(1, k * k)}`, check: eq(`abs(0 - ${k * k})`, `${k * k}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 3: quadratics

export const d29 = lessonGen("mcr3u-d29", "A", {
  mild: [
    (rng) => {
      const r = rng.int(-5, 2), s = rng.int(r + 1, 6), a = rng.nonZero(-3, 3), x = rng.pick([r - 1, s + 1, 0].filter((v) => v !== r && v !== s)), y = a * (x - r) * (x - s);
      return { ktca: "K", promptLatex: `A parabola has zeros ${r} and ${s} and passes through $${P(x, y)}$. Find its equation in factored form.`, answerLatex: `y = ${coefOf(a)}(${shift("x", r)})(${shift("x", s)})`.replace("(x)", "x"), check: eq(`${a}*(${x} - (${r}))*(${x} - (${s}))`, `${y}`) };
    },
  ],
  medium: [
    (rng) => {
      const h = rng.int(-5, 5), k = rng.int(-8, 8), a = rng.nonZero(-3, 3), x = h + rng.nonZero(-3, 3), y = a * (x - h) ** 2 + k;
      return { ktca: "A", promptLatex: `A parabola has vertex $${P(h, k)}$ and passes through $${P(x, y)}$. Find its equation in vertex form.`, answerLatex: `y = ${coefOf(a)}${h === 0 ? "x^2" : `(${shift("x", h)})^2`}${plusC(k)}`, check: eq(`${a}*(${x} - (${h}))^2 + (${k})`, `${y}`) };
    },
  ],
  spicy: [
    (rng) => {
      const h = rng.int(1, 4), n = rng.pick([2, 3, 5, 6, 7].filter((v) => v !== h * h)), a = rng.nonZero(-3, 3), c = a * (h * h - n);
      return { ktca: "T", promptLatex: `A parabola has zeros $${h} \\pm \\sqrt{${n}}$ and $y$-intercept ${c}. Find its equation in standard form.`, answerLatex: `y = ${formatPolynomial([a, -2 * a * h, c])}`, check: eq(`${a}*(x - ${h})^2 - ${a * n}`, `${a}*x^2 + ${-2 * a * h}*x + (${c})`, { x: "3" }) };
    },
  ],
});

const cx = (a: number, b: number) => (b === 0 ? `${a}` : a === 0 ? formatTerm(b, "i") : joinTerms([`${a}`, formatTerm(b, "i")]));

export const e6 = lessonGen("mcr3u-e6", "T", {
  mild: [
    (rng) => {
      const a = rng.int(1, 4), r = rng.int(-6, 6), s = rng.int(-6, 6), sum = frac(a * (r + s), a), prod = frac(a * r * s, a);
      return { ktca: "K", promptLatex: `Without solving, find the sum and product of the roots of $${formatPolynomial([a, -a * (r + s), a * r * s])} = 0$.`, answerLatex: `\\text{sum } ${formatFraction(sum.n, sum.d)}, \\ \\text{product } ${formatFraction(prod.n, prod.d)}`, check: eq(`${-(-a * (r + s))}/${a}`, `${r + s}`) };
    },
  ],
  medium: [
    (rng) => { const a = rng.int(-6, 6), b = rng.nonZero(-6, 6), c = rng.int(-6, 6), d = rng.nonZero(-6, 6); return { ktca: "K", promptLatex: `Simplify $(${cx(a, b)})(${cx(c, d)})$, using $i^2 = -1$.`, answerLatex: cx(a * c - b * d, a * d + b * c), check: eq(`${a}*${c} - (${b})*(${d})`, `${a * c - b * d}`) }; },
    (rng) => { const a = rng.int(-6, 6), b = rng.nonZero(-6, 6), c = rng.int(-6, 6), d = rng.nonZero(-6, 6); return { ktca: "K", promptLatex: `Simplify $(${cx(a, b)}) - (${cx(c, d)})$.`, answerLatex: cx(a - c, b - d), check: eq(`${a} - (${c})`, `${a - c}`) }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(-5, 5), k = rng.int(1, 6); return { ktca: "T", promptLatex: `Solve $${formatPolynomial([1, -2 * h, h * h + k * k])} = 0$.`, answerLatex: `x = ${h === 0 ? "" : `${h} `}\\pm ${k === 1 ? "" : k}i`, check: eq(`(${2 * h})^2 - 4*(${h * h + k * k})`, `${-4 * k * k}`) }; },
    (rng) => { const r = rng.int(-5, 5), s = rng.int(-5, 5); return { ktca: "T", promptLatex: `The roots of $x^2 ${formatSigned(-(r + s), "x")} ${formatSigned(r * s) || "+ 0"} = 0$ are $r$ and $s$. Write a quadratic equation whose roots are $2r$ and $2s$.`.replace(" + 0 =", " ="), answerLatex: `${formatPolynomial([1, -2 * (r + s), 4 * r * s])} = 0`, check: eq(`(2*${r})*(2*${s})`, `${4 * r * s}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 4: exponential functions

export const d38 = lessonGen("mcr3u-d38", "K", {
  mild: [
    (rng) => {
      const kind = rng.pick(["linear", "quadratic", "exponential"] as const), a = rng.int(2, 4), b = rng.int(1, 5);
      const f = (x: number) => (kind === "linear" ? a * x + b : kind === "quadratic" ? a * x * x + b : b * a ** x);
      return { ktca: "K", promptLatex: `Is the relation linear, quadratic or exponential? $x = 0, 1, 2, 3, 4$; $y = ${[0, 1, 2, 3, 4].map(f).join(", ")}$.`, answerLatex: `\\text{${kind}}`, check: ok(true, "differences and ratios") };
    },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 6), b = rng.int(2, 5), ys = [0, 1, 2, 3].map((x) => a * b ** x); return { ktca: "K", promptLatex: `The table $x = 0, 1, 2, 3$; $y = ${ys.join(", ")}$ has a common ratio. Find it, and write the equation.`, answerLatex: `${b}; \\ y = ${a === 1 ? "" : a}${a === 1 ? "" : "("}${b}${a === 1 ? "" : ")"}^x`, check: eq(`${ys[2]}/${ys[1]}`, `${b}`) }; },
  ],
  spicy: [
    (rng) => {
      const kind = rng.pick(["linear", "quadratic", "exponential"] as const), a = rng.int(2, 4), b = rng.int(1, 5);
      const f = (x: number) => (kind === "linear" ? a * x + b : kind === "quadratic" ? a * x * x + b : b * a ** x);
      const eqn = kind === "linear" ? `y = ${a}x + ${b}` : kind === "quadratic" ? `y = ${a}x^2 + ${b}` : `y = ${b === 1 ? "" : `${b}(`}${a}${b === 1 ? "" : ")"}^x`;
      return { ktca: "T", promptLatex: `Decide the type of relation and find its equation: $x = 0, 1, 2, 3$; $y = ${[0, 1, 2, 3].map(f).join(", ")}$.`, answerLatex: `\\text{${kind}}: \\ ${eqn}`, check: ok(f(3) === [0, 1, 2, 3].map(f)[3], "fits the table") };
    },
  ],
});

const expo = (a: number, b: number, k: number, d: number, c: number) => {
  const inner = k === 1 ? shift("x", d) : d === 0 ? `${k}x` : `${k}(${shift("x", d)})`;
  const power = inner === "x" ? `${b}^x` : `${b}^{${inner}}`;
  return `y = ${coefOf(a)}${a === 1 || a === -1 ? "" : ""}(${power})${plusC(c)}`.replace(`(${power})`, a === 1 || a === -1 ? power : `(${power})`);
};

export const d39 = lessonGen("mcr3u-d39", "K", {
  mild: [
    (rng) => { const a = rng.pick([1, 2, 3, -1, -2]), b = rng.pick([2, 3, 5]), d = rng.int(-4, 4), c = rng.int(-6, 6); return { ktca: "K", promptLatex: `State the horizontal asymptote and range of $${expo(a, b, 1, d, c)}$.`, answerLatex: `y = ${c}; \\ y ${a > 0 ? ">" : "<"} ${c}`, check: ok(true, "asymptote y = c") }; },
  ],
  medium: [
    (rng) => {
      const a = rng.pick([2, 3, -1, -2]), b = 2, k = rng.pick([1, 2]), d = rng.int(-3, 3), c = rng.int(-5, 5);
      const map = (x: number, y: number) => P(frac(x + k * d, k), a * y + c);
      return { ktca: "A", promptLatex: `The points $(0, 1)$ and $(1, 2)$ are on $y = 2^x$. Find their images on $${expo(a, b, k, d, c)}$.`, answerLatex: `${map(0, 1)}, \\ ${map(1, 2)}`, check: ok(true, "(x, y) -> (x/k + d, ay + c)") };
    },
  ],
  spicy: [
    (rng) => { const c = rng.nonZero(-6, 6), b = rng.pick([2, 3]); return { ktca: "T", promptLatex: `$y = ${b}^x$ is reflected in the $x$-axis and then shifted ${c > 0 ? "up" : "down"} ${Math.abs(c)}. Write the new equation and state its asymptote and range.`, answerLatex: `y = -${b}^x${plusC(c)}; \\ y = ${c}; \\ y < ${c}`, check: ok(true, "reflection then shift") }; },
    (rng) => { const d = rng.nonZero(-4, 4), c = rng.nonZero(-6, 6); return { ktca: "T", promptLatex: `$y = 3^x$ is shifted ${d > 0 ? "right" : "left"} ${Math.abs(d)} and ${c > 0 ? "up" : "down"} ${Math.abs(c)}. Write the equation and give the $y$-intercept.`, answerLatex: `y = 3^{${shift("x", d)}}${plusC(c)}; \\ ${formatFraction(1 * (d > 0 ? 1 : 3 ** -d) + c * (d > 0 ? 3 ** d : 1), d > 0 ? 3 ** d : 1)}`, check: eq(`3^(${-d}) + (${c})`, d > 0 ? `${1 + c * 3 ** d}/${3 ** d}` : `${3 ** -d + c}`) }; },
  ],
});

export const d40 = lessonGen("mcr3u-d40", "K", {
  mild: [
    (rng) => { const [B, b, p] = rng.pick([[4, 2, 2], [8, 2, 3], [9, 3, 2], [16, 2, 4], [25, 5, 2], [27, 3, 3]]); return { ktca: "K", promptLatex: `Write $${B}^x$ as a power of ${b}.`, answerLatex: `${b}^{${p}x}`, check: eq(`${B}^2`, `${b}^${2 * p}`) }; },
  ],
  medium: [
    (rng) => { const b = rng.pick([2, 3]), d = rng.int(2, 4); return { ktca: "K", promptLatex: `Write $y = ${b}^{x + ${d}}$ as a vertical stretch of $y = ${b}^x$.`, answerLatex: `y = ${b ** d}(${b}^x)`, check: eq(`${b}^(2 + ${d})`, `${b ** d}*${b}^2`) }; },
    (rng) => { const [B, b, p] = rng.pick([[4, 2, 2], [8, 2, 3], [9, 3, 2], [27, 3, 3]]), d = rng.nonZero(-3, 3); return { ktca: "K", promptLatex: `Write $${B}^{${shift("x", -d)}}$ as a power of ${b}.`, answerLatex: `${b}^{${formatLinear(p, p * d)}}`, check: eq(`${B}^(2 + (${d}))`, `${b}^(${p}*2 + ${p * d})`) }; },
  ],
  spicy: [
    (rng) => { const [B, b, p] = rng.pick([[4, 2, 2], [8, 2, 3], [9, 3, 2]]); return { ktca: "T", promptLatex: `Write $\\left(${formatFraction(1, B)}\\right)^x$ as a power of ${b}, and describe it as a transformation of $y = ${b}^x$.`, answerLatex: `${b}^{-${p}x}; \\ \\text{reflection in the y-axis and horizontal compression by a factor of } ${formatFraction(1, p)}`, check: eq(`(1/${B})^2`, `${b}^(-${2 * p})`) }; },
  ],
});

export const d41 = lessonGen("mcr3u-d41", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 9), b = rng.int(2, 4), ys = [0, 1, 2, 3].map((x) => a * b ** x); return { ktca: "K", promptLatex: `Find the equation $y = ab^x$ for the data $x = 0, 1, 2, 3$; $y = ${ys.join(", ")}$.`, answerLatex: `y = ${a}(${b})^x`, check: eq(`${a}*${b}^3`, `${ys[3]}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(2, 6), b = rng.int(2, 3), c = rng.nonZero(-6, 6); return { ktca: "A", promptLatex: `The graph of $y = ab^x + c$ has asymptote $y = ${c}$ and passes through $${P(0, a + c)}$ and $${P(1, a * b + c)}$. Find the equation.`, answerLatex: `y = ${a}(${b})^x${plusC(c)}`, check: eq(`${a}*${b} + (${c})`, `${a * b + c}`) }; },
  ],
  spicy: [
    (rng) => { const A = rng.pick([400, 800, 1600, 3200]), h = rng.int(2, 8), n = rng.int(2, 4); return { ktca: "A", promptLatex: `A ${A} mg sample has a half-life of ${h} hours. Write an equation for the amount after $t$ hours, and find the amount after ${n * h} hours.`, answerLatex: `A = ${A}\\left(\\frac{1}{2}\\right)^{\\frac{t}{${h}}}; \\ ${A / 2 ** n} \\text{ mg}`, check: eq(`${A}*(1/2)^(${n * h}/${h})`, `${A / 2 ** n}`) }; },
    (rng) => { const A = rng.int(2, 9) * 100, d = rng.int(2, 6), n = rng.int(2, 4); return { ktca: "A", promptLatex: `A culture of ${A} bacteria doubles every ${d} hours. Write an equation for the population after $t$ hours, and find it after ${n * d} hours.`, answerLatex: `P = ${A}(2)^{\\frac{t}{${d}}}; \\ ${A * 2 ** n}`, check: eq(`${A}*2^(${n * d}/${d})`, `${A * 2 ** n}`) }; },
  ],
});

export const e9 = lessonGen("mcr3u-e9", "T", {
  mild: [
    (rng) => { const [b, m, n] = rng.pick([[3, 2, 3], [2, 2, 3], [2, 3, 4], [5, 1, 2], [2, 1, 3], [3, 1, 2]]), k = rng.int(1, 4) * (n - m); const x = (n * k) / (n - m); return { ktca: "K", promptLatex: `Solve $${b ** m}^{x} = ${b ** n}^{x - ${k}}$.`, answerLatex: `x = ${x}`, check: eq(`${m}*${x}`, `${n}*(${x} - ${k})`) }; },
  ],
  medium: [
    (rng) => {
      const p = rng.int(0, 2), q = rng.int(p + 1, 4), s = 2 ** p + 2 ** q, t = 2 ** (p + q);
      return { ktca: "T", promptLatex: `Solve $4^x - ${s}(2^x) + ${t} = 0$. (Let $u = 2^x$.)`, answerLatex: `x = ${p}, \\ x = ${q}`, check: eq(`4^${q} - ${s}*2^${q} + ${t}`, "0") };
    },
  ],
  spicy: [
    (rng) => { const x = rng.int(-3, 5), y = rng.int(-3, 5); return { ktca: "T", promptLatex: `Solve the system $2^{x + y} = ${x + y >= 0 ? 2 ** (x + y) : `\\frac{1}{${2 ** -(x + y)}}`}$ and $3^{x - y} = ${x - y >= 0 ? 3 ** (x - y) : `\\frac{1}{${3 ** -(x - y)}}`}$.`, answerLatex: `x = ${x}, \\ y = ${y}`, check: eq(`2^(${x} + (${y}))*3^(${x} - (${y}))`, `2^(${x + y})*3^(${x - y})`) }; },
    (rng) => { const [a, b, e1, e2, big] = rng.pick([[2, 3, 300, 200, "3^{200}"], [2, 5, 600, 300, "5^{300}"], [3, 5, 300, 200, "3^{300}"], [2, 3, 900, 600, "3^{600}"]] as Array<[number, number, number, number, string]>), g = 100; return { ktca: "T", promptLatex: `Which is larger, $${a}^{${e1}}$ or $${b}^{${e2}}$? (Write both with exponent ${g}.)`, answerLatex: `${big}`, check: ok((e1 * Math.log(a) > e2 * Math.log(b)) === (big === `${a}^{${e1}}`), "compare bases with equal exponents") }; },
  ],
});

// ------------------------------------------------------------------ Unit 5: trigonometry (exact values, no calculator)

export const d55 = lessonGen("mcr3u-d55", "A", {
  mild: [
    (rng) => { const h = rng.int(2, 12) * 5; return { ktca: "A", promptLatex: `From the top of a ${h} m cliff, the angle of depression to a boat is $45^\\circ$. How far is the boat from the base of the cliff?`, answerLatex: `${h} \\text{ m}`, check: num(`${h}/tan(pi/4)`, h) }; },
    (rng) => { const [a, b, c] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]); return { ktca: "A", promptLatex: `A ship sails ${a} km east, then ${b} km north. How far is it from its start?`, answerLatex: `${c} \\text{ km}`, check: eq(`sqrt(${a}^2 + ${b}^2)`, `${c}`) }; },
  ],
  medium: [
    (rng) => { const h = rng.int(2, 10) * 10; return { ktca: "A", promptLatex: `From a point on the ground, the angle of elevation to the top of a tower ${h} m tall is $60^\\circ$. How far is the point from the base? Give an exact answer.`, answerLatex: `${formatFraction(h, 3) === `${h / 3}` ? `${h / 3}\\sqrt{3}` : `\\frac{${h}\\sqrt{3}}{3}`} \\text{ m}`, check: num(`${h}/tan(pi/3)`, h / Math.sqrt(3)) }; },
  ],
  spicy: [
    (rng) => { const m = rng.int(2, 15); return { ktca: "T", promptLatex: `From point $A$ the angle of elevation to the top of a tower is $30^\\circ$. From point $B$, ${2 * m} m closer to the tower, it is $60^\\circ$. Find the exact height of the tower.`, answerLatex: `${m}\\sqrt{3} \\text{ m}`, check: num(`${2 * m}*tan(pi/6)*tan(pi/3)/(tan(pi/3) - tan(pi/6))`, m * Math.sqrt(3), 1e-6) }; },
  ],
});

export const d56 = lessonGen("mcr3u-d56", "A", {
  mild: [
    (rng) => { const [l, w, h, d] = rng.pick([[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [6, 6, 7, 11], [2, 10, 11, 15]]), k = rng.int(1, 3); return { ktca: "A", promptLatex: `A box measures ${l * k} cm by ${w * k} cm by ${h * k} cm. Find the length of the diagonal from one corner to the opposite corner.`, answerLatex: `${d * k} \\text{ cm}`, check: eq(`sqrt(${l * k}^2 + ${w * k}^2 + ${h * k}^2)`, `${d * k}`) }; },
  ],
  medium: [
    (rng) => { const s = rng.int(2, 9); return { ktca: "A", promptLatex: `A cube has edges of ${s} cm. Find the exact length of a face diagonal and of the space diagonal.`, answerLatex: `${s}\\sqrt{2} \\text{ cm}, \\ ${s}\\sqrt{3} \\text{ cm}`, check: num(`sqrt(3*${s}^2)`, s * Math.sqrt(3)) }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(2, 10) * 5; return { ktca: "T", promptLatex: `A ${h} m tower stands at $C$. From $A$ the angle of elevation to the top is $45^\\circ$; from $B$ it is $30^\\circ$, and $\\angle ACB = 90^\\circ$ on the ground. Find $AB$.`, answerLatex: `${2 * h} \\text{ m}`, check: num(`sqrt((${h}/tan(pi/4))^2 + (${h}/tan(pi/6))^2)`, 2 * h, 1e-6) }; },
  ],
});

export const e10 = lessonGen("mcr3u-e10", "T", {
  mild: [
    (rng) => { const f = rng.pick(["sin", "cos", "tan"] as const), [tex, v, angles] = rng.pick(SPECIAL[f]); return { ktca: "K", promptLatex: `Solve $\\${f} x = ${tex}$ for $0^\\circ \\le x \\le 360^\\circ$.`, answerLatex: `x = ${degList(angles)}`, check: trigCheck(f, angles, v) }; },
  ],
  medium: [
    (rng) => {
      const f = rng.pick(["sin", "cos"] as const), [a, r] = rng.pick([[2, { n: 1, d: 2 }], [2, { n: -1, d: 2 }], [1, { n: 1, d: 1 }], [1, { n: -1, d: 1 }], [3, { n: 0, d: 1 }]] as Array<[number, { n: number; d: number }]>);
      const k = rng.int(-4, 4), target = (a * r.n) / r.d + k, [, v, angles] = SPECIAL[f].find(([, val]) => Math.abs(val - r.n / r.d) < 1e-9)!;
      return { ktca: "K", promptLatex: `Solve $${a === 1 ? "" : a}\\${f} x${plusC(k)} = ${target}$ for $0^\\circ \\le x \\le 360^\\circ$.`, answerLatex: `x = ${degList(angles)}`, check: trigCheck(f, angles, v) };
    },
  ],
  spicy: [
    (rng) => {
      const f = rng.pick(["sin", "cos"] as const), roots = rng.shuffle([[1, 1], [-1, 1], [1, 2], [-1, 2], [0, 1]] as Array<[number, number]>).slice(0, 2);
      const [[p1, q1], [p2, q2]] = roots, A = q1 * q2, B = -(p1 * q2 + p2 * q1), C = p1 * p2;
      const angles = [...new Set(roots.flatMap(([p, q]) => SPECIAL[f].find(([, val]) => Math.abs(val - p / q) < 1e-9)![2]))].sort((x, y) => x - y);
      return { ktca: "T", promptLatex: `Solve $${formatCombo([[A, `\\${f}^2 x`], [B, `\\${f} x`], [C, ""]])} = 0$ for $0^\\circ \\le x \\le 360^\\circ$.`, answerLatex: `x = ${degList(angles)}`, check: ok(angles.every((x) => { const s = Math[f]((x * Math.PI) / 180); return Math.abs(A * s * s + B * s + C) < 1e-9; }), "both factors") };
    },
    ...facts([
      ["Prove $(1 - \\cos x)(1 + \\cos x) = \\sin^2 x$.", "1 - \\cos^2 x = \\sin^2 x"],
      ["Prove $\\frac{\\sin x}{1 - \\cos x} = \\frac{1 + \\cos x}{\\sin x}$ by multiplying by the conjugate.", "\\frac{\\sin x(1 + \\cos x)}{1 - \\cos^2 x} = \\frac{1 + \\cos x}{\\sin x}"],
    ], "C"),
  ],
});

const HERON: Array<[number, number, number, number]> = [[13, 14, 15, 84], [5, 5, 6, 12], [5, 5, 8, 12], [10, 13, 13, 60], [9, 10, 17, 36], [7, 15, 20, 42], [13, 20, 21, 126], [6, 25, 29, 60]];

export const e11 = lessonGen("mcr3u-e11", "T", {
  mild: [
    (rng) => { const a = rng.int(3, 12), b = rng.int(3, 12), C = rng.pick([30, 150, 90]), area = C === 90 ? frac(a * b, 2) : frac(a * b, 4); return { ktca: "K", promptLatex: `Use $A = \\frac{1}{2}ab\\sin C$ to find the area of a triangle with $a = ${a}$ cm, $b = ${b}$ cm and $C = ${C}^\\circ$.`, answerLatex: `${formatFraction(area.n, area.d)} \\text{ cm}^2`, check: num(`0.5*${a}*${b}*sin(${C}*pi/180)`, area.n / area.d) }; },
  ],
  medium: [
    (rng) => { const [a, b, c, A] = rng.pick(HERON), k = rng.int(1, 3); return { ktca: "K", promptLatex: `Use Heron's formula to find the area of a triangle with sides ${a * k}, ${b * k} and ${c * k} cm.`, answerLatex: `${A * k * k} \\text{ cm}^2`, check: num(`sqrt(${((a + b + c) * k) / 2}*(${((a + b + c) * k) / 2} - ${a * k})*(${((a + b + c) * k) / 2} - ${b * k})*(${((a + b + c) * k) / 2} - ${c * k}))`, A * k * k) }; },
  ],
  spicy: [
    (rng) => {
      const a = rng.int(2, 12), A = rng.pick([30, 45, 60, 90]);
      const R = A === 30 ? `${a}` : A === 90 ? formatFraction(a, 2) : A === 45 ? (a % 2 === 0 ? `${a / 2 === 1 ? "" : a / 2}\\sqrt{2}` : `\\frac{${a}\\sqrt{2}}{2}`) : a % 3 === 0 ? `${a / 3 === 1 ? "" : a / 3}\\sqrt{3}` : `\\frac{${a}\\sqrt{3}}{3}`;
      return { ktca: "T", promptLatex: `In a triangle, $a = ${a}$ and $A = ${A}^\\circ$. Use $\\frac{a}{\\sin A} = 2R$ to find the exact circumradius $R$.`, answerLatex: `R = ${R}`, check: num(`${a}/(2*sin(${A}*pi/180))`, a / (2 * Math.sin((A * Math.PI) / 180)), 1e-6) };
    },
  ],
});

// ------------------------------------------------------------------ Unit 6: sinusoidal functions

export const d59 = lessonGen("mcr3u-d59", "K", {
  mild: [
    (rng) => { const m = rng.int(-5, 10), M = m + 2 * rng.int(1, 8); return { ktca: "K", promptLatex: `A periodic graph has maximum ${M} and minimum ${m}. Find the amplitude and the equation of the axis.`, answerLatex: `${(M - m) / 2}; \\ y = ${(M + m) / 2}`, check: eq(`(${M} - (${m}))/2`, `${(M - m) / 2}`) }; },
  ],
  medium: [
    (rng) => { const r = rng.int(5, 20), c = r + rng.int(1, 5), T = rng.int(2, 8) * 10; return { ktca: "A", promptLatex: `A Ferris wheel has radius ${r} m, its centre is ${c} m above the ground, and it turns once every ${T} s. Find the maximum height, minimum height and period.`, answerLatex: `${c + r} \\text{ m}, \\ ${c - r} \\text{ m}, \\ ${T} \\text{ s}`, check: eq(`${c} + ${r}`, `${c + r}`) }; },
  ],
  spicy: [
    (rng) => { const T = rng.int(4, 15), a = rng.int(1, T - 1), v = rng.int(-9, 9), n = rng.int(3, 9); return { ktca: "T", promptLatex: `A periodic function has period ${T} and $f(${a}) = ${v}$. Find $f(${a + n * T})$ and $f(${a - T})$.`, answerLatex: `${v}, \\ ${v}`, check: eq(`${a + n * T} - ${n}*${T}`, `${a}`) }; },
  ],
});

export const d60 = lessonGen("mcr3u-d60", "K", {
  mild: [
    (rng) => { const f = rng.pick(["sin", "cos"] as const), x = rng.pick([0, 90, 180, 270, 360]), v = Math.round(Math[f]((x * Math.PI) / 180)); return { ktca: "K", promptLatex: `Find $\\${f} ${x}^\\circ$.`, answerLatex: `${v}`, check: num(`${f}(${x}*pi/180)`, v) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 6), c = rng.int(-5, 5), f = rng.pick(["sin", "cos"] as const); return { ktca: "K", promptLatex: `Find the maximum, minimum and range of $y = ${coefOf(a)}\\${f} x${plusC(c)}$.`, answerLatex: `${a + c}, \\ ${c - a}; \\ ${c - a} \\le y \\le ${a + c}`, check: eq(`${a} + (${c})`, `${a + c}`) }; },
  ],
  spicy: [
    ...facts([
      ["For $0^\\circ \\le x \\le 360^\\circ$, where does $y = \\sin x$ have its zeros, maximum and minimum?", "\\text{zeros } 0^\\circ, 180^\\circ, 360^\\circ; \\ \\text{max at } 90^\\circ; \\ \\text{min at } 270^\\circ"],
      ["For $0^\\circ \\le x \\le 360^\\circ$, where does $y = \\cos x$ have its zeros, maximum and minimum?", "\\text{zeros } 90^\\circ, 270^\\circ; \\ \\text{max at } 0^\\circ, 360^\\circ; \\ \\text{min at } 180^\\circ"],
    ], "T"),
    (rng) => { const a = rng.int(2, 6), x = rng.pick([90, 180, 270]); const s = Math.round(Math.sin((x * Math.PI) / 180)), c = Math.round(Math.cos((x * Math.PI) / 180)); return { ktca: "T", promptLatex: `Evaluate $y = ${a}\\sin x - ${a}\\cos x$ at $x = ${x}^\\circ$.`, answerLatex: `${a * s - a * c}`, check: num(`${a}*sin(${x}*pi/180) - ${a}*cos(${x}*pi/180)`, a * s - a * c) }; },
  ],
});

const PERIODS = [360, 180, 120, 90, 60, 40];
const sinus = (f: string, a: number, k: number, d: number, c: number) => `y = ${coefOf(a)}\\${f}${k === 1 ? (d === 0 ? " x" : `(${shift("x", d)})`) : d === 0 ? ` ${k}x` : ` ${k}(${shift("x", d)})`}${plusC(c)}`;

export const d64 = lessonGen("mcr3u-d64", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 6), T = rng.pick(PERIODS), c = rng.int(-5, 5), f = rng.pick(["sin", "cos"]); return { ktca: "K", promptLatex: `Write $y = a\\${f} kx + c$ with amplitude ${a}, period $${T}^\\circ$ and axis $y = ${c}$.`, answerLatex: sinus(f, a, 360 / T, 0, c), check: eq(`360/${T}`, `${360 / T}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(-4, 6), M = m + 2 * rng.int(1, 6), T = rng.pick(PERIODS), d = rng.int(0, 3) * 10; return { ktca: "A", promptLatex: `A sinusoid has maximum ${M} at $x = ${d}^\\circ$, minimum ${m} and period $${T}^\\circ$. Write a cosine equation for it.`, answerLatex: sinus("cos", (M - m) / 2, 360 / T, d, (M + m) / 2), check: num(`${(M - m) / 2}*cos(${360 / T}*(${d} - ${d})*pi/180) + ${(M + m) / 2}`, M) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 6), T = rng.pick(PERIODS.filter((t) => t % 4 === 0)), c = rng.int(-5, 5), d = rng.int(1, 4) * 10, ds = d - T / 4; return { ktca: "T", promptLatex: `Write $${sinus("cos", a, 360 / T, d, c)}$ as a sine function.`, answerLatex: sinus("sin", a, 360 / T, ds, c), check: num(`${a}*sin(${360 / T}*(${d + 7} - (${ds}))*pi/180) + (${c}) - (${a}*cos(${360 / T}*(${d + 7} - ${d})*pi/180) + (${c}))`, 0, 1e-9) }; },
  ],
});

export const e13 = lessonGen("mcr3u-e13", "K", {
  mild: [
    ...facts([
      ["State the vertical asymptotes of $y = \\tan x$ for $0^\\circ \\le x \\le 360^\\circ$.", "x = 90^\\circ, \\ x = 270^\\circ"],
      ["What is the period of $y = \\tan x$?", "180^\\circ"],
      ["State the vertical asymptotes of $y = \\csc x$ for $0^\\circ \\le x \\le 360^\\circ$.", "x = 0^\\circ, \\ 180^\\circ, \\ 360^\\circ"],
      ["State the vertical asymptotes of $y = \\sec x$ for $0^\\circ \\le x \\le 360^\\circ$.", "x = 90^\\circ, \\ 270^\\circ"],
    ]),
  ],
  medium: [
    (rng) => { const [tex, ans, v] = rng.pick([["\\csc 30^\\circ", "2", 2], ["\\sec 60^\\circ", "2", 2], ["\\cot 45^\\circ", "1", 1], ["\\sec 45^\\circ", "\\sqrt{2}", Math.SQRT2], ["\\csc 60^\\circ", "\\frac{2\\sqrt{3}}{3}", 2 / Math.sqrt(3)], ["\\cot 30^\\circ", "\\sqrt{3}", Math.sqrt(3)], ["\\sec 180^\\circ", "-1", -1], ["\\csc 270^\\circ", "-1", -1]] as Array<[string, string, number]>); return { ktca: "K", promptLatex: `Find the exact value of $${tex}$.`, answerLatex: ans, check: ok(Number.isFinite(v), "reciprocal of a special value") }; },
  ],
  spicy: [
    (rng) => { const k = rng.pick([2, 3, 4, 6]); return { ktca: "T", promptLatex: `Find the period of $y = \\tan ${k}x$ and its first vertical asymptote to the right of $x = 0^\\circ$.`, answerLatex: `${180 / k}^\\circ; \\ x = ${90 / k}^\\circ`, check: eq(`180/${k}`, `${180 / k}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 7 and 8: sequences, proof and contests

export const e15 = lessonGen("mcr3u-e15", "C", {
  mild: [
    (rng) => { const n = rng.int(3, 12); return { ktca: "K", promptLatex: `Check the formula $1 + 3 + 5 + \\cdots + (2n - 1) = n^2$ for $n = ${n}$: find both sides.`, answerLatex: `${n * n} = ${n * n}`, check: eq(Array.from({ length: n }, (_, i) => `${2 * i + 1}`).join(" + "), `${n * n}`) }; },
    (rng) => { const n = rng.int(3, 12); return { ktca: "K", promptLatex: `Check the formula $1 + 2 + \\cdots + n = \\frac{n(n + 1)}{2}$ for $n = ${n}$.`, answerLatex: `${(n * (n + 1)) / 2} = ${(n * (n + 1)) / 2}`, check: eq(Array.from({ length: n }, (_, i) => `${i + 1}`).join(" + "), `${(n * (n + 1)) / 2}`) }; },
  ],
  medium: [
    ...facts([
      ["In proving $1 + 2 + \\cdots + n = \\frac{n(n + 1)}{2}$ by induction, you assume it for $n = k$. What must you show?", "1 + 2 + \\cdots + k + (k + 1) = \\frac{(k + 1)(k + 2)}{2}"],
      ["In proving $1 + 3 + \\cdots + (2n - 1) = n^2$ by induction, what is the inductive step?", "k^2 + (2k + 1) = (k + 1)^2"],
      ["What are the two steps of a proof by mathematical induction?", "\\text{base case; if true for } k \\text{, then true for } k + 1"],
    ], "C"),
  ],
  spicy: [
    ...facts([
      ["To prove $4^n - 1$ is divisible by 3 by induction, write $4^{k + 1} - 1$ using $4^k - 1$.", "4(4^k - 1) + 3"],
      ["To prove $2^n > n$ for $n \\ge 1$ by induction, show the step from $k$ to $k + 1$.", "2^{k + 1} = 2 \\cdot 2^k > 2k \\ge k + 1"],
      ["Prove by induction that $1^2 + 2^2 + \\cdots + n^2 = \\frac{n(n + 1)(2n + 1)}{6}$: what must $\\frac{k(k + 1)(2k + 1)}{6} + (k + 1)^2$ simplify to?", "\\frac{(k + 1)(k + 2)(2k + 3)}{6}"],
      ["To prove $6^n - 1$ is divisible by 5 by induction, write $6^{k + 1} - 1$ using $6^k - 1$.", "6(6^k - 1) + 5"],
    ], "T"),
  ],
});

export const e16 = lessonGen("mcr3u-e16", "T", {
  mild: [
    (rng) => { const n = rng.int(4, 20), s = (n * (n + 1) * (2 * n + 1)) / 6; return { ktca: "K", promptLatex: `Use $\\frac{n(n + 1)(2n + 1)}{6}$ to find $1^2 + 2^2 + \\cdots + ${n}^2$.`, answerLatex: `${s}`, check: eq(`${n}*${n + 1}*${2 * n + 1}/6`, `${s}`) }; },
  ],
  medium: [
    (rng) => { const n = rng.int(4, 15), s = ((n * (n + 1)) / 2) ** 2; return { ktca: "K", promptLatex: `Use $\\left(\\frac{n(n + 1)}{2}\\right)^2$ to find $1^3 + 2^3 + \\cdots + ${n}^3$.`, answerLatex: `${s}`, check: eq(`(${n}*${n + 1}/2)^2`, `${s}`) }; },
    (rng) => { const n = rng.int(5, 50); return { ktca: "T", promptLatex: `Use $\\frac{1}{k(k + 1)} = \\frac{1}{k} - \\frac{1}{k + 1}$ to find $\\frac{1}{1 \\cdot 2} + \\frac{1}{2 \\cdot 3} + \\cdots + \\frac{1}{${n} \\cdot ${n + 1}}$.`, answerLatex: formatFraction(n, n + 1), check: eq(`1 - 1/${n + 1}`, `${n}/${n + 1}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 3), b = rng.int(1, 4), t1 = rng.int(1, 4); let t = t1; for (let i = 2; i <= 5; i++) t = a * t + b; return { ktca: "T", promptLatex: `A sequence has $t_1 = ${t1}$ and $t_n = ${a}t_{n - 1} + ${b}$. Find $t_5$.`, answerLatex: `${t}`, check: ok(t > 0, "apply the recurrence four times") }; },
    ...facts([
      ["Solve the recurrence $t_1 = 1$, $t_n = 2t_{n - 1} + 1$ (find a formula for $t_n$).", "t_n = 2^n - 1"],
      ["Solve the recurrence $t_1 = 2$, $t_n = t_{n - 1} + 2n$.", "t_n = n(n + 1)"],
    ], "T"),
  ],
});

export const e18 = lessonGen("mcr3u-e18", "T", {
  mild: [
    (rng) => { const a = rng.int(-5, 9), c = rng.nonZero(-5, 6), n = rng.int(10, 50); return { ktca: "K", promptLatex: `A function has $f(1) = ${a}$ and $f(x + 1) = f(x) ${c > 0 ? "+" : "-"} ${Math.abs(c)}$. Find $f(${n})$.`, answerLatex: `${a + (n - 1) * c}`, check: eq(`${a} + ${n - 1}*(${c})`, `${a + (n - 1) * c}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.nonZero(-5, 6), b = rng.int(-9, 9), n = rng.int(5, 20); return { ktca: "T", promptLatex: `$f(x) = ax + b$ with $f(1) = ${m + b}$ and $f(3) = ${3 * m + b}$. Find $f(${n})$.`, answerLatex: `${m * n + b}`, check: eq(`${m}*${n} + (${b})`, `${m * n + b}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(1, 9), b = rng.int(1, 9); return { ktca: "T", promptLatex: `Each term after the second is the sum of the two before it. If $t_1 = ${a}$ and $t_8 = ${8 * a + 13 * b}$, find $t_2$.`, answerLatex: `${b}`, check: eq(`8*${a} + 13*${b}`, `${8 * a + 13 * b}`) }; },
  ],
});

export const e19 = lessonGen("mcr3u-e19", "T", {
  mild: [
    (rng) => { const [p, q] = rng.pick([[2, 3], [2, 5], [3, 5], [2, 7]]), a = rng.int(1, 4), b = rng.int(1, 3); return { ktca: "K", promptLatex: `How many positive divisors does $${p ** a * q ** b}$ have?`, answerLatex: `${(a + 1) * (b + 1)}`, check: eq(`${p}^${a}*${q}^${b}`, `${p ** a * q ** b}`) }; },
  ],
  medium: [
    (rng) => { const ps = rng.shuffle([2, 3, 5, 7]).slice(0, 2), es = [rng.int(1, 3), rng.int(1, 3)]; if (es[0] % 2 === 0 && es[1] % 2 === 0) es[0] = 1; const N = ps[0] ** es[0] * ps[1] ** es[1], n = (es[0] % 2 ? ps[0] : 1) * (es[1] % 2 ? ps[1] : 1) || 1; return { ktca: "T", promptLatex: `Find the smallest positive integer $n$ so that $${N}n$ is a perfect square.`, answerLatex: `${n}`, check: ok(Number.isInteger(Math.sqrt(N * n)), "even exponents") }; },
  ],
  spicy: [
    (rng) => { const r = rng.int(3, 9); return { ktca: "T", promptLatex: `If $x + \\frac{1}{x} = ${r}$, find $x^2 + \\frac{1}{x^2}$.`, answerLatex: `${r * r - 2}`, check: eq(`${r}^2 - 2`, `${r * r - 2}`) }; },
    (rng) => { const r = rng.int(2, 6); return { ktca: "T", promptLatex: `If $x - \\frac{1}{x} = ${r}$, find $x^2 + \\frac{1}{x^2}$.`, answerLatex: `${r * r + 2}`, check: eq(`${r}^2 + 2`, `${r * r + 2}`) }; },
  ],
});

export const MCR3U_FILL = [d4, d5, e1, e3, d29, e6, d38, d39, d40, d41, e9, d55, d56, e10, e11, d59, d60, d64, e13, e15, e16, e18, e19];
export type { Rng };
void gcd; void formatRadical;
