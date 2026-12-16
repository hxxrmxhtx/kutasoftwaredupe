import { isNode, parseXml, textContent, type XNode } from "./xml";

/**
 * MathML -> LaTeX for the subset used by OpenStax CNXML and most OER pages.
 * Throws UnsupportedMath for constructs we cannot express cleanly, so the
 * caller can reject the item instead of storing garbled LaTeX.
 */
export class UnsupportedMath extends Error {}

const FUNCTIONS = new Set(["sin", "cos", "tan", "sec", "csc", "cot", "log", "ln", "lim", "exp", "max", "min"]);

const SYMBOLS: Record<string, string> = {
  "−": "-", "–": "-", "×": "\\times ", "·": "\\cdot ", "⋅": "\\cdot ", "÷": "\\div ", "≤": "\\leq ", "≥": "\\geq ",
  "≠": "\\neq ", "±": "\\pm ", "∓": "\\mp ", "∞": "\\infty ", "→": "\\to ", "⇒": "\\implies ", "≈": "\\approx ",
  "∠": "\\angle ", "°": "^\\circ ", "∘": "\\circ ", "π": "\\pi ", "θ": "\\theta ", "α": "\\alpha ", "β": "\\beta ",
  "γ": "\\gamma ", "δ": "\\delta ", "Δ": "\\Delta ", "λ": "\\lambda ", "μ": "\\mu ", "σ": "\\sigma ", "Σ": "\\Sigma ",
  "ω": "\\omega ", "φ": "\\phi ", "ϕ": "\\phi ", "ρ": "\\rho ", "∈": "\\in ", "∪": "\\cup ", "∩": "\\cap ",
  "′": "'", "″": "''", "⁡": "", "⁢": "", "⁣": "", " ": " ", " ": " ", "​": "",
  "∫": "\\int ", "∑": "\\sum ", "〈": "\\langle ", "〉": "\\rangle ", "⟨": "\\langle ", "⟩": "\\rangle ", "{": "\\{", "}": "\\}", "%": "\\%", "$": "\\$", "#": "\\#", "&": "\\&", "…": "\\ldots ", "⋯": "\\cdots ",
};

function mapChars(s: string): string {
  return [...s].map((ch) => SYMBOLS[ch] ?? ch).join("");
}

const group = (s: string) => (s.length === 1 ? s : `{${s}}`);

function kids(n: XNode): XNode[] {
  return n.children.filter(isNode);
}

function conv(n: XNode | string): string {
  if (typeof n === "string") return mapChars(n.trim());
  const c = kids(n);
  switch (n.tag) {
    case "math":
    case "mrow":
    case "mstyle":
    case "mpadded":
    case "menclose":
    case "none":
      return c.map(conv).join("");
    case "semantics": {
      const tex = c.find((k) => k.tag === "annotation" && /x-tex|latex/i.test(k.attrs.encoding ?? ""));
      if (tex) return textContent(tex).trim();
      return c.filter((k) => !k.tag.startsWith("annotation")).map(conv).join("");
    }
    case "annotation":
    case "annotation-xml":
    case "mphantom":
      return "";
    case "mi": {
      const t = textContent(n).trim();
      if (FUNCTIONS.has(t)) return `\\${t} `;
      if (t.length > 1 && /^[A-Za-z]+$/.test(t)) return `\\text{${t}}`;
      return mapChars(t);
    }
    case "mn":
      return mapChars(textContent(n).trim());
    case "mo": {
      const t = textContent(n).trim();
      return mapChars(t);
    }
    case "mtext": {
      const t = textContent(n).replace(/\s+/g, " ");
      if (!t.trim()) return " ";
      // Symbols / numbers set in mtext (e.g. a minus sign) are math, not words.
      if (!/[A-Za-z]{2,}/.test(t)) return mapChars(t.trim());
      return `\\text{${t.replace(/[{}\\$]/g, "")}}`;
    }
    case "mspace":
      return " ";
    case "msup":
      return `${group(conv(c[0]))}^${group(conv(c[1]))}`;
    case "msub":
      return `${group(conv(c[0]))}_${group(conv(c[1]))}`;
    case "msubsup":
      return `${group(conv(c[0]))}_${group(conv(c[1]))}^${group(conv(c[2]))}`;
    case "mfrac":
      return `\\frac{${conv(c[0])}}{${conv(c[1])}}`;
    case "msqrt":
      return `\\sqrt{${c.map(conv).join("")}}`;
    case "mroot":
      return `\\sqrt[${conv(c[1])}]{${conv(c[0])}}`;
    case "mfenced": {
      const open = n.attrs.open ?? "(";
      const close = n.attrs.close ?? ")";
      const sep = n.attrs.separators ?? ",";
      return `${mapChars(open)}${c.map(conv).join(`${sep[0] ?? ""} `)}${mapChars(close)}`;
    }
    case "mover": {
      const accent = textContent(c[1] ?? "").trim();
      const base = conv(c[0]);
      if (accent === "¯" || accent === "‾" || accent === "_") return `\\overline{${base}}`;
      if (accent === "→" || accent === "⇀") return `\\vec{${base}}`;
      if (accent === "^" || accent === "ˆ") return `\\hat{${base}}`;
      throw new UnsupportedMath(`mover accent ${accent}`);
    }
    case "munder":
    case "munderover":
      // Limits / sums: only lim with a subscript is common in our target courses.
      if (textContent(c[0]).trim() === "lim") return `\\lim_{${conv(c[1])}}`;
      throw new UnsupportedMath(n.tag);
    case "mtable":
      // Systems / aligned work: keep rows as a comma-separated list.
      return kids(n)
        .map((row) => kids(row).map((cell) => conv(cell)).join(" "))
        .join(",\\ ");
    case "mtr":
    case "mtd":
      return c.map(conv).join(" ");
    default:
      throw new UnsupportedMath(`<${n.tag}>`);
  }
}

/** Tidy spacing so the LaTeX reads like hand-written source. */
export function tidyLatex(s: string): string {
  return s
    .replace(/\s+/g, " ")
    .replace(/\\(?:left|right)(?![a-zA-Z])\s*/g, "")
    .replace(/\s*([=<>])\s*/g, " $1 ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+,/g, ",")
    .replace(/\s+\^/g, "^")
    .replace(/\\(text|frac|sqrt)\s+\{/g, "\\$1{")
    .trim()
    .replace(/[.,;:]$/, "")
    .trim();
}

export function mathmlNodeToLatex(node: XNode): string {
  return tidyLatex(conv(node));
}

export function mathmlToLatex(xml: string): string {
  const doc = parseXml(xml);
  const math = doc.children.find(isNode);
  if (!math) return "";
  return mathmlNodeToLatex(math);
}
