import { defineGenerator, type Built } from "../define";
import { formatFixed, withArticle } from "@/lib/mathFormat";

const RAD = Math.PI / 180;

/** MPM2D Trigonometry: primary trig ratios in right triangles. Answers rounded as stated. */
export const trigRatios = defineGenerator(
  {
    lessonId: "mpm2d-trig-ratios",
    course: "MPM2D",
    unitId: "mpm2d-trigonometry",
    title: "Primary trigonometric ratios",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // Find a side given an angle and one side.
      const A = rng.int(15, 75);
      const known = rng.pick(["hyp", "adj"] as const);
      const len = rng.int(5, 30);
      const target = rng.pick(["opp", known === "hyp" ? "adj" : "hyp"] as const);
      let value: number;
      let expr: string;
      if (known === "hyp") {
        value = target === "opp" ? len * Math.sin(A * RAD) : len * Math.cos(A * RAD);
        expr = target === "opp" ? `${len}*sin(${A} deg)` : `${len}*cos(${A} deg)`;
      } else {
        value = target === "opp" ? len * Math.tan(A * RAD) : len / Math.cos(A * RAD);
        expr = target === "opp" ? `${len}*tan(${A} deg)` : `${len}/cos(${A} deg)`;
      }
      const side: Record<string, string> = { opp: "a", adj: "b", hyp: "c" };
      const rounded = Number(value.toFixed(1));
      return {
        ktca: "K",
        promptLatex: `In right triangle $ABC$, $\\angle C = 90^\\circ$, $\\angle A = ${A}^\\circ$ and $${side[known]} = ${len}$ cm. Find $${side[target]}$ to the nearest tenth of a centimetre.`,
        answerLatex: `${side[target]} \\approx ${formatFixed(value, 1)} \\text{ cm}`,
        check: { kind: "numeric", expr, expected: rounded, tol: 0.05 + 1e-9 },
      };
    }

    if (difficulty === "medium") {
      // Find an angle given two sides.
      const opp = rng.int(3, 20);
      const adj = rng.int(3, 20);
      const useHyp = rng.chance(0.5);
      let angle: number;
      let prompt: string;
      let expr: string;
      if (useHyp) {
        const hyp = opp + rng.int(2, 12);
        angle = Math.asin(opp / hyp) / RAD;
        prompt = `$a = ${opp}$ cm and $c = ${hyp}$ cm`;
        expr = `asin(${opp}/${hyp}) / (pi/180)`;
      } else {
        angle = Math.atan(opp / adj) / RAD;
        prompt = `$a = ${opp}$ cm and $b = ${adj}$ cm`;
        expr = `atan(${opp}/${adj}) / (pi/180)`;
      }
      const rounded = Math.round(angle);
      return {
        ktca: "K",
        promptLatex: `In right triangle $ABC$, $\\angle C = 90^\\circ$, ${prompt}. Find $\\angle A$ to the nearest degree.`,
        answerLatex: `\\angle A \\approx ${rounded}^\\circ`,
        check: { kind: "numeric", expr, expected: rounded, tol: 0.5 + 1e-9 },
      };
    }

    // Spicy (Application)
    if (rng.chance(0.5)) {
      const dist = rng.int(20, 80);
      const angle = rng.int(20, 65);
      const eye = rng.pick([1.5, 1.6, 1.7]);
      const h = dist * Math.tan(angle * RAD) + eye;
      return {
        ktca: "A",
        promptLatex: `From a point ${dist} m from the base of a tree, the angle of elevation to the top is $${angle}^\\circ$. The observer's eyes are ${eye} m above the ground. How tall is the tree, to the nearest tenth of a metre?`,
        answerLatex: `\\approx ${formatFixed(h, 1)} \\text{ m}`,
        check: { kind: "numeric", expr: `${dist}*tan(${angle} deg) + ${eye}`, expected: Number(h.toFixed(1)), tol: 0.05 + 1e-9 },
      };
    }
    // Two-triangle problem: two angles of depression from a cliff.
    const cliff = rng.int(40, 120);
    const a1 = rng.int(35, 60);
    const a2 = a1 - rng.int(8, 20);
    const gap = cliff / Math.tan(a2 * RAD) - cliff / Math.tan(a1 * RAD);
    return {
      ktca: "T",
      promptLatex: `From the top of ${withArticle(cliff)} m cliff, the angles of depression to two boats in line with the cliff are $${a1}^\\circ$ and $${a2}^\\circ$. How far apart are the boats, to the nearest metre?`,
      answerLatex: `\\approx ${Math.round(gap)} \\text{ m}`,
      check: {
        kind: "numeric",
        expr: `${cliff}/tan(${a2} deg) - ${cliff}/tan(${a1} deg)`,
        expected: Math.round(gap),
        tol: 0.5 + 1e-9,
      },
    };
  },
);
