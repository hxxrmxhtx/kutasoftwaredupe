import { SectionType } from "docx";
import JSZip from "jszip";
import { toDocx } from "mdast2docx";
import { mathPlugin, tablePlugin } from "mdast2docx/plugins";
import type { Root, RootContent } from "mdast";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { answerToMixed, hasLongText } from "./answerText";
import { KTCA_CATEGORIES, KTCA_LABEL, type KTCACategory } from "./types";

/**
 * Client-side editable Word export: worksheet Markdown (with $...$ LaTeX) is
 * parsed by remark and compiled by mdast2docx + @m2d/math into native OMML
 * equations, so every equation stays editable in Word and Google Docs.
 */

export interface DocxHeader {
  school: string;
  courseCode: string;
  title: string;
  date: string;
  showName: boolean;
  showKtcaGrid: boolean;
  instructions: string;
}

export interface DocxSection {
  title: string;
  subtitle?: string;
  questions: Array<{ number: number; promptLatex: string; answerLatex: string; marks?: number; attribution?: string }>;
}

export interface DocxWorksheet {
  header: DocxHeader;
  sections: DocxSection[];
  columns: 1 | 2;
  /** Blank lines of workspace after each question. */
  workspaceLines: number;
  ktcaTotals?: Record<KTCACategory, number>;
}

/**
 * Rewrite LaTeX that KaTeX accepts but @m2d/math cannot turn into OMML into an
 * equivalent supported form (teachers may type any of these in Inline Edit).
 * `\\vec{u}` becomes `\\hat{u}` here and the accent character is swapped for a
 * combining arrow in the final XML, giving a real editable Word vector accent.
 */
export function toDocxSafeLatex(latex: string): string {
  return collapseMathSpaces(rewriteCommands(latex));
}

/**
 * LaTeX ignores most spaces, but @m2d/math copies them into the equation as
 * literal space characters, which Word then adds on top of its own operator
 * spacing. Drop spaces next to operators/digits, keeping \\text{...} and "\\ ".
 */
function collapseMathSpaces(latex: string): string {
  return latex
    .split(/(\\text\{[^{}]*\}|\\ )/)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/\s*([-+=<>(),[\]{}^_|]|\d)\s*/g, "$1").replace(/\s+/g, " ")))
    .join("");
}

function rewriteCommands(latex: string): string {
  return latex
    .replace(/\\[dt]frac(?![a-zA-Z])/g, "\\frac")
    .replace(/\\binom\{([^{}]*)\}\{([^{}]*)\}/g, "C($1, $2)")
    .replace(/\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!]/g, "\\ ")
    .replace(/\\(?:Rightarrow|Longrightarrow)(?![a-zA-Z])/g, "\\implies")
    .replace(/\\(?:rightarrow|longrightarrow)(?![a-zA-Z])/g, "\\to")
    .replace(/\\(?:cdots|ldots|dots)(?![a-zA-Z])/g, "…")
    .replace(/\\triangle(?![a-zA-Z])\s*/g, "△")
    .replace(/\\le(?![a-zA-Z])/g, "\\leq")
    .replace(/\\ge(?![a-zA-Z])/g, "\\geq")
    .replace(/\\ne(?![a-zA-Z])/g, "\\neq")
    .replace(/\\mid(?![a-zA-Z])/g, "|")
    .replace(/\\parallel(?![a-zA-Z])/g, "∥")
    .replace(/\\(?:bar|overline)\{([^{}]*)\}/g, "$1\u0304")
    .replace(/\\mathbb\{R\}/g, "ℝ")
    .replace(/\\(?:mathbf|mathrm|boldsymbol)\{([^{}]*)\}/g, "$1")
    .replace(/\\(?:vec|overrightarrow)\{([^{}]*)\}/g, "\\hat{$1}");
}

/** Apply toDocxSafeLatex to every $...$ / $$...$$ span of a Markdown string. */
export function docxSafeMarkdown(md: string): string {
  return md.replace(/(?<!\\)(\$\$?)((?:\\.|[^$\\])+?)\1/g, (_m, d: string, body: string) => `${d}${toDocxSafeLatex(body)}${d}`);
}

const VECTOR_ACCENT = "\u20D7";

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const parse = (md: string): RootContent[] => (parser.parse(docxSafeMarkdown(md)) as Root).children;

/** Escape characters that Markdown would treat as syntax inside plain header text. */
const mdEscape = (s: string) => s.replace(/([\\`*_{}[\]<>#|$])/g, "\\$1");

/** Answer keys are pure LaTeX: one inline equation, or prose + equations when the answer explains in words. */
// Long prose and money amounts leave math as ordinary text ("$" inside Markdown math breaks parsing).
const answerMd = (latex: string) =>
  hasLongText(latex) || latex.includes("\\$") ? answerToMixed(latex) : `$${latex.replace(/(^|[^\\])\$/g, "$1\\$")}$`;

const NBSP = "\u00a0";

export function worksheetToMarkdown(ws: DocxWorksheet): { header: string; body: string; key: string } {
  const h = ws.header;
  const headerLines: string[] = [];
  const top = [h.school, h.courseCode].filter(Boolean).map(mdEscape).join(" · ");
  if (top) headerLines.push(`**${top}**`);
  headerLines.push(`# ${mdEscape(h.title || "Worksheet")}`);
  const nameLine = [h.showName ? "Name: ______________________________" : "", h.date ? `Date: ${mdEscape(h.date)}` : "Date: ____________"]
    .filter(Boolean)
    .join(NBSP.repeat(8));
  headerLines.push(nameLine);
  if (h.showKtcaGrid && ws.ktcaTotals) {
    const cats = KTCA_CATEGORIES.filter((k) => ws.ktcaTotals![k] > 0);
    if (cats.length) {
      headerLines.push(
        `| ${cats.map((k) => KTCA_LABEL[k]).join(" | ")} |\n| ${cats.map(() => ":---:").join(" | ")} |\n| ${cats
          .map((k) => `____ / ${ws.ktcaTotals![k]}`)
          .join(" | ")} |`,
      );
    }
  }
  if (h.instructions.trim()) headerLines.push(`*${mdEscape(h.instructions.trim())}*`);

  const body: string[] = [];
  const sources = new Map<string, number[]>();
  const key: string[] = [`# Answer Key`, `${mdEscape(h.title || "Worksheet")}`];
  for (const sec of ws.sections) {
    if (sec.title) {
      body.push(`## ${mdEscape(sec.title)}${sec.subtitle ? ` (${mdEscape(sec.subtitle)})` : ""}`);
      key.push(`## ${mdEscape(sec.title)}`);
    }
    for (const q of sec.questions) {
      const marks = q.marks ? ` *[${q.marks}]*` : "";
      const [first, ...rest] = q.promptLatex.split(/\n{2,}/);
      body.push(`**${q.number}.**${marks} ${first}`);
      body.push(...rest);
      for (let i = 0; i < ws.workspaceLines; i++) body.push(NBSP);
      key.push(`**${q.number}.** ${answerMd(q.answerLatex)}`);
      if (q.attribution) sources.set(q.attribution, [...(sources.get(q.attribution) ?? []), q.number]);
    }
  }
  if (sources.size) {
    key.push(`## Sources`);
    for (const [src, nums] of sources) key.push(`*Question${nums.length > 1 ? "s" : ""} ${nums.join(", ")}:* ${mdEscape(src)}`);
  }
  return { header: headerLines.join("\n\n"), body: body.join("\n\n"), key: key.join("\n\n") };
}

export async function worksheetToDocx<T extends "blob" | "nodebuffer" = "blob">(
  ws: DocxWorksheet,
  outputType: T = "blob" as T,
): Promise<T extends "blob" ? Blob : Buffer> {
  const md = worksheetToMarkdown(ws);
  const page = { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } };
  const root: Root = {
    type: "root",
    children: [
      { type: "section", data: { properties: { page } }, children: parse(md.header) as never },
      {
        type: "section",
        data: {
          properties: {
            page,
            type: SectionType.CONTINUOUS,
            ...(ws.columns === 2 ? { column: { count: 2, space: 720 } } : {}),
          },
        },
        children: parse(md.body) as never,
      },
      // A new section starts on a new page: the answer key always follows a page break.
      { type: "section", data: { properties: { page, type: SectionType.NEXT_PAGE } }, children: parse(md.key) as never },
    ],
  };
  const raw = (await toDocx(root, {
    plugins: [mathPlugin(), tablePlugin()],
    docxProps: { title: ws.header.title || "Worksheet", creator: "Practice Problem Generator" },
    sectionProps: { useTitle: false },
    outputType: "uint8array",
  })) as Uint8Array;
  // Turn \\hat accents (our stand-in for \\vec) into vector arrows.
  const zip = await JSZip.loadAsync(raw);
  const docPath = "word/document.xml";
  const xml = await zip.file(docPath)!.async("string");
  zip.file(docPath, xml.replace(/<m:chr m:val="\^"\/>/g, `<m:chr m:val="${VECTOR_ACCENT}"/>`));
  const out = await zip.generateAsync({
    type: outputType,
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  return out as T extends "blob" ? Blob : Buffer;
}

/** Trigger a browser download of the worksheet. */
export async function downloadDocx(ws: DocxWorksheet, filename: string): Promise<void> {
  const blob = await worksheetToDocx(ws, "blob");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".docx") ? filename : `${filename}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
