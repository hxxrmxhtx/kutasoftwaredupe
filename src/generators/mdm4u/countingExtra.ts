import { defineGenerator, type Built } from "../define";
import { formatFraction } from "@/lib/mathFormat";

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const choose = (n: number, r: number): number => (r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r))));
const meta = (lessonId: string, unitId: string, title: string) => ({ lessonId, course: "MDM4U" as const, unitId, title, defaultKtca: "K" as const });

/** Factorial notation: evaluate, simplify, and solve. */
export const factorials = defineGenerator(meta("mdm4u-d4", "mdm4u-u1", "Factorials"), (difficulty, rng): Built => {
  if (difficulty === "mild") {
    const n = rng.int(6, 12), k = rng.int(2, 4);
    const v = fact(n) / fact(n - k);
    return {
      ktca: "K",
      promptLatex: `Evaluate $\\frac{${n}!}{${n - k}!}$ without a calculator.`,
      answerLatex: `${v}`,
      check: { kind: "equation", lhs: `factorial(${n})/factorial(${n - k})`, rhs: `${v}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    const k = rng.int(1, 2);
    // (n+1)!/(n-1)! = n(n+1) = n^2 + n;  n!/(n-2)! = n^2 - n
    const top = k === 1 ? "(n + 1)!" : "n!";
    const bottom = k === 1 ? "(n - 1)!" : "(n - 2)!";
    const ans = k === 1 ? "n^2 + n" : "n^2 - n";
    const ok = [5, 6, 7, 8, 9].every((n) => (k === 1 ? fact(n + 1) / fact(n - 1) === n * n + n : fact(n) / fact(n - 2) === n * n - n));
    return {
      ktca: "K",
      promptLatex: `Simplify $\\frac{${top}}{${bottom}}$.`,
      answerLatex: ans,
      check: { kind: "assert", ok, note: "checked for n = 5..9" },
    };
  }
  const n = rng.int(5, 15);
  const rhs = n * (n - 1);
  return {
    ktca: "T",
    promptLatex: `Solve for $n$: $\\frac{n!}{(n - 2)!} = ${rhs}$.`,
    answerLatex: `n = ${n}`,
    check: { kind: "equation", lhs: `factorial(${n})/factorial(${n - 2})`, rhs: `${rhs}`, scope: {} },
  };
});

/** Additive counting principle and indirect counting. */
export const additiveCounting = defineGenerator(meta("mdm4u-d3", "mdm4u-u1", "Additive counting principle"), (difficulty, rng): Built => {
  if (difficulty === "mild") {
    const a = rng.int(3, 9), b = rng.int(3, 9), c = rng.int(2, 6);
    return {
      ktca: "K",
      promptLatex: `A cafeteria offers ${a} hot meals, ${b} sandwiches and ${c} salads. A student buys exactly one item. How many choices are there?`,
      answerLatex: `${a + b + c}`,
      check: { kind: "equation", lhs: `${a} + ${b} + ${c}`, rhs: `${a + b + c}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    const n = rng.int(5, 8);
    const total = fact(n), bad = fact(n - 1);
    return {
      ktca: "K",
      promptLatex: `In how many ways can ${n} students line up if a particular student, Sam, must not be first?`,
      answerLatex: `${total - bad}`,
      check: { kind: "equation", lhs: `factorial(${n}) - factorial(${n - 1})`, rhs: `${total - bad}`, scope: {} },
    };
  }
  const len = rng.int(3, 5);
  const total = 26 ** len, none = 21 ** len;
  return {
    ktca: "T",
    promptLatex: `How many ${len}-letter codes (letters may repeat) contain at least one vowel (A, E, I, O, U)?`,
    answerLatex: `${total - none}`,
    check: { kind: "equation", lhs: `26^${len} - 21^${len}`, rhs: `${total - none}`, scope: {} },
  };
});

/** Subsets: 2^n, at least one, and selections from identical items. */
export const subsets = defineGenerator(meta("mdm4u-d13", "mdm4u-u2", "Subsets and total selections"), (difficulty, rng): Built => {
  if (difficulty === "mild") {
    const n = rng.int(4, 10);
    return {
      ktca: "K",
      promptLatex: `How many subsets does a set of ${n} elements have (including the empty set)?`,
      answerLatex: `${2 ** n}`,
      check: { kind: "equation", lhs: `2^${n}`, rhs: `${2 ** n}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    const n = rng.int(5, 10);
    return {
      ktca: "A",
      promptLatex: `A pizza shop has ${n} toppings. How many different pizzas with at least one topping can be ordered?`,
      answerLatex: `${2 ** n - 1}`,
      check: { kind: "equation", lhs: `2^${n} - 1`, rhs: `${2 ** n - 1}`, scope: {} },
    };
  }
  const a = rng.int(2, 6), b = rng.int(2, 5), c = rng.int(1, 4);
  const v = (a + 1) * (b + 1) * (c + 1) - 1;
  return {
    ktca: "T",
    promptLatex: `A bag holds ${a} identical red marbles, ${b} identical blue marbles and ${c} identical green marbles. How many different selections of at least one marble can be made?`,
    answerLatex: `${v}`,
    check: { kind: "equation", lhs: `(${a}+1)*(${b}+1)*(${c}+1) - 1`, rhs: `${v}`, scope: {} },
  };
});

/** Pascal's triangle: entries as C(n, r), row sums, and grid paths. */
export const pascal = defineGenerator(meta("mdm4u-d14", "mdm4u-u2", "Pascal’s triangle"), (difficulty, rng): Built => {
  if (difficulty === "mild") {
    const n = rng.int(5, 12), r = rng.int(2, n - 2);
    return {
      ktca: "K",
      promptLatex: `Find the term in row ${n}, position ${r} of Pascal’s triangle (the top row is row 0 and each row starts at position 0).`,
      answerLatex: `\\binom{${n}}{${r}} = ${choose(n, r)}`,
      check: { kind: "equation", lhs: `combinations(${n}, ${r})`, rhs: `${choose(n, r)}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    const n = rng.int(6, 15), r = rng.int(2, 5);
    return {
      ktca: "K",
      promptLatex: `Use Pascal’s identity to write $\\binom{${n}}{${r}} + \\binom{${n}}{${r + 1}}$ as a single combination, then evaluate it.`,
      answerLatex: `\\binom{${n + 1}}{${r + 1}} = ${choose(n + 1, r + 1)}`,
      check: { kind: "equation", lhs: `combinations(${n}, ${r}) + combinations(${n}, ${r + 1})`, rhs: `${choose(n + 1, r + 1)}`, scope: {} },
    };
  }
  const e = rng.int(3, 7), s = rng.int(2, 6);
  return {
    ktca: "A",
    promptLatex: `A city's streets form a grid. How many shortest routes are there from a corner to the point ${e} blocks east and ${s} blocks south?`,
    answerLatex: `${choose(e + s, e)}`,
    check: { kind: "equation", lhs: `combinations(${e + s}, ${e})`, rhs: `${choose(e + s, e)}`, scope: {} },
  };
});

/** Circular arrangements. */
export const circular = defineGenerator(meta("mdm4u-e1", "mdm4u-u1", "Circular arrangements and derangements"), (difficulty, rng): Built => {
  const n = rng.int(5, 9);
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `In how many ways can ${n} people be seated around a round table?`,
      answerLatex: `${fact(n - 1)}`,
      check: { kind: "equation", lhs: `factorial(${n} - 1)`, rhs: `${fact(n - 1)}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `How many different bracelets can be made by threading ${n} different beads on a loop (a bracelet can be flipped over)?`,
      answerLatex: `${fact(n - 1) / 2}`,
      check: { kind: "equation", lhs: `factorial(${n} - 1)/2`, rhs: `${fact(n - 1) / 2}`, scope: {} },
    };
  }
  const v = 2 * fact(n - 2);
  return {
    ktca: "T",
    promptLatex: `${n} friends sit around a round table. In how many ways can they sit if Ana and Ben must sit together?`,
    answerLatex: `${v}`,
    check: { kind: "equation", lhs: `2*factorial(${n} - 2)`, rhs: `${v}`, scope: {} },
  };
});

/** Probability using permutations. */
export const probabilityPermutations = defineGenerator(meta("mdm4u-d24", "mdm4u-u3", "Probability with permutations"), (difficulty, rng): Built => {
  const n = rng.int(4, 8);
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `${n} books, including one atlas, are placed on a shelf in random order. What is the probability that the atlas is on the left end?`,
      answerLatex: formatFraction(1, n),
      check: { kind: "equation", lhs: `factorial(${n} - 1)/factorial(${n})`, rhs: `1/${n}`, scope: {} },
    };
  }
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `${n} students line up in random order. What is the probability that Kai and Lee stand next to each other?`,
      answerLatex: formatFraction(2, n),
      check: { kind: "equation", lhs: `2*factorial(${n} - 1)/factorial(${n})`, rhs: `2/${n}`, scope: {} },
    };
  }
  const k = rng.int(3, 6);
  const p = 1 - [...Array(k).keys()].reduce((acc, i) => acc * ((365 - i) / 365), 1);
  return {
    ktca: "T",
    promptLatex: `What is the probability that, in a group of ${k} people, at least two share a birthday? Assume 365 equally likely birthdays. Round to four decimal places.`,
    answerLatex: `\\approx ${p.toFixed(4)}`,
    check: { kind: "numeric", expr: `1 - permutations(365, ${k})/365^${k}`, expected: Number(p.toFixed(4)), tol: 0.00005 + 1e-12 },
  };
});
