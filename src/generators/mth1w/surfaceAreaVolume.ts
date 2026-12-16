import { defineGenerator, type Built } from "../define";
import { formatFixed } from "@/lib/mathFormat";

/** "12\pi" style exact multiple of pi (coefficient may be a fraction n/d). */
function piLatex(n: number, d = 1): string {
  if (d === 1) return n === 1 ? "\\pi" : `${n}\\pi`;
  return `\\frac{${n}\\pi}{${d}}`;
}

/** MTH1W Geometry & measurement: surface area and volume of prisms, cylinders, cones and spheres. */
export const surfaceAreaVolume = defineGenerator(
  {
    lessonId: "mth1w-surface-area-volume",
    course: "MTH1W",
    unitId: "mth1w-geometry",
    title: "Surface area and volume",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      if (rng.chance(0.5)) {
        const l = rng.int(3, 15), w = rng.int(2, 12), h = rng.int(2, 10);
        return {
          ktca: "K",
          promptLatex: `Find the volume of a rectangular prism that is ${l} cm long, ${w} cm wide and ${h} cm high.`,
          answerLatex: `V = ${l * w * h} \\text{ cm}^3`,
          check: { kind: "equation", lhs: `${l}*${w}*${h}`, rhs: `${l * w * h}`, scope: {} },
        };
      }
      const r = rng.int(2, 10), h = rng.int(3, 20);
      const v = Math.PI * r * r * h;
      return {
        ktca: "K",
        promptLatex: `Find the volume of a cylinder with radius ${r} cm and height ${h} cm. Give the exact answer and the answer to the nearest tenth.`,
        answerLatex: `V = ${piLatex(r * r * h)} \\approx ${formatFixed(v, 1)} \\text{ cm}^3`,
        check: { kind: "numeric", expr: `pi * ${r}^2 * ${h}`, expected: Number(v.toFixed(1)), tol: 0.05 + 1e-9 },
      };
    }

    if (difficulty === "medium") {
      const kind = rng.pick(["cylSA", "cone", "sphere"] as const);
      if (kind === "cylSA") {
        const r = rng.int(2, 9), h = rng.int(3, 15);
        const coef = 2 * r * r + 2 * r * h;
        const sa = Math.PI * coef;
        return {
          ktca: "K",
          promptLatex: `Find the surface area of a closed cylinder with radius ${r} m and height ${h} m, to the nearest tenth.`,
          answerLatex: `SA = ${piLatex(coef)} \\approx ${formatFixed(sa, 1)} \\text{ m}^2`,
          check: { kind: "numeric", expr: `2*pi*${r}^2 + 2*pi*${r}*${h}`, expected: Number(sa.toFixed(1)), tol: 0.05 + 1e-9 },
        };
      }
      if (kind === "cone") {
        const r = rng.int(2, 9), h = 3 * rng.int(1, 6);
        const coef = (r * r * h) / 3; // integer because h is a multiple of 3
        const v = Math.PI * coef;
        return {
          ktca: "K",
          promptLatex: `Find the volume of a cone with radius ${r} cm and height ${h} cm, to the nearest tenth.`,
          answerLatex: `V = ${piLatex(coef)} \\approx ${formatFixed(v, 1)} \\text{ cm}^3`,
          check: { kind: "numeric", expr: `pi * ${r}^2 * ${h} / 3`, expected: Number(v.toFixed(1)), tol: 0.05 + 1e-9 },
        };
      }
      const r = 3 * rng.int(1, 4);
      const coef = (4 * r ** 3) / 3;
      const v = Math.PI * coef;
      return {
        ktca: "A",
        promptLatex: `A spherical ball has a radius of ${r} cm. How much air does it hold, to the nearest cubic centimetre?`,
        answerLatex: `V = ${piLatex(coef)} \\approx ${Math.round(v)} \\text{ cm}^3`,
        check: { kind: "numeric", expr: `4/3 * pi * ${r}^3`, expected: Math.round(v), tol: 0.5 + 1e-9 },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: missing dimension from the volume (answer-first height).
      const r = rng.int(2, 8), h = rng.int(3, 20);
      return {
        ktca: "T",
        promptLatex: `A cylinder has a radius of ${r} cm and a volume of $${piLatex(r * r * h)} \\text{ cm}^3$. Find its height.`,
        answerLatex: `h = ${h} \\text{ cm}`,
        check: { kind: "numeric", expr: `(${r * r * h} * pi) / (pi * ${r}^2)`, expected: h, tol: 1e-9 },
      };
    }
    // Application: compare two containers.
    const s = rng.int(6, 12); // cube side
    const r = rng.int(3, 6), h = rng.int(6, 14);
    const cube = s ** 3;
    const cyl = Math.PI * r * r * h;
    const bigger = cube > cyl ? "the cube" : "the cylinder";
    return {
      ktca: "A",
      promptLatex: `A company can package juice in a cube-shaped box with side length ${s} cm, or in a cylindrical can with radius ${r} cm and height ${h} cm. Which container holds more, and by how much (to the nearest cubic centimetre)?`,
      answerLatex: `\\text{${bigger}, by about } ${Math.round(Math.abs(cube - cyl))} \\text{ cm}^3`,
      check: {
        kind: "all",
        checks: [
          { kind: "numeric", expr: `abs(${s}^3 - pi*${r}^2*${h})`, expected: Math.round(Math.abs(cube - cyl)), tol: 0.5 + 1e-9 },
          { kind: "assert", ok: Math.abs(cube - cyl) >= 1, note: "containers must differ" },
        ],
      },
    };
  },
);
