import katex from "katex";
import { createHash } from "node:crypto";
import { splitMath } from "../../src/lib/renderMath";

/**
 * LaTeX commands that render in KaTeX AND convert to native Word equations via
 * @m2d/math (directly or through toDocxSafeLatex). Anything else is either
 * rewritten here or causes the item to be rejected.
 */
export const ALLOWED_COMMANDS = new Set([
  "frac", "sqrt", "cdot", "times", "div", "pm", "mp", "leq", "geq", "neq", "approx", "le", "ge", "ne", "infty", "to", "implies",
  "pi", "theta", "alpha", "beta", "gamma", "delta", "Delta", "lambda", "mu", "sigma", "Sigma", "omega", "phi", "rho", "in", "cup", "cap",
  "sin", "cos", "tan", "sec", "csc", "cot", "log", "ln", "lim", "exp", "max", "min",
  "text", "circ", "angle", "triangle", "parallel", "sim", "vec", "hat", "overline", "bar",
  "left", "right", "{", "}", "%", "$", "#", "&", " ", "ldots", "cdots", "dots", "quad", "qquad", ",", ";", "!", "binom", "dfrac", "tfrac",
  "Rightarrow", "rightarrow", "mid", "lbrace", "rbrace",
]);

/** Light rewrites applied to stored LaTeX so it stays clean in both KaTeX and Word. */
export function normalizeLatex(latex: string): string {
  return latex
    .replace(/[−–]/g, "-")
    .replace(/\\(?:displaystyle|textstyle|limits|nolimits)(?![a-zA-Z])\s*/g, "")
    .replace(/\\(?:mathrm|mathit|mathbf|operatorname)\{([^{}]*)\}/g, (_m, t: string) => (/^(sin|cos|tan|log|ln)$/.test(t) ? `\\${t}` : t))
    .replace(/\\dfrac|\\tfrac/g, "\\frac")
    .replace(/\\(?:quad|qquad)(?![a-zA-Z])/g, "\\ ")
    .replace(/\\[,;!:]/g, " ")
    .replace(/\\Rightarrow(?![a-zA-Z])/g, "\\implies")
    .replace(/\\rightarrow(?![a-zA-Z])/g, "\\to")
    .replace(/\\[lr]vert(?![a-zA-Z])\s*/g, "|")
    .replace(/\\gt(?![a-zA-Z])/g, ">")
    .replace(/\\lt(?![a-zA-Z])/g, "<")
    .replace(/\\mbox\{/g, "\\text{")
    .replace(/\\(?:Big|big|Bigg|bigg)[lr]?(?![a-zA-Z])\s*/g, "")
    .replace(/\\text\{\s*(log|ln|sin|cos|tan)\s*\}/g, "\\$1 ")
    .replace(/\\text\{\s*(-?[\d.,]+)\s*\}/g, "$1")
    .replace(/[\u2329\u27e8\u3008]/g, "[").replace(/[\u232a\u27e9\u3009]/g, "]")
    .replace(/\\langle\s*/g, "[").replace(/\s*\\rangle/g, "]")
    .replace(/\{\s*\\(log|ln)\s*\}/g, "\\$1")
    // Only a lone negative numerator moves out: \frac{-6+6}{12} is not -\frac{6+6}{12}.
    .replace(/\\frac\{-([^{}+-]+)\}\{([^{}]+)\}/g, "-\\frac{$1}{$2}")
    .replace(/\\lbrace/g, "\\{")
    .replace(/\\rbrace/g, "\\}")
    // An unmatched opening brace of a system ("\{x+y=3,\ x-y=1") renders badly: drop it.
    .replace(/^\\\{\s*(?!.*\\\})/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function unsupportedCommands(latex: string): string[] {
  const bad = new Set<string>();
  for (const m of latex.matchAll(/\\([a-zA-Z]+|.)/g)) {
    if (!ALLOWED_COMMANDS.has(m[1])) bad.add(`\\${m[1]}`);
  }
  if (/\\begin\{/.test(latex)) bad.add("\\begin");
  return [...bad];
}

export function katexError(latex: string): string | null {
  try {
    katex.renderToString(latex, { throwOnError: true, strict: "ignore" });
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Normalize every math span of a Markdown + LaTeX prompt; report problems. */
export function checkPrompt(prompt: string): { text: string; problems: string[] } {
  const problems: string[] = [];
  const text = splitMath(prompt)
    .map((seg) => {
      if (seg.type === "text") return seg.value.replace(/\$/g, "\\$");
      const tex = normalizeLatex(seg.value);
      if (seg.type === "inline" && tex.includes("\\$")) {
        // Money inside math ("$\$950$", "$\$6.50, \$7.25, \text{and} \$12$") breaks Markdown math
        // parsing in the Word export. Plain amounts become text; otherwise the dollar sign moves out.
        const plain = tex.replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\\%/g, "%");
        if (!/\\[a-z]/i.test(plain.replace(/\\\$/g, "")) && !/[\^_{}=]/.test(plain)) return plain;
        if (tex.startsWith("\\$") && !tex.slice(2).includes("\\$")) return `\\$$${tex.slice(2)}$`;
        problems.push("money sign inside math");
        return `$${tex}$`;
      }
      problems.push(...unsupportedCommands(tex).map((c) => `unsupported macro ${c}`));
      const err = katexError(tex);
      if (err) problems.push(`KaTeX: ${err}`);
      return seg.type === "display" ? `$$${tex}$$` : `$${tex}$`;
    })
    .join("")
    // "by$\$16000$" -> "by $\$16000$": a word glued to inline math.
    .replace(/([A-Za-z,])\$(?!\$)(?=[^$]+\$)/g, "$1 $")
    .replace(/[ \t]+/g, " ")
    .trim();
  return { text, problems };
}

export function checkAnswer(answer: string): { tex: string; problems: string[] } {
  const tex = normalizeLatex(answer);
  const problems = unsupportedCommands(tex).map((c) => `unsupported macro ${c}`);
  const err = katexError(tex);
  if (err) problems.push(`KaTeX: ${err}`);
  return { tex, problems };
}

/** Hash of the prompt with spacing, case and LaTeX spacing commands removed: catches near-duplicates. */
export function promptHash(prompt: string): string {
  const norm = prompt
    .toLowerCase()
    .replace(/\\left|\\right|\\[,;!: ]/g, "")
    .replace(/[\s$]+/g, "")
    .replace(/[.。]+$/, "");
  return createHash("sha1").update(norm).digest("hex").slice(0, 16);
}
