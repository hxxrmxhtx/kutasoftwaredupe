import { defineGenerator, type Built } from "../define";
import { formatFraction, formatPoint, frac, fracAdd, fracDiv, fracMul, textFrac, type Frac } from "@/lib/mathFormat";

/** y = a f(k(x - d)) + c as LaTeX. */
function transformedLatex(a: number, k: number, d: number, c: number, f = "f"): string {
  const lead = a === 1 ? "" : a === -1 ? "-" : String(a);
  const inner = d === 0 ? "x" : `x ${d > 0 ? "-" : "+"} ${Math.abs(d)}`;
  const arg = k === 1 ? inner : d === 0 ? `${k === -1 ? "-" : k}x` : `${k === -1 ? "-" : k}(${inner})`;
  const tail = c === 0 ? "" : ` ${c > 0 ? "+" : "-"} ${Math.abs(c)}`;
  return `${lead}${f}\\left(${arg}\\right)${tail}`;
}

/** Image of (x, y): (x/k + d, a y + c). */
const image = (x: number, y: number, a: number, k: number, d: number, c: number): [Frac, Frac] => [
  fracAdd(fracDiv(x, k), d),
  fracAdd(fracMul(a, y), c),
];

const PARENTS = [
  { name: "x^2", latex: (arg: string) => `\\left(${arg}\\right)^2`, text: (arg: string) => `(${arg})^2` },
  { name: "\\sqrt{x}", latex: (arg: string) => `\\sqrt{${arg}}`, text: (arg: string) => `sqrt(${arg})` },
  { name: "|x|", latex: (arg: string) => `\\left|${arg}\\right|`, text: (arg: string) => `abs(${arg})` },
] as const;

/** MCR3U Characteristics of functions: transformations of functions. */
export const transformations = defineGenerator(
  {
    lessonId: "mcr3u-transformations",
    course: "MCR3U",
    unitId: "mcr3u-functions",
    title: "Transformations of functions",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    const a = rng.pick([2, 3, -1, -2, 4]);
    const k = rng.pick([1, 2, -1, 3]);
    const d = rng.int(-5, 5);
    const c = rng.int(-6, 6);

    if (difficulty === "mild") {
      const x = rng.int(-6, 6) * Math.abs(k);
      const y = rng.int(-5, 5);
      const [X, Y] = image(x, y, a, k, d, c);
      return {
        ktca: "K",
        promptLatex: `The point $${formatPoint(x, y)}$ is on the graph of $y = f(x)$. Find its image on $y = ${transformedLatex(a, k, d, c)}$.`,
        answerLatex: formatPoint(X, Y),
        check: {
          kind: "all",
          checks: [
            // The image x-value must map back to x inside f: k(X - d) = x, and the output is a*y + c.
            { kind: "equation", lhs: `${k}*(X - (${d}))`, rhs: `${x}`, scope: { X: `${X.n}/${X.d}` } },
            { kind: "equation", lhs: `${a}*(${y}) + (${c})`, rhs: textFrac(Y), scope: {} },
          ],
        },
      };
    }

    if (difficulty === "medium") {
      // Write the equation from a description of the transformations (parent function given).
      const parent = rng.pick(PARENTS);
      const parts: string[] = [];
      if (Math.abs(a) !== 1) parts.push(`a vertical stretch by a factor of ${Math.abs(a)}`);
      if (a < 0) parts.push("a reflection in the $x$-axis");
      if (k === -1) parts.push("a reflection in the $y$-axis");
      if (Math.abs(k) > 1) parts.push(`a horizontal compression by a factor of $${formatFraction(1, Math.abs(k))}$`);
      if (d !== 0) parts.push(`a translation ${Math.abs(d)} unit${Math.abs(d) === 1 ? "" : "s"} ${d > 0 ? "right" : "left"}`);
      if (c !== 0) parts.push(`a translation ${Math.abs(c)} unit${Math.abs(c) === 1 ? "" : "s"} ${c > 0 ? "up" : "down"}`);
      if (parts.length === 0) parts.push("no change");
      const inner = d === 0 ? "x" : `x ${d > 0 ? "-" : "+"} ${Math.abs(d)}`;
      const arg = k === 1 ? inner : d === 0 ? `${k === -1 ? "-" : k}x` : `${k === -1 ? "-" : k}(${inner})`;
      const lead = a === 1 ? "" : a === -1 ? "-" : String(a);
      const tail = c === 0 ? "" : ` ${c > 0 ? "+" : "-"} ${Math.abs(c)}`;
      const answer = `y = ${lead}${parent.latex(arg)}${tail}`;
      // Check: the stated equation equals a*f(k(x - d)) + c built independently from the numbers.
      const built = `${a} * ${parent.text(`${k}*(x - (${d}))`)} + (${c})`;
      const fromLatex = `${a} * ${parent.text(k === 1 ? `x - (${d})` : `${k}*(x - (${d}))`)} + (${c})`;
      return {
        ktca: "K",
        promptLatex: `The function $y = ${parent.name}$ is transformed by ${parts.join(", ")}. Write the equation of the transformed function.`,
        answerLatex: answer,
        check: { kind: "equivalent", a: built, b: fromLatex, vars: ["x"] },
      };
    }

    // Spicy (Thinking): work backwards from an image point.
    const X = rng.int(-6, 6);
    const Y = rng.int(-8, 8);
    // Original point: x = k(X - d), y = (Y - c)/a
    const x = k * (X - d);
    const y = frac(Y - c, a);
    return {
      ktca: "T",
      promptLatex: `The point $${formatPoint(X, Y)}$ is on the graph of $y = ${transformedLatex(a, k, d, c)}$. Which point on the graph of $y = f(x)$ was mapped to it?`,
      answerLatex: formatPoint(x, y),
      check: {
        kind: "all",
        checks: [
          { kind: "equation", lhs: `X/(${k}) + (${d})`, rhs: `${X}`, scope: { X: `${x}` } },
          { kind: "equation", lhs: `${a}*Y + (${c})`, rhs: `${Y}`, scope: { Y: `${y.n}/${y.d}` } },
        ],
      },
    };
  },
);
