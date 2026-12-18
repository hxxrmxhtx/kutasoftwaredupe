import { describe, expect, it } from "vitest";
import { CURRICULUM, LESSON_INDEX } from "@/data/curriculum";
import { GENERATORS } from "@/generators";
import { LESSON_SOURCES } from "@/generators/lessonSources";
import { ensureBanks, generateProblem, lessonIsAvailable, RELABELLED } from "@/engine/problemEngine";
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

  it("Custom Mix with every KTCA category off makes no questions", () => {
    const items = buildWorksheet({ ...DEFAULT_CONFIG, mode: "custom", customKtca: { K: false, T: false, C: false, A: false } }, ["mpm2d-d1"], 3);
    expect(items).toEqual([]);
  });

  it("KTCA Application questions are real application items when the unit has them", { timeout: 60_000 }, async () => {
    // MPM2D Day 11 (rates and travel word problems) comes after earlier Unit 1 lessons with real A items.
    await ensureBanks(["mpm2d-d11", "mpm2d-d10"]);
    for (let seed = 1; seed <= 10; seed++) {
      const p = generateProblem({ lessonId: "mpm2d-d11", difficulty: "medium", ktca: "A", seed });
      expect(p, `seed ${seed}`).not.toBeNull();
      expect(p!.ktca).toBe("A");
    }
    // Day 1 has nothing earlier to borrow from: a routine question is marked as relabelled.
    const p = generateProblem({ lessonId: "mpm2d-d1", difficulty: "medium", ktca: "A", seed: 5 });
    expect(p && (RELABELLED.test(p.id) || p.ktca === "A")).toBe(true);
  });

  it("generators carry the unit their lesson belongs to", () => {
    for (const g of Object.values(GENERATORS)) {
      const ref = LESSON_INDEX[g.lessonId];
      if (ref) expect(g.unitId, g.lessonId).toBe(ref.unit.id);
    }
  });
});
