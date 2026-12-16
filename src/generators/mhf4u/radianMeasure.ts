import { defineGenerator, type Built } from "../define";
import { formatFixed, frac } from "@/lib/mathFormat";

/** k*pi with k = n/d as LaTeX: \frac{3\pi}{4}, -\frac{\pi}{6}, 2\pi, \pi. */
function piFrac(n: number, d: number): string {
  const f = frac(n, d);
  const sign = f.n < 0 ? "-" : "";
  const a = Math.abs(f.n);
  const num = a === 1 ? "\\pi" : `${a}\\pi`;
  return f.d === 1 ? `${sign}${num}` : `${sign}\\frac{${num}}{${f.d}}`;
}

const DEGREES = [15, 20, 30, 36, 40, 45, 60, 72, 75, 90, 105, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330, 450, 540];

/** MHF4U Trigonometric functions: radian measure. */
export const radianMeasure = defineGenerator(
  {
    lessonId: "mhf4u-radian-measure",
    course: "MHF4U",
    unitId: "mhf4u-trig",
    title: "Radian measure",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    const deg = rng.pick(DEGREES) * (difficulty === "medium" && rng.chance(0.3) ? -1 : 1);
    const r = frac(deg, 180);

    if (difficulty === "mild") {
      return {
        ktca: "K",
        promptLatex: `Convert $${deg}^\\circ$ to radians. Give an exact answer in terms of $\\pi$.`,
        answerLatex: piFrac(r.n, r.d),
        check: { kind: "numeric", expr: `${deg} * pi / 180 - (${r.n}/${r.d})*pi`, expected: 0, tol: 1e-12 },
      };
    }

    if (difficulty === "medium") {
      return {
        ktca: "K",
        promptLatex: `Convert $${piFrac(r.n, r.d)}$ radians to degrees.`,
        answerLatex: `${deg}^\\circ`,
        check: { kind: "numeric", expr: `(${r.n}/${r.d})*pi / (pi/180)`, expected: deg, tol: 1e-9 },
      };
    }

    // Spicy (Application): arc length / angular speed.
    if (rng.chance(0.5)) {
      const radius = rng.int(3, 25);
      const theta = frac(rng.pick([1, 2, 3, 5]), rng.pick([3, 4, 6]));
      const arc = (radius * Math.PI * theta.n) / theta.d;
      return {
        ktca: "A",
        promptLatex: `A sprinkler sprays water ${radius} m and rotates through an angle of $${piFrac(theta.n, theta.d)}$. How long is the arc of grass it reaches at its full range, to the nearest tenth of a metre?`,
        answerLatex: `a = r\\theta \\approx ${formatFixed(arc, 1)} \\text{ m}`,
        check: { kind: "numeric", expr: `${radius} * (${theta.n}/${theta.d}) * pi`, expected: Number(arc.toFixed(1)), tol: 0.05 + 1e-9 },
      };
    }
    const rpm = rng.pick([30, 45, 60, 90, 120]);
    const w = frac(rpm * 2, 60); // radians per second, in units of pi
    return {
      ktca: "A",
      promptLatex: `A wheel turns at ${rpm} revolutions per minute. Find its angular velocity in radians per second, exactly and to one decimal place.`,
      answerLatex: `\\omega = ${piFrac(w.n, w.d)} \\text{ rad/s} \\approx ${formatFixed((Math.PI * w.n) / w.d, 1)} \\text{ rad/s}`,
      check: { kind: "numeric", expr: `${rpm} * 2 * pi / 60`, expected: (Math.PI * w.n) / w.d, tol: 1e-9 },
    };
  },
);
