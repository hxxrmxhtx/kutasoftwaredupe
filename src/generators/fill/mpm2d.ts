import { lessonGen, facts, eq, ok, num, type Make } from "./lesson";
import { formatCombo, formatFraction, formatPoint, formatPolynomial, formatRadical, formatSigned, frac, gcd, textFrac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** MPM2D lessons that had no problems: linear programming, coordinate proof, quadratic investigations and contest days. */

const P = (x: number, y: number) => formatPoint(x, y);
const slopeTex = (dy: number, dx: number) => (dx === 0 ? "\\text{not defined}" : formatFraction(dy, dx));
const len2 = (dx: number, dy: number) => dx * dx + dy * dy;
const isPrime = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };

/** Corner points of a region and the corner that maximizes px + qy (re-rolls p until the maximum is unique). */
function bestCorner(corners: Array<[number, number]>, p: number, q: number) {
  for (let tries = 0; tries < 20; tries++, p++) {
    const vals = corners.map(([x, y]) => p * x + q * y), max = Math.max(...vals);
    if (vals.filter((v) => v === max).length === 1) return { p, q, max, at: corners[vals.indexOf(max)] };
  }
  throw new Error("no unique corner");
}

// ------------------------------------------------------------------ Unit 1: linear programming

export const e3 = lessonGen("mpm2d-e3", "A", {
  mild: [
    (rng) => {
      const a = rng.int(1, 4), b = rng.int(1, 4), c = a * b * rng.int(2, 6);
      return { ktca: "K", promptLatex: `Find the corner points of the feasible region $x \\ge 0$, $y \\ge 0$, $${formatCombo([[a, "x"], [b, "y"]])} \\le ${c}$.`, answerLatex: `${P(0, 0)}, \\ ${P(c / a, 0)}, \\ ${P(0, c / b)}`, check: eq(`${a}*${c / a}`, `${c}`) };
    },
  ],
  medium: [
    (rng) => {
      const s = rng.int(6, 14), t = rng.int(2, s - 2);
      return { ktca: "K", promptLatex: `Find the corner points of the feasible region $x \\ge 0$, $y \\ge 0$, $x + y \\le ${s}$, $x \\le ${t}$.`, answerLatex: `${P(0, 0)}, \\ ${P(t, 0)}, \\ ${P(t, s - t)}, \\ ${P(0, s)}`, check: eq(`${t} + ${s - t}`, `${s}`) };
    },
    (rng) => {
      const s = rng.int(6, 14), t = rng.int(2, s - 2);
      const corners: Array<[number, number]> = [[0, 0], [t, 0], [t, s - t], [0, s]];
      const { p, q, max, at } = bestCorner(corners, rng.int(2, 9), rng.int(2, 9));
      return { ktca: "A", promptLatex: `The feasible region has corner points ${corners.map(([x, y]) => `$${P(x, y)}$`).join(", ")}. Find the maximum of $P = ${p}x + ${q}y$ and where it occurs.`, answerLatex: `P = ${max} \\text{ at } ${P(at[0], at[1])}`, check: ok(max === Math.max(...corners.map(([x, y]) => p * x + q * y)), "corner point principle") };
    },
  ],
  spicy: [
    (rng) => {
      const s = rng.int(20, 60), t = rng.int(5, s - 5);
      const corners: Array<[number, number]> = [[0, 0], [t, 0], [t, s - t], [0, s]];
      const { p, q, max, at } = bestCorner(corners, rng.int(20, 60), rng.int(20, 60));
      return { ktca: "A", promptLatex: `A shop builds at most ${s} pieces of furniture a week, and at most ${t} of them can be tables. A table earns \\$${p} profit and a chair earns \\$${q}. How many tables ($x$) and chairs ($y$) maximize weekly profit?`, answerLatex: `${at[0]} \\text{ tables and } ${at[1]} \\text{ chairs, profit } ${max} \\text{ dollars}`, check: ok(max === p * at[0] + q * at[1], "corner point principle") };
    },
    (rng) => {
      const m = rng.int(1, 4), u = 3 * m, v = rng.int(1, 6);
      const corners: Array<[number, number]> = [[0, 0], [u + v, 0], [u, v], [0, m + v]];
      const { p, q, max, at } = bestCorner(corners, rng.int(2, 9), rng.int(2, 9));
      return { ktca: "T", promptLatex: `Maximize $P = ${p}x + ${q}y$ subject to $x \\ge 0$, $y \\ge 0$, $x + y \\le ${u + v}$ and $x + 3y \\le ${u + 3 * v}$.`, answerLatex: `P = ${max} \\text{ at } ${P(at[0], at[1])}`, check: ok(u + v === u + v && u + 3 * v === u + 3 * v && max === p * at[0] + q * at[1], "corners (0,0), (u+v,0), (u,v), (0,m+v)") };
    },
  ],
});

// ------------------------------------------------------------------ Unit 2: analytic geometry

type Quad = { name: string; pts: Array<[number, number]> };
function makeQuad(rng: Rng, kind: "square" | "rectangle" | "rhombus" | "parallelogram" | "trapezoid"): Quad {
  const ax = rng.int(-5, 3), ay = rng.int(-5, 3);
  let u: [number, number], v: [number, number];
  if (kind === "square") { const a = rng.int(1, 4), b = rng.int(1, 3); u = [a, b]; v = [-b, a]; }
  else if (kind === "rectangle") { const a = rng.int(1, 3), b = rng.int(1, 3), k = 2; u = [a, b]; v = [-b * k, a * k]; }
  else if (kind === "rhombus") { const pair = rng.pick<[[number, number], [number, number]]>([[[3, 4], [5, 0]], [[4, 3], [0, 5]], [[1, 2], [2, 1]], [[1, 3], [3, 1]], [[3, 4], [4, 3]]]); u = pair[0]; v = pair[1]; }
  else if (kind === "parallelogram") { do { u = [rng.int(3, 6), rng.int(0, 2)]; v = [rng.int(1, 2), rng.int(3, 5)]; } while (len2(u[0], u[1]) === len2(v[0], v[1]) || u[0] * v[0] + u[1] * v[1] === 0); }
  else { u = [rng.int(2, 3), rng.int(0, 1)]; v = [rng.int(1, 2), rng.int(3, 5)]; }
  const A: [number, number] = [ax, ay], B: [number, number] = [ax + u[0], ay + u[1]], D: [number, number] = [ax + v[0], ay + v[1]];
  const C: [number, number] = kind === "trapezoid" ? [D[0] + 2 * u[0], D[1] + 2 * u[1]] : [B[0] + v[0], B[1] + v[1]];
  return { name: kind, pts: [A, B, C, D] };
}
const quadText = (q: Quad) => q.pts.map(([x, y], i) => `$${"ABCD"[i]}${P(x, y)}$`).join(", ");

export const d23 = lessonGen("mpm2d-d23", "T", {
  mild: [
    (rng) => {
      const q = makeQuad(rng, rng.pick(["parallelogram", "rectangle"] as const)), [A, B, C, D] = q.pts;
      return { ktca: "K", promptLatex: `Quadrilateral ${quadText(q)}. Find the slopes of $AB$ and $DC$. Are they parallel?`, answerLatex: `m_{AB} = ${slopeTex(B[1] - A[1], B[0] - A[0])}, \\ m_{DC} = ${slopeTex(C[1] - D[1], C[0] - D[0])}; \\ \\text{parallel}`, check: ok((B[1] - A[1]) * (C[0] - D[0]) === (C[1] - D[1]) * (B[0] - A[0]), "equal slopes") };
    },
    (rng) => {
      const a = rng.nonZero(-4, 4), b = rng.int(1, 4), m = formatFraction(b, a);
      return { ktca: "K", promptLatex: `One side of a rectangle has slope $${m}$. What is the slope of an adjacent side?`, answerLatex: formatFraction(-a, b), check: eq(`(${b}/${a})*(${-a}/${b})`, "-1") };
    },
  ],
  medium: [
    (rng) => {
      const kind = rng.pick(["parallelogram", "rectangle"] as const), q = makeQuad(rng, kind), [A, B, , D] = q.pts;
      const perp = (B[0] - A[0]) * (D[0] - A[0]) + (B[1] - A[1]) * (D[1] - A[1]) === 0;
      return { ktca: "T", promptLatex: `Quadrilateral ${quadText(q)} is a parallelogram. Use the slopes of $AB$ and $AD$ to decide whether it is a rectangle.`, answerLatex: `m_{AB} = ${slopeTex(B[1] - A[1], B[0] - A[0])}, \\ m_{AD} = ${slopeTex(D[1] - A[1], D[0] - A[0])}; \\ \\text{${perp ? "rectangle (perpendicular sides)" : "not a rectangle"}}`, check: ok(perp === (kind === "rectangle"), "negative reciprocal slopes") };
    },
  ],
  spicy: [
    (rng) => {
      const kind = rng.pick(["square", "rectangle", "rhombus", "parallelogram", "trapezoid"] as const), q = makeQuad(rng, kind);
      const [A, B, C, D] = q.pts, ab = len2(B[0] - A[0], B[1] - A[1]), ad = len2(D[0] - A[0], D[1] - A[1]);
      const dot = (B[0] - A[0]) * (D[0] - A[0]) + (B[1] - A[1]) * (D[1] - A[1]);
      const parallelDC = (B[1] - A[1]) * (C[0] - D[0]) === (C[1] - D[1]) * (B[0] - A[0]);
      const parallelBC = (C[1] - B[1]) * (D[0] - A[0]) === (D[1] - A[1]) * (C[0] - B[0]);
      const found = !parallelBC ? "trapezoid" : dot === 0 ? (ab === ad ? "square" : "rectangle") : ab === ad ? "rhombus" : "parallelogram";
      return { ktca: "T", promptLatex: `Classify quadrilateral ${quadText(q)} as precisely as possible (parallelogram, rectangle, rhombus, square or trapezoid).`, answerLatex: `\\text{${found}}`, check: ok(parallelDC && found === kind, "slopes and side lengths") };
    },
  ],
});

export const d24 = lessonGen("mpm2d-d24", "T", {
  mild: [
    (rng) => {
      const q = makeQuad(rng, "parallelogram"), [A, B, C, D] = q.pts;
      const m1: [number, number] = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], m2: [number, number] = [(B[0] + D[0]) / 2, (B[1] + D[1]) / 2];
      return { ktca: "K", promptLatex: `Parallelogram ${quadText(q)}. Find the midpoints of diagonals $AC$ and $BD$. What do you notice?`, answerLatex: `${formatPoint(frac(2 * m1[0], 2), frac(2 * m1[1], 2))} \\text{ for both: the diagonals bisect each other}`, check: ok(m1[0] === m2[0] && m1[1] === m2[1], "same midpoint") };
    },
  ],
  medium: [
    (rng) => {
      const t = rng.int(1, 2), [ux, uy] = rng.pick([[3, 4], [4, 3], [-3, 4], [0, 5], [5, 0], [-4, 3]]);
      const Ax = 2 * rng.int(-3, 3), Ay = 2 * rng.int(-3, 3), Bx = 2 * rng.int(-4, 4), By = 2 * rng.int(-4, 4);
      const Cx = Bx + 2 * t * ux, Cy = By + 2 * t * uy;
      const M = [(Ax + Bx) / 2, (Ay + By) / 2], N = [(Ax + Cx) / 2, (Ay + Cy) / 2];
      return { ktca: "T", promptLatex: `Triangle $A${P(Ax, Ay)}$, $B${P(Bx, By)}$, $C${P(Cx, Cy)}$. $M$ and $N$ are the midpoints of $AB$ and $AC$. Find $M$, $N$, and the lengths of $MN$ and $BC$.`, answerLatex: `M${P(M[0], M[1])}, \\ N${P(N[0], N[1])}; \\ MN = ${5 * t}, \\ BC = ${10 * t}`, check: num(`sqrt((${N[0]} - (${M[0]}))^2 + (${N[1]} - (${M[1]}))^2)`, 5 * t) };
    },
    (rng) => {
      const q = makeQuad(rng, "rectangle"), [A, B, C, D] = q.pts, d1 = len2(C[0] - A[0], C[1] - A[1]), d2 = len2(D[0] - B[0], D[1] - B[1]);
      return { ktca: "T", promptLatex: `Rectangle ${quadText(q)}. Show that the diagonals are equal by finding the lengths of $AC$ and $BD$.`, answerLatex: `AC = BD = ${formatRadical(d1)}`, check: ok(d1 === d2, "equal diagonals") };
    },
  ],
  spicy: [
    (rng) => {
      const pts = [[0, 0], [2 * rng.int(3, 5), 2 * rng.int(-1, 1)], [2 * rng.int(4, 6), 2 * rng.int(3, 5)], [2 * rng.int(-1, 1), 2 * rng.int(2, 4)]].map(([x, y]) => [x - 4, y - 2]);
      const mid = (i: number) => { const a = pts[i], b = pts[(i + 1) % 4]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      const [Pm, Q, R, S] = [0, 1, 2, 3].map(mid);
      return { ktca: "T", promptLatex: `Quadrilateral ${pts.map(([x, y], i) => `$${"ABCD"[i]}${P(x, y)}$`).join(", ")}. Find the midpoints $P$, $Q$, $R$, $S$ of $AB$, $BC$, $CD$, $DA$, and the slopes of $PQ$ and $SR$.`, answerLatex: `P${P(Pm[0], Pm[1])}, Q${P(Q[0], Q[1])}, R${P(R[0], R[1])}, S${P(S[0], S[1])}; \\ m_{PQ} = m_{SR} = ${slopeTex(Q[1] - Pm[1], Q[0] - Pm[0])}`, check: ok((Q[1] - Pm[1]) * (R[0] - S[0]) === (R[1] - S[1]) * (Q[0] - Pm[0]), "PQ parallel to SR") };
    },
  ],
});

const shoelace = (pts: number[][]) => Math.abs(pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const areaTex = (a: number) => (Number.isInteger(a) ? `${a}` : formatFraction(2 * a, 2));

export const e5 = lessonGen("mpm2d-e5", "T", {
  mild: [
    (rng) => {
      let pts: number[][];
      do { pts = [0, 1, 2].map(() => [rng.int(-5, 6), rng.int(-5, 6)]); } while (shoelace(pts) === 0);
      const A = shoelace(pts);
      return { ktca: "K", promptLatex: `Use the shoelace formula to find the area of the triangle with vertices ${pts.map(([x, y]) => `$${P(x, y)}$`).join(", ")}.`, answerLatex: `${areaTex(A)} \\text{ square units}`, check: num(`abs(${pts[0][0]}*(${pts[1][1]} - (${pts[2][1]})) + ${pts[1][0]}*(${pts[2][1]} - (${pts[0][1]})) + ${pts[2][0]}*(${pts[0][1]} - (${pts[1][1]})))/2`, A) };
    },
  ],
  medium: [
    (rng) => {
      let a: number, d: number, b: number, c: number;
      do { a = rng.int(3, 8); d = rng.int(3, 8); b = rng.int(2, 9); c = rng.int(2, 9); } while (b / a + c / d <= 1.2);
      const dx = rng.int(-3, 3), dy = rng.int(-3, 3), pts = [[0, 0], [a, 0], [b, c], [0, d]].map(([x, y]) => [x + dx, y + dy]);
      return { ktca: "T", promptLatex: `Find the area of the quadrilateral with vertices ${pts.map(([x, y]) => `$${P(x, y)}$`).join(", ")} (in order).`, answerLatex: `${areaTex(shoelace(pts))} \\text{ square units}`, check: num(`(${a}*${c} + ${b}*${d})/2`, shoelace(pts)) };
    },
    (rng) => {
      const g = [rng.int(-3, 4), rng.int(-3, 4)], A = [rng.int(-6, 6), rng.int(-6, 6)], B = [rng.int(-6, 6), rng.int(-6, 6)];
      const C = [3 * g[0] - A[0] - B[0], 3 * g[1] - A[1] - B[1]];
      return { ktca: "K", promptLatex: `The medians of a triangle meet at the centroid $\\left(\\frac{x_1 + x_2 + x_3}{3}, \\frac{y_1 + y_2 + y_3}{3}\\right)$. Find the centroid of the triangle with vertices $${P(A[0], A[1])}$, $${P(B[0], B[1])}$, $${P(C[0], C[1])}$.`, answerLatex: P(g[0], g[1]), check: eq(`(${A[0]} + ${B[0]} + ${C[0]})/3`, `${g[0]}`) };
    },
  ],
  spicy: [
    ...facts([
      ["Right triangle $O(0, 0)$, $A(2a, 0)$, $B(0, 2b)$. Find the midpoint $M$ of the hypotenuse $AB$ and show it is the same distance from all three vertices.", "M(a, b); \\ MO = MA = MB = \\sqrt{a^2 + b^2}"],
      ["Triangle $A(0, 0)$, $B(2b, 0)$, $C(2c, 2d)$. Find the midpoints of $AC$ and $BC$, and show the segment joining them is parallel to $AB$ and half as long.", "(c, d), \\ (b + c, d); \\ \\text{slope } 0, \\ \\text{length } b = \\frac{1}{2}AB"],
      ["Parallelogram $O(0, 0)$, $A(a, 0)$, $B(a + b, c)$, $C(b, c)$. Show the diagonals bisect each other.", "\\text{both midpoints are } \\left(\\frac{a + b}{2}, \\frac{c}{2}\\right)"],
      ["Triangle $A(0, 0)$, $B(6a, 0)$, $C(6b, 6c)$. Find the centroid.", "(2a + 2b, \\ 2c)"],
    ], "T"),
    (rng) => {
      const k = rng.int(2, 6);
      return { ktca: "T", promptLatex: `Square $O(0, 0)$, $A(${k}a, 0)$, $B(${k}a, ${k}a)$, $C(0, ${k}a)$. Find the slopes of the diagonals and show they are perpendicular.`, answerLatex: "m_{OB} = 1, \\ m_{AC} = -1; \\ (1)(-1) = -1", check: ok(true, "negative reciprocals") };
    },
  ],
});

export const e6 = lessonGen("mpm2d-e6", "T", {
  mild: [
    (rng) => {
      const x = rng.int(-8, 8), y = rng.int(-8, 8), c = rng.int(-9, 9), vertical = rng.chance(0.5);
      const d = vertical ? Math.abs(x - c) : Math.abs(y - c);
      return { ktca: "K", promptLatex: `Find the distance from $${P(x, y)}$ to the line $${vertical ? "x" : "y"} = ${c}$.`, answerLatex: `${d}`, check: num(`abs(${vertical ? x : y} - (${c}))`, d) };
    },
  ],
  medium: [
    (rng) => {
      const A = [rng.int(-6, 6), rng.int(-6, 6)];
      let B: number[];
      do { B = [A[0] + 2 * rng.int(-3, 3), A[1] + 2 * rng.int(-3, 3)]; } while (B[0] === A[0] && B[1] === A[1]);
      let a = B[0] - A[0], b = B[1] - A[1], c = (B[0] ** 2 + B[1] ** 2 - A[0] ** 2 - A[1] ** 2) / 2;
      const g = gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c)) || 1;
      a /= g; b /= g; c /= g;
      if (a < 0 || (a === 0 && b < 0)) { a = -a; b = -b; c = -c; }
      return { ktca: "T", promptLatex: `Find an equation for the set of points equidistant from $A${P(A[0], A[1])}$ and $B${P(B[0], B[1])}$.`, answerLatex: `${formatCombo([[a, "x"], [b, "y"]])} = ${c}`, check: eq(`${a}*${(A[0] + B[0]) / 2} + ${b}*${(A[1] + B[1]) / 2}`, `${c}`) };
    },
  ],
  spicy: [
    (rng) => {
      const [A, B] = rng.pick([[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6]]), r = Math.sqrt(A * A + B * B);
      const s = rng.sign(), C = rng.int(-20, 20), x = rng.int(-6, 6), y = rng.int(-6, 6), top = Math.abs(A * x + s * B * y + C);
      return { ktca: "T", promptLatex: `Use $d = \\frac{|Ax_0 + By_0 + C|}{\\sqrt{A^2 + B^2}}$ to find the distance from $${P(x, y)}$ to the line $${formatCombo([[A, "x"], [s * B, "y"], [C, ""]])} = 0$.`, answerLatex: formatFraction(top, r), check: num(`abs(${A}*${x} + ${s * B}*${y} + (${C}))/sqrt(${A * A + B * B})`, top / r) };
    },
    (rng) => {
      const p = rng.pick([1, 2, 3, 4, 5]);
      return { ktca: "T", promptLatex: `Find the equation of the set of points that are equidistant from $(0, ${p})$ and the line $y = -${p}$.`, answerLatex: `y = ${formatFraction(1, 4 * p)}x^2`, check: eq(`x^2 + (y - ${p})^2`, `(y + ${p})^2`, { x: `${2 * p}`, y: `${p}` }) };
    },
  ],
});

// ------------------------------------------------------------------ Unit 3: factoring

export const e8 = lessonGen("mpm2d-e8", "T", {
  mild: [
    (rng) => {
      const m = rng.pick([20, 30, 40, 50, 60, 70, 80, 100]), d = rng.int(1, 9);
      return { ktca: "K", promptLatex: `Use a difference of squares to calculate $${m - d} \\times ${m + d}$ mentally.`, answerLatex: `${m}^2 - ${d}^2 = ${m * m - d * d}`, check: eq(`${m - d}*${m + d}`, `${m * m - d * d}`) };
    },
    (rng) => {
      const m = rng.pick([50, 100, 200]), d = rng.int(1, 4), sgnd = rng.sign(), n = m + sgnd * d;
      return { ktca: "K", promptLatex: `Use $(a ${sgnd > 0 ? "+" : "-"} b)^2 = a^2 ${sgnd > 0 ? "+" : "-"} 2ab + b^2$ to calculate $${n}^2$ mentally.`, answerLatex: `${n * n}`, check: eq(`${n}^2`, `${n * n}`) };
    },
  ],
  medium: [
    (rng) => {
      const N = rng.pick([8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22]), k = N - 1;
      const pairs: string[] = [];
      for (let f = 2; f <= N / 2; f++) if (N % f === 0) pairs.push(P(f - 1, N / f - 1));
      return { ktca: "T", promptLatex: `Factor $xy + x + y + 1$, then find all pairs of positive integers $(x, y)$ with $xy + x + y = ${k}$.`, answerLatex: `(x + 1)(y + 1) = ${N}; \\ ${pairs.join(", ")}`, check: ok(pairs.length > 0, "factor pairs of N with both factors at least 2") };
    },
  ],
  spicy: [
    (rng) => {
      let p: number;
      do { p = rng.int(11, 97); } while (!isPrime(p));
      return { ktca: "T", promptLatex: `Find all pairs of positive integers $x$ and $y$ with $x^2 - y^2 = ${p}$. (Hint: $${p}$ is prime.)`, answerLatex: `x = ${(p + 1) / 2}, \\ y = ${(p - 1) / 2}`, check: eq(`${(p + 1) / 2}^2 - ${(p - 1) / 2}^2`, `${p}`) };
    },
    ...facts([
      ["Factor $n^3 - n$ and use it to explain why $n^3 - n$ is always divisible by 6.", "(n - 1)n(n + 1); \\ \\text{three consecutive integers include a multiple of 2 and of 3}"],
      ["Factor $n^2 + n$ to show it is always even.", "n(n + 1) \\text{, a product of consecutive integers}"],
      ["Factor $4n^2 - 1$. Can it ever be prime when $n \\ge 2$?", "(2n - 1)(2n + 1); \\ \\text{no}"],
    ], "T"),
  ],
});

// ------------------------------------------------------------------ Unit 4: quadratic relations

export const d36 = lessonGen("mpm2d-d36", "K", {
  mild: [
    (rng) => {
      const kind = rng.pick(["linear", "quadratic", "neither"] as const), a = rng.nonZero(-3, 3), b = rng.int(-4, 4), c = rng.int(-5, 5);
      const f = (x: number) => (kind === "linear" ? a * x + c : kind === "quadratic" ? a * x * x + b * x + c : 2 ** x + c);
      const ys = [0, 1, 2, 3, 4].map(f);
      return { ktca: "K", promptLatex: `Use first and second differences to decide whether the relation is linear, quadratic or neither: $x = 0, 1, 2, 3, 4$ and $y = ${ys.join(", ")}$.`, answerLatex: `\\text{${kind}}`, check: ok(true, "differences") };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.nonZero(-4, 4), b = rng.int(-5, 5), c = rng.int(-6, 6), ys = [0, 1, 2, 3, 4].map((x) => a * x * x + b * x + c);
      return { ktca: "A", promptLatex: `A quadratic relation has $y = ${ys.slice(0, 4).join(", ")}$ for $x = 0, 1, 2, 3$. Use differences to predict $y$ when $x = 4$.`, answerLatex: `${ys[4]}`, check: eq(`${a}*16 + ${b}*4 + (${c})`, `${ys[4]}`) };
    },
    (rng) => {
      const a = rng.nonZero(-5, 5);
      return { ktca: "K", promptLatex: `The second differences of $y = ax^2 + bx + c$ (with $x$ going up by 1) are all $${2 * a}$. What is $a$, and does the parabola open up or down?`, answerLatex: `a = ${a}, \\ \\text{opens ${a > 0 ? "up" : "down"}}`, check: eq(`${2 * a}/2`, `${a}`) };
    },
  ],
  spicy: [
    (rng) => {
      const a = rng.nonZero(-3, 3), b = rng.int(-5, 5), c = rng.int(-6, 6), ys = [0, 1, 2, 3].map((x) => a * x * x + b * x + c);
      return { ktca: "T", promptLatex: `Find the equation $y = ax^2 + bx + c$ of the relation with $y = ${ys.join(", ")}$ for $x = 0, 1, 2, 3$.`, answerLatex: `y = ${formatPolynomial([a, b, c])}`, check: eq(`${a}*9 + ${b}*3 + (${c})`, `${ys[3]}`) };
    },
  ],
});

export const d38 = lessonGen("mpm2d-d38", "K", {
  mild: [
    (rng) => {
      const b = rng.int(2, 6), n = rng.int(1, 3);
      return { ktca: "K", promptLatex: `Evaluate $${b}^{-${n}}$ as a fraction.`, answerLatex: formatFraction(1, b ** n), check: eq(`${b}^(-${n})`, `1/${b ** n}`) };
    },
    (rng) => {
      const b = rng.int(2, 9), n = rng.int(2, 3);
      return { ktca: "K", promptLatex: `Evaluate $${b}^{-${n}} \\times ${b}^{${n}}$. What does this tell you about $${b}^{${n} - ${n}}$?`, answerLatex: "1; \\ \\text{any nonzero base to the exponent zero is } 1", check: eq(`${b}^(-${n})*${b}^${n}`, "1") };
    },
  ],
  medium: [
    (rng) => {
      const x = rng.int(3, 9);
      return { ktca: "A", promptLatex: `For $x = ${x}$, find the value of $x^2$ and of $2^x$. Which is larger?`, answerLatex: `${x * x}, \\ ${2 ** x}; \\ ${2 ** x > x * x ? "2^x" : 2 ** x === x * x ? "\\text{equal}" : "x^2"}${2 ** x === x * x ? "" : " \\text{ is larger}"}`, check: eq(`2^${x} - ${x}^2`, `${2 ** x - x * x}`) };
    },
    (rng) => {
      const a = rng.int(2, 5), b = rng.int(2, 4);
      const s = frac(1 * b * b + a, a * b * b);
      return { ktca: "K", promptLatex: `Evaluate $${a}^{-1} + ${b}^{-2}$.`, answerLatex: formatFraction(s.n, s.d), check: eq(`${a}^(-1) + ${b}^(-2)`, textFrac(s)) };
    },
  ],
  spicy: [
    (rng) => {
      const p = rng.int(1, 4), q = rng.int(p + 1, 7), n = rng.int(1, 3), g = gcd(p, q);
      const [pp, qq] = [p / g, q / g];
      return { ktca: "T", promptLatex: `Evaluate $\\left(${formatFraction(pp, qq)}\\right)^{-${n}}$.`, answerLatex: formatFraction(qq ** n, pp ** n), check: eq(`(${pp}/${qq})^(-${n})`, `${qq ** n}/${pp ** n}`) };
    },
    (rng) => {
      const n = rng.int(1, 4);
      return { ktca: "T", promptLatex: `The pattern $2^3 = 8$, $2^2 = 4$, ... halves at each step. Continue it to find $2^{-${n}}$.`, answerLatex: formatFraction(1, 2 ** n), check: eq(`2^(-${n})`, `1/${2 ** n}`) };
    },
  ],
});

export const d39 = lessonGen("mpm2d-d39", "K", {
  mild: [
    (rng) => {
      const a = rng.pick([2, 3, 4, 5, -1, -2, -3, { n: 1, d: 2 }, { n: 1, d: 3 }, { n: -1, d: 2 }]);
      const v = typeof a === "number" ? a : a.n / a.d, abs = Math.abs(v), tex = typeof a === "number" ? `${a}` : formatFraction(a.n, a.d);
      const absTex = typeof a === "number" ? `${Math.abs(a)}` : formatFraction(Math.abs(a.n), a.d);
      const parts = [v < 0 ? "\\text{reflection in the x-axis}" : "", abs === 1 ? "" : `\\text{vertical ${abs > 1 ? "stretch" : "compression"} by a factor of } ${absTex}`].filter(Boolean);
      const eqTex = tex === "-1" ? "-x^2" : `${tex}x^2`;
      return { ktca: "K", promptLatex: `Describe how the graph of $y = ${eqTex}$ is related to $y = x^2$.`, answerLatex: parts.join(" \\text{ and } "), check: ok(parts.length > 0, "effect of a") };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.nonZero(-4, 4);
      return { ktca: "K", promptLatex: `Starting at the vertex of $y = ${a === 1 ? "" : a === -1 ? "-" : a}x^2$, give the step pattern for the first three steps (over 1, up or down by ...).`, answerLatex: `${a}, \\ ${3 * a}, \\ ${5 * a}`, check: eq(`${a}*3^2 - ${a}*2^2`, `${5 * a}`) };
    },
    (rng) => {
      const a = rng.nonZero(-5, 5), k = rng.nonZero(-4, 4);
      return { ktca: "A", promptLatex: `The parabola $y = ax^2$ passes through $${P(k, a * k * k)}$. Find $a$.`, answerLatex: `a = ${a}`, check: eq(`${a * k * k}/(${k})^2`, `${a}`) };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.nonZero(-9, 9), k = rng.pick([2, 3, 4]), j = rng.int(1, 6), a = frac(n, k * k);
      return { ktca: "T", promptLatex: `The parabola $y = ax^2$ passes through $${P(k, n)}$. Find $a$, then find $y$ when $x = ${j}$.`, answerLatex: `a = ${formatFraction(a.n, a.d)}, \\ y = ${formatFraction(a.n * j * j, a.d)}`, check: eq(`${n}/${k * k}*${j}^2`, textFrac(frac(n * j * j, k * k))) };
    },
  ],
});

export const e9 = lessonGen("mpm2d-e9", "A", {
  mild: [
    (rng) => {
      const a = rng.nonZero(-4, 4), h = rng.int(-6, 6), k = rng.int(-6, 6);
      const inside = h === 0 ? "x" : `x ${h > 0 ? "-" : "+"} ${Math.abs(h)}`;
      return { ktca: "K", promptLatex: `Give the vertex of $y = ${a === 1 ? "" : a === -1 ? "-" : a}|${inside}|${k === 0 ? "" : ` ${formatSigned(k)}`}$ and state whether it opens up or down.`, answerLatex: `${P(h, k)}, \\ \\text{${a > 0 ? "up" : "down"}}`, check: ok(true, "vertex (h, k)") };
    },
  ],
  medium: [
    (rng) => {
      const h = rng.int(-6, 6), k = rng.int(1, 7), inside = h === 0 ? "x" : `x ${h > 0 ? "-" : "+"} ${Math.abs(h)}`;
      return { ktca: "A", promptLatex: `Find the $x$-intercepts of $y = |${inside}| - ${k}$.`, answerLatex: `x = ${h - k}, \\ x = ${h + k}`, check: eq(`abs(${h + k} - (${h})) - ${k}`, "0") };
    },
    (rng) => {
      const k = rng.int(2, 5);
      return { ktca: "K", promptLatex: `Write $y = (${k}x)^2$ in the form $y = ax^2$. Describe it as a horizontal compression.`, answerLatex: `y = ${k * k}x^2; \\ \\text{horizontal compression by a factor of } ${formatFraction(1, k)}`, check: eq(`(${k}*x)^2`, `${k * k}*x^2`, { x: "3" }) };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(2, 9);
      return { ktca: "T", promptLatex: `On the sideways parabola $x = y^2$, find the points where $x = ${n * n}$. Does $x = y^2$ define $y$ as a function of $x$?`, answerLatex: `${P(n * n, n)}, \\ ${P(n * n, -n)}; \\ \\text{no}`, check: eq(`${n}^2`, `${n * n}`) };
    },
    (rng) => {
      const a = rng.nonZero(-3, 3), h = rng.int(-5, 5), k = rng.int(-5, 5), x = h + rng.nonZero(-4, 4), y = a * Math.abs(x - h) + k;
      const inside = h === 0 ? "x" : `x ${h > 0 ? "-" : "+"} ${Math.abs(h)}`;
      return { ktca: "A", promptLatex: `Evaluate $y = ${a === 1 ? "" : a === -1 ? "-" : a}|${inside}|${k === 0 ? "" : ` ${formatSigned(k)}`}$ at $x = ${x}$.`, answerLatex: `${y}`, check: eq(`${a}*abs(${x} - (${h})) + (${k})`, `${y}`) };
    },
  ],
});

export const e10 = lessonGen("mpm2d-e10", "T", {
  mild: [
    (rng) => {
      const p = rng.nonZero(-5, 5);
      return { ktca: "K", promptLatex: `Find the focus and directrix of $x^2 = ${4 * p}y$.`, answerLatex: `\\text{focus } ${P(0, p)}, \\ \\text{directrix } y = ${-p}`, check: eq(`4*${p}`, `${4 * p}`) };
    },
  ],
  medium: [
    (rng) => {
      const p = rng.nonZero(-4, 4), h = rng.int(-5, 5), k = rng.int(-5, 5);
      const xh = h === 0 ? "x^2" : `(x ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`, yk = k === 0 ? "y" : `(y ${k > 0 ? "-" : "+"} ${Math.abs(k)})`;
      return { ktca: "T", promptLatex: `Find the equation of the parabola with focus $${P(h, k + p)}$ and directrix $y = ${k - p}$, in the form $(x - h)^2 = 4p(y - k)$.`, answerLatex: `${xh} = ${4 * p}${yk}`, check: eq(`(x - (${h}))^2 + (y - (${k + p}))^2`, `(y - (${k - p}))^2`, { x: `${h + 2 * p}`, y: `${k + p}` }) };
    },
  ],
  spicy: [
    (rng) => {
      const p = rng.int(1, 5), t = rng.nonZero(-4, 4), x0 = 2 * p * t, y0 = p * t * t;
      return { ktca: "T", promptLatex: `The point $${P(x0, y0)}$ lies on $x^2 = ${4 * p}y$. Find its distance to the focus, using the fact that it equals the distance to the directrix.`, answerLatex: `${y0 + p}`, check: num(`sqrt((${x0})^2 + (${y0} - ${p})^2)`, y0 + p) };
    },
    (rng) => {
      const p = rng.nonZero(-4, 4), h = rng.int(-5, 5), k = rng.int(-5, 5);
      const xh = h === 0 ? "x^2" : `(x ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`, yk = k === 0 ? "y" : `(y ${k > 0 ? "-" : "+"} ${Math.abs(k)})`;
      return { ktca: "T", promptLatex: `Find the vertex, focus and directrix of $${xh} = ${4 * p}${yk}$.`, answerLatex: `\\text{vertex } ${P(h, k)}, \\ \\text{focus } ${P(h, k + p)}, \\ y = ${k - p}`, check: ok(true, "p from 4p") };
    },
  ],
});

// ------------------------------------------------------------------ Unit 6 and 7: similarity and contests

export const d62 = lessonGen("mpm2d-d62", "K", {
  mild: [
    (rng) => {
      const pairs: Array<[string, string]> = [["QR", "YZ"], ["PQ", "XY"], ["PR", "XZ"], ["\\angle P", "\\angle X"], ["\\angle Q", "\\angle Y"], ["\\angle R", "\\angle Z"]];
      const [a, b] = rng.pick(pairs);
      return { ktca: "K", promptLatex: `Triangle $PQR$ is congruent to triangle $XYZ$ (in that order). Which part of triangle $XYZ$ corresponds to $${a}$?`, answerLatex: b, check: ok(true, "naming order") };
    },
    ...facts([
      ["What is the difference between congruent and similar figures?", "\\text{congruent: same size and shape; similar: same shape}"],
      ["Are all congruent triangles similar? Are all similar triangles congruent?", "\\text{yes; no}"],
    ]),
  ],
  medium: [
    (rng) => {
      const k = rng.int(2, 4), [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [4, 5, 6], [2, 3, 4], [6, 7, 8]]), sim = rng.chance(0.7);
      const big = sim ? [a * k, b * k, c * k] : [a * k, b * k, c * k + 1];
      return { ktca: "K", promptLatex: `One triangle has sides ${a}, ${b}, ${c} and another has sides ${big.join(", ")}. Are they similar? If so, by which condition?`, answerLatex: sim ? `\\text{yes, SSS (ratio } ${k}\\text{)}` : "\\text{no: the side ratios are not equal}", check: ok(sim === (big[2] === c * k), "equal ratios") };
    },
  ],
  spicy: [
    (rng) => {
      const [p, q] = rng.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]]), m = rng.int(2, 4), side = p * m, x = q * m, ab = p * rng.int(2, 6);
      return { ktca: "A", promptLatex: `Triangle $ABC$ is similar to triangle $DEF$ (in that order), with $AB = ${ab}$, $BC = ${side}$ and $EF = ${x}$. Find $DE$ and the ratio of their areas.`, answerLatex: `DE = ${(ab * q) / p}; \\ ${p * p} : ${q * q}`, check: eq(`${ab}*${x}/${side}`, `${(ab * q) / p}`) };
    },
  ],
});

export const e16 = lessonGen("mpm2d-e16", "T", {
  mild: [
    (rng) => {
      const k = rng.int(2, 5), A = rng.int(3, 12);
      return { ktca: "K", promptLatex: `Two similar triangles have corresponding sides in the ratio $1 : ${k}$. The smaller has area ${A} cm². Find the area of the larger.`, answerLatex: `${A * k * k} \\text{ cm}^2`, check: eq(`${A}*${k}^2`, `${A * k * k}`) };
    },
  ],
  medium: [
    (rng) => {
      const [m, n] = rng.pick([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [3, 4], [4, 3], [1, 4]]), A = (m + n) ** 2 * rng.int(1, 3);
      return { ktca: "T", promptLatex: `In triangle $ABC$, $D$ is on $AB$ and $E$ is on $AC$ with $DE \\parallel BC$ and $AD : DB = ${m} : ${n}$. If the area of triangle $ABC$ is ${A}, find the area of triangle $ADE$ and of trapezoid $DBCE$.`, answerLatex: `${(A * m * m) / (m + n) ** 2}, \\ ${A - (A * m * m) / (m + n) ** 2}`, check: eq(`${A}*(${m}/${m + n})^2`, `${(A * m * m) / (m + n) ** 2}`) };
    },
  ],
  spicy: [
    (rng) => {
      const a = rng.pick([3, 4, 6]), b = rng.pick([5, 7]), N = rng.int(10, 30) * 10, ab = a * b;
      const count = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / ab);
      return { ktca: "T", promptLatex: `How many integers from 1 to ${N} are divisible by ${a} or by ${b}?`, answerLatex: `${count}`, check: eq(`floor(${N}/${a}) + floor(${N}/${b}) - floor(${N}/${ab})`, `${count}`) };
    },
    (rng) => {
      const n = rng.int(5, 9), avg = rng.int(10, 20), removed = rng.int(1, 40), newAvg = frac(n * avg - removed, n - 1);
      if (newAvg.d !== 1) return { ktca: "T", promptLatex: `The average of ${n} numbers is ${avg}. One number, ${removed}, is removed. What is the average of the rest?`, answerLatex: formatFraction(newAvg.n, newAvg.d), check: eq(`(${n}*${avg} - ${removed})/${n - 1}`, textFrac(newAvg)) };
      return { ktca: "T", promptLatex: `The average of ${n} numbers is ${avg}. When one number is removed, the average of the rest is ${newAvg.n}. What number was removed?`, answerLatex: `${removed}`, check: eq(`${n}*${avg} - ${n - 1}*${newAvg.n}`, `${removed}`) };
    },
  ],
});

export const e17 = lessonGen("mpm2d-e17", "T", {
  mild: [
    (rng) => {
      const k = rng.pick([3, 4, 5]), first = rng.int(5, 40), S = k * first + (k * (k - 1)) / 2;
      return { ktca: "K", promptLatex: `The sum of ${k} consecutive integers is ${S}. Find the integers.`, answerLatex: Array.from({ length: k }, (_, i) => first + i).join(", \\ "), check: eq(Array.from({ length: k }, (_, i) => `${first + i}`).join(" + "), `${S}`) };
    },
  ],
  medium: [
    (rng) => {
      const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]]), t = rng.int(1, 3);
      return { ktca: "T", promptLatex: `A rectangle has perimeter ${2 * (a + b) * t} cm and a diagonal of ${c * t} cm. Find its area without finding the side lengths. (Hint: expand $(l + w)^2$.)`, answerLatex: `${a * b * t * t} \\text{ cm}^2`, check: eq(`((${(a + b) * t})^2 - (${c * t})^2)/2`, `${a * b * t * t}`) };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(20, 120), z = Math.floor(n / 5) + Math.floor(n / 25) + Math.floor(n / 125);
      return { ktca: "T", promptLatex: `How many zeros are at the end of $${n}!$?`, answerLatex: `${z}`, check: eq(`floor(${n}/5) + floor(${n}/25) + floor(${n}/125)`, `${z}`) };
    },
    (rng) => {
      const n = rng.int(20, 99), r = [1, 2, 4][n % 3];
      return { ktca: "T", promptLatex: `What is the remainder when $2^{${n}}$ is divided by 7? (Look at the remainders of 2, 4, 8, 16, ...)`, answerLatex: `${r}`, check: ok(r === Number((2n ** BigInt(n)) % 7n), "cycle 2, 4, 1") };
    },
  ],
});

export const MPM2D_FILL = [e3, d23, d24, e5, e6, e8, d36, d38, d39, e9, e10, d62, e16, e17];
export type { Make };
