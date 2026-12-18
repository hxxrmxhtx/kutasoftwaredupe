"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CurriculumTree } from "@/components/CurriculumTree";
import { MathLatex } from "@/components/MathText";
import { LESSON_INDEX } from "@/data/curriculum";
import { ensureBanks, RELABELLED } from "@/engine/problemEngine";
import {
  buildWorksheet,
  DEFAULT_CONFIG,
  ktcaTotals,
  planSlots,
  sectionsFor,
  swapItem,
  type ModeConfig,
  type WorksheetItem,
} from "@/engine/worksheet";
import type { DocxHeader, DocxWorksheet } from "@/lib/exportDocx";
import { randomSeed } from "@/lib/rng";
import { KTCA_CATEGORIES, KTCA_LABEL, type KTCACategory } from "@/lib/types";
import { ModeSettings } from "./ModeSettings";
import { QuestionCard } from "./QuestionCard";

const STORAGE_KEY = "ppg.builder.v1";

interface Header extends DocxHeader {
  titleTouched: boolean;
  courseTouched: boolean;
}

const DEFAULT_HEADER: Header = {
  school: "",
  courseCode: "",
  title: "Worksheet",
  date: "",
  showName: true,
  showKtcaGrid: false,
  instructions: "Show all of your work.",
  titleTouched: false,
  courseTouched: false,
};

interface Saved {
  lessons: string[];
  config: ModeConfig;
  header: Header;
  columns: 1 | 2;
  workspaceLines: number;
  items: WorksheetItem[];
}

function autoTitle(lessons: string[]): string {
  const titles = lessons.map((id) => LESSON_INDEX[id]?.lesson.title).filter(Boolean) as string[];
  if (titles.length === 0) return "Worksheet";
  if (titles.length <= 2) return titles.join(" & ");
  return `${titles[0]}, ${titles[1]} & more`;
}

function loadSaved(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved: Partial<Saved> = raw ? (JSON.parse(raw) as Saved) : {};
    // Sheets saved before the curriculum moved to daily lessons use old lesson ids: start fresh.
    if (saved.lessons?.some((id) => !LESSON_INDEX[id])) return {};
    return saved;
  } catch {
    return {};
  }
}

export function BuilderApp() {
  // Rendered client-only (see ClientOnly.tsx), so localStorage is safe in initializers.
  const [saved] = useState(loadSaved);
  const [lessons, setLessons] = useState<string[]>(saved.lessons ?? []);
  const [config, setConfig] = useState<ModeConfig>({ ...DEFAULT_CONFIG, ...saved.config });
  const [header, setHeader] = useState<Header>({ ...DEFAULT_HEADER, ...saved.header });
  const [columns, setColumns] = useState<1 | 2>(saved.columns ?? 1);
  const [workspaceLines, setWorkspaceLines] = useState(saved.workspaceLines ?? 3);
  const [items, setItems] = useState<WorksheetItem[]>(saved.items ?? []);
  const [showTags, setShowTags] = useState(true);
  const [showKey, setShowKey] = useState(false);
  const [shortBy, setShortBy] = useState(0);
  const [newUid, setNewUid] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Bank shards for restored lessons (Swap may need them).
  useEffect(() => {
    void ensureBanks(saved.lessons ?? []);
  }, [saved]);

  useEffect(() => {
    const s: Saved = { lessons, config, header, columns, workspaceLines, items };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }, [lessons, config, header, columns, workspaceLines, items]);

  const rebuild = useCallback(async (nextLessons: string[], nextConfig: ModeConfig, keepLocked = true) => {
    await ensureBanks(nextLessons);
    const built = buildWorksheet(nextConfig, nextLessons, randomSeed(), keepLocked ? itemsRef.current : []);
    setShortBy(nextLessons.length ? Math.max(0, planSlots(nextConfig).length - built.length) : 0);
    setItems(built);
  }, []);

  const updateLessons = (next: string[]) => {
    setLessons(next);
    setHeader((h) => ({
      ...h,
      title: h.titleTouched ? h.title : autoTitle(next),
      courseCode: h.courseTouched ? h.courseCode : next[0] ? LESSON_INDEX[next[0]].course.code : "",
    }));
    void rebuild(next, config);
  };

  const updateConfig = (next: ModeConfig) => {
    const modeChanged = next.mode !== config.mode;
    setConfig(next);
    if (modeChanged) setHeader((h) => ({ ...h, showKtcaGrid: next.mode === "ktca" }));
    // Sections differ between modes, so locked items only carry over within a mode.
    void rebuild(lessons, next, !modeChanged);
  };

  const sections = useMemo(() => sectionsFor(config, items), [config, items]);
  const totals = useMemo(() => ktcaTotals(config, items), [config, items]);

  // Continuous numbering in display order.
  const numbered = useMemo(() => {
    const out: Array<{ section: (typeof sections)[number]; items: Array<{ item: WorksheetItem; number: number }> }> = [];
    let n = 1;
    for (const section of sections) {
      out.push({ section, items: items.filter((i) => i.section === section.key).map((item) => ({ item, number: n++ })) });
    }
    return out;
  }, [sections, items]);

  const relabelled = numbered.flatMap(({ items: its }) =>
    its.filter(({ item }) => !item.edited && RELABELLED.test(item.problem.id) && /[AT]$/.test(item.problem.id)).map(({ number }) => number),
  );
  const marksFor = (item: WorksheetItem) => (config.mode === "ktca" ? config.ktcaMarks[item.section as KTCACategory] : undefined);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setItems((prev) => {
      const from = prev.findIndex((i) => i.uid === active.id);
      const to = prev.findIndex((i) => i.uid === over.id);
      if (from < 0 || to < 0 || prev[from].section !== prev[to].section) return prev;
      return arrayMove(prev, from, to);
    });
  };

  const patchItem = (uid: string, fn: (i: WorksheetItem) => WorksheetItem) =>
    setItems((prev) => prev.map((i) => (i.uid === uid ? fn(i) : i)));

  const addCustom = () => {
    const sectionKey = sections.at(-1)?.key ?? (config.mode === "ktca" ? "K" : config.mode === "tiered" ? "mild" : "all");
    const first = lessons[0] ? LESSON_INDEX[lessons[0]] : undefined;
    const uid = `custom${Date.now().toString(36)}`;
    const ktca: KTCACategory = config.mode === "ktca" ? (sectionKey as KTCACategory) : "K";
    const item: WorksheetItem = {
      uid,
      section: sectionKey,
      locked: true,
      edited: true,
      request: { lessonId: lessons[0] ?? "", difficulty: "medium", ktca },
      problem: {
        id: `teacher:${uid}`,
        course: first?.course.code ?? "MTH1W",
        unitId: first?.unit.id ?? "",
        lessonId: first?.lesson.id ?? "",
        difficulty: config.mode === "tiered" ? (sectionKey as WorksheetItem["problem"]["difficulty"]) : "medium",
        ktca,
        sourceType: "teacher_custom",
        promptLatex: "",
        answerLatex: "",
      },
    };
    setItems((prev) => {
      // Insert after the last item of the target section.
      let idx = -1;
      prev.forEach((p, i) => p.section === sectionKey && (idx = i));
      const next = [...prev];
      next.splice(idx + 1, 0, item);
      return next;
    });
    setNewUid(uid);
  };

  const buildDocx = (): DocxWorksheet => ({
    header,
    columns,
    workspaceLines,
    ktcaTotals: totals,
    sections: numbered.map(({ section, items: its }) => ({
      title: section.title,
      subtitle: section.subtitle,
      questions: its.map(({ item, number }) => ({
        number,
        promptLatex: item.problem.promptLatex,
        answerLatex: item.problem.answerLatex,
        marks: marksFor(item),
        attribution: item.problem.attribution,
      })),
    })),
  });

  const exportDocx = async () => {
    setExporting(true);
    try {
      const { downloadDocx } = await import("@/lib/exportDocx");
      const name = (header.title || "worksheet").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase();
      await downloadDocx(buildDocx(), name || "worksheet");
    } catch (err) {
      console.error(err);
      alert("Sorry, the Word export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const setH = (patch: Partial<Header>) => setHeader((h) => ({ ...h, ...patch }));

  // Phone layout: hide the "View worksheet" shortcut once the sheet is on screen.
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetInView, setSheetInView] = useState(false);
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setSheetInView(e.isIntersecting), { threshold: 0.05 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 space-y-5 overflow-y-auto border-b border-slate-200 bg-white p-4 lg:h-[calc(100vh-3.5rem)] lg:w-80 lg:border-b-0 lg:border-r print:hidden">
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">1. Lessons</h2>
          <CurriculumTree selected={lessons} onChange={updateLessons} />
        </section>
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">2. Mode</h2>
          <ModeSettings config={config} onChange={updateConfig} />
        </section>
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">3. Layout</h2>
          <div className="flex gap-1" role="radiogroup" aria-label="Columns">
            {[1, 2].map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={columns === c}
                onClick={() => setColumns(c as 1 | 2)}
                className={`flex-1 rounded-md border px-2 py-1 text-xs font-medium ${columns === c ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200"}`}
              >
                {c === 1 ? "Single column" : "Two columns"}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between text-sm">
            Workspace lines
            <input
              type="range"
              min={0}
              max={10}
              value={workspaceLines}
              onChange={(e) => setWorkspaceLines(Number(e.target.value))}
              className="w-32 accent-indigo-600"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-indigo-600" checked={showTags} onChange={(e) => setShowTags(e.target.checked)} />
            Show difficulty / KTCA tags (preview only)
          </label>
        </section>
      </aside>

      {/* Main */}
      {/* On a phone the sheet sits below the whole sidebar: a shortcut to it. */}
      {lessons.length > 0 && !sheetInView && (
        <a
          href="#worksheet"
          className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg lg:hidden print:hidden"
        >
          View worksheet ({items.length} {items.length === 1 ? "question" : "questions"}) ↓
        </a>
      )}
      <main ref={sheetRef} id="worksheet" className="min-w-0 flex-1 scroll-mt-2 overflow-y-auto bg-slate-100 p-4 lg:h-[calc(100vh-3.5rem)] print:bg-white print:p-0">
        <div className="mx-auto mb-3 flex max-w-[8.5in] flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => rebuild(lessons, config)}
            disabled={!lessons.length}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
            title="New numbers for every question that isn't kept"
          >
            ⟳ Regenerate all
          </button>
          <button
            type="button"
            onClick={addCustom}
            disabled={!lessons.length}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            + Add my own question
          </button>
          <button
            type="button"
            onClick={() => setShowKey((s) => !s)}
            disabled={!items.length}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            {showKey ? "Hide" : "Show"} answer key
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={exportDocx}
            disabled={!items.length || exporting}
            className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
          >
            {exporting ? "Building…" : "⬇ Export Word (.docx)"}
          </button>
        </div>

        {/* Paper */}
        <article className="mx-auto max-w-[8.5in] bg-white p-8 shadow-sm print:max-w-none print:shadow-none" aria-label="Worksheet preview">
          <HeaderEditor header={header} onChange={setH} totals={totals} />

          {!lessons.length ? (
            <EmptyState />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              {numbered.map(({ section, items: its }) => (
                <section key={section.key} className="mt-4">
                  {section.title && (
                    <h3 className="mb-2 border-b border-slate-300 pb-1 text-base font-bold">
                      {section.title}
                      {section.subtitle && <span className="ml-2 text-sm font-normal text-slate-500">({section.subtitle})</span>}
                    </h3>
                  )}
                  <SortableContext items={its.map((i) => i.item.uid)} strategy={verticalListSortingStrategy}>
                    <ol className={columns === 2 ? "columns-2 gap-8" : ""}>
                      {its.map(({ item, number }) => (
                        <QuestionCard
                          key={item.uid}
                          item={item}
                          number={number}
                          marks={marksFor(item)}
                          showTags={showTags}
                          workspaceLines={workspaceLines}
                          startEditing={item.uid === newUid}
                          onToggleLock={() => patchItem(item.uid, (i) => ({ ...i, locked: !i.locked }))}
                          onSwap={() => setItems((prev) => prev.map((i) => (i.uid === item.uid ? swapItem(i, prev, randomSeed()) : i)))}
                          onDelete={() => setItems((prev) => prev.filter((i) => i.uid !== item.uid))}
                          onSave={(promptLatex, answerLatex) =>
                            patchItem(item.uid, (i) => ({ ...i, edited: true, locked: true, problem: { ...i.problem, promptLatex, answerLatex } }))
                          }
                        />
                      ))}
                    </ol>
                  </SortableContext>
                </section>
              ))}
              {shortBy > 0 && items.length > 0 && (
                <p className="mt-6 text-sm text-amber-700 print:hidden">
                  {shortBy} {shortBy === 1 ? "question was" : "questions were"} left out so nothing repeats: these lessons don&apos;t
                  have enough different problems yet. Add another lesson or write your own.
                </p>
              )}
              {config.mode === "ktca" && relabelled.length > 0 && (
                <p className="mt-3 text-sm text-amber-700 print:hidden">
                  {relabelled.length === 1 ? "1 Thinking or Application question is" : `${relabelled.length} Thinking or Application questions are`} routine
                  practice ({relabelled.map((n) => `#${n}`).join(", ")}): these lessons have no real-world problems yet. Swap, edit or write your own
                  for a true application task.
                </p>
              )}
              {items.length === 0 && (
                <p className="mt-6 text-sm text-slate-500">
                  {config.mode === "custom" && !Object.values(config.customKtca).some(Boolean)
                    ? "No questions: turn on at least one of K, T, C or A in Mode."
                    : "No questions. Increase the counts in Mode or add your own."}
                </p>
              )}
            </DndContext>
          )}
        </article>

        {showKey && items.length > 0 && (
          <article className="mx-auto mt-6 max-w-[8.5in] bg-white p-8 shadow-sm print:break-before-page" aria-label="Answer key preview">
            <h2 className="text-xl font-bold">Answer Key</h2>
            <p className="mb-3 text-sm text-slate-500">{header.title}</p>
            {numbered.map(({ section, items: its }) => (
              <div key={section.key} className="mb-3">
                {section.title && <h3 className="mb-1 font-semibold">{section.title}</h3>}
                <ol className={columns === 2 ? "columns-2 gap-8" : ""}>
                  {its.map(({ item, number }) => (
                    <li key={item.uid} className="mb-1 min-w-0 break-inside-avoid [overflow-wrap:anywhere]">
                      <span className="font-semibold">{number}.</span> <MathLatex latex={item.problem.answerLatex} />
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </article>
        )}
      </main>
    </div>
  );
}

function HeaderEditor({ header, onChange, totals }: { header: Header; onChange: (p: Partial<Header>) => void; totals: Record<KTCACategory, number> }) {
  const input = "w-full rounded border border-transparent bg-transparent px-1 hover:border-slate-200 focus:border-indigo-400 focus:outline-none";
  const cats = KTCA_CATEGORIES.filter((k) => totals[k] > 0);
  return (
    <header className="space-y-2">
      <div className="flex gap-2 text-sm font-semibold text-slate-700">
        <input aria-label="School" placeholder="School name" className={input} value={header.school} onChange={(e) => onChange({ school: e.target.value })} />
        <input
          aria-label="Course code"
          placeholder="Course code"
          className={`${input} w-28 text-right`}
          value={header.courseCode}
          onChange={(e) => onChange({ courseCode: e.target.value, courseTouched: true })}
        />
      </div>
      <input
        aria-label="Worksheet title"
        className={`${input} text-2xl font-bold`}
        value={header.title}
        onChange={(e) => onChange({ title: e.target.value, titleTouched: true })}
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        {header.showName && <span>Name: ______________________________</span>}
        <span className="flex items-center gap-1">
          Date:
          <input aria-label="Date" placeholder="____________" className={`${input} w-36`} value={header.date} onChange={(e) => onChange({ date: e.target.value })} />
        </span>
      </div>
      {header.showKtcaGrid && cats.length > 0 && (
        <table className="w-full border-collapse text-center text-xs">
          <thead>
            <tr>
              {cats.map((k) => (
                <th key={k} className="border border-slate-400 px-2 py-1 font-semibold">{KTCA_LABEL[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {cats.map((k) => (
                <td key={k} className="border border-slate-400 px-2 py-2">____ / {totals[k]}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
      <input
        aria-label="Instructions"
        placeholder="Instructions (optional)"
        className={`${input} text-sm italic text-slate-600`}
        value={header.instructions}
        onChange={(e) => onChange({ instructions: e.target.value })}
      />
      <div className="flex flex-wrap gap-4 text-xs text-slate-500 print:hidden">
        <label className="flex items-center gap-1">
          <input type="checkbox" className="accent-indigo-600" checked={header.showName} onChange={(e) => onChange({ showName: e.target.checked })} />
          Student name line
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" className="accent-indigo-600" checked={header.showKtcaGrid} onChange={(e) => onChange({ showKtcaGrid: e.target.checked })} />
          KTCA mark grid
        </label>
      </div>
    </header>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 rounded-lg border-2 border-dashed border-slate-200 p-10 text-center text-slate-500">
      <p className="text-lg font-medium">Pick one or more lessons from the sidebar</p>
      <p className="mt-1 text-sm">Questions appear here instantly, with an answer key that follows every swap and edit.</p>
    </div>
  );
}
