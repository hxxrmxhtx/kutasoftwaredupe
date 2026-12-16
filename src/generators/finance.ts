import { defineGenerator, type Built } from "./define";
import { formatFixed } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** Money to the cent, as LaTeX ("\$1234.56"). */
const money = (x: number) => `\\$${Number.isInteger(x) ? x : formatFixed(x, 2)}`;
const cents = (x: number) => Number(x.toFixed(2));
const CENT = 0.005 + 1e-9;

const PERIODS = [
  { word: "annually", n: 1 },
  { word: "semi-annually", n: 2 },
  { word: "quarterly", n: 4 },
  { word: "monthly", n: 12 },
] as const;

/** A rate in percent with at most two decimals, e.g. 4.5. */
const ratePct = (rng: Rng, lo: number, hi: number) => rng.int(lo * 4, hi * 4) / 4;

/** MTH1W Unit 9 (enhanced): compound interest with A = P(1 + i)^n. */
export const compoundInterest = defineGenerator(
  { lessonId: "mth1w-e16", course: "MTH1W", unitId: "mth1w-u9", title: "Compound interest formula", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const P = rng.int(5, 60) * 100;
    const r = ratePct(rng, 2, 8);
    const years = rng.int(2, 15);
    const per = difficulty === "mild" ? PERIODS[0] : rng.pick(PERIODS.slice(1));
    const A = P * (1 + r / 100 / per.n) ** (years * per.n);
    const expr = `${P}*(1+${r}/100/${per.n})^(${years}*${per.n})`;
    if (difficulty === "spicy") {
      const I = A - P;
      return {
        ktca: "A",
        promptLatex: `Maya invests ${money(P)} at ${r}% per year, compounded ${per.word}, for ${years} years. How much interest does she earn?`,
        answerLatex: money(I),
        check: { kind: "numeric", expr: `${expr} - ${P}`, expected: cents(I), tol: CENT },
      };
    }
    return {
      ktca: "K",
      promptLatex: `Find the amount of ${money(P)} invested at ${r}% per year, compounded ${per.word}, for ${years} years.`,
      answerLatex: `A = ${money(A)}`,
      check: { kind: "numeric", expr, expected: cents(A), tol: CENT },
    };
  },
);

/** MTH1W Unit 9: appreciation and depreciation (percent change each year, or linear). */
export const appreciation = defineGenerator(
  { lessonId: "mth1w-d80", course: "MTH1W", unitId: "mth1w-u9", title: "Appreciation and depreciation", defaultKtca: "A" },
  (difficulty, rng): Built => {
    const years = rng.int(2, 8);
    if (difficulty === "mild") {
      const cost = rng.int(10, 40) * 1000;
      const drop = rng.int(5, 30) * 100;
      const V = cost - drop * years;
      return {
        ktca: "K",
        promptLatex: `A delivery van costs ${money(cost)} and loses ${money(drop)} in value each year. What is it worth after ${years} years?`,
        answerLatex: money(V),
        check: { kind: "numeric", expr: `${cost} - ${drop}*${years}`, expected: V, tol: CENT },
      };
    }
    const up = rng.chance(0.5);
    const cost = up ? rng.int(25, 90) * 10000 : rng.int(15, 60) * 1000;
    const r = up ? rng.int(2, 9) : rng.int(10, 25);
    const thing = up ? "A house" : "A car";
    const V = cost * (1 + (up ? r : -r) / 100) ** years;
    const expr = `${cost}*(1${up ? "+" : "-"}${r}/100)^${years}`;
    if (difficulty === "spicy") {
      const change = Math.abs(V - cost);
      return {
        ktca: "A",
        promptLatex: `${thing} bought for ${money(cost)} ${up ? "appreciates" : "depreciates"} by ${r}% of its value each year. By how much has its value ${up ? "increased" : "decreased"} after ${years} years?`,
        answerLatex: money(change),
        check: { kind: "numeric", expr: `abs(${expr} - ${cost})`, expected: cents(change), tol: CENT },
      };
    }
    return {
      ktca: "A",
      promptLatex: `${thing} bought for ${money(cost)} ${up ? "appreciates" : "depreciates"} by ${r}% of its value each year. What is it worth after ${years} years?`,
      answerLatex: money(V),
      check: { kind: "numeric", expr, expected: cents(V), tol: CENT },
    };
  },
);

/** MCR3U Unit 8: present value, and the rate that grows P to A. */
export const presentValue = defineGenerator(
  { lessonId: "mcr3u-d77", course: "MCR3U", unitId: "mcr3u-u8", title: "Present value, rate and time", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const years = rng.int(3, 12);
    if (difficulty === "spicy") {
      const P = rng.int(10, 50) * 100;
      const r = rng.int(3, 9);
      const A = Math.round(P * (1 + r / 100) ** years);
      const rate = ((A / P) ** (1 / years) - 1) * 100;
      return {
        ktca: "T",
        promptLatex: `An investment of ${money(P)} grew to ${money(A)} in ${years} years, compounded annually. Find the annual interest rate, as a percent to two decimal places.`,
        answerLatex: `${formatFixed(rate, 2)}\\%`,
        check: { kind: "numeric", expr: `((${A}/${P})^(1/${years}) - 1)*100`, expected: Number(rate.toFixed(2)), tol: CENT },
      };
    }
    const A = rng.int(20, 150) * 100;
    const r = ratePct(rng, 2, 8);
    const per = difficulty === "mild" ? PERIODS[0] : rng.pick(PERIODS.slice(1));
    const P = A / (1 + r / 100 / per.n) ** (years * per.n);
    return {
      ktca: difficulty === "mild" ? "K" : "A",
      promptLatex:
        difficulty === "mild"
          ? `How much must be invested now at ${r}% per year, compounded annually, to have ${money(A)} in ${years} years?`
          : `Jordan wants ${money(A)} for college in ${years} years. How much should be deposited today at ${r}% per year, compounded ${per.word}?`,
      answerLatex: `PV = ${money(P)}`,
      check: { kind: "numeric", expr: `${A}/(1+${r}/100/${per.n})^(${years}*${per.n})`, expected: cents(P), tol: CENT },
    };
  },
);

/** MCR3U Unit 8: future value of an ordinary annuity, or the payment needed to reach a goal. */
export const annuityAmount = defineGenerator(
  { lessonId: "mcr3u-d78", course: "MCR3U", unitId: "mcr3u-u8", title: "Annuities: amount", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const per = difficulty === "mild" ? PERIODS[0] : rng.pick(PERIODS.slice(1));
    const r = ratePct(rng, 2, 7);
    const years = rng.int(3, 15);
    const n = years * per.n;
    const i = r / 100 / per.n;
    const factor = ((1 + i) ** n - 1) / i;
    const iExpr = `(${r}/100/${per.n})`;
    if (difficulty === "spicy") {
      const goal = rng.int(10, 80) * 1000;
      const R = goal / factor;
      return {
        ktca: "A",
        promptLatex: `Priya wants ${money(goal)} in ${years} years. What deposit must she make at the end of every ${per.n === 12 ? "month" : per.n === 4 ? "quarter" : "six months"} into an account paying ${r}% per year, compounded ${per.word}?`,
        answerLatex: `R = ${money(R)}`,
        check: { kind: "numeric", expr: `${goal}*${iExpr}/((1+${iExpr})^${n} - 1)`, expected: cents(R), tol: CENT },
      };
    }
    const R = rng.int(5, 60) * (per.n === 1 ? 100 : 10);
    const FV = R * factor;
    return {
      ktca: "K",
      promptLatex: `Find the amount of an annuity of ${money(R)} paid at the end of every ${per.n === 1 ? "year" : per.n === 12 ? "month" : per.n === 4 ? "quarter" : "six months"} for ${years} years at ${r}% per year, compounded ${per.word}.`,
      answerLatex: `FV = ${money(FV)}`,
      check: { kind: "numeric", expr: `${R}*((1+${iExpr})^${n} - 1)/${iExpr}`, expected: cents(FV), tol: CENT },
    };
  },
);

/** MCR3U Unit 8: present value of an annuity, loan payments and total interest. */
export const annuityPresentValue = defineGenerator(
  { lessonId: "mcr3u-d79", course: "MCR3U", unitId: "mcr3u-u8", title: "Annuities: present value", defaultKtca: "K" },
  (difficulty, rng): Built => {
    const per = difficulty === "mild" ? PERIODS[0] : PERIODS[3];
    const r = ratePct(rng, 3, 9);
    const years = rng.int(2, 8);
    const n = years * per.n;
    const i = r / 100 / per.n;
    const factor = (1 - (1 + i) ** -n) / i;
    const iExpr = `(${r}/100/${per.n})`;
    if (difficulty === "mild") {
      const R = rng.int(5, 40) * 100;
      const PV = R * factor;
      return {
        ktca: "K",
        promptLatex: `Find the present value of ${money(R)} paid at the end of each year for ${years} years, at ${r}% per year compounded annually.`,
        answerLatex: `PV = ${money(PV)}`,
        check: { kind: "numeric", expr: `${R}*(1 - (1+${iExpr})^(-${n}))/${iExpr}`, expected: cents(PV), tol: CENT },
      };
    }
    const loan = rng.int(8, 40) * 1000;
    const R = loan / factor;
    const payExpr = `${loan}*${iExpr}/(1 - (1+${iExpr})^(-${n}))`;
    if (difficulty === "medium") {
      return {
        ktca: "A",
        promptLatex: `A car loan of ${money(loan)} is repaid with equal monthly payments over ${years} years at ${r}% per year, compounded monthly. Find the monthly payment.`,
        answerLatex: `R = ${money(R)}`,
        check: { kind: "numeric", expr: payExpr, expected: cents(R), tol: CENT },
      };
    }
    const interest = cents(R) * n - loan;
    return {
      ktca: "A",
      promptLatex: `A loan of ${money(loan)} is repaid with equal monthly payments over ${years} years at ${r}% per year, compounded monthly. Find the monthly payment and the total interest paid.`,
      // Two amounts go in one \text{} so the Word export keeps each "$" inside text.
      answerLatex: `\\text{payment ${money(R)}; interest ${money(interest)}}`,
      check: { kind: "numeric", expr: `round(${payExpr}, 2)*${n} - ${loan}`, expected: cents(interest), tol: CENT },
    };
  },
);
