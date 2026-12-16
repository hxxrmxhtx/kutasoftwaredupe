"use client";

import { useState } from "react";
import { MathLatex, MathText } from "@/components/MathText";
import { CURRICULUM } from "@/data/curriculum";
import { ensureBanks, generateProblem, lessonIsAvailable } from "@/engine/problemEngine";
import { randomSeed } from "@/lib/rng";
import { DIFFICULTIES, DIFFICULTY_LABEL, KTCA_LABEL, type CourseCode, type Difficulty, type MathProblem } from "@/lib/types";

const DIFF_STYLE: Record<Difficulty, string> = {
  mild: "border-emerald-500 bg-emerald-50 text-emerald-800",
  medium: "border-amber-500 bg-amber-50 text-amber-800",
  spicy: "border-rose-500 bg-rose-50 text-rose-800",
};

/** Student self-practice: one problem at a time, no login, no AI. */
export function PracticeApp() {
  const [course, setCourse] = useState<CourseCode>("MPM2D");
  const courseObj = CURRICULUM.find((c) => c.code === course)!;
  const lessons = courseObj.units.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.title }))).filter((l) => lessonIsAvailable(l.id));
  const [lessonId, setLessonId] = useState(lessons[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>("mild");
  // Client-only component, so a random first problem is fine here.
  const [problem, setProblem] = useState<MathProblem | null>(() =>
    lessonId ? generateProblem({ lessonId, difficulty: "mild", seed: randomSeed() }) : null,
  );
  const [revealed, setRevealed] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [count, setCount] = useState(0);

  const next = async (lesson = lessonId, diff = difficulty, previous = problem) => {
    if (!lesson) return;
    await ensureBanks([lesson]);
    const avoid = new Set(previous ? [previous.id, previous.promptLatex] : []);
    setProblem(generateProblem({ lessonId: lesson, difficulty: diff, seed: randomSeed(), avoid }));
    setRevealed(false);
    setShowSteps(false);
  };

  const pickCourse = (c: CourseCode) => {
    setCourse(c);
    const first = CURRICULUM.find((x) => x.code === c)!.units.flatMap((u) => u.lessons).find((l) => lessonIsAvailable(l.id));
    setLessonId(first?.id ?? "");
    setCount(0);
    void next(first?.id ?? "", difficulty, null);
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-4 sm:p-8">
      <h1 className="text-2xl font-bold">Self-practice</h1>
      <p className="mt-1 text-sm text-slate-600">Pick a course, a lesson and a spice level. No account, nothing to type: just practise.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Course
          <select
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2 py-2"
            value={course}
            onChange={(e) => pickCourse(e.target.value as CourseCode)}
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
            onChange={(e) => {
              setLessonId(e.target.value);
              setCount(0);
              void next(e.target.value, difficulty, null);
            }}
          >
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.unit}: {l.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Difficulty">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={difficulty === d}
            onClick={() => {
              setDifficulty(d);
              void next(lessonId, d, null);
            }}
            className={`flex-1 rounded-md border-2 px-3 py-2 text-sm font-semibold ${difficulty === d ? DIFF_STYLE[d] : "border-slate-200 bg-white text-slate-600"}`}
          >
            {DIFFICULTY_LABEL[d]} {d === "mild" ? "🌶" : d === "medium" ? "🌶🌶" : "🌶🌶🌶"}
          </button>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm" aria-live="polite">
        {problem ? (
          <>
            <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
              <span>Problem {count + 1}</span>
              <span title={KTCA_LABEL[problem.ktca]}>{KTCA_LABEL[problem.ktca]}</span>
            </div>
            <div className="text-lg leading-relaxed">
              <MathText text={problem.promptLatex} />
            </div>
            <div className="mt-6 min-h-12">
              {revealed ? (
                <div className="rounded-lg bg-indigo-50 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Final answer</div>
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
                  {problem.attribution && <p className="mt-2 text-xs text-slate-500">{problem.attribution}</p>}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="rounded-md border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  Reveal final answer
                </button>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCount((c) => c + 1);
                  void next();
                }}
                className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700"
              >
                Next problem →
              </button>
            </div>
          </>
        ) : (
          <p className="text-slate-500">{lessonId ? "Loading…" : "No practice is available for this course yet."}</p>
        )}
      </section>
    </main>
  );
}
