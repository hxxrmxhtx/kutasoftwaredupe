import { lessonGen, facts, eq, ok, num } from "./lesson";
import { formatFraction, formatLinear, frac, textFrac } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

/** MDM4U lessons that had no problems: data literacy, study design, the culminating project and enrichment days. */

const C = (n: number, k: number): number => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
const F = (n: number, d: number) => { const f = frac(n, d); return formatFraction(f.n, f.d); };
const pct = (n: number, d: number) => Math.round((1000 * n) / d) / 10;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const numTex = (x: number) => (Number.isInteger(x) ? `${x}` : `${Math.round(x * 100) / 100}`);
const pickFacts = (items: Array<[string, string]>, ktca: "K" | "T" | "C" | "A" = "K") => facts(items, ktca);

// ------------------------------------------------------------------ Units 1 to 4: counting and probability enrichment

export const e2 = lessonGen("mdm4u-e2", "T", {
  mild: [
    (rng) => { const c = rng.int(3, 8); return { ktca: "K", promptLatex: `A drawer has socks in ${c} colours. How many socks must you take, without looking, to be sure of a matching pair?`, answerLatex: `${c + 1}`, check: ok(true, "pigeonhole: one more than the number of colours") }; },
    (rng) => { const n = rng.pick([12, 7, 26]), label = n === 12 ? "birth month" : n === 7 ? "day of the week they were born" : "first initial (A to Z)"; return { ktca: "K", promptLatex: `How many people are needed to be sure that two share the same ${label}?`, answerLatex: `${n + 1}`, check: ok(true, "pigeonhole") }; },
  ],
  medium: [
    (rng) => { const n = rng.pick([7, 12, 10]), k = rng.int(3, 6); return { ktca: "T", promptLatex: `Objects are placed in ${n} boxes. How many objects guarantee that some box holds at least ${k}?`, answerLatex: `${(k - 1) * n + 1}`, check: eq(`(${k} - 1)*${n} + 1`, `${(k - 1) * n + 1}`) }; },
  ],
  spicy: [
    (rng) => { const n = rng.int(4, 8); return { ktca: "T", promptLatex: `Count the paths from $(0, 0)$ to $(${n}, ${n - 2})$ moving only right or up by matching each path to a word of R's and U's.`, answerLatex: `${C(2 * n - 2, n)}`, check: eq(`${C(2 * n - 2, n)}`, `${C(2 * n - 2, n - 2)}`) }; },
    ...pickFacts([
      ["Show that among any 5 points inside a square of side 2, two are at most $\\sqrt{2}$ apart.", "\\text{split into four unit squares; two points share one}"],
      ["Explain why the number of subsets of a 6-element set equals the number of 6-digit binary strings.", "\\text{each element is in (1) or out (0)}: 2^6 = 64"],
    ], "C"),
  ],
});

export const e3 = lessonGen("mdm4u-e3", "A", {
  mild: [
    (rng) => { const n = rng.int(4, 12), k = rng.int(2, 4); return { ktca: "K", promptLatex: `In how many ways can ${n} identical candies be given to ${k} children (some may get none)?`, answerLatex: `${C(n + k - 1, k - 1)}`, check: eq(`${C(n + k - 1, k - 1)}`, `${C(n + k - 1, n)}`) }; },
  ],
  medium: [
    (rng) => { const n = rng.int(6, 15), k = rng.int(2, 4); return { ktca: "A", promptLatex: `How many solutions in positive integers does $${Array.from({ length: k }, (_, i) => `x_${i + 1}`).join(" + ")} = ${n}$ have?`, answerLatex: `${C(n - 1, k - 1)}`, check: ok(n >= k, "stars and bars with each part at least 1") }; },
  ],
  spicy: [
    (rng) => { const k = 3, m = rng.int(1, 3), n = rng.int(10, 18), rest = n - k * m; return { ktca: "T", promptLatex: `How many solutions in integers does $x_1 + x_2 + x_3 = ${n}$ have if each $x_i \\ge ${m}$?`, answerLatex: `${C(rest + 2, 2)}`, check: ok(rest >= 0, "give each variable m first") }; },
  ],
});

export const e4 = lessonGen("mdm4u-e4", "T", {
  mild: [
    (rng) => { const n = rng.int(6, 12), r = rng.int(2, 4); return { ktca: "K", promptLatex: `Verify $\\binom{n}{r} = \\binom{n}{n - r}$ for $n = ${n}$, $r = ${r}$.`.replace("\\binom{n}{r} = \\binom{n}{n - r}", "C(n, r) = C(n, n - r)"), answerLatex: `${C(n, r)} = ${C(n, n - r)}`, check: eq(`${C(n, r)}`, `${C(n, n - r)}`) }; },
  ],
  medium: [
    (rng) => { const r = rng.int(1, 3), n = rng.int(r + 3, 9), terms = Array.from({ length: n - r + 1 }, (_, i) => C(r + i, r)); return { ktca: "T", promptLatex: `Use the hockey-stick identity to find $${terms.map((_, i) => `C(${r + i}, ${r})`).join(" + ")}$.`, answerLatex: `C(${n + 1}, ${r + 1}) = ${C(n + 1, r + 1)}`, check: eq(terms.join(" + "), `${C(n + 1, r + 1)}`) }; },
  ],
  spicy: [
    (rng) => { const m = rng.int(3, 6), n = rng.int(3, 6), r = rng.int(2, 3), total = C(m + n, r); return { ktca: "T", promptLatex: `A committee of ${r} is chosen from ${m} teachers and ${n} students. Count it two ways (by the number of teachers, and directly) and give the total.`, answerLatex: `${Array.from({ length: r + 1 }, (_, k) => `C(${m}, ${k})C(${n}, ${r - k})`).join(" + ")} = C(${m + n}, ${r}) = ${total}`, check: eq(Array.from({ length: r + 1 }, (_, k) => `${C(m, k)}*${C(n, r - k)}`).join(" + "), `${total}`) }; },
  ],
});

const PARTITIONS = [1, 1, 2, 3, 5, 7, 11, 15, 22, 30, 42];
export const e5 = lessonGen("mdm4u-e5", "T", {
  mild: [
    (rng) => { const n = rng.int(4, 9), k = rng.int(2, n - 2); return { ktca: "K", promptLatex: `What is the coefficient of $x^${k}$ in the expansion of $(1 + x)^${n}$?`, answerLatex: `${C(n, k)}`, check: eq(`${C(n, k)}`, `${C(n, n - k)}`) }; },
  ],
  medium: [
    (rng) => { const s = rng.int(2, 12); return { ktca: "T", promptLatex: `In $(x + x^2 + \\cdots + x^6)^2$, the coefficient of $x^{${s}}$ counts the ways to roll a sum of ${s} with two dice. Find it.`, answerLatex: `${6 - Math.abs(s - 7)}`, check: ok(6 - Math.abs(s - 7) > 0, "pairs adding to s") }; },
  ],
  spicy: [
    (rng) => { const N = rng.int(5, 15); let ways = 0; for (let f = 0; 5 * f <= N; f++) for (let t = 0; 5 * f + 2 * t <= N; t++) ways++; return { ktca: "T", promptLatex: `Using coins worth 1, 2 and 5 cents, in how many ways can you make ${N} cents? (Find the coefficient of $x^{${N}}$ in the generating function.)`, answerLatex: `${ways}`, check: ok(ways > 0, "count by the number of 5s and 2s") }; },
    (rng) => { const n = rng.int(4, 10); return { ktca: "T", promptLatex: `In how many ways can ${n} be written as a sum of positive integers, ignoring order?`, answerLatex: `${PARTITIONS[n]}`, check: ok(true, "partition numbers") }; },
  ],
});

export const e6 = lessonGen("mdm4u-e6", "T", {
  mild: [
    (rng) => { const a = rng.int(10, 40), b = rng.int(10, 40), c = rng.int(5, 30), d = rng.int(5, 30); return { ktca: "K", promptLatex: `Of ${a + b} students who passed, ${a} studied. Of ${c + d} who failed, ${c} studied. If a student studied, what is the probability they passed?`, answerLatex: F(a, a + c), check: eq(`${a}/(${a} + ${c})`, textFrac(frac(a, a + c))) }; },
  ],
  medium: [
    (rng) => { const prev = rng.pick([1, 2, 5, 10]), sens = rng.pick([80, 90, 100]), fp = rng.pick([5, 10, 20]); const N = 10000, sick = (N * prev) / 100, tp = (sick * sens) / 100, fpos = ((N - sick) * fp) / 100; return { ktca: "T", promptLatex: `A disease affects ${prev}% of people. A test detects it ${sens}% of the time, but gives a false positive for ${fp}% of healthy people. If a person tests positive, what is the probability they have the disease?`, answerLatex: F(tp, tp + fpos), check: num(`(${prev / 100}*${sens / 100})/(${prev / 100}*${sens / 100} + ${1 - prev / 100}*${fp / 100})`, tp / (tp + fpos), 1e-9) }; },
  ],
  spicy: [
    ...pickFacts([
      ["In the Monty Hall game, should you switch doors? What is the probability of winning if you switch?", "\\text{yes}; \\ \\frac{2}{3}"],
      ["Bag A has 3 red and 1 blue ball; bag B has 1 red and 3 blue. A bag is chosen at random and a red ball drawn. What is the probability it came from bag A?", "\\frac{3}{4}"],
    ], "T"),
    (rng) => { const r1 = rng.int(1, 4), b1 = rng.int(1, 4), r2 = rng.int(1, 4), b2 = rng.int(1, 4), num1 = frac(r1, r1 + b1), num2 = frac(r2, r2 + b2), post = (num1.n / num1.d) / (num1.n / num1.d + num2.n / num2.d); const ans = frac(r1 * (r2 + b2), r1 * (r2 + b2) + r2 * (r1 + b1)); return { ktca: "T", promptLatex: `Bag A has ${r1} red and ${b1} blue; bag B has ${r2} red and ${b2} blue. A bag is chosen at random and a red ball is drawn. Find the probability it came from bag A.`, answerLatex: formatFraction(ans.n, ans.d), check: num(textFrac(ans), post, 1e-9) }; },
  ],
});

export const e7 = lessonGen("mdm4u-e7", "T", {
  mild: [
    (rng) => { const a = rng.int(4, 12), c = rng.int(1, a - 1); return { ktca: "K", promptLatex: `A point is chosen at random on a segment of length ${a} cm. What is the probability it lies within ${c} cm of the left end?`, answerLatex: F(c, a), check: eq(`${c}/${a}`, textFrac(frac(c, a))) }; },
    ...pickFacts([["A dart lands at random in a square of side 2 with a circle of radius 1 inside it. What is the probability it lands in the circle?", "\\frac{\\pi}{4}"]]),
  ],
  medium: [
    (rng) => { const p = rng.pick([1, 2, 3]) / 10, q = rng.pick([1, 2, 3, 4]) / 10, two = (1 - p) * (1 - p) + p * q; return { ktca: "T", promptLatex: `A two-state chain has transition matrix with $P(A \\to B) = ${p}$ and $P(B \\to A) = ${q}$. Starting in $A$, what is the probability of being in $A$ after two steps?`, answerLatex: `${Math.round(two * 100) / 100}`, check: num(`(1 - ${p})^2 + ${p}*${q}`, two, 1e-9) }; },
  ],
  spicy: [
    (rng) => { const p = rng.int(1, 4), q = rng.int(1, 4); return { ktca: "T", promptLatex: `A two-state chain has $P(A \\to B) = ${F(p, 10)}$ and $P(B \\to A) = ${F(q, 10)}$. Find the steady-state probabilities.`, answerLatex: `A: ${F(q, p + q)}, \\ B: ${F(p, p + q)}`, check: eq(`${q}/(${p} + ${q})*(1 - ${p}/10) + ${p}/(${p} + ${q})*${q}/10`, `${q}/(${p} + ${q})`) }; },
  ],
});

export const e9 = lessonGen("mdm4u-e9", "T", {
  mild: [
    (rng) => { const v = rng.int(2, 9), a = rng.nonZero(-4, 4), b = rng.int(-10, 10); return { ktca: "K", promptLatex: `$\\text{Var}(X) = ${v}$. Find $\\text{Var}(${formatLinear(a, b, "X")})$.`, answerLatex: `${a * a * v}`, check: eq(`(${a})^2*${v}`, `${a * a * v}`) }; },
  ],
  medium: [
    (rng) => { const n = rng.pick([10, 20, 25, 50, 100]), [pn, pd] = rng.pick([[1, 2], [1, 5], [1, 4], [1, 10]]), v = frac(n * pn * (pd - pn), pd * pd); return { ktca: "K", promptLatex: `$X$ is binomial with $n = ${n}$ and $p = ${F(pn, pd)}$. Find $E(X)$ and $\\text{Var}(X)$.`, answerLatex: `${F(n * pn, pd)}, \\ ${formatFraction(v.n, v.d)}`, check: eq(`${n}*${pn}/${pd}*(1 - ${pn}/${pd})`, textFrac(v)) }; },
  ],
  spicy: [
    (rng) => { const xs = [0, 1, 2], ps = rng.pick([[1, 2, 1], [1, 1, 2], [2, 1, 1], [1, 3, 0].map((v) => v + 1)]), tot = ps.reduce((a, b) => a + b, 0); const E = frac(xs.reduce((s, x, i) => s + x * ps[i], 0), tot), E2 = frac(xs.reduce((s, x, i) => s + x * x * ps[i], 0), tot); const V = frac(E2.n * E.d * E.d - E.n * E.n * E2.d, E2.d * E.d * E.d); return { ktca: "T", promptLatex: `$X$ takes the values 0, 1, 2 with probabilities $${ps.map((p) => F(p, tot)).join("$, $")}$. Find $E(X)$ and $\\text{Var}(X)$.`, answerLatex: `${formatFraction(E.n, E.d)}, \\ ${formatFraction(V.n, V.d)}`, check: eq(`${textFrac(E2)} - (${textFrac(E)})^2`, textFrac(V)) }; },
  ],
});

// ------------------------------------------------------------------ Unit 5: data and study design

const VARIABLES: Array<[string, string]> = [
  ["favourite music genre", "categorical"], ["number of siblings", "numerical, discrete"], ["height in centimetres", "numerical, continuous"],
  ["province of birth", "categorical"], ["time to run 100 m", "numerical, continuous"], ["number of goals in a game", "numerical, discrete"],
  ["shoe size", "numerical, discrete"], ["mass of a backpack in kilograms", "numerical, continuous"], ["eye colour", "categorical"],
];

export const d38 = lessonGen("mdm4u-d38", "K", {
  mild: [
    ...pickFacts([
      ["Is \"How many hours do Grade 12 students sleep?\" a one-variable or two-variable question?", "\\text{one-variable}"],
      ["Is \"Does screen time affect sleep?\" a one-variable or two-variable question?", "\\text{two-variable}"],
      ["Give one reason why measurements of the same thing vary.", "\\text{natural variation, measurement error or sampling}"],
      ["Is \"Are taller students faster runners?\" a one-variable or two-variable question?", "\\text{two-variable}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Why is one year of data not enough to claim a trend in house prices?", "\\text{a single value cannot show change over time}"],
      ["A town's average temperature for one day is 30 degrees. Can we conclude the climate is warming?", "\\text{no: one value is not a trend}"],
      ["Name one way data are used in society to make decisions.", "\\text{e.g. setting insurance rates, planning schools, public health}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["Rewrite \"Is the cafeteria food good?\" as a question that data can answer.", "\\text{e.g. What percent of students rate the food 4 or 5 out of 5?}"],
      ["Explain why variability makes it necessary to collect more than one measurement.", "\\text{one measurement may not represent the typical value}"],
    ], "C"),
  ],
});

export const d39 = lessonGen("mdm4u-d39", "K", {
  mild: [
    (rng) => { const [v, t] = rng.pick(VARIABLES); return { ktca: "K", promptLatex: `Classify the variable "${v}" as categorical or numerical, and if numerical, as discrete or continuous.`, answerLatex: `\\text{${t}}`, check: ok(true, "type of data") }; },
  ],
  medium: [
    ...pickFacts([
      ["A school records the same students' marks every year for four years. Is this cross-sectional or longitudinal data?", "\\text{longitudinal}"],
      ["A survey of 500 Canadians on one day in May is what type of data?", "\\text{cross-sectional}"],
      ["You measure your classmates' heights yourself. Is this primary or secondary data?", "\\text{primary}"],
      ["You download population data from Statistics Canada. Is this primary or secondary data?", "\\text{secondary}"],
    ]),
  ],
  spicy: [
    ...pickFacts([
      ["Give one advantage and one disadvantage of secondary data.", "\\text{cheap and fast; may not fit your question exactly}"],
      ["Postal codes are made of letters and digits. Are they categorical or numerical? Why?", "\\text{categorical: they are labels, not quantities}"],
    ], "T"),
  ],
});

export const d40 = lessonGen("mdm4u-d40", "K", {
  mild: [
    ...pickFacts([
      ["Every 10th person entering a mall is surveyed. What sampling method is this?", "\\text{systematic}"],
      ["Names are drawn from a hat. What sampling method is this?", "\\text{simple random}"],
      ["A school surveys 10 students from each grade. What sampling method is this?", "\\text{stratified}"],
      ["Three homerooms are chosen at random and every student in them is surveyed. What sampling method is this?", "\\text{cluster}"],
      ["A reporter surveys the first 20 people she meets. What sampling method is this?", "\\text{convenience}"],
      ["Viewers call in to vote on a TV poll. What sampling method is this?", "\\text{voluntary response}"],
    ]),
  ],
  medium: [
    (rng) => { const n = rng.pick([20, 25, 40, 50]), k = rng.int(4, 20); return { ktca: "A", promptLatex: `A systematic sample of ${n} is taken from a list of ${n * k} people. What is the sampling interval?`, answerLatex: `${k}`, check: eq(`${n * k}/${n}`, `${k}`) }; },
  ],
  spicy: [
    (rng) => { const g = [rng.int(2, 6) * 50, rng.int(2, 6) * 50, rng.int(2, 6) * 50, rng.int(2, 6) * 50], tot = g.reduce((a, b) => a + b, 0), n = tot / 10; return { ktca: "A", promptLatex: `A school has ${g.join(", ")} students in Grades 9 to 12. A stratified sample of ${n} is taken. How many from each grade?`, answerLatex: g.map((x) => `${x / 10}`).join(", \\ "), check: eq(g.map((x) => `${x / 10}`).join(" + "), `${n}`) }; },
  ],
});

export const d41 = lessonGen("mdm4u-d41", "K", {
  mild: [
    ...pickFacts([
      ["Only people with landlines are phoned for a survey. What type of bias is this?", "\\text{sampling bias}"],
      ["Many people do not return a mailed survey. What type of bias can result?", "\\text{non-response bias}"],
      ["A scale reads 1 kg too heavy. What type of bias is this?", "\\text{measurement bias}"],
      ["Students lie about how much they study because the teacher is asking. What type of bias is this?", "\\text{response bias}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Suggest a way to reduce non-response bias in an email survey.", "\\text{send reminders, keep it short, offer an incentive}"],
      ["How can response bias be reduced for a question about cheating?", "\\text{make responses anonymous}"],
      ["A survey about a new skate park is given only at the skate shop. What is the bias, and how can it be fixed?", "\\text{sampling bias; survey a random sample of residents}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["A poll of 2000 website visitors finds 80% support a policy. Give two reasons the result may be biased.", "\\text{voluntary response; visitors are not representative}"],
      ["Explain the difference between sampling bias and measurement bias.", "\\text{who is asked vs how the data are recorded}"],
    ], "C"),
  ],
});

export const d42 = lessonGen("mdm4u-d42", "C", {
  mild: [
    ...pickFacts([
      ["\"Don't you agree the city wastes money?\" What is wrong with this question?", "\\text{leading: it pushes toward agreeing}"],
      ["Is \"What is your favourite subject?\" an open or closed question?", "\\text{open}"],
      ["Is \"Do you own a pet? (yes/no)\" an open or closed question?", "\\text{closed}"],
      ["\"Should the school stop wasting time on homework?\" What type of question is this?", "\\text{loaded}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Rewrite without bias: \"How much do you love our excellent new menu?\"", "\\text{e.g. How would you rate the new menu from 1 to 5?}"],
      ["Why might the order of questions in a survey affect the answers?", "\\text{earlier questions can influence later ones}"],
      ["Give one advantage of a rating scale over an open question.", "\\text{easier to compare and summarize}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["Name two ethical rules for a school survey that asks about mental health.", "\\text{informed consent; anonymity and privacy of answers}"],
      ["A survey asks for name, address and income. What privacy concern does this raise, and how can it be fixed?", "\\text{identifiable data; collect only what is needed, anonymously}"],
    ], "C"),
  ],
});

export const d43 = lessonGen("mdm4u-d43", "K", {
  mild: [
    ...pickFacts([
      ["Researchers record what students eat without changing anything. Is this an experiment or an observational study?", "\\text{observational study}"],
      ["Half the volunteers get a new drug and half get a sugar pill. Is this an experiment or an observational study?", "\\text{experiment}"],
      ["What is a placebo?", "\\text{a fake treatment with no active effect}"],
      ["What is the control group in an experiment?", "\\text{the group that does not receive the treatment}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Why are subjects assigned to groups at random?", "\\text{to balance hidden variables between the groups}"],
      ["What is a double-blind experiment?", "\\text{neither the subjects nor the researchers know who gets the treatment}"],
      ["Why can an observational study not prove cause and effect?", "\\text{hidden variables may explain the result}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["Design an experiment to test whether music improves test scores.", "\\text{random assignment to music and silence groups; compare mean scores}"],
      ["People who drink coffee live longer in a study. Name a possible hidden variable.", "\\text{e.g. income or overall health}"],
    ], "C"),
  ],
});

export const d44 = lessonGen("mdm4u-d44", "A", {
  mild: [
    ...pickFacts([
      ["Name a reliable Canadian source of secondary data.", "\\text{Statistics Canada}"],
      ["Give one way to judge whether an online data source is reliable.", "\\text{check who collected it, how, and when}"],
      ["What does it mean to clean a data set?", "\\text{fix or remove errors, duplicates and missing values}"],
    ]),
  ],
  medium: [
    (rng) => { const a = rng.int(20, 80) * 10, b = a + rng.nonZero(-15, 30) * 10; return { ktca: "A", promptLatex: `A city's population was ${a * 100} and is now ${b * 100}. Find the percent change.`, answerLatex: `${pct(b - a, a)}\\%`, check: num(`(${b} - ${a})/${a}*100`, ((b - a) / a) * 100, 0.06) }; },
  ],
  spicy: [
    ...pickFacts([
      ["A spreadsheet of heights has an entry of 1700 cm. What should you do with it?", "\\text{check the source; it is likely 170 cm, an entry error}"],
      ["How can a spreadsheet filter help you answer a question from a large data set?", "\\text{show only the rows that meet a condition}"],
    ], "T"),
  ],
});

export const e10 = lessonGen("mdm4u-e10", "T", {
  mild: [
    ...pickFacts([
      ["In a matched-pairs design, how are subjects paired?", "\\text{by similar characteristics, one of each pair gets each treatment}"],
      ["What is blocking in an experiment?", "\\text{grouping similar subjects, then randomizing within each group}"],
      ["What is a placebo?", "\\text{a fake treatment with no active effect}"],
      ["In a double-blind experiment, who does not know which treatment each subject gets?", "\\text{both the subjects and the researchers}"],
      ["What is the purpose of a control group?", "\\text{to compare against the group that gets the treatment}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Why might a study be repeated by other researchers?", "\\text{to check the result is reliable and not due to chance}"],
      ["A drug is tested on twins, one twin getting each treatment. What design is this?", "\\text{matched pairs}"],
      ["A fertilizer is tested on fields with different soil types, randomizing within each soil type. What design is this?", "\\text{randomized block design}"],
      ["Why are subjects assigned to treatments at random?", "\\text{to spread out unknown factors evenly between groups}"],
      ["Subjects improve just because they think they are being treated. What is this effect called?", "\\text{the placebo effect}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["An AI system is trained on photos mostly of one group of people. What data ethics problem can result?", "\\text{biased results for groups that are under-represented}"],
      ["Name two questions to ask before using a public data set for a project.", "\\text{who collected it and how; is consent and privacy respected?}"],
      ["Why is it unethical to give a known harmful treatment in an experiment?", "\\text{subjects must not be put at risk of harm}"],
      ["A company publishes only the studies that favour its product. What problem does this create?", "\\text{publication bias: the evidence looks stronger than it is}"],
    ], "C"),
  ],
});

// ------------------------------------------------------------------ Unit 6: one-variable data

export const d45 = lessonGen("mdm4u-d45", "K", {
  mild: [
    (rng) => { const f = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)], tot = f.reduce((a, b) => a + b, 0), i = rng.int(0, 3); return { ktca: "K", promptLatex: `A frequency table has frequencies ${f.join(", ")} for four classes. Find the relative frequency of class ${i + 1}.`, answerLatex: F(f[i], tot), check: eq(`${f[i]}/${tot}`, textFrac(frac(f[i], tot))) }; },
  ],
  medium: [
    (rng) => { const f = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)]; const cum = f.map((_, i) => f.slice(0, i + 1).reduce((a, b) => a + b, 0)); return { ktca: "K", promptLatex: `Find the cumulative frequencies for the frequencies ${f.join(", ")}.`, answerLatex: cum.join(", \\ "), check: eq(f.join(" + "), `${cum[3]}`) }; },
    (rng) => { const min = rng.int(10, 40), k = rng.int(4, 8), w = rng.int(3, 10), max = min + k * w - rng.int(1, w - 1); return { ktca: "A", promptLatex: `Data range from ${min} to ${max}. You want ${k} classes of equal whole-number width. What width should you use?`, answerLatex: `${Math.ceil((max - min) / k)}`, check: ok(Math.ceil((max - min) / k) * k >= max - min, "range divided by classes, rounded up") }; },
  ],
  spicy: [
    ...pickFacts([
      ["When should you use a histogram instead of a bar graph?", "\\text{for numerical data grouped in intervals}"],
      ["Why do the bars of a histogram touch?", "\\text{the intervals are continuous}"],
      ["What does a frequency polygon join?", "\\text{the midpoints of the tops of the histogram bars}"],
    ], "T"),
  ],
});

export const d46 = lessonGen("mdm4u-d46", "K", {
  mild: [
    ...pickFacts([
      ["A distribution has a long tail to the right. What is its shape called?", "\\text{right-skewed (positively skewed)}"],
      ["A histogram has two peaks. What is its shape called?", "\\text{bimodal}"],
      ["All bars of a histogram are about the same height. What is its shape called?", "\\text{uniform}"],
      ["Household incomes usually have what shape of distribution?", "\\text{right-skewed}"],
    ]),
  ],
  medium: [
    (rng) => { const base = rng.int(5, 15), xs = [base, base + 1, base + 1, base + 2, base + 2, base + 3, base + rng.int(15, 30)]; const m = mean(xs), md = median(xs); return { ktca: "T", promptLatex: `Find the mean and median of ${xs.join(", ")}. What does this suggest about the shape?`, answerLatex: `${numTex(m)}, \\ ${md}; \\ \\text{mean > median: right-skewed}`, check: ok(m > md, "outlier pulls the mean up") }; },
  ],
  spicy: [
    ...pickFacts([
      ["How can changing the interval width of a histogram mislead?", "\\text{wide intervals hide detail; narrow ones exaggerate noise}"],
      ["A bar graph's vertical axis starts at 95. Why can this mislead?", "\\text{small differences look large}"],
    ], "C"),
  ],
});

// ------------------------------------------------------------------ Unit 7: two-variable data

export const d63 = lessonGen("mdm4u-d63", "A", {
  mild: [
    (rng) => { const a = rng.int(2, 9), b = rng.pick([2, 3]), x = rng.int(1, 4); return { ktca: "K", promptLatex: `An exponential model is $y = ${a}(${b})^x$. Predict $y$ when $x = ${x}$.`, answerLatex: `${a * b ** x}`, check: eq(`${a}*${b}^${x}`, `${a * b ** x}`) }; },
  ],
  medium: [
    (rng) => { const a = rng.int(1, 3), c = rng.int(1, 9), x = rng.int(2, 6), actual = a * x * x + c + rng.nonZero(-5, 5); return { ktca: "A", promptLatex: `A quadratic model is $y = ${a === 1 ? "" : a}x^2 + ${c}$. The actual value at $x = ${x}$ is ${actual}. Find the residual.`, answerLatex: `${actual - (a * x * x + c)}`, check: eq(`${actual} - (${a}*${x}^2 + ${c})`, `${actual - (a * x * x + c)}`) }; },
  ],
  spicy: [
    (rng) => { const r1 = rng.int(60, 85) / 100, r2 = rng.int(88, 99) / 100; return { ktca: "T", promptLatex: `A linear model has $r^2 = ${r1}$ and an exponential model has $r^2 = ${r2}$, with residuals scattered randomly. Which fits better, and why is predicting far outside the data risky?`, answerLatex: "\\text{exponential (higher } r^2\\text{); the pattern may not continue}", check: ok(r2 > r1, "higher r^2") }; },
  ],
});

export const d64 = lessonGen("mdm4u-d64", "K", {
  mild: [
    ...pickFacts([
      ["Ice cream sales and sunburns rise together. What type of relationship is this most likely?", "\\text{common cause (hot sunny weather)}"],
      ["The number of storks and births in a region are correlated. What type of relationship is this?", "\\text{accidental}"],
      ["Exercise increases fitness. What type of relationship is this?", "\\text{cause and effect}"],
      ["Hospitals have more sick people than other places. Does visiting a hospital cause illness?", "\\text{no: reverse cause and effect}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Students with tutors have lower marks. Suggest a reverse cause-and-effect explanation.", "\\text{students with low marks are more likely to get tutors}"],
      ["Towns with more police have more crime. Name a possible hidden variable.", "\\text{population size}"],
      ["What is a presumed relationship?", "\\text{a correlation that seems logical but has no direct cause}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["Describe how to test whether a correlation is cause and effect.", "\\text{a controlled experiment with random assignment}"],
      ["Two variables have $r = 0.92$. Explain why this alone does not show causation.", "\\text{a hidden variable or chance may cause both}"],
    ], "C"),
  ],
});

export const d65 = lessonGen("mdm4u-d65", "A", {
  mild: [
    (rng) => { const a = rng.int(10, 40), b = rng.int(10, 40); return { ktca: "K", promptLatex: `Of ${a + b} Grade 12 students, ${a} take the bus. What percent take the bus?`, answerLatex: `${pct(a, a + b)}\\%`, check: num(`${a}/${a + b}*100`, (100 * a) / (a + b), 0.06) }; },
  ],
  medium: [
    (rng) => { const t = [[rng.int(10, 40), rng.int(10, 40)], [rng.int(10, 40), rng.int(10, 40)]]; const row = t[0][0] + t[0][1]; return { ktca: "A", promptLatex: `In a two-way table, ${t[0][0]} juniors and ${t[1][0]} seniors prefer pizza, while ${t[0][1]} juniors and ${t[1][1]} seniors prefer pasta. What percent of juniors prefer pizza?`, answerLatex: `${pct(t[0][0], row)}\\%`, check: num(`${t[0][0]}/${row}*100`, (100 * t[0][0]) / row, 0.06) }; },
  ],
  spicy: [
    (rng) => { const a = rng.int(20, 40), b = rng.int(10, 30), c = rng.int(10, 30), d = rng.int(20, 40), pa = pct(a, a + b), pc = pct(c, c + d); return { ktca: "T", promptLatex: `Of ${a + b} students who play sports, ${a} have part-time jobs. Of ${c + d} who do not play sports, ${c} have jobs. Compare the conditional percentages. Is having a job related to playing sports?`, answerLatex: `${pa}\\% \\text{ vs } ${pc}\\%; \\ \\text{${Math.abs(pa - pc) < 5 ? "little difference" : "yes, there is a difference"}}`, check: ok(true, "compare row percentages") }; },
  ],
});

export const d66 = lessonGen("mdm4u-d66", "C", {
  mild: [
    ...pickFacts([
      ["Name three things to check when judging a statistic in the news.", "\\text{the source, the sample, and whether the claim follows}"],
      ["An ad says \"4 out of 5 people prefer our brand\". What question should you ask?", "\\text{how many people were asked, and who?}"],
      ["Why can a pictograph with taller and wider icons mislead?", "\\text{the area grows faster than the value}"],
    ]),
  ],
  medium: [
    (rng) => { const a = rng.int(2, 9) * 100, b = a + rng.int(1, 9) * 10; return { ktca: "A", promptLatex: `A headline says sales "soared" from ${a} to ${b}. Find the percent increase. Is "soared" fair?`, answerLatex: `${pct(b - a, a)}\\%; \\ \\text{${pct(b - a, a) < 10 ? "no: a small increase" : "it is a noticeable increase"}}`, check: num(`(${b} - ${a})/${a}*100`, ((b - a) / a) * 100, 0.06) }; },
  ],
  spicy: [
    ...pickFacts([
      ["A study funded by a soft-drink company finds sugar is harmless. Why be cautious?", "\\text{possible bias: conflict of interest}"],
      ["A graph shows crime over 2 years instead of 20. How might this mislead?", "\\text{a short window can hide the long-term trend}"],
    ], "T"),
  ],
});

export const e13 = lessonGen("mdm4u-e13", "T", {
  mild: [
    (rng) => { const m = rng.nonZero(-4, 5), c = rng.int(-5, 10), xs = [1, 2, 3, 4, 5], ys = xs.map((x) => m * x + c); return { ktca: "K", promptLatex: `Find $\\bar{x}$ and $\\bar{y}$ for the points ${xs.map((x, i) => `(${x}, ${ys[i]})`).join(", ")}.`, answerLatex: `3, \\ ${3 * m + c}`, check: eq(`(${ys.join(" + ")})/5`, `${3 * m + c}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.nonZero(-4, 5), c = rng.int(-5, 10), e = [1, -1, 0, -1, 1], xs = [1, 2, 3, 4, 5], ys = xs.map((x, i) => m * x + c + e[i]); return { ktca: "T", promptLatex: `Use $b = \\frac{\\sum (x - \\bar{x})(y - \\bar{y})}{\\sum (x - \\bar{x})^2}$ to find the least-squares line for ${xs.map((x, i) => `(${x}, ${ys[i]})`).join(", ")}.`, answerLatex: `y = ${formatLinear(m, c)}`, check: eq(`(${xs.map((x, i) => `(${x} - 3)*(${ys[i]} - ${3 * m + c})`).join(" + ")})/10`, `${m}`) }; },
  ],
  spicy: [
    (rng) => { const m = rng.pick([1, 2, -1, -2]), xs = [1, 2, 3, 4, 5], ys = xs.map((x) => m * x + 3); return { ktca: "T", promptLatex: `Find the correlation coefficient $r$ for the points ${xs.map((x, i) => `(${x}, ${ys[i]})`).join(", ")}.`, answerLatex: `r = ${m > 0 ? 1 : -1}`, check: ok(true, "perfectly linear data") }; },
    ...pickFacts([["In multiple regression, how many independent variables are used?", "\\text{two or more}"]], "K"),
  ],
});

// ------------------------------------------------------------------ Unit 8: culminating investigation and enrichment

export const d69 = lessonGen("mdm4u-d69", "C", {
  mild: [
    ...pickFacts([
      ["Is \"What is the best movie?\" a good investigation question? Why?", "\\text{no: it is opinion and not measurable}"],
      ["What is a hypothesis?", "\\text{a testable prediction about the answer to the question}"],
      ["Why should you check that data exist before choosing a question?", "\\text{without data the question cannot be answered}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Narrow the topic \"sports\" into a testable question.", "\\text{e.g. Is height related to points scored in the NBA?}"],
      ["Write a hypothesis for \"Does study time relate to marks?\"", "\\text{e.g. more study time is associated with higher marks}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["Give two features of a good statistical investigation question.", "\\text{measurable variables; data can be collected or found}"],
      ["Why is a question about a whole population often answered with a sample?", "\\text{a census is too costly or slow}"],
    ], "C"),
  ],
});

export const d70 = lessonGen("mdm4u-d70", "C", {
  mild: [
    ...pickFacts([
      ["Name the independent and dependent variables in \"Does sleep affect reaction time?\"", "\\text{independent: sleep; dependent: reaction time}"],
      ["List three parts of an investigation plan.", "\\text{question, data source, method of analysis (and timeline)}"],
      ["Name the independent and dependent variables in \"Does the number of hours worked affect marks?\"", "\\text{independent: hours worked; dependent: marks}"],
      ["Is data from Statistics Canada primary or secondary data for a student project?", "\\text{secondary}"],
      ["Is data you collect with your own survey primary or secondary data?", "\\text{primary}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Why should an investigation plan include a timeline?", "\\text{to finish collecting and analyzing data on time}"],
      ["Name one ethical issue to consider when collecting data from classmates.", "\\text{consent and privacy}"],
      ["Why should an investigation question be narrow and specific?", "\\text{so it can be answered with the data available}"],
      ["Which sampling method helps make a survey sample represent the population?", "\\text{a random sampling method, such as simple random sampling}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["A student plans to compare marks across schools using data from friends. Suggest a better data source.", "\\text{an official source such as the school board or EQAO}"],
      ["What should you do if your planned data source is not available?", "\\text{revise the question or find another reliable source}"],
      ["A plan asks \"Is social media bad?\" Rewrite it as a question that data can answer.", "\\text{e.g. \"How does daily social media time relate to hours of sleep?\"}"],
      ["A survey question reads \"Don't you agree that homework is too long?\" What is wrong with it, and how would you fix it?", "\\text{leading question; ask \"How long do you spend on homework each night?\"}"],
    ], "T"),
  ],
});

export const d71 = lessonGen("mdm4u-d71", "A", {
  mild: [
    ...pickFacts([
      ["Why should you record the source of every data set you use?", "\\text{so others can check it, and to credit the source}"],
      ["Name two ways to handle a missing value in a data set.", "\\text{remove the row, or note it and exclude it from that calculation}"],
    ]),
  ],
  medium: [
    (rng) => { const xs = Array.from({ length: 5 }, () => rng.int(10, 30)), sum = xs.reduce((a, b) => a + b, 0); return { ktca: "A", promptLatex: `A column has the values ${xs.join(", ")} and one blank cell. What is the mean of the values that are present?`, answerLatex: numTex(sum / 5), check: num(`(${xs.join(" + ")})/5`, sum / 5, 1e-9) }; },
  ],
  spicy: [
    ...pickFacts([
      ["A data set records the same person twice. What problem can this cause, and how do you fix it?", "\\text{it biases results; remove the duplicate}"],
      ["Why keep the raw data unchanged and clean a copy?", "\\text{so you can check or redo the cleaning}"],
    ], "T"),
  ],
});

export const d73 = lessonGen("mdm4u-d73", "A", {
  mild: [
    (rng) => { const m = rng.int(2, 9), c = rng.int(5, 40), x = rng.int(2, 15); return { ktca: "K", promptLatex: `The regression line is $y = ${m}x + ${c}$. Predict $y$ for $x = ${x}$.`, answerLatex: `${m * x + c}`, check: eq(`${m}*${x} + ${c}`, `${m * x + c}`) }; },
  ],
  medium: [
    (rng) => { const m = rng.int(2, 9), c = rng.int(5, 40), x = rng.int(2, 15), actual = m * x + c + rng.nonZero(-8, 8); return { ktca: "A", promptLatex: `The regression line is $y = ${m}x + ${c}$. At $x = ${x}$ the actual value is ${actual}. Find the residual.`, answerLatex: `${actual - m * x - c}`, check: eq(`${actual} - (${m}*${x} + ${c})`, `${actual - m * x - c}`) }; },
  ],
  spicy: [
    ...pickFacts([
      ["A residual plot shows a U-shaped pattern. What does this suggest?", "\\text{a linear model is not appropriate; try a curve}"],
      ["Hours of TV and marks have $r = -0.6$. Name a possible hidden variable.", "\\text{e.g. time spent on homework}"],
    ], "T"),
  ],
});

export const d74 = lessonGen("mdm4u-d74", "C", {
  mild: [
    ...pickFacts([
      ["Name one limitation that should be reported in an investigation's conclusion.", "\\text{e.g. small or biased sample, missing data}"],
      ["A study finds $r = 0.2$. How strong is the evidence of a linear relationship?", "\\text{weak}"],
      ["A study finds $r = -0.85$. Describe the linear relationship.", "\\text{strong negative}"],
      ["Name one way to present the results of an investigation clearly.", "\\text{e.g. a labelled graph with a short summary of the findings}"],
      ["What should the conclusion of an investigation answer?", "\\text{the original question}"],
    ]),
  ],
  medium: [
    ...pickFacts([
      ["Your conclusion says \"studying causes higher marks\" from survey data. How should it be reworded?", "\\text{studying is associated with higher marks}"],
      ["Give one next question a student might ask after finding a strong correlation.", "\\text{e.g. Does the relationship hold in another group?}"],
      ["A survey of 20 students found a strong correlation. Why should the conclusion be cautious?", "\\text{the sample is small and may not represent the population}"],
      ["Your data has one extreme outlier. What should your report say about it?", "\\text{report it, check if it is an error, and show results with and without it}"],
    ], "T"),
  ],
  spicy: [
    ...pickFacts([
      ["What makes evidence in a statistical study strong?", "\\text{large random sample, strong relationship, few limitations}"],
      ["Why should a conclusion answer the original question directly?", "\\text{so the investigation's purpose is met clearly}"],
      ["A study shows ice cream sales and drownings are correlated. Name a hidden variable and explain.", "\\text{hot weather increases both}"],
      ["Why might two studies of the same question reach different conclusions?", "\\text{different samples, methods or definitions of the variables}"],
    ], "C"),
  ],
});

const code = (lines: string[]) => lines.map((l) => `\`${l}\``).join(", then ");
export const e15 = lessonGen("mdm4u-e15", "A", {
  mild: [
    (rng) => { const xs = Array.from({ length: 4 }, () => rng.int(1, 20)); return { ktca: "K", promptLatex: `What does ${code([`data = [${xs.join(", ")}]`, "print(sum(data))"])} print?`, answerLatex: `${xs.reduce((a, b) => a + b, 0)}`, check: ok(true, "sum of the list") }; },
  ],
  medium: [
    (rng) => { const xs = Array.from({ length: 5 }, () => rng.int(1, 20)); const m = mean(xs); return { ktca: "K", promptLatex: `What does ${code([`data = [${xs.join(", ")}]`, "print(sum(data) / len(data))"])} print?`, answerLatex: numTex(m), check: num(`(${xs.join(" + ")})/5`, m, 1e-9) }; },
    (rng) => { const xs = Array.from({ length: 5 }, () => rng.int(1, 30)); return { ktca: "K", promptLatex: `What does ${code([`data = [${xs.join(", ")}]`, "print(max(data) - min(data))"])} print?`, answerLatex: `${Math.max(...xs) - Math.min(...xs)}`, check: ok(true, "range") }; },
  ],
  spicy: [
    ...pickFacts([
      ["A program simulates 1000 coin flips and counts heads. About how many heads should it print?", "\\text{about 500}"],
      ["Why might a simulation of 10 dice rolls give a mean far from 3.5?", "\\text{small samples vary a lot}"],
    ], "T"),
  ],
});

export const e16 = lessonGen("mdm4u-e16", "T", {
  mild: [
    (rng) => { const n = rng.int(2, 4); return { ktca: "K", promptLatex: `A die is rolled ${n} times. What is the probability of at least one six?`, answerLatex: F(6 ** n - 5 ** n, 6 ** n), check: eq(`1 - (5/6)^${n}`, textFrac(frac(6 ** n - 5 ** n, 6 ** n))) }; },
  ],
  medium: [
    (rng) => { const d = rng.int(1, 9), len = rng.pick([3, 4]); const total = 9 * 10 ** (len - 1), without = (d === 0 ? 9 : 8) * 9 ** (len - 1); return { ktca: "T", promptLatex: `How many ${len}-digit numbers contain at least one digit ${d}?`, answerLatex: `${total - without}`, check: eq(`${total} - 8*9^${len - 1}`, `${total - without}`) }; },
  ],
  spicy: [
    (rng) => { const b = rng.int(3, 6), g = rng.int(3, 6), k = 3; const all = C(b + g, k), none = C(b, k) + C(g, k); return { ktca: "T", promptLatex: `A team of ${k} is chosen from ${b} boys and ${g} girls. How many teams have at least one boy and at least one girl?`, answerLatex: `${all - none}`, check: eq(`${C(b, 2) * g} + ${b * C(g, 2)}`, `${all - none}`) }; },
  ],
});

const fibs = (n: number) => { let a = 1, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };
export const e17 = lessonGen("mdm4u-e17", "T", {
  mild: [
    (rng) => { const n = rng.int(4, 12); return { ktca: "K", promptLatex: `In how many ways can you climb ${n} stairs taking 1 or 2 steps at a time?`, answerLatex: `${fibs(n)}`, check: ok(fibs(n) === fibs(n - 1) + fibs(n - 2), "a_n = a_(n-1) + a_(n-2)") }; },
  ],
  medium: [
    (rng) => { const w = rng.int(1, 6) * 2, l = rng.int(1, 4); const E = frac(w - l * 5, 6); return { ktca: "A", promptLatex: `You roll a die. On a six you win \\$${w}; otherwise you lose \\$${l}. Find the expected value of the game in dollars.`, answerLatex: formatFraction(E.n, E.d), check: eq(`${w}/6 - 5*${l}/6`, textFrac(E)) }; },
  ],
  spicy: [
    (rng) => { const n = rng.int(4, 10); let a = 2, b = 3; for (let i = 3; i <= n; i++) [a, b] = [b, a + b]; const ans = n === 1 ? 2 : n === 2 ? 3 : b; return { ktca: "T", promptLatex: `How many strings of ${n} binary digits have no two ones next to each other?`, answerLatex: `${ans}`, check: ok(ans > 0, "recursion a_n = a_(n-1) + a_(n-2)") }; },
  ],
});

export const MDM4U_FILL = [e2, e3, e4, e5, e6, e7, e9, d38, d39, d40, d41, d42, d43, d44, e10, d45, d46, d63, d64, d65, d66, e13, d69, d70, d71, d73, d74, e15, e16, e17];
export type { Rng };
