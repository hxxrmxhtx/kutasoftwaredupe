"use client";

import { memo, useMemo } from "react";
import { renderAnswer, renderMixed } from "@/lib/renderMath";

/** Renders Markdown-ish text with $...$ / $$...$$ math via KaTeX. */
export const MathText = memo(function MathText({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => renderMixed(text), [text]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Renders a pure LaTeX string (answer keys). */
export const MathLatex = memo(function MathLatex({ latex, className }: { latex: string; className?: string }) {
  const html = useMemo(() => renderAnswer(latex), [latex]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});
