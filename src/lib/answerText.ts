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
  let rest = latex;
  const re = /\\text\{([^{}]*)\}/;
  for (let m = rest.match(re); m; m = rest.match(re)) {
    pushMath(rest.slice(0, m.index));
    parts.push(m[1].replace(/\$/g, "\\$"));
    rest = rest.slice(m.index! + m[0].length);
  }
  pushMath(rest);
  return parts.join(" ").replace(/\s+/g, " ");
}
