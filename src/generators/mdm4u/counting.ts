import { defineGenerator, type Built } from "../define";

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const nPr = (n: number, r: number) => fact(n) / fact(n - r);
const nCr = (n: number, r: number) => fact(n) / (fact(r) * fact(n - r));
const fmt = (n: number) => (n >= 10000 ? n.toLocaleString("en-US").replace(/,/g, "\\ ") : String(n));

/** MDM4U Counting & probability: permutations and combinations. */
export const counting = defineGenerator(
  {
    lessonId: "mdm4u-permutations-combinations",
    course: "MDM4U",
    unitId: "mdm4u-counting",
    title: "Permutations and combinations",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const n = rng.int(5, 10);
      const r = rng.int(2, Math.min(4, n - 1));
      if (rng.chance(0.5)) {
        return {
          ktca: "K",
          promptLatex: `Evaluate: $P(${n}, ${r})$`,
          answerLatex: fmt(nPr(n, r)),
          check: { kind: "numeric", expr: `permutations(${n}, ${r})`, expected: nPr(n, r), tol: 0 },
        };
      }
      return {
        ktca: "K",
        promptLatex: `Evaluate: $C(${n}, ${r})$`,
        answerLatex: fmt(nCr(n, r)),
        check: { kind: "numeric", expr: `combinations(${n}, ${r})`, expected: nCr(n, r), tol: 0 },
      };
    }

    if (difficulty === "medium") {
      if (rng.chance(0.5)) {
        const n = rng.int(8, 15);
        const role = rng.pick(["president, vice-president, and treasurer", "first, second, and third place"]);
        const rr = 3;
        return {
          ktca: "A",
          promptLatex: `In how many ways can ${role} be chosen from a group of ${n} students?`,
          answerLatex: `P(${n}, ${rr}) = ${fmt(nPr(n, rr))}`,
          check: { kind: "numeric", expr: `permutations(${n}, ${rr})`, expected: nPr(n, rr), tol: 0 },
        };
      }
      const n = rng.int(10, 20);
      const r = rng.int(3, 6);
      return {
        ktca: "A",
        promptLatex: `A committee of ${r} is to be chosen from ${n} volunteers. How many different committees are possible?`,
        answerLatex: `C(${n}, ${r}) = ${fmt(nCr(n, r))}`,
        check: { kind: "numeric", expr: `combinations(${n}, ${r})`, expected: nCr(n, r), tol: 0 },
      };
    }

    // Spicy (Thinking): counting with restrictions.
    if (rng.chance(0.5)) {
      // Committee with at least one from a group: total - none.
      const r = rng.int(3, 5);
      const girls = rng.int(4, 8);
      const boys = rng.int(r, 8);
      const ans = nCr(girls + boys, r) - nCr(boys, r);
      // Independent brute force: sum over k >= 1 girls.
      let brute = 0;
      for (let k = 1; k <= Math.min(r, girls); k++) brute += nCr(girls, k) * (r - k <= boys ? nCr(boys, r - k) : 0);
      return {
        ktca: "T",
        promptLatex: `A club has ${girls} girls and ${boys} boys. How many ${r}-person committees include at least one girl?`,
        answerLatex: `C(${girls + boys}, ${r}) - C(${boys}, ${r}) = ${fmt(ans)}`,
        check: {
          kind: "all",
          checks: [
            { kind: "numeric", expr: `combinations(${girls + boys}, ${r}) - combinations(${boys}, ${r})`, expected: ans, tol: 0 },
            { kind: "assert", ok: brute === ans, note: "brute-force count disagrees" },
          ],
        },
      };
    }
    // Arrangements where two specific people must sit together.
    const n = rng.int(5, 8);
    const ans = 2 * fact(n - 1);
    return {
      ktca: "T",
      promptLatex: `In how many ways can ${n} friends stand in a line for a photo if two of them, Ali and Bea, insist on standing together?`,
      answerLatex: `2 \\times ${n - 1}! = ${fmt(ans)}`,
      check: {
        kind: "numeric",
        expr: `2 * factorial(${n - 1})`,
        expected: ans,
        tol: 0,
      },
    };
  },
);
