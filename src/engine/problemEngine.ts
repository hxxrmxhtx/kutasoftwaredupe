import { GENERATORS } from "@/generators";
import { LESSON_SOURCES, type GenSource } from "@/generators/lessonSources";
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

/** Procedural sources for a daily lesson: its own generator plus any borrowed (filtered) ones. */
function sourcesFor(lessonId: string): GenSource[] {
  return [...(GENERATORS[lessonId] ? [{ gen: lessonId }] : []), ...(LESSON_SOURCES[lessonId] ?? [])].filter((s) => GENERATORS[s.gen]);
}

/**
 * One generated problem for a lesson at a difficulty, or null when none of its sources
 * produces a matching problem at that difficulty. Borrowed problems are relabelled with
 * the lesson's own id, course and unit.
 */
function generateForLesson(lessonId: string, difficulty: Difficulty, seed: number): MathProblem | null {
  const rng = createRng(seed);
  const sources = rng.shuffle(
    sourcesFor(lessonId).filter((s) => (s.difficulties ?? GENERATORS[s.gen].supportedDifficulties).includes(difficulty)),
  );
  for (const src of sources) {
    const gen = GENERATORS[src.gen];
    const filtered = Boolean(src.match || src.not);
    for (let i = 0; i < (filtered ? 40 : 1); i++) {
      const p = gen.generate(difficulty, Math.floor(rng.next() * 2 ** 31));
      if ((src.match && !src.match.test(p.promptLatex)) || (src.not && src.not.test(p.promptLatex))) continue;
      if (src.gen === lessonId) return p;
      const ref = LESSON_INDEX[lessonId];
      return { ...p, id: `${lessonId}~${p.id}`, lessonId, course: ref?.course.code ?? p.course, unitId: ref?.unit.id ?? p.unitId };
    }
  }
  return null;
}

export function lessonHasGenerator(lessonId: string): boolean {
  return sourcesFor(lessonId).length > 0;
}

const ownContent = (lessonId: string) => Boolean(lessonHasGenerator(lessonId) || BANK_LESSONS[lessonId]);

/** Review / quiz days draw from the other lessons of their unit. */
const isReviewDay = (lessonId: string) => /\breview\b|\bquiz\b/i.test(LESSON_INDEX[lessonId]?.lesson.title ?? "");

function reviewPeers(lessonId: string): string[] {
  const ref = LESSON_INDEX[lessonId];
  if (!ref || !isReviewDay(lessonId) || ownContent(lessonId)) return [];
  return ref.unit.lessons.map((l) => l.id).filter((id) => id !== lessonId && !isReviewDay(id) && ownContent(id));
}

export function lessonIsAvailable(lessonId: string): boolean {
  return ownContent(lessonId) || reviewPeers(lessonId).length > 0;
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
  /** Only return a problem whose own category is `ktca` (no relabelling fallback). */
  strictKtca?: boolean;
}

/** Suffix on the id of a problem that was given a category it was not written for. */
export const RELABELLED = /:as-[KTCA]$/;

/** Earlier (already taught) lessons of the same unit, nearest first. */
function earlierPeers(lessonId: string): string[] {
  const ref = LESSON_INDEX[lessonId];
  if (!ref) return [];
  const ids = ref.unit.lessons.map((l) => l.id);
  return ids.slice(0, ids.indexOf(lessonId)).reverse().filter((id) => !isReviewDay(id) && ownContent(id));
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

const notOnSheet = (p: MathProblem, req: ProblemRequest) => !req.avoid?.has(p.id) && !req.avoid?.has(p.promptLatex);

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
  const peers = reviewPeers(req.lessonId);
  if (peers.length) {
    for (const peer of rng.shuffle(peers).slice(0, 4)) {
      const p = generateProblem({ ...req, lessonId: peer, seed: Math.floor(rng.next() * 2 ** 31) });
      if (p) return { ...p, lessonId: req.lessonId };
    }
    return null;
  }
  const gen = lessonHasGenerator(req.lessonId);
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
    if (gen) {
      // First look for a different template, then settle for different numbers.
      for (let i = 0; i < 60; i++) {
        const p = generateForLesson(req.lessonId, difficulty, Math.floor(rng.next() * 2 ** 31));
        if (!p) break;
        if (accepts(p, req, i < 30)) return p;
      }
    }
    if (!preferBank) {
      const hit = fromBank();
      if (hit) return { ...hit };
    }
  }

  if (req.strictKtca) return null;
  // No real Application / Thinking question in this lesson: borrow one from a lesson
  // the class has already done in this unit before relabelling a routine question.
  if (req.ktca === "A" || req.ktca === "T") {
    for (const peer of earlierPeers(req.lessonId).slice(0, 6)) {
      const p = generateProblem({ ...req, lessonId: peer, strictKtca: true, seed: Math.floor(rng.next() * 2 ** 31) });
      if (p) return p;
    }
  }

  // Fallbacks when the requested category is not available for this lesson.
  const wantsC = req.ktca === "C" || (req.allowedKtca?.length === 1 && req.allowedKtca[0] === "C");
  let base: MathProblem | null | undefined = null;
  // A lesson whose sources only cover some difficulties borrows from the nearest one.
  for (const d of DIFFICULTY_FALLBACK[req.difficulty]) {
    if (base) break;
    const pool = rng.shuffle(bank.filter((p) => p.difficulty === d));
    base = pool.find((p) => accepts(p, req)) ?? null;
    for (let i = 0; gen && !base && i < 30; i++) {
      const p = generateForLesson(req.lessonId, d, Math.floor(rng.next() * 2 ** 31));
      if (!p) break;
      if (accepts(p, req, i < 15)) base = p;
    }
  }
  // Never hand back a problem the sheet already has: a shorter sheet beats a repeated question.
  base ??=
    bank.find((p) => p.difficulty === req.difficulty && notOnSheet(p, req)) ??
    bank.find((p) => notOnSheet(p, req)) ??
    (gen ? generateForLesson(req.lessonId, req.difficulty, req.seed) : null);
  if (base && req.avoid?.has(base.promptLatex)) base = null;
  if (!base) return null;
  if (wantsC) {
    return {
      ...base,
      id: `${base.id}:C`,
      ktca: "C",
      promptLatex: `${base.promptLatex}\n\nExplain each step of your solution in words.`,
    };
  }
  if (req.ktca && base.ktca !== req.ktca) return { ...base, id: `${base.id}:as-${req.ktca}`, ktca: req.ktca };
  return base;
}
