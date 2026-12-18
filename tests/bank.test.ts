import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { BANK_LESSONS, BANK_LOADERS } from "@/data/bank";
import { LESSON_INDEX } from "@/data/curriculum";
import { outOfScope } from "../scripts/lib/gradeRules";
import { answerToMixed, mathErrors } from "@/lib/renderMath";
import { DIFFICULTIES, KTCA_CATEGORIES, type MathProblem } from "@/lib/types";
import { worksheetToDocx, type DocxWorksheet } from "@/lib/exportDocx";

/** Every static bank shard must obey the schema, render in KaTeX and export to Word. */
describe("static problem banks", async () => {
  const shards = await Promise.all(Object.entries(BANK_LOADERS).map(async ([unitId, load]) => [unitId, await load()] as const));

  it("has at least one shard", () => {
    expect(shards.length).toBeGreaterThan(0);
  });

  for (const [unitId, items] of shards) {
    describe(unitId, () => {
      it("items obey the schema and carry attribution when ingested", () => {
        const ids = new Set<string>();
        for (const p of items as MathProblem[]) {
          expect(ids.has(p.id), `duplicate id ${p.id}`).toBe(false);
          ids.add(p.id);
          const ref = LESSON_INDEX[p.lessonId];
          expect(ref, `unknown lesson ${p.lessonId}`).toBeTruthy();
          expect(ref.unit.id).toBe(unitId);
          expect(p.unitId).toBe(unitId);
          expect(p.course).toBe(ref.course.code);
          expect(DIFFICULTIES).toContain(p.difficulty);
          expect(KTCA_CATEGORIES).toContain(p.ktca);
          expect(p.answerLatex.trim().length, p.id).toBeGreaterThan(0);
          if (p.sourceType !== "procedural" && p.sourceType !== "teacher_custom") expect(p.attribution, p.id).toBeTruthy();
          expect(BANK_LESSONS[p.lessonId]).toBe(unitId);
        }
      });

      it("items belong to their course and lesson", () => {
        for (const p of items as MathProblem[]) {
          const ref = LESSON_INDEX[p.lessonId];
          expect(outOfScope({ course: ref.course.code, ...ref.lesson }, p.promptLatex, p.answerLatex), `${p.id}: ${p.promptLatex}`).toBeNull();
        }
      });

      it("prompts and answers render in KaTeX", () => {
        for (const p of items as MathProblem[]) {
          expect(mathErrors(p.promptLatex), `${p.id} prompt`).toBeNull();
          expect(mathErrors(`$${p.answerLatex}$`), `${p.id} answer`).toBeNull();
          const wrapped = answerToMixed(p.answerLatex);
          expect(mathErrors(wrapped), `${p.id} wrapped answer`).toBeNull();
          expect(wrapped.replace(/\\\$/g, "").split("$").length % 2, `${p.id} unbalanced $: ${wrapped}`).toBe(1);
          if (!p.answerLatex.includes("\\$")) expect(wrapped, `${p.id} escaped $`).not.toMatch(/\\\$/);
        }
      });

      it("exports to Word with OMML equations", async () => {
        const ws: DocxWorksheet = {
          header: { school: "", courseCode: "", title: unitId, date: "", showName: true, showKtcaGrid: false, instructions: "" },
          columns: 1,
          workspaceLines: 0,
          sections: [
            {
              title: "",
              questions: (items as MathProblem[]).map((p, i) => ({
                number: i + 1,
                promptLatex: p.promptLatex,
                answerLatex: p.answerLatex,
                attribution: p.attribution,
              })),
            },
          ],
        };
        const buf = await worksheetToDocx(ws, "nodebuffer");
        const xml = await (await JSZip.loadAsync(buf)).file("word/document.xml")!.async("string");
        expect(xml).toContain("<m:oMath");
        if ((items as MathProblem[]).some((p) => p.attribution)) expect(xml).toContain("Sources");
      }, 60_000);
    });
  }
});
