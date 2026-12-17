import { lessonGen, facts, eq, ok, num } from "./lesson";
import { formatCombo, formatFraction, formatLinear, formatPoint, formatRadical, formatVector, frac, gcd, textFrac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** Own generators for lessons whose banks were too thin to fill a sheet without repeats. */

type V3 = [number, number, number];
const P = (...c: Array<number | { n: number; d: number }>) => formatPoint(...c);
const vec = (u: number[]) => formatVector(...u);
const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const randV = (rng: Rng, lo = -4, hi = 4): V3 => { let v: V3; do { v = [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)]; } while (v.every((c) => c === 0)); return v; };
const shift = (v: string, h: number) => (h === 0 ? v : `${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)}`);
const dec = (x: number, dp = 3) => `${Math.round(x * 10 ** dp) / 10 ** dp}`;
const TRIPLES: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]];

// ------------------------------------------------------------------ MTH1W

export const mth1wD44 = lessonGen("mth1w-d44", "A", {
  mild: [
    (rng) => { const r = rng.int(40, 110), t1 = rng.int(1, 3), t2 = t1 + rng.int(1, 4), d1 = r * t1; return { ktca: "K", promptLatex: `A car has travelled ${d1} km after ${t1} h and ${d1 + r * (t2 - t1)} km after ${t2} h. Find its rate of change, with units.`, answerLatex: `${r} \\text{ km/h}`, check: eq(`(${d1 + r * (t2 - t1)} - ${d1})/(${t2} - ${t1})`, `${r}`) }; },
    (rng) => { const r = rng.int(2, 9), s = rng.int(30, 80), t = rng.int(2, 6); return { ktca: "K", promptLatex: `A candle is ${s} cm tall and is ${s - r * t} cm tall after ${t} hours. Find the rate of change, with units.`, answerLatex: `-${r} \\text{ cm/h}`, check: eq(`(${s - r * t} - ${s})/${t}`, `${-r}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(-6, 6), b = rng.int(-5, 10), xs = [0, 2, 4, 6]; return { ktca: "K", promptLatex: `Find the rate of change from the table $x = ${xs.join(", ")}$; $y = ${xs.map((x) => (m * x) / 2 + b).join(", ")}$. Is it positive, negative or zero?`, answerLatex: `${formatFraction(m, 2)}; \\ \\text{${m > 0 ? "positive" : m < 0 ? "negative" : "zero"}}`, check: eq(`(${(m * 6) / 2 + b} - ${b})/6`, textFrac(frac(m, 2))) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(5, 15), b = rng.int(5, 15), ra = rng.int(2, 6), rb = ra + rng.int(1, 5); return { ktca: "T", promptLatex: `Tank A starts with ${a} L and fills at ${ra} L/min. Tank B starts with ${b} L and fills at ${rb} L/min. Which has the greater rate of change, and by how much?`, answerLatex: `\\text{B, by } ${rb - ra} \\text{ L/min}`, check: eq(`${rb} - ${ra}`, `${rb - ra}`) }; },
    (rng) => { const s = rng.int(60, 100), t = rng.int(2, 5); return { ktca: "T", promptLatex: `A runner's distance stays at ${s} m from $t = ${t}$ s to $t = ${t + 3}$ s. What is the rate of change on this interval, and what does it mean?`, answerLatex: "0 \\text{ m/s; the runner is not moving}", check: ok(true, "no change in distance") }; },
  ],
});

export const mth1wE12 = lessonGen("mth1w-e12", "T", {
  mild: [
    (rng) => { const q1 = rng.int(10, 30), iqr = 2 * rng.int(2, 8), q3 = q1 + iqr; return { ktca: "K", promptLatex: `A data set has $Q_1 = ${q1}$ and $Q_3 = ${q3}$. Find the IQR and the outlier fences $Q_1 - 1.5 \\times IQR$ and $Q_3 + 1.5 \\times IQR$.`, answerLatex: `${iqr}; \\ ${q1 - 1.5 * iqr}, \\ ${q3 + 1.5 * iqr}`, check: eq(`${q3} + 1.5*${iqr}`, `${q3 + 1.5 * iqr}`) }; },
  ],
  medium: [
    (rng) => { const q1 = rng.int(10, 30), iqr = 2 * rng.int(2, 8), q3 = q1 + iqr, v = q3 + rng.pick([1, 2]) * iqr - rng.int(0, 3); const out = v > q3 + 1.5 * iqr; return { ktca: "K", promptLatex: `$Q_1 = ${q1}$ and $Q_3 = ${q3}$. Is the value ${v} an outlier by the $1.5 \\times IQR$ rule?`, answerLatex: `\\text{${out ? "yes" : "no"}: upper fence } ${q3 + 1.5 * iqr}`, check: ok(out === v > q3 + 1.5 * iqr, "compare with the upper fence") }; },
    (rng) => { const m = rng.int(2, 6), b = rng.int(1, 9), x = rng.int(2, 9), y = m * x + b + rng.nonZero(-4, 4); return { ktca: "K", promptLatex: `The line of best fit is $y = ${m}x + ${b}$. The point $${P(x, y)}$ is in the data. Find its residual.`, answerLatex: `${y - m * x - b}`, check: eq(`${y} - (${m}*${x} + ${b})`, `${y - m * x - b}`) }; },
  ],
  spicy: [
    ...facts([
      ["The residuals of a linear model form a curved pattern. What should you conclude?", "\\text{a non-linear model fits better}"],
      ["The residuals of a linear model are scattered randomly above and below 0. What does this suggest?", "\\text{the linear model is a good fit}"],
      ["Why might an outlier be removed before finding a line of best fit, and why should you be careful doing so?", "\\text{it can pull the line; it may be real data}"],
    ], "T"),
  ],
});

export const mth1wE14 = lessonGen("mth1w-e14", "A", {
  mild: [
    (rng) => { const r = 3 * rng.int(1, 4); return { ktca: "K", promptLatex: `Find the volume of a sphere with radius ${r} cm, in terms of $\\pi$.`, answerLatex: `${(4 * r ** 3) / 3}\\pi \\text{ cm}^3`, check: eq(`4/3*${r}^3`, `${(4 * r ** 3) / 3}`) }; },
    (rng) => { const r = rng.int(2, 12); return { ktca: "K", promptLatex: `Find the surface area of a sphere with radius ${r} m, in terms of $\\pi$.`, answerLatex: `${4 * r * r}\\pi \\text{ m}^2`, check: eq(`4*${r}^2`, `${4 * r * r}`) }; },
  ],
  medium: [
    (rng) => { const P0 = 4 * rng.int(5, 30); return { ktca: "A", promptLatex: `A rectangle has a perimeter of ${P0} m. What dimensions give the largest area, and what is that area?`, answerLatex: `${P0 / 4} \\text{ m by } ${P0 / 4} \\text{ m}; \\ ${(P0 / 4) ** 2} \\text{ m}^2`, check: eq(`(${P0}/4)^2`, `${(P0 / 4) ** 2}`) }; },
  ],
  spicy: [
    (rng) => { const s = rng.int(2, 10); return { ktca: "A", promptLatex: `A closed box with a square base must hold ${s ** 3} cm³. What dimensions use the least material, and what is the surface area?`, answerLatex: `${s} \\text{ cm cube}; \\ ${6 * s * s} \\text{ cm}^2`, check: eq(`6*${s}^2`, `${6 * s * s}`) }; },
    (rng) => { const L = 2 * rng.int(10, 40); return { ktca: "A", promptLatex: `A farmer has ${L} m of fence to enclose a rectangle along a river (no fence on the river side). What dimensions give the largest area?`, answerLatex: `${L / 4} \\text{ m by } ${L / 2} \\text{ m}`, check: eq(`2*${L / 4} + ${L / 2}`, `${L}`) }; },
  ],
});

// ------------------------------------------------------------------ MPM2D

export const mpm2dD64 = lessonGen("mpm2d-d64", "A", {
  mild: [
    (rng) => { const h = rng.pick([150, 160, 170, 180]), s = rng.pick([100, 120, 200, 240]), k = rng.int(3, 8); return { ktca: "A", promptLatex: `A ${h} cm person casts a ${s} cm shadow. At the same time a tree casts a ${s * k / 100} m shadow. How tall is the tree?`, answerLatex: `${(h * k) / 100} \\text{ m}`, check: eq(`${h}/${s}*${s * k}/100`, `${(h * k) / 100}`) }; },
  ],
  medium: [
    (rng) => { const e = rng.pick([150, 160, 170]), d1 = rng.int(1, 4), k = rng.int(3, 8); return { ktca: "A", promptLatex: `A mirror is on the ground ${d1} m from a student whose eyes are ${e} cm high. The student sees the top of a flagpole in the mirror, which is ${d1 * k} m from the pole. How tall is the pole?`, answerLatex: `${(e * k) / 100} \\text{ m}`, check: eq(`${e / 100}*${d1 * k}/${d1}`, `${(e * k) / 100}`) }; },
    (rng) => { const sc = rng.pick([20, 25, 50, 100]), m = rng.int(4, 30); return { ktca: "K", promptLatex: `A scale model uses a scale of $1 : ${sc}$. A part of the model is ${m} cm long. How long is the real part, in metres?`, answerLatex: `${(m * sc) / 100} \\text{ m}`, check: eq(`${m}*${sc}/100`, `${(m * sc) / 100}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(5, 20), k = rng.int(2, 5), b = rng.int(4, 12); return { ktca: "T", promptLatex: `To find the width $w$ of a river, a surveyor forms similar triangles: a small triangle with legs ${a} m and ${b} m, and a large one whose leg along the bank is ${a * k} m. The width corresponds to the ${b} m leg. Find $w$.`, answerLatex: `w = ${b * k} \\text{ m}`, check: eq(`${b}*${a * k}/${a}`, `${b * k}`) }; },
  ],
});

export const mpm2dD68 = lessonGen("mpm2d-d68", "A", {
  mild: [
    (rng) => { const L = 2 * rng.int(10, 60); return { ktca: "A", promptLatex: `A kite string ${L} m long makes a $30^\\circ$ angle of elevation with the ground. How high is the kite?`, answerLatex: `${L / 2} \\text{ m}`, check: num(`${L}*sin(pi/6)`, L / 2) }; },
    (rng) => { const h = rng.int(2, 20) * 50; return { ktca: "A", promptLatex: `A plane at ${h} m sees a landmark at an angle of depression of $45^\\circ$. What is the horizontal distance to the landmark?`, answerLatex: `${h} \\text{ m}`, check: num(`${h}/tan(pi/4)`, h) }; },
  ],
  medium: [
    (rng) => { const L = 2 * rng.int(2, 8); return { ktca: "A", promptLatex: `A ${L} m ladder leans against a wall at $60^\\circ$ to the ground. How far is its foot from the wall, and how high does it reach (exact)?`, answerLatex: `${L / 2} \\text{ m}, \\ ${L / 2 === 1 ? "" : L / 2}\\sqrt{3} \\text{ m}`, check: num(`${L}*cos(pi/3)`, L / 2) }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(2, 10) * 10; return { ktca: "T", promptLatex: `From the top of a building ${h} m tall, the angle of depression to a car is $30^\\circ$. How far is the car from the building (exact)?`, answerLatex: `${h}\\sqrt{3} \\text{ m}`, check: num(`${h}/tan(pi/6)`, h * Math.sqrt(3), 1e-6) }; },
    ...facts([["Why is the angle of depression from A to B equal to the angle of elevation from B to A?", "\\text{alternate angles between parallel horizontal lines}"]], "C"),
  ],
});

const SHARED: Array<[[number, number, number], [number, number, number]]> = [[[5, 12, 13], [9, 12, 15]], [[5, 12, 13], [16, 12, 20]], [[9, 12, 15], [16, 12, 20]], [[8, 15, 17], [20, 15, 25]], [[6, 8, 10], [15, 8, 17]], [[7, 24, 25], [10, 24, 26]]];
export const mpm2dD69 = lessonGen("mpm2d-d69", "T", {
  mild: [
    (rng) => { const [[a, h, c], [b, , d]] = rng.pick(SHARED); return { ktca: "K", promptLatex: `In triangle $ABC$, $AD$ is the altitude to $BC$ with $D$ between $B$ and $C$. $AB = ${c}$, $AD = ${h}$ and $AC = ${d}$. Find $BC$.`, answerLatex: `${a + b}`, check: eq(`sqrt(${c}^2 - ${h}^2) + sqrt(${d}^2 - ${h}^2)`, `${a + b}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(2, 15); return { ktca: "A", promptLatex: `Two observers on the same side of a tower see its top at $30^\\circ$ and $60^\\circ$. They are ${2 * m} m apart. Find the exact height of the tower.`, answerLatex: `${m}\\sqrt{3} \\text{ m}`, check: num(`${2 * m}*tan(pi/6)*tan(pi/3)/(tan(pi/3) - tan(pi/6))`, m * Math.sqrt(3), 1e-6) }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(2, 12) * 5; return { ktca: "T", promptLatex: `Two observers on opposite sides of a ${h} m tower see its top at $45^\\circ$ and $60^\\circ$. How far apart are they (exact)?`, answerLatex: `${h} + ${h % 3 === 0 ? `${h / 3}\\sqrt{3}` : `\\frac{${h}\\sqrt{3}}{3}`} \\text{ m}`, check: num(`${h}/tan(pi/4) + ${h}/tan(pi/3)`, h + h / Math.sqrt(3), 1e-6) }; },
  ],
});

const COMBOS: Array<[string, string]> = [["\\sin 30^\\circ \\cdot \\cos 60^\\circ", "\\frac{1}{4}"], ["\\cos 30^\\circ \\cdot \\tan 60^\\circ", "\\frac{3}{2}"], ["\\tan 45^\\circ - \\sin 30^\\circ", "\\frac{1}{2}"], ["\\sin 60^\\circ \\cdot \\tan 30^\\circ", "\\frac{1}{2}"], ["\\tan 60^\\circ \\cdot \\tan 30^\\circ", "1"], ["\\sin 45^\\circ \\cdot \\sin 45^\\circ", "\\frac{1}{2}"], ["\\sin 30^\\circ + \\cos 30^\\circ", "\\frac{1 + \\sqrt{3}}{2}"]];
const EXACT: Array<[string, string]> = [["\\sin 30^\\circ", "\\frac{1}{2}"], ["\\cos 30^\\circ", "\\frac{\\sqrt{3}}{2}"], ["\\tan 30^\\circ", "\\frac{\\sqrt{3}}{3}"], ["\\sin 45^\\circ", "\\frac{\\sqrt{2}}{2}"], ["\\tan 45^\\circ", "1"], ["\\sin 60^\\circ", "\\frac{\\sqrt{3}}{2}"], ["\\cos 60^\\circ", "\\frac{1}{2}"], ["\\tan 60^\\circ", "\\sqrt{3}"]];
export const mpm2dE14 = lessonGen("mpm2d-e14", "A", {
  mild: [
    (rng) => { const [a, b] = rng.pick(EXACT); return { ktca: "K", promptLatex: `Find the exact value of $${a}$.`, answerLatex: b, check: ok(true, "special triangles") }; },
    (rng) => { const [a, b] = rng.pick(COMBOS); return { ktca: "K", promptLatex: `Find the exact value of $${a}$.`, answerLatex: b, check: ok(true, "combine the exact values") }; },
  ],
  medium: [
    (rng) => { const s = rng.int(2, 9); return { ktca: "A", promptLatex: `A cube has edges of ${s} cm. Find the exact length of its space diagonal.`, answerLatex: `${s}\\sqrt{3} \\text{ cm}`, check: num(`sqrt(3*${s}^2)`, s * Math.sqrt(3)) }; },
  ],
  spicy: [
    (rng) => { const h = rng.int(2, 10) * 5; return { ktca: "T", promptLatex: `A ${h} m tower stands at $C$. From $A$ its top is at $45^\\circ$, from $B$ at $30^\\circ$, and $\\angle ACB = 90^\\circ$. Find $AB$.`, answerLatex: `${2 * h} \\text{ m}`, check: num(`sqrt((${h})^2 + (${h}*sqrt(3))^2)`, 2 * h, 1e-6) }; },
  ],
});

// ------------------------------------------------------------------ MCR3U and MHF4U

const SIMPLIFY: Array<[string, string]> = [
  ["\\sin x\\cot x", "\\cos x"], ["\\tan x\\cos x", "\\sin x"], ["\\frac{1 - \\sin^2 x}{\\cos x}", "\\cos x"], ["\\sec^2 x - \\tan^2 x", "1"],
  ["\\frac{\\sin x}{\\tan x}", "\\cos x"], ["\\csc x\\sin x", "1"], ["\\cos^2 x\\tan^2 x", "\\sin^2 x"], ["\\frac{\\sec x}{\\csc x}", "\\tan x"],
  ["(1 + \\tan^2 x)\\cos^2 x", "1"], ["\\frac{1}{\\cos^2 x} - 1", "\\tan^2 x"],
];
const PROVE: Array<[string, string]> = [
  ["Prove $\\tan x + \\frac{1}{\\tan x} = \\frac{1}{\\sin x\\cos x}$.", "\\frac{\\sin^2 x + \\cos^2 x}{\\sin x\\cos x} = \\frac{1}{\\sin x\\cos x}"],
  ["Prove $\\frac{1}{1 - \\cos x} + \\frac{1}{1 + \\cos x} = \\frac{2}{\\sin^2 x}$.", "\\frac{2}{1 - \\cos^2 x} = \\frac{2}{\\sin^2 x}"],
  ["Prove $\\sin^4 x - \\cos^4 x = \\sin^2 x - \\cos^2 x$.", "(\\sin^2 x - \\cos^2 x)(\\sin^2 x + \\cos^2 x)"],
  ["Prove $\\frac{\\cos x}{1 + \\sin x} + \\frac{1 + \\sin x}{\\cos x} = \\frac{2}{\\cos x}$.", "\\frac{\\cos^2 x + 1 + 2\\sin x + \\sin^2 x}{\\cos x(1 + \\sin x)} = \\frac{2}{\\cos x}"],
];
const identityGen = (id: string) => lessonGen(id, "C", {
  mild: [(rng) => { const [a, b] = rng.pick(SIMPLIFY); return { ktca: "K", promptLatex: `Simplify $${a}$.`, answerLatex: b, check: ok(true, "quotient, reciprocal and Pythagorean identities") }; }],
  medium: [
    (rng) => { const [a, b] = rng.pick(SIMPLIFY.slice(4)); return { ktca: "C", promptLatex: `Prove $${a} = ${b}$.`, answerLatex: `\\text{L.S.} = ${a} = ${b} = \\text{R.S.}`, check: ok(true, "change to sine and cosine") }; },
    (rng) => { const [eqn, x, l, r] = rng.pick([["\\sin 2x = 2\\sin x", "\\frac{\\pi}{2}", "0", "2"], ["\\cos(x + y) = \\cos x + \\cos y", "x = y = \\frac{\\pi}{2}", "-1", "0"], ["\\sin^2 x = \\sin x", "\\frac{\\pi}{6}", "\\frac{1}{4}", "\\frac{1}{2}"], ["\\tan 2x = 2\\tan x", "\\frac{\\pi}{6}", "\\sqrt{3}", "\\frac{2\\sqrt{3}}{3}"]] as Array<[string, string, string, string]>); return { ktca: "T", promptLatex: `Use a counterexample to show that $${eqn}$ is not an identity.`, answerLatex: `${x.startsWith("x") ? x : `x = ${x}`}: \\ ${l} \\ne ${r}`, check: ok(l !== r, "the two sides differ") }; },
  ],
  spicy: [...facts(PROVE, "C")],
});
export const mcr3uD52 = identityGen("mcr3u-d52");
export const mhf4uD46 = identityGen("mhf4u-d46");

export const mcr3uE17 = lessonGen("mcr3u-e17", "A", {
  mild: [
    (rng) => { const B = rng.int(10, 40) * 1000, r = rng.pick([0.5, 1, 0.25]); return { ktca: "K", promptLatex: `A loan balance is \\$${B} and interest is ${r}% per month. How much interest is charged in the first month, in dollars?`, answerLatex: `${(B * r) / 100}`, check: eq(`${B}*${r}/100`, `${(B * r) / 100}`) }; },
  ],
  medium: [
    (rng) => { const B = rng.int(10, 40) * 1000, r = rng.pick([0.5, 1]), pay = rng.int(4, 9) * 100, I = (B * r) / 100; return { ktca: "A", promptLatex: `A loan of \\$${B} at ${r}% per month is repaid at \\$${pay} per month. For the first payment, find the interest, the principal repaid, and the new balance, in dollars.`, answerLatex: `${I}, \\ ${pay - I}, \\ ${B - (pay - I)}`, check: eq(`${B} - (${pay} - ${I})`, `${B - (pay - I)}`) }; },
  ],
  spicy: [
    ...facts([
      ["What is a deferred annuity?", "\\text{an annuity whose payments start after a delay}"],
      ["In an amortization table, why does the interest part of each payment shrink over time?", "\\text{the balance it is charged on shrinks}"],
      ["Payments are monthly but interest is compounded semi-annually. What must you find before using annuity formulas?", "\\text{the equivalent monthly interest rate}"],
    ], "T"),
  ],
});

export const mhf4uD36 = lessonGen("mhf4u-d36", "K", {
  mild: [
    ...facts([
      ["State the vertical asymptotes of $y = \\csc x$ for $0 \\le x \\le 2\\pi$.", "x = 0, \\ \\pi, \\ 2\\pi"],
      ["State the vertical asymptotes of $y = \\sec x$ for $0 \\le x \\le 2\\pi$.", "x = \\frac{\\pi}{2}, \\ \\frac{3\\pi}{2}"],
      ["State the vertical asymptotes of $y = \\cot x$ for $0 \\le x \\le 2\\pi$.", "x = 0, \\ \\pi, \\ 2\\pi"],
      ["State the range of $y = \\csc x$.", "y \\le -1 \\text{ or } y \\ge 1"],
    ]),
  ],
  medium: [
    (rng) => { const [f, n, d, v] = rng.pick([["\\csc", 1, 6, "2"], ["\\sec", 1, 3, "2"], ["\\cot", 1, 4, "1"], ["\\csc", 1, 2, "1"], ["\\sec", 1, 1, "-1"], ["\\cot", 1, 6, "\\sqrt{3}"], ["\\csc", 3, 2, "-1"]] as Array<[string, number, number, string]>); const ang = d === 1 ? "\\pi" : `\\frac{${n === 1 ? "" : n}\\pi}{${d}}`; return { ktca: "K", promptLatex: `Find $${f} ${ang}$.`, answerLatex: v, check: ok(true, "reciprocal of the sine, cosine or tangent value") }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 5); return { ktca: "T", promptLatex: `State the range of $y = ${a}\\sec x$.`, answerLatex: `y \\le -${a} \\text{ or } y \\ge ${a}`, check: ok(true, "a times the range of sec") }; },
    (rng) => { const k = rng.pick([2, 3, 4]); return { ktca: "T", promptLatex: `What is the period of $y = \\csc ${k}x$, and where is its first asymptote to the right of $x = 0$?`, answerLatex: `${k === 2 ? "\\pi" : k === 4 ? "\\frac{\\pi}{2}" : `\\frac{2\\pi}{${k}}`}; \\ x = \\frac{\\pi}{${k}}`, check: ok(true, "period 2pi/k; asymptotes where sin kx = 0") }; },
  ],
});

export const mhf4uD67 = lessonGen("mhf4u-d67", "A", {
  mild: [
    (rng) => { const a = rng.int(1, 6), h = rng.pick([0.1, 0.01]); return { ktca: "K", promptLatex: `For $f(x) = x^2$, find $\\frac{f(${a} + h) - f(${a})}{h}$ with $h = ${h}$.`, answerLatex: dec(2 * a + h), check: num(`((${a} + ${h})^2 - ${a}^2)/${h}`, 2 * a + h, 1e-9) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 4), h = 0.1; return { ktca: "A", promptLatex: `For $f(x) = x^3$, estimate the slope at $x = ${a}$ with $h = ${h}$.`, answerLatex: dec(3 * a * a + 3 * a * h + h * h), check: num(`((${a} + ${h})^3 - ${a}^3)/${h}`, 3 * a * a + 3 * a * h + h * h, 1e-9) }; },
    (rng) => { const a = rng.pick([1, 2, 4, 5]), h = 0.01; return { ktca: "A", promptLatex: `For $f(x) = \\frac{1}{x}$, estimate the slope at $x = ${a}$ with $h = ${h}$. Round to 3 decimal places.`, answerLatex: (-1 / (a * (a + h))).toFixed(3), check: num(`(1/(${a} + ${h}) - 1/${a})/${h}`, -1 / (a * (a + h)), 1e-9) }; },
  ],
  spicy: [
    (rng) => { const b = rng.pick([2, 10]), h = 0.001; return { ktca: "T", promptLatex: `For $f(x) = ${b}^x$, estimate the slope at $x = 0$ with $h = ${h}$. Round to 2 decimal places.`, answerLatex: dec((b ** h - 1) / h, 2), check: num(`(${b}^${h} - 1)/${h}`, (b ** h - 1) / h, 1e-9) }; },
    (rng) => { const a = rng.int(1, 5); return { ktca: "T", promptLatex: `Estimate the slope of $f(x) = x^2$ at $x = ${a}$ using $h = 0.1$, $0.01$ and $0.001$. What value do the estimates approach?`, answerLatex: `${dec(2 * a + 0.1)}, \\ ${dec(2 * a + 0.01)}, \\ ${dec(2 * a + 0.001)}; \\ ${2 * a}`, check: num(`((${a} + 0.001)^2 - ${a}^2)/0.001`, 2 * a + 0.001, 1e-9) }; },
  ],
});

// ------------------------------------------------------------------ MCV4U

export const mcv4uD36 = lessonGen("mcv4u-d36", "A", {
  mild: [
    (rng) => { const a = rng.int(100, 900), b = rng.int(2, 20), c = rng.int(1, 5) / 10, x = rng.int(10, 50); return { ktca: "K", promptLatex: `The cost of making $x$ items is $C(x) = ${a} + ${b}x + ${c}x^2$ dollars. Find the marginal cost at $x = ${x}$.`, answerLatex: `${Math.round((b + 2 * c * x) * 100) / 100} \\text{ dollars per item}`, check: num(`${b} + 2*${c}*${x}`, b + 2 * c * x, 1e-9) }; },
  ],
  medium: [
    (rng) => { const B = rng.int(2, 10), p = rng.int(5, 30), A = 2 * B * p; return { ktca: "A", promptLatex: `At a price of $p$ dollars, $${A} - ${B}p$ tickets are sold. What price maximizes revenue, and what is the maximum revenue?`, answerLatex: `${p} \\text{ dollars}; \\ ${p * (A - B * p)} \\text{ dollars}`, check: eq(`${A} - 2*${B}*${p}`, "0") }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(2, 5), m = rng.int(2, 15), a = 2 * k * 10; return { ktca: "T", promptLatex: `Revenue is $R(x) = ${a}x - x^2$ and cost is $C(x) = ${m}x + 100$ (in dollars). For what $x$ is profit greatest?`, answerLatex: `x = ${dec((a - m) / 2, 2)}`, check: num(`(${a} - ${m})/2`, (a - m) / 2, 1e-9) }; },
  ],
});

export const mcv4uD37 = lessonGen("mcv4u-d37", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 5), b = rng.int(10, 50), c = rng.int(100, 900), t = rng.int(1, 10); return { ktca: "K", promptLatex: `A population is $P(t) = ${a}t^2 + ${b}t + ${c}$ after $t$ years. Find the growth rate at $t = ${t}$.`, answerLatex: `${2 * a * t + b} \\text{ per year}`, check: eq(`2*${a}*${t} + ${b}`, `${2 * a * t + b}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(1, 6), k = rng.int(2, 9); return { ktca: "A", promptLatex: `The concentration of a drug is $C(t) = \\frac{${k}t}{t^2 + ${m * m}}$ mg/L after $t$ hours. When is it greatest?`, answerLatex: `t = ${m} \\text{ h}`, check: num(`${k}*(${m * m} - ${m}^2)`, 0) }; },
  ],
  spicy: [
    ...facts([
      ["$V(t)$ is the volume of water in a tank in litres after $t$ minutes, and $V'(5) = -3$. Explain what this means.", "\\text{at 5 min the volume is decreasing at 3 L/min}"],
      ["$P(t)$ is a town's population in year $t$ and $P'(t) > 0$ but $P''(t) < 0$. Describe the growth.", "\\text{growing, but more and more slowly}"],
      ["$C(x)$ is the cost of producing $x$ units. What does $C'(100)$ estimate?", "\\text{the cost of producing the 101st unit}"],
    ], "C"),
  ],
});

export const mcv4uD53 = lessonGen("mcv4u-d53", "A", {
  mild: [
    (rng) => { const [a, b, c] = rng.pick(TRIPLES), k = rng.pick([10, 20]); return { ktca: "A", promptLatex: `A plane heads north at ${b * k} km/h with a wind blowing east at ${a * k} km/h. Find its ground speed.`, answerLatex: `${c * k} \\text{ km/h}`, check: eq(`sqrt(${a * k}^2 + ${b * k}^2)`, `${c * k}`) }; },
  ],
  medium: [
    (rng) => { const w = rng.pick([120, 240, 360, 480, 600]), v = rng.int(2, 5), c = rng.int(1, 3); return { ktca: "A", promptLatex: `A boat heads straight across a ${w} m river at ${v} m/s, and the current flows at ${c} m/s. How long does the crossing take, and how far downstream does it land?`, answerLatex: `${dec(w / v, 1)} \\text{ s}, \\ ${dec((c * w) / v, 1)} \\text{ m}`, check: num(`${c}*${w}/${v}`, (c * w) / v, 1e-9) }; },
  ],
  spicy: [
    (rng) => { const [a, b, c] = rng.pick(TRIPLES), k = rng.pick([10, 20]); return { ktca: "T", promptLatex: `Car A drives east at ${a * k} km/h and car B drives north at ${b * k} km/h. Find the speed of A relative to B.`, answerLatex: `${c * k} \\text{ km/h}`, check: eq(`sqrt(${a * k}^2 + ${b * k}^2)`, `${c * k}`) }; },
  ],
});

export const mcv4uE15 = lessonGen("mcv4u-e15", "T", {
  mild: [
    (rng) => { const a = randV(rng, -3, 3), b = randV(rng, -3, 3), c = randV(rng, -3, 3), t = dot(a, cross(b, c)); return { ktca: "K", promptLatex: `Find $\\vec{a} \\cdot (\\vec{b} \\times \\vec{c})$ for $\\vec{a} = ${vec(a)}$, $\\vec{b} = ${vec(b)}$, $\\vec{c} = ${vec(c)}$.`, answerLatex: `${t}`, check: ok(t === dot(cross(a, b), c), "cyclic triple product") }; },
  ],
  medium: [
    (rng) => { let a: V3, b: V3, c: V3, t: number; do { a = randV(rng, -3, 3); b = randV(rng, -3, 3); c = randV(rng, -3, 3); t = dot(a, cross(b, c)); } while (t === 0); return { ktca: "A", promptLatex: `Find the volume of the parallelepiped formed by $${vec(a)}$, $${vec(b)}$ and $${vec(c)}$.`, answerLatex: `${Math.abs(t)}`, check: ok(Math.abs(t) > 0, "|a . (b x c)|") }; },
  ],
  spicy: [
    ...facts([
      ["State the vector triple product identity for $\\vec{a} \\times (\\vec{b} \\times \\vec{c})$.", "(\\vec{a} \\cdot \\vec{c})\\vec{b} - (\\vec{a} \\cdot \\vec{b})\\vec{c}"],
      ["Prove the cosine law using $\\vec{c} = \\vec{a} - \\vec{b}$.", "|\\vec{c}|^2 = |\\vec{a}|^2 + |\\vec{b}|^2 - 2|\\vec{a}||\\vec{b}|\\cos C"],
      ["State the Cauchy-Schwarz inequality for vectors and explain why it holds.", "|\\vec{u} \\cdot \\vec{v}| \\le |\\vec{u}||\\vec{v}| \\text{ since } |\\cos\\theta| \\le 1"],
    ], "C"),
  ],
});

export const mcv4uE17 = lessonGen("mcv4u-e17", "A", {
  mild: [
    (rng) => { const c = randV(rng, -5, 5), r = rng.int(1, 9); const term = (v: string, h: number) => (h === 0 ? `${v}^2` : `(${shift(v, h)})^2`); return { ktca: "K", promptLatex: `Write the equation of the sphere with centre $${P(...c)}$ and radius ${r}.`, answerLatex: `${term("x", c[0])} + ${term("y", c[1])} + ${term("z", c[2])} = ${r * r}`, check: ok(true, "distance from the centre") }; },
  ],
  medium: [
    (rng) => { const c = randV(rng, -5, 5), r = rng.int(1, 9), k = c[0] ** 2 + c[1] ** 2 + c[2] ** 2 - r * r; return { ktca: "K", promptLatex: `Find the centre and radius of the sphere $x^2 + y^2 + z^2 ${formatCombo([[-2 * c[0], "x"], [-2 * c[1], "y"], [-2 * c[2], "z"], [k, ""]]).replace(/^(?!-)/, "+ ").replace(/^-/, "- ")} = 0$.`, answerLatex: `${P(...c)}, \\ r = ${r}`, check: eq(`(${c[0]})^2 + (${c[1]})^2 + (${c[2]})^2 - (${k})`, `${r * r}`) }; },
  ],
  spicy: [
    (rng) => { const r = rng.int(3, 9), p: V3 = [rng.int(-9, 9), rng.int(-9, 9), rng.int(-9, 9)], d2 = dot(p, p); return { ktca: "T", promptLatex: `Is the point $${P(...p)}$ inside, on, or outside the sphere $x^2 + y^2 + z^2 = ${r * r}$?`, answerLatex: `\\text{${d2 < r * r ? "inside" : d2 === r * r ? "on" : "outside"}} \\ (${d2} ${d2 < r * r ? "<" : d2 === r * r ? "=" : ">"} ${r * r})`, check: ok(true, "compare distance squared with r^2") }; },
  ],
});

export const mcv4uD74 = lessonGen("mcv4u-d74", "T", {
  mild: [
    (rng) => { const x = rng.int(-5, 5), y = rng.int(-5, 5), m1 = rng.nonZero(-4, 4); let m2 = rng.nonZero(-4, 4); if (m2 === m1) m2 = -m1 || 1; return { ktca: "K", promptLatex: `Find the intersection of $y = ${formatLinear(m1, y - m1 * x)}$ and $y = ${formatLinear(m2, y - m2 * x)}$.`, answerLatex: P(x, y), check: eq(`${m1}*${x} + (${y - m1 * x})`, `${y}`) }; },
  ],
  medium: [
    (rng) => { const d = randV(rng, -3, 3), A = randV(rng, -5, 5), k = rng.pick([2, -1, 3]), coinc = rng.chance(0.4); const B = coinc ? A.map((c, i) => c + 2 * d[i]) : A.map((c, i) => c + (i === 0 ? 1 : 0) + d[i]); const offLine = !coinc && cross(d, B.map((c, i) => c - A[i]) as V3).some((c) => c !== 0); return { ktca: "K", promptLatex: `Are the lines $\\vec{r} = ${vec(A)} + t${vec(d)}$ and $\\vec{r} = ${vec(B)} + s${vec(d.map((c) => k * c))}$ parallel and distinct, or coincident?`, answerLatex: `\\text{${coinc || !offLine ? "coincident" : "parallel and distinct"}}`, check: ok(true, "same direction; test a point") }; },
  ],
  spicy: [
    (rng) => { const Pt = randV(rng, -4, 4), d1 = randV(rng, -3, 3); let d2 = randV(rng, -3, 3); while (cross(d1, d2).every((c) => c === 0)) d2 = randV(rng, -3, 3); const t = rng.nonZero(-2, 2), s = rng.nonZero(-2, 2), A = Pt.map((c, i) => c - t * d1[i]), B = Pt.map((c, i) => c - s * d2[i]); return { ktca: "T", promptLatex: `Find the point of intersection of $\\vec{r} = ${vec(A)} + t${vec(d1)}$ and $\\vec{r} = ${vec(B)} + s${vec(d2)}$.`, answerLatex: P(...Pt), check: ok(A.every((c, i) => c + t * d1[i] === Pt[i]) && B.every((c, i) => c + s * d2[i] === Pt[i]), "both lines pass through the point") }; },
  ],
});

export const mcv4uD79 = lessonGen("mcv4u-d79", "T", {
  mild: [
    (rng) => { const [a, b, c] = rng.pick(TRIPLES), k = rng.int(1, 4), c1 = rng.int(-10, 10); return { ktca: "K", promptLatex: `Find the distance between the parallel lines $${a}x + ${b}y ${c1 < 0 ? "-" : "+"} ${Math.abs(c1)} = 0$ and $${a}x + ${b}y ${c1 + k * c < 0 ? "-" : "+"} ${Math.abs(c1 + k * c)} = 0$.`.replace(" + 0 = 0", " = 0"), answerLatex: `${k}`, check: num(`abs(${c1 + k * c} - (${c1}))/sqrt(${a}^2 + ${b}^2)`, k) }; },
  ],
  medium: [
    (rng) => { const [n, m] = rng.pick([[[1, 2, 2], 3], [[2, 3, 6], 7], [[1, 4, 8], 9], [[2, 1, 2], 3]] as Array<[V3, number]>), d1 = rng.int(-10, 10), k = rng.int(1, 4); return { ktca: "K", promptLatex: `Find the distance between the parallel planes $${formatCombo([[n[0], "x"], [n[1], "y"], [n[2], "z"]])} = ${d1}$ and $${formatCombo([[n[0], "x"], [n[1], "y"], [n[2], "z"]])} = ${d1 + k * m}$.`, answerLatex: `${k}`, check: num(`${k * m}/sqrt(${dot(n, n)})`, k) }; },
  ],
  spicy: [
    (rng) => { const n: V3 = [0, 0, 1], h = rng.int(1, 9), A = randV(rng, -4, 4), B: V3 = [rng.int(-4, 4), rng.int(-4, 4), A[2] + h], d1: V3 = [1, rng.int(-2, 2), 0], d2: V3 = [rng.int(-2, 2), 1, 0]; if (cross(d1, d2).every((c) => c === 0)) d2[0] += 1; return { ktca: "T", promptLatex: `Find the distance between the skew lines $\\vec{r} = ${vec(A)} + t${vec(d1)}$ and $\\vec{r} = ${vec(B)} + s${vec(d2)}$.`, answerLatex: `${h}`, check: ok(Math.abs(dot(cross(d1, d2), B.map((c, i) => c - A[i]))) / Math.sqrt(dot(cross(d1, d2), cross(d1, d2))) === h && n[2] === 1, "projection onto d1 x d2") }; },
  ],
});

// ------------------------------------------------------------------ MDM4U

export const mdm4uD60 = lessonGen("mdm4u-d60", "K", {
  mild: [
    (rng) => { const r = rng.pick([-0.95, -0.7, -0.45, -0.1, 0.05, 0.3, 0.55, 0.85, 0.98]); const a = Math.abs(r), s = a >= 0.67 ? "strong" : a >= 0.33 ? "moderate" : a > 0.1 ? "weak" : "little or no"; return { ktca: "K", promptLatex: `Describe the correlation for $r = ${r}$.`, answerLatex: `\\text{${s}${s === "little or no" ? " correlation" : r > 0 ? " positive" : " negative"}}`, check: ok(true, "strength and direction") }; },
  ],
  medium: [
    ...facts([
      ["In a study of how hours of practice affect free-throw percentage, name the independent and dependent variables.", "\\text{independent: practice hours; dependent: free-throw percentage}"],
      ["As the price of a product rises, sales fall. What is the direction of the correlation?", "\\text{negative}"],
      ["A scatter plot's points lie close to a rising straight line. Describe its form, direction and strength.", "\\text{linear, positive, strong}"],
      ["What values can the correlation coefficient $r$ take?", "-1 \\le r \\le 1"],
    ], "K"),
  ],
  spicy: [
    ...facts([
      ["Two data sets have $r = -0.9$ and $r = 0.6$. Which has the stronger linear relationship?", "\\text{the one with } r = -0.9"],
      ["A scatter plot has $r = 0.02$ but the points form a clear U shape. What does this show about $r$?", "r \\text{ measures only linear relationships}"],
    ], "T"),
  ],
});

export const THIN2 = [mth1wD44, mth1wE12, mth1wE14, mpm2dD64, mpm2dD68, mpm2dD69, mpm2dE14, mcr3uD52, mhf4uD46, mcr3uE17, mhf4uD36, mhf4uD67, mcv4uD36, mcv4uD37, mcv4uD53, mcv4uE15, mcv4uE17, mcv4uD74, mcv4uD79, mdm4uD60];
void gcd; void formatRadical;
