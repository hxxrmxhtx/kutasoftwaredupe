import { defineGenerator, type Built, type Check } from "../define";
import { formatCoefValue, formatLinear, formatPoint, formatRadical, frac, fracSub, fracDiv, fracMul, textFrac, formatCombo, type Frac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

type Pt = [number, number];
const U = "mpm2d-u2";
const meta = (lessonId: string, title: string) => ({ lessonId, course: "MPM2D" as const, unitId: U, title, defaultKtca: "K" as const });

const pt = (rng: Rng, lo = -8, hi = 8): Pt => [rng.int(lo, hi), rng.int(lo, hi)];
const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
const fmt = (p: Pt) => formatPoint(p[0], p[1]);
const sq = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Three vertices, no two sharing an x or y coordinate (so no vertical/horizontal sides) and not collinear. */
function triangle(rng: Rng): [Pt, Pt, Pt] {
  for (;;) {
    const a = pt(rng, -6, 6), b = pt(rng, -6, 6), c = pt(rng, -6, 6);
    const xs = new Set([a[0], b[0], c[0]]), ys = new Set([a[1], b[1], c[1]]);
    const area2 = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (xs.size === 3 && ys.size === 3 && area2 !== 0) return [a, b, c];
  }
}

/** Line through point p (rational coords) with slope m: LaTeX "y = mx + b" and checks that p lies on it. */
function lineThrough(p: [Frac, Frac], m: Frac): { latex: string; b: Frac; check: Check } {
  const b = fracSub(p[1], fracMul(m, p[0]));
  return {
    latex: `y = ${formatLinear(m, b)}`,
    b,
    check: { kind: "equation", lhs: "y", rhs: `${textFrac(m)}*x + ${textFrac(b)}`, scope: { x: textFrac(p[0]), y: textFrac(p[1]) } },
  };
}
const F = (n: number) => frac(n);
const slope = (a: [Frac, Frac], b: [Frac, Frac]) => fracDiv(fracSub(b[1], a[1]), fracSub(b[0], a[0]));
const mid = (a: Pt, b: Pt): [Frac, Frac] => [frac(a[0] + b[0], 2), frac(a[1] + b[1], 2)];
const fp = (p: Pt): [Frac, Frac] => [F(p[0]), F(p[1])];
const negRecip = (m: Frac) => fracDiv(F(-1), m);

export const midpoint = defineGenerator(meta("mpm2d-d14", "Midpoint of a segment"), (difficulty, rng): Built => {
  let a = pt(rng), b = pt(rng);
  while (same(a, b)) b = pt(rng);
  const m = mid(a, b);
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `Find the midpoint of the segment joining $A${fmt(a)}$ and $B${fmt(b)}$.`,
      answerLatex: `M${formatPoint(m[0], m[1])}`,
      check: { kind: "all", checks: [
        { kind: "equation", lhs: "(ax+bx)/2", rhs: textFrac(m[0]), scope: { ax: `${a[0]}`, bx: `${b[0]}` } },
        { kind: "equation", lhs: "(ay+by)/2", rhs: textFrac(m[1]), scope: { ay: `${a[1]}`, by: `${b[1]}` } },
      ] },
    };
  }
  // Integer midpoint, missing endpoint.
  const M: Pt = [rng.int(-6, 6), rng.int(-6, 6)];
  b = [2 * M[0] - a[0], 2 * M[1] - a[1]];
  while (same(a, M)) a = [a[0] + 1, a[1]];
  b = [2 * M[0] - a[0], 2 * M[1] - a[1]];
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `$M${fmt(M)}$ is the midpoint of $AB$. If $A$ is $${fmt(a)}$, find the coordinates of $B$.`,
      answerLatex: `B${fmt(b)}`,
      check: { kind: "assert", ok: (a[0] + b[0]) / 2 === M[0] && (a[1] + b[1]) / 2 === M[1], note: "midpoint of A and B is M" },
    };
  }
  return {
    ktca: "T",
    promptLatex: `A circle has centre $C${fmt(M)}$, and $A${fmt(a)}$ is one end of a diameter. Find the other end of the diameter and the length of the diameter.`,
    answerLatex: `${fmt(b)}, \\text{ length } ${formatRadical(sq(a, b))}`,
    check: { kind: "all", checks: [
      { kind: "assert", ok: (a[0] + b[0]) / 2 === M[0] && (a[1] + b[1]) / 2 === M[1], note: "centre is the midpoint" },
      { kind: "numeric", expr: `sqrt((${a[0]}-(${b[0]}))^2 + (${a[1]}-(${b[1]}))^2)`, expected: Math.sqrt(sq(a, b)), tol: 1e-9 },
    ] },
  };
});

export const circleAtOrigin = defineGenerator(meta("mpm2d-d17", "Circles centred at the origin"), (difficulty, rng): Built => {
  if (difficulty === "mild") {
    const r2 = rng.chance(0.6) ? rng.int(2, 12) ** 2 : rng.pick([8, 12, 18, 20, 27, 32, 45, 50, 72]);
    return {
      ktca: "K",
      promptLatex: `State the radius of the circle $x^2 + y^2 = ${r2}$.`,
      answerLatex: `r = ${formatRadical(r2)}`,
      check: { kind: "numeric", expr: `sqrt(${r2})`, expected: Math.sqrt(r2), tol: 1e-9 },
    };
  }
  let p = pt(rng, -9, 9);
  while (p[0] === 0 && p[1] === 0) p = pt(rng, -9, 9);
  const r2 = p[0] ** 2 + p[1] ** 2;
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `Find the equation of the circle centred at the origin that passes through $${fmt(p)}$.`,
      answerLatex: `x^2 + y^2 = ${r2}`,
      check: { kind: "equation", lhs: "x^2 + y^2", rhs: `${r2}`, scope: { x: `${p[0]}`, y: `${p[1]}` } },
    };
  }
  const R2 = rng.int(4, 10) ** 2 + rng.pick([0, 0, 5, -3]);
  const q = pt(rng, -10, 10);
  const d2 = q[0] ** 2 + q[1] ** 2;
  const where = d2 < R2 ? "inside" : d2 > R2 ? "outside" : "on";
  const sym = d2 < R2 ? "<" : d2 > R2 ? ">" : "=";
  return {
    ktca: "T",
    promptLatex: `Is the point $${fmt(q)}$ inside, on, or outside the circle $x^2 + y^2 = ${R2}$? Show how you know.`,
    answerLatex: `\\text{${where}}: ${d2} ${sym} ${R2}`,
    check: { kind: "assert", ok: (d2 < R2) === (where === "inside") && (d2 === R2) === (where === "on"), note: "compare x^2+y^2 with r^2" },
  };
});

/** Shared builder for median / perpendicular bisector / altitude equations. */
function specialLine(kind: "median" | "bisector" | "altitude") {
  return (difficulty: "mild" | "medium" | "spicy", rng: Rng): Built => {
    for (;;) {
      const [A, B, C] = triangle(rng);
      let through: [Frac, Frac];
      let m: Frac;
      if (kind === "median") {
        through = fp(A);
        const M = mid(B, C);
        if (fracSub(M[0], through[0]).n === 0) continue;
        m = slope(through, M);
      } else if (kind === "bisector") {
        through = mid(B, C);
        m = negRecip(slope(fp(B), fp(C)));
      } else {
        through = fp(A);
        m = negRecip(slope(fp(B), fp(C)));
      }
      // Mild/medium keep integer intercepts; spicy allows fractions.
      const line = lineThrough(through, m);
      if (difficulty !== "spicy" && (line.b.d !== 1 || m.d > 3)) continue;
      const what =
        kind === "median" ? "the median from $A$" : kind === "bisector" ? "the perpendicular bisector of $BC$" : "the altitude from $A$";
      const checks: Check[] = [line.check];
      if (kind !== "median") checks.push({ kind: "equation", lhs: `${textFrac(m)}*(${C[1]}-(${B[1]}))`, rhs: `-(${C[0]}-(${B[0]}))`, scope: {} });
      else {
        const M = mid(B, C);
        checks.push({ kind: "equation", lhs: "y", rhs: `${textFrac(m)}*x + ${textFrac(line.b)}`, scope: { x: textFrac(M[0]), y: textFrac(M[1]) } });
      }
      return {
        ktca: difficulty === "spicy" ? "T" : "K",
        promptLatex: `Triangle $ABC$ has vertices $A${fmt(A)}$, $B${fmt(B)}$ and $C${fmt(C)}$. Find the equation of ${what}.`,
        answerLatex: line.latex,
        check: { kind: "all", checks },
      };
    }
  };
}

export const medians = defineGenerator(meta("mpm2d-d18", "Medians"), specialLine("median"));
export const perpendicularBisectors = defineGenerator(meta("mpm2d-d19", "Perpendicular bisectors"), specialLine("bisector"));
export const altitudes = defineGenerator(meta("mpm2d-d20", "Altitudes"), specialLine("altitude"));

/** Distance from a point to a line, with a 3-4-5 style normal so the answer is rational. */
export const pointLineDistance = defineGenerator(meta("mpm2d-d21", "Distance from a point to a line"), (difficulty, rng): Built => {
  const [p, q, h] = rng.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]] as const);
  const A = p * rng.sign(), B = q * rng.sign();
  const C = rng.int(-20, 20);
  const P = pt(rng);
  const num = Math.abs(A * P[0] + B * P[1] + C);
  const d = frac(num, h);
  const eq = `${formatCombo([[A, "x"], [B, "y"], [C, ""]])} = 0`;
  return {
    ktca: difficulty === "spicy" ? "A" : "K",
    promptLatex:
      difficulty === "spicy"
        ? `A straight pipeline follows the line $${eq}$ on a map grid marked in kilometres. How far is a house at $${fmt(P)}$ from the pipeline?`
        : `Find the shortest distance from the point $${fmt(P)}$ to the line $${eq}$.`,
    answerLatex: `${formatCoefValue(d)}${difficulty === "spicy" ? " \\text{ km}" : ""}`,
    check: { kind: "numeric", expr: `abs(${A}*(${P[0]}) + ${B}*(${P[1]}) + ${C})/sqrt((${A})^2 + (${B})^2)`, expected: num / h, tol: 1e-9 },
  };
});

/** Classify a triangle from its vertices: by sides, and whether it has a right angle. */
export const classifyTriangles = defineGenerator(meta("mpm2d-d22", "Classifying triangles"), (difficulty, rng): Built => {
  for (;;) {
    const A = pt(rng, -5, 5);
    const v: Pt = [rng.nonZero(-5, 5), rng.int(-5, 5)];
    const kind = rng.pick(["isosceles", "right", "right isosceles", "scalene"] as const);
    let B: Pt, C: Pt;
    const k = rng.int(1, 2);
    if (kind === "isosceles") { B = [A[0] + v[0], A[1] + v[1]]; C = [A[0] + v[1] * (rng.chance(0.5) ? 1 : -1), A[1] + v[0]]; }
    else if (kind === "right isosceles") { B = [A[0] + v[0], A[1] + v[1]]; C = [A[0] - v[1], A[1] + v[0]]; }
    else if (kind === "right") { B = [A[0] + v[0], A[1] + v[1]]; C = [A[0] - v[1] * k * 2, A[1] + v[0] * k * 2]; }
    else { B = pt(rng, -5, 5); C = pt(rng, -5, 5); }
    const s = [sq(A, B), sq(B, C), sq(A, C)].sort((x, y) => x - y);
    const area2 = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (area2 === 0 || s[0] === 0) continue;
    const iso = s[0] === s[1] || s[1] === s[2];
    const right = s[0] + s[1] === s[2];
    const label = `${right ? "right " : ""}${iso ? "isosceles" : "scalene"}`;
    if (difficulty === "mild" && right) continue;
    if (difficulty === "spicy" && !right) continue;
    const lens = [sq(A, B), sq(B, C), sq(A, C)].map(formatRadical);
    return {
      ktca: difficulty === "spicy" ? "T" : "K",
      promptLatex: `Classify triangle $ABC$ with vertices $A${fmt(A)}$, $B${fmt(B)}$, $C${fmt(C)}$ by its side lengths${difficulty === "mild" ? "" : ", and state whether it is a right triangle"}.`,
      answerLatex: `\\text{${label}}: AB = ${lens[0]}, BC = ${lens[1]}, AC = ${lens[2]}`,
      check: { kind: "assert", ok: iso === /isosceles/.test(label) && right === /right/.test(label), note: "side lengths squared" },
    };
  }
});

