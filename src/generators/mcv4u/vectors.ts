import { defineGenerator, type Built } from "../define";
import { formatFraction, formatVector, frac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** Integer vectors with integer magnitude (Pythagorean triples / quadruples), for clean answers. */
const TRIPLES: Array<[number, number, number]> = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [7, 24, 25],
  [9, 12, 15],
];
const QUADS: Array<[number, number, number, number]> = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
  [2, 6, 9, 11],
  [2, 10, 11, 15],
];

function signed(rng: Rng, comps: number[]): number[] {
  return rng.shuffle(comps).map((c) => c * rng.sign());
}

const RAD = Math.PI / 180;

/** MCV4U Vectors: magnitude, dot product and angles in 2-space and 3-space. */
export const vectorOps = defineGenerator(
  {
    lessonId: "mcv4u-vector-operations",
    course: "MCV4U",
    unitId: "mcv4u-vectors",
    title: "Vector operations in 2-space and 3-space",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      if (rng.chance(0.5)) {
        const [a, b, m] = rng.pick(TRIPLES);
        const [x, y] = signed(rng, [a, b]);
        return {
          ktca: "K",
          promptLatex: `Find the magnitude of $\\vec{u} = ${formatVector(x, y)}$.`,
          answerLatex: `|\\vec{u}| = ${m}`,
          check: { kind: "numeric", expr: `norm([${x}, ${y}])`, expected: m, tol: 1e-9 },
        };
      }
      const u = [rng.int(-9, 9), rng.int(-9, 9)];
      const v = [rng.int(-9, 9), rng.int(-9, 9)];
      const k = rng.pick([2, 3, -2]);
      const r = [k * u[0] - v[0], k * u[1] - v[1]];
      return {
        ktca: "K",
        promptLatex: `Given $\\vec{u} = ${formatVector(u[0], u[1])}$ and $\\vec{v} = ${formatVector(v[0], v[1])}$, find $${k}\\vec{u} - \\vec{v}$.`,
        answerLatex: formatVector(r[0], r[1]),
        check: {
          kind: "all",
          checks: [0, 1].map((i) => ({ kind: "equation" as const, lhs: `${k}*(${u[i]}) - (${v[i]})`, rhs: `${r[i]}`, scope: {} })),
        },
      };
    }

    if (difficulty === "medium") {
      const u = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)];
      const v = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)];
      if (rng.chance(0.5)) {
        const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        return {
          ktca: "K",
          promptLatex: `Find $\\vec{u} \\cdot \\vec{v}$ for $\\vec{u} = ${formatVector(...u)}$ and $\\vec{v} = ${formatVector(...v)}$.`,
          answerLatex: `\\vec{u} \\cdot \\vec{v} = ${dot}`,
          check: { kind: "numeric", expr: `dot([${u}], [${v}])`, expected: dot, tol: 1e-9 },
        };
      }
      const [a, b, c, m] = rng.pick(QUADS);
      const w = signed(rng, [a, b, c]);
      return {
        ktca: "K",
        promptLatex: `Find the magnitude of $\\vec{w} = ${formatVector(...w)}$.`,
        answerLatex: `|\\vec{w}| = ${m}`,
        check: { kind: "numeric", expr: `norm([${w}])`, expected: m, tol: 1e-9 },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: find k so the vectors are perpendicular (integer k).
      // Re-roll until k is an integer: textbook answers are clean.
      let u: number[], v1: number, v2: number, k: ReturnType<typeof frac>;
      let tries = 0;
      do {
        u = [rng.nonZero(-5, 5), rng.int(-5, 5), rng.nonZero(-5, 5)];
        v1 = rng.int(-6, 6);
        v2 = rng.int(-6, 6);
        // u . [v1, v2, k] = 0  ->  k = -(u0 v1 + u1 v2)/u2
        k = frac(-(u[0] * v1 + u[1] * v2), u[2]);
      } while (k.d !== 1 && ++tries < 200);
      return {
        ktca: "T",
        promptLatex: `Find the value of $k$ so that $\\vec{a} = ${formatVector(...u)}$ and $\\vec{b} = \\left[${v1}, ${v2}, k\\right]$ are perpendicular.`,
        answerLatex: `k = ${formatFraction(k.n, k.d)}`,
        check: {
          kind: "equation",
          lhs: `(${u[0]})*(${v1}) + (${u[1]})*(${v2}) + (${u[2]})*k`,
          rhs: "0",
          scope: { k: `${k.n}/${k.d}` },
        },
      };
    }
    // Angle between two vectors, nearest degree.
    let u: number[], v: number[];
    do {
      u = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
      v = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
    } while (u.every((c) => c === 0) || v.every((c) => c === 0));
    const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const nu = Math.hypot(u[0], u[1], u[2]);
    const nv = Math.hypot(v[0], v[1], v[2]);
    const theta = Math.round(Math.acos(dot / (nu * nv)) / RAD);
    return {
      ktca: "T",
      promptLatex: `Determine the angle between $\\vec{u} = ${formatVector(...u)}$ and $\\vec{v} = ${formatVector(...v)}$, to the nearest degree.`,
      answerLatex: `\\theta \\approx ${theta}^\\circ`,
      check: {
        kind: "numeric",
        expr: `acos(dot([${u}], [${v}]) / (norm([${u}]) * norm([${v}]))) / (pi/180)`,
        expected: theta,
        tol: 0.5 + 1e-9,
      },
    };
  },
);
