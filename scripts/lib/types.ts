import type { MathProblem } from "../../src/lib/types";

/** What every ingester / scraper emits before validation and tagging. */
export interface RawItem {
  sourceType: Exclude<MathProblem["sourceType"], "procedural" | "teacher_custom">;
  /** Stable id inside the source (module id + exercise id, file path, URL + index...). */
  sourceId: string;
  sourceUrl: string;
  license: string;
  attribution: string;
  /** Section / chapter / page title; used by the topic classifier. */
  context: string;
  promptLatex: string;
  answerLatex: string;
  /** Source-provided hints, e.g. WeBWorK Level or DBsection. */
  hints?: { level?: number; subject?: string; chapter?: string; section?: string; keywords?: string[] };
  /** Set by extractors when the item depends on a figure, table or graph we cannot reproduce. */
  needsMedia?: boolean;
  /** The answer was computed from the source's own formulas (e.g. an instantiated WeBWorK template). */
  verifiedBySource?: boolean;
}

export type Verification = "verified" | "unchecked";

export interface ReviewMeta {
  sourceId: string;
  sourceUrl: string;
  verification: Verification;
  classifier: { score: number; matched: string[] };
  hash: string;
}

export interface AcceptedItem {
  problem: MathProblem;
  review: ReviewMeta;
}

export interface RejectedItem {
  sourceId: string;
  sourceUrl: string;
  reason: string;
  promptLatex: string;
  answerLatex: string;
}
