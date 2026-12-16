import { evaluate } from "mathjs";
import { splitMath } from "../../src/lib/renderMath";

/**
 * Best-effort automatic answer checking for ingested items. When a prompt holds a
 * single equation in one variable and the answer gives that variable a value, the
 * value is substituted back with mathjs. Returns null when the item is not in a
 * checkable shape (it then stays "unchecked" for human review).
 */

/** Convert simple LaTeX to a mathjs expression string. Throws on anything unexpected. */
export function latexToMathjs(tex: string): string {
  let s = tex
    .replace(/\\text\{[^{}]*\}/g, "")
    .replace(/\\left|\\right/g, "")
    .replace(/\\cdot|\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\pi/g, "pi")
    .replace(/\\(sin|cos|tan|ln|log)/g, "$1")
    .replace(/\\[ ,;!]/g, " ")
    .replace(/−/g, "-");
  // \frac{a}{b} and \sqrt (innermost first).
  for (let i = 0; i < 20 && /\\frac|\\sqrt/.test(s); i++) {
    s = s
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))")
      .replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, "nthRoot(($2),($1))")
      .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)");
  }
  s = s.replace(/\^\{([^{}]*)\}/g, "^($1)").replace(/[{}]/g, (b) => (b === "{" ? "(" : ")"));
  if (/\\/.test(s)) throw new Error(`unconvertible LaTeX: ${tex}`);
  // Implicit multiplication before "(" except after function names.
  s = s.replace(/([0-9a-zA-Z)])\s*\(/g, (m, a: string, offset: number, all: string) => {
    const before = all.slice(Math.max(0, offset - 6), offset + 1);
    return /(sqrt|nthRoot|sin|cos|tan|log|ln)$/.test(before) ? m : `${a}*(`;
  });
  return s;
}

export function tryAutoVerify(prompt: string, answer: string): boolean | null {
  const ans = answer.match(/^\s*([a-z])\s*=\s*([-0-9./\\{}a-z()^]+)\s*$/i);
  if (!ans) return null;
  const variable = ans[1];
  // Only "solve"-style prompts: elsewhere "x = -3" may name a line, not a root.
  const words = splitMath(prompt).filter((s) => s.type === "text").map((s) => s.value).join(" ");
  if (!/\b(solve|find the value|value of)\b/i.test(words)) return null;
  if (/\b(line|parallel|perpendicular|asymptote|axis)\b/i.test(words)) return null;
  const eqs = splitMath(prompt).filter((s) => s.type !== "text" && (s.value.match(/=/g) ?? []).length === 1);
  if (eqs.length !== 1) return null;
  const eq = eqs[0].value;
  const vars = new Set((latexToMathjsSafe(eq) ?? "").match(/(?<![a-zA-Z])[a-z](?![a-zA-Z])/gi) ?? []);
  vars.delete("e");
  if (vars.size !== 1 || !vars.has(variable)) return null;
  try {
    const [lhs, rhs] = eq.split("=");
    const value = evaluate(latexToMathjs(ans[2])) as number;
    const l = evaluate(latexToMathjs(lhs), { [variable]: value }) as number;
    const r = evaluate(latexToMathjs(rhs), { [variable]: value }) as number;
    if (typeof l !== "number" || typeof r !== "number" || !Number.isFinite(l) || !Number.isFinite(r)) return null;
    return Math.abs(l - r) <= 1e-6 * Math.max(1, Math.abs(l), Math.abs(r));
  } catch {
    return null;
  }
}

function latexToMathjsSafe(tex: string): string | null {
  try {
    return latexToMathjs(tex).replace(/\b(sqrt|nthRoot|sin|cos|tan|log|ln|pi)\b/g, " ");
  } catch {
    return null;
  }
}
