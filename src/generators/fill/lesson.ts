import { defineGenerator, type Built, type Check } from "../define";
import type { Rng } from "@/lib/rng";
import type { CourseCode, Difficulty, KTCACategory } from "@/lib/types";
import { LESSON_INDEX } from "@/data/curriculum";

/**
 * Compact generator definitions for the lessons filled in the "every lesson"
 * pass. Unit, course and title come from the curriculum so they never drift.
 * Each difficulty has several makers; one is picked per problem.
 */
export type Make = (rng: Rng) => Built;

export function lessonGen(lessonId: string, defaultKtca: KTCACategory, makers: Record<Difficulty, Make[]>) {
  const ref = LESSON_INDEX[lessonId];
  if (!ref) throw new Error(`unknown lesson ${lessonId}`);
  return defineGenerator(
    { lessonId, course: ref.course.code as CourseCode, unitId: ref.unit.id, title: ref.lesson.title, defaultKtca },
    (difficulty, rng) => rng.pick(makers[difficulty])(rng),
  );
}

/** A problem whose answer is a definition or fact the generator states directly. */
export const fact =
  (promptLatex: string, answerLatex: string, ktca: KTCACategory = "K", check: Check = { kind: "assert", ok: true, note: "stated fact" }): Make =>
  () => ({ promptLatex, answerLatex, ktca, check });

/** Several fixed facts at one difficulty: one is picked per problem. */
export const facts = (items: Array<[string, string]>, ktca: KTCACategory = "K"): Make[] => items.map(([p, a]) => fact(p, a, ktca));

/** Signed term helpers for writing prompts by hand. */
export const sgn = (n: number) => (n < 0 ? `- ${-n}` : `+ ${n}`);
export const co = (a: number, v: string) => (a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`);
export const ok = (cond: boolean, note: string): Check => ({ kind: "assert", ok: cond, note });
export const eq = (lhs: string, rhs: string, scope: Record<string, string> = {}): Check => ({ kind: "equation", lhs, rhs, scope });
export const num = (expr: string, expected: number, tol = 1e-9): Check => ({ kind: "numeric", expr, expected, tol });
