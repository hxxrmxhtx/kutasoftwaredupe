import { defineGenerator, type Built } from "../define";
import { formatFraction, formatLinear, frac, textFrac } from "@/lib/mathFormat";

/** Generators for MDM4U lessons the banks cover thinly. Answer-first throughout. */

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n: number, r: number): number => (r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r))));
const P = (n: number, r: number): number => Math.round(fact(n) / fact(n - r));
/** 1 000 000 style grouping, the way Ontario texts print large counts. */
const big = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\ ");
const dec = (x: number) => String(Number(x.toFixed(4)));

export const countingPrinciple = defineGenerator(
  { lessonId: "mdm4u-d2", course: "MDM4U", unitId: "mdm4u-u1", title: "Multiplicative counting principle", defaultKtca: "A" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const a = rng.int(2, 6), b = rng.int(3, 8), c = rng.int(2, 5);
      return {
        ktca: "A",
        promptLatex: `A sandwich shop offers ${a} breads, ${b} fillings and ${c} sauces. How many different sandwiches with one of each are possible?`,
        answerLatex: big(a * b * c),
        check: { kind: "equation", lhs: `${a}*${b}*${c}`, rhs: `${a * b * c}`, scope: {} },
      };
    }
    if (difficulty === "medium") {
      const L = rng.int(2, 3), D = rng.int(2, 4), rep = rng.chance(0.5);
      const n = rep ? 26 ** L * 10 ** D : P(26, L) * P(10, D);
      return {
        ktca: "A",
        promptLatex: `A licence plate has ${L} letters followed by ${D} digits. How many plates are possible if letters and digits ${rep ? "may" : "may not"} repeat?`,
        answerLatex: big(n),
        check: { kind: "equation", lhs: rep ? `26^${L}*10^${D}` : `${P(26, L)}*${P(10, D)}`, rhs: `${n}`, scope: {} },
      };
    }
    const len = rng.int(4, 6);
    const n = 26 * P(35, len - 1);
    return {
      ktca: "T",
      promptLatex: `A ${len}-character password uses the 26 letters and 10 digits, must start with a letter, and may not repeat any character. How many passwords are possible?`,
      answerLatex: big(n),
      check: { kind: "equation", lhs: `26*${P(35, len - 1)}`, rhs: `${n}`, scope: {} },
    };
  },
);

const REPEAT_WORDS = ["BOOK", "LEVEL", "BANANA", "PEPPER", "COFFEE", "TORONTO", "OTTAWA", "CANADA", "SUCCESS", "GEOMETRY", "LETTERS", "ALGEBRA", "PARALLEL"];
const arrangements = (w: string) => {
  const counts = [...w].reduce<Record<string, number>>((m, ch) => ({ ...m, [ch]: (m[ch] ?? 0) + 1 }), {});
  return fact(w.length) / Object.values(counts).reduce((p, k) => p * fact(k), 1);
};

export const likeObjects = defineGenerator(
  { lessonId: "mdm4u-d7", course: "MDM4U", unitId: "mdm4u-u1", title: "Permutations with like objects", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const w = rng.pick(REPEAT_WORDS.filter((x) => x.length <= 7));
      const n = arrangements(w);
      return { ktca: "K", promptLatex: `How many different arrangements of the letters of ${w} are possible?`, answerLatex: big(n), check: { kind: "assert", ok: Number.isInteger(n), note: "n! divided by repeats" } };
    }
    if (difficulty === "medium") {
      const e = rng.int(2, 6), nn = rng.int(2, 5);
      return {
        ktca: "A",
        promptLatex: `On a street grid, how many shortest routes go from a corner to the corner ${e} blocks east and ${nn} blocks north?`,
        answerLatex: big(C(e + nn, e)),
        check: { kind: "equation", lhs: `${e + nn}!/(${e}!*${nn}!)`, rhs: `${C(e + nn, e)}`, scope: {} },
      };
    }
    const w = rng.pick(REPEAT_WORDS.filter((x) => x.length >= 6));
    const first = rng.pick([...new Set(w)]);
    const rest = w.replace(first, "");
    const n = arrangements(rest);
    return {
      ktca: "T",
      promptLatex: `How many arrangements of the letters of ${w} begin with ${first}?`,
      answerLatex: big(n),
      check: { kind: "assert", ok: Number.isInteger(n) && n < arrangements(w), note: "fix the first letter, arrange the rest" },
    };
  },
);

export const vennDiagrams = defineGenerator(
  { lessonId: "mdm4u-d12", course: "MDM4U", unitId: "mdm4u-u2", title: "Sets and Venn diagrams", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const both = rng.int(3, 15), onlyA = rng.int(5, 30), onlyB = rng.int(5, 30), neither = rng.int(2, 20);
    const A = onlyA + both, B = onlyB + both, total = onlyA + onlyB + both + neither;
    const [sa, sb] = rng.pick([["play soccer", "play basketball"], ["take French", "take music"], ["own a dog", "own a cat"], ["walk to school", "bring a lunch"]]);
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `In a class, ${A} students ${sa}, ${B} ${sb}, and ${both} do both. How many students ${sa} or ${sb}?`,
        answerLatex: `${A + B - both}`,
        check: { kind: "equation", lhs: `${A} + ${B} - ${both}`, rhs: `${onlyA + onlyB + both}`, scope: {} },
      };
    if (difficulty === "medium")
      return {
        ktca: "A",
        promptLatex: `Of ${total} students, ${A} ${sa}, ${B} ${sb}, and ${both} do both. How many students do neither?`,
        answerLatex: `${neither}`,
        check: { kind: "equation", lhs: `${total} - (${A} + ${B} - ${both})`, rhs: `${neither}`, scope: {} },
      };
    const [oa, ob, oc, ab, ac, bc, abc] = [rng.int(8, 25), rng.int(8, 25), rng.int(8, 25), rng.int(2, 9), rng.int(2, 9), rng.int(2, 9), rng.int(1, 5)];
    const nA = oa + ab + ac + abc, nB = ob + ab + bc + abc, nC = oc + ac + bc + abc;
    const union = oa + ob + oc + ab + ac + bc + abc;
    return {
      ktca: "T",
      promptLatex: `A survey found ${nA} people like apples, ${nB} like bananas and ${nC} like cherries. ${ab + abc} like apples and bananas, ${ac + abc} like apples and cherries, ${bc + abc} like bananas and cherries, and ${abc} like all three. How many like at least one of the three fruits?`,
      answerLatex: `${union}`,
      check: { kind: "equation", lhs: `${nA} + ${nB} + ${nC} - ${ab + abc} - ${ac + abc} - ${bc + abc} + ${abc}`, rhs: `${union}`, scope: {} },
    };
  },
);

export const conditionalProbability = defineGenerator(
  { lessonId: "mdm4u-d23", course: "MDM4U", unitId: "mdm4u-u3", title: "Conditional probability", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const sAndI = rng.int(10, 60), sNotI = rng.int(10, 80), nsAndI = rng.int(5, 50), nsNotI = rng.int(10, 80);
    const S = sAndI + sNotI, I = sAndI + nsAndI, N = S + nsAndI + nsNotI;
    const setup = `Of ${N} students surveyed, ${S} play a sport. Of the students who play a sport, ${sAndI} also play an instrument. Of those who do not play a sport, ${nsAndI} play an instrument.`;
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `${setup} A student who plays a sport is chosen at random. What is the probability that this student plays an instrument?`,
        answerLatex: formatFraction(sAndI, S),
        check: { kind: "equation", lhs: `${sAndI}/${S}`, rhs: textFrac(frac(sAndI, S)), scope: {} },
      };
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `${setup} A student who plays an instrument is chosen at random. What is the probability that this student plays a sport?`,
        answerLatex: formatFraction(sAndI, I),
        check: { kind: "equation", lhs: `${sAndI}/(${sAndI} + ${nsAndI})`, rhs: textFrac(frac(sAndI, I)), scope: {} },
      };
    const indep = sAndI * N === S * I;
    return {
      ktca: "T",
      promptLatex: `${setup} Are "plays a sport" and "plays an instrument" independent? Compare $P(\\text{instrument} \\mid \\text{sport})$ with $P(\\text{instrument})$.`,
      answerLatex: `${formatFraction(sAndI, S)} ${indep ? "=" : "\\ne"} ${formatFraction(I, N)}, \\text{ so they are ${indep ? "" : "not "}independent}`,
      check: { kind: "assert", ok: indep === (frac(sAndI, S).n * frac(I, N).d === frac(I, N).n * frac(sAndI, S).d), note: "cross-multiplied comparison" },
    };
  },
);

export const probabilityCombinations = defineGenerator(
  { lessonId: "mdm4u-d25", course: "MDM4U", unitId: "mdm4u-u3", title: "Probability with combinations", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const g = rng.int(4, 9), b = rng.int(4, 9), n = g + b, k = rng.int(3, Math.min(5, g, b));
    const total = C(n, k);
    if (difficulty === "mild")
      return {
        ktca: "A",
        promptLatex: `A committee of ${k} is chosen at random from ${g} girls and ${b} boys. What is the probability that all ${k} members are girls?`,
        answerLatex: formatFraction(C(g, k), total),
        check: { kind: "equation", lhs: `${C(g, k)}/${total}`, rhs: textFrac(frac(C(g, k), total)), scope: {} },
      };
    if (difficulty === "medium") {
      const j = rng.int(1, k - 1), fav = C(g, j) * C(b, k - j);
      return {
        ktca: "A",
        promptLatex: `A committee of ${k} is chosen at random from ${g} girls and ${b} boys. What is the probability that exactly ${j} ${j === 1 ? "is a girl" : "are girls"}?`,
        answerLatex: formatFraction(fav, total),
        check: { kind: "equation", lhs: `${C(g, j)}*${C(b, k - j)}/${total}`, rhs: textFrac(frac(fav, total)), scope: {} },
      };
    }
    const fav = total - C(b, k);
    return {
      ktca: "T",
      promptLatex: `A committee of ${k} is chosen at random from ${g} girls and ${b} boys. What is the probability that the committee includes at least one girl?`,
      answerLatex: formatFraction(fav, total),
      check: { kind: "equation", lhs: `1 - ${C(b, k)}/${total}`, rhs: textFrac(frac(fav, total)), scope: {} },
    };
  },
);

/** A probability table in tenths/hundredths that sums to 1. */
function distribution(rng: { int(a: number, b: number): number; shuffle<T>(x: readonly T[]): T[] }, size: number) {
  const parts = new Array(size).fill(1);
  for (let left = 20 - size; left > 0; left--) parts[rng.int(0, size - 1)]++;
  return parts.map((p) => p * 5); // hundredths
}
const pTable = (xs: number[], ps: number[], hide = -1) => xs.map((x, i) => `$P(X = ${x}) = ${i === hide ? "?" : dec(ps[i] / 100)}$`).join(", ");

export const randomVariables = defineGenerator(
  { lessonId: "mdm4u-d28", course: "MDM4U", unitId: "mdm4u-u4", title: "Random variables and distributions", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "spicy") {
      const n = rng.int(2, 3);
      const probs = Array.from({ length: n + 1 }, (_, i) => formatFraction(C(n, i), 2 ** n));
      return {
        ktca: "T",
        promptLatex: `${n === 2 ? "Two" : "Three"} fair coins are tossed. Let $X$ be the number of heads. Give the probability distribution of $X$.`,
        answerLatex: probs.map((p, i) => `P(X = ${i}) = ${p}`).join(", \\ "),
        check: { kind: "assert", ok: Array.from({ length: n + 1 }, (_, i) => C(n, i)).reduce((a, b) => a + b, 0) === 2 ** n, note: "probabilities sum to 1" },
      };
    }
    const size = rng.int(3, 5), ps = distribution(rng, size), xs = Array.from({ length: size }, (_, i) => i);
    if (difficulty === "mild") {
      const hide = rng.int(0, size - 1);
      return {
        ktca: "K",
        promptLatex: `A discrete random variable has ${pTable(xs, ps, hide)}. Find the missing probability.`,
        answerLatex: dec(ps[hide] / 100),
        check: { kind: "equation", lhs: `1 - (${ps.filter((_, i) => i !== hide).join(" + ")})/100`, rhs: `${ps[hide]}/100`, scope: {} },
      };
    }
    const k = rng.int(1, size - 1), tail = ps.slice(k).reduce((a, b) => a + b, 0);
    return {
      ktca: "K",
      promptLatex: `A discrete random variable has ${pTable(xs, ps)}. Find $P(X \\ge ${k})$.`,
      answerLatex: dec(tail / 100),
      check: { kind: "equation", lhs: `(${ps.slice(k).join(" + ")})/100`, rhs: `${tail}/100`, scope: {} },
    };
  },
);

export const expectedValue = defineGenerator(
  { lessonId: "mdm4u-d29", course: "MDM4U", unitId: "mdm4u-u4", title: "Expected value", defaultKtca: "K" },
  (difficulty, rng): Built => {
    if (difficulty === "mild") {
      const size = rng.int(3, 4), ps = distribution(rng, size);
      const xs: number[] = [rng.int(0, 3)];
      while (xs.length < size) xs.push(xs[xs.length - 1] + rng.int(1, 3));
      const E = xs.reduce((s, x, i) => s + x * ps[i], 0) / 100;
      return {
        ktca: "K",
        promptLatex: `A random variable has ${pTable(xs, ps)}. Find $E(X)$.`,
        answerLatex: `E(X) = ${dec(E)}`,
        check: { kind: "numeric", expr: xs.map((x, i) => `${x}*${ps[i] / 100}`).join(" + "), expected: E, tol: 1e-9 },
      };
    }
    const sides = rng.pick([6, 8, 10, 12]);
    const win = rng.int(1, 3);
    if (difficulty === "medium") {
      const cost = rng.int(1, 5), prize = rng.int(5, 30);
      const E = frac(win * prize - sides * cost, sides);
      return {
        ktca: "A",
        promptLatex: `A game costs ${cost} ${cost === 1 ? "dollar" : "dollars"} to play. You roll a fair ${sides}-sided die and win ${prize} dollars if you roll ${win === 1 ? `a ${sides}` : `${sides - win + 1} or higher`}. What is your expected gain per game?`,
        answerLatex: `${formatFraction(E.n, E.d)} \\text{ dollars}`,
        check: { kind: "equation", lhs: `${win}/${sides}*${prize} - ${cost}`, rhs: textFrac(E), scope: {} },
      };
    }
    const cost = rng.int(1, 6), prize = frac(sides * cost, win);
    return {
      ktca: "T",
      promptLatex: `A game costs ${cost} ${cost === 1 ? "dollar" : "dollars"} to play. You roll a fair ${sides}-sided die and win a prize if you roll ${win === 1 ? `a ${sides}` : `${sides - win + 1} or higher`}. What prize makes the game fair?`,
      answerLatex: `${formatFraction(prize.n, prize.d)} \\text{ dollars}`,
      check: { kind: "equation", lhs: `${win}/${sides}*w - ${cost}`, rhs: "0", scope: { w: textFrac(prize) } },
    };
  },
);

const Z_VALUES = [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 0.25, -0.75, 1.25, 1.75];

export const zScores = defineGenerator(
  { lessonId: "mdm4u-d50", course: "MDM4U", unitId: "mdm4u-u6", title: "Z-scores", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const mu = rng.int(40, 90), sigma = 4 * rng.int(1, 4), z = rng.pick(Z_VALUES), x = mu + z * sigma;
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `A data set has mean ${mu} and standard deviation ${sigma}. Find the $z$-score of ${x}.`,
        answerLatex: `z = ${z}`,
        check: { kind: "equation", lhs: `(${x} - ${mu})/${sigma}`, rhs: `${z}`, scope: {} },
      };
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `A data set has mean ${mu} and standard deviation ${sigma}. Which value has a $z$-score of ${z}?`,
        answerLatex: `${x}`,
        check: { kind: "equation", lhs: `${mu} + (${z})*${sigma}`, rhs: `${x}`, scope: {} },
      };
    let z2 = rng.pick(Z_VALUES);
    while (z2 === z) z2 = rng.pick(Z_VALUES);
    const mu2 = rng.int(40, 90), s2 = 5 * rng.int(1, 3), x2 = mu2 + z2 * s2;
    const better = z > z2 ? "Amir" : "Bea";
    return {
      ktca: "T",
      promptLatex: `Amir scored ${x} on a test with mean ${mu} and standard deviation ${sigma}. Bea scored ${x2} on a different test with mean ${mu2} and standard deviation ${s2}. Use $z$-scores to decide who did better relative to their class.`,
      answerLatex: `z_{\\text{Amir}} = ${z}, \\ z_{\\text{Bea}} = ${z2}; \\ \\text{${better}}`,
      check: { kind: "all", checks: [
        { kind: "equation", lhs: `(${x} - ${mu})/${sigma}`, rhs: `${z}`, scope: {} },
        { kind: "equation", lhs: `(${x2} - ${mu2})/${s2}`, rhs: `${z2}`, scope: {} },
      ] },
    };
  },
);

export const workingBackwards = defineGenerator(
  { lessonId: "mdm4u-d55", course: "MDM4U", unitId: "mdm4u-u6", title: "Working backwards from a probability", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const pct = rng.pick([{ p: 90, z: 1.28 }, { p: 95, z: 1.645 }, { p: 80, z: 0.84 }, { p: 75, z: 0.67 }, { p: 10, z: -1.28 }, { p: 25, z: -0.67 }]);
    const mu = 5 * rng.int(10, 18), sigma = rng.int(4, 12);
    if (difficulty === "mild" || difficulty === "medium") {
      const x = mu + pct.z * sigma;
      const thing = difficulty === "mild" ? "test scores" : "the masses of apples, in grams,";
      return {
        ktca: "A",
        promptLatex: `Suppose ${thing} are normally distributed with mean ${mu} and standard deviation ${sigma}. The ${pct.p}th percentile has $z \\approx ${pct.z}$. Find the value at the ${pct.p}th percentile, to one decimal place.`,
        answerLatex: `\\approx ${x.toFixed(1)}`,
        check: { kind: "numeric", expr: `${mu} + ${pct.z}*${sigma}`, expected: x, tol: 1e-9 },
      };
    }
    const z = rng.pick([1, 1.5, 2, -1, -2, 0.5]), x = mu + z * sigma;
    return {
      ktca: "T",
      promptLatex: `A normal distribution has mean ${mu}. The value ${x} has a $z$-score of ${z}. Find the standard deviation.`,
      answerLatex: `\\sigma = ${sigma}`,
      check: { kind: "equation", lhs: `(${x} - ${mu})/s`, rhs: `${z}`, scope: { s: `${sigma}` } },
    };
  },
);

const SCENARIOS = [
  { x: "hours studied", y: "test score", xu: "h", yu: "points" },
  { x: "temperature in °C", y: "drinks sold", xu: "°C", yu: "drinks" },
  { x: "age of a car in years", y: "value in thousands of dollars", xu: "years", yu: "thousand dollars" },
];

export const linearRegression = defineGenerator(
  { lessonId: "mdm4u-d61", course: "MDM4U", unitId: "mdm4u-u7", title: "Linear regression", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const s = rng.pick(SCENARIOS);
    const m = s.xu === "years" ? -rng.int(1, 3) : rng.int(2, 6), b = s.xu === "years" ? rng.int(25, 40) : rng.int(20, 50);
    const line = `\\hat{y} = ${formatLinear(m, b)}`;
    if (difficulty === "mild") {
      const x = rng.int(2, 9);
      return {
        ktca: "A",
        promptLatex: `The line of best fit relating ${s.x} ($x$) to ${s.y} ($y$) is $${line}$. Predict $y$ when $x = ${x}$.`,
        answerLatex: `${m * x + b}`,
        check: { kind: "equation", lhs: `${m}*${x} + ${b}`, rhs: `${m * x + b}`, scope: {} },
      };
    }
    if (difficulty === "medium") {
      const x = rng.int(2, 9), y = m * x + b;
      return {
        ktca: "A",
        promptLatex: `The line of best fit relating ${s.x} ($x$) to ${s.y} ($y$) is $${line}$. For what value of $x$ does the model predict $y = ${y}$?`,
        answerLatex: `x = ${x}`,
        check: { kind: "equation", lhs: `${m}*x + ${b}`, rhs: `${y}`, scope: { x: `${x}` } },
      };
    }
    const xbar = rng.int(3, 9), ybar = m * xbar + b;
    return {
      ktca: "T",
      promptLatex: `A least-squares line has slope ${m}. The data have mean $\\bar{x} = ${xbar}$ and $\\bar{y} = ${ybar}$. Find the equation of the line.`,
      answerLatex: line,
      check: { kind: "equation", lhs: `${ybar} - ${m}*${xbar}`, rhs: `${b}`, scope: {} },
    };
  },
);

export const residuals = defineGenerator(
  { lessonId: "mdm4u-d62", course: "MDM4U", unitId: "mdm4u-u7", title: "Residuals, outliers and r²", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const m = rng.int(2, 6), b = rng.int(10, 40), x = rng.int(2, 9), r = rng.nonZero(-8, 8), y = m * x + b + r;
    const line = `\\hat{y} = ${m}x + ${b}`;
    if (difficulty === "mild")
      return {
        ktca: "K",
        promptLatex: `For the line of best fit $${line}$, find the residual for the data point $(${x}, ${y})$.`,
        answerLatex: `${r}`,
        check: { kind: "equation", lhs: `${y} - (${m}*${x} + ${b})`, rhs: `${r}`, scope: {} },
      };
    if (difficulty === "medium")
      return {
        ktca: "K",
        promptLatex: `For the line of best fit $${line}$, is the data point $(${x}, ${y})$ above or below the line? Give its residual.`,
        answerLatex: `\\text{${r > 0 ? "above" : "below"}}, \\ \\text{residual } ${r}`,
        check: { kind: "equation", lhs: `${y} - (${m}*${x} + ${b})`, rhs: `${r}`, scope: {} },
      };
    const rv = rng.pick([0.9, 0.8, 0.7, 0.6, -0.9, -0.8, -0.7, -0.5]);
    const r2 = Math.round(rv * rv * 100);
    return {
      ktca: "C",
      promptLatex: `A linear model has correlation coefficient $r = ${rv}$. Find $r^2$ and state what it tells you.`,
      answerLatex: `r^2 = ${dec(rv * rv)}; \\ \\text{about } ${r2}\\% \\text{ of the variation in } y \\text{ is explained by the linear model}`,
      check: { kind: "numeric", expr: `(${rv})^2`, expected: rv * rv, tol: 1e-9 },
    };
  },
);
