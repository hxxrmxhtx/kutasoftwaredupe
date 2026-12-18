import type { CourseCode } from "../../src/lib/types";

/**
 * Grade-level and topic guards for imported (bank) problems.
 *
 * The lesson sorter (lessonRules.ts) places items by their textbook section, so a
 * college-level exercise can land in a Grade 9 or 10 lesson whose section title looks
 * similar. These checks catch content a teacher would call "not in this course" or
 * "not this lesson". Enhanced (extension) lessons may go a little further, so the
 * exponent and rational-expression rules skip them.
 */
export interface LessonInfo {
  course: CourseCode;
  title: string;
  concepts: string;
  enhanced?: boolean;
}

const CALC = /\\frac\{d\}\{d[a-z]\}|\\frac\{d[a-z]\}\{d[a-z]\}|\\lim|\\int|derivative|differentiat|dydx|\bdy\/dx|f'\(|f''|\\prime|tangent line|instantaneous rate/;
const DIFF_ONLY = /deriv|differentiat|antideriv|dydx|dy\/dx|\\int|f'/;
const LOG_E = /\\ln|\\log|\be\^|natural log/;
const TRIG = /\\(sin|cos|tan)/;
const NEG_EXP = /\^\{?\s*-/;
const FRAC_EXP = /\^\{?\s*-?\\frac|\^\{?\s*-?\d+\/\d/;
/** A fraction whose denominator is a polynomial in a variable, e.g. \frac{2}{x-2}. */
const RATIONAL = /\\frac\{[^{}]*\}\{[^{}]*[a-z][^{}]*[a-z0-9}]\s*[+-][^{}]*\}|\\frac\{[^{}]*\}\{[^{}]*[a-z0-9}]\s*[+-]\s*[^{}]*[a-z][^{}]*\}/g;

const stripCommands = (s: string) => s.replace(/\\[a-zA-Z]+/g, "");

/** Why an imported problem does not belong in this lesson, or null when it fits. */
export function outOfScope(lesson: LessonInfo, prompt: string, answer: string): string | null {
  const { course, enhanced } = lesson;
  const title = lesson.title.toLowerCase();
  const topic = `${lesson.title} ${lesson.concepts}`.toLowerCase();
  const both = `${prompt} ${answer}`;

  if (CALC.test(both) && course !== "MCV4U" && !(course === "MHF4U" && !DIFF_ONLY.test(both))) return "calculus outside MCV4U";
  if (LOG_E.test(both) && !["MHF4U", "MCV4U", "MDM4U"].includes(course) && !topic.includes("log")) return "logs or e before Grade 12";
  if (course === "MTH1W" && TRIG.test(both)) return "trig in Grade 9";
  if (course === "MPM2D" && (/\\(sec|csc|cot)\b|radian/.test(both) || (TRIG.test(both) && both.includes("\\pi"))))
    return "radians or reciprocal trig in Grade 10";
  if (course === "MPM2D" && !enhanced && (NEG_EXP.test(both) || FRAC_EXP.test(both)) && !/2\^x|exponent|y = x/.test(topic))
    return "negative or rational exponents in Grade 10";
  if (course === "MTH1W" && !enhanced && FRAC_EXP.test(both)) return "rational exponents in Grade 9";
  if (
    (course === "MTH1W" || course === "MPM2D") &&
    !enhanced &&
    !topic.includes("proportion") &&
    /^\s*(Solve|Simplify|Add|Subtract|Multiply|Divide)/.test(prompt) &&
    !/formula|for \$|proportion/i.test(prompt)
  ) {
    for (const m of prompt.matchAll(RATIONAL)) {
      if (/[a-z]/.test(stripCommands(m[0].split("}{").slice(1).join("}{")))) return "rational expression (variable in a denominator) before Grade 11";
    }
  }
  if (/complet\w* the square/i.test(prompt) && !/complet|vertex|square|max|min|formula|optimi|transform/.test(topic))
    return "completing the square outside its lesson";
  if (course === "MTH1W" && /divisib/i.test(prompt) && !/number theory|factor|multiple|prime|divis|contest/.test(topic))
    return "divisibility outside number theory";
  if (
    title.includes("projectile") &&
    (/ticket|price|revenue|profit/i.test(prompt) ||
      !/height|thrown|ball|launch|rocket|projectile|fired|kick|throw|toss|arrow|stone|object|bridge|cliff|tower|dropped|falls?\b/i.test(prompt))
  )
    return "not a projectile problem";
  if (title.includes("rearrang") && !/solve .*for|formula|isolate|rearrang|slope|intercept|y ?=|for \$/i.test(prompt))
    return "not a rearranging problem";
  return null;
}
