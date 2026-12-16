import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { GENERATORS } from "@/generators";
import { DIFFICULTIES } from "@/lib/types";
import { docxSafeMarkdown, toDocxSafeLatex, worksheetToDocx, worksheetToMarkdown, type DocxWorksheet } from "@/lib/exportDocx";
import bank from "@/data/bank/MPM2D/mpm2d-quadratics.json";

function sheetFor(problems: Array<{ promptLatex: string; answerLatex: string }>, columns: 1 | 2): DocxWorksheet {
  return {
    header: {
      school: "Test S.S.",
      courseCode: "MPM2D",
      title: "Export test",
      date: "",
      showName: true,
      showKtcaGrid: true,
      instructions: "Show all work.",
    },
    columns,
    workspaceLines: 2,
    ktcaTotals: { K: 4, T: 3, C: 2, A: 1 },
    sections: [{ title: "Knowledge", subtitle: "4 marks", questions: problems.map((p, i) => ({ number: i + 1, ...p })) }],
  };
}

describe("Word export", () => {
  it("compiles every generator's LaTeX into native OMML equations", async () => {
    const problems = Object.values(GENERATORS).flatMap((g) =>
      DIFFICULTIES.flatMap((d) => [11, 22, 33, 44].map((s) => g.generate(d, s))),
    );
    const all = [...problems, ...bank];
    const buf = await worksheetToDocx(sheetFor(all, 2), "nodebuffer");
    const zip = await JSZip.loadAsync(buf);
    const xml = await zip.file("word/document.xml")!.async("string");
    const mathCount = (xml.match(/<m:oMath>/g) ?? []).length;
    const expectedMin = all.length; // at least one equation per answer
    expect(mathCount).toBeGreaterThanOrEqual(expectedMin);
    expect(xml).toContain('w:num="2"'); // two-column workspace
    expect(xml).toContain("Answer Key");
    expect((xml.match(/<w:sectPr/g) ?? []).length).toBe(3);
    // No raw LaTeX should leak into Word as plain text runs.
    const textRuns = [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" ");
    expect(textRuns).not.toMatch(/\\frac|\\sqrt|\\left|\\vec|\\text/);
    expect(textRuns).not.toMatch(/\$[^0-9]/); // only money amounts may contain "$"
    // Command names that @m2d/math could not convert would leak into equation text.
    const mathText = [...xml.matchAll(/<m:t[^>]*>([^<]*)<\/m:t>/g)].map((m) => m[1]).join("");
    for (const cmd of ["frac", "sqrt", "binom", "quad", "vec", "triangle", "Rightarrow", "left", "right", "circ", "angle", "approx", "cdot", "text", "implies", "theta"]) {
      expect(mathText, `unconverted \\${cmd}`).not.toContain(cmd);
    }
    expect(xml).toContain('<m:chr m:val="\u20D7"/>'); // vector arrows
    expect(xml).not.toContain('<m:chr m:val="^"/>');
  });

  it("rewrites LaTeX that Word math cannot represent", () => {
    expect(toDocxSafeLatex("\\binom{8}{3} \\quad \\dfrac{1}{2} \\Rightarrow \\vec{u}")).toBe("C(8,3)\\  \\frac{1}{2}\\implies \\hat{u}");
    expect(toDocxSafeLatex("x^2 + 7x - 12 = 0, \\text{ so } x \\cdot y")).toBe("x^2+7x-12=0,\\text{ so } x \\cdot y");
    expect(docxSafeMarkdown("costs \\$5 and $\\binom{5}{2}$")).toBe("costs \\$5 and $C(5,2)$");
  });

  it("keeps question numbers and answer numbers aligned", () => {
    const md = worksheetToMarkdown(sheetFor([{ promptLatex: "Solve $x + 1 = 2$", answerLatex: "x = 1" }], 1));
    expect(md.body).toContain("**1.** Solve $x + 1 = 2$");
    expect(md.key).toContain("**1.** $x = 1$");
  });
});
