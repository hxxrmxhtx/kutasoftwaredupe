import { LESSON_INDEX } from "../../src/data/curriculum";
import type { CourseCode, Difficulty, KTCACategory } from "../../src/lib/types";
import { matchLessons } from "./lessonRules";

/**
 * Preliminary tagger. The daily lesson(s) come from the sorting rules in lessonRules.ts
 * (at most one lesson per course); difficulty and KTCA come from the prompt text and the
 * source's level hint. Output goes into a review file before promotion.
 */
export interface Classification {
  course: CourseCode;
  unitId: string;
  lessonId: string;
  difficulty: Difficulty;
  ktca: KTCACategory;
  score: number;
  matched: string[];
}

export function classifyKtca(prompt: string): KTCACategory {
  const text = prompt.replace(/\$[^$]*\$/g, " ");
  if (/\b(explain|describe|justify|in your own words|why)\b/i.test(text)) return "C";
  if (/\b(prove|show that|determine whether|find all|for what value|how many solutions)\b/i.test(text)) return "T";
  const words = text.split(/\s+/).filter((w) => /[a-z]{3,}/i.test(w)).length;
  if (words >= 18) return "A"; // contextual word problems
  return "K";
}

export function classifyDifficulty(prompt: string, ktca: KTCACategory, level?: number): Difficulty {
  if (level !== undefined) return level <= 2 ? "mild" : level === 3 ? "medium" : "spicy";
  if (ktca === "T" || ktca === "C") return "spicy";
  if (ktca === "A") return "medium";
  const math = (prompt.match(/\$[^$]*\$/g) ?? []).join("");
  const ops = (math.match(/\\frac|\\sqrt|\^|[+\-*/=]/g) ?? []).length;
  return ops <= 3 ? "mild" : ops <= 7 ? "medium" : "spicy";
}

/**
 * Every lesson the item belongs to. `context` is "<book> :: <section> | <objective>"
 * for OpenStax (see effectiveContext) or "<subject> | <chapter> | <section>" for WeBWorK.
 */
export function classify(input: { context: string; prompt: string; answer?: string; level?: number }): Classification[] {
  const ktca = classifyKtca(input.prompt);
  const difficulty = classifyDifficulty(input.prompt, ktca, input.level);
  return matchLessons(input.context, input.prompt, input.answer ?? "").flatMap((id) => {
    const ref = LESSON_INDEX[id];
    if (!ref) return [];
    return [{ course: ref.course.code, unitId: ref.unit.id, lessonId: id, ktca, difficulty, score: 3, matched: [`rule:${id}`] }];
  });
}
