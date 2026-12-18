"use client";

import { useMemo, useState } from "react";
import { CURRICULUM, dayLabel } from "@/data/curriculum";
import { lessonIsAvailable } from "@/engine/problemEngine";

interface Props {
  selected: string[];
  onChange: (ids: string[]) => void;
}

/**
 * Sidebar tree: Course -> Unit -> daily lesson, with multi-select checkboxes.
 * Units fold so a course's 80+ lessons stay manageable; a search box filters by
 * lesson title or concepts; "Select unit" ticks every lesson in a unit that has problems.
 */
export function CurriculumTree({ selected, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const c of CURRICULUM) {
      for (const u of c.units) {
        if (u.lessons.some((l) => selected.includes(l.id))) {
          init[c.code] = true;
          init[u.id] = true;
        }
      }
    }
    if (!CURRICULUM.some((c) => init[c.code])) init[CURRICULUM[1].code] = true;
    return init;
  });
  const available = useMemo(() => {
    const m: Record<string, boolean> = {};
    for (const c of CURRICULUM) for (const u of c.units) for (const l of u.lessons) m[l.id] = lessonIsAvailable(l.id);
    return m;
  }, []);

  const q = query.trim().toLowerCase();
  const matches = (title: string, concepts: string) => !q || title.toLowerCase().includes(q) || concepts.toLowerCase().includes(q);
  const flip = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  const setMany = (ids: string[], on: boolean) =>
    onChange(on ? [...new Set([...selected, ...ids])] : selected.filter((s) => !ids.includes(s)));

  return (
    <nav aria-label="Curriculum" className="space-y-1 text-sm">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search lessons (e.g. sine law)"
        aria-label="Search lessons"
        className="mb-2 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
      />
      {CURRICULUM.map((course) => {
        const lessons = course.units.flatMap((u) => u.lessons);
        const hits = course.units.filter((u) => u.lessons.some((l) => matches(l.title, l.concepts)));
        if (q && hits.length === 0) return null;
        const isOpen = q ? true : open[course.code];
        const count = lessons.filter((l) => selected.includes(l.id)).length;
        return (
          <div key={course.code}>
            <button
              type="button"
              onClick={() => flip(course.code)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left font-semibold hover:bg-slate-100"
              aria-expanded={isOpen}
            >
              <span>
                <span className="text-slate-400">{isOpen ? "▾" : "▸"}</span> {course.code}{" "}
                <span className="font-normal text-slate-500">
                  Gr {course.grade} · {course.title}
                </span>
              </span>
              {count > 0 && <span className="rounded-full bg-indigo-600 px-2 text-xs text-white">{count}</span>}
            </button>
            {isOpen && (
              <div className="ml-3 border-l border-slate-200 pl-2">
                {hits.map((unit) => {
                  const unitOpen = q ? true : open[unit.id];
                  const shown = unit.lessons.filter((l) => matches(l.title, l.concepts));
                  const ready = unit.lessons.filter((l) => available[l.id]).map((l) => l.id);
                  const picked = unit.lessons.filter((l) => selected.includes(l.id)).length;
                  const all = ready.length > 0 && ready.every((id) => selected.includes(id));
                  return (
                    <div key={unit.id} className="py-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => flip(unit.id)}
                          aria-expanded={unitOpen}
                          className="flex-1 rounded px-1 py-1 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <span className="text-slate-400">{unitOpen ? "▾" : "▸"}</span> Unit {unit.number}: {unit.title}
                          <span className="ml-1 font-normal text-slate-400">
                            ({ready.length}/{unit.lessons.length})
                          </span>
                          {picked > 0 && <span className="ml-1 rounded-full bg-indigo-100 px-1.5 text-indigo-700">{picked}</span>}
                        </button>
                        {unitOpen && ready.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setMany(ready, !all)}
                            className="shrink-0 rounded px-1 text-[11px] text-indigo-600 hover:underline"
                          >
                            {all ? "Clear unit" : "Select unit"}
                          </button>
                        )}
                      </div>
                      {unitOpen &&
                        shown.map((lesson) => {
                          const ok = available[lesson.id];
                          return (
                            <label
                              key={lesson.id}
                              className={`ml-3 flex items-start gap-2 rounded px-1 py-0.5 ${ok ? "cursor-pointer hover:bg-slate-50" : "cursor-not-allowed text-slate-400"}`}
                              title={ok ? lesson.concepts : `${lesson.concepts} (no practice problems for this lesson yet)`}
                            >
                              <input
                                type="checkbox"
                                className="mt-0.5 accent-indigo-600"
                                disabled={!ok}
                                checked={selected.includes(lesson.id)}
                                onChange={() => toggle(lesson.id)}
                              />
                              <span>
                                <span className={`mr-1 text-[11px] ${lesson.enhanced ? "text-amber-600" : "text-slate-400"}`}>{dayLabel(lesson)}</span>
                                {lesson.title}
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {q && !CURRICULUM.some((c) => c.units.some((u) => u.lessons.some((l) => matches(l.title, l.concepts)))) && (
        <p className="px-2 py-1 text-sm text-slate-500">No lessons match &ldquo;{query.trim()}&rdquo;. Try a shorter word, such as &ldquo;factor&rdquo;.</p>
      )}
    </nav>
  );
}
