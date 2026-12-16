import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import { mathmlToLatex, UnsupportedMath } from "../../lib/mathml";

/**
 * Replace every rendered equation in an HTML fragment with its *source* LaTeX
 * wrapped in $...$ / $$...$$, before any text is taken from the page.
 *
 * Sources, in order of preference:
 *  1. KaTeX: `.katex` → `annotation[encoding="application/x-tex"]` (the visual
 *     `.katex-html` spans are discarded, never read).
 *  2. MathJax v2: `script[type^="math/tex"]` (mode=display → $$); the rendered
 *     `.MathJax`, `.MathJax_Preview` and `.MathJax_Display` siblings are removed.
 *  3. MathJax v3: `mjx-container` → its assistive MathML (or annotation) source.
 *  4. Plain MathML `<math>`: an x-tex annotation if present, else converted from
 *     MathML with scripts/lib/mathml.ts.
 * An equation that cannot be recovered becomes the marker ⟦?⟧ so the item can be
 * rejected rather than silently garbled.
 */
export const UNRECOVERABLE = "⟦?⟧";

const wrap = (tex: string, display: boolean) => {
  const t = tex.trim().replace(/\s+/g, " ");
  return display ? ` $$${t}$$ ` : `$${t}$`;
};

function texFromMathElement($: cheerio.CheerioAPI, el: AnyNode): string | null {
  const ann = $(el).find('annotation[encoding="application/x-tex"], annotation[encoding="TeX"]').first();
  if (ann.length) return ann.text();
  try {
    return mathmlToLatex($.xml(el));
  } catch (err) {
    if (err instanceof UnsupportedMath) return null;
    return null;
  }
}

export function replaceMath(html: string): cheerio.CheerioAPI {
  const $ = cheerio.load(html);
  // MathJax v2 previews and rendered output are visual only.
  $(".MathJax_Preview, .MathJax, .MathJax_Display, .MathJax_SVG, .MathJax_CHTML, .mjx-chtml").remove();

  $(".katex-display, .katex").each((_i, el) => {
    const node = $(el);
    if (!node.parent().length || node.parents(".katex").length) return; // nested inside one already handled
    const display = node.hasClass("katex-display") || node.parents(".katex-display").length > 0;
    const tex = node.find('annotation[encoding="application/x-tex"]').first().text();
    node.replaceWith(tex ? wrap(tex, display) : UNRECOVERABLE);
  });

  $('script[type^="math/tex"], script[type^="math/asciimath"]').each((_i, el) => {
    const node = $(el);
    const type = node.attr("type") ?? "";
    if (type.includes("asciimath")) return void node.replaceWith(UNRECOVERABLE);
    node.replaceWith(wrap(node.text(), /mode\s*=\s*display/.test(type)));
  });

  $("mjx-container").each((_i, el) => {
    const node = $(el);
    const math = node.find("mjx-assistive-mml math, math").first();
    const tex = math.length ? texFromMathElement($, math[0]) : null;
    node.replaceWith(tex ? wrap(tex, node.attr("display") === "true") : UNRECOVERABLE);
  });

  $("math").each((_i, el) => {
    const node = $(el);
    const tex = texFromMathElement($, el);
    node.replaceWith(tex ? wrap(tex, node.attr("display") === "block") : UNRECOVERABLE);
  });
  return $;
}

/** Visible text of an element after math replacement, with paragraphs kept. */
export function textOf($: cheerio.CheerioAPI, el: cheerio.Cheerio<AnyNode>): string {
  const clone = el.clone();
  clone.find("script, style, noscript, button, nav").remove();
  clone.find("br").replaceWith("\n");
  clone.find("p, div, li, h1, h2, h3, h4, h5, h6, tr").each((_i, e) => {
    $(e).prepend("\n\n").append("\n\n");
  });
  return clone
    .text()
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}
