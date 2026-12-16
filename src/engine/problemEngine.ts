import { GENERATORS } from "@/generators";
import { BANK_LESSONS, BANK_LOADERS } from "@/data/bank";
import { LESSON_INDEX } from "@/data/curriculum";
import { createRng } from "@/lib/rng";
import type { Difficulty, KTCACategory, MathProblem } from "@/lib/types";

/**
 * The single problem engine shared by the teacher builder and student practice.
 * Tier 1 (procedural generators) is synchronous; Tier 2/3 bank shards are loaded
 * lazily per unit with `ensureBanks` and then served from an in-memory cache.
 */

const bankCache = new Map<string, MathProblem[]>();

export async function ensureBanks(lessonIds: string[]): Promise<void> {
  const units = new Set<string>();
  for (const id of lessonIds) {
    const unitId = BANK_LESSONS[id] ?? LESSON_INDEX[id]?.unit.id;
    if (unitId && BANK_LOADERS[unitId] && !bankCache.has(unitId)) units.add(unitId);
  }
  await Promise.all(
    [...units].map(async (u) => {
      bankCache.set(u, await BANK_LOADERS[u]());
    }),
  );
}

function bankItems(lessonId: string): MathProblem[] {
  const unitId = BANK_LESSONS[lessonId] ?? LESSON_INDEX[lessonId]?.unit.id;
  if (!unitId) return [];
  return (bankCache.get(unitId) ?? []).filter((p) => p.lessonId === lessonId);
}

export function lessonIsAvailable(lessonId: string): boolean {
  return Boolean(GENERATORS[lessonId] || BANK_LESSONS[lessonId]);
}

export interface ProblemRequest {
  lessonId: string;
  difficulty: Difficulty;
  /** Desired KTCA category; if omitted any category is accepted. */
  ktca?: KTCACategory;
  /** Allowed categories (Custom Mix toggles). */
  allowedKtca?: KTCACategory[];
  seed: number;
  /** Problem ids already on the sheet, to avoid duplicates. */
  avoid?: Set<string>;
}

const DIFFICULTY_FALLBACK: Record<Difficulty, Difficulty[]> = {
  mild: ["mild", "medium", "spicy"],
  medium: ["medium", "mild", "spicy"],
  spicy: ["spicy", "medium", "mild"],
};

/**
 * The wording of a problem with its numbers taken out: two problems with the same
 * skeleton read as "the same question again" to students, so a sheet avoids that
 * while other templates are available.
 */
export const skeletonKey = (prompt: string) => `skeleton:${prompt.replace(/-?\d+(\.\d+)?/g, "#")}`;

const accepts = (p: MathProblem, req: ProblemRequest, strict = false) =>
  (!req.ktca || p.ktca === req.ktca) &&
  (!req.allowedKtca || req.allowedKtca.includes(p.ktca)) &&
  !req.avoid?.has(p.id) &&
  !req.avoid?.has(p.promptLatex) &&
  !(strict && req.avoid?.has(skeletonKey(p.promptLatex)));

/**
 * Produce one problem for a request. Tries the exact difficulty first, then nearby
 * difficulties, mixing in bank items when the lesson has them. If no source has the
 * requested KTCA category for "C", a procedural item is turned into a Communication
 * task by asking for a written explanation (the answer stays verified).
 */
export function generateProblem(req: ProblemRequest): MathProblem | null {
  const rng = createRng(req.seed);
  const gen = GENERATORS[req.lessonId];
  const bank = bankItems(req.lessonId);
  const difficulties = req.ktca ? DIFFICULTY_FALLBACK[req.difficulty] : [req.difficulty];

  for (const difficulty of difficulties) {
    const pool = rng.shuffle(bank.filter((p) => p.difficulty === difficulty));
    const preferBank = !gen || rng.chance(0.3);
    const fromBank = () => pool.find((p) => accepts(p, req, true)) ?? pool.find((p) => accepts(p, req));
    if (preferBank) {
      const hit = fromBank();
      if (hit) return { ...hit };
    }
    if (gen && gen.supportedDifficulties.includes(difficulty)) {
      // First look for a different template, then settle for different numbers.
      for (let i = 0; i < 60; i++) {
        const p = gen.generate(difficulty, Math.floor(rng.next() * 2 ** 31));
        if (accepts(p, req, i < 30)) return p;
      }
    }
    if (!preferBank) {
      const hit = fromBank();
      if (hit) return { ...hit };
    }
  }

  // Fallbacks when the requested category is not available for this lesson.
  const wantsC = req.ktca === "C" || (req.allowedKtca?.length === 1 && req.allowedKtca[0] === "C");
  const base = gen
    ? gen.generate(req.difficulty, Math.floor(rng.next() * 2 ** 31))
    : bank.find((p) => p.difficulty === req.difficulty) ?? bank[0];
  if (!base) return null;
  if (wantsC) {
    return {
      ...base,
      id: `${base.id}:C`,
      ktca: "C",
      promptLatex: `${base.promptLatex}\n\nExplain each step of your solution in words.`,
    };
  }
  if (req.ktca) return { ...base, ktca: req.ktca };
  return base;
}
