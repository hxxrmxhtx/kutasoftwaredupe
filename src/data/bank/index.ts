import type { MathProblem } from "@/lib/types";

/**
 * Lazy loaders for static problem bank shards (src/data/bank/<course>/<unit>.json).
 * Each shard becomes its own chunk, so the client only downloads the units it uses.
 * Ingestion scripts append entries here when they write a new shard.
 */
export const BANK_LOADERS: Record<string, () => Promise<MathProblem[]>> = {
  "mpm2d-quadratics": () => import("./MPM2D/mpm2d-quadratics.json").then((m) => m.default as MathProblem[]),
};

/** Lesson ids that have bank items, so the curriculum tree can mark them available before loading. */
export const BANK_LESSONS: Record<string, string> = {
  "mpm2d-quadratic-concepts": "mpm2d-quadratics",
};
