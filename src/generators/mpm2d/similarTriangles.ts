import { defineGenerator, type Built } from "../define";
import { formatFraction, frac } from "@/lib/mathFormat";

/** MPM2D Trigonometry: similar triangles (answer-first with a rational scale factor). */
export const similarTriangles = defineGenerator(
  {
    lessonId: "mpm2d-similar-triangles",
    course: "MPM2D",
    unitId: "mpm2d-trigonometry",
    title: "Similar triangles",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild" || difficulty === "medium") {
      if (difficulty === "medium" && rng.chance(0.5)) {
        // Application: shadows.
        const person = rng.pick([150, 160, 170, 180]); // cm
        const shadow = rng.pick([120, 200, 240, 250, 300]); // cm
        const treeShadow = rng.int(4, 15); // m
        const tree = frac(person * treeShadow, shadow);
        return {
          ktca: "A",
          promptLatex: `A student who is ${person / 100} m tall casts a shadow ${shadow / 100} m long. At the same time, a tree casts a shadow ${treeShadow} m long. How tall is the tree, to the nearest tenth of a metre?`,
          answerLatex: `\\approx ${(tree.n / tree.d).toFixed(1)} \\text{ m}`,
          check: {
            kind: "numeric",
            expr: `${person / 100} * ${treeShadow} / ${shadow / 100}`,
            expected: Number((tree.n / tree.d).toFixed(1)),
            tol: 0.05 + 1e-9,
          },
        };
      }
      // Scale factor k = p/q; sides of ABC are q*s_i, DEF are p*s_i.
      const q = rng.pick([1, 2, 3, 4]);
      let p = rng.pick([2, 3, 5, 6]);
      if (p === q) p += 1;
      const base = [rng.int(2, 6), rng.int(3, 7), rng.int(4, 8)];
      const abc = base.map((b) => b * q);
      const def = base.map((b) => b * p);
      const idx = rng.int(0, 2);
      const known = (idx + 1) % 3;
      const names = [["AB", "DE"], ["BC", "EF"], ["AC", "DF"]];
      return {
        ktca: "K",
        promptLatex: `$\\triangle ABC \\sim \\triangle DEF$ with $${names[known][0]} = ${abc[known]}$ cm, $${names[known][1]} = ${def[known]}$ cm and $${names[idx][0]} = ${abc[idx]}$ cm. Find $${names[idx][1]}$.`,
        answerLatex: `${names[idx][1]} = ${def[idx]} \\text{ cm}`,
        check: { kind: "equation", lhs: `${def[known]} / ${abc[known]}`, rhs: `${def[idx]} / ${abc[idx]}`, scope: {} },
      };
    }

    // Spicy (Thinking): DE parallel to BC inside triangle ABC.
    const ad = rng.int(2, 8);
    const db = rng.int(2, 8);
    const de = rng.int(3, 9);
    const bc = frac(de * (ad + db), ad);
    return {
      ktca: "T",
      promptLatex: `In $\\triangle ABC$, point $D$ is on $AB$ and $E$ is on $AC$ so that $DE \\parallel BC$. If $AD = ${ad}$, $DB = ${db}$ and $DE = ${de}$, find $BC$. Explain why the triangles are similar.`,
      answerLatex: `BC = ${formatFraction(bc.n, bc.d)} \\ (\\triangle ADE \\sim \\triangle ABC \\text{ by AA})`,
      check: { kind: "equation", lhs: `${de} / ${ad}`, rhs: `(${bc.n}/${bc.d}) / ${ad + db}`, scope: {} },
    };
  },
);
