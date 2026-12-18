"use client";

import { useEffect, useRef, useState } from "react";
import { MathLatex, MathText } from "@/components/MathText";
import { CURRICULUM, dayLabel } from "@/data/curriculum";
import { ensureBanks, generateProblem, lessonIsAvailable, skeletonKey } from "@/engine/problemEngine";
import { randomSeed } from "@/lib/rng";
import { DIFFICULTIES, DIFFICULTY_LABEL, type CourseCode, type Difficulty, type MathProblem } from "@/lib/types";

const DIFF_STYLE: Record<Difficulty, string> = {
  mild: "border-emerald-500 bg-emerald-50 text-emerald-800",
  medium: "border-amber-500 bg-amber-50 text-amber-800",
  spicy: "border-rose-500 bg-rose-50 text-rose-800",
};

const STORAGE_KEY = "ppg.practice.v1";

interface Prefs {
  course: CourseCode;
  lessonId: string;
  difficulty: Difficulty;
}

function availableLessons(course: CourseCode) {
  const c = CURRICULUM.find((x) => x.code === course)!;
  return c.units.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: `Unit ${u.number}: ${u.title}` }))).filter((l) => lessonIsAvailable(l.id));
}

function loadPrefs(): Prefs {
  const fallback: Prefs = { course: "MTH1W", lessonId: availableLessons("MTH1W")[0]?.id ?? "", difficulty: "mild" };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Prefs | null;
    if (saved && CURRICULUM.some((c) => c.code === saved.course) && availableLessons(saved.course).some((l) => l.id === saved.lessonId))
      return { ...fallback, ...saved };
  } catch {
    // ignore unreadable storage
  }
  return fallback;
}

/** Short source credit for a student: the licence still links to the full attribution. */
function SourceNote({ attribution }: { attribution: string }) {
  const url = attribution.match(/https?:\/\/\S+$/)?.[0];
  const label = attribution.match(/\b(OpenStax|WeBWorK)\b/)?.[0] ?? "Source";
  const licence = attribution.match(/\b(CC BY[-A-Z ]*\d\.\d|Creative Commons [A-Za-z-]+ \d\.\d [A-Za-z]*)/)?.[0];
  return (
    <p className="mt-3 text-xs text-slate-400" title={attribution}>
      Question from{" "}
      {url ? (
        <a className="underline" href={url} target="_blank" rel="noreferrer">
          {label}
        </a>
      ) : (
        label
      )}
      {licence ? ` (${licence.replace("Creative Commons Attribution-NonCommercial-ShareAlike", "CC BY-NC-SA")})` : ""}
    </p>
  );
}

/** Student self-practice: one problem at a time, no login, no AI. */
export function PracticeApp() {
  // Client-only component (see ClientOnly.tsx): localStorage and random seeds are fine here.
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const { course, lessonId, difficulty } = prefs;
  const lessons = availableLessons(course);
  const [problem, setProblem] = useState<MathProblem | null>(() =>
    lessonId ? generateProblem({ lessonId, difficulty, seed: randomSeed() }) : null,
  );
  const [revealed, setRevealed] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [score, setScore] = useState({ right: 0, tried: 0, streak: 0 });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Lessons served only from the textbook bank have nothing until their unit's shard loads.
  useEffect(() => {
    if (problem || !lessonId) return;
    let cancelled = false;
    void ensureBanks([lessonId]).then(() => {
      if (!cancelled) setProblem(generateProblem({ lessonId, difficulty, seed: randomSeed() }));
    });
    return () => {
      cancelled = true;
    };
  }, [problem, lessonId, difficulty]);

  // Problems seen recently for this lesson and difficulty, newest last, so "next" doesn't
  // bring one back after a single other problem.
  const recent = useRef<MathProblem[]>([]);
  const RECENT = 10;

  const next = async (lesson = lessonId, diff = difficulty, previous = problem) => {
    if (!lesson) return;
    await ensureBanks([lesson]);
    if (!previous) recent.current = [];
    else recent.current = [...recent.current, previous].slice(-RECENT);
    const keys = (ps: MathProblem[], skeleton: boolean) =>
      new Set(ps.flatMap((p) => [p.id, p.promptLatex, ...(skeleton ? [skeletonKey(p.promptLatex)] : [])]));
    // Widest net first; a lesson with few problems falls back to avoiding fewer of them.
    const attempts = [keys(recent.current, true), keys(recent.current, false), keys(recent.current.slice(-3), false), keys(recent.current.slice(-1), false)];
    let fresh: MathProblem | null = null;
    for (const [i, avoid] of attempts.entries()) {
      const p = generateProblem({ lessonId: lesson, difficulty: diff, seed: randomSeed(), avoid });
      if (p && (p.difficulty === diff || i === attempts.length - 1)) {
        fresh = p;
        break;
      }
      fresh ??= p;
    }
    setRepeating(Boolean(fresh && recent.current.some((p) => p.promptLatex === fresh.promptLatex)));
    setProblem(fresh);
    setRevealed(false);
    setShowSteps(false);
  };

  const choose = (patch: Partial<Prefs>) => {
    const nextPrefs = { ...prefs, ...patch };
    if (patch.course) nextPrefs.lessonId = availableLessons(patch.course)[0]?.id ?? "";
    setPrefs(nextPrefs);
    if (patch.course || patch.lessonId) setScore({ right: 0, tried: 0, streak: 0 });
    void next(nextPrefs.lessonId, nextPrefs.difficulty, null);
  };

  const mark = (gotIt: boolean) => {
    setScore((s) => ({ right: s.right + (gotIt ? 1 : 0), tried: s.tried + 1, streak: gotIt ? s.streak + 1 : 0 }));
    void next();
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-4 sm:p-8">
      <h1 className="text-2xl font-bold">Practice</h1>
      <p className="mt-1 text-sm text-slate-600">Choose your course, a lesson and how hard you want it. Work it out on paper, then check.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Course
          <select
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2 py-2"
            value={course}
            onChange={(e) => choose({ course: e.target.value as CourseCode })}
          >
            {CURRICULUM.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}: Grade {c.grade} {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Lesson
          <select
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2 py-2"
            value={lessonId}
            onChange={(e) => choose({ lessonId: e.target.value })}
          >
            {[...new Set(lessons.map((l) => l.unit))].map((unit) => (
              <optgroup key={unit} label={unit}>
                {lessons
                  .filter((l) => l.unit === unit)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {dayLabel(l)}: {l.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Difficulty">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={difficulty === d}
            onClick={() => choose({ difficulty: d })}
            className={`rounded-md border-2 px-3 py-2 text-sm font-semibold ${difficulty === d ? DIFF_STYLE[d] : "border-slate-200 bg-white text-slate-600"}`}
          >
            {DIFFICULTY_LABEL[d]}
          </button>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-live="polite">
        {problem ? (
          <>
            {score.tried > 0 && (
              <p className="mb-3 text-right text-xs text-slate-500">
                {score.right} of {score.tried} right
                {score.streak >= 3 ? ` · ${score.streak} in a row` : ""}
              </p>
            )}
            {repeating && (
              <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                You&apos;ve seen every {DIFFICULTY_LABEL[difficulty]} problem in this lesson, so they&apos;re coming round again.
                {difficulty !== "spicy" ? ` Try ${DIFFICULTY_LABEL[difficulty === "mild" ? "medium" : "spicy"]} for new ones.` : " Try another lesson for new ones."}
              </p>
            )}
            <div className="text-lg leading-relaxed">
              <MathText text={problem.promptLatex} />
            </div>
            <div className="mt-6">
              {revealed ? (
                <div className="rounded-lg bg-indigo-50 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Answer</div>
                  <div className="mt-1 text-lg">
                    <MathLatex latex={problem.answerLatex} />
                  </div>
                  {problem.solutionSteps && problem.solutionSteps.length > 0 && (
                    <div className="mt-3">
                      <button type="button" className="text-sm text-indigo-700 underline" onClick={() => setShowSteps((s) => !s)}>
                        {showSteps ? "Hide" : "Show"} steps
                      </button>
                      {showSteps && (
                        <ol className="mt-2 list-decimal space-y-1 pl-6">
                          {problem.solutionSteps.map((s, i) => (
                            <li key={i}>
                              <MathLatex latex={s} />
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => mark(true)}
                      className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      I got it
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(false)}
                      className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Not yet
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700"
                  >
                    Check answer
                  </button>
                  <button type="button" onClick={() => void next()} className="text-sm text-slate-500 underline hover:text-slate-700">
                    Skip this one
                  </button>
                </div>
              )}
            </div>
            {problem.attribution && <SourceNote attribution={problem.attribution} />}
          </>
        ) : (
          <p className="text-slate-500">{lessonId ? "Loading…" : "No practice is available for this course yet."}</p>
        )}
      </section>
    </main>
  );
}
