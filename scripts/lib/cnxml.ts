import { mathmlNodeToLatex, UnsupportedMath } from "./mathml";
import { first, isNode, textContent, type XNode } from "./xml";

/** CNXML block content -> Markdown with $...$ LaTeX. Flags media we can't reproduce. */
export interface Extracted {
  text: string;
  needsMedia: boolean;
  unsupported?: string;
}

const MEDIA = new Set(["figure", "media", "image", "table", "iframe"]);
const SKIP = new Set(["title", "label", "footnote", "note", "caption"]);

function inline(n: XNode | string, state: { media: boolean; unsupported?: string }): string {
  if (typeof n === "string") return n.replace(/\s+/g, " ").replace(/\$/g, "\\$");
  if (n.tag === "math") {
    try {
      const tex = mathmlNodeToLatex(n);
      return tex ? `$${tex}$` : "";
    } catch (e) {
      state.unsupported = e instanceof UnsupportedMath ? e.message : String(e);
      return "";
    }
  }
  if (MEDIA.has(n.tag)) {
    state.media = true;
    return "";
  }
  if (SKIP.has(n.tag)) return "";
  if (n.tag === "link") {
    // Cross-references to figures/tables mean the problem depends on them.
    if (n.attrs["target-id"] && !textContent(n).trim()) state.media = true;
    return n.children.map((c) => inline(c, state)).join("");
  }
  if (n.tag === "newline") return "\n\n";
  if (n.tag === "sup" || n.tag === "sub") {
    // Superscripts typed as text formatting (not MathML) can't be recovered reliably.
    state.unsupported = `cnxml <${n.tag}>`;
    return "";
  }
  if (n.tag === "item") return `\n\n- ${n.children.map((c) => inline(c, state)).join("").trim()}`;
  if (n.tag === "para" || n.tag === "list") return `\n\n${n.children.map((c) => inline(c, state)).join("").trim()}`;
  return n.children.map((c) => inline(c, state)).join("");
}

export function extractBlock(node: XNode | undefined): Extracted {
  if (!node) return { text: "", needsMedia: false };
  const state: { media: boolean; unsupported?: string } = { media: false };
  const text = node.children
    .map((c) => inline(c, state))
    .join("")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s+([.,;:?])/g, "$1")
    .trim();
  return { text, needsMedia: state.media, unsupported: state.unsupported };
}

/**
 * Answers are stored as pure LaTeX. A solution that is a single math span becomes
 * that LaTeX; mixed text becomes \text{...} pieces joined with the math.
 */
export function solutionToAnswerLatex(markdown: string): string {
  const s = markdown
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.]$/, "");
  const only = s.match(/^\$([^$]+)\$$/);
  if (only) return only[1].trim();
  const parts: string[] = [];
  const re = /\$([^$]+)\$/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    const before = s.slice(last, m.index).replace(/\\\$/g, "\\$");
    if (before.trim()) parts.push(`\\text{${before.replace(/[{}]/g, "")}}`);
    else if (parts.length) parts.push(",\\ ");
    parts.push(m[1].trim());
    last = (m.index ?? 0) + m[0].length;
  }
  const tail = s.slice(last);
  if (tail.trim()) parts.push(`\\text{${tail.replace(/[{}]/g, "")}}`);
  return parts.join(" ");
}

const VERB = /\b(solve|simplify|factor|find|evaluate|write|graph|determine|expand|multiply|divide|add|subtract|calculate|compute|convert|express|rewrite|state|identify|use|show|explain|describe|translate|round|estimate|list|name|compare|verify|prove|sketch|differentiate|integrate)\b|\?/i;

/** Prepend the section's shared instruction when the exercise itself has no verb. */
/** Marker: the exercises below depend on a setup paragraph we do not copy into each one. */
export const SHARED_SETUP = "\u0000shared-setup";

export function withInstruction(e: Extracted, instruction: string): Extracted {
  if (instruction === SHARED_SETUP) return { ...e, unsupported: e.unsupported ?? "depends on a shared scenario" };
  if (!e.text || VERB.test(e.text.replace(/\$[^$]*\$/g, ""))) return e;
  if (!instruction) return { ...e, unsupported: e.unsupported ?? "no instruction" };
  return { ...e, text: `${instruction}: ${e.text}` };
}

export interface CnxmlExercise {
  exerciseId: string;
  sectionTitle: string;
  prompt: Extracted;
  solution: Extracted;
}

/** All exercises in a CNXML module, with the nearest section title for context. */
export function moduleExercises(doc: XNode): { title: string; exercises: CnxmlExercise[] } {
  const docNode = first(doc, "document") ?? doc;
  const title = textContent(docNode.children.filter(isNode).find((c) => c.tag === "title") ?? "").trim();
  const exercises: CnxmlExercise[] = [];
  const visit = (n: XNode, section: string, inherited: string) => {
    let instruction = inherited;
    for (const c of n.children) {
      if (!isNode(c)) continue;
      if (c.tag === "para") {
        // "In the following exercises, factor completely." applies to the exercises after it.
        const t = textContent(c).replace(/\s+/g, " ").trim();
        const m = t.match(/^(?:In|For) the following exercises?,?\s*(.+)$/i);
        if (m) {
          // A shared scenario/table/graph ("use this scenario: ...") isn't carried into each exercise.
          instruction = /scenario|information|the (table|graph|figure|data|diagram)|refer to|given (below|above)|following (situation|description)|use the|consider the/i.test(m[1])
            ? SHARED_SETUP
            : m[1].charAt(0).toUpperCase() + m[1].slice(1).replace(/\.$/, "");
        }
        continue;
      }
      if (c.tag === "section") {
        const t = textContent(c.children.filter(isNode).find((k) => k.tag === "title") ?? "").trim();
        visit(c, t || section, "");
      } else if (c.tag === "exercise") {
        const problem = first(c, "problem");
        const solution = first(c, "solution");
        exercises.push({
          exerciseId: c.attrs.id ?? `ex${exercises.length}`,
          sectionTitle: section,
          prompt: withInstruction(extractBlock(problem), instruction),
          solution: extractBlock(solution),
        });
      } else {
        visit(c, section, instruction);
      }
    }
  };
  visit(docNode, title, "");
  return { title, exercises };
}
