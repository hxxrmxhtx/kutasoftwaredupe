"use client";

import { useState } from "react";
import { CURRICULUM } from "@/data/curriculum";
import { lessonIsAvailable } from "@/engine/problemEngine";

interface Props {
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** Sidebar tree: Course -> Unit -> Lesson with multi-select checkboxes. */
export function CurriculumTree({ selected, onChange }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const c of CURRICULUM) {
      if (c.units.some((u) => u.lessons.some((l) => selected.includes(l.id)))) init[c.code] = true;
    }
    if (Object.keys(init).length === 0) init[CURRICULUM[1].code] = true;
    return init;
  });
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <nav aria-label="Curriculum" className="space-y-1 text-sm">
      {CURRICULUM.map((course) => {
        const isOpen = open[course.code];
        const count = course.units.flatMap((u) => u.lessons).filter((l) => selected.includes(l.id)).length;
        return (
          <div key={course.code}>
            <button
              type="button"
              onClick={() => setOpen((o) => ({ ...o, [course.code]: !o[course.code] }))}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left font-semibold hover:bg-slate-100"
              aria-expanded={isOpen}
            >
              <span>
                <span className="text-slate-400">{isOpen ? "▾" : "▸"}</span> {course.code}{" "}
                <span className="font-normal text-slate-500">Gr {course.grade} · {course.title}</span>
              </span>
              {count > 0 && <span className="rounded-full bg-indigo-600 px-2 text-xs text-white">{count}</span>}
            </button>
            {isOpen && (
              <div className="ml-3 border-l border-slate-200 pl-2">
                {course.units.map((unit) => (
                  <div key={unit.id} className="py-1">
                    <div className="px-1 text-xs font-medium uppercase tracking-wide text-slate-500">{unit.title}</div>
                    {unit.lessons.map((lesson) => {
                      const available = lessonIsAvailable(lesson.id);
                      return (
                        <label
                          key={lesson.id}
                          className={`flex items-start gap-2 rounded px-1 py-1 ${available ? "cursor-pointer hover:bg-slate-50" : "cursor-not-allowed text-slate-400"}`}
                          title={available ? undefined : "Coming soon"}
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 accent-indigo-600"
                            disabled={!available}
                            checked={selected.includes(lesson.id)}
                            onChange={() => toggle(lesson.id)}
                          />
                          <span>
                            {lesson.title}
                            {!available && <span className="ml-1 text-[10px] uppercase">soon</span>}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
