import { defineGenerator, type Built } from "../define";
import { formatFixed } from "@/lib/mathFormat";
import type { Rng } from "@/lib/rng";

const RAD = Math.PI / 180;
const U = "mpm2d-u7";
const meta = (lessonId: string, title: string) => ({ lessonId, course: "MPM2D" as const, unitId: U, title, defaultKtca: "K" as const });
const r1 = (x: number) => Number(x.toFixed(1));
const TENTH = 0.05 + 1e-9;
const DEG = 0.5 + 1e-9;

/** An acute triangle's three angles (whole degrees, each 35-85). */
function acuteAngles(rng: Rng): [number, number, number] {
  for (;;) {
    const A = rng.int(35, 85), B = rng.int(35, 85), C = 180 - A - B;
    if (C >= 35 && C <= 85) return [A, B, C];
  }
}

/** Sine law: find a side (mild), an angle (medium), or two parts of the triangle (spicy). */
export const sineLaw = defineGenerator(meta("mpm2d-d71", "Using the sine law"), (difficulty, rng): Built => {
  const [A, B, C] = acuteAngles(rng);
  const a = rng.int(6, 40);
  if (difficulty === "mild") {
    const b = (a * Math.sin(B * RAD)) / Math.sin(A * RAD);
    return {
      ktca: "K",
      promptLatex: `In $\\triangle ABC$, $\\angle A = ${A}^\\circ$, $\\angle B = ${B}^\\circ$ and $a = ${a}$ cm. Find $b$ to the nearest tenth.`,
      answerLatex: `b \\approx ${formatFixed(b, 1)} \\text{ cm}`,
      check: { kind: "numeric", expr: `${a}*sin(${B} deg)/sin(${A} deg)`, expected: r1(b), tol: TENTH },
    };
  }
  if (difficulty === "medium") {
    // Give the angle opposite the longer side so the answer is unique (B < A).
    const big = Math.max(A, B), small = Math.min(A, B);
    const sideBig = a;
    const sideSmall = Math.round((sideBig * Math.sin(small * RAD)) / Math.sin(big * RAD) * 10) / 10;
    const ang = Math.asin((sideSmall * Math.sin(big * RAD)) / sideBig) / RAD;
    return {
      ktca: "K",
      promptLatex: `In $\\triangle ABC$, $\\angle A = ${big}^\\circ$, $a = ${sideBig}$ m and $b = ${sideSmall}$ m. Find $\\angle B$ to the nearest degree.`,
      answerLatex: `\\angle B \\approx ${Math.round(ang)}^\\circ`,
      check: { kind: "numeric", expr: `asin(${sideSmall}*sin(${big} deg)/${sideBig})/(pi/180)`, expected: Math.round(ang), tol: DEG },
    };
  }
  const c = (a * Math.sin(C * RAD)) / Math.sin(A * RAD);
  return {
    ktca: "T",
    promptLatex: `In $\\triangle ABC$, $\\angle A = ${A}^\\circ$, $\\angle B = ${B}^\\circ$ and $a = ${a}$ cm. Find $\\angle C$ and side $c$ (to the nearest tenth).`,
    answerLatex: `\\angle C = ${C}^\\circ, c \\approx ${formatFixed(c, 1)} \\text{ cm}`,
    check: { kind: "all", checks: [
      { kind: "equation", lhs: `180 - ${A} - ${B}`, rhs: `${C}`, scope: {} },
      { kind: "numeric", expr: `${a}*sin((180-${A}-${B}) deg)/sin(${A} deg)`, expected: r1(c), tol: TENTH },
    ] },
  };
});

/** Cosine law for a side (SAS). */
export const cosineLawSide = defineGenerator(meta("mpm2d-d72", "Developing the cosine law"), (difficulty, rng): Built => {
  const b = rng.int(5, 30), c = rng.int(5, 30);
  const A = difficulty === "mild" ? rng.int(30, 85) : rng.int(40, 89);
  const a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * RAD));
  const expr = `sqrt(${b}^2 + ${c}^2 - 2*${b}*${c}*cos(${A} deg))`;
  if (difficulty === "spicy") {
    return {
      ktca: "A",
      promptLatex: `Two hikers leave the same camp. One walks ${b} km and the other walks ${c} km, along paths that make an angle of $${A}^\\circ$. How far apart are they, to the nearest tenth of a kilometre?`,
      answerLatex: `\\approx ${formatFixed(a, 1)} \\text{ km}`,
      check: { kind: "numeric", expr, expected: r1(a), tol: TENTH },
    };
  }
  return {
    ktca: "K",
    promptLatex: `In $\\triangle ABC$, $b = ${b}$ cm, $c = ${c}$ cm and $\\angle A = ${A}^\\circ$. Find $a$ to the nearest tenth.`,
    answerLatex: `a \\approx ${formatFixed(a, 1)} \\text{ cm}`,
    check: { kind: "numeric", expr, expected: r1(a), tol: TENTH },
  };
});

/** Cosine law for an angle (SSS), acute triangles only. */
export const cosineLawAngle = defineGenerator(meta("mpm2d-d73", "Cosine law for angles"), (difficulty, rng): Built => {
  for (;;) {
    const a = rng.int(5, 25), b = rng.int(5, 25), c = rng.int(5, 25);
    const s = [a, b, c].sort((x, y) => x - y);
    if (s[0] + s[1] <= s[2] || s[0] ** 2 + s[1] ** 2 <= s[2] ** 2) continue; // acute only
    const A = Math.acos((b * b + c * c - a * a) / (2 * b * c)) / RAD;
    const expr = `acos((${b}^2 + ${c}^2 - ${a}^2)/(2*${b}*${c}))/(pi/180)`;
    if (difficulty === "spicy") {
      const largest = Math.acos((s[0] ** 2 + s[1] ** 2 - s[2] ** 2) / (2 * s[0] * s[1])) / RAD;
      return {
        ktca: "T",
        promptLatex: `A triangular garden has sides ${a} m, ${b} m and ${c} m. Find its largest angle, to the nearest degree.`,
        answerLatex: `\\approx ${Math.round(largest)}^\\circ`,
        check: { kind: "numeric", expr: `acos((${s[0]}^2 + ${s[1]}^2 - ${s[2]}^2)/(2*${s[0]}*${s[1]}))/(pi/180)`, expected: Math.round(largest), tol: DEG },
      };
    }
    if (difficulty === "mild" && a !== s[2] && a !== s[0]) continue;
    return {
      ktca: "K",
      promptLatex: `In $\\triangle ABC$, $a = ${a}$ cm, $b = ${b}$ cm and $c = ${c}$ cm. Find $\\angle A$ to the nearest degree.`,
      answerLatex: `\\angle A \\approx ${Math.round(A)}^\\circ`,
      check: { kind: "numeric", expr, expected: Math.round(A), tol: DEG },
    };
  }
});

/** Acute-triangle applications: lighthouse/ship sightings and towers (sine or cosine law). */
export const trigLawApplications = defineGenerator(meta("mpm2d-d75", "Acute triangle applications"), (difficulty, rng): Built => {
  const [A, B, C] = acuteAngles(rng);
  if (difficulty === "mild") {
    const d = rng.int(2, 15) * 100;
    const x = (d * Math.sin(B * RAD)) / Math.sin(C * RAD);
    return {
      ktca: "A",
      promptLatex: `Two lookouts, $A$ and $B$, are ${d} m apart on a straight shore. A boat $C$ is sighted with $\\angle CAB = ${A}^\\circ$ and $\\angle CBA = ${B}^\\circ$. How far is the boat from lookout $A$, to the nearest metre?`,
      answerLatex: `\\approx ${Math.round(x)} \\text{ m}`,
      check: { kind: "numeric", expr: `${d}*sin(${B} deg)/sin((180-${A}-${B}) deg)`, expected: Math.round(x), tol: DEG },
    };
  }
  const p = rng.int(8, 30), q = rng.int(8, 30);
  const ang = rng.int(40, 85);
  const dist = Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(ang * RAD));
  if (difficulty === "medium") {
    return {
      ktca: "A",
      promptLatex: `Two ships leave port at the same time. One sails ${p} km and the other ${q} km, on courses $${ang}^\\circ$ apart. How far apart are the ships, to the nearest tenth of a kilometre?`,
      answerLatex: `\\approx ${formatFixed(dist, 1)} \\text{ km}`,
      check: { kind: "numeric", expr: `sqrt(${p}^2 + ${q}^2 - 2*${p}*${q}*cos(${ang} deg))`, expected: r1(dist), tol: TENTH },
    };
  }
  // Spicy: two-step. Distance first (cosine law), then an angle (sine law).
  const back = Math.acos((p * p + dist * dist - q * q) / (2 * p * dist)) / RAD;
  const d1 = r1(dist);
  return {
    ktca: "T",
    promptLatex: `From a dock $D$, a kayak travels ${p} km to buoy $P$ and a canoe travels ${q} km to buoy $Q$, where $\\angle PDQ = ${ang}^\\circ$. Find $PQ$ to the nearest tenth of a kilometre, then $\\angle DPQ$ to the nearest degree.`,
    answerLatex: `PQ \\approx ${formatFixed(dist, 1)} \\text{ km}, \\angle DPQ \\approx ${Math.round(back)}^\\circ`,
    check: { kind: "all", checks: [
      { kind: "numeric", expr: `sqrt(${p}^2 + ${q}^2 - 2*${p}*${q}*cos(${ang} deg))`, expected: d1, tol: TENTH },
      { kind: "numeric", expr: `acos((${p}^2 + (${p}^2 + ${q}^2 - 2*${p}*${q}*cos(${ang} deg)) - ${q}^2)/(2*${p}*sqrt(${p}^2 + ${q}^2 - 2*${p}*${q}*cos(${ang} deg))))/(pi/180)`, expected: Math.round(back), tol: DEG },
    ] },
  };
});
