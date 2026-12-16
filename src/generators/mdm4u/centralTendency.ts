import { defineGenerator, type Built } from "../define";
import { formatFixed, formatFraction, frac } from "@/lib/mathFormat";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? frac(s[m]) : frac(s[m - 1] + s[m], 2);
};

/** MDM4U One-variable statistics: mean, median, mode. */
export const centralTendency = defineGenerator(
  {
    lessonId: "mdm4u-measures-central-tendency",
    course: "MDM4U",
    unitId: "mdm4u-statistics",
    title: "Measures of central tendency",
    defaultKtca: "K",
  },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      // Answer-first: integer mean; one repeated value gives a unique mode.
      const n = rng.int(6, 9);
      const mean = rng.int(10, 40);
      let data: number[] = [];
      let last = 0;
      for (let tries = 0; tries < 50; tries++) {
        data = Array.from({ length: n - 1 }, () => mean + rng.int(-8, 8));
        data[1] = data[0]; // guarantee a repeated value
        last = mean * n - data.reduce((a, b) => a + b, 0);
        if (Math.abs(last - mean) <= 12) break;
      }
      data.push(last);
      const shuffled = rng.shuffle(data);
      const counts = new Map<number, number>();
      shuffled.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
      const maxCount = Math.max(...counts.values());
      const modes = [...counts.entries()].filter(([, c]) => c === maxCount).map(([v]) => v).sort((a, b) => a - b);
      const med = median(shuffled);
      return {
        ktca: "K",
        promptLatex: `Find the mean, median and mode of: $${shuffled.join(", ")}$`,
        answerLatex: `\\text{mean} = ${mean}, \\ \\text{median} = ${formatFraction(med.n, med.d)}, \\ \\text{mode} = ${modes.join(", ")}`,
        check: {
          kind: "all",
          checks: [
            { kind: "numeric", expr: `mean([${shuffled}])`, expected: mean, tol: 1e-9 },
            { kind: "numeric", expr: `median([${shuffled}])`, expected: med.n / med.d, tol: 1e-9 },
            { kind: "assert", ok: modes.every((m) => shuffled.filter((x) => x === m).length === maxCount), note: "mode" },
          ],
        },
      };
    }

    if (difficulty === "medium") {
      // Application: score needed on the last test for a target average.
      const tests = rng.int(3, 5);
      const target = rng.int(70, 85);
      const needed = rng.int(65, 98);
      const sum = target * (tests + 1) - needed;
      let scores: number[] = [];
      for (let tries = 0; tries < 50; tries++) {
        scores = Array.from({ length: tests }, () => target + rng.int(-10, 10));
        scores[tests - 1] = sum - scores.slice(0, tests - 1).reduce((a, b) => a + b, 0);
        if (scores[tests - 1] >= 50 && scores[tests - 1] <= 100) break;
      }
      return {
        ktca: "A",
        promptLatex: `Priya's test scores so far are ${scores.join(", ")}. What score does she need on the next test to have a mean of exactly ${target}?`,
        answerLatex: `${needed}`,
        check: { kind: "numeric", expr: `mean([${[...scores, needed]}])`, expected: target, tol: 1e-9 },
      };
    }

    // Spicy
    if (rng.chance(0.5)) {
      // Application: weighted mean for a final mark.
      const weights = [rng.pick([30, 40]), rng.pick([20, 30]), 0];
      weights[2] = 100 - weights[0] - weights[1];
      const marks = weights.map(() => rng.int(60, 95));
      const final = (marks[0] * weights[0] + marks[1] * weights[1] + marks[2] * weights[2]) / 100;
      return {
        ktca: "A",
        promptLatex: `A course mark is ${weights[0]}% tests, ${weights[1]}% assignments and ${weights[2]}% final exam. A student has ${marks[0]}% on tests, ${marks[1]}% on assignments and ${marks[2]}% on the exam. What is the final mark, to one decimal place?`,
        answerLatex: `${formatFixed(final, 1)}\\%`,
        check: {
          kind: "numeric",
          expr: `(${marks[0]}*${weights[0]} + ${marks[1]}*${weights[1]} + ${marks[2]}*${weights[2]}) / 100`,
          expected: Number(final.toFixed(1)),
          tol: 0.05 + 1e-9,
        },
      };
    }
    // Communication: effect of an outlier on mean vs median.
    const base = Array.from({ length: 6 }, () => rng.int(20, 40));
    const outlier = rng.int(120, 200);
    const all = [...base, outlier];
    const meanBefore = frac(base.reduce((a, b) => a + b, 0), base.length);
    const meanAfter = frac(all.reduce((a, b) => a + b, 0), all.length);
    const medBefore = median(base);
    const medAfter = median(all);
    const f = (x: { n: number; d: number }) => formatFixed(x.n / x.d, 1);
    return {
      ktca: "C",
      promptLatex: `The data $${base.join(", ")}$ has the value ${outlier} added. Calculate the mean and median before and after, and explain which measure better describes the centre of the new data set.`,
      answerLatex: `\\text{mean: } ${f(meanBefore)} \\to ${f(meanAfter)}, \\ \\text{median: } ${f(medBefore)} \\to ${f(medAfter)}; \\ \\text{the median, since the outlier pulls the mean up}`,
      check: {
        kind: "all",
        checks: [
          { kind: "numeric", expr: `mean([${all}])`, expected: meanAfter.n / meanAfter.d, tol: 1e-9 },
          { kind: "numeric", expr: `median([${all}])`, expected: medAfter.n / medAfter.d, tol: 1e-9 },
          { kind: "numeric", expr: `median([${base}])`, expected: medBefore.n / medBefore.d, tol: 1e-9 },
        ],
      },
    };
  },
);
