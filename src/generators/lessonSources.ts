import type { Difficulty } from "@/lib/types";

/**
 * Which procedural generators feed each daily lesson.
 *
 * A generator written for one daily lesson uses that lesson's id and is picked up
 * automatically. Older generators cover a few neighbouring days, so a lesson can
 * borrow one with a filter on the prompt: only problems whose prompt matches `match`
 * (and not `not`) are used, which keeps a worksheet on the exact topic of the day.
 */
export interface GenSource {
  /** Generator id (its own lessonId in src/generators). */
  gen: string;
  match?: RegExp;
  not?: RegExp;
  difficulties?: Difficulty[];
}

const NEG_OR_ZERO_EXP = /\^\{-|\^\{?0\}?(?![0-9])/;

export const LESSON_SOURCES: Record<string, GenSource[]> = {
  // MTH1W Unit 2: powers and exponent laws
  "mth1w-d17": [{ gen: "mth1w-exponent-laws", match: /\\cdot|\\frac|\\right\)\\left\(/, not: /\\right\)\^|\\right\)\^\{|\^\{-|x\^\{0\}/ }],
  "mth1w-d18": [{ gen: "mth1w-exponent-laws", match: /\\right\)\^/, not: NEG_OR_ZERO_EXP }],
  "mth1w-d19": [{ gen: "mth1w-exponent-laws", match: NEG_OR_ZERO_EXP }],
  "mth1w-d20": [{ gen: "mth1w-exponent-laws", difficulties: ["medium", "spicy"] }],
  "mth1w-d21": [{ gen: "mth1w-scientific-notation" }],
  // MTH1W Unit 3: algebra
  "mth1w-d25": [{ gen: "mth1w-simplify-expressions", match: /collecting like terms/ }],
  "mth1w-d27": [{ gen: "mth1w-exponent-laws", match: /\\right\)\\left\(/, not: NEG_OR_ZERO_EXP }],
  "mth1w-d28": [{ gen: "mth1w-simplify-expressions", match: /Expand and simplify: \$-?\d*\(/, not: /\)\(/ }],
  "mth1w-d30": [{ gen: "mth1w-solve-linear", match: /Solve for \$x\$: \$[^$=]*= -?\d+\$$/, not: /\\frac|\(/ }],
  "mth1w-d31": [{ gen: "mth1w-solve-linear", match: /Solve for \$x\$/, not: /\\frac/ }],
  "mth1w-d32": [{ gen: "mth1w-solve-linear", match: /\\frac/ }],
  "mth1w-d34": [{ gen: "mth1w-solve-linear", match: /Write and solve/ }],
  "mth1w-e4": [{ gen: "mth1w-simplify-expressions", match: /\)\(|rectangle/ }],
  // MTH1W Units 5-6: relations and lines
  "mth1w-d44": [{ gen: "mth1w-slope", match: /grows at a constant rate/ }],
  "mth1w-d50": [{ gen: "mth1w-slope", match: /Find the slope/ }],
  "mth1w-d51": [{ gen: "mth1w-graphing-lines", match: /State the slope/ }],
  "mth1w-d52": [{ gen: "mth1w-graphing-lines", match: /intercepts of|slope-intercept form/ }],
  "mth1w-d56": [{ gen: "mth1w-slope", match: /equation of the line through/ }],
  "mth1w-e10": [{ gen: "mth1w-graphing-lines", match: /parallel, perpendicular/ }],
  // MTH1W Units 7-8: data, geometry and measurement
  "mth1w-d61": [{ gen: "mdm4u-measures-central-tendency", match: /mean, median and mode|needs? on the next/ }],
  "mth1w-d74": [{ gen: "mth1w-surface-area-volume", match: /volume of a (rectangular prism|cylinder)|cube-shaped/ }],
  "mth1w-d75": [{ gen: "mth1w-surface-area-volume", match: /volume of a cone/ }],
  "mth1w-d76": [{ gen: "mth1w-surface-area-volume", match: /surface area/ }],
  "mth1w-e14": [{ gen: "mth1w-surface-area-volume", match: /spherical/ }],

  // MPM2D Unit 1: linear systems
  "mpm2d-d1": [{ gen: "mth1w-solve-linear", match: /Solve for \$x\$/ }],
  "mpm2d-d6": [{ gen: "mpm2d-linear-systems", match: /Solve the linear system/ }],
  "mpm2d-d8": [{ gen: "mpm2d-linear-systems", match: /Solve by elimination/ }],
  "mpm2d-d5": [{ gen: "mpm2d-linear-systems", match: /no solution/ }],
  "mpm2d-d10": [{ gen: "mpm2d-linear-systems", match: /tickets/ }],
  "mpm2d-d16": [{ gen: "mth1w-graphing-lines", match: /parallel, perpendicular/ }, { gen: "mth1w-slope", match: /equation of the line through/ }],
  // MPM2D Units 3-5: quadratics
  "mpm2d-d27": [{ gen: "mth1w-simplify-expressions", match: /\)\(|rectangle/ }],
  "mpm2d-d30": [{ gen: "mpm2d-factor-quadratics", match: /\$x\^2 [+-] \d*x [+-] \d+\$/ }],
  "mpm2d-d31": [{ gen: "mpm2d-factor-quadratics", match: /\$-?[2-9]x\^2/, difficulties: ["medium"] }],
  "mpm2d-d32": [{ gen: "mpm2d-factor-quadratics", match: /\$-?[2-9]x\^2 [+-] \d+x/, difficulties: ["spicy"] }],
  "mpm2d-d33": [{ gen: "mpm2d-factor-quadratics", match: /x\^2 - \d+\$|x\^2 \+ \d+\$/ }],
  "mpm2d-d34": [{ gen: "mpm2d-factor-quadratics", match: /Factor fully/ }],
  "mpm2d-d41": [{ gen: "mpm2d-vertex-form", match: /state the vertex, the axis/ }],
  "mpm2d-d45": [{ gen: "mpm2d-solve-quadratic", match: /whose roots are/ }],
  "mpm2d-d49": [{ gen: "mpm2d-solve-quadratic", match: /^Solve: / }],
  "mpm2d-d50": [{ gen: "mpm2d-vertex-form", match: /Complete the square to write \$y = x\^2/ }],
  "mpm2d-d51": [{ gen: "mpm2d-vertex-form", match: /Complete the square to write \$y = -?\d+x\^2/ }],
  "mpm2d-d57": [{ gen: "mpm2d-solve-quadratic", match: /ball is thrown/ }, { gen: "mpm2d-vertex-form", match: /rocket/ }],
  // MPM2D Units 6-7: similar triangles and trigonometry
  "mpm2d-d63": [{ gen: "mpm2d-similar-triangles", match: /\\sim/ }],
  "mpm2d-d64": [{ gen: "mpm2d-similar-triangles", match: /shadow|parallel/ }],
  "mpm2d-d66": [{ gen: "mpm2d-trig-ratios", match: /Find \$[abc]\$ to/ }],
  "mpm2d-d67": [{ gen: "mpm2d-trig-ratios", match: /Find \$\\angle/ }],
  "mpm2d-d68": [{ gen: "mpm2d-trig-ratios", match: /angle of (elevation|depression)/, not: /two boats/ }],
  "mpm2d-d69": [{ gen: "mpm2d-trig-ratios", match: /two boats/ }],

  // MCR3U
  "mcr3u-d2": [{ gen: "mcr3u-function-notation" }],
  "mcr3u-d6": [{ gen: "mcr3u-inverse-linear" }],
  "mcr3u-d10": [{ gen: "mcr3u-transformations", match: /Find its image|Which point/ }],
  "mcr3u-d11": [{ gen: "mcr3u-transformations", match: /Write the equation/ }],
  "mcr3u-d15": [{ gen: "mpm2d-factor-quadratics", match: /Factor fully/ }],
  "mcr3u-d27": [{ gen: "mpm2d-solve-quadratic", match: /^Solve: / }],
  "mcr3u-d26": [{ gen: "mpm2d-vertex-form", match: /maximum|minimum/ }],
  "mcr3u-d33": [{ gen: "mth1w-exponent-laws", difficulties: ["medium", "spicy"] }],
  "mcr3u-d34": [{ gen: "mcr3u-rational-exponents", match: /Evaluate/ }],
  "mcr3u-d35": [{ gen: "mcr3u-rational-exponents", match: /single power/ }],
  "mcr3u-d36": [{ gen: "mhf4u-log-equations", match: /common base|^Solve: \$\d\^/ }],
  "mcr3u-d43": [{ gen: "mcr3u-rational-exponents", match: /half-life/ }],
  "mcr3u-d46": [{ gen: "mcr3u-special-angles", match: /exact value of \$\\(sin|cos|tan) (30|45|60)\^/ }],
  "mcr3u-d48": [{ gen: "mcr3u-special-angles", match: /exact value/ }],
  "mcr3u-d49": [{ gen: "mcr3u-special-angles", match: /Solve for/ }],

  // MHF4U
  "mhf4u-d13": [{ gen: "mhf4u-remainder-theorem", match: /remainder/ }],
  "mhf4u-d14": [{ gen: "mhf4u-remainder-theorem", match: /a factor of/ }],
  "mhf4u-d31": [{ gen: "mhf4u-radian-measure", match: /Convert/ }],
  "mhf4u-e8": [{ gen: "mhf4u-radian-measure", match: /arc|angular velocity/ }],
  "mhf4u-d54": [{ gen: "mhf4u-evaluate-logs", match: /^Evaluate: / }],
  "mhf4u-d57": [{ gen: "mhf4u-evaluate-logs", match: /laws of logarithms/ }],
  "mhf4u-d59": [{ gen: "mhf4u-log-equations", match: /\^\{?x|invested/ }],
  "mhf4u-d60": [{ gen: "mhf4u-log-equations", match: /\\log/ }, { gen: "mhf4u-evaluate-logs", match: /Solve for/ }],
  "mhf4u-d62": [{ gen: "mhf4u-evaluate-logs", match: /bacteria/ }, { gen: "mhf4u-log-equations", match: /invested/ }],

  // MCV4U
  "mcv4u-d12": [{ gen: "mcv4u-power-rule", match: /Differentiate: \$f\(x\)/ }],
  "mcv4u-d13": [{ gen: "mcv4u-power-rule", match: /Differentiate/ }],
  "mcv4u-d14": [{ gen: "mcv4u-power-rule", match: /tangent line/ }],
  "mcv4u-d15": [{ gen: "mcv4u-product-quotient", match: /product rule/ }],
  "mcv4u-d16": [{ gen: "mcv4u-product-quotient", match: /quotient rule|slope of the tangent/ }],
  "mcv4u-d31": [{ gen: "mcv4u-power-rule", match: /velocity/ }],
  "mcv4u-d50": [{ gen: "mcv4u-vector-operations", match: /2\\vec\{u\} - \\vec\{v\}/ }],
  "mcv4u-d54": [{ gen: "mcv4u-vector-operations", match: /magnitude of \$\\vec\{u\} = \\left\[-?\d+, -?\d+\\right\]/ }],
  "mcv4u-d56": [{ gen: "mcv4u-vector-operations", match: /magnitude of \$\\vec\{w\}/ }],
  "mcv4u-d60": [{ gen: "mcv4u-vector-operations", match: /\\cdot|perpendicular|angle between/ }],

  // MDM4U
  "mdm4u-d5": [{ gen: "mdm4u-permutations-combinations", match: /P\(|first, second|president/ }],
  "mdm4u-d6": [{ gen: "mdm4u-permutations-combinations", match: /insist/ }],
  "mdm4u-d9": [{ gen: "mdm4u-permutations-combinations", match: /C\(|committee of/ }],
  "mdm4u-d10": [{ gen: "mdm4u-permutations-combinations", match: /at least one/ }],
  "mdm4u-d11": [{ gen: "mdm4u-permutations-combinations" }],
  "mdm4u-d19": [{ gen: "mdm4u-probability", match: /bag holds|dice/ }],
  "mdm4u-d22": [{ gen: "mdm4u-probability", match: /without replacement|independently/ }],
  "mdm4u-d47": [{ gen: "mdm4u-measures-central-tendency" }],
  // Lessons that reuse a neighbouring day's generator (whole generator or filtered).
  "mth1w-d16": [{ gen: "mth1w-exponent-laws", difficulties: ["mild"], not: NEG_OR_ZERO_EXP }],
  "mth1w-d54": [{ gen: "mth1w-graphing-lines", match: /parallel|perpendicular/ }],
  "mpm2d-d3": [{ gen: "mth1w-graphing-lines" }],
  "mpm2d-d42": [{ gen: "mpm2d-vertex-form", match: /state the vertex, the axis/ }],
  "mpm2d-d43": [{ gen: "mpm2d-vertex-form", match: /Complete the square/ }],
  "mpm2d-d46": [{ gen: "mpm2d-factor-quadratics" }],
  "mpm2d-d56": [{ gen: "mpm2d-solve-quadratic" }, { gen: "mpm2d-vertex-form", match: /Complete the square/ }],
  "mpm2d-d58": [{ gen: "mpm2d-vertex-form", match: /height|revenue|area/i }, { gen: "mcr3u-d31" }],
  "mpm2d-d65": [{ gen: "mpm2d-trig-ratios", difficulties: ["mild", "medium"] }],
  "mpm2d-d70": [{ gen: "mpm2d-d71" }],
  "mpm2d-d74": [{ gen: "mpm2d-d71" }, { gen: "mpm2d-d72" }, { gen: "mpm2d-d73" }],
  "mpm2d-e14": [{ gen: "mpm2d-trig-ratios", difficulties: ["spicy"] }],
  "mpm2d-e15": [{ gen: "mpm2d-d71", difficulties: ["spicy"] }],
  "mcr3u-d8": [{ gen: "mcr3u-transformations", match: /vertical|y = -?\d*f\left\(x\right\)/ }],
  "mcr3u-d9": [{ gen: "mcr3u-transformations", match: /horizontal/ }],
  "mcr3u-d63": [{ gen: "mcr3u-transformations", difficulties: ["medium", "spicy"] }],
  "mcr3u-e12": [{ gen: "mhf4u-radian-measure" }],
  "mhf4u-d1": [{ gen: "mcr3u-function-notation" }, { gen: "mcr3u-transformations" }],
  "mhf4u-d73": [{ gen: "mcr3u-inverse-linear" }],
  "mcv4u-d1": [{ gen: "mcr3u-rational-exponents" }, { gen: "mpm2d-factor-quadratics", difficulties: ["medium", "spicy"] }],
  "mcv4u-d48": [{ gen: "mcv4u-vector-operations", match: /magnitude/ }],
  "mcv4u-d51": [{ gen: "mcv4u-vector-operations", match: /2\\vec|\\vec\{u\} [+-]/ }],
  "mdm4u-d1": [{ gen: "mdm4u-permutations-combinations", difficulties: ["mild"] }],
  "mdm4u-d18": [{ gen: "mdm4u-probability" }],
  "mdm4u-d20": [{ gen: "mdm4u-probability" }],
  "mdm4u-d35": [{ gen: "mdm4u-d31" }, { gen: "mdm4u-d33" }, { gen: "mdm4u-d30" }],
  "mdm4u-d51": [{ gen: "mdm4u-d48" }, { gen: "mdm4u-d49" }],
  "mdm4u-d72": [{ gen: "mdm4u-d48" }, { gen: "mdm4u-d49" }, { gen: "mdm4u-measures-central-tendency" }],
  "mth1w-d63": [{ gen: "mth1w-d62" }],
  "mth1w-e12": [{ gen: "mth1w-d62", difficulties: ["spicy"] }],
  "mcr3u-d80": [{ gen: "mcr3u-d78" }, { gen: "mcr3u-d79" }],
  "mcr3u-e17": [{ gen: "mcr3u-d79", difficulties: ["medium", "spicy"] }],
  "mth1w-d79": [{ gen: "mth1w-e16" }, { gen: "mth1w-d80" }],
  "mpm2d-d40": [{ gen: "mpm2d-vertex-form", match: /state the vertex, the axis/ }],
  "mpm2d-d53": [{ gen: "mpm2d-solve-quadratic" }],
  "mcr3u-d25": [{ gen: "mpm2d-vertex-form" }],
  "mcr3u-d16": [{ gen: "mth1w-simplify-expressions", difficulties: ["medium", "spicy"] }],
  // Lessons that share a generator with a neighbouring day (added in the thin-lesson pass)
  "mcr3u-d76": [{ gen: "mth1w-e16" }],
  "mcv4u-d40": [{ gen: "mcv4u-d39" }],
  "mcv4u-d55": [{ gen: "mcv4u-vector-operations", match: /magnitude of \$\\vec\{w\}/ }],
  "mcv4u-e15": [{ gen: "mcv4u-d64", match: /parallelepiped/ }],
  "mcv4u-d79": [{ gen: "mcv4u-d78", match: /planes/ }],
  "mdm4u-d32": [{ gen: "mdm4u-d31" }],
  "mdm4u-d34": [{ gen: "mdm4u-d33" }],
  "mdm4u-d54": [{ gen: "mdm4u-d53", match: /percent/ }],
};
