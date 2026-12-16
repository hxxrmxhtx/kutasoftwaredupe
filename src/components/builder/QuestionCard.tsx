"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { MathLatex, MathText } from "@/components/MathText";
import type { WorksheetItem } from "@/engine/worksheet";
import { mathErrors } from "@/lib/renderMath";
import { DIFFICULTY_LABEL } from "@/lib/types";

interface Props {
  item: WorksheetItem;
  number: number;
  marks?: number;
  showTags: boolean;
  workspaceLines: number;
  startEditing?: boolean;
  onToggleLock: () => void;
  onSwap: () => void;
  onDelete: () => void;
  onSave: (promptLatex: string, answerLatex: string) => void;
}

const DIFF_STYLE = {
  mild: "bg-emerald-100 text-emerald-800",
  medium: "bg-amber-100 text-amber-800",
  spicy: "bg-rose-100 text-rose-800",
} as const;

export function QuestionCard(props: Props) {
  const { item, number, marks, showTags, workspaceLines } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.uid });
  const [editing, setEditing] = useState(Boolean(props.startEditing));
  const [prompt, setPrompt] = useState(item.problem.promptLatex);
  const [answer, setAnswer] = useState(item.problem.answerLatex);
  const promptError = editing ? mathErrors(prompt) : null;
  const answerError = editing ? mathErrors(`$${answer}$`) : null;

  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`group relative mb-2 break-inside-avoid rounded-md border border-transparent px-2 py-1 hover:border-slate-200 hover:bg-slate-50/60 ${isDragging ? "z-10 bg-white shadow-lg" : ""} ${item.locked ? "border-l-indigo-400 border-l-2" : ""}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 cursor-grab touch-none select-none text-slate-300 opacity-0 group-hover:opacity-100 print:hidden"
          aria-label={`Drag question ${number} to reorder`}
          {...attributes}
          {...listeners}
        >
          ⋮⋮
        </button>
        <span className="font-semibold tabular-nums">{number}.</span>
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="space-y-2 print:hidden">
              <label className="block text-xs font-medium text-slate-600">
                Question (Markdown with $…$ LaTeX)
                <textarea
                  className="mt-1 block w-full rounded border border-slate-300 p-2 font-mono text-xs"
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </label>
              {promptError && <p className="text-xs text-rose-600">LaTeX error: {promptError}</p>}
              <label className="block text-xs font-medium text-slate-600">
                Answer (LaTeX, no $ needed)
                <input
                  className="mt-1 block w-full rounded border border-slate-300 p-2 font-mono text-xs"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
              </label>
              {answerError && <p className="text-xs text-rose-600">LaTeX error: {answerError}</p>}
              <div className="rounded bg-slate-50 p-2 text-sm">
                <MathText text={prompt} /> <span className="mx-2 text-slate-400">→</span> <MathLatex latex={answer} />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded bg-indigo-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
                  disabled={!prompt.trim() || !answer.trim()}
                  onClick={() => {
                    props.onSave(prompt, answer);
                    setEditing(false);
                  }}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="rounded px-3 py-1 text-xs text-slate-600 hover:bg-slate-100"
                  onClick={() => {
                    setPrompt(item.problem.promptLatex);
                    setAnswer(item.problem.answerLatex);
                    setEditing(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="leading-relaxed">
              {marks ? <span className="mr-1 text-xs text-slate-500">[{marks}]</span> : null}
              <MathText text={item.problem.promptLatex} />
              {showTags && (
                <span className="ml-2 inline-flex gap-1 align-middle print:hidden">
                  <span className={`rounded px-1.5 text-[10px] font-medium ${DIFF_STYLE[item.problem.difficulty]}`}>
                    {DIFFICULTY_LABEL[item.problem.difficulty]}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 text-[10px] font-medium text-slate-700">{item.problem.ktca}</span>
                  {item.edited && <span className="rounded bg-sky-100 px-1.5 text-[10px] text-sky-800">edited</span>}
                  {item.problem.attribution && (
                    <span className="rounded bg-amber-50 px-1.5 text-[10px] text-amber-800" title={item.problem.attribution}>
                      {item.problem.sourceType === "openstax" ? "OpenStax" : item.problem.sourceType === "webwork" ? "WeBWorK" : "source"}
                    </span>
                  )}
                </span>
              )}
              <div style={{ height: `${workspaceLines * 1.1}rem` }} aria-hidden />
            </div>
          )}
        </div>
        {!editing && (
          <div className="pointer-events-none absolute right-1 top-1 z-10 flex gap-0.5 rounded-md bg-white/95 opacity-0 shadow-sm ring-1 ring-slate-200 transition group-hover:pointer-events-auto group-hover:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100 print:hidden">
            <IconButton label={item.locked ? "Unkeep (allow regenerate)" : "Keep (lock during regenerate)"} onClick={props.onToggleLock} active={item.locked}>
              {item.locked ? "🔒" : "🔓"}
            </IconButton>
            <IconButton label="Swap for a new problem" onClick={props.onSwap}>⟳</IconButton>
            <IconButton label="Edit text / LaTeX" onClick={() => setEditing(true)}>✎</IconButton>
            <IconButton label="Delete" onClick={props.onDelete}>✕</IconButton>
          </div>
        )}
      </div>
    </li>
  );
}

function IconButton({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`h-7 w-7 rounded text-sm hover:bg-slate-200 ${active ? "bg-indigo-100" : ""}`}
    >
      {children}
    </button>
  );
}
