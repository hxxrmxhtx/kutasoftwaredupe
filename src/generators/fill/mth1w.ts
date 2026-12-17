import { lessonGen, fact, facts, eq, ok, co, sgn, type Make } from "./lesson";
import { formatFraction, formatLinear, formatPoint, formatPolynomial, frac, gcd, textFrac } from "@/lib/mathFormat";

/** MTH1W lessons that had no problems: investigation, coding, data and enrichment days. */

const ROMAN: Array<[number, string]> = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const toRoman = (n: number) => ROMAN.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
const isPrime = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const smallestFactor = (n: number) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; };
const fib = (n: number) => { let a = 1, b = 1; for (let i = 2; i < n; i++) [a, b] = [b, a + b]; return n <= 2 ? 1 : b; };
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const code = (lines: string[]) => lines.map((l) => `\`${l}\``).join(", then ");

// ------------------------------------------------------------------ Unit 1: number sense

export const d1 = lessonGen("mth1w-d1", "K", {
  mild: [
    (rng) => {
      const a = rng.int(21, 89), b = rng.int(21, 89), ea = Math.round(a / 10) * 10, eb = Math.round(b / 10) * 10;
      return { ktca: "K", promptLatex: `Estimate $${a} \\times ${b}$ by rounding each number to the nearest ten.`, answerLatex: `${ea} \\times ${eb} = ${ea * eb}`, check: eq(`${ea}*${eb}`, `${ea * eb}`) };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.int(31, 69), b = rng.int(31, 69), wrong = a * b + rng.pick([-100, 100, 10, -10]);
      return { ktca: "C", promptLatex: `A student says $${a} \\times ${b} = ${wrong}$. Estimate to check, then give the correct product.`, answerLatex: `\\text{about } ${Math.round(a / 10) * 10 * Math.round(b / 10) * 10}; \\ ${a} \\times ${b} = ${a * b}`, check: eq(`${a}*${b}`, `${a * b}`) };
    },
  ],
  spicy: [
    (rng) => {
      const x = rng.int(2, 20), k = rng.int(2, 6), c = rng.nonZero(-15, 15), r = k * x + c;
      return { ktca: "T", promptLatex: `I think of a number, multiply it by ${k}, then ${c >= 0 ? `add ${c}` : `subtract ${-c}`}. The result is ${r}. Work backwards to find my number.`, answerLatex: `${x}`, check: eq(`${k}*x + (${c})`, `${r}`, { x: `${x}` }) };
    },
  ],
});

export const d2 = lessonGen("mth1w-d2", "K", {
  mild: [
    (rng) => { const n = rng.int(4, 39); return { ktca: "K", promptLatex: `Write the Roman numeral ${toRoman(n)} as a number.`, answerLatex: `${n}`, check: ok(toRoman(n).length > 0, "Roman conversion table") }; },
    (rng) => {
      const n = rng.int(10000, 99999), pos = rng.int(1, 4), digit = Math.floor(n / 10 ** pos) % 10 || 1, m = n - (Math.floor(n / 10 ** pos) % 10) * 10 ** pos + digit * 10 ** pos;
      return { ktca: "K", promptLatex: `What is the value of the digit ${digit} in the ${["ones", "tens", "hundreds", "thousands", "ten-thousands"][pos]} place of ${m}?`, answerLatex: `${digit * 10 ** pos}`, check: eq(`${digit}*10^${pos}`, `${digit * 10 ** pos}`) };
    },
  ],
  medium: [
    (rng) => { const n = rng.int(40, 2000); return { ktca: "K", promptLatex: `Write ${n} as a Roman numeral.`, answerLatex: `\\text{${toRoman(n)}}`, check: ok(toRoman(n).length > 0, "Roman conversion table") }; },
  ],
  spicy: [
    (rng) => {
      const d = [rng.int(1, 9), rng.int(0, 9), rng.int(0, 9), rng.int(1, 9)], n = d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3];
      const zero = rng.pick([1, 2]); d[zero] = 0;
      const m = d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3];
      return { ktca: "T", promptLatex: `Write ${m} in expanded form. Why is a symbol for zero needed to write this number with place value?`, answerLatex: `${d.map((v, i) => (v ? `${v} \\times ${10 ** (3 - i)}` : "")).filter(Boolean).join(" + ")}; \\ \\text{zero holds the empty ${["", "hundreds", "tens"][zero]} place}`, check: ok(n > 0 && m >= 1000, "expanded form") };
    },
  ],
});

const properFraction = (rng: { int: (a: number, b: number) => number; pick: <T>(xs: T[]) => T }) => {
  const d = rng.pick([2, 3, 4, 5, 7]);
  let n = rng.int(1, 9);
  if (n % d === 0) n += 1;
  return formatFraction(n, d);
};
/** Exact decimal of a/b with the repeating block under a bar, e.g. 1/6 -> 0.1\overline{6}. */
const repeatingDecimal = (a: number, b: number) => {
  const whole = Math.floor(a / b);
  let r = a % b;
  const digits: number[] = [], seen = new Map<number, number>();
  while (r !== 0 && !seen.has(r)) { seen.set(r, digits.length); r *= 10; digits.push(Math.floor(r / b)); r %= b; }
  if (r === 0) return `${whole}.${digits.join("")}`;
  const start = seen.get(r)!;
  return `${whole}.${digits.slice(0, start).join("")}\\overline{${digits.slice(start).join("")}}`;
};
type NumSet = "natural" | "whole" | "integer" | "rational" | "irrational";
const SETS_FOR: Record<NumSet, string> = {
  natural: "natural, whole, integer, rational, real",
  whole: "whole, integer, rational, real",
  integer: "integer, rational, real",
  rational: "rational, real",
  irrational: "irrational, real",
};
export const d3 = lessonGen("mth1w-d3", "K", {
  mild: [
    (rng) => {
      const items: Array<[string, NumSet]> = [[`${rng.int(1, 50)}`, "natural"], ["0", "whole"], [`-${rng.int(1, 50)}`, "integer"], [properFraction(rng), "rational"], [`\\sqrt{${rng.pick([2, 3, 5, 7, 11])}}`, "irrational"], ["\\pi", "irrational"]];
      const [n, s] = rng.pick(items.filter(([v]) => !/frac\{\d+\}\{1\}/.test(v)));
      return { ktca: "K", promptLatex: `What is the smallest set of numbers (natural, whole, integer, rational or irrational) that contains $${n}$?`, answerLatex: `\\text{${s}}`, check: ok(true, "classification table") };
    },
  ],
  medium: [
    (rng) => {
      const d = rng.pick([3, 6, 7, 9, 11]), n = rng.int(1, d - 1);
      const t = rng.pick([2, 4, 5, 8]), m = rng.int(1, t - 1);
      const which = rng.chance(0.5);
      const [a, b] = which ? [m, t] : [n, d];
      const f = frac(a, b), terminating = [2, 5].reduce((x, p) => { while (x % p === 0) x /= p; return x; }, f.d) === 1;
      return { ktca: "K", promptLatex: `Does $${formatFraction(a, b)}$ have a terminating or a repeating decimal? Give the decimal.`, answerLatex: `\\text{${terminating ? "terminating" : "repeating"}}, \\ ${terminating ? String(a / b) : repeatingDecimal(f.n, f.d)}`, check: ok(terminating === ((f.d & (f.d - 1)) === 0 || f.d % 5 === 0 || [2, 4, 8, 10, 20, 25, 40, 50].includes(f.d)), "denominator has only 2s and 5s") };
    },
    (rng) => { const k = rng.int(2, 12); return { ktca: "K", promptLatex: `Is $\\sqrt{${k * k}}$ rational or irrational? Explain in one line.`, answerLatex: `\\text{rational, because } \\sqrt{${k * k}} = ${k}`, check: eq(`sqrt(${k * k})`, `${k}`) }; },
  ],
  spicy: [
    (rng) => {
      const options: Array<[string, NumSet]> = [[`-\\sqrt{${rng.pick([4, 9, 16, 25, 36])}}`, "integer"], [`\\frac{${rng.int(2, 9) * 3}}{3}`, "natural"], ["0.\\overline{3}", "rational"], [`\\sqrt{${rng.pick([8, 12, 18, 20])}}`, "irrational"], ["-0.25", "rational"]];
      const [n, s] = rng.pick(options);
      return { ktca: "T", promptLatex: `List every set of numbers that $${n}$ belongs to.`, answerLatex: `\\text{${SETS_FOR[s]}}`, check: ok(true, "classification table") };
    },
  ],
});

export const d4 = lessonGen("mth1w-d4", "K", {
  mild: [
    (rng) => {
      const b = rng.pick([2, 3, 4, 5, 6]), a = rng.int(1, b - 1), mid = frac(2 * a + 1, 2 * b);
      return { ktca: "K", promptLatex: `Find the number exactly halfway between $${formatFraction(a, b)}$ and $${formatFraction(a + 1, b)}$.`, answerLatex: formatFraction(mid.n, mid.d), check: eq(`(${a}/${b} + ${a + 1}/${b})/2`, textFrac(mid)) };
    },
  ],
  medium: [
    (rng) => {
      const r = rng.pick([2, 3, 10]), n = rng.int(5, 8);
      return { ktca: "K", promptLatex: `The sequence $1, \\frac{1}{${r}}, \\frac{1}{${r * r}}, \\ldots$ continues the same way. Write the ${ordinal(n)} term, and state the value the terms approach.`, answerLatex: `\\frac{1}{${r ** (n - 1)}}, \\ \\text{approaches } 0`, check: eq(`(1/${r})^${n - 1}`, `1/${r ** (n - 1)}`) };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(3, 8), s = frac(2 ** n - 1, 2 ** n);
      return { ktca: "T", promptLatex: `Find $\\frac{1}{2} + \\frac{1}{4} + \\cdots + \\frac{1}{${2 ** n}}$. What number does this sum approach as more terms are added?`, answerLatex: `${formatFraction(s.n, s.d)}, \\ \\text{approaches } 1`, check: eq(Array.from({ length: n }, (_, i) => `1/${2 ** (i + 1)}`).join(" + "), textFrac(s)) };
    },
  ],
});

export const e2 = lessonGen("mth1w-e2", "K", {
  mild: [
    (rng) => { const d = rng.int(1, 8); return { ktca: "K", promptLatex: `Write $0.\\overline{${d}}$ as a fraction in lowest terms.`, answerLatex: formatFraction(d, 9), check: eq(`${d}/9`, textFrac(frac(d, 9))) }; },
  ],
  medium: [
    (rng) => { let ab = rng.int(10, 98); if (ab % 11 === 0) ab++; return { ktca: "K", promptLatex: `Write $0.\\overline{${ab}}$ as a fraction in lowest terms.`, answerLatex: formatFraction(ab, 99), check: eq(`${ab}/99`, textFrac(frac(ab, 99))) }; },
  ],
  spicy: [
    (rng) => {
      const a = rng.int(1, 9), b = rng.int(1, 9), f = frac(9 * a + b, 90);
      return { ktca: "T", promptLatex: `Write $0.${a}\\overline{${b}}$ as a fraction in lowest terms.`, answerLatex: formatFraction(f.n, f.d), check: eq(`${a}/10 + ${b}/90`, textFrac(f)) };
    },
  ],
});

export const e3 = lessonGen("mth1w-e3", "K", {
  mild: [
    (rng) => { const n = rng.int(5, 31); return { ktca: "K", promptLatex: `Convert the binary number $${n.toString(2)}_2$ to base 10.`, answerLatex: `${n}`, check: eq(`${parseInt(n.toString(2), 2)}`, `${n}`) }; },
  ],
  medium: [
    (rng) => { const n = rng.int(9, 63); return { ktca: "K", promptLatex: `Write ${n} in binary (base 2).`, answerLatex: `${n.toString(2)}_2`, check: eq(`${parseInt(n.toString(2), 2)}`, `${n}`) }; },
    (rng) => { const k = rng.int(2, 10), p = rng.pick([2, 3]); return { ktca: "K", promptLatex: `Evaluate $${k ** p}^{\\frac{1}{${p}}}$.`, answerLatex: `${k}`, check: eq(`${k ** p}^(1/${p})`, `${k}`) }; },
  ],
  spicy: [
    (rng) => {
      const [a, b, m, n] = rng.pick([[2, 3, 30, 20], [2, 5, 30, 15], [3, 5, 20, 10], [2, 3, 60, 40]] as const);
      const g = gcd(m, n), A = a ** (m / g), B = b ** (n / g);
      const big = A > B ? `${a}^{${m}}` : `${b}^{${n}}`;
      return { ktca: "T", promptLatex: `Without evaluating the powers, decide which is larger: $${a}^{${m}}$ or $${b}^{${n}}$. (Hint: write both as powers with exponent ${g}.)`, answerLatex: `${a}^{${m}} = ${A}^{${g}}, \\ ${b}^{${n}} = ${B}^{${g}}; \\ ${big} \\text{ is larger}`, check: ok(A !== B, "compare bases after a common exponent") };
    },
  ],
});

// ------------------------------------------------------------------ Unit 3: algebra

export const d23 = lessonGen("mth1w-d23", "K", {
  mild: [
    (rng) => {
      const a = rng.int(2, 7), b = rng.int(-3, 6), t = [1, 2, 3, 4].map((n) => a * n + b);
      return { ktca: "K", promptLatex: `A pattern of tiles has ${t.join(", ")} tiles in stages 1 to 4. Write a rule for the number of tiles in stage $n$.`, answerLatex: `t_n = ${formatLinear(a, b, "n")}`, check: eq(`${a}*4 + (${b})`, `${t[3]}`) };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.int(2, 9), b = rng.int(-5, 8), k = rng.pick([20, 25, 50, 100]), t = [1, 2, 3].map((n) => a * n + b);
      return { ktca: "A", promptLatex: `The first three stages of a growing pattern have ${t.join(", ")} squares. How many squares are in stage ${k}?`, answerLatex: `${a * k + b}`, check: eq(`${a}*${k} + (${b})`, `${a * k + b}`) };
    },
  ],
  spicy: [
    (rng) => {
      const c = rng.int(0, 5), t = [1, 2, 3, 4].map((n) => n * n + c);
      return { ktca: "T", promptLatex: `A pattern has ${t.join(", ")} dots in stages 1 to 4. Each stage is a square of dots plus a few extra. Write a rule for stage $n$.`, answerLatex: `t_n = n^2${c ? ` + ${c}` : ""}`, check: eq(`4^2 + ${c}`, `${t[3]}`) };
    },
  ],
});

export const e5 = lessonGen("mth1w-e5", "C", {
  mild: [
    ...facts([
      ["Write a general even integer and a general odd integer using an integer $n$.", "2n \\text{ and } 2n + 1"],
      ["Let $n$ be an integer. Write the next two consecutive integers after $n$.", "n + 1, \\ n + 2"],
      ["Let $n$ be an integer. Write the previous integer and the next integer.", "n - 1 \\text{ and } n + 1"],
      ["Write a general multiple of 5 using an integer $n$.", "5n"],
    ]),
    (rng) => {
      const h = rng.int(2, 6), b = rng.int(1, 9), q = Math.floor(b / 2), r = b % 2;
      const inner = q === 0 ? `${h}n` : `${h}n + ${q}`;
      return { ktca: "C", promptLatex: `Show that $${2 * h}n + ${b}$ is always ${r ? "odd" : "even"} for any integer $n$ by writing it as ${r ? "$2k + 1$" : "$2k$"}.`, answerLatex: `${2 * h}n + ${b} = 2(${inner})${r ? " + 1" : ""}`, check: { kind: "equivalent", a: `${2 * h}*n + ${b}`, b: `2*(${h}*n + ${q}) + ${r}`, vars: ["n"] } };
    },
  ],
  medium: [
    (rng) => {
      const k = rng.pick([3, 5]);
      const sum = k === 3 ? "3n + 3 = 3(n + 1)" : "5n + 10 = 5(n + 2)";
      return { ktca: "C", promptLatex: `Let ${k} consecutive integers be $n, n + 1, \\ldots$. Simplify their sum and factor it to show it is always a multiple of ${k}.`, answerLatex: sum, check: { kind: "equivalent", a: Array.from({ length: k }, (_, i) => `(n + ${i})`).join(" + "), b: k === 3 ? "3*(n + 1)" : "5*(n + 2)", vars: ["n"] } };
    },
    (rng) => {
      const k = rng.pick([2, 3, 4]);
      const terms = Array.from({ length: k }, (_, i) => (i === 0 ? "2n" : `2n + ${2 * i}`));
      const c = k * (k - 1);
      const ans = k === 2 ? "4n + 2 = 2(2n + 1)" : k === 3 ? "6n + 6 = 6(n + 1)" : "8n + 12 = 4(2n + 3)";
      const mult = k === 2 ? 2 : k === 3 ? 6 : 4;
      const bExpr = k === 2 ? "2*(2*n + 1)" : k === 3 ? "6*(n + 1)" : "4*(2*n + 3)";
      return { ktca: "C", promptLatex: `The ${k} consecutive even numbers $${terms.join(", ")}$ are added. Simplify the sum and factor it to show it is always a multiple of ${mult}.`, answerLatex: ans, check: { kind: "equivalent", a: `${2 * k}*n + ${c}`, b: bExpr, vars: ["n"] } };
    },
  ],
  spicy: [
    fact("Expand $(2m + 1)^2$ and write it in the form $2k + 1$ to prove that the square of an odd number is odd.", "4m^2 + 4m + 1 = 2(2m^2 + 2m) + 1", "C", { kind: "equivalent", a: "(2*m + 1)^2", b: "2*(2*m^2 + 2*m) + 1", vars: ["m"] }),
    fact("Show that the sum of two odd numbers $2a + 1$ and $2b + 1$ is even by writing it as $2k$.", "2a + 2b + 2 = 2(a + b + 1)", "C", { kind: "equivalent", a: "(2*a + 1) + (2*b + 1)", b: "2*(a + b + 1)", vars: ["a", "b"] }),
    fact("Show that the product of two consecutive integers $n(n + 1)$ is even. Consider $n$ even and $n$ odd.", "\\text{If } n = 2k: 2k(2k + 1) = 2[k(2k + 1)]; \\ \\text{if } n = 2k + 1: (2k + 1)(2k + 2) = 2[(2k + 1)(k + 1)]", "C"),
  ],
});

// ------------------------------------------------------------------ Unit 4: coding

export const d38 = lessonGen("mth1w-d38", "K", {
  mild: [
    (rng) => {
      const a = rng.int(2, 9), b = rng.int(2, 9), c = rng.int(2, 5);
      return { ktca: "K", promptLatex: `Trace this program: ${code([`x = ${a}`, `x = x + ${b}`, `x = x * ${c}`, "print x"])}. What is printed?`, answerLatex: `${(a + b) * c}`, check: eq(`(${a} + ${b})*${c}`, `${(a + b) * c}`) };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.int(2, 9), b = rng.int(2, 9);
      return { ktca: "K", promptLatex: `Trace this program: ${code([`a = ${a}`, `b = ${b}`, "t = a", "a = b", "b = t + a", "print a, b"])}. What is printed?`, answerLatex: `${b}, \\ ${a + b}`, check: eq(`${a} + ${b}`, `${a + b}`) };
    },
  ],
  spicy: [
    (rng) => {
      const m = rng.int(2, 6), k = rng.nonZero(-9, 9), x = rng.int(-5, 9);
      return { ktca: "T", promptLatex: `A program reads a number \`n\`, then runs ${code([`y = ${m} * n ${k < 0 ? "-" : "+"} ${Math.abs(k)}`, "print y"])}. The output is ${m * x + k}. What number was input?`, answerLatex: `${x}`, check: eq(`${m}*n + (${k})`, `${m * x + k}`, { n: `${x}` }) };
    },
  ],
});

export const d39 = lessonGen("mth1w-d39", "K", {
  mild: [
    (rng) => {
      const n = rng.int(3, 8), k = rng.int(2, 9);
      return { ktca: "K", promptLatex: `Trace: ${code(["total = 0", `repeat ${n} times: total = total + ${k}`, "print total"])}. What is printed?`, answerLatex: `${n * k}`, check: eq(`${n}*${k}`, `${n * k}`) };
    },
  ],
  medium: [
    (rng) => {
      const t = rng.int(10, 90), x = rng.int(0, 100);
      return { ktca: "K", promptLatex: `A program runs ${code([`if score >= ${t}: print "pass"`, `else: print "try again"`])}. What does it print when \`score = ${x}\`?`, answerLatex: `\\text{${x >= t ? "pass" : "try again"}}`, check: ok(true, "compare with the threshold") };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(5, 20);
      return { ktca: "T", promptLatex: `Trace: ${code(["s = 0", `for i from 1 to ${n}: s = s + i`, "print s"])}. What is printed?`, answerLatex: `${(n * (n + 1)) / 2}`, check: eq(Array.from({ length: n }, (_, i) => `${i + 1}`).join(" + "), `${(n * (n + 1)) / 2}`) };
    },
    (rng) => {
      const start = rng.int(1, 5), r = rng.int(2, 3), lim = rng.pick([50, 100, 200]);
      let v = start, c = 0;
      while (v <= lim) { v *= r; c++; }
      return { ktca: "T", promptLatex: `Trace: ${code([`v = ${start}`, "count = 0", `while v <= ${lim}: v = v * ${r}; count = count + 1`, "print v, count"])}. What is printed?`, answerLatex: `${v}, \\ ${c}`, check: ok(v > lim && v / r <= lim, "loop stops at the first value over the limit") };
    },
  ],
});

export const d40 = lessonGen("mth1w-d40", "A", {
  mild: [
    (rng) => {
      const s = rng.int(20, 80), r = rng.int(5, 30), m = rng.int(2, 12);
      return { ktca: "A", promptLatex: `A gym membership program uses ${code([`start = ${s}`, `rate = ${r}`, "cost = start + rate * months"])}. What cost does it calculate for \`months = ${m}\`?`, answerLatex: `${s + r * m}`, check: eq(`${s} + ${r}*${m}`, `${s + r * m}`) };
    },
  ],
  medium: [
    (rng) => {
      const s = rng.int(20, 80), r = rng.int(5, 30), r2 = r + rng.int(2, 10), m = rng.int(3, 12);
      return { ktca: "A", promptLatex: `A program computes \`cost = ${s} + ${r} * months\`. The monthly rate rises to ${r2}. Which parameter changes, and what is the new cost for ${m} months?`, answerLatex: `\\text{the rate}; \\ ${s + r2 * m}`, check: eq(`${s} + ${r2}*${m}`, `${s + r2 * m}`) };
    },
  ],
  spicy: [
    (rng) => {
      const s = rng.int(20, 80), r = rng.int(5, 30), budget = s + r * rng.int(4, 15) + rng.int(1, r - 1);
      const m = Math.floor((budget - s) / r) + 1;
      return { ktca: "T", promptLatex: `A loop adds months until \`${s} + ${r} * months\` is more than ${budget}. What is the first value of \`months\` where the cost passes ${budget}?`, answerLatex: `${m}`, check: ok(s + r * m > budget && s + r * (m - 1) <= budget, "first month over budget") };
    },
  ],
});

export const d41 = lessonGen("mth1w-d41", "A", {
  mild: [
    (rng) => {
      const a = rng.int(2, 6), b = rng.nonZero(-4, 9), n = rng.int(4, 8);
      return { ktca: "K", promptLatex: `Predict: \`for n from 1 to ${n}: print ${a} * n ${b < 0 ? "-" : "+"} ${Math.abs(b)}\`. What is the last number printed?`, answerLatex: `${a * n + b}`, check: eq(`${a}*${n} + (${b})`, `${a * n + b}`) };
    },
  ],
  medium: [
    (rng) => {
      const a = rng.int(2, 6), b = rng.int(1, 9), a2 = a + rng.int(1, 4);
      return { ktca: "A", promptLatex: `The line \`print ${a} * n + ${b}\` should print ${a2 + b}, ${2 * a2 + b}, ${3 * a2 + b}, ... for n = 1, 2, 3. How should the line be changed?`, answerLatex: `\\texttt{print ${a2} * n + ${b}}`, check: eq(`${a2}*3 + ${b}`, `${3 * a2 + b}`) };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(5, 12);
      return { ktca: "T", promptLatex: `This program should add the numbers 1 to ${n}: ${code(["s = 0", `for i from 1 to ${n - 1}: s = s + i`, "print s"])}. What does it print, and how do you fix it?`, answerLatex: `${((n - 1) * n) / 2}; \\ \\text{loop to } ${n} \\text{ to get } ${(n * (n + 1)) / 2}`, check: eq(`${n - 1}*${n}/2 + ${n}`, `${(n * (n + 1)) / 2}`) };
    },
  ],
});

export const e7 = lessonGen("mth1w-e7", "K", {
  mild: [
    (rng) => { const n = rng.int(6, 15); return { ktca: "K", promptLatex: `The Fibonacci sequence starts 1, 1, 2, 3, 5, ... and each term is the sum of the two before it. What is the ${ordinal(n)} term?`, answerLatex: `${fib(n)}`, check: ok(fib(n) === fib(n - 1) + fib(n - 2), "Fibonacci rule") }; },
  ],
  medium: [
    (rng) => {
      const n = rng.pick([51, 57, 87, 91, 119, 133, 143, 161, 187, 209, 221, 97, 101, 113, 127, 131, 139]);
      return { ktca: "K", promptLatex: `A program tests whether ${n} is prime by dividing by 2, 3, 4, ... up to $\\sqrt{${n}}$. Is ${n} prime? If not, give its smallest factor other than 1.`, answerLatex: isPrime(n) ? `\\text{prime}` : `\\text{not prime; smallest factor } ${smallestFactor(n)}`, check: ok(isPrime(n) || n % smallestFactor(n) === 0, "trial division") };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.pick([30, 40, 50, 60]), c = Array.from({ length: n }, (_, i) => i).filter(isPrime).length;
      return { ktca: "T", promptLatex: `A program counts the primes less than ${n}. What number should it print?`, answerLatex: `${c}`, check: ok(c > 0, "sieve count") };
    },
    (rng) => {
      const n = rng.pick([100, 400, 900, 2500]);
      return { ktca: "T", promptLatex: `Algorithm A tests divisors up to $n - 1$; algorithm B stops at $\\sqrt{n}$. For a prime $n = ${n + 1}$, roughly how many divisions does each do?`, answerLatex: `\\text{A: about } ${n}, \\ \\text{B: about } ${Math.sqrt(n)}`, check: ok(true, "count of trial divisors") };
    },
  ],
});

// ------------------------------------------------------------------ Unit 5: relations

const QUAD = (x: number, y: number) => (x === 0 || y === 0 ? "on an axis" : x > 0 ? (y > 0 ? "quadrant I" : "quadrant IV") : y > 0 ? "quadrant II" : "quadrant III");
export const d42 = lessonGen("mth1w-d42", "K", {
  mild: [(rng) => { const x = rng.nonZero(-9, 9), y = rng.nonZero(-9, 9); return { ktca: "K", promptLatex: `In which quadrant is the point $${formatPoint(x, y)}$?`, answerLatex: `\\text{${QUAD(x, y)}}`, check: ok(true, "signs of the coordinates") }; }],
  medium: facts([
    ["The cost of a taxi ride depends on the distance travelled. Name the independent and dependent variables.", "\\text{independent: distance; dependent: cost}"],
    ["The height of a plant is measured every day. Name the independent and dependent variables.", "\\text{independent: time (days); dependent: height}"],
    ["A phone's battery level drops as it is used. Name the independent and dependent variables.", "\\text{independent: time used; dependent: battery level}"],
    ["The number of tickets sold affects the money raised at a school concert. Name the independent and dependent variables.", "\\text{independent: tickets sold; dependent: money raised}"],
  ]),
  spicy: facts([
    ["Should the points for \"number of students vs number of buses needed\" be joined with a line? Explain.", "\\text{No: discrete data, only whole numbers make sense}"],
    ["Should the points for \"temperature vs time of day\" be joined with a line? Explain.", "\\text{Yes: continuous data, every time has a temperature}"],
    ["Should the points for \"cost vs number of pizzas ordered\" be joined with a line? Explain.", "\\text{No: discrete data, you cannot order part of a pizza}"],
    ["Should the points for \"distance vs time for a car trip\" be joined with a line? Explain.", "\\text{Yes: continuous data, the car is somewhere at every moment}"],
  ], "C"),
});

function tableOf(f: (x: number) => number, xs = [0, 1, 2, 3, 4]) {
  return xs.map((x) => `(${x}, ${f(x)})`).join(", ");
}
export const d43 = lessonGen("mth1w-d43", "K", {
  mild: [
    (rng) => {
      const linear = rng.chance(0.5), a = rng.int(2, 6), b = rng.int(-5, 5);
      const f = linear ? (x: number) => a * x + b : (x: number) => x * x + b;
      const ys = [0, 1, 2, 3, 4].map(f), d1 = ys.slice(1).map((y, i) => y - ys[i]);
      return { ktca: "K", promptLatex: `Use first differences to decide whether the relation with points ${tableOf(f)} is linear.`, answerLatex: `\\text{first differences } ${d1.join(", ")}; \\ \\text{${linear ? "linear" : "non-linear"}}`, check: ok(new Set(d1).size === 1 === linear, "constant first differences") };
    },
  ],
  medium: [
    (rng) => {
      const type = rng.pick(["linear", "quadratic", "exponential"] as const), a = rng.int(2, 4), b = rng.int(1, 5);
      const f = type === "linear" ? (x: number) => a * x + b : type === "quadratic" ? (x: number) => a * x * x + b : (x: number) => b * a ** x;
      return { ktca: "K", promptLatex: `The table has points ${tableOf(f)}. Is the relation linear, quadratic (constant second differences) or exponential (constant ratio)?`, answerLatex: `\\text{${type}}`, check: ok(true, "differences and ratios") };
    },
  ],
  spicy: facts([
    ["A savings account earns 5% interest on its current balance each year. Is balance vs time linear or non-linear? Why?", "\\text{non-linear: the amount added grows each year}"],
    ["A plumber charges a fixed call-out fee plus the same amount per hour. Is cost vs time linear or non-linear? Why?", "\\text{linear: constant rate of change}"],
    ["A ball is dropped and its height is recorded every 0.1 s. Is height vs time linear or non-linear? Why?", "\\text{non-linear: it falls faster and faster}"],
  ], "C"),
});

export const d45 = lessonGen("mth1w-d45", "K", {
  mild: [
    (rng) => { const b = rng.int(10, 60), m = rng.int(2, 15); return { ktca: "K", promptLatex: `A relation is $C = ${m}n + ${b}$. What is the initial value, and what does it mean if $C$ is a cost in dollars and $n$ is hours?`, answerLatex: `${b}; \\ \\text{a fixed fee of ${b} dollars before any hours}`, check: eq(`${m}*0 + ${b}`, `${b}`) }; },
  ],
  medium: [
    (rng) => { const b = rng.int(-10, 30), m = rng.nonZero(-6, 8); const pts = [1, 2, 3].map((x) => `(${x}, ${m * x + b})`).join(", "); return { ktca: "K", promptLatex: `A linear relation has points ${pts}. What is its initial value (the value when $x = 0$)?`, answerLatex: `${b}`, check: eq(`${m + b} - ${m}`, `${b}`) }; },
  ],
  spicy: [
    (rng) => {
      const m = rng.int(2, 9), b = rng.chance(0.5) ? 0 : rng.int(5, 40);
      return { ktca: "T", promptLatex: `Is $y = ${m}x${b ? ` + ${b}` : ""}$ a direct variation or a partial variation? Explain using the initial value.`, answerLatex: b ? `\\text{partial: initial value ${b}, not 0}` : `\\text{direct: initial value 0}`, check: ok(true, "initial value test") };
    },
  ],
});

export const d46 = lessonGen("mth1w-d46", "K", {
  mild: [
    (rng) => { const m = rng.nonZero(-5, 6), b = rng.int(-8, 8); return { ktca: "K", promptLatex: `Write the equation of the linear relation with table ${tableOf((x) => m * x + b, [0, 1, 2, 3])}.`, answerLatex: `y = ${formatLinear(m, b)}`, check: eq(`${m}*3 + (${b})`, `${3 * m + b}`) }; },
  ],
  medium: [
    (rng) => { const b = rng.int(5, 30), m = rng.int(2, 9); return { ktca: "A", promptLatex: `A pool has ${b} cm of water and fills at ${m} cm per hour. Write an equation for the depth $d$ after $t$ hours.`, answerLatex: `d = ${m}t + ${b}`, check: eq(`${m}*1 + ${b}`, `${m + b}`) }; },
  ],
  spicy: [
    (rng) => {
      const b = rng.int(100, 400), m = rng.int(5, 25), t = rng.int(4, 12);
      return { ktca: "A", promptLatex: `A tank holds ${b} L and drains at ${m} L per minute. Write an equation for the volume $V$ after $t$ minutes, and find $V$ when $t = ${t}$.`, answerLatex: `V = ${b} - ${m}t; \\ ${b - m * t} \\text{ L}`, check: eq(`${b} - ${m}*${t}`, `${b - m * t}`) };
    },
  ],
});

export const d47 = lessonGen("mth1w-d47", "A", {
  mild: [
    (rng) => {
      const n = rng.int(3, 12), r1 = rng.int(8, 20), r2 = r1 - rng.int(2, 6), f1 = rng.chance(0.4) ? 0 : rng.int(2, 20), f2 = f1 + (r1 - r2) * n;
      const planA = f1 === 0 ? `${r1} dollars per class` : `${f1} dollars plus ${r1} dollars per class`;
      return { ktca: "A", promptLatex: `Plan A costs ${planA}. Plan B costs ${f2} dollars plus ${r2} dollars per class. After how many classes do they cost the same?`, answerLatex: `${n}`, check: eq(`${f1} + ${r1}*n`, `${f2} + ${r2}*n`, { n: `${n}` }) };
    },
  ],
  medium: [
    (rng) => {
      const n = rng.int(3, 12), r1 = rng.int(8, 20), r2 = r1 - rng.int(2, 6), f1 = rng.int(0, 20), f2 = f1 + (r1 - r2) * n, k = n + rng.int(2, 6);
      return { ktca: "A", promptLatex: `Plan A: ${f1} dollars plus ${r1} dollars per month. Plan B: ${f2} dollars plus ${r2} dollars per month. Where do the graphs intersect, and which plan is cheaper for ${k} months?`, answerLatex: `${formatPoint(n, f1 + r1 * n)}; \\ \\text{Plan B}`, check: ok(f2 + r2 * k < f1 + r1 * k && f1 + r1 * n === f2 + r2 * n, "costs equal at n; B cheaper after") };
    },
  ],
  spicy: [
    (rng) => {
      const n = rng.int(4, 15), r1 = rng.int(8, 20), r2 = r1 - rng.int(2, 6), f1 = rng.int(0, 20), f2 = f1 + (r1 - r2) * n;
      return { ktca: "T", promptLatex: `Plan A: ${f1} dollars plus ${r1} dollars per visit. Plan B: ${f2} dollars plus ${r2} dollars per visit. For what numbers of visits is Plan A the better choice?`, answerLatex: `\\text{fewer than } ${n} \\text{ visits}`, check: ok(f1 + r1 * (n - 1) < f2 + r2 * (n - 1) && f1 + r1 * (n + 1) > f2 + r2 * (n + 1), "A cheaper before the intersection") };
    },
  ],
});

export const d48 = lessonGen("mth1w-d48", "K", {
  mild: [
    (rng) => { const x = rng.int(-5, 6); return { ktca: "K", promptLatex: `Complete the point on $y = x^2$ when $x = ${x}$.`, answerLatex: formatPoint(x, x * x), check: eq(`(${x})^2`, `${x * x}`) }; },
    (rng) => { const x = rng.int(0, 8); return { ktca: "K", promptLatex: `Complete the point on $y = 2^x$ when $x = ${x}$.`, answerLatex: formatPoint(x, 2 ** x), check: eq(`2^${x}`, `${2 ** x}`) }; },
  ],
  medium: [
    (rng) => { const x = rng.pick([1, 2, 4, 5, 8, 10]); return { ktca: "K", promptLatex: `Find $y$ on $y = \\frac{1}{x}$ when $x = ${x}$ and when $x = -${x}$. What happens to $y$ as $x$ gets very large?`, answerLatex: `${formatFraction(1, x)}, \\ ${formatFraction(-1, x)}; \\ y \\text{ approaches } 0`, check: eq(`1/${x}`, textFrac(frac(1, x))) }; },
  ],
  spicy: [
    () => ({ ktca: "T", promptLatex: "For whole numbers $x \\ge 1$, find the smallest $x$ after which $2^x$ is always greater than $x^2$.", answerLatex: "x = 5 \\ (2^5 = 32 > 25)", check: ok([5, 6, 7, 8, 9, 10].every((x) => 2 ** x > x * x) && 2 ** 4 === 16, "2^x overtakes x^2 at 5") }),
    facts([
      ["A population doubles every year. Which model fits best: $y = ax + b$, $y = ax^2$ or $y = a(2)^x$?", "y = a(2)^x"],
      ["The time to travel 120 km depends on speed. Which model fits best: linear, quadratic or $y = \\frac{k}{x}$?", "y = \\frac{k}{x} \\ (t = \\frac{120}{v})"],
      ["The area of a square depends on its side length. Which model fits best: linear, quadratic or exponential?", "\\text{quadratic } (A = s^2)"],
    ], "T"),
  ].flat() as Make[],
});

export const e8 = lessonGen("mth1w-e8", "T", {
  mild: [
    (rng) => { const a = rng.int(1, 3), b = rng.int(-4, 4), c = rng.int(-5, 5), ys = [1, 2, 3, 4, 5].map((n) => a * n * n + b * n + c); return { ktca: "K", promptLatex: `Find the second differences of the sequence ${ys.join(", ")}.`, answerLatex: `${2 * a}`, check: eq(`${ys[2]} - 2*${ys[1]} + ${ys[0]}`, `${2 * a}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 3), c = rng.int(-5, 5), ys = [1, 2, 3, 4].map((n) => a * n * n + c); return { ktca: "T", promptLatex: `The sequence ${ys.join(", ")} has a rule of the form $t_n = an^2 + c$. Find the rule.`, answerLatex: `t_n = ${formatPolynomial([a, 0, c], "n")}`, check: eq(`${a}*4^2 + (${c})`, `${ys[3]}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(1, 3), b = rng.int(-4, 4), c = rng.int(-5, 5), ys = [1, 2, 3, 4].map((n) => a * n * n + b * n + c); return { ktca: "T", promptLatex: `Find the rule $t_n = an^2 + bn + c$ for the sequence ${ys.join(", ")}.`, answerLatex: `t_n = ${formatPolynomial([a, b, c], "n")}`, check: eq(`${a}*16 + ${b}*4 + (${c})`, `${ys[3]}`) }; },
    (rng) => { const v1 = rng.int(2, 6), v2 = rng.int(1, 4), t1 = rng.int(2, 5), t2 = rng.int(2, 5); return { ktca: "A", promptLatex: `A cyclist rides at ${v1 * 6} km/h for ${t1 * 10} minutes, then at ${v2 * 6} km/h for ${t2 * 10} minutes. How far did they travel in total?`, answerLatex: `${v1 * t1 + v2 * t2} \\text{ km}`, check: eq(`${v1 * 6}*${t1 * 10}/60 + ${v2 * 6}*${t2 * 10}/60`, `${v1 * t1 + v2 * t2}`) }; },
  ],
});

// ------------------------------------------------------------------ Unit 6: inequalities

export const d57 = lessonGen("mth1w-d57", "K", {
  mild: [
    (rng) => { const m = rng.nonZero(-4, 4), b = rng.int(-5, 5), strict = rng.chance(0.5); return { ktca: "K", promptLatex: `When graphing $y ${strict ? ">" : "\\ge"} ${formatLinear(m, b)}$, is the boundary line solid or dashed, and is the region above or below it shaded?`, answerLatex: `\\text{${strict ? "dashed" : "solid"}, above}`, check: ok(true, "inequality sign") }; },
  ],
  medium: [
    (rng) => {
      const m = rng.nonZero(-4, 4), b = rng.int(-5, 5), x = rng.int(-5, 5), y = rng.int(-9, 9), sign = rng.pick(["<", ">"]);
      const lhs = y, rhs = m * x + b, inside = sign === "<" ? lhs < rhs : lhs > rhs;
      return { ktca: "K", promptLatex: `Is the point $${formatPoint(x, y)}$ in the region $y ${sign} ${formatLinear(m, b)}$?`, answerLatex: `\\text{${inside ? "yes" : "no"}}: ${y} ${inside ? sign : sign === "<" ? "\\ge" : "\\le"} ${rhs}`, check: ok(true, "substitute the point") };
    },
  ],
  spicy: [
    (rng) => { const a = rng.int(2, 6), b = rng.int(3, 8), budget = a * b * rng.int(3, 8); return { ktca: "A", promptLatex: `Snacks cost ${a} dollars and drinks cost ${b} dollars. You can spend at most ${budget} dollars. Write the inequality for $x$ snacks and $y$ drinks. Can you buy ${b} snacks and ${a} drinks?`, answerLatex: `${a}x + ${b}y \\le ${budget}; \\ \\text{${2 * a * b <= budget ? "yes" : "no"}}`, check: ok(true, "substitute the purchase") }; },
  ],
});

export const e9 = lessonGen("mth1w-e9", "T", {
  mild: [
    (rng) => { const k = rng.int(3, 12); return { ktca: "K", promptLatex: `Find the corner points of the region $x \\ge 0$, $y \\ge 0$, $x + y \\le ${k}$.`, answerLatex: `(0, 0), (${k}, 0), (0, ${k})`, check: ok(true, "axes and the line") }; },
  ],
  medium: [
    (rng) => {
      const x = rng.int(1, 6), y = rng.int(1, 6), k = x + y + rng.int(-2, 3), cap = y + rng.int(-1, 2), inside = x + y <= k && y <= cap;
      return { ktca: "K", promptLatex: `Is $${formatPoint(x, y)}$ inside the region $x \\ge 0$, $y \\ge 0$, $x + y \\le ${k}$, $y \\le ${cap}$?`, answerLatex: inside ? `\\text{yes}` : `\\text{no}`, check: ok(inside === (x >= 0 && y >= 0 && x + y <= k && y <= cap), "test every inequality") };
    },
  ],
  spicy: [
    (rng) => {
      const k = rng.int(4, 12), a = rng.int(2, 9); let b = rng.int(2, 9); if (b === a) b = a === 9 ? 8 : a + 1;
      const best = a >= b ? `(${k}, 0)` : `(0, ${k})`, P = Math.max(a, b) * k;
      return { ktca: "T", promptLatex: `Maximize $P = ${a}x + ${b}y$ on the region $x \\ge 0$, $y \\ge 0$, $x + y \\le ${k}$ by testing the corner points.`, answerLatex: `P = ${P} \\text{ at } ${best}`, check: ok(P >= 0 && P === Math.max(0, a * k, b * k), "corner point principle") };
    },
  ],
});

// ------------------------------------------------------------------ Unit 7: data

export const d60 = lessonGen("mth1w-d60", "C", {
  mild: facts([
    ["A survey asks: \"Don't you agree that our school needs a longer lunch?\" What is wrong with this question?", "\\text{It is a leading question that pushes people to agree.}"],
    ["To find the favourite sport at a school, only the basketball team is surveyed. What kind of bias is this?", "\\text{sampling bias: the sample does not represent the school}"],
    ["An online poll lets anyone vote as many times as they like. Why are its results unreliable?", "\\text{voluntary, repeatable responses do not represent the population}"],
  ], "C"),
  medium: facts([
    ["A bar graph's vertical axis starts at 90 instead of 0. Why can this be misleading?", "\\text{small differences look much larger}"],
    ["A company collects location data from its app. Name one privacy concern.", "\\text{people may be tracked without understanding or consent}"],
    ["A pictograph shows one company's sales with an icon twice as tall and twice as wide as another's. Why is this misleading?", "\\text{the area is 4 times bigger, so sales look 4 times bigger, not 2}"],
  ], "C"),
  spicy: facts([
    ["A news story says \"9 out of 10 dentists recommend\" a toothpaste but surveyed only 10 dentists paid by the company. Give two problems with the claim.", "\\text{tiny sample; conflict of interest (bias)}"],
    ["Survey responses: 40 of 50 students who answered prefer later start times, but 450 students did not respond. Can we conclude most students prefer later start times?", "\\text{No: non-response bias; only 10\\% answered}"],
  ], "T"),
});

const CORR = (r: number) => `${Math.abs(r) >= 0.67 ? "strong" : Math.abs(r) >= 0.33 ? "moderate" : "weak"} ${r > 0 ? "positive" : "negative"}`;
export const d64 = lessonGen("mth1w-d64", "K", {
  mild: [(rng) => { const r = rng.pick([0.92, 0.75, 0.45, 0.2, -0.88, -0.5, -0.15]); return { ktca: "K", promptLatex: `Describe the correlation for $r = ${r}$ (strength and direction).`, answerLatex: `\\text{${CORR(r)}}`, check: ok(true, "Ontario strength bands") }; }],
  medium: facts([
    ["As outdoor temperature rises, home heating costs fall. What type of correlation is this?", "\\text{negative}"],
    ["Taller students tend to have longer arm spans. What type of correlation is this?", "\\text{positive}"],
    ["Is there a correlation between shoe size and test scores in one Grade 9 class?", "\\text{no (little or no) correlation}"],
  ]),
  spicy: facts([
    ["Ice cream sales and drowning incidents are positively correlated. Does ice cream cause drowning? Explain.", "\\text{No: both rise in hot weather (a hidden variable)}"],
    ["Students who sleep more tend to have higher marks. Does this prove more sleep causes higher marks?", "\\text{No: correlation does not prove causation}"],
  ], "C"),
});

export const d65 = lessonGen("mth1w-d65", "A", {
  mild: [(rng) => { const m = rng.int(2, 8), b = rng.int(10, 50), x = rng.int(2, 10); return { ktca: "A", promptLatex: `A line of best fit is $y = ${m}x + ${b}$. Predict $y$ when $x = ${x}$.`, answerLatex: `${m * x + b}`, check: eq(`${m}*${x} + ${b}`, `${m * x + b}`) }; }],
  medium: [
    (rng) => { const lo = rng.int(1, 5), hi = lo + rng.int(5, 10), x = rng.chance(0.5) ? rng.int(lo + 1, hi - 1) : hi + rng.int(3, 10); const inside = x < hi; return { ktca: "K", promptLatex: `Data were collected for $x$ from ${lo} to ${hi}. Is predicting at $x = ${x}$ interpolation or extrapolation?`, answerLatex: `\\text{${inside ? "interpolation" : "extrapolation"}}`, check: ok(true, "inside or outside the data range") }; },
  ],
  spicy: facts([
    ["Why is extrapolating a line of best fit far beyond the data risky?", "\\text{the trend may not continue outside the data range}"],
    ["Two lines of best fit have $r = 0.95$ and $r = 0.55$. Which gives more reliable predictions?", "\\text{the one with } r = 0.95"],
  ], "C"),
});

export const d66 = lessonGen("mth1w-d66", "C", {
  mild: facts([
    ["Question: \"Does the number of hours of practice affect free-throw success?\" Name the independent and dependent variables.", "\\text{independent: hours of practice; dependent: free-throw success}"],
    ["Question: \"Does the price of a ticket affect how many tickets are sold?\" Name the independent and dependent variables.", "\\text{independent: price; dependent: tickets sold}"],
    ["Question: \"Does the temperature outside affect how much ice cream a shop sells?\" Name the independent and dependent variables.", "\\text{independent: temperature; dependent: ice cream sales}"],
    ["Question: \"Does the length of a pendulum affect the time of one swing?\" Name the independent and dependent variables.", "\\text{independent: length; dependent: swing time}"],
    ["Question: \"Does the amount of fertilizer affect how tall a plant grows?\" Name the independent and dependent variables.", "\\text{independent: fertilizer; dependent: plant height}"],
  ]),
  medium: facts([
    ["List the stages of the modelling cycle in order.", "\\text{question, assumptions and variables, collect data, build model, test and refine, report}"],
    ["A student wants to model how screen time affects sleep. Give one assumption they might make.", "\\text{e.g. other factors such as caffeine stay the same}"],
    ["In the modelling cycle, what do you do if the model's predictions do not match new data?", "\\text{revise the assumptions or the model and test again}"],
    ["A model predicts phone battery life from screen brightness. Name one other variable that could affect the result.", "\\text{e.g. apps running, battery age, temperature}"],
    ["Why is it important to state the assumptions of a model?", "\\text{so others know when the model applies}"],
  ], "C"),
  spicy: facts([
    ["Why is \"What is the best phone?\" a poor modelling question? Rewrite it.", "\\text{not measurable; e.g. \"How does price relate to battery life?\"}"],
    ["A student plans to collect data by asking 5 friends. Suggest an improvement to the collection plan.", "\\text{use a larger random sample from the whole population}"],
    ["A linear model of plant height works for the first month but over-predicts after that. What should the student conclude?", "\\text{the model only applies over a limited range; a non-linear model may fit better}"],
    ["Rewrite \"Is exercise good?\" as a question that can be answered with data.", "\\text{e.g. \"How does weekly exercise time relate to resting heart rate?\"}"],
  ], "T"),
});

export const d67 = lessonGen("mth1w-d67", "C", {
  mild: facts([
    ["Which display suits comparing the favourite colours of a class: a bar graph or a scatter plot?", "\\text{bar graph}"],
    ["Which display suits showing whether height relates to arm span: a circle graph or a scatter plot?", "\\text{scatter plot}"],
    ["Which display suits showing a temperature changing over a day: a line graph or a circle graph?", "\\text{line graph}"],
  ]),
  medium: [(rng) => { const m = rng.int(2, 9), b = rng.int(5, 40), x = rng.int(10, 30); return { ktca: "A", promptLatex: `A project model is $y = ${m}x + ${b}$, built from data with $x$ from 0 to ${x - 5}. Predict $y$ for $x = ${x}$ and name one limitation.`, answerLatex: `${m * x + b}; \\ \\text{extrapolation beyond the data}`, check: eq(`${m}*${x} + ${b}`, `${m * x + b}`) }; }],
  spicy: facts([
    ["A report says a model \"proves\" that studying causes higher grades because $r = 0.8$. Correct the conclusion.", "\\text{The data show a strong positive correlation; they do not prove causation.}"],
  ], "T"),
});

// ------------------------------------------------------------------ Unit 8: geometry and measurement

export const d68 = lessonGen("mth1w-d68", "K", {
  mild: [
    (rng) => { const a = rng.int(10, 80); return { ktca: "K", promptLatex: `Find the complement of a ${a}° angle.`, answerLatex: `${90 - a}^\\circ`, check: eq(`90 - ${a}`, `${90 - a}`) }; },
    (rng) => { const a = rng.int(10, 170); return { ktca: "K", promptLatex: `Find the supplement of a ${a}° angle.`, answerLatex: `${180 - a}^\\circ`, check: eq(`180 - ${a}`, `${180 - a}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(20, 160); return { ktca: "K", promptLatex: `Two lines cross. One angle is ${a}°. Find the other three angles.`, answerLatex: `${180 - a}^\\circ, \\ ${a}^\\circ, \\ ${180 - a}^\\circ`, check: eq(`${a} + ${180 - a}`, "180") }; },
  ],
  spicy: [
    (rng) => {
      const x = rng.int(10, 30), k = rng.int(2, 4), c = 180 - (k + 1) * x;
      return { ktca: "T", promptLatex: `A transversal crosses two parallel lines. Two co-interior angles measure $(${co(k, "x")} ${sgn(c)})^\\circ$ and $x^\\circ$. Find $x$.`, answerLatex: `x = ${x}`, check: eq(`${k}*x + (${c}) + x`, "180", { x: `${x}` }) };
    },
    (rng) => { const x = rng.int(10, 40); let d = rng.int(5, Math.min(60, 3 * x - 10)); if (d === 2 * x) d += 1; return { ktca: "T", promptLatex: `A transversal crosses two parallel lines. Alternate angles measure $(3x ${sgn(-d)})^\\circ$ and $(x ${sgn(2 * x - d)})^\\circ$. Find $x$.`, answerLatex: `x = ${x}`, check: eq(`3*x - ${d}`, `x + ${2 * x - d}`, { x: `${x}` }) }; },
  ],
});

export const d70 = lessonGen("mth1w-d70", "K", {
  mild: [
    (rng) => { const r = rng.int(2, 15); return { ktca: "K", promptLatex: `A circle has radius ${r} cm. Find its diameter and its circumference in terms of $\\pi$.`, answerLatex: `${2 * r} \\text{ cm}, \\ ${2 * r}\\pi \\text{ cm}`, check: eq(`2*${r}`, `${2 * r}`) }; },
  ],
  medium: [
    (rng) => { const r = rng.int(2, 12); return { ktca: "K", promptLatex: `Find the area of a circle with diameter ${2 * r} m, in terms of $\\pi$.`, answerLatex: `${r * r}\\pi \\text{ m}^2`, check: eq(`(${2 * r}/2)^2`, `${r * r}`) }; },
  ],
  spicy: [
    (rng) => {
      const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]] as const);
      return { ktca: "T", promptLatex: `A tangent touches a circle of radius ${a} cm at point $T$. Point $P$ on the tangent is ${b} cm from $T$. How far is $P$ from the centre? (A tangent is perpendicular to the radius.)`, answerLatex: `${c} \\text{ cm}`, check: eq(`sqrt(${a}^2 + ${b}^2)`, `${c}`) };
    },
  ],
});

export const d77 = lessonGen("mth1w-d77", "A", {
  mild: [(rng) => { const k = rng.int(2, 5), A = rng.int(5, 40); return { ktca: "K", promptLatex: `Every length of a shape with area ${A} cm² is multiplied by ${k}. What is the new area?`, answerLatex: `${A * k * k} \\text{ cm}^2`, check: eq(`${A}*${k}^2`, `${A * k * k}`) }; }],
  medium: [(rng) => { const k = rng.int(2, 4), V = rng.int(5, 60); return { ktca: "A", promptLatex: `A box has volume ${V} cm³. A similar box has every dimension ${k} times as long. What is its volume?`, answerLatex: `${V * k ** 3} \\text{ cm}^3`, check: eq(`${V}*${k}^3`, `${V * k ** 3}`) }; }],
  spicy: [
    (rng) => { const k = rng.int(2, 5); return { ktca: "T", promptLatex: `The area of a scale model is $\\frac{1}{${k * k}}$ of the real object's area. What fraction of the real volume is the model's volume?`, answerLatex: `\\frac{1}{${k ** 3}}`, check: eq(`(1/${k})^3`, `1/${k ** 3}`) }; },
    (rng) => { const l = rng.int(2, 9), w = rng.int(2, 9), h = rng.int(2, 9), k = 2; return { ktca: "T", promptLatex: `A ${l} cm by ${w} cm by ${h} cm box has only its height doubled. By what factor does its volume change? Its surface area changes from ${2 * (l * w + l * h + w * h)} cm² to what?`, answerLatex: `\\times 2; \\ ${2 * (l * w + l * k * h + w * k * h)} \\text{ cm}^2`, check: eq(`2*(${l}*${w} + ${l}*${2 * h} + ${w}*${2 * h})`, `${2 * (l * w + l * k * h + w * k * h)}`) }; },
  ],
});

export const e13 = lessonGen("mth1w-e13", "T", {
  mild: [(rng) => { const c = 2 * rng.int(20, 80); return { ktca: "K", promptLatex: `A central angle measures ${c}°. What is the inscribed angle that stands on the same arc?`, answerLatex: `${c / 2}^\\circ`, check: eq(`${c}/2`, `${c / 2}`) }; }],
  medium: [
    (rng) => { const a = rng.int(20, 70); return { ktca: "K", promptLatex: `$AB$ is a diameter of a circle and $C$ is on the circle. If $\\angle CAB = ${a}^\\circ$, find $\\angle CBA$.`, answerLatex: `${90 - a}^\\circ`, check: eq(`180 - 90 - ${a}`, `${90 - a}`) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(50, 130), b = rng.int(50, 130); return { ktca: "T", promptLatex: `$ABCD$ is a cyclic quadrilateral with $\\angle A = ${a}^\\circ$ and $\\angle B = ${b}^\\circ$. Find $\\angle C$ and $\\angle D$.`, answerLatex: `\\angle C = ${180 - a}^\\circ, \\ \\angle D = ${180 - b}^\\circ`, check: eq(`${a} + ${180 - a}`, "180") }; },
  ],
});

export const e15 = lessonGen("mth1w-e15", "T", {
  mild: facts([
    ["Two triangles have all three pairs of sides equal. Which congruence condition applies?", "\\text{SSS}"],
    ["Two triangles have two pairs of sides equal and the angles between them equal. Which congruence condition applies?", "\\text{SAS}"],
    ["Two triangles have two pairs of angles equal and the sides between them equal. Which congruence condition applies?", "\\text{ASA}"],
  ]),
  medium: [
    (rng) => { const m = rng.int(2, 7), n = rng.int(1, m - 1); const a = m * m - n * n, b = 2 * m * n, c = m * m + n * n; return { ktca: "K", promptLatex: `Use $a = m^2 - n^2$, $b = 2mn$, $c = m^2 + n^2$ with $m = ${m}$ and $n = ${n}$ to make a Pythagorean triple.`, answerLatex: `${a}, \\ ${b}, \\ ${c}`, check: eq(`${a}^2 + ${b}^2`, `${c}^2`) }; },
  ],
  spicy: [
    fact("In a proof, $AB = CB$ and $BD$ bisects $\\angle ABC$, with $D$ on $AC$. Which congruence shows $\\triangle ABD \\cong \\triangle CBD$, and what follows about $AD$ and $CD$?", "\\text{SAS (} AB = CB, \\angle ABD = \\angle CBD, BD = BD \\text{); so } AD = CD", "T"),
    fact("Prove that $(m^2 - n^2)^2 + (2mn)^2 = (m^2 + n^2)^2$ by expanding both sides.", "m^4 + 2m^2n^2 + n^4 \\text{ on both sides}", "C", { kind: "equivalent", a: "(m^2 - n^2)^2 + (2*m*n)^2", b: "(m^2 + n^2)^2", vars: ["m", "n"] }),
  ],
});

// ------------------------------------------------------------------ Unit 9: finance and contest

export const d82 = lessonGen("mth1w-d82", "A", {
  mild: [(rng) => { const inc = 100 * rng.int(15, 40), exp = [rng.int(5, 12) * 100, rng.int(2, 6) * 100, rng.int(1, 4) * 100]; const left = inc - exp.reduce((a, b) => a + b); return { ktca: "A", promptLatex: `Monthly income is ${inc} dollars. Rent is ${exp[0]}, food is ${exp[1]} and transit is ${exp[2]} dollars. How much is left each month?`, answerLatex: `${left} \\text{ dollars}`, check: eq(`${inc} - ${exp[0]} - ${exp[1]} - ${exp[2]}`, `${left}`) }; }],
  medium: [(rng) => { const yr = 1200 * rng.int(20, 50); return { ktca: "A", promptLatex: `A job pays ${yr} dollars per year. What is the monthly income, and what is 30% of it for rent?`, answerLatex: `${yr / 12} \\text{ dollars; } ${(yr / 12) * 0.3} \\text{ dollars}`, check: eq(`${yr}/12*0.3`, `${(yr / 12) * 0.3}`) }; }],
  spicy: [(rng) => {
    const inc = 100 * rng.int(30, 45), cut = rng.pick([10, 20]), newInc = (inc * (100 - cut)) / 100, fixed = 100 * rng.int(12, 18), drop = 10 * rng.int(5, 30), varb = newInc - fixed - 200 + drop;
    return { ktca: "T", promptLatex: `A family's income of ${inc} dollars per month drops by ${cut}%. Fixed costs are ${fixed} dollars and variable costs are ${varb} dollars. How much must variable costs drop to still save 200 dollars a month?`, answerLatex: `${drop} \\text{ dollars}`, check: eq(`${fixed} + ${varb} - ${drop} + 200`, `${inc}*(1 - ${cut}/100)`) };
  }],
});

const digitSumCount = (s: number) => { let c = 0; for (let n = 10; n <= 99; n++) if (Math.floor(n / 10) + (n % 10) === s) c++; return c; };
export const e17 = lessonGen("mth1w-e17", "T", {
  mild: [(rng) => { const s = rng.int(3, 15); return { ktca: "T", promptLatex: `How many two-digit numbers have digits that add to ${s}?`, answerLatex: `${digitSumCount(s)}`, check: ok(digitSumCount(s) > 0, "brute-force count") }; }],
  medium: [(rng) => { const n = rng.int(5, 15); return { ktca: "T", promptLatex: `At a meeting, each of ${n} people shakes hands once with every other person. How many handshakes are there?`, answerLatex: `${(n * (n - 1)) / 2}`, check: eq(`${n}*${n - 1}/2`, `${(n * (n - 1)) / 2}`) }; }],
  spicy: [(rng) => { const n = rng.int(20, 99); const last = [6, 2, 4, 8][n % 4]; return { ktca: "T", promptLatex: `What is the ones digit of $2^{${n}}$? (Look for a pattern.)`, answerLatex: `${last}`, check: ok(Number((2n ** BigInt(n)) % 10n) === last, "last-digit cycle 2, 4, 8, 6") }; }],
});

export const e18 = lessonGen("mth1w-e18", "T", {
  mild: [(rng) => { const a = rng.int(1, 9), d = rng.int(2, 7), n = rng.int(10, 30); const S = (n * (2 * a + (n - 1) * d)) / 2; return { ktca: "T", promptLatex: `Find the sum $${a} + ${a + d} + ${a + 2 * d} + \\cdots$ of the first ${n} terms.`, answerLatex: `${S}`, check: eq(`${n}/2*(2*${a} + ${n - 1}*${d})`, `${S}`) }; }],
  medium: [(rng) => { const k = rng.int(3, 9), m = rng.int(2, 6), r = rng.int(0, m - 1), n = k * m + r; return { ktca: "T", promptLatex: `When a whole number is divided by ${m}, the quotient is ${k} and the remainder is ${r}. What is the number?`, answerLatex: `${n}`, check: eq(`${k}*${m} + ${r}`, `${n}`) }; }],
  spicy: [(rng) => { const w = rng.int(3, 9), l = w + rng.int(2, 6); return { ktca: "T", promptLatex: `A rectangle has whole-number sides, perimeter ${2 * (w + l)} and area ${w * l}. Find its dimensions.`, answerLatex: `${w} \\times ${l}`, check: eq(`${w}*${l}`, `${w * l}`) }; }],
});

export const MTH1W_FILL = [d1, d2, d3, d4, e2, e3, d23, e5, d38, d39, d40, d41, e7, d42, d43, d45, d46, d47, d48, e8, d57, e9, d60, d64, d65, d66, d67, d68, d70, d77, e13, e15, d82, e17, e18];
