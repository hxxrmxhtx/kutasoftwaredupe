import { LESSON_INDEX } from "../../src/data/curriculum";
import type { CourseCode, Difficulty, KTCACategory } from "../../src/lib/types";

/**
 * Rule-based preliminary tagger. Each rule scores keyword hits in the item's
 * context (section title) and text; the best lesson wins if it clears a minimum
 * score. Output is preliminary and goes into a review file before promotion.
 */
interface Rule {
  lessonId: string;
  /** Strong signals (usually section titles), worth 3 points each. */
  strong: RegExp[];
  /** Weak signals in the problem text, worth 1 point each. */
  weak: RegExp[];
  /** The prompt must match this for the rule to apply at all. */
  require?: RegExp;
  /** A prompt matching this disqualifies the rule. */
  exclude?: RegExp;
  /** A context (section title) matching this disqualifies the rule. */
  excludeContext?: RegExp;
}

const OUT_OF_SCOPE = /complex numbers?|imaginary|polar|\bcis\b|parametric|matri(x|ces)|conic|ellipse|hyperbola|sequence|series|integral|antiderivative|limit|vector fields?/i;
/** Out-of-course topics spotted in the problem text itself (mixed review sections carry a misleading chapter title). */
const OUT_OF_SCOPE_PROMPT = /\b(sequence|series|arithmetic\?|geometric\?|vector field|matrix|imaginary|complex number)\b|\\sum|\\int|\\lim/i;

const RULES: Rule[] = [
  { lessonId: "mth1w-exponent-laws", strong: [/exponent(s|ial notation)? (laws|rules|propert)/i, /rules? (of|for) exponents/i], weak: [/simplify/i, /\^\{?-?\d/] },
  { lessonId: "mth1w-scientific-notation", strong: [/scientific notation/i], weak: [/\\times 10\^/], require: /scientific notation|standard notation|decimal (form|notation)|\\times 10\^/i },
  { lessonId: "mth1w-solve-linear", strong: [/linear equations? in one variable/i, /solving linear equations/i, /solve equations (using|with)/i], weak: [/solve/i, /^[^=]*=[^=]*$/], require: /=/, exclude: /\^\{?[2-9]|\\sqrt|\|/ },
  { lessonId: "mth1w-simplify-expressions", strong: [/algebraic expressions/i, /polynomials?$/i], weak: [/simplify/i, /expand/i], require: /\$[^$]*[a-z]/, exclude: /calculator|evaluate the following|multiplicative inverse|additive inverse|opposite of/i },
  { lessonId: "mth1w-slope", strong: [/slope/i, /rate of change/i], weak: [/points?\s*\(/i, /slope/i] },
  { lessonId: "mth1w-graphing-lines", strong: [/linear functions?/i, /graphs? of linear/i, /intercepts?/i], weak: [/intercept/i, /parallel|perpendicular/i], exclude: /\^\{?[2-9]|parabola|quadratic/i },
  { lessonId: "mpm2d-linear-systems", strong: [/systems? of linear equations/i, /linear systems?/i], weak: [/system/i, /,\\ /], exclude: /(^|[^a-z\\])z($|[^a-z])|three variables|nonlinear|x\^2|y\^2/i },
  { lessonId: "mpm2d-factor-quadratics", strong: [/factoring/i, /factor(ing)? (polynomials|trinomials)/i, /greatest common factor|factor by grouping|special products/i], weak: [/factor/i, /x\^2/], exclude: /\bsolve\b|best method|identify|multiply|\^\{?3|cubes/i },
  { lessonId: "mpm2d-solve-quadratic", strong: [/quadratic equations/i], weak: [/x\^2/, /solve/i], require: /=/, exclude: /maximum|minimum|vertex/i, excludeContext: /maximum|minimum|vertex/i },
  { lessonId: "mpm2d-vertex-form", strong: [/completing the square/i, /vertex form|standard form of a quadratic/i], weak: [/vertex/i, /maximum|minimum/i] },
  { lessonId: "mpm2d-trig-ratios", strong: [/right triangle trigonometry/i, /trigonometric ratios/i], weak: [/right triangle/i, /\\(sin|cos|tan)/], require: /\\(sin|cos|tan)|angle|triangle|elevation|depression|ladder|hypotenuse/i, exclude: /domain|range|period|amplitude|\\pi|radian|cofunction|identit/i },
  { lessonId: "mpm2d-similar-triangles", strong: [/similar (triangles|figures)/i], weak: [/similar/i] },
  { lessonId: "mcr3u-function-notation", strong: [/functions? and function notation/i, /domain and range/i], weak: [/f\(\s*-?\d/] },
  { lessonId: "mcr3u-inverse-linear", strong: [/inverse functions?/i], weak: [/inverse/i, /f\^\{-1\}/], require: /inverse|f\^\{-1\}/i },
  { lessonId: "mcr3u-transformations", strong: [/transformation of functions/i, /transformations?/i], weak: [/shift|stretch|compress|reflect/i] },
  { lessonId: "mcr3u-rational-exponents", strong: [/radicals and rational exponents/i, /rational exponents/i], weak: [/\^\{?\\frac/] },
  { lessonId: "mcr3u-special-angles", strong: [/unit circle/i, /special angles/i, /reference angles?/i], weak: [/\\(sin|cos|tan)/, /\^\\circ/], require: /\\(sin|cos|tan|sec|csc|cot)|\\theta|\\circ|°|terminal|reference angle|unit circle|coterminal/i, exclude: /domain|range|period|amplitude|vertical asymptote/i },
  { lessonId: "mhf4u-remainder-theorem", strong: [/dividing polynomials/i, /remainder theorem|factor theorem|zeros of polynomial/i], weak: [/remainder/i, /divided by/i], require: /remainder|factor|divid|\\div|synthetic|quotient|zeros?|roots?|P\(|f\(/i, exclude: /monomials?|\^\{?-/i },
  { lessonId: "mhf4u-evaluate-logs", strong: [/logarithmic functions/i, /logarithmic properties/i], weak: [/\\log/], require: /\\log|\\ln|logarithm/i },
  { lessonId: "mhf4u-log-equations", strong: [/exponential and logarithmic equations/i], weak: [/\\log/, /\^\{?x/], require: /=/ },
  { lessonId: "mhf4u-radian-measure", strong: [/radian/i, /angles$/i], weak: [/radian/i, /\\pi/], require: /radian|\\pi/i },
  { lessonId: "mcv4u-power-rule", strong: [/differentiation rules/i, /power rule/i], weak: [/derivative|differentiate/i] },
  { lessonId: "mcv4u-product-quotient", strong: [/product (and|&) quotient/i, /quotient rule/i], weak: [/derivative|differentiate/i, /\\frac/] },
  { lessonId: "mcv4u-vector-operations", strong: [/vectors?/i], weak: [/\\vec|magnitude|dot product/i], require: /vector|\\vec|\\langle|magnitude|dot product|\\hat\{?[ijk]/i, exclude: /vector field|parametri|\\nabla|curl|divergence/i, excludeContext: /vector fields?|calculus|line integral/i },
  { lessonId: "mdm4u-permutations-combinations", strong: [/counting principles/i, /permutations|combinations/i], weak: [/how many ways/i, /C\(|P\(/], require: /how many|ways|arrange|C\(|P\(|!|committee|choose|select/i, exclude: /\\circ/, excludeContext: /functions?\b/i },
  { lessonId: "mdm4u-probability", strong: [/probability/i], weak: [/probability/i, /dice|coin|marble|card/i], exclude: /\b(mean|median|mode|range)\b/i, require: /probabilit|chance|odds|random|likely/i },
  { lessonId: "mdm4u-measures-central-tendency", strong: [/measures of (center|centre|central)/i, /mean,? median/i], weak: [/mean|median|mode/i] },
];

export interface Classification {
  course: CourseCode;
  unitId: string;
  lessonId: string;
  difficulty: Difficulty;
  ktca: KTCACategory;
  score: number;
  matched: string[];
}

const MIN_SCORE = 3;

export function classifyKtca(prompt: string): KTCACategory {
  const text = prompt.replace(/\$[^$]*\$/g, " ");
  if (/\b(explain|describe|justify|in your own words|why)\b/i.test(text)) return "C";
  if (/\b(prove|show that|determine whether|find all|for what value|how many solutions)\b/i.test(text)) return "T";
  const words = text.split(/\s+/).filter((w) => /[a-z]{3,}/i.test(w)).length;
  if (words >= 18) return "A"; // contextual word problems
  return "K";
}

export function classifyDifficulty(prompt: string, ktca: KTCACategory, level?: number): Difficulty {
  if (level !== undefined) return level <= 2 ? "mild" : level === 3 ? "medium" : "spicy";
  if (ktca === "T" || ktca === "C") return "spicy";
  if (ktca === "A") return "medium";
  const math = (prompt.match(/\$[^$]*\$/g) ?? []).join("");
  const ops = (math.match(/\\frac|\\sqrt|\^|[+\-*/=]/g) ?? []).length;
  return ops <= 3 ? "mild" : ops <= 7 ? "medium" : "spicy";
}

export function classify(input: { context: string; prompt: string; level?: number; keywords?: string[] }): Classification | null {
  let best: { rule: Rule; score: number; matched: string[] } | null = null;
  const context = [input.context, ...(input.keywords ?? [])].join(" | ");
  if (OUT_OF_SCOPE.test(context) || OUT_OF_SCOPE_PROMPT.test(input.prompt)) return null;
  for (const rule of RULES) {
    if (rule.require && !rule.require.test(input.prompt)) continue;
    if (rule.exclude?.test(input.prompt) || rule.excludeContext?.test(context)) continue;
    let score = 0;
    const matched: string[] = [];
    for (const re of rule.strong) if (re.test(context)) { score += 3; matched.push(`context:${re.source}`); }
    for (const re of rule.weak) if (re.test(input.prompt)) { score += 1; matched.push(`text:${re.source}`); }
    if (!best || score > best.score) best = { rule, score, matched };
  }
  if (!best || best.score < MIN_SCORE) return null;
  const ref = LESSON_INDEX[best.rule.lessonId];
  if (!ref) return null;
  const ktca = classifyKtca(input.prompt);
  return {
    course: ref.course.code,
    unitId: ref.unit.id,
    lessonId: ref.lesson.id,
    ktca,
    difficulty: classifyDifficulty(input.prompt, ktca, input.level),
    score: best.score,
    matched: best.matched,
  };
}
