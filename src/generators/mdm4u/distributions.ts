import { defineGenerator, type Built } from "../define";
import { formatFraction, formatNumber } from "@/lib/mathFormat";

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const choose = (n: number, r: number): number => Math.round(fact(n) / (fact(r) * fact(n - r)));
const U = "mdm4u-u4";
const meta = (lessonId: string, title: string) => ({ lessonId, course: "MDM4U" as const, unitId: U, title, defaultKtca: "K" as const });
const r4 = (x: number) => Number(x.toFixed(4));
const TOL4 = 0.00005 + 1e-12;

/** Discrete uniform distribution: probabilities and expected value. */
export const uniformDistribution = defineGenerator(meta("mdm4u-d30", "Uniform distribution"), (difficulty, rng): Built => {
  const n = rng.pick([4, 6, 8, 10, 12, 20]);
  if (difficulty === "mild") {
    const k = rng.int(2, n - 1);
    return {
      ktca: "K",
      promptLatex: `A fair ${n}-sided die, numbered 1 to ${n}, is rolled. Find $P(X > ${k})$.`,
      answerLatex: formatFraction(n - k, n),
      check: { kind: "equation", lhs: `(${n} - ${k})/${n}`, rhs: `${n - k}/${n}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `A fair ${n}-sided die, numbered 1 to ${n}, is rolled. Find the expected value of the number rolled.`,
      answerLatex: `E(X) = ${formatFraction(n + 1, 2)}`,
      check: { kind: "equation", lhs: `sum(1:${n})/${n}`, rhs: `(${n}+1)/2`, scope: {} },
    };
  }
  const prize = rng.int(2, 6) * 5, cost = rng.int(2, 5);
  const ev = prize / n - cost;
  return {
    ktca: "T",
    promptLatex: `A game costs \\$${cost} to play. You roll a fair ${n}-sided die and win \\$${prize} if you roll a ${n}. What is the expected gain per game?`,
    answerLatex: `${ev < 0 ? "-" : ""}\\$${formatNumber(Math.abs(ev), 2)}`,
    check: { kind: "numeric", expr: `${prize}/${n} - ${cost}`, expected: Number(ev.toFixed(2)), tol: 0.005 + 1e-9 },
  };
});

/** Binomial distribution. */
export const binomialDistribution = defineGenerator(meta("mdm4u-d31", "Binomial distribution: building it"), (difficulty, rng): Built => {
  const n = rng.int(5, 12);
  const pPct = rng.pick([10, 20, 25, 30, 40, 50, 60, 70, 75, 80]);
  const p = pPct / 100;
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `A basketball player makes ${pPct}% of free throws. In ${n} independent attempts, what is the expected number made?`,
      answerLatex: `E(X) = ${formatNumber(n * p)}`,
      check: { kind: "equation", lhs: `${n}*${pPct}/100`, rhs: `${n * pPct}/100`, scope: {} },
    };
  }
  const x = rng.int(1, n - 1);
  const prob = choose(n, x) * p ** x * (1 - p) ** (n - x);
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `A multiple-choice quiz question is answered correctly ${pPct}% of the time. For ${n} independent questions, find $P(X = ${x})$, to four decimal places.`,
      answerLatex: `\\approx ${prob.toFixed(4)}`,
      check: { kind: "numeric", expr: `combinations(${n}, ${x})*(${p})^${x}*(1-${p})^(${n}-${x})`, expected: r4(prob), tol: TOL4 },
    };
  }
  const atLeast = 1 - (1 - p) ** n;
  return {
    ktca: "T",
    promptLatex: `Each seed in a packet sprouts with probability ${formatNumber(p)}, independently. If ${n} seeds are planted, what is the probability that at least one sprouts? Round to four decimal places.`,
    answerLatex: `\\approx ${atLeast.toFixed(4)}`,
    check: { kind: "numeric", expr: `1 - (1-${p})^${n}`, expected: r4(atLeast), tol: TOL4 },
  };
});

/** Hypergeometric distribution (without replacement). */
export const hypergeometricDistribution = defineGenerator(meta("mdm4u-d33", "Hypergeometric distribution: building it"), (difficulty, rng): Built => {
  let a = 0, b = 0, n = 0, x = 0;
  do {
    a = rng.int(4, 9);
    b = rng.int(4, 9);
    n = difficulty === "mild" ? 2 : rng.int(3, 5);
    x = difficulty === "mild" ? 2 : rng.int(1, Math.min(n, a));
  } while (n - x > b);
  const prob = (choose(a, x) * choose(b, n - x)) / choose(a + b, n);
  const expr = `combinations(${a}, ${x})*combinations(${b}, ${n - x})/combinations(${a + b}, ${n})`;
  if (difficulty === "spicy") {
    const ev = (n * a) / (a + b);
    return {
      ktca: "T",
      promptLatex: `A committee of ${n} is chosen at random from ${a} teachers and ${b} students. Find the probability that exactly ${x} ${x === 1 ? "teacher is" : "teachers are"} chosen (four decimal places), and the expected number of teachers.`,
      answerLatex: `\\approx ${prob.toFixed(4)}, E(X) = ${formatFraction(n * a, a + b)}`,
      check: { kind: "all", checks: [
        { kind: "numeric", expr, expected: r4(prob), tol: TOL4 },
        { kind: "numeric", expr: `${n}*${a}/(${a}+${b})`, expected: ev, tol: 1e-9 },
      ] },
    };
  }
  return {
    ktca: "K",
    promptLatex: `A box holds ${a} red and ${b} blue pens. ${n === 2 ? "Two pens are" : `${n} pens are`} drawn without replacement. Find the probability that exactly ${x} ${x === 1 ? "is" : "are"} red, to four decimal places.`,
    answerLatex: `\\approx ${prob.toFixed(4)}`,
    check: { kind: "numeric", expr, expected: r4(prob), tol: TOL4 },
  };
});

/** Normal distribution: the 68-95-99.7 rule and z-scores. */
export const normalDistribution = defineGenerator({ ...meta("mdm4u-d53", "Normal distribution"), unitId: "mdm4u-u6" }, (difficulty, rng): Built => {
  const mu = rng.int(40, 90), sigma = rng.int(3, 12);
  if (difficulty === "mild") {
    const k = rng.int(1, 3);
    const pct = [68, 95, 99.7][k - 1];
    return {
      ktca: "K",
      promptLatex: `Test scores are normally distributed with mean ${mu} and standard deviation ${sigma}. About what percent of scores lie between ${mu - k * sigma} and ${mu + k * sigma}?`,
      answerLatex: `\\approx ${pct}\\%`,
      check: { kind: "assert", ok: (mu + k * sigma - mu) / sigma === k, note: `within ${k} standard deviations` },
    };
  }
  const x = mu + rng.int(-25, 25) / 10 * sigma;
  const xr = Math.round(x);
  const z = (xr - mu) / sigma;
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `Heights are normally distributed with mean ${mu} cm and standard deviation ${sigma} cm. Find the $z$-score of a height of ${xr} cm, to two decimal places.`,
      answerLatex: `z \\approx ${z.toFixed(2)}`,
      check: { kind: "numeric", expr: `(${xr} - ${mu})/${sigma}`, expected: Number(z.toFixed(2)), tol: 0.005 + 1e-9 },
    };
  }
  const k = rng.int(1, 2);
  const above = k === 1 ? 16 : 2.5;
  return {
    ktca: "T",
    promptLatex: `The life of a battery is normally distributed with mean ${mu} hours and standard deviation ${sigma} hours. Using the 68-95-99.7 rule, about what percent of batteries last longer than ${mu + k * sigma} hours?`,
    answerLatex: `\\approx ${above}\\%`,
    check: { kind: "numeric", expr: `(100 - ${k === 1 ? 68 : 95})/2`, expected: above, tol: 1e-9 },
  };
});
