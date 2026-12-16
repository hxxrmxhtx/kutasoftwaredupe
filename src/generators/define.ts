import type { CourseCode, Difficulty, KTCACategory, MathProblem, ProceduralGenerator } from "@/lib/types";
import { createRng, randomSeed, type Rng } from "@/lib/rng";

/**
 * Machine-checkable description of why an answer is correct. Generators emit
 * these as plain data (mathjs syntax strings) so the client bundle never has to
 * ship mathjs; the test suite and `npm run verify` evaluate them with mathjs.
 */
export type Check =
  /** lhs = rhs holds exactly (rational arithmetic) under the given scope ("3/4" style values). */
  | { kind: "equation"; lhs: string; rhs: string; scope: Record<string, string> }
  /** Two expressions agree at many random rational points. */
  | { kind: "equivalent"; a: string; b: string; vars: string[] }
  /** df is the derivative of f with respect to `variable`. */
  | { kind: "derivative"; f: string; df: string; variable: string }
  /** expr evaluates (floating point) to `expected` within `tol`. */
  | { kind: "numeric"; expr: string; expected: number; tol: number }
  /** An independent brute-force assertion computed by the generator. */
  | { kind: "assert"; ok: boolean; note: string }
  | { kind: "all"; checks: Check[] };

export interface Built {
  promptLatex: string;
  answerLatex: string;
  ktca: KTCACategory;
  solutionSteps?: string[];
  check: Check;
}

export interface GeneratorMeta {
  lessonId: string;
  course: CourseCode;
  unitId: string;
  title: string;
  defaultKtca: KTCACategory;
  supportedDifficulties?: Difficulty[];
}

export interface CheckedGenerator extends ProceduralGenerator {
  generateChecked: (difficulty: Difficulty, seed?: number) => { problem: MathProblem; check: Check };
}

export function defineGenerator(
  meta: GeneratorMeta,
  build: (difficulty: Difficulty, rng: Rng) => Built,
): CheckedGenerator {
  const supportedDifficulties = meta.supportedDifficulties ?? ["mild", "medium", "spicy"];
  const generateChecked = (difficulty: Difficulty, seed: number = randomSeed()) => {
    const built = build(difficulty, createRng(seed));
    const problem: MathProblem = {
      id: `${meta.lessonId}:${difficulty}:${seed}`,
      course: meta.course,
      unitId: meta.unitId,
      lessonId: meta.lessonId,
      difficulty,
      ktca: built.ktca,
      sourceType: "procedural",
      promptLatex: built.promptLatex,
      answerLatex: built.answerLatex,
      ...(built.solutionSteps ? { solutionSteps: built.solutionSteps } : {}),
    };
    return { problem, check: built.check };
  };
  return {
    lessonId: meta.lessonId,
    course: meta.course,
    unitId: meta.unitId,
    title: meta.title,
    supportedDifficulties,
    defaultKtca: meta.defaultKtca,
    generate: (difficulty, seed) => generateChecked(difficulty, seed).problem,
    generateChecked,
  };
}
