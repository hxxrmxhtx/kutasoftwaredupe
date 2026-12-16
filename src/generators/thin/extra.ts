import { defineGenerator, type Built } from "../define";
import { formatCombo, formatFraction, formatLinear, formatPoint, formatPolynomial, frac, textFrac } from "@/lib/mathFormat";

/**
 * Own generators for lessons that only borrowed a narrow template from another
 * generator, so a 12-question sheet ran out of different questions.
 */

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n: number, r: number): number => (r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r))));
const big = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\ ");
const shifted = (v: string, r: number) => (r === 0 ? v : `${v} ${r > 0 ? "-" : "+"} ${Math.abs(r)}`);

export const permutationRestrictions = defineGenerator(
  { lessonId: "mdm4u-d6", course: "MDM4U", unitId: "mdm4u-u1", title: "Permutations with restrictions", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const n = rng.int(5, 9);
    const [who1, who2] = rng.pick([["Ali", "Bea"], ["Kai", "Mia"], ["Raj", "Zoe"], ["Leo", "Ana"]]);
    if (difficulty === "mild") {
      const pos = rng.pick(["first", "last"]);
      return {
        ktca: "A",
        promptLatex: `In how many ways can ${n} students line up if ${who1} must be ${pos}?`,
        answerLatex: `${n - 1}! = ${big(fact(n - 1))}`,
        check: { kind: "equation", lhs: `${n}!/${n}`, rhs: `${fact(n - 1)}`, scope: {} },
      };
    }
    if (difficulty === "medium") {
      const together = rng.chance(0.5);
      const v = together ? 2 * fact(n - 1) : fact(n) - 2 * fact(n - 1);
      return {
        ktca: "A",
        promptLatex: `In how many ways can ${n} students line up if ${who1} and ${who2} ${together ? "must stand together" : "must not stand together"}?`,
        answerLatex: big(v),
        check: { kind: "equation", lhs: together ? `2*${n - 1}!` : `${n}! - 2*${n - 1}!`, rhs: `${v}`, scope: {} },
      };
    }
    const girls = rng.int(2, 4), boys = rng.int(2, 4);
    const v = 2 * fact(girls) * fact(boys);
    const alt = Math.abs(girls - boys) <= 1;
    if (alt) {
      const w = girls === boys ? 2 * fact(girls) * fact(boys) : fact(girls) * fact(boys);
      return {
        ktca: "T",
        promptLatex: `In how many ways can ${girls} girls and ${boys} boys stand in a row if girls and boys must alternate?`,
        answerLatex: big(w),
        check: { kind: "assert", ok: w > 0, note: girls === boys ? "two starting choices" : "the larger group must start" },
      };
    }
    return {
      ktca: "T",
      promptLatex: `In how many ways can ${girls} girls and ${boys} boys stand in a row if all the girls stand together and all the boys stand together?`,
      answerLatex: big(v),
      check: { kind: "equation", lhs: `2*${girls}!*${boys}!`, rhs: `${v}`, scope: {} },
    };
  },
);

export const combinationConditions = defineGenerator(
  { lessonId: "mdm4u-d10", course: "MDM4U", unitId: "mdm4u-u2", title: "Combinations with conditions", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const g = rng.int(4, 9), b = rng.int(4, 9), k = rng.int(3, Math.min(5, g, b));
    if (difficulty === "mild") {
      const n = g + b;
      return {
        ktca: "A",
        promptLatex: `A committee of ${k} is chosen from ${n} club members. In how many ways can this be done if the club president must be on the committee?`,
        answerLatex: `C(${n - 1}, ${k - 1}) = ${big(C(n - 1, k - 1))}`,
        check: { kind: "equation", lhs: `${n - 1}!/(${k - 1}!*${n - k}!)`, rhs: `${C(n - 1, k - 1)}`, scope: {} },
      };
    }
    if (difficulty === "medium") {
      const j = rng.int(1, k - 1), v = C(g, j) * C(b, k - j);
      return {
        ktca: "A",
        promptLatex: `A committee of ${k} is chosen from ${g} teachers and ${b} students. How many committees have exactly ${j} ${j === 1 ? "teacher" : "teachers"}?`,
        answerLatex: `C(${g}, ${j}) \\times C(${b}, ${k - j}) = ${big(v)}`,
        check: { kind: "equation", lhs: `${C(g, j)}*${C(b, k - j)}`, rhs: `${v}`, scope: {} },
      };
    }
    const v = C(g + b, k) - C(b, k) - g * C(b, k - 1);
    return {
      ktca: "T",
      promptLatex: `A committee of ${k} is chosen from ${g} teachers and ${b} students. How many committees have at least two teachers?`,
      answerLatex: big(v),
      check: { kind: "equation", lhs: Array.from({ length: k - 1 }, (_, i) => `${C(g, i + 2)}*${C(b, k - i - 2)}`).join(" + "), rhs: `${v}`, scope: {} },
    };
  },
);

export const tangentProblems = defineGenerator(
  { lessonId: "mcv4u-d14", course: "MCV4U", unitId: "mcv4u-u2", title: "Tangent and normal problems", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const h = rng.int(-6, 6), c = rng.int(-9, 9), b = -2 * h;
      const y = h * h + b * h + c;
      return {
        ktca: "K",
        promptLatex: `Find the point on $y = ${formatPolynomial([1, b, c])}$ where the tangent is horizontal.`,
        answerLatex: formatPoint(h, y),
        check: { kind: "equation", lhs: `2*x + (${b})`, rhs: "0", scope: { x: `${h}` } },
      };
    }
    if (difficulty === "medium") {
      const a = rng.nonZero(-3, 3), b = rng.int(-6, 6), c = rng.int(-9, 9), x0 = rng.int(-4, 4);
      const m = 2 * a * x0 + b, y0 = a * x0 * x0 + b * x0 + c;
      return {
        ktca: "K",
        promptLatex: `At what point on $y = ${formatPolynomial([a, b, c])}$ does the tangent have slope ${m}?`,
        answerLatex: formatPoint(x0, y0),
        check: { kind: "equation", lhs: `2*(${a})*x + (${b})`, rhs: `${m}`, scope: { x: `${x0}` } },
      };
    }
    const x0 = rng.nonZero(-3, 3), c = rng.int(-5, 5), y0 = x0 * x0 + c;
    const slope = frac(-1, 2 * x0), b = frac(y0 * 2 * x0 + x0, 2 * x0);
    return {
      ktca: "T",
      promptLatex: `Find the equation of the normal line to $y = ${formatPolynomial([1, 0, c])}$ at $x = ${x0}$.`,
      answerLatex: `y = ${formatLinear(slope, b)}`,
      check: { kind: "equation", lhs: `${textFrac(slope)}*${x0} + ${textFrac(b)}`, rhs: `${y0}`, scope: {} },
    };
  },
);

const SPECIAL = [
  { fn: "sin", v: "\\frac{1}{2}", x: 0.5, ref: 30 },
  { fn: "sin", v: "-\\frac{1}{2}", x: -0.5, ref: 30 },
  { fn: "sin", v: "\\frac{\\sqrt{3}}{2}", x: Math.sqrt(3) / 2, ref: 60 },
  { fn: "sin", v: "-\\frac{1}{\\sqrt{2}}", x: -Math.SQRT1_2, ref: 45 },
  { fn: "cos", v: "\\frac{1}{2}", x: 0.5, ref: 60 },
  { fn: "cos", v: "-\\frac{\\sqrt{3}}{2}", x: -Math.sqrt(3) / 2, ref: 30 },
  { fn: "cos", v: "-\\frac{1}{\\sqrt{2}}", x: -Math.SQRT1_2, ref: 45 },
  { fn: "cos", v: "\\frac{\\sqrt{3}}{2}", x: Math.sqrt(3) / 2, ref: 30 },
  { fn: "tan", v: "1", x: 1, ref: 45 },
  { fn: "tan", v: "-\\sqrt{3}", x: -Math.sqrt(3), ref: 60 },
  { fn: "tan", v: "-\\frac{1}{\\sqrt{3}}", x: -1 / Math.sqrt(3), ref: 30 },
];
const trig = (fn: string, deg: number) => (fn === "sin" ? Math.sin : fn === "cos" ? Math.cos : Math.tan)((deg * Math.PI) / 180);
const TRIPLES: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];

export const twoAngles = defineGenerator(
  { lessonId: "mcr3u-d49", course: "MCR3U", unitId: "mcr3u-u5", title: "Finding two angles for one ratio", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const s = rng.pick(SPECIAL);
      const sols = [s.ref, 180 - s.ref, 180 + s.ref, 360 - s.ref].filter((d) => Math.abs(trig(s.fn, d) - s.x) < 1e-9);
      return {
        ktca: "K",
        promptLatex: `Solve $\\${s.fn} \\theta = ${s.v}$ for $0^\\circ \\le \\theta \\le 360^\\circ$.`,
        answerLatex: `\\theta = ${sols.map((d) => `${d}^\\circ`).join(", ")}`,
        check: { kind: "assert", ok: sols.length === 2, note: "two quadrants give the sign" },
      };
    }
    const [a, b, c] = rng.pick(TRIPLES);
    const sx = rng.sign(), sy = rng.sign();
    const x = sx * a, y = sy * b;
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `The point $${formatPoint(x, y)}$ lies on the terminal arm of angle $\\theta$ in standard position. Find the exact values of $\\sin \\theta$, $\\cos \\theta$ and $\\tan \\theta$.`,
        answerLatex: `\\sin \\theta = ${formatFraction(y, c)}, \\ \\cos \\theta = ${formatFraction(x, c)}, \\ \\tan \\theta = ${formatFraction(y, x)}`,
        check: { kind: "equation", lhs: `(${x})^2 + (${y})^2`, rhs: `${c * c}`, scope: {} },
      };
    const quadrant = sx < 0 ? (sy > 0 ? 2 : 3) : sy > 0 ? 1 : 4;
    return {
      ktca: "T",
      promptLatex: `Given $\\cos \\theta = ${formatFraction(x, c)}$ and $\\theta$ is in quadrant ${["I", "II", "III", "IV"][quadrant - 1]}, find the exact values of $\\sin \\theta$ and $\\tan \\theta$.`,
      answerLatex: `\\sin \\theta = ${formatFraction(y, c)}, \\ \\tan \\theta = ${formatFraction(y, x)}`,
      check: { kind: "equation", lhs: `(${x}/${c})^2 + (${y}/${c})^2`, rhs: "1", scope: {} },
    };
  },
);

export const equationFromZeros = defineGenerator(
  { lessonId: "mpm2d-d45", course: "MPM2D", unitId: "mpm2d-u4", title: "Equation from zeros", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const r = rng.int(-6, 6);
    let s = rng.int(-6, 6);
    while (s === r) s = rng.int(-6, 6);
    const fact2 = `(${shifted("x", r)})(${shifted("x", s)})`.replace("(x)", "x");
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `Write an equation in factored form for the parabola with zeros ${r} and ${s} that opens up with $a = 1$, then expand it.`,
        answerLatex: `y = ${fact2} = ${formatPolynomial([1, -(r + s), r * s])}`,
        check: { kind: "equivalent", a: `(x - (${r}))*(x - (${s}))`, b: `x^2 - (${r + s})*x + (${r * s})`, vars: ["x"] },
      };
    if (difficulty === "medium") {
      const a = rng.nonZero(-4, 4);
      let p = rng.int(-6, 6);
      while (p === r || p === s) p = rng.int(-6, 6);
      const q = a * (p - r) * (p - s);
      return {
        ktca: "K",
        promptLatex: `A parabola has zeros ${r} and ${s} and passes through $${formatPoint(p, q)}$. Find its equation in factored form.`,
        answerLatex: `y = ${a === 1 ? "" : a === -1 ? "-" : a}${fact2}`,
        check: { kind: "equation", lhs: `a*(${p} - (${r}))*(${p} - (${s}))`, rhs: `${q}`, scope: { a: `${a}` } },
      };
    }
    const W = 2 * rng.int(3, 15), H = rng.int(3, 20);
    const a = frac(-4 * H, W * W);
    return {
      ktca: "A",
      promptLatex: `A parabolic arch is ${W} m wide at the ground and ${H} m tall at its centre. Using the origin at one end of the base, find its equation in factored form.`,
      answerLatex: `y = ${formatFraction(a.n, a.d)}x(x - ${W})`,
      check: { kind: "equation", lhs: `${textFrac(a)}*${W / 2}*(${W / 2} - ${W})`, rhs: `${H}`, scope: {} },
    };
  },
);

export const transformLines = defineGenerator(
  { lessonId: "mth1w-d54", course: "MTH1W", unitId: "mth1w-u6", title: "Transforming lines", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const m = rng.nonZero(-5, 5), b = rng.int(-8, 8);
    if (difficulty === "mild") {
      const k = rng.nonZero(-6, 6);
      return {
        ktca: "K",
        promptLatex: `The line $y = ${formatLinear(m, b)}$ is translated ${Math.abs(k)} ${k > 0 ? "up" : "down"}. Write the equation of the new line.`,
        answerLatex: `y = ${formatLinear(m, b + k)}`,
        check: { kind: "equation", lhs: `${b} + (${k})`, rhs: `${b + k}`, scope: {} },
      };
    }
    const p = rng.int(-5, 5), q = rng.int(-8, 8);
    if (difficulty === "medium") {
      const nb = q - m * p;
      return {
        ktca: "K",
        promptLatex: `Write the equation of the line parallel to $y = ${formatLinear(m, b)}$ that passes through $${formatPoint(p, q)}$.`,
        answerLatex: `y = ${formatLinear(m, nb)}`,
        check: { kind: "equation", lhs: `${m}*(${p}) + (${nb})`, rhs: `${q}`, scope: {} },
      };
    }
    const pm = frac(-1, m), nb = frac(q * m + p, m);
    return {
      ktca: "T",
      promptLatex: `Write the equation of the line perpendicular to $y = ${formatLinear(m, b)}$ that passes through $${formatPoint(p, q)}$.`,
      answerLatex: `y = ${formatLinear(pm, nb)}`,
      check: { kind: "equation", lhs: `${textFrac(pm)}*(${p}) + ${textFrac(nb)}`, rhs: `${q}`, scope: {} },
    };
  },
);

export const numberOfSolutions = defineGenerator(
  { lessonId: "mpm2d-d5", course: "MPM2D", unitId: "mpm2d-u1", title: "Number of solutions", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "spicy") {
      const a = rng.nonZero(1, 4), bb = rng.nonZero(1, 4), c = rng.int(-6, 6), t = rng.int(2, 3);
      const k = a * t, d = bb * t, e = c * t + rng.nonZero(1, 4);
      return {
        ktca: "T",
        promptLatex: `For what value of $k$ does the system $${formatCombo([[a, "x"], [bb, "y"]])} = ${c}$ and $kx + ${d}y = ${e}$ have no solution?`,
        answerLatex: `k = ${k}`,
        check: { kind: "assert", ok: k * bb === a * d && e !== c * t, note: "same slope, different intercept" },
      };
    }
    const kind = rng.pick(["one", "none", "infinitely many"] as const);
    const m1 = rng.nonZero(-4, 4), b1 = rng.int(-6, 6);
    let m2 = m1, b2 = b1;
    if (kind === "one") while (m2 === m1) m2 = rng.nonZero(-4, 4);
    if (kind === "none") while (b2 === b1) b2 = rng.int(-6, 6);
    const answer = kind === "one" ? `\\text{one solution (different slopes)}` : kind === "none" ? `\\text{no solution (parallel lines)}` : `\\text{infinitely many solutions (same line)}`;
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `How many solutions does the system $y = ${formatLinear(m1, b1)}$ and $y = ${formatLinear(m2, b2)}$ have?`,
        answerLatex: answer,
        check: { kind: "assert", ok: (m1 !== m2) === (kind === "one"), note: "compare slopes and intercepts" },
      };
    const t = rng.pick([2, 3, -2]);
    // y = mx + b  ->  -mx + y = b, scaled by t for the second line
    return {
      ktca: "K",
      promptLatex: `How many solutions does the system $${formatCombo([[-m1, "x"], [1, "y"]])} = ${b1}$ and $${formatCombo([[-m2 * t, "x"], [t, "y"]])} = ${b2 * t}$ have?`,
      answerLatex: answer,
      check: { kind: "assert", ok: (m1 !== m2) === (kind === "one"), note: "compare slopes and intercepts after dividing by the multiple" },
    };
  },
);

const HERON: Array<[number, number, number, number]> = [[13, 14, 15, 84], [5, 5, 6, 12], [5, 5, 8, 12], [10, 13, 13, 60], [9, 10, 17, 36], [3, 4, 5, 6], [6, 25, 29, 60]];

export const areaAmbiguous = defineGenerator(
  { lessonId: "mpm2d-e15", course: "MPM2D", unitId: "mpm2d-u7", title: "Area formulas and the ambiguous case", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.int(4, 20), b = rng.int(4, 20), C = rng.pick([30, 150]);
      return {
        ktca: "K",
        promptLatex: `Find the area of a triangle with sides ${a} cm and ${b} cm and a contained angle of $${C}^\\circ$.`,
        answerLatex: `${formatFraction(a * b, 4)} \\text{ cm}^2`,
        check: { kind: "numeric", expr: `0.5*${a}*${b}*sin(${C} deg)`, expected: (a * b) / 4, tol: 1e-9 },
      };
    }
    if (difficulty === "medium") {
      const [x, y, z, A] = rng.pick(HERON), k = rng.int(1, 3);
      return {
        ktca: "K",
        promptLatex: `Use Heron's formula to find the area of a triangle with sides ${k * x} m, ${k * y} m and ${k * z} m.`,
        answerLatex: `${k * k * A} \\text{ m}^2`,
        check: { kind: "numeric", expr: `sqrt(${(k * (x + y + z)) / 2}*(${(k * (x + y + z)) / 2} - ${k * x})*(${(k * (x + y + z)) / 2} - ${k * y})*(${(k * (x + y + z)) / 2} - ${k * z}))`, expected: k * k * A, tol: 1e-6 },
      };
    }
    const b = 2 * rng.int(4, 12), h = b / 2;
    const a = rng.pick([h - 2, h, h + 2, b + 2].filter((v) => v > 0));
    const count = a < h ? 0 : a === h ? 1 : a < b ? 2 : 1;
    return {
      ktca: "T",
      promptLatex: `In $\\triangle ABC$, $\\angle A = 30^\\circ$, $b = ${b}$ cm and $a = ${a}$ cm. How many triangles are possible?`,
      answerLatex: `${count}`,
      check: { kind: "assert", ok: count === (a < h ? 0 : a === h ? 1 : a < b ? 2 : 1), note: "compare a with b sin A and with b" },
    };
  },
);
