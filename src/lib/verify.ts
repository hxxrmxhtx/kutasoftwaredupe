/**
 * mathjs-backed verification of generator Checks. Used by tests and
 * `npm run verify` only (never imported by client components).
 */
import { all, create, type MathJsInstance } from "mathjs";
import type { Check } from "@/generators/define";

const exact: MathJsInstance = create(all, { number: "Fraction" });
const float: MathJsInstance = create(all, {});

function toScope(scope: Record<string, string>, m: MathJsInstance) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(scope)) out[k] = m.evaluate(v);
  return out;
}

function exactEqual(lhs: string, rhs: string, scope: Record<string, string>): boolean {
  try {
    const s = toScope(scope, exact);
    const a = exact.evaluate(lhs, { ...s });
    const b = exact.evaluate(rhs, { ...s });
    return exact.equal(a, b) === true;
  } catch {
    // Expressions with roots/trig can't stay rational; fall back to floating point.
    const s = toScope(scope, float);
    const a = float.evaluate(lhs, { ...s });
    const b = float.evaluate(rhs, { ...s });
    const diff = Number(float.abs(float.subtract(a, b)));
    const size = Math.max(1, Number(float.abs(a)), Number(float.abs(b)));
    return diff < 1e-9 * size;
  }
}

const SAMPLE_POINTS = ["2/3", "-5/7", "3", "11/4", "-2", "7/5", "13/3", "-9/8"];

/** Is `expr` defined (finite) at this point? Points at poles / outside the domain are skipped. */
function definedAt(expr: string, scope: Record<string, string>): boolean {
  try {
    const v = float.evaluate(expr, toScope(scope, float));
    return typeof v === "number" ? Number.isFinite(v) : Number.isFinite(Number(float.abs(v)));
  } catch {
    return false;
  }
}

function equivalent(a: string, b: string, vars: string[]): boolean {
  let tested = 0;
  for (let i = 0; i < SAMPLE_POINTS.length; i++) {
    const scope: Record<string, string> = {};
    vars.forEach((v, j) => (scope[v] = SAMPLE_POINTS[(i + j * 3) % SAMPLE_POINTS.length].replace("-", "")));
    if (!definedAt(a, scope) || !definedAt(b, scope)) continue;
    if (!exactEqual(a, b, scope)) return false;
    tested++;
  }
  return tested >= 5;
}

export function runCheck(check: Check): { ok: boolean; reason?: string } {
  switch (check.kind) {
    case "equation":
      return exactEqual(check.lhs, check.rhs, check.scope)
        ? { ok: true }
        : { ok: false, reason: `${check.lhs} != ${check.rhs} at ${JSON.stringify(check.scope)}` };
    case "equivalent":
      return equivalent(check.a, check.b, check.vars)
        ? { ok: true }
        : { ok: false, reason: `${check.a} !~ ${check.b}` };
    case "derivative": {
      const d = float.derivative(check.f, check.variable).toString();
      return equivalent(d, check.df, [check.variable])
        ? { ok: true }
        : { ok: false, reason: `d/d${check.variable}(${check.f}) = ${d}, not ${check.df}` };
    }
    case "numeric": {
      const v = float.evaluate(check.expr) as number;
      return Math.abs(v - check.expected) <= check.tol
        ? { ok: true }
        : { ok: false, reason: `${check.expr} = ${v}, expected ${check.expected}` };
    }
    case "assert":
      return check.ok ? { ok: true } : { ok: false, reason: check.note };
    case "all": {
      for (const c of check.checks) {
        const r = runCheck(c);
        if (!r.ok) return r;
      }
      return { ok: true };
    }
  }
}
