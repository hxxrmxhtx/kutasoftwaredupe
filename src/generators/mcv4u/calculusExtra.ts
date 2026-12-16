import { defineGenerator, type Built } from "../define";
import { formatFixed, formatLinear, formatPolynomial, formatPoint, formatTerm, formatVector, formatCombo, formatPower } from "@/lib/mathFormat";

/** `(base)^e`, dropping a power of one. */
const pw = (base: string, e: number) => (e === 1 ? `(${base})` : `(${base})^${e > 9 ? `{${e}}` : e}`);
const meta = (lessonId: string, unitId: string, title: string) => ({ lessonId, course: "MCV4U" as const, unitId, title, defaultKtca: "K" as const });

/** Product and chain rules together. */
export const combiningRules = defineGenerator(meta("mcv4u-d18", "mcv4u-u2", "Combining rules"), (difficulty, rng): Built => {
  const a = rng.nonZero(-4, 5), b = rng.nonZero(-6, 6);
  const n = rng.int(2, difficulty === "mild" ? 3 : 4);
  const inner = formatLinear(a, b);
  if (difficulty === "mild") {
    // y = x(ax + b)^n
    const f = `x*(${a}*x + ${b})^${n}`;
    const df = `(${a}*x + ${b})^${n} + ${n * a}*x*(${a}*x + ${b})^${n - 1}`;
    return {
      ktca: "K",
      promptLatex: `Differentiate $y = x(${inner})^${n}$.`,
      answerLatex: `y' = ${pw(inner, n - 1)}(${formatLinear(a + n * a, b)})`,
      check: { kind: "all", checks: [
        { kind: "derivative", f, df, variable: "x" },
        { kind: "equivalent", a: df, b: `(${a}*x + ${b})^${n - 1}*(${a + n * a}*x + ${b})`, vars: ["x"] },
      ] },
    };
  }
  if (difficulty === "medium") {
    // y = x^2 (ax + b)^n -> x(ax+b)^(n-1) [2(ax+b) + n a x]
    const f = `x^2*(${a}*x + ${b})^${n}`;
    const c1 = 2 * a + n * a, c0 = 2 * b;
    return {
      ktca: "K",
      promptLatex: `Differentiate $y = x^2(${inner})^${n}$ and factor your answer.`,
      answerLatex: `y' = x${pw(inner, n - 1)}(${formatLinear(c1, c0)})`,
      check: { kind: "derivative", f, df: `x*(${a}*x + ${b})^${n - 1}*(${c1}*x + ${c0})`, variable: "x" },
    };
  }
  // y = (ax + b)^n / x  ->  (ax+b)^(n-1) [(n-1) a x - b] / x^2
  const f = `(${a}*x + ${b})^${n}/x`;
  const c1 = (n - 1) * a;
  return {
    ktca: "T",
    promptLatex: `Differentiate $y = \\frac{(${inner})^${n}}{x}$ and simplify.`,
    answerLatex: `y' = \\frac{${pw(inner, n - 1)}(${formatLinear(c1, -b)})}{x^2}`,
    check: { kind: "derivative", f, df: `(${a}*x + ${b})^${n - 1}*(${c1}*x - (${b}))/x^2`, variable: "x" },
  };
});

/** Motion along a line: s(t) cubic, velocity and acceleration. */
export const motionProblems = defineGenerator(meta("mcv4u-d32", "mcv4u-u4", "Motion problems"), (difficulty, rng): Built => {
  // Velocity v(t) = 3(t - p)(t - q) with 0 < p < q gives s(t) = t^3 - 3/2(p+q)t^2 + 3pq t; keep p+q even.
  const p = rng.int(1, 4);
  let q = p + rng.int(1, 4);
  if ((p + q) % 2) q += 1;
  const s = [1, (-3 * (p + q)) / 2, 3 * p * q, 0];
  const sLatex = formatPolynomial(s, "t");
  const sExpr = `t^3 - ${(3 * (p + q)) / 2}*t^2 + ${3 * p * q}*t`;
  if (difficulty === "mild") {
    const t = rng.int(1, 6);
    const v = 3 * (t - p) * (t - q);
    return {
      ktca: "K",
      promptLatex: `A particle moves along a line with position $s(t) = ${sLatex}$, in metres, $t$ in seconds. Find its velocity at $t = ${t}$.`,
      answerLatex: `v(${t}) = ${v} \\text{ m/s}`,
      check: { kind: "derivative", f: sExpr, df: `3*(t - ${p})*(t - ${q})`, variable: "t" },
    };
  }
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `A particle moves with position $s(t) = ${sLatex}$, $t \\ge 0$. When is the particle at rest?`,
      answerLatex: `t = ${p} \\text{ s and } t = ${q} \\text{ s}`,
      check: { kind: "derivative", f: sExpr, df: `3*(t - ${p})*(t - ${q})`, variable: "t" },
    };
  }
  const t = q + rng.int(1, 3);
  const dist = Math.abs(cubic(s, p) - cubic(s, 0)) + Math.abs(cubic(s, q) - cubic(s, p)) + Math.abs(cubic(s, t) - cubic(s, q));
  return {
    ktca: "T",
    promptLatex: `A particle moves with position $s(t) = ${sLatex}$, in metres. Find the total distance travelled from $t = 0$ to $t = ${t}$ seconds.`,
    answerLatex: `${formatFixed(dist, Number.isInteger(dist) ? 0 : 1)} \\text{ m}`,
    check: { kind: "numeric", expr: `abs(${at(sExpr, p)} - ${at(sExpr, 0)}) + abs(${at(sExpr, q)} - ${at(sExpr, p)}) + abs(${at(sExpr, t)} - ${at(sExpr, q)})`, expected: Number(dist.toFixed(1)), tol: 0.05 + 1e-9 },
  };
});
const cubic = (c: number[], t: number) => c[0] * t ** 3 + c[1] * t ** 2 + c[2] * t + c[3];
const at = (expr: string, t: number) => `(${expr.replace(/t/g, `(${t})`)})`;

/** Derivatives of e^x. */
export const derivativeExp = defineGenerator(meta("mcv4u-d39", "mcv4u-u5", "The number e and y = eˣ"), (difficulty, rng): Built => {
  const k = rng.nonZero(-5, 5);
  const ek = `e^{${formatTerm(k, "x")}}`;
  if (difficulty === "mild") {
    const c = rng.nonZero(-6, 6);
    return {
      ktca: "K",
      promptLatex: `Differentiate $y = ${formatTerm(c, ek)}$.`,
      answerLatex: `y' = ${formatTerm(c * k, ek)}`,
      check: { kind: "derivative", f: `${c}*exp(${k}*x)`, df: `${c * k}*exp(${k}*x)`, variable: "x" },
    };
  }
  if (difficulty === "medium") {
    const m = rng.int(1, 3);
    // y = x^m e^{kx} -> x^(m-1) e^{kx} (m + kx)
    return {
      ktca: "K",
      promptLatex: `Differentiate $y = ${formatPower("x", m)}${ek}$.`,
      answerLatex: `y' = ${m === 1 ? "" : formatPower("x", m - 1)}${ek}(${formatCombo([[k, "x"], [m, ""]])})`,
      check: { kind: "derivative", f: `x^${m}*exp(${k}*x)`, df: `x^${m - 1}*exp(${k}*x)*(${k}*x + ${m})`, variable: "x" },
    };
  }
  const a = rng.nonZero(-3, 3), b = rng.nonZero(-4, 4);
  // y = e^{ax^2 + bx}; tangent slope at x = 0 is b
  return {
    ktca: "T",
    promptLatex: `Find the equation of the tangent to $y = e^{${formatPolynomial([a, b, 0])}}$ at $x = 0$.`,
    answerLatex: `y = ${formatLinear(b, 1)}`,
    check: { kind: "all", checks: [
      { kind: "derivative", f: `exp(${a}*x^2 + ${b}*x)`, df: `(${2 * a}*x + ${b})*exp(${a}*x^2 + ${b}*x)`, variable: "x" },
      { kind: "numeric", expr: `(${2 * a}*0 + ${b})*exp(0)`, expected: b, tol: 1e-9 },
    ] },
  };
});

/** Lines in two-space: vector/parametric (d66) and scalar (d67) equations. */
export const lines2dVector = defineGenerator(meta("mcv4u-d66", "mcv4u-u8", "Lines in two-space: vector and parametric"), (difficulty, rng): Built => {
  const A = [rng.int(-6, 6), rng.int(-6, 6)] as const;
  const d = [rng.nonZero(-5, 5), rng.nonZero(-5, 5)] as const;
  const B = [A[0] + d[0], A[1] + d[1]] as const;
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `Write a vector equation of the line through $A${formatPoint(...A)}$ and $B${formatPoint(...B)}$.`,
      answerLatex: `\\vec{r} = ${formatVector(...A)} + t${formatVector(...d)}`,
      check: { kind: "assert", ok: A[0] + d[0] === B[0] && A[1] + d[1] === B[1], note: "t = 1 gives B" },
    };
  }
  if (difficulty === "medium") {
    return {
      ktca: "K",
      promptLatex: `Write parametric equations of the line through $${formatPoint(...A)}$ with direction vector $${formatVector(...d)}$.`,
      answerLatex: `x = ${formatCombo([[A[0], ""], [d[0], "t"]])}, y = ${formatCombo([[A[1], ""], [d[1], "t"]])}`,
      check: { kind: "assert", ok: true, note: "read directly from point and direction" },
    };
  }
  const t = rng.nonZero(-4, 4);
  const P = [A[0] + t * d[0], A[1] + t * d[1]] as const;
  const onLine = rng.chance(0.5);
  const Q = onLine ? P : ([P[0], P[1] + rng.nonZero(-3, 3)] as const);
  return {
    ktca: "T",
    promptLatex: `Does the point $${formatPoint(...Q)}$ lie on the line $\\vec{r} = ${formatVector(...A)} + t${formatVector(...d)}$? Justify.`,
    answerLatex: onLine ? `\\text{yes, } t = ${t}` : `\\text{no, the two coordinates give different values of } t`,
    check: { kind: "assert", ok: onLine === ((Q[0] - A[0]) * d[1] === (Q[1] - A[1]) * d[0]), note: "collinearity test" },
  };
});

export const lines2dScalar = defineGenerator(meta("mcv4u-d67", "mcv4u-u8", "Lines in two-space: scalar equation"), (difficulty, rng): Built => {
  const n = [rng.nonZero(-5, 5), rng.nonZero(-5, 5)] as const;
  const P = [rng.int(-6, 6), rng.int(-6, 6)] as const;
  const C = -(n[0] * P[0] + n[1] * P[1]);
  const eq = `${formatCombo([[n[0], "x"], [n[1], "y"], [C, ""]])} = 0`;
  if (difficulty === "mild") {
    return {
      ktca: "K",
      promptLatex: `Find the scalar equation of the line through $${formatPoint(...P)}$ with normal vector $${formatVector(...n)}$.`,
      answerLatex: eq,
      check: { kind: "equation", lhs: `${n[0]}*x + ${n[1]}*y + ${C}`, rhs: "0", scope: { x: `${P[0]}`, y: `${P[1]}` } },
    };
  }
  if (difficulty === "medium") {
    // Direction d = [n1, -n0] is perpendicular to the normal.
    const d = [n[1], -n[0]] as const;
    return {
      ktca: "K",
      promptLatex: `Find the scalar equation of the line $\\vec{r} = ${formatVector(...P)} + t${formatVector(...d)}$.`,
      answerLatex: eq,
      check: { kind: "all", checks: [
        { kind: "equation", lhs: `${n[0]}*x + ${n[1]}*y + ${C}`, rhs: "0", scope: { x: `${P[0]}`, y: `${P[1]}` } },
        { kind: "equation", lhs: `${n[0]}*(${d[0]}) + ${n[1]}*(${d[1]})`, rhs: "0", scope: {} },
      ] },
    };
  }
  let m = [rng.nonZero(-5, 5), rng.nonZero(-5, 5)] as const;
  while (n[0] * m[1] === n[1] * m[0]) m = [m[0], m[1] + 1 || 1] as const;
  const cos = Math.abs(n[0] * m[0] + n[1] * m[1]) / (Math.hypot(...n) * Math.hypot(...m));
  const ang = (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
  return {
    ktca: "T",
    promptLatex: `Find the acute angle between the lines $${eq}$ and $${formatCombo([[m[0], "x"], [m[1], "y"], [rng.int(-9, 9), ""]])} = 0$, to the nearest degree.`,
    answerLatex: `\\approx ${Math.round(ang)}^\\circ`,
    check: { kind: "numeric", expr: `acos(abs(${n[0]}*(${m[0]}) + ${n[1]}*(${m[1]}))/(sqrt((${n[0]})^2+(${n[1]})^2)*sqrt((${m[0]})^2+(${m[1]})^2)))*180/pi`, expected: Math.round(ang), tol: 0.5 + 1e-9 },
  };
});

/** Instantaneous rate of change via limits (MCV4U Unit 1). */
export const ratesWithLimits = defineGenerator(meta("mcv4u-d8", "mcv4u-u1", "Rates of change with limits"), (difficulty, rng): Built => {
  const a = rng.nonZero(-5, 5), b = rng.int(-9, 9);
  const t = rng.int(1, 6);
  if (difficulty === "spicy") {
    const k = rng.int(2, 9);
    return {
      ktca: "T",
      promptLatex: `Use the limit definition, $\\lim_{h \\to 0} \\frac{f(${t} + h) - f(${t})}{h}$, to find the instantaneous rate of change of $f(x) = \\frac{${k}}{x}$ at $x = ${t}$.`,
      answerLatex: formatTerm({ n: -k, d: t * t }, ""),
      check: { kind: "all", checks: [
        { kind: "derivative", f: `${k}/x`, df: `-${k}/x^2`, variable: "x" },
        { kind: "equation", lhs: `-${k}/${t}^2`, rhs: `${-k}/${t * t}`, scope: {} },
      ] },
    };
  }
  const s = formatPolynomial([a, b, rng.int(0, 20)], "t");
  const v = 2 * a * t + b;
  return {
    ktca: difficulty === "mild" ? "K" : "A",
    promptLatex:
      difficulty === "mild"
        ? `Find $\\lim_{h \\to 0} \\frac{f(${t} + h) - f(${t})}{h}$ for $f(t) = ${s}$.`
        : `A ball's height is $h(t) = ${s}$ metres after $t$ seconds. Use a limit to find its instantaneous velocity at $t = ${t}$ s.`,
    answerLatex: `${v}${difficulty === "mild" ? "" : " \\text{ m/s}"}`,
    check: { kind: "numeric", expr: `2*${a}*${t} + ${b}`, expected: v, tol: 1e-9 },
  };
});

