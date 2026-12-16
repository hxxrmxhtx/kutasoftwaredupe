import { defineGenerator, type Built } from "../define";
import { formatFraction, frac, fracMul, fracSub } from "@/lib/mathFormat";

const fracLatex = (f: { n: number; d: number }) => formatFraction(f.n, f.d);

/** MDM4U Counting & probability: theoretical probability (answers checked by brute-force enumeration). */
export const probability = defineGenerator(
  {
    lessonId: "mdm4u-probability",
    course: "MDM4U",
    unitId: "mdm4u-counting",
    title: "Probability",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const red = rng.int(2, 9), blue = rng.int(2, 9), green = rng.int(1, 8);
      const total = red + blue + green;
      const colour = rng.pick(["red", "blue", "green"] as const);
      const count = { red, blue, green }[colour];
      const p = frac(count, total);
      return {
        ktca: "K",
        promptLatex: `A bag holds ${red} red, ${blue} blue and ${green} green marbles. One marble is drawn at random. What is the probability that it is ${colour}?`,
        answerLatex: `P(\\text{${colour}}) = ${fracLatex(p)}`,
        check: { kind: "equation", lhs: `${count}/${total}`, rhs: `${p.n}/${p.d}`, scope: {} },
      };
    }

    if (difficulty === "medium") {
      if (rng.chance(0.5)) {
        // Two dice: sum equal to s (brute force).
        const s = rng.int(3, 11);
        let ways = 0;
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) ways++;
        const p = frac(ways, 36);
        return {
          ktca: "K",
          promptLatex: `Two fair six-sided dice are rolled. What is the probability that the sum is ${s}?`,
          answerLatex: fracLatex(p),
          check: { kind: "equation", lhs: `${Math.min(s - 1, 13 - s)}/36`, rhs: `${p.n}/${p.d}`, scope: {} },
        };
      }
      // Without replacement: two of the same colour.
      const red = rng.int(3, 8), blue = rng.int(3, 8);
      const total = red + blue;
      const p = fracMul(frac(red, total), frac(red - 1, total - 1));
      // Brute force over ordered pairs of distinct marbles.
      let hits = 0, all = 0;
      for (let i = 0; i < total; i++) for (let j = 0; j < total; j++) if (i !== j) { all++; if (i < red && j < red) hits++; }
      return {
        ktca: "A",
        promptLatex: `A box has ${red} red and ${blue} blue pens. Two pens are taken without replacement. What is the probability that both are red?`,
        answerLatex: `\\frac{${red}}{${total}} \\times \\frac{${red - 1}}{${total - 1}} = ${fracLatex(p)}`,
        check: { kind: "equation", lhs: `${hits}/${all}`, rhs: `${p.n}/${p.d}`, scope: {} },
      };
    }

    // Spicy (Thinking): complement - at least one success in n independent trials.
    const n = rng.int(2, 4);
    const q = frac(rng.int(1, 4), rng.pick([5, 6]));
    const pSuccess = fracSub(1, q);
    let none = frac(1);
    for (let i = 0; i < n; i++) none = fracMul(none, q);
    const atLeastOne = fracSub(1, none);
    return {
      ktca: "T",
      promptLatex: `A basketball player makes a free throw with probability $${fracLatex(pSuccess)}$, independently each time. Find the probability that the player makes at least one of the next ${n} free throws.`,
      answerLatex: `1 - \\left(${fracLatex(q)}\\right)^${n} = ${fracLatex(atLeastOne)}`,
      check: { kind: "equation", lhs: `1 - (${q.n}/${q.d})^${n}`, rhs: `${atLeastOne.n}/${atLeastOne.d}`, scope: {} },
    };
  },
);
