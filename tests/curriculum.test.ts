import { describe, expect, it } from "vitest";
import { CURRICULUM, LESSON_INDEX } from "@/data/curriculum";
import { GENERATORS } from "@/generators";
import { LESSON_SOURCES } from "@/generators/lessonSources";
import { ensureBanks, generateProblem, lessonIsAvailable } from "@/engine/problemEngine";
import { DIFFICULTIES } from "@/lib/types";
import { buildWorksheet, DEFAULT_CONFIG } from "@/engine/worksheet";

const lessons = CURRICULUM.flatMap((c) => c.units.flatMap((u) => u.lessons));

describe("Ontario course outline", () => {
  it("has every course and unit from the outline", () => {
    expect(CURRICULUM.map((c) => c.code)).toEqual(["MTH1W", "MPM2D", "MCR3U", "MHF4U", "MCV4U", "MDM4U"]);
    expect(CURRICULUM.reduce((n, c) => n + c.units.length, 0)).toBe(49);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  });

  it("borrowed generator sources point at real lessons and generators, and each yields problems", () => {
    for (const [lessonId, sources] of Object.entries(LESSON_SOURCES)) {
      expect(LESSON_INDEX[lessonId], lessonId).toBeDefined();
      for (const s of sources) {
        const gen = GENERATORS[s.gen];
        expect(gen, `${lessonId} -> ${s.gen}`).toBeDefined();
        let hits = 0;
        for (const d of s.difficulties ?? gen.supportedDifficulties)
          for (let seed = 1; seed < 120 && hits < 3; seed++) {
            const p = gen.generate(d, seed);
            if ((!s.match || s.match.test(p.promptLatex)) && !(s.not && s.not.test(p.promptLatex))) hits++;
          }
        expect(hits, `${lessonId} <- ${s.gen} never matches its filter`).toBeGreaterThan(0);
      }
    }
  });

  it("every lesson marked available produces a problem at every difficulty, labelled with that lesson", { timeout: 120_000 }, async () => {
    const available = lessons.filter((l) => lessonIsAvailable(l.id));
    expect(available.length).toBeGreaterThan(350);
    await ensureBanks(available.map((l) => l.id));
    for (const l of available) {
      for (const difficulty of DIFFICULTIES) {
        const p = generateProblem({ lessonId: l.id, difficulty, seed: 12345 });
        expect(p, `${l.id} ${difficulty}`).not.toBeNull();
        expect(p!.lessonId).toBe(l.id);
        expect(p!.course).toBe(LESSON_INDEX[l.id].course.code);
      }
    }
  });

  it("a worksheet never repeats a question, even when a lesson runs out of different problems", { timeout: 120_000 }, async () => {
    const available = lessons.filter((l) => lessonIsAvailable(l.id));
    await ensureBanks(available.map((l) => l.id));
    for (const l of available) {
      for (const mode of ["daily", "tiered", "ktca"] as const) {
        const items = buildWorksheet({ ...DEFAULT_CONFIG, mode }, [l.id], 7);
        const prompts = items.map((i) => i.problem.promptLatex);
        expect(new Set(prompts).size, `${l.id} ${mode}`).toBe(prompts.length);
      }
    }
  });

  it("generators carry the unit their lesson belongs to", () => {
    for (const g of Object.values(GENERATORS)) {
      const ref = LESSON_INDEX[g.lessonId];
      if (ref) expect(g.unitId, g.lessonId).toBe(ref.unit.id);
    }
  });
});
