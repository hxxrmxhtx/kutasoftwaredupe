/**
 * Universal OpenKuta schema. Every generator, bank shard, ingestion script and
 * scraper must produce objects that satisfy these types exactly.
 */
export type Difficulty = "mild" | "medium" | "spicy";
export type KTCACategory = "K" | "T" | "C" | "A";
export type CourseCode = "MTH1W" | "MPM2D" | "MCR3U" | "MHF4U" | "MCV4U" | "MDM4U";

export interface MathProblem {
  id: string;
  course: CourseCode;
  unitId: string;
  lessonId: string;
  difficulty: Difficulty;
  ktca: KTCACategory;
  sourceType: "procedural" | "openstax" | "webwork" | "scraped_oer" | "teacher_custom";
  promptLatex: string; // Markdown + $...$ / $$...$$ LaTeX
  answerLatex: string; // Verified final answer in LaTeX
  solutionSteps?: string[]; // Optional worked steps
  attribution?: string; // Required for CC-licensed ingested items
}

export interface ProceduralGenerator {
  lessonId: string;
  course: CourseCode;
  unitId: string;
  title: string;
  supportedDifficulties: Difficulty[];
  defaultKtca: KTCACategory;
  generate: (difficulty: Difficulty, seed?: number) => MathProblem;
}

export const DIFFICULTIES: Difficulty[] = ["mild", "medium", "spicy"];
export const KTCA_CATEGORIES: KTCACategory[] = ["K", "T", "C", "A"];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  mild: "Mild",
  medium: "Medium",
  spicy: "Spicy",
};

export const KTCA_LABEL: Record<KTCACategory, string> = {
  K: "Knowledge & Understanding",
  T: "Thinking",
  C: "Communication",
  A: "Application",
};
