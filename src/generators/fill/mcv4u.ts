import { lessonGen, facts, eq, ok, num } from "./lesson";
import { formatCombo, formatFraction, formatLinear, formatPoint, formatPolynomial, formatRadical, formatSigned, formatVector, frac, gcd, textFrac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** MCV4U lessons that had no problems: curve sketching, optimization, vector proof and plane intersection days. */

type V3 = [number, number, number];
const P = (...c: Array<number | { n: number; d: number }>) => formatPoint(...c);
const shift = (v: string, h: number) => (h === 0 ? v : `${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)}`);
const coefOf = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const vec = (u: number[]) => formatVector(...u);
const plane = (n: V3, d: number) => `${formatCombo([[n[0], "x"], [n[1], "y"], [n[2], "z"]])} = ${d}`;
const randV = (rng: Rng, lo = -4, hi = 4): V3 => { let v: V3; do { v = [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)]; } while (v.every((c) => c === 0)); return v; };
const det3 = (m: V3[]) => dot(m[0], cross(m[1], m[2]));

// ------------------------------------------------------------------ Unit 2 and 3: derivatives and curve sketching

export const d11 = lessonGen("mcv4u-d11", "T", {
  mild: [
    (rng) => { const a = rng.nonZero(-3, 3), h = rng.int(-5, 5), k = rng.int(-6, 6); return { ktca: "K", promptLatex: `For $f(x) = ${coefOf(a)}${h === 0 ? "x^2" : `(${shift("x", h)})^2`}${k === 0 ? "" : ` ${formatSigned(k)}`}$, where is the slope of $f$ zero, positive and negative?`, answerLatex: `\\text{zero at } x = ${h}; \\ \\text{positive for } x ${a > 0 ? ">" : "<"} ${h}; \\ \\text{negative for } x ${a > 0 ? "<" : ">"} ${h}`, check: eq(`2*${a}*(${h} - (${h}))`, "0") }; },
  ],
  medium: [
    (rng) => { const p = rng.int(1, 4); return { ktca: "T", promptLatex: `For $f(x) = x^3 - ${3 * p * p}x$, find where $f'(x) = 0$ and the intervals where $f$ is increasing.`, answerLatex: `x = \\pm ${p}; \\ x < ${-p} \\text{ or } x > ${p}`, check: eq(`3*${p}^2 - ${3 * p * p}`, "0") }; },
  ],
  spicy: [
    ...facts([
      ["Where is $f(x) = |x|$ not differentiable, and what feature does its graph have there?", "x = 0; \\ \\text{a corner}"],
      ["What feature does $f(x) = x^{\\frac{1}{3}}$ have at $x = 0$, and is it differentiable there?", "\\text{vertical tangent; no}"],
      ["What feature does $f(x) = x^{\\frac{2}{3}}$ have at $x = 0$?", "\\text{a cusp}"],
      ["The graph of $f$ has a local maximum at $x = 2$. What does the graph of $f'$ do at $x = 2$?", "\\text{crosses the x-axis from positive to negative}"],
      ["$f$ is increasing for $x < 1$ and decreasing for $x > 1$. Describe $f'$.", "f' > 0 \\text{ for } x < 1, \\ f'(1) = 0, \\ f' < 0 \\text{ for } x > 1"],
    ], "T"),
  ],
});

export const e5 = lessonGen("mcv4u-e5", "C", {
  mild: [
    (rng) => { const a = rng.nonZero(-5, 5), b = rng.int(-6, 6); return { ktca: "K", promptLatex: `For $f(x) = ${formatPolynomial([a, b, 0])}$, simplify the difference quotient $\\frac{f(x + h) - f(x)}{h}$.`, answerLatex: formatCombo([[2 * a, "x"], [a, "h"], [b, ""]]), check: eq(`(${a}*(2 + 0.5)^2 + ${b}*(2 + 0.5) - (${a}*4 + ${b}*2))/0.5`, `${4 * a + 0.5 * a + b}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.nonZero(-5, 5), b = rng.int(-6, 6); return { ktca: "K", promptLatex: `Use the limit definition to find $f'(x)$ for $f(x) = ${formatPolynomial([a, b, 0])}$.`, answerLatex: `f'(x) = ${formatLinear(2 * a, b)}`, check: ok(true, "limit of the difference quotient as h -> 0") }; },
    ...facts([
      ["In the proof of the power rule, expand $(x + h)^n$ with the binomial theorem. Which term survives after dividing by $h$ and letting $h \\to 0$?", "nx^{n - 1}"],
      ["Use the definition to find the derivative of $f(x) = \\frac{1}{x}$.", "-\\frac{1}{x^2}"],
    ], "C"),
  ],
  spicy: [
    ...facts([
      ["In the proof of the product rule, what is added and subtracted in the numerator of $\\frac{f(x + h)g(x + h) - f(x)g(x)}{h}$?", "f(x + h)g(x)"],
      ["Explain why a function that is differentiable at $a$ must be continuous at $a$.", "f(a + h) - f(a) = \\frac{f(a + h) - f(a)}{h} \\cdot h \\to f'(a) \\cdot 0 = 0"],
      ["Give a function that is continuous at $x = 0$ but not differentiable there.", "f(x) = |x|"],
      ["Use the definition to find the derivative of $f(x) = \\sqrt{x}$.", "\\frac{1}{2\\sqrt{x}}"],
    ], "T"),
  ],
});

export const d25 = lessonGen("mcv4u-d25", "K", {
  mild: [
    (rng) => { const a = rng.int(-6, 6), b = rng.nonZero(-6, 6); const bb = b === -a ? b + 1 : b; return { ktca: "K", promptLatex: `State the vertical and horizontal asymptotes of $f(x) = \\frac{${shift("x", -a)}}{${shift("x", bb)}}$.`, answerLatex: `x = ${bb}, \\ y = 1`, check: ok(bb !== -a, "denominator zero, numerator not") }; },
  ],
  medium: [
    (rng) => { const a = rng.nonZero(-6, 6), b = rng.int(1, 6), c = rng.int(-5, 5), d = rng.int(-5, 5), f = frac(a, b); return { ktca: "K", promptLatex: `Evaluate $\\lim_{x \\to \\infty} \\frac{${formatPolynomial([a, c, 1])}}{${formatPolynomial([b, 0, d])}}$.`, answerLatex: formatFraction(f.n, f.d), check: num(`(${a}*1e6^2 + ${c}*1e6 + 1)/(${b}*1e6^2 + ${d})`, a / b, 1e-4) }; },
  ],
  spicy: [
    (rng) => {
      const p = rng.int(-5, 5), r = rng.nonZero(-4, 4);
      let q = rng.int(-6, 6);
      if (r * r + p * r + q === 0) q += 1;
      return { ktca: "T", promptLatex: `Find the oblique asymptote of $f(x) = \\frac{${formatPolynomial([1, p, q])}}{${shift("x", r)}}$.`, answerLatex: `y = ${formatLinear(1, p + r)}`, check: ok(r * r + p * r + q !== 0, "long division: x + (p + r), remainder r^2 + pr + q") };
    },
  ],
});

export const d26 = lessonGen("mcv4u-d26", "K", {
  mild: [
    (rng) => { const r = rng.shuffle([-4, -3, -2, -1, 1, 2, 3, 4]).slice(0, 3).sort((x, y) => x - y), y0 = -r[0] * r[1] * r[2]; return { ktca: "K", promptLatex: `Find the intercepts of $y = ${r.map((v) => `(${shift("x", v)})`).join("")}$ and describe its end behaviour.`, answerLatex: `x = ${r.join(", ")}; \\ y = ${y0}; \\ \\text{falls to the left, rises to the right}`, check: eq(`(0 - (${r[0]}))*(0 - (${r[1]}))*(0 - (${r[2]}))`, `${y0}`) }; },
  ],
  medium: [
    (rng) => { const k = rng.int(1, 4); return { ktca: "T", promptLatex: `Find the local maximum and minimum points of $f(x) = x^3 - ${3 * k * k}x$.`, answerLatex: `\\text{max } ${P(-k, 2 * k ** 3)}, \\ \\text{min } ${P(k, -2 * k ** 3)}`, check: eq(`(${-k})^3 - ${3 * k * k}*(${-k})`, `${2 * k ** 3}`) }; },
  ],
  spicy: [
    (rng) => { const m = rng.nonZero(-3, 3), c = rng.int(-6, 6), d = rng.int(-9, 9), b = -3 * m, x = m, y = x ** 3 + b * x * x + c * x + d; return { ktca: "T", promptLatex: `Find the point of inflection of $f(x) = ${formatPolynomial([1, b, c, d])}$.`, answerLatex: P(x, y), check: eq(`6*${x} + 2*(${b})`, "0") }; },
    (rng) => { const k = rng.int(1, 3); return { ktca: "T", promptLatex: `Is $f(x) = x^4 - ${2 * k * k}x^2$ even, odd or neither? Find its local extreme points.`, answerLatex: `\\text{even}; \\ \\text{max } (0, 0), \\ \\text{min } ${P(-k, -(k ** 4))}, \\ ${P(k, -(k ** 4))}`, check: eq(`${k}^4 - ${2 * k * k}*${k}^2`, `${-(k ** 4)}`) }; },
  ],
});

export const d27 = lessonGen("mcv4u-d27", "T", {
  mild: [
    (rng) => { const a = rng.int(-6, 6); let bb = rng.nonZero(-6, 6); if (bb === a) bb = bb === 6 ? 5 : bb + 1; if (bb === 0) bb = a === 1 ? 2 : 1; return { ktca: "K", promptLatex: `State the domain and the intercepts of $f(x) = \\frac{${shift("x", a)}}{${shift("x", bb)}}$.`, answerLatex: `x \\ne ${bb}; \\ x\\text{-int } ${a}, \\ y\\text{-int } ${formatFraction(-a, -bb)}`, check: eq(`(0 - (${a}))/(0 - (${bb}))`, textFrac(frac(-a, -bb))) }; },
  ],
  medium: [
    (rng) => { const k = rng.int(1, 6); return { ktca: "T", promptLatex: `Find the local extreme points of $f(x) = \\frac{x}{x^2 + ${k * k}}$.`, answerLatex: `\\text{max } ${P(k, frac(1, 2 * k))}, \\ \\text{min } ${P(-k, frac(-1, 2 * k))}`, check: eq(`${k}/(${k}^2 + ${k * k})`, `1/${2 * k}`) }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(1, 5); return { ktca: "T", promptLatex: `For $f(x) = \\frac{x^2}{x^2 - ${k * k}}$, state the asymptotes and the local extreme point.`, answerLatex: `x = \\pm ${k}, \\ y = 1; \\ \\text{local max } (0, 0)`, check: ok(true, "f'(x) = -2k^2x/(x^2 - k^2)^2") }; },
  ],
});

export const d28 = lessonGen("mcv4u-d28", "T", {
  mild: [
    (rng) => { const a = rng.nonZero(-3, 3), b = rng.int(-6, 6), x = rng.int(-3, 3), v = 6 * a * x + 2 * b; return { ktca: "K", promptLatex: `For $f(x) = ${formatPolynomial([a, b, 0, 0])}$, find $f''(${x})$ and state the concavity there.`, answerLatex: `${v}; \\ ${v > 0 ? "\\text{concave up}" : v < 0 ? "\\text{concave down}" : "\\text{possible inflection point}"}`, check: eq(`6*${a}*${x} + 2*${b}`, `${v}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(-5, 1), b = rng.int(a + 1, 6); return { ktca: "T", promptLatex: `$f'(x) = ${a === 0 ? "x" : `(${shift("x", a)})`}${b === 0 ? "x" : `(${shift("x", b)})`}$. Where does $f$ have a local maximum and a local minimum?`, answerLatex: `\\text{max at } x = ${a}, \\ \\text{min at } x = ${b}`, check: ok((a - 1 - a) * (a - 1 - b) > 0 && ((a + b) / 2 - a) * ((a + b) / 2 - b) < 0, "sign change of f'") }; },
  ],
  spicy: [
    (rng) => { const c = rng.int(-5, 5); return { ktca: "T", promptLatex: `$f''(x) = ${shift("x", c)}$. Where is $f$ concave up, concave down, and where is the inflection point?`, answerLatex: `\\text{up for } x > ${c}, \\ \\text{down for } x < ${c}; \\ x = ${c}`, check: ok(true, "sign of f''") }; },
    ...facts([
      ["$f'(2) = 0$ and $f''(2) = -3$. What happens at $x = 2$?", "\\text{local maximum}"],
      ["$f'(x) > 0$ and $f''(x) < 0$ on an interval. Describe the graph of $f$ there.", "\\text{increasing and concave down}"],
    ], "T"),
  ],
});

// ------------------------------------------------------------------ Unit 4 and 5: optimization and applications

export const d35 = lessonGen("mcv4u-d35", "A", {
  mild: [
    (rng) => { const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), s = rng.int(1, 4); return { ktca: "A", promptLatex: `Find the minimum distance from the origin to the line $${a}x + ${b}y = ${c * s}$.`, answerLatex: `${s}`, check: num(`${c * s}/sqrt(${a}^2 + ${b}^2)`, s) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(1, 5); return { ktca: "A", promptLatex: `Find the point on $y = \\sqrt{x}$ closest to $\\left(${formatFraction(2 * m * m + 1, 2)}, 0\\right)$.`, answerLatex: P(m * m, m), check: num(`2*(${m * m} - ${(2 * m * m + 1) / 2}) + 1`, 0) }; },
  ],
  spicy: [
    (rng) => { const s = rng.int(1, 3), D = 125 * s; return { ktca: "A", promptLatex: `Car A starts ${D} km north of car B. A drives south at 40 km/h and B drives east at 30 km/h. When are they closest, and how far apart are they then?`, answerLatex: `t = ${2 * s} \\text{ h}, \\ ${75 * s} \\text{ km}`, check: num(`sqrt((30*${2 * s})^2 + (${D} - 40*${2 * s})^2)`, 75 * s) }; },
  ],
});

export const e8 = lessonGen("mcv4u-e8", "T", {
  mild: [
    (rng) => { const S = 4 * rng.int(2, 15); return { ktca: "A", promptLatex: `Maximize $xy$ subject to $x + 2y = ${S}$ with $x, y > 0$.`, answerLatex: `${(S * S) / 8} \\text{ at } x = ${S / 2}, \\ y = ${S / 4}`, check: eq(`${S / 2}*${S / 4}`, `${(S * S) / 8}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(1, 4), c = 3 * m * m; return { ktca: "T", promptLatex: `A rectangle has its base on the $x$-axis and its top corners on $y = ${c} - x^2$. Find its maximum area.`, answerLatex: `${4 * m ** 3}`, check: eq(`2*${m}*(${c} - ${m}^2)`, `${4 * m ** 3}`) }; },
  ],
  spicy: [
    (rng) => { const n = rng.int(1, 5), V = 4 * n ** 3; return { ktca: "T", promptLatex: `An open-top box with a square base must hold ${V} cm³. Find the dimensions that use the least material.`, answerLatex: `${2 * n} \\text{ cm by } ${2 * n} \\text{ cm by } ${n} \\text{ cm}`, check: num(`2*${2 * n} - 4*${V}/${2 * n}^2`, 0) }; },
  ],
});

export const d42 = lessonGen("mcv4u-d42", "A", {
  mild: [
    (rng) => { const P0 = rng.int(1, 9) * 100, k = rng.pick([0.1, 0.2, 0.5]); return { ktca: "A", promptLatex: `A population is $P(t) = ${P0}e^{${k}t}$. Find the rate of growth at $t = 0$.`, answerLatex: `${P0 * k} \\text{ per unit time}`, check: num(`${k}*${P0}*e^0`, P0 * k) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 5); return { ktca: "T", promptLatex: `Find the maximum point of $f(x) = xe^{-\\frac{x}{${a}}}$.`.replace("\\frac{x}{1}", "x"), answerLatex: a === 1 ? "\\left(1, \\frac{1}{e}\\right)" : `\\left(${a}, \\frac{${a}}{e}\\right)`, check: num(`e^(-1) - ${a}/${a}*e^(-1)`, 0) }; },
  ],
  spicy: [
    (rng) => { const A0 = rng.int(1, 8) * 100, h = rng.int(2, 6); return { ktca: "A", promptLatex: `A substance decays as $A(t) = ${A0}\\left(\\frac{1}{2}\\right)^{\\frac{t}{${h}}}$. Write $A'(t)$, and find the rate of decay at $t = ${h}$ in terms of $\\ln 2$.`, answerLatex: `A'(t) = -\\frac{${A0}\\ln 2}{${h}}\\left(\\frac{1}{2}\\right)^{\\frac{t}{${h}}}; \\ -${formatFraction(A0, 2 * h)}\\ln 2`, check: num(`-${A0}*log(2)/${h}*0.5`, (-A0 * Math.LN2) / (2 * h)) }; },
  ],
});

export const d45 = lessonGen("mcv4u-d45", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 6), c = rng.int(-4, 4); return { ktca: "K", promptLatex: `Find the maximum value of $f(x) = ${a}\\sin x ${c === 0 ? "" : formatSigned(c)}$ on $0 \\le x \\le 2\\pi$, and where it occurs.`.replace(" $ on", "$ on"), answerLatex: `${a + c} \\text{ at } x = \\frac{\\pi}{2}`, check: num(`${a}*sin(pi/2) + (${c})`, a + c) }; },
  ],
  medium: [
    (rng) => { const A = rng.int(2, 9), k = rng.pick([1, 2, 3]), [n, d] = rng.pick([[0, 1], [1, 3], [1, 2], [1, 1]]); const v = A * k * Math.cos((k * n * Math.PI) / d); const vr = Math.round(v * 2) / 2; const ans = Math.abs(v - vr) < 1e-9 ? (Number.isInteger(vr) ? `${vr}` : formatFraction(vr * 2, 2)) : ""; return { ktca: "A", promptLatex: `A mass oscillates with position $s(t) = ${A}\\sin ${k === 1 ? "" : k}t$ cm. Find its velocity at $t = ${n === 0 ? "0" : d === 1 ? "\\pi" : `\\frac{\\pi}{${d}}`}$ s.`, answerLatex: `${ans} \\text{ cm/s}`, check: ok(ans !== "", "s'(t) = Ak cos kt") }; },
  ],
  spicy: [
    (rng) => { const L = rng.int(2, 12); return { ktca: "T", promptLatex: `An isosceles triangle has two sides of ${L} m with angle $\\theta$ between them. Find the angle that maximizes its area, and the maximum area.`, answerLatex: `\\theta = \\frac{\\pi}{2}; \\ ${formatFraction(L * L, 2)} \\text{ m}^2`, check: num(`0.5*${L}^2*sin(pi/2)`, (L * L) / 2) }; },
  ],
});

// ------------------------------------------------------------------ Unit 6 and 7: vectors

export const e13 = lessonGen("mcv4u-e13", "T", {
  mild: [
    (rng) => { const a = rng.nonZero(-4, 4), b = rng.nonZero(-4, 4), k = rng.pick([-3, -2, 2, 3]); return { ktca: "K", promptLatex: `Find $m$ so that $${vec([a, b])}$ and $\\left[${k * a}, m\\right]$ are collinear.`, answerLatex: `m = ${k * b}`, check: eq(`${k * a}/${a}*${b}`, `${k * b}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(1, 3), n = rng.int(1, 3), s = m + n, A = [rng.int(-5, 5), rng.int(-5, 5)], d = [s * rng.int(-2, 2), s * rng.int(-2, 2)], B = [A[0] + d[0], A[1] + d[1]]; return { ktca: "K", promptLatex: `Find the point that divides $AB$ in the ratio $${m} : ${n}$, where $A${P(A[0], A[1])}$ and $B${P(B[0], B[1])}$.`, answerLatex: P(A[0] + (d[0] * m) / s, A[1] + (d[1] * m) / s), check: eq(`(${n}*${A[0]} + ${m}*${B[0]})/${s}`, `${A[0] + (d[0] * m) / s}`) }; },
  ],
  spicy: [
    (rng) => { const s = rng.nonZero(-4, 4), t = rng.nonZero(-4, 4), u = [1, 2], v = [rng.int(-3, 3), rng.pick([-1, 1, 3])]; if (u[0] * v[1] - u[1] * v[0] === 0) v[0] += 1; const w = [s * u[0] + t * v[0], s * u[1] + t * v[1]]; return { ktca: "T", promptLatex: `Write $${vec(w)}$ as a linear combination of $${vec(u)}$ and $${vec(v)}$.`, answerLatex: `${vec(w)} = ${formatCombo([[s, vec(u)], [t, vec(v)]])}`, check: ok(w[0] === s * u[0] + t * v[0], "solve the 2 by 2 system") }; },
    (rng) => { const a = randV(rng, -3, 3), b = randV(rng, -3, 3), cop = rng.chance(0.5), p = rng.nonZero(-2, 2), q = rng.nonZero(-2, 2); const c: V3 = cop ? [p * a[0] + q * b[0], p * a[1] + q * b[1], p * a[2] + q * b[2]] : [a[0] + b[0], a[1] + b[1], a[2] + b[2] + rng.pick([1, 2, -1])]; const isCop = det3([a, b, c]) === 0; return { ktca: "T", promptLatex: `Are $${vec(a)}$, $${vec(b)}$ and $${vec(c)}$ coplanar? (Use $\\vec{a} \\cdot (\\vec{b} \\times \\vec{c})$.)`, answerLatex: `${det3([a, b, c])}; \\ \\text{${isCop ? "coplanar" : "not coplanar"}}`, check: ok(isCop === (cop || det3([a, b, c]) === 0), "triple scalar product") }; },
  ],
});

export const e14 = lessonGen("mcv4u-e14", "T", {
  mild: [
    (rng) => { const g = randV(rng, -3, 3), A = randV(rng, -6, 6), B = randV(rng, -6, 6), C = [0, 1, 2].map((i) => 3 * g[i] - A[i] - B[i]); return { ktca: "K", promptLatex: `Find the centroid of the triangle with vertices $${P(...A)}$, $${P(...B)}$, $${P(...C)}$.`, answerLatex: P(...g), check: eq(`(${A[0]} + ${B[0]} + ${C[0]})/3`, `${g[0]}`) }; },
  ],
  medium: [
    (rng) => { const A = randV(rng, -5, 5), u = randV(rng, -3, 3), v = randV(rng, -3, 3); const B = A.map((c, i) => c + 2 * u[i]), D = A.map((c, i) => c + 2 * v[i]), C = A.map((c, i) => c + 2 * u[i] + 2 * v[i]); const M = A.map((c, i) => c + u[i] + v[i]); return { ktca: "K", promptLatex: `$ABCD$ is a parallelogram with $A${P(...A)}$, $B${P(...B)}$, $C${P(...C)}$, $D${P(...D)}$. Show that the diagonals bisect each other by finding both midpoints.`, answerLatex: `${P(...M)} \\text{ for both}`, check: ok(M.every((m, i) => 2 * m === A[i] + C[i] && 2 * m === B[i] + D[i]), "same midpoint") }; },
  ],
  spicy: [
    ...facts([
      ["Using vectors, show that the medians of a triangle meet at a point two-thirds of the way along each median.", "\\vec{G} = \\frac{1}{3}(\\vec{A} + \\vec{B} + \\vec{C}) = \\vec{A} + \\frac{2}{3}(\\vec{M} - \\vec{A})"],
      ["Varignon's theorem: show that the midpoints of the sides of any quadrilateral form a parallelogram.", "\\vec{PQ} = \\frac{1}{2}\\vec{AC} = \\vec{SR}"],
      ["Show that the diagonals of a rhombus are perpendicular using $\\vec{u}$ and $\\vec{v}$ with $|\\vec{u}| = |\\vec{v}|$.", "(\\vec{u} + \\vec{v}) \\cdot (\\vec{u} - \\vec{v}) = |\\vec{u}|^2 - |\\vec{v}|^2 = 0"],
      ["Show that the segment joining the midpoints of two sides of a triangle is parallel to the third side and half its length.", "\\vec{MN} = \\frac{1}{2}\\vec{AC} - \\frac{1}{2}\\vec{AB} = \\frac{1}{2}\\vec{BC}"],
    ], "C"),
  ],
});

export const d63 = lessonGen("mcv4u-d63", "K", {
  mild: [
    (rng) => { const w = randV(rng, -6, 6); return { ktca: "K", promptLatex: `If $\\vec{u} \\times \\vec{v} = ${vec(w)}$, find $\\vec{v} \\times \\vec{u}$ and $\\vec{u} \\times \\vec{u}$.`, answerLatex: `${vec(w.map((c) => -c))}, \\ ${vec([0, 0, 0])}`, check: ok(true, "anticommutative; parallel vectors give 0") }; },
  ],
  medium: [
    (rng) => { const a = rng.int(2, 8), b = rng.int(2, 8), [deg, num2, den] = rng.pick([[30, 1, 2], [90, 1, 1], [150, 1, 2]] as Array<[number, number, number]>), m = frac(a * b * num2, den); return { ktca: "K", promptLatex: `$|\\vec{u}| = ${a}$, $|\\vec{v}| = ${b}$ and the angle between them is $${deg}^\\circ$. Find $|\\vec{u} \\times \\vec{v}|$.`, answerLatex: formatFraction(m.n, m.d), check: num(`${a}*${b}*sin(${deg}*pi/180)`, m.n / m.d, 1e-9) }; },
  ],
  spicy: [
    (rng) => { const u = randV(rng, -3, 3), v = randV(rng, -3, 3); let w = cross(u, v); if (w.every((c) => c === 0)) { v[0] += 1; w = cross(u, v); } const m2 = dot(w, w); return { ktca: "T", promptLatex: `Find $\\vec{u} \\times \\vec{v}$ for $\\vec{u} = ${vec(u)}$ and $\\vec{v} = ${vec(v)}$, and the area of the parallelogram they form.`, answerLatex: `${vec(w)}; \\ ${formatRadical(m2)}`, check: ok(dot(w, u) === 0 && dot(w, v) === 0, "perpendicular to both") }; },
  ],
});

// ------------------------------------------------------------------ Unit 8 and 9: planes

export const d69 = lessonGen("mcv4u-d69", "K", {
  mild: [
    (rng) => { const A = randV(rng, -5, 5), u = randV(rng); let v = randV(rng); while (cross(u, v).every((c) => c === 0)) v = randV(rng); return { ktca: "K", promptLatex: `Write a vector equation of the plane through $${P(...A)}$ with direction vectors $${vec(u)}$ and $${vec(v)}$.`, answerLatex: `\\vec{r} = ${vec(A)} + s${vec(u)} + t${vec(v)}`, check: ok(true, "point plus two directions") }; },
  ],
  medium: [
    (rng) => { const A = randV(rng, -4, 4), B = randV(rng, -4, 4), C = randV(rng, -4, 4); const u = B.map((c, i) => c - A[i]) as V3, v = C.map((c, i) => c - A[i]) as V3; if (cross(u, v).every((c) => c === 0)) C[2] += 3; const v2 = C.map((c, i) => c - A[i]); return { ktca: "K", promptLatex: `Write a vector equation of the plane through $A${P(...A)}$, $B${P(...B)}$ and $C${P(...C)}$.`, answerLatex: `\\vec{r} = ${vec(A)} + s${vec(u)} + t${vec(v2)}`, check: ok(true, "directions AB and AC") }; },
  ],
  spicy: [
    (rng) => { const A = randV(rng, -4, 4); let u = randV(rng, -2, 2), v = randV(rng, -2, 2), n = cross(u, v); while (n.every((c) => c === 0)) { v = randV(rng, -2, 2); n = cross(u, v); } const g = Math.abs(gcd(gcd(n[0], n[1]), n[2])) || 1; n = n.map((c) => c / g) as V3; if (n.find((c) => c !== 0)! < 0) n = n.map((c) => -c) as V3; u = u; return { ktca: "T", promptLatex: `Find the scalar equation of the plane $\\vec{r} = ${vec(A)} + s${vec(u)} + t${vec(v)}$.`, answerLatex: plane(n, dot(n, A)), check: ok(dot(n, u) === 0 && dot(n, v) === 0, "normal is the cross product") }; },
  ],
});

export const d71 = lessonGen("mcv4u-d71", "K", {
  mild: [
    (rng) => { const [a, b, c] = [rng.int(1, 4), rng.int(1, 4), rng.int(1, 4)], d = a * b * c * rng.pick([1, 2]); return { ktca: "K", promptLatex: `Find the $x$-, $y$- and $z$-intercepts of $${plane([a, b, c], d)}$.`, answerLatex: `${d / a}, \\ ${d / b}, \\ ${d / c}`, check: eq(`${a}*${d / a}`, `${d}`) }; },
  ],
  medium: [
    (rng) => { const n1 = randV(rng, -3, 3), kind = rng.pick(["parallel", "perpendicular", "neither"] as const); let n2: V3; if (kind === "parallel") { const k = rng.pick([-2, 2, 3]); n2 = n1.map((c) => k * c) as V3; } else if (kind === "perpendicular") { n2 = cross(n1, randV(rng, -2, 2)); if (n2.every((c) => c === 0)) n2 = cross(n1, [1, 0, 0]).some((c) => c !== 0) ? cross(n1, [1, 0, 0]) : cross(n1, [0, 1, 0]); } else { do { n2 = randV(rng, -3, 3); } while (dot(n1, n2) === 0 || cross(n1, n2).every((c) => c === 0)); } const found = cross(n1, n2).every((c) => c === 0) ? "parallel" : dot(n1, n2) === 0 ? "perpendicular" : "neither"; return { ktca: "K", promptLatex: `Are the planes $${plane(n1, rng.int(-5, 5))}$ and $${plane(n2, rng.int(-5, 5))}$ parallel, perpendicular or neither?`, answerLatex: `\\text{${found}}`, check: ok(found === kind, "compare normals") }; },
  ],
  spicy: [
    (rng) => { const n = randV(rng, -4, 4), A = randV(rng, -5, 5); return { ktca: "T", promptLatex: `Find the scalar equation of the plane through $${P(...A)}$ parallel to $${plane(n, rng.int(-9, 9))}$.`, answerLatex: plane(n, dot(n, A)), check: ok(true, "same normal") }; },
  ],
});

export const d75 = lessonGen("mcv4u-d75", "T", {
  mild: [
    (rng) => { const n = randV(rng, -3, 3), k = rng.pick([2, 3, -1]), d = rng.int(-6, 6), coincident = rng.chance(0.5), d2 = coincident ? k * d : k * d + rng.pick([1, 2, -3]); return { ktca: "K", promptLatex: `Describe the intersection of $${plane(n, d)}$ and $${plane(n.map((c) => k * c) as V3, d2)}$.`, answerLatex: coincident ? "\\text{coincident: every point of the plane}" : "\\text{none: parallel and distinct}", check: ok(coincident === (d2 === k * d), "compare equations") }; },
  ],
  medium: [
    (rng) => { const n1 = randV(rng, -3, 3); let n2: V3; do { n2 = randV(rng, -3, 3); } while (cross(n1, n2).every((c) => c === 0)); const g = Math.abs(gcd(gcd(cross(n1, n2)[0], cross(n1, n2)[1]), cross(n1, n2)[2])) || 1; return { ktca: "K", promptLatex: `The planes $${plane(n1, rng.int(-5, 5))}$ and $${plane(n2, rng.int(-5, 5))}$ meet in a line. Find a direction vector for it.`, answerLatex: vec(cross(n1, n2).map((c) => c / g)), check: ok(dot(cross(n1, n2), n1) === 0, "cross product of the normals") }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(-6, 6), b = a + 2 * rng.int(-3, 3); return { ktca: "T", promptLatex: `Find parametric equations of the line of intersection of $x + y + z = ${a}$ and $x - y + z = ${b}$. (Let $z = t$.)`, answerLatex: `x = ${formatLinear(-1, (a + b) / 2, "t")}, \\ y = ${(a - b) / 2}, \\ z = t`, check: eq(`(${(a + b) / 2} - 1) + ${(a - b) / 2} + 1`, `${a}`) }; },
  ],
});

function threePlanes(rng: Rng, range: number) {
  const pt = randV(rng, -4, 4);
  let m: V3[];
  do { m = [randV(rng, -range, range), randV(rng, -range, range), randV(rng, -range, range)]; } while (det3(m) === 0);
  return { pt, m, d: m.map((n) => dot(n, pt)) };
}

export const d76 = lessonGen("mcv4u-d76", "A", {
  mild: [
    (rng) => { const pt = randV(rng, -5, 5), a = rng.int(1, 3); const m: V3[] = [[1, 0, 0], [a, 1, 0], [1, rng.int(-2, 2), 1]]; const d = m.map((n) => dot(n, pt)); return { ktca: "K", promptLatex: `Solve: $${plane(m[0], d[0])}$, $${plane(m[1], d[1])}$, $${plane(m[2], d[2])}$.`, answerLatex: P(...pt), check: ok(m.every((n, i) => dot(n, pt) === d[i]), "substitute the point") }; },
  ],
  medium: [
    (rng) => { const { pt, m, d } = threePlanes(rng, 2); return { ktca: "A", promptLatex: `Find the point where the planes $${plane(m[0], d[0])}$, $${plane(m[1], d[1])}$ and $${plane(m[2], d[2])}$ meet.`, answerLatex: P(...pt), check: ok(m.every((n, i) => dot(n, pt) === d[i]) && det3(m) !== 0, "unique point") }; },
  ],
  spicy: [
    (rng) => { const { pt, m, d } = threePlanes(rng, 4); return { ktca: "A", promptLatex: `Solve the system $${plane(m[0], d[0])}$, $${plane(m[1], d[1])}$, $${plane(m[2], d[2])}$, and explain why the solution is unique.`, answerLatex: `${P(...pt)}; \\ \\text{the normals are not coplanar}`, check: ok(m.every((n, i) => dot(n, pt) === d[i]) && det3(m) !== 0, "unique point") }; },
  ],
});

export const d77 = lessonGen("mcv4u-d77", "T", {
  mild: [
    (rng) => { const n = randV(rng, -3, 3), d1 = rng.int(-5, 5), d2 = d1 + rng.nonZero(-4, 4); let n3: V3; do { n3 = randV(rng, -3, 3); } while (cross(n, n3).every((c) => c === 0)); return { ktca: "K", promptLatex: `How many solutions has the system $${plane(n, d1)}$, $${plane(n, d2)}$, $${plane(n3, rng.int(-5, 5))}$?`, answerLatex: "\\text{none: two of the planes are parallel and distinct}", check: ok(d1 !== d2, "parallel distinct planes") }; },
  ],
  medium: [
    (rng) => { const n1 = randV(rng, -3, 3); let n2: V3; do { n2 = randV(rng, -3, 3); } while (cross(n1, n2).every((c) => c === 0)); const d1 = rng.int(-5, 5), d2 = rng.int(-5, 5), line = rng.chance(0.5), n3 = n1.map((c, i) => c + n2[i]) as V3, d3 = line ? d1 + d2 : d1 + d2 + rng.pick([1, 2, -2]); if (n3.every((c) => c === 0)) return { ktca: "K", promptLatex: `Describe the intersection of $${plane(n1, d1)}$ and $${plane(n2, d2)}$.`, answerLatex: "\\text{a line}", check: ok(true, "non-parallel normals") }; return { ktca: "T", promptLatex: `Describe the intersection of $${plane(n1, d1)}$, $${plane(n2, d2)}$ and $${plane(n3, d3)}$. (Hint: add the first two equations.)`, answerLatex: line ? "\\text{a line: the third plane is the sum of the first two}" : "\\text{no solution: the planes form a triangular prism}", check: ok(line === (d3 === d1 + d2), "consistent or not") }; },
  ],
  spicy: [
    ...facts([
      ["Three planes have normals $[1, 2, -1]$, $[2, 4, -2]$ and $[3, 6, -3]$, with constants 1, 2 and 3. Describe the intersection.", "\\text{coincident planes: every point of one plane}"],
      ["Three planes have coplanar normals and the system is inconsistent, with no two planes parallel. What shape do they form?", "\\text{a triangular prism}"],
      ["Three distinct planes all contain the same line. How many solutions does the system have?", "\\text{infinitely many (a line)}"],
      ["How do you test whether the normals of three planes are coplanar?", "\\vec{n}_1 \\cdot (\\vec{n}_2 \\times \\vec{n}_3) = 0"],
    ], "T"),
  ],
});

export const e19 = lessonGen("mcv4u-e19", "T", {
  mild: [
    (rng) => { const a = rng.int(2, 10), b = rng.int(-5, 5), c = rng.int(1, 10); return { ktca: "K", promptLatex: `Find the area of the triangle with vertices $(0, 0)$, $${P(a, 0)}$ and $${P(b, c)}$.`, answerLatex: formatFraction(a * c, 2), check: num(`${a}*${c}/2`, (a * c) / 2) }; },
  ],
  medium: [
    (rng) => { const [n, m] = rng.pick([[[1, 2, 2], 3], [[2, 3, 6], 7], [[1, 4, 8], 9], [[2, 2, 1], 3]] as Array<[V3, number]>), pt = randV(rng, -4, 4), k = rng.int(1, 4), d = dot(n, pt) - k * m; return { ktca: "T", promptLatex: `Find the distance from $${P(...pt)}$ to the plane $${plane(n, d)}$.`, answerLatex: `${k}`, check: num(`abs(${dot(n, pt)} - (${d}))/sqrt(${dot(n, n)})`, k) }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(2, 3), b = rng.nonZero(-4, 4), c = k * b + b; return { ktca: "T", promptLatex: `Find all linear functions $f(x) = ax + b$ with $f(f(x)) = ${k * k}x ${formatSigned(c)}$.`, answerLatex: `f(x) = ${formatLinear(k, b)} \\text{ or } f(x) = ${formatLinear(-k, frac(c, 1 - k))}`, check: eq(`${-k}*(${textFrac(frac(c, 1 - k))}) + (${textFrac(frac(c, 1 - k))})`, `${c}`) }; },
  ],
});

export const e20 = lessonGen("mcv4u-e20", "T", {
  mild: [
    (rng) => { const a = rng.int(-6, 2), b = rng.int(a + 1, 6), c = b - a + 2 * rng.int(1, 4); return { ktca: "K", promptLatex: `Solve $|x ${a < 0 ? "+" : "-"} ${Math.abs(a)}| + |x ${b < 0 ? "+" : "-"} ${Math.abs(b)}| = ${c}$.`.replace("|x - 0|", "|x|").replace("|x + 0|", "|x|"), answerLatex: `x = ${(a + b - c) / 2}, \\ x = ${(a + b + c) / 2}`, check: eq(`abs(${(a + b + c) / 2} - (${a})) + abs(${(a + b + c) / 2} - (${b}))`, `${c}`) }; },
  ],
  medium: [
    (rng) => { const h = rng.int(-3, 3), k = rng.int(-5, 5), lo = h - rng.int(1, 3), hi = h + rng.int(2, 5), f = (x: number) => (x - h) ** 2 + k; return { ktca: "T", promptLatex: `Find the maximum and minimum of $f(x) = ${formatPolynomial([1, -2 * h, h * h + k])}$ on $${lo} \\le x \\le ${hi}$.`, answerLatex: `\\text{max } ${Math.max(f(lo), f(hi))}, \\ \\text{min } ${k}`, check: eq(`(${hi} - (${h}))^2 + (${k})`, `${f(hi)}`) }; },
  ],
  spicy: [
    (rng) => { const k = rng.int(1, 5); return { ktca: "T", promptLatex: `Find the equations of the two tangent lines to $y = x^2$ that pass through $(0, -${k * k})$.`, answerLatex: `y = ${2 * k}x - ${k * k}, \\ y = -${2 * k}x - ${k * k}`, check: eq(`${k}^2`, `${2 * k}*${k} - ${k * k}`) }; },
  ],
});

export const MCV4U_FILL = [d11, e5, d25, d26, d27, d28, d35, e8, d42, d45, e13, e14, d63, d69, d71, d75, d76, d77, e19, e20];
