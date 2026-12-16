import { defineGenerator, type Built } from "../define";
import { formatPoint, formatPolynomial, textPolynomial } from "@/lib/mathFormat";

/** a(x - h)^2 + k in clean LaTeX. */
function vertexLatex(a: number, h: number, k: number, v = "x"): string {
  const lead = a === 1 ? "" : a === -1 ? "-" : String(a);
  const inner = h === 0 ? `${v}^2` : `(${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`;
  const tail = k === 0 ? "" : ` ${k > 0 ? "+" : "-"} ${Math.abs(k)}`;
  return `${lead}${inner}${tail}`;
}
const vertexText = (a: number, h: number, k: number) => `${a}*(x - (${h}))^2 + (${k})`;
const expand = (a: number, h: number, k: number) => [a, -2 * a * h, a * h * h + k];

/** MPM2D Quadratics: vertex form and completing the square. */
export const vertexForm = defineGenerator(
  {
    lessonId: "mpm2d-vertex-form",
    course: "MPM2D",
    unitId: "mpm2d-quadratics",
    title: "Vertex form and completing the square",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.pick([1, -1, 2, -2, 3, -3, 4, -5]);
      const h = rng.int(-8, 8);
      const k = rng.int(-9, 9);
      return {
        ktca: "K",
        promptLatex: `For $y = ${vertexLatex(a, h, k)}$, state the vertex, the axis of symmetry, and whether the parabola opens up or down.`,
        answerLatex: `\\text{vertex } ${formatPoint(h, k)}, \\ x = ${h}, \\ \\text{opens ${a > 0 ? "up" : "down"}}`,
        check: { kind: "equation", lhs: vertexText(a, h, k), rhs: `${k}`, scope: { x: `${h}` } },
      };
    }

    if (difficulty === "medium") {
      // Monic: complete the square on x^2 + bx + c with b even.
      const h = rng.nonZero(-7, 7);
      const k = rng.int(-12, 12);
      const coeffs = expand(1, h, k);
      return {
        ktca: "K",
        promptLatex: `Complete the square to write $y = ${formatPolynomial(coeffs)}$ in vertex form. State the vertex.`,
        answerLatex: `y = ${vertexLatex(1, h, k)}, \\ \\text{vertex } ${formatPoint(h, k)}`,
        check: { kind: "equivalent", a: textPolynomial(coeffs), b: vertexText(1, h, k), vars: ["x"] },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Thinking: non-monic completing the square.
      const a = rng.pick([2, 3, -2, -3, -4]);
      const h = rng.nonZero(-5, 5);
      const k = rng.int(-10, 10);
      const coeffs = expand(a, h, k);
      return {
        ktca: "T",
        promptLatex: `Complete the square to write $y = ${formatPolynomial(coeffs)}$ in vertex form, and state its ${a > 0 ? "minimum" : "maximum"} value.`,
        answerLatex: `y = ${vertexLatex(a, h, k)}, \\ \\text{${a > 0 ? "minimum" : "maximum"} } ${k}`,
        check: { kind: "equivalent", a: textPolynomial(coeffs), b: vertexText(a, h, k), vars: ["x"] },
      };
    }
    // Application: maximum height of a projectile.
    const t = rng.int(1, 4);
    const hMax = 5 * t * t + rng.int(10, 70); // launch height h(0) stays positive
    const coeffs = expand(-5, t, hMax); // h(t) = -5(t - t*)^2 + hMax
    return {
      ktca: "A",
      promptLatex: `The height of a rocket in metres is $h = ${formatPolynomial(coeffs, "t")}$, where $t$ is in seconds. Complete the square to find the maximum height and when it occurs.`,
      answerLatex: `h = ${vertexLatex(-5, t, hMax, "t")}; \\ \\text{max } ${hMax} \\text{ m at } t = ${t} \\text{ s}`,
      check: { kind: "equivalent", a: textPolynomial(coeffs, "x"), b: vertexText(-5, t, hMax), vars: ["x"] },
    };
  },
);
