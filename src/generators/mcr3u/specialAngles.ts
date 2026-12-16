import { defineGenerator, type Built } from "../define";

type Fn = "sin" | "cos" | "tan";

/** Exact values for reference angles, as [LaTeX, mathjs] with positive sign. */
const EXACT: Record<Fn, Record<number, [string, string] | null>> = {
  sin: { 0: ["0", "0"], 30: ["\\frac{1}{2}", "1/2"], 45: ["\\frac{\\sqrt{2}}{2}", "sqrt(2)/2"], 60: ["\\frac{\\sqrt{3}}{2}", "sqrt(3)/2"], 90: ["1", "1"] },
  cos: { 0: ["1", "1"], 30: ["\\frac{\\sqrt{3}}{2}", "sqrt(3)/2"], 45: ["\\frac{\\sqrt{2}}{2}", "sqrt(2)/2"], 60: ["\\frac{1}{2}", "1/2"], 90: ["0", "0"] },
  tan: { 0: ["0", "0"], 30: ["\\frac{\\sqrt{3}}{3}", "sqrt(3)/3"], 45: ["1", "1"], 60: ["\\sqrt{3}", "sqrt(3)"], 90: null },
};

function exactValue(fn: Fn, angle: number): { latex: string; text: string } | null {
  const a = ((angle % 360) + 360) % 360;
  const quadrantRef = a <= 90 ? a : a <= 180 ? 180 - a : a <= 270 ? a - 180 : 360 - a;
  const base = EXACT[fn][quadrantRef];
  if (!base) return null;
  const v = Math.round((fn === "sin" ? Math.sin : fn === "cos" ? Math.cos : Math.tan)((a * Math.PI) / 180) * 1e9) / 1e9;
  const negative = v < 0;
  if (base[1] === "0") return { latex: "0", text: "0" };
  return { latex: negative ? `-${base[0]}` : base[0], text: negative ? `-(${base[1]})` : base[1] };
}

const NUM: Record<string, number> = {
  "1/2": 0.5,
  "sqrt(2)/2": Math.SQRT2 / 2,
  "sqrt(3)/2": Math.sqrt(3) / 2,
  "1": 1,
  "sqrt(3)": Math.sqrt(3),
  "sqrt(3)/3": Math.sqrt(3) / 3,
};

function bruteForce(fn: Fn, targetText: string): number[] {
  const neg = targetText.startsWith("-");
  const t = (neg ? -1 : 1) * NUM[targetText.replace(/^-\((.*)\)$/, "$1")];
  const out: number[] = [];
  for (let a = 0; a <= 360; a++) {
    if (fn === "tan" && a % 180 === 90) continue; // undefined
    const v = (fn === "sin" ? Math.sin : fn === "cos" ? Math.cos : Math.tan)((a * Math.PI) / 180);
    if (Math.abs(v - t) < 1e-9) out.push(a);
  }
  return out;
}

const SPECIAL = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

/** MCR3U Trigonometric functions: exact values with special angles and the CAST rule. */
export const specialAngles = defineGenerator(
  {
    lessonId: "mcr3u-special-angles",
    course: "MCR3U",
    unitId: "mcr3u-trig",
    title: "Special angles and the CAST rule",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild" || difficulty === "medium") {
      const pool = difficulty === "mild" ? [30, 45, 60] : SPECIAL.filter((a) => a > 90 && a % 90 !== 0);
      let fn: Fn = rng.pick(["sin", "cos", "tan"] as const);
      const angle = rng.pick(pool);
      let val = exactValue(fn, angle);
      if (!val) {
        fn = "sin";
        val = exactValue(fn, angle)!;
      }
      return {
        ktca: "K",
        promptLatex: `Find the exact value of $\\${fn} ${angle}^\\circ$.`,
        answerLatex: val.latex,
        check: { kind: "numeric", expr: `${fn}(${angle} deg) - (${val.text})`, expected: 0, tol: 1e-9 },
      };
    }

    // Spicy (Thinking): solve a trig equation on 0 <= theta <= 360.
    const fn: Fn = rng.pick(["sin", "cos", "tan"] as const);
    const ref = rng.pick([30, 45, 60]);
    const negative = rng.chance(0.5);
    const base = EXACT[fn][ref]!;
    const target = negative ? `-${base[0]}` : base[0];
    const targetText = negative ? `-(${base[1]})` : base[1];
    const solutions = SPECIAL.filter((a) => {
      const v = exactValue(fn, a);
      return v !== null && v.latex === target;
    });
    return {
      ktca: "T",
      promptLatex: `Solve for $\\theta$ where $0^\\circ \\leq \\theta \\leq 360^\\circ$: $\\${fn} \\theta = ${target}$`,
      answerLatex: `\\theta = ${solutions.map((s) => `${s}^\\circ`).join(", ")}`,
      check: {
        kind: "all",
        checks: [
          ...solutions.map((s) => ({ kind: "numeric" as const, expr: `${fn}(${s} deg) - (${targetText})`, expected: 0, tol: 1e-9 })),
          {
            kind: "assert",
            // Independent brute force over every whole degree in one revolution.
            ok: bruteForce(fn, targetText).join(",") === solutions.join(","),
            note: "solution set must match a brute-force search",
          },
        ],
      },
    };
  },
);
