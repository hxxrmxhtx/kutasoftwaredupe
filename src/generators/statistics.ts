import { defineGenerator, type Built } from "./define";
import { formatFixed, formatNumber } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";
import type { CourseCode, Difficulty } from "@/lib/types";

/** Median of a sorted list. */
const median = (xs: number[]) => {
  const m = xs.length >> 1;
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
};
/** Quartiles by the "median of each half" method used in Ontario classrooms (middle value excluded when n is odd). */
export function quartiles(sorted: number[]) {
  const h = sorted.length >> 1;
  return { q1: median(sorted.slice(0, h)), q2: median(sorted), q3: median(sorted.slice(sorted.length - h)) };
}

const CONTEXTS = [
  ["daily high temperatures (°C)", 5, 30],
  ["quiz scores out of 50", 20, 50],
  ["minutes spent on homework", 10, 90],
  ["heights of seedlings (cm)", 4, 40],
  ["points scored per game", 40, 110],
] as const;

function dataSet(rng: Rng, difficulty: Difficulty) {
  const [label, lo, hi] = rng.pick(CONTEXTS);
  const n = difficulty === "mild" ? rng.pick([7, 9, 11]) : rng.int(8, 13);
  const xs = Array.from({ length: n }, () => rng.int(lo, hi));
  return { label, xs, sorted: [...xs].sort((a, b) => a - b) };
}

function quartileGenerator(lessonId: string, course: CourseCode, unitId: string, title: string) {
  return defineGenerator({ lessonId, course, unitId, title, defaultKtca: "K" }, (difficulty, rng): Built => {
    const { label, xs, sorted } = dataSet(rng, difficulty);
    const { q1, q2, q3 } = quartiles(sorted);
    const iqr = q3 - q1;
    const list = xs.join(", ");
    if (difficulty === "spicy") {
      // Add a far value so the outlier rule has something to find.
      let out = sorted[sorted.length - 1] + Math.ceil(1.5 * Math.max(iqr, 2)) + rng.int(3, 12);
      let all: number[], qq: ReturnType<typeof quartiles>, fence: number;
      for (;;) {
        all = [...sorted, out].sort((a, b) => a - b);
        qq = quartiles(all);
        fence = qq.q3 + 1.5 * (qq.q3 - qq.q1);
        if (out > fence) break;
        out += 5;
      }
      const outliers = all.filter((v) => v > fence || v < qq.q1 - 1.5 * (qq.q3 - qq.q1));
      return {
        ktca: "T",
        promptLatex: `The ${label} are: ${rng.shuffle(all).join(", ")}. Use the $1.5 \\times IQR$ rule to decide whether any value is an outlier.`,
        answerLatex: `Q_1 = ${formatNumber(qq.q1)}, Q_3 = ${formatNumber(qq.q3)}, \\text{ upper fence } ${formatNumber(fence)}; \\text{ outlier: } ${outliers.join(", ")}`,
        check: { kind: "assert", ok: outliers.includes(out), note: "added value lies beyond the fence" },
      };
    }
    return {
      ktca: "K",
      promptLatex: `The ${label} are: ${list}. Find the median, the first and third quartiles, and the interquartile range.`,
      answerLatex: `\\text{median} = ${formatNumber(q2)}, Q_1 = ${formatNumber(q1)}, Q_3 = ${formatNumber(q3)}, IQR = ${formatNumber(iqr)}`,
      check: { kind: "assert", ok: sorted.filter((v) => v <= q2).length >= xs.length / 2 && q1 <= q2 && q2 <= q3, note: "quartiles ordered and median splits the data" },
    };
  });
}

export const quartilesMth1w = quartileGenerator("mth1w-d62", "MTH1W", "mth1w-u7", "Quartiles and box plots");
export const quartilesMdm4u = quartileGenerator("mdm4u-d48", "MDM4U", "mdm4u-u6", "Range, quartiles and percentiles");

/** Population standard deviation of a small data set (mean is a whole number). */
export const standardDeviation = defineGenerator(
  { lessonId: "mdm4u-d49", course: "MDM4U", unitId: "mdm4u-u6", title: "Variance and standard deviation", defaultKtca: "K" },
  (difficulty, rng): Built => {
    for (;;) {
      const n = difficulty === "mild" ? 5 : difficulty === "medium" ? rng.int(6, 8) : rng.int(8, 10);
      const xs = Array.from({ length: n }, () => rng.int(2, 30));
      const sum = xs.reduce((a, b) => a + b, 0);
      if (sum % n !== 0) continue;
      const mean = sum / n;
      const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / n;
      const sd = Math.sqrt(variance);
      const expr = `sqrt(sum((([${xs.join(",")}]) - ${mean}).^2)/${n})`;
      if (difficulty === "mild") {
        return {
          ktca: "K",
          promptLatex: `Find the mean and the population variance of: ${xs.join(", ")}.`,
          answerLatex: `\\mu = ${mean}, \\sigma^2 = ${formatNumber(variance, 2)}`,
          check: { kind: "numeric", expr: `sum((([${xs.join(",")}]) - ${mean}).^2)/${n}`, expected: variance, tol: 1e-9 },
        };
      }
      return {
        ktca: difficulty === "spicy" ? "A" : "K",
        promptLatex:
          difficulty === "spicy"
            ? `A coach records the number of push-ups each of ${n} athletes can do: ${xs.join(", ")}. Find the mean and the population standard deviation, to one decimal place.`
            : `Find the population standard deviation of: ${xs.join(", ")}. Round to one decimal place.`,
        answerLatex: difficulty === "spicy" ? `\\mu = ${mean}, \\sigma \\approx ${formatFixed(sd, 1)}` : `\\sigma \\approx ${formatFixed(sd, 1)}`,
        check: { kind: "numeric", expr, expected: Number(sd.toFixed(1)), tol: 0.05 + 1e-9 },
      };
    }
  },
);
