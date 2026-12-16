import katex from "katex";
import { answerToMixed, hasLongText } from "./answerText";

export type Segment = { type: "text" | "inline" | "display"; value: string };

/**
 * Split Markdown-ish text with $...$ and $$...$$ math into segments.
 * `\$` is a literal dollar sign (for money in word problems).
 */
export function splitMath(src: string): Segment[] {
  const out: Segment[] = [];
  let text = "";
  let i = 0;
  const flush = () => {
    if (text) out.push({ type: "text", value: text });
    text = "";
  };
  while (i < src.length) {
    if (src[i] === "\\" && src[i + 1] === "$") {
      text += "$";
      i += 2;
      continue;
    }
    if (src[i] === "$") {
      const display = src[i + 1] === "$";
      const delim = display ? "$$" : "$";
      const start = i + delim.length;
      let j = start;
      while (j < src.length) {
        if (src[j] === "\\") {
          j += 2;
          continue;
        }
        if (src.startsWith(delim, j)) break;
        j++;
      }
      if (j >= src.length) {
        text += src.slice(i);
        break;
      }
      flush();
      out.push({ type: display ? "display" : "inline", value: src.slice(start, j) });
      i = j + delim.length;
      continue;
    }
    text += src[i++];
  }
  flush();
  return out;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderText(s: string): string {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
    .replace(/\n{2,}/g, '<span class="block h-2"></span>')
    .replace(/\n/g, "<br/>");
}

export function renderLatex(latex: string, displayMode = false): string {
  return katex.renderToString(latex, { displayMode, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

/**
 * Inline math: fractions are shown at full size (\displaystyle) so worksheets stay
 * readable, as printed worksheets do. Short expressions never break across lines;
 * long ones may break after = or + as KaTeX normally allows.
 */
function renderInline(tex: string): string {
  const body = /\\frac/.test(tex) ? `\\displaystyle ${tex}` : tex;
  const html = renderLatex(body);
  return tex.length <= 40 ? `<span class="whitespace-nowrap">${html}</span>` : html;
}


export { answerToMixed, hasLongText } from "./answerText";

/** Render an answer: plain KaTeX, or wrapping text + math when it has long phrases. */
export function renderAnswer(latex: string): string {
  return hasLongText(latex) ? renderMixed(answerToMixed(latex)) : renderLatex(latex);
}

/** Render prompt text (Markdown + LaTeX) to HTML. */
export function renderMixed(src: string): string {
  return splitMath(src)
    .map((seg) =>
      seg.type === "text"
        ? renderText(seg.value)
        : seg.type === "inline"
          ? renderInline(seg.value)
          : renderLatex(seg.value, true),
    )
    .join("");
}

/** Returns a KaTeX error message if any math in the text fails to parse. */
export function mathErrors(src: string): string | null {
  for (const seg of splitMath(src)) {
    if (seg.type === "text") continue;
    try {
      katex.renderToString(seg.value, { throwOnError: true, displayMode: seg.type === "display" });
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }
  return null;
}
