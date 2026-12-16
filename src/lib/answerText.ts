// Helpers for answers that mix math with long \text{} phrases. No KaTeX here, so the
// Word export can use them without pulling KaTeX into its bundle.

/** True when an answer's \text{} phrases are long enough that they should wrap as prose. */
export function hasLongText(latex: string): boolean {
  return (latex.match(/\\text\{([^{}]*)\}/g) ?? []).join(" ").length > 30;
}

/**
 * Answer keys are pure LaTeX, often with long \text{...} phrases that KaTeX cannot
 * wrap. Turn top-level \text{} runs into ordinary text so long answers wrap.
 */
export function answerToMixed(latex: string): string {
  const parts: string[] = [];
  // Trim LaTeX spacing commands at chunk edges: a trailing "\\ " would escape the closing $.
  const clean = (m: string) => m.replace(/^(\s|\\[ ,;:!]|\\q?quad)+|(\s|\\[ ,;:!]|\\q?quad)+$/g, "");
  const pushMath = (m: string) => {
    const c = clean(m);
    if (c) parts.push(`$${c}$`);
  };
  // Only \text{} at brace depth 0 can leave math: one inside \frac{..}{..} or {..}^3 must stay.
  let start = 0;
  let depth = 0;
  for (let i = 0; i < latex.length; i++) {
    const ch = latex[i];
    if (ch === "\\" && latex.startsWith("\\text{", i) && depth === 0) {
      const close = latex.indexOf("}", i + 6);
      const body = latex.slice(i + 6, close);
      if (close > 0 && !body.includes("{")) {
        pushMath(latex.slice(start, i));
        // Escape bare "$" for Markdown; "\$" inside \text{} is already escaped.
        parts.push(body.replace(/(^|[^\\])\$/g, "$1\\$"));
        i = close;
        start = close + 1;
        continue;
      }
    }
    const money = depth === 0 && ch === "\\" ? latex.slice(i).match(/^\\\$\d[\d,]*(\.\d+)?/) : null;
    if (money) {
      // A money amount ("\$541.32") reads as text and keeps "$" out of Markdown math.
      pushMath(latex.slice(start, i));
      parts.push(money[0]);
      i += money[0].length - 1;
      start = i + 1;
      continue;
    }
    if (ch === "\\") i++; // skip the escaped character (\{, \}, \$ ...)
    else if (ch === "{") depth++;
    else if (ch === "}") depth--;
  }
  pushMath(latex.slice(start));
  return parts.join(" ").replace(/\s+/g, " ");
}
