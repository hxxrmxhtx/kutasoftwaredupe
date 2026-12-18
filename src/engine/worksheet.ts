import { createRng } from "@/lib/rng";
import { DIFFICULTIES, DIFFICULTY_LABEL, KTCA_CATEGORIES, KTCA_LABEL, type Difficulty, type KTCACategory, type MathProblem } from "@/lib/types";
import { generateProblem, skeletonKey } from "./problemEngine";

export type WorksheetMode = "daily" | "tiered" | "ktca" | "custom";

export const MODE_LABEL: Record<WorksheetMode, string> = {
  daily: "Daily Practice",
  tiered: "Mild / Medium / Spicy",
  ktca: "KTCA Quiz / Test",
  custom: "Custom Mix",
};

export interface ModeConfig {
  mode: WorksheetMode;
  /** Daily practice: total question count (50% mild, 35% medium, 15% spicy). */
  dailyTotal: number;
  /** Tiered sheet: questions per difficulty. */
  tieredCounts: Record<Difficulty, number>;
  /** KTCA quiz: questions per category and marks per question. */
  ktcaCounts: Record<KTCACategory, number>;
  ktcaMarks: Record<KTCACategory, number>;
  /** Custom mix: questions per difficulty and allowed categories. */
  customCounts: Record<Difficulty, number>;
  customKtca: Record<KTCACategory, boolean>;
}

export const DEFAULT_CONFIG: ModeConfig = {
  mode: "daily",
  dailyTotal: 12,
  tieredCounts: { mild: 6, medium: 6, spicy: 4 },
  ktcaCounts: { K: 6, T: 2, C: 2, A: 2 },
  ktcaMarks: { K: 1, T: 3, C: 2, A: 3 },
  customCounts: { mild: 4, medium: 4, spicy: 2 },
  customKtca: { K: true, T: true, C: true, A: true },
};

export interface WorksheetItem {
  uid: string;
  section: string;
  problem: MathProblem;
  /** Keep: locked items survive "Regenerate all". */
  locked: boolean;
  edited: boolean;
  /** The request used to make it, so Swap can make a sibling. */
  request: { lessonId: string; difficulty: Difficulty; ktca?: KTCACategory; allowedKtca?: KTCACategory[] };
}

export interface Slot {
  section: string;
  difficulty: Difficulty;
  ktca?: KTCACategory;
  allowedKtca?: KTCACategory[];
}

/** Split a total by percentages using largest remainders. */
export function splitCounts(total: number, weights: number[]): number[] {
  const raw = weights.map((w) => w * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left-- <= 0) break;
    out[i]++;
  }
  return out;
}

const KTCA_DIFFICULTY: Record<KTCACategory, Difficulty[]> = {
  K: ["mild", "medium"],
  T: ["spicy"],
  C: ["spicy", "medium"],
  A: ["medium", "spicy"],
};

/** The ordered list of question slots for a configuration. */
export function planSlots(config: ModeConfig): Slot[] {
  const slots: Slot[] = [];
  switch (config.mode) {
    case "daily": {
      const [mild, medium, spicy] = splitCounts(config.dailyTotal, [0.5, 0.35, 0.15]);
      for (let i = 0; i < mild; i++) slots.push({ section: "all", difficulty: "mild", ktca: "K" });
      for (let i = 0; i < medium; i++) slots.push({ section: "all", difficulty: "medium", allowedKtca: ["K", "A"] });
      for (let i = 0; i < spicy; i++) slots.push({ section: "all", difficulty: "spicy", allowedKtca: ["T", "C"] });
      break;
    }
    case "tiered":
      for (const d of DIFFICULTIES) for (let i = 0; i < config.tieredCounts[d]; i++) slots.push({ section: d, difficulty: d });
      break;
    case "ktca":
      for (const k of KTCA_CATEGORIES) {
        for (let i = 0; i < config.ktcaCounts[k]; i++) {
          const ds = KTCA_DIFFICULTY[k];
          slots.push({ section: k, difficulty: ds[i % ds.length], ktca: k });
        }
      }
      break;
    case "custom": {
      const allowed = KTCA_CATEGORIES.filter((k) => config.customKtca[k]);
      // Every category switched off means no questions, not "anything goes".
      if (!allowed.length) break;
      for (const d of DIFFICULTIES) {
        for (let i = 0; i < config.customCounts[d]; i++) {
          slots.push({ section: "all", difficulty: d, allowedKtca: allowed });
        }
      }
      break;
    }
  }
  return slots;
}

export interface SectionInfo {
  key: string;
  title: string;
  subtitle?: string;
}

export function sectionsFor(config: ModeConfig, items: WorksheetItem[]): SectionInfo[] {
  const used = new Set(items.map((i) => i.section));
  if (config.mode === "tiered") {
    return DIFFICULTIES.filter((d) => used.has(d)).map((d) => ({ key: d, title: DIFFICULTY_LABEL[d] }));
  }
  if (config.mode === "ktca") {
    return KTCA_CATEGORIES.filter((k) => used.has(k)).map((k) => {
      const n = items.filter((i) => i.section === k).length;
      const marks = config.ktcaMarks[k];
      return { key: k, title: KTCA_LABEL[k], subtitle: `${n} × ${marks} = ${n * marks} marks` };
    });
  }
  return used.size ? [{ key: "all", title: "" }] : [];
}

/** Mark totals per KTCA category for the header grid. */
export function ktcaTotals(config: ModeConfig, items: WorksheetItem[]): Record<KTCACategory, number> {
  const totals: Record<KTCACategory, number> = { K: 0, T: 0, C: 0, A: 0 };
  for (const it of items) {
    const marks = config.mode === "ktca" ? config.ktcaMarks[it.section as KTCACategory] ?? 1 : 1;
    totals[it.problem.ktca] += marks;
  }
  return totals;
}

let uidCounter = 0;
const newUid = () => `q${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

/**
 * Build a worksheet. Locked items from `previous` are kept in place (matched by
 * slot position within their section); everything else is regenerated.
 */
export function buildWorksheet(
  config: ModeConfig,
  lessonIds: string[],
  seed: number,
  previous: WorksheetItem[] = [],
): WorksheetItem[] {
  if (lessonIds.length === 0) return [];
  const rng = createRng(seed);
  const slots = planSlots(config);
  const lockedBySection = new Map<string, WorksheetItem[]>();
  for (const it of previous) {
    if (!it.locked) continue;
    lockedBySection.set(it.section, [...(lockedBySection.get(it.section) ?? []), it]);
  }
  const avoid = new Set<string>(
    previous.filter((p) => p.locked).flatMap((p) => [p.problem.id, p.problem.promptLatex, skeletonKey(p.problem.promptLatex)]),
  );
  const items: WorksheetItem[] = [];
  // Rotate lessons so a multi-lesson sheet mixes skills evenly.
  const lessonOrder = rng.shuffle(lessonIds);
  slots.forEach((slot, i) => {
    const locked = lockedBySection.get(slot.section);
    if (locked && locked.length) {
      items.push(locked.shift()!);
      return;
    }
    // Try each lesson starting from this slot's turn in the rotation.
    for (let j = 0; j < lessonOrder.length; j++) {
      const lessonId = lessonOrder[(i + j) % lessonOrder.length];
      const request = { lessonId, difficulty: slot.difficulty, ktca: slot.ktca, allowedKtca: slot.allowedKtca };
      const problem = generateProblem({ ...request, seed: Math.floor(rng.next() * 2 ** 31), avoid });
      if (problem) {
        avoid.add(problem.id);
        avoid.add(problem.id.replace(/:C$|:as-[KTCA]$/, ""));
        avoid.add(problem.promptLatex);
        avoid.add(skeletonKey(problem.promptLatex));
        items.push({ uid: newUid(), section: slot.section, problem, locked: false, edited: false, request });
        return;
      }
    }
  });
  // Locked items whose section no longer exists in the plan are appended to keep teacher work.
  for (const rest of lockedBySection.values()) items.push(...rest);
  return items;
}

/** Swap: a fresh problem for the same lesson / difficulty / category. */
export function swapItem(item: WorksheetItem, items: WorksheetItem[], seed: number): WorksheetItem {
  const avoid = new Set(items.flatMap((i) => [i.problem.id, i.problem.promptLatex, skeletonKey(i.problem.promptLatex)]));
  const problem = generateProblem({ ...item.request, seed, avoid }) ?? item.problem;
  return { ...item, uid: newUid(), problem, edited: false };
}
