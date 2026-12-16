import type { CourseCode } from "../../src/lib/types";

/**
 * Sorting rules from an ingested item to the daily lessons of the Ontario course outline.
 *
 * `ctx` is tested (case-insensitively) against "<book> :: <section> | <objective>" for
 * OpenStax, or "<subject> | <chapter> | <section>" for WeBWorK. `prompt` must match the
 * problem text and `not` must not. For each course the first matching rule wins, so an
 * item can land in one lesson per course (e.g. a factoring item in MPM2D Day 30 and
 * MCR3U Day 15). Rules are ordered from specific to general inside each course.
 */
export interface LessonRule {
  lesson: string;
  ctx: RegExp;
  prompt?: RegExp;
  not?: RegExp;
  /** The final answer must not match (e.g. exponential equations whose answer needs logs). */
  answerNot?: RegExp;
  test?: (prompt: string) => boolean;
}

const INEQ = /<|>|\\le|\\ge|\\lt|\\gt|≤|≥/;
const TRIG = /\\(sin|cos|tan|sec|csc|cot)/;
const RAD = /\\pi|radian/i;
const DEG = /\\circ|°|degree/i;
const LOG = /\\log|\\ln/;

/** The equation in the prompt has the variable on one side only (one- and two-step equations). */
function variableOneSide(prompt: string): boolean {
  const m = prompt.match(/\$([^$]*=[^$]*)\$/);
  if (!m) return false;
  const [l, r = ""] = m[1].split("=");
  return !(/[a-z]/i.test(l.replace(/\\[a-z]+/g, "")) && /[a-z]/i.test(r.replace(/\\[a-z]+/g, "")));
}

/** Two linear equations "ax + by = c": true when a or b match or are opposites (add/subtract eliminates). */
function eliminatesDirectly(prompt: string): boolean {
  const eqs = [...prompt.matchAll(/(-?\d*)\s*x\s*([+-])\s*(\d*)\s*y\s*=/g)].map((m) => ({
    a: m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]),
    b: (m[2] === "-" ? -1 : 1) * (m[3] === "" ? 1 : Number(m[3])),
  }));
  if (eqs.length < 2) return false;
  const [p, q] = eqs;
  return Math.abs(p.a) === Math.abs(q.a) || Math.abs(p.b) === Math.abs(q.b);
}

/** Leading coefficient of the first x^2 term is 1 (or -1). */
const monicQuadratic = (prompt: string) => /(^|[^0-9a-z])-?x\^2/.test(prompt.replace(/\\left|\\right/g, ""));

export const RULES: Partial<Record<CourseCode, LessonRule[]>> = {
  MTH1W: [
    // Unit 1: number sense
    { lesson: "mth1w-d3", ctx: /The Real Numbers|Real Numbers: Algebra Essentials \| Classify/, prompt: /rational|irrational|integer|whole|natural|real number/i },
    { lesson: "mth1w-d6", ctx: /Multiply and Divide Integers|Integers \| (Simplify|Evaluate|Translate)|Multiply.*integers|Divid.*integers/i },
    { lesson: "mth1w-d5", ctx: /Add and Subtract Integers|Add Integers|Subtract Integers|Introduction to Integers|Integers \| Add|Integers \| Practice|adding.*integers|subtract.*integers/i, not: /\\cdot|\\div|\\times|\)\(/ },
    { lesson: "mth1w-d6", ctx: /Integers \| Practice/ },
    { lesson: "mth1w-d10", ctx: /Mixed Numbers|Order of Operations to Simplify (Complex )?Fractions|Simplify Expressions with a Fraction Bar|Decimal Operations|Decimals \| (Add|Multiply)|Multiply and Divide Decimals|Add and Subtract Decimals/i },
    { lesson: "mth1w-d9", ctx: /Multiply and Divide Fractions|Visualize Fractions \| (Multiply|Divide)|Fractions \| Multiply/i },
    { lesson: "mth1w-d8", ctx: /Add (and|or) Subtract Fractions|Add and Subtract Fractions with/i },
    { lesson: "mth1w-d7", ctx: /Simplify Fractions|Visualize Fractions|equivalent fractions/i, prompt: /simplif|equivalent|lowest terms|simplest/i },
    { lesson: "mth1w-d8", ctx: /^(Elementary|Intermediate) Algebra 2e :: Fractions|Add and Subtract Fractions \| Practice/i, prompt: /[+-]/, not: /\\cdot|\\div|\\times/ },
    { lesson: "mth1w-d11", ctx: /Ratios and Rate|unit rate/i },
    { lesson: "mth1w-d12", ctx: /Proportion/i, not: /similar/i },
    { lesson: "mth1w-d13", ctx: /Percent|Sales Tax|Commission|Discount|Convert Decimals, Fractions, and Percents/i, not: /interest/i },
    { lesson: "mth1w-e1", ctx: /Prime Factorization|Multiples and Factors|Find Factors, Prime|Least Common Multiple/i },
    // Unit 2: powers and exponent laws
    { lesson: "mth1w-d21", ctx: /Scientific Notation/i, prompt: /scientific|decimal (form|notation)|standard (form|notation)|\\times ?10\^/i },
    { lesson: "mth1w-d19", ctx: /Integer Exponents|Exponents and Scientific Notation|Properties of Exponents|negative exponent/i, prompt: /\^\{?-|\^\{?0\}?(?![0-9])/ },
    { lesson: "mth1w-d18", ctx: /Multiplication Properties of Exponents|Properties of Exponents|Exponents and Scientific Notation|Several Properties|exponent/i, prompt: /\)\^|\}\^/, not: /\^\{?-|\^\{?0\}?(?![0-9])|\\frac\{1\}\{\d\}\}/ },
    { lesson: "mth1w-d17", ctx: /Product Property for Exponents|Multiply Monomials|Divide Monomials \| Divide Monomials|Multiplication Properties of Exponents|Dividing Monomials/i, prompt: /\^/, not: /\^\{?-|\)\^|[+]/ },
    { lesson: "mth1w-d20", ctx: /Simplify Expressions by Applying Several Properties|Properties of Exponents|Exponents and Scientific Notation \| (Simplify|Mixed)/i, prompt: /\^/, not: /scientific/i },
    // Unit 3: algebraic expressions and equations
    { lesson: "mth1w-d24", ctx: /Language of Algebra \| (Evaluate|Translate)|Evaluate, Simplify, and Translate|Evaluate an Expression|Translate (an English )?Phrase/i },
    { lesson: "mth1w-d25", ctx: /Like Terms/i },
    { lesson: "mth1w-d26", ctx: /Add and Subtract (Polynomials|Monomials)/i, not: /\\cdot|\)\(/ },
    { lesson: "mth1w-d27", ctx: /Multiply Monomials|Divide Monomials|Divide a Polynomial by a Monomial|Dividing Monomials/i, not: /\^\{?-/ },
    { lesson: "mth1w-d28", ctx: /Distributive Property|Multiply a Polynomial by a Monomial/i },
    { lesson: "mth1w-d29", ctx: /Greatest Common Factor|Introduction to Factoring Polynomials/i, prompt: /factor/i, not: /grouping|x\^2 [+-] \d+x [+-]/i },
    { lesson: "mth1w-d33", ctx: /Formula for a Specific Variable|rearrang/i },
    { lesson: "mth1w-d32", ctx: /Equations with Fraction|Fraction or Decimal Coefficients|Equations with Decimals|Solve Equations with Fractions/i, prompt: /=/ },
    { lesson: "mth1w-d30", ctx: /Addition Properties of Equality|Multiplication Properties of Equality|Solve Equations Using Integers|one-step|two-step/i, prompt: /=/, not: /\\frac/, test: variableOneSide },
    { lesson: "mth1w-d31", ctx: /Variables (and Constants )?on Both Sides|General Strategy to Solve Linear Equations|Linear Equations in One Variable|Classify Equations|Equations That Require Simplification/i, prompt: /=/ },
    { lesson: "mth1w-d34", ctx: /Problem[- ]Solving Strategy|Number (Word )?Problems|Models and Applications|Linear Equations in One Variable with Applications|Translate (to an Equation )?and Solve Applications/i },
    { lesson: "mth1w-e6", ctx: /Absolute Value|absolute value/i, prompt: /\|/ },
    { lesson: "mth1w-d35", ctx: /Linear Inequalities/i, prompt: INEQ, not: /\||y/ },
    { lesson: "mth1w-d35", ctx: /Applications with Linear Inequalities/i },
    { lesson: "mth1w-e6", ctx: /Other Types of Equations/i, prompt: /\|/ },
    { lesson: "mth1w-e4", ctx: /Special Products|Binomial by a Binomial|FOIL/i, prompt: /\)\s*\(|\)\^2/ },
    { lesson: "mth1w-d24", ctx: /Use the Language of Algebra/i },
    { lesson: "mth1w-d28", ctx: /Properties of Real Numbers/i, prompt: /-?\d\(|distribut/i },
    { lesson: "mth1w-d10", ctx: /:: Decimals|Decimals and Fractions/i, not: /=/ },
    // Units 5-6: relations and lines
    { lesson: "mth1w-d53", ctx: /Horizontal and Vertical Lines/i },
    { lesson: "mth1w-d50", ctx: /Slope of a Line|Understand Slope|Find the Slope|slope formula/i, prompt: /slope/i },
    { lesson: "mth1w-d51", ctx: /Slope-Intercept Form|Identify the Slope and y-Intercept/i, not: /parallel|perpendicular/i },
    { lesson: "mth1w-d52", ctx: /Intercepts/i, prompt: /intercept/i },
    { lesson: "mth1w-d55", ctx: /Given the Slope and (a Point|y-Intercept)/i },
    { lesson: "mth1w-d56", ctx: /Given Two Points/i },
    { lesson: "mth1w-e10", ctx: /Parallel to a Given Line|Perpendicular to a Given Line|Identify Parallel|Identify Perpendicular/i },
    { lesson: "mth1w-e10", ctx: /Find the Equation of a Line|Linear Functions/i, prompt: /parallel|perpendicular/i },
    { lesson: "mth1w-d55", ctx: /Find the Equation of a Line|Linear Functions/i, prompt: /slope/i, test: (p) => /point|\(-?\d/.test(p) && !/two points|points/i.test(p) },
    { lesson: "mth1w-d56", ctx: /Find the Equation of a Line|Linear Functions/i, prompt: /points|\([^)]*\)[^(]*and[^(]*\(/i },
    { lesson: "mth1w-d51", ctx: /Linear Functions/i, prompt: /slope|intercept/i },
    // Units 7-9: data, geometry, finance
    { lesson: "mth1w-d61", ctx: /Measures of the Center|Averages and Probability|Arithmetic Mean/i, prompt: /mean|median|mode|average/i },
    { lesson: "mth1w-e11", ctx: /Averages and Probability|^Prealgebra.*Probability/i, prompt: /probabilit/i },
    { lesson: "mth1w-d72", ctx: /Pythagorean/i, prompt: /hypotenuse|right triangle|ladder|diagonal|Pythag|leg/i },
    { lesson: "mth1w-d69", ctx: /Properties of Angles, Triangles|Properties of Triangles/i, prompt: /angle|°|\\circ/i },
    { lesson: "mth1w-d73", ctx: /Rectangles, Triangles, and Trapezoids|Rectangle Properties|Circles and Irregular Figures|^Contemporary.*Area/i, prompt: /area|perimeter|circumference/i },
    { lesson: "mth1w-d76", ctx: /Volume and Surface Area/i, prompt: /surface area/i },
    { lesson: "mth1w-d75", ctx: /Volume and Surface Area/i, prompt: /cone|pyramid/i },
    { lesson: "mth1w-d74", ctx: /Volume and Surface Area/i, prompt: /volume/i },
    { lesson: "mth1w-d71", ctx: /Systems of Measurement|Conversions/i, prompt: /convert|metres?|grams?|litres?|km|cm|mm|kg|mL/i },
    { lesson: "mth1w-d81", ctx: /Simple Interest/i },
  ],

  MPM2D: [
    // Unit 1: linear systems
    { lesson: "mpm2d-e1", ctx: /Three Variables/i },
    { lesson: "mpm2d-e2", ctx: /Nonlinear/i },
    { lesson: "mpm2d-d5", ctx: /Systems/i, prompt: /consistent|inconsistent|dependent|how many solutions|no solution|infinitely many/i },
    { lesson: "mpm2d-d4", ctx: /by Graphing/i, not: /three/i },
    { lesson: "mpm2d-d6", ctx: /by Substitution/i, prompt: /\$\$?[xy] = /, not: /z/ },
    { lesson: "mpm2d-d7", ctx: /by Substitution/i, not: /z/ },
    { lesson: "mpm2d-d8", ctx: /by Elimination/i, test: eliminatesDirectly, not: /z/ },
    { lesson: "mpm2d-d9", ctx: /by Elimination/i, not: /z|graphing/i },
    { lesson: "mpm2d-d11", ctx: /Applications with Systems|Uniform Motion|Translate to a System/i, prompt: /speed|km\/h|current|wind|plane|boat|travel|rate/i },
    { lesson: "mpm2d-d10", ctx: /Applications with Systems|Translate to a System|Direct Translation|Mixture Applications|Systems of Linear Equations: Two Variables \| (Solv|Practice)/i, prompt: /[a-z]{4,} .*[a-z]{4,} .*[a-z]{4,}/i, not: /^Solve/ },
    { lesson: "mpm2d-d9", ctx: /Systems of Linear Equations( with Two Variables|: Two Variables)/i, prompt: /=/, not: /z|graphing/i },
    { lesson: "mpm2d-d1", ctx: /General Strategy to Solve Linear Equations|Variables (and Constants )?on Both Sides|Equations with Fraction|Fraction or Decimal Coefficients|Linear Equations in One Variable \|/i, prompt: /=/ },
    { lesson: "mpm2d-d2", ctx: /Formula for a Specific Variable/i },
    // Unit 2: analytic geometry
    { lesson: "mpm2d-d14", ctx: /Midpoint/i, prompt: /midpoint/i },
    { lesson: "mpm2d-d15", ctx: /Distance and Midpoint|distance formula/i, prompt: /distance|length/i },
    { lesson: "mpm2d-e4", ctx: /Circles/i, prompt: /circle|radius|cent(er|re)/i, not: /x\^2 \+ y\^2 = \d+\$/ },
    { lesson: "mpm2d-d17", ctx: /Circles/i, prompt: /x\^2 \+ y\^2/ },
    { lesson: "mpm2d-d16", ctx: /Parallel to a Given Line|Perpendicular to a Given Line|Identify Parallel|Identify Perpendicular|Find the Equation of a Line/i, prompt: /parallel|perpendicular/i },
    // Unit 3: algebra of quadratics
    { lesson: "mpm2d-d28", ctx: /Special Products \| (Square a Binomial|Multiply Conjugates)|Binomial Squares|Product of Conjugates/i },
    { lesson: "mpm2d-d28", ctx: /Special Products/i, prompt: /\)\^2|\)\s*\(/, not: /factor/i },
    { lesson: "mpm2d-d27", ctx: /Binomial by a Binomial|FOIL|Multiply Polynomials/i, prompt: /\)\s*\(|\)\^2/, not: /\^3|\(\s*[^()]*[+-][^()]*[+-][^()]*\)/ },
    { lesson: "mpm2d-e7", ctx: /Sums and Differences of Cubes|Factor by Grouping/i, not: /GCF of \d|greatest common factor: \d|common factor: \d+a/i },
    { lesson: "mpm2d-d33", ctx: /Factor (Perfect Square Trinomials|Differences of Squares)|Factor Special Products/i, not: /\^3|cube/i },
    { lesson: "mpm2d-d31", ctx: /with a GCF/i },
    { lesson: "mpm2d-d30", ctx: /Form x2 ?\+ ?bx ?\+ ?c|x2 ?\+ ?bx ?\+ ?c|x2 ?\+ ?bxy/i, test: monicQuadratic },
    { lesson: "mpm2d-d32", ctx: /ax2 ?\+ ?bx|Trial and Error|“ac” Method|Factor Trinomials \|/i },
    { lesson: "mpm2d-d29", ctx: /Greatest Common Factor|Introduction to Factoring Polynomials/i, prompt: /factor/i, not: /grouping/i },
    { lesson: "mpm2d-d34", ctx: /General Strategy for Factoring|Factoring Polynomials|factoring/i, prompt: /factor/i, not: /\^[3-9]|cube/i },
    // Units 4-5: quadratic relations and equations
    { lesson: "mpm2d-d44", ctx: /Intercepts of a Parabola|Graphing Quadratic|Graph Quadratic Functions Using Properties/i, prompt: /intercept|zeros/i },
    { lesson: "mpm2d-d37", ctx: /Graphing Quadratic|Graph Quadratic Functions Using Properties|^.*:: Quadratic Functions/i, prompt: /vertex|axis|maximum|minimum/i, not: /word|ball|height|revenue/i },
    { lesson: "mpm2d-d41", ctx: /Graph Quadratic Functions Using Transformations/i },
    { lesson: "mpm2d-d55", ctx: /Quadratic/i, prompt: /discriminant|nature of the roots|how many (real )?(solutions|roots)/i },
    { lesson: "mpm2d-d57", ctx: /Applications Modeled by Quadratic|Maximum and Minimum Applications|Quadratic/i, prompt: /height|thrown|projectile|launched|dropped|ball|rocket/i },
    { lesson: "mpm2d-d58", ctx: /Applications Modeled by Quadratic|Maximum and Minimum Applications|Quadratic/i, prompt: /revenue|profit|price|area|fence|garden|rectangle/i },
    { lesson: "mpm2d-d59", ctx: /Applications Modeled by Quadratic|Quadratic Equations \| Solve Applications/i },
    { lesson: "mpm2d-d52", ctx: /Square Root Property/i },
    { lesson: "mpm2d-d50", ctx: /Completing the Square/i, test: monicQuadratic },
    { lesson: "mpm2d-d51", ctx: /Completing the Square/i },
    { lesson: "mpm2d-d54", ctx: /Quadratic Formula/i },
    { lesson: "mpm2d-d49", ctx: /Zero Product|Quadratic Equations by Factoring|Polynomial Equations|^.*:: Quadratic Equations \|/i, prompt: /=/, not: /\^[3-9]/ },
    { lesson: "mpm2d-e13", ctx: /Equations in Quadratic Form|Quadratic Inequalities/i },
    { lesson: "mpm2d-d49", ctx: /Quadratic Equations/i, prompt: /=/, not: /\^[3-9]|formula|complet/i },
    { lesson: "mpm2d-e12", ctx: /Complex Number/i },
    // Units 6-7: trigonometry
    { lesson: "mpm2d-d63", ctx: /Similar Figure|similar triangles/i, prompt: /similar|triangle/i },
    { lesson: "mpm2d-d68", ctx: /Right Triangle Trigonometry|right triangle/i, prompt: /elevation|depression/i },
    { lesson: "mpm2d-d67", ctx: /Right Triangle Trigonometry|right triangle/i, prompt: /angle|\\theta/i, test: (p) => /find .*(angle|\\theta)|measure of/i.test(p), not: RAD },
    { lesson: "mpm2d-d66", ctx: /Right Triangle Trigonometry|right triangle/i, prompt: /side|length|height|distance|find [a-z]\b|\$[a-z]\$/i, not: RAD },
    { lesson: "mpm2d-d71", ctx: /Law of Sines|sine law/i, not: RAD },
    { lesson: "mpm2d-d73", ctx: /Law of Cosines|cosine law/i, prompt: /angle/i, not: RAD },
    { lesson: "mpm2d-d72", ctx: /Law of Cosines|cosine law/i, not: RAD },
  ],

  MCR3U: [
    // Unit 1: functions
    { lesson: "mcr3u-d1", ctx: /Relations and Functions|Functions and Function Notation/i, prompt: /is a function|function\?|relation|one-to-one/i },
    { lesson: "mcr3u-d3", ctx: /Domain and Range/i, prompt: /domain|range/i },
    { lesson: "mcr3u-d2", ctx: /Functions and Function Notation|Evaluate.*Function|function notation/i, prompt: /f\(|g\(|h\(/ },
    { lesson: "mcr3u-d7", ctx: /Inverse Functions|Inverses and Radical|Composite and Inverse/i, prompt: /inverse|f\^\{-1\}/i, test: (p) => /\^2|\\sqrt/.test(p) },
    { lesson: "mcr3u-d6", ctx: /Inverse Functions|Composite and Inverse/i, prompt: /inverse|f\^\{-1\}/i, not: /\^[2-9]|\\sqrt|\\log|e\^|\\frac\{[^}]*x/ },
    { lesson: "mcr3u-d11", ctx: /Transformation of Functions|Graph Quadratic Functions Using Transformations/i, prompt: /equation|write|formula/i },
    { lesson: "mcr3u-d10", ctx: /Transformation of Functions/i, not: /even|odd/i },
    { lesson: "mcr3u-e2", ctx: /Composition of Functions|Composite and Inverse/i, prompt: /\\circ|f\(g\(|g\(f\(/ },
    // Unit 2: equivalent algebraic expressions
    { lesson: "mcr3u-d14", ctx: /Add and Subtract Polynomials|Multiply Polynomials|:: Polynomials \|/i },
    { lesson: "mcr3u-d15", ctx: /Factor|factoring/i, prompt: /factor/i, not: /theorem|remainder|=|prime factori/i, test: (p) => /\$[^$]*[a-z][^$]*\$/.test(p.replace(/\\[a-z]+/g, "")) },
    { lesson: "mcr3u-e5", ctx: /Rational Expressions/i, test: (p) => /\\frac\{[^{}]*\\frac/.test(p) },
    { lesson: "mcr3u-d17", ctx: /Simplify Rational Expressions|Rational Expressions \| Simplif/i, test: (p) => /\\frac\{[^}]*[a-z]/.test(p) },
    { lesson: "mcr3u-d18", ctx: /Multiply and Divide Rational Expressions|Rational Expressions \| (Multiply|Divid)/i, not: /domain/i },
    { lesson: "mcr3u-d19", ctx: /Rational Expressions with a Common Denominator|Denominators are Opposites/i, test: (p) => /\\frac\{[^}]*\}\{[^}]*[a-z]/.test(p) },
    { lesson: "mcr3u-d20", ctx: /Unlike Denominators|Add and Subtract Rational Expressions|Rational Expressions \| (Add|Subtract)/i },
    { lesson: "mcr3u-d20", ctx: /Rational Expressions/i, test: (p) => /\}\s*[+-]\s*\\frac/.test(p) },
    { lesson: "mcr3u-d18", ctx: /Rational Expressions/i, prompt: /\\cdot|\\div|\\times|\}\s*\\frac/ },
    { lesson: "mcr3u-d17", ctx: /Rational Expressions/i, prompt: /\\frac/, not: /=/ },
    { lesson: "mcr3u-e5", ctx: /Complex Rational Expressions/i },
    { lesson: "mcr3u-e4", ctx: /Rationaliz|Divide Square Roots|Divide Radical/i },
    { lesson: "mcr3u-d22", ctx: /Multiply Square Roots|Multiply Radical|Add, Subtract, and Multiply Radical|Add and Subtract Square Roots|Add and Subtract Like/i },
    { lesson: "mcr3u-d21", ctx: /Simplify Square Roots|Simplify Radical|Simplify and Use Square Roots|Higher Roots|Radicals and Rational Exponents/i, prompt: /\\sqrt/, not: /\^\{?\\frac|\^\{\d\/\d\}/ },
    // Unit 3: quadratic functions and equations
    { lesson: "mcr3u-d28", ctx: /Quadratic/i, prompt: /discriminant|nature of the roots|how many (real )?(solutions|roots|zeros)/i },
    { lesson: "mcr3u-d30", ctx: /Nonlinear Equations/i, prompt: /x\^2|y\^2/, test: (p) => /y = -?\d*x [+-]|x [+-] y =|[+-] ?\d*y = /.test(p) },
    { lesson: "mcr3u-d26", ctx: /Quadratic Functions|Maximum and Minimum/i, prompt: /maximum|minimum|vertex/i },
    { lesson: "mcr3u-d31", ctx: /Applications Modeled by Quadratic|Quadratic Functions|Quadratic Equations/i, prompt: /height|revenue|profit|area|ball|metres|dollars/i },
    { lesson: "mcr3u-e7", ctx: /Radical Equations|Equations with Square Roots|Quadratic Inequalities/i },
    { lesson: "mcr3u-e7", ctx: /Other Types of Equations/i, prompt: /\\sqrt/ },
    { lesson: "mcr3u-d27", ctx: /Quadratic Equations|Quadratic Formula|Completing the Square|Square Root Property/i, prompt: /solve|=/i, not: /\^[3-9]/ },
    // Unit 4: exponential functions
    { lesson: "mcr3u-d36", ctx: /Exponential/i, prompt: /\^\{?[^}]*x/, not: /\\log|\\ln|e\^/, answerNot: /\\ln|\\log/, test: (p) => !/\\ln|\\log|decimal|nearest/i.test(p) },
    { lesson: "mcr3u-d35", ctx: /Rational Exponents/i, prompt: /[a-z]\^\{?-?\\frac|[a-z]\^\{-?\d+\/\d+\}/i },
    { lesson: "mcr3u-d34", ctx: /Rational Exponents/i, prompt: /\^\{?-?\\frac|\^\{-?\d+\/\d+\}/ },
    { lesson: "mcr3u-d33", ctx: /Integer Exponents|Exponents and Scientific Notation|Properties of Exponents/i, prompt: /\^\{?-/, not: /scientific/i },
    { lesson: "mcr3u-d43", ctx: /Exponential (Growth|Models)|Fitting Exponential|Exponential Functions/i, prompt: /decay|half-life|depreciat|decreas/i, not: /\log|\ln|e\^|logistic|continu/i },
    { lesson: "mcr3u-d42", ctx: /Exponential (Growth|Models)|Fitting Exponential|Exponential Functions/i, prompt: /grow|growth|increas|population|bacteria|invest/i, not: /\log|\ln|e\^|logistic|continu/i },
    { lesson: "mcr3u-d37", ctx: /Exponential Functions|Graphs of Exponential/i, not: /\\log|\\ln|e\^|logistic|continu|solve/i },
    { lesson: "mcr3u-e8", ctx: /Logarithmic Functions|Evaluate and Graph Logarithmic/i, prompt: LOG },
    // Unit 5: trigonometric ratios
    { lesson: "mcr3u-d47", ctx: /Angles \|/i, prompt: /coterminal|standard position|reference angle/i, not: RAD },
    { lesson: "mcr3u-d52", ctx: /Verifying Trigonometric Identities|Simplifying and Verifying/i, prompt: /verify|prove|identity/i, not: RAD },
    { lesson: "mcr3u-d51", ctx: /Verifying Trigonometric Identities|Simplifying and Verifying/i, prompt: /simplify/i, not: RAD },
    { lesson: "mcr3u-d50", ctx: /Other Trigonometric Functions/i, prompt: /\\(sec|csc|cot)/, not: RAD },
    { lesson: "mcr3u-d49", ctx: /Solving Trigonometric Equations/i, prompt: DEG, not: RAD, test: (p) => /=|solve/i.test(p) },
    { lesson: "mcr3u-d48", ctx: /Unit Circle|Other Trigonometric Functions/i, prompt: DEG, not: /\\pi|radian|arc/i },
    { lesson: "mcr3u-d46", ctx: /Right Triangle Trigonometry/i, prompt: /exact|\\sqrt/, not: RAD },
    { lesson: "mcr3u-d53", ctx: /Law of Sines/i, not: RAD },
    { lesson: "mcr3u-d54", ctx: /Law of Cosines/i, not: RAD },
    // Unit 6: sinusoidal functions (degrees)
    { lesson: "mcr3u-d65", ctx: /Modeling with Trigonometric/i, not: /\\pi|radian|e\^|\\ln/i },
    { lesson: "mcr3u-d62", ctx: /Graphs of the Sine and Cosine/i, prompt: /period|phase/i, not: RAD },
    { lesson: "mcr3u-d61", ctx: /Graphs of the Sine and Cosine/i, prompt: /amplitude|midline|vertical shift/i, not: RAD },
    // Unit 7: sequences and series
    { lesson: "mcr3u-d68", ctx: /Sequence/i, prompt: /recursive|a_\{?n ?- ?1\}?|a_\{n\+1\}|t_\{?n ?- ?1/i },
    { lesson: "mcr3u-d71", ctx: /Arithmetic Sequences|Series/i, prompt: /sum|S_\{?\d|series/i, test: (p) => !/geometric|ratio/i.test(p) && /arithmetic|common difference|\+ ?\d+ ?\+/i.test(p) },
    { lesson: "mcr3u-d72", ctx: /Geometric Sequences|Series/i, prompt: /sum|S_\{?\d|series/i, not: /infinite/i },
    { lesson: "mcr3u-e14", ctx: /Series and Their Notations|Infinite Series|Geometric Sequences and Series/i, prompt: /\\sum|infinite/i },
    { lesson: "mcr3u-d69", ctx: /Arithmetic Sequences/i },
    { lesson: "mcr3u-d70", ctx: /Geometric Sequences/i },
    { lesson: "mcr3u-d67", ctx: /Sequences and Their Notations|^Intermediate Algebra 2e :: Sequences/i },
    { lesson: "mcr3u-d73", ctx: /Binomial Theorem/i, prompt: /expand|term|binomial|Pascal|\)\^/i },
    // Unit 8: financial applications
    { lesson: "mcr3u-d76", ctx: /Interest|Exponential/i, prompt: /compound/i, not: /\\log|\\ln|e\^|continu/i },
    { lesson: "mcr3u-d75", ctx: /Simple Interest/i },
  ],

  MHF4U: [
    // Unit 1: polynomial functions
    { lesson: "mhf4u-d7", ctx: /Polynomial|Functions/i, prompt: /even|odd/i, test: (p) => /even|odd/.test(p) && /function/i.test(p) },
    { lesson: "mhf4u-d2", ctx: /Power Functions and Polynomial Functions/i, prompt: /end behavio|degree|leading/i },
    { lesson: "mhf4u-d5", ctx: /Zeros of Polynomial|Graphs of Polynomial/i, prompt: /zero|root|multiplicit|intercept/i },
    { lesson: "mhf4u-d3", ctx: /Graphs of Polynomial|Power Functions and Polynomial/i },
    { lesson: "mhf4u-e1", ctx: /Absolute Value Functions/i },
    // Unit 2: polynomial equations and inequalities
    { lesson: "mhf4u-d12", ctx: /Synthetic|Dividing Polynomials|Divide Polynomials/i, prompt: /synthetic/i },
    { lesson: "mhf4u-d13", ctx: /Remainder and Factor Theorem|Dividing Polynomials|Zeros of Polynomial/i, prompt: /remainder theorem|find the remainder/i },
    { lesson: "mhf4u-d14", ctx: /Remainder and Factor Theorem|Dividing Polynomials|Zeros of Polynomial/i, prompt: /factor theorem|is a factor|factor of/i },
    { lesson: "mhf4u-d11", ctx: /Long Division|Dividing Polynomials|Divide a Polynomial by a Binomial|Divide Polynomials/i, prompt: /divid|\\div|quotient/i, not: /monomial/i, test: (p) => /\\div\s*\([^)]*[a-z0-9]\s*[+-]|\\frac\{[^}]*\}\{[^}]*[a-z][^}]*[a-z0-9]\s*[+-][^}]*\}/.test(p) },
    { lesson: "mhf4u-d11", ctx: /Divide Polynomials|Dividing Polynomials/i, test: (p) => /\\div\s*\([^)]*[a-z0-9]\s*[+-]|\\frac\{[^}]*\}\{[^}]*[a-z][^}]*[a-z0-9]\s*[+-][^}]*\}/.test(p) },
    { lesson: "mhf4u-d15", ctx: /Sums and Differences of Cubes|General Strategy for Factoring/i, prompt: /\^3|\^4|cube/i },
    { lesson: "mhf4u-d16", ctx: /Polynomial Equations|Zeros of Polynomial/i, prompt: /=|zeros|solve/i, test: (p) => /\^[3-9]/.test(p) },
    { lesson: "mhf4u-d20", ctx: /Quadratic Inequalities|Polynomial Inequalities/i },
    { lesson: "mhf4u-d18", ctx: /Linear Inequalities|Compound Inequalities|Absolute Value Inequalities/i, prompt: INEQ },
    { lesson: "mhf4u-e4", ctx: /Complex Number/i },
    // Unit 3: rational functions
    { lesson: "mhf4u-d28", ctx: /Rational Inequalities/i },
    { lesson: "mhf4u-d29", ctx: /Applications with Rational Equations|Uniform Motion and Work/i },
    { lesson: "mhf4u-d27", ctx: /Solve Rational Equations|Rational Equations/i, prompt: /=/ },
    { lesson: "mhf4u-d26", ctx: /Rational Functions/i, prompt: /hole|removable|asymptote/i },
    { lesson: "mhf4u-d25", ctx: /Rational Functions/i },
    { lesson: "mhf4u-e6", ctx: /Partial Fractions/i },
    // Unit 4: trigonometric functions in radians
    { lesson: "mhf4u-d31", ctx: /Angles \|/i, prompt: /radian|\\pi/i },
    { lesson: "mhf4u-e8", ctx: /Angles \||Arc Length|angular/i, prompt: /arc|sector|angular|revolution/i },
    { lesson: "mhf4u-d33", ctx: /Other Trigonometric Functions/i, prompt: /\\(sec|csc|cot)/, test: (p) => RAD.test(p) },
    { lesson: "mhf4u-d32", ctx: /Unit Circle|Other Trigonometric Functions/i, prompt: RAD },
    { lesson: "mhf4u-d48", ctx: /^Calculus Volume 1 :: Trigonometric Functions/i, prompt: /=/, test: (p) => RAD.test(p) || /solve/i.test(p) },
    { lesson: "mhf4u-d32", ctx: /^Calculus Volume 1 :: Trigonometric Functions/i, prompt: RAD },
    { lesson: "mhf4u-d36", ctx: /Graphs of the Other Trigonometric/i, prompt: /\\(sec|csc|cot)/ },
    { lesson: "mhf4u-d35", ctx: /Graphs of the Other Trigonometric/i, prompt: /\\tan/ },
    { lesson: "mhf4u-d39", ctx: /Modeling with Trigonometric/i },
    { lesson: "mhf4u-d38", ctx: /Graphs of the Sine and Cosine/i, prompt: /equation|write|determine the function/i },
    { lesson: "mhf4u-d37", ctx: /Graphs of the Sine and Cosine/i },
    { lesson: "mhf4u-e7", ctx: /Inverse Trigonometric Functions/i },
    // Unit 5: identities and equations
    { lesson: "mhf4u-d45", ctx: /Double-Angle/i, prompt: /2x|2\\theta|2\\alpha|2\\beta|double/i },
    { lesson: "mhf4u-e9", ctx: /Half-Angle|Double-Angle|Sum-to-Product|Product-to-Sum/i },
    { lesson: "mhf4u-d44", ctx: /Sum and Difference Identities/i, prompt: /exact|evaluate|find/i },
    { lesson: "mhf4u-d43", ctx: /Sum and Difference Identities/i },
    { lesson: "mhf4u-d46", ctx: /Verifying Trigonometric Identities|Simplifying and Verifying/i, prompt: /verify|prove|identity/i },
    { lesson: "mhf4u-d42", ctx: /Verifying Trigonometric Identities|Simplifying and Verifying/i },
    { lesson: "mhf4u-d50", ctx: /Solving Trigonometric Equations/i, prompt: /\\(sin|cos|tan) ?\(?[2-9]|\\(sin|cos|tan)\\left\([2-9]/ },
    { lesson: "mhf4u-d49", ctx: /Solving Trigonometric Equations/i, prompt: /\^2/ },
    { lesson: "mhf4u-d48", ctx: /Solving Trigonometric Equations/i, prompt: RAD },
    { lesson: "mhf4u-e11", ctx: /Polar Form of Complex/i },
    // Unit 6: exponential and logarithmic functions
    { lesson: "mhf4u-d61", ctx: /Logarithm|Exponential/i, prompt: /pH|decibel|Richter|magnitude|intensity/i },
    { lesson: "mhf4u-d53", ctx: /Logarithmic Functions/i, prompt: /exponential form|logarithmic form|equivalent (exponential|logarithmic)/i },
    { lesson: "mhf4u-d55", ctx: /Graphs of Logarithmic Functions/i },
    { lesson: "mhf4u-d56", ctx: /Logarithmic Properties|Properties of Logarithms/i, prompt: /change of base|change-of-base|power rule/i },
    { lesson: "mhf4u-d58", ctx: /Logarithmic Properties|Properties of Logarithms/i, prompt: /expand|condense|single logarithm|rewrite|sum|difference/i },
    { lesson: "mhf4u-d57", ctx: /Logarithmic Properties|Properties of Logarithms/i },
    { lesson: "mhf4u-d62", ctx: /Exponential and Logarithmic Models|Exponential Growth and Decay|Fitting Exponential/i },
    { lesson: "mhf4u-e12", ctx: /Exponential and Logarithmic Equations|Logarithmic Functions/i, prompt: /\\ln|e\^/ },
    { lesson: "mhf4u-d60", ctx: /Exponential and Logarithmic Equations/i, test: (p) => /\\log[^=]*=|=[^$]*\\log/.test(p) && !/\^\{?[^}]*x/.test(p.split("=")[0] ?? "") },
    { lesson: "mhf4u-d59", ctx: /Exponential and Logarithmic Equations/i, prompt: /=/ },
    { lesson: "mhf4u-d54", ctx: /Logarithmic Functions|Evaluate and Graph Logarithmic/i, prompt: LOG },
    // Unit 7: rates of change
    { lesson: "mhf4u-d65", ctx: /Rates of Change and Behavior|average rate/i, prompt: /average rate/i },
    { lesson: "mhf4u-d67", ctx: /Rates of Change|Derivatives \||Defining the Derivative/i, prompt: /difference quotient|instantaneous/i },
    { lesson: "mhf4u-e14", ctx: /Finding Limits|Properties of Limits|Limit Laws/i },
    // Unit 8: combining functions
    { lesson: "mhf4u-d72", ctx: /Composition of Functions|Composite/i, prompt: /\\circ|f\(g\(|g\(f\(|composit/i },
    { lesson: "mhf4u-d71", ctx: /Composition of Functions/i, prompt: /\\frac\{f\}\{g\}|\(f\/g\)|f\/g|quotient/i },
    { lesson: "mhf4u-d70", ctx: /Composition of Functions/i, prompt: /\(fg\)|f \\cdot g|product|\(f g\)/i },
    { lesson: "mhf4u-d69", ctx: /Composition of Functions/i, prompt: /\(f ?[+-] ?g\)|sum|difference/i },
  ],

  MCV4U: [
    // Unit 1: limits
    { lesson: "mcv4u-e1", ctx: /Precise Definition of a Limit/i },
    { lesson: "mcv4u-e2", ctx: /Limits at Infinity/i },
    { lesson: "mcv4u-d6", ctx: /^(Calculus Volume 1|Precalculus 2e) :: Continuity/i },
    { lesson: "mcv4u-d5", ctx: /Limit Laws|Properties of Limits/i, prompt: /\\sqrt|\\frac\{1\}\{[a-z]/ },
    { lesson: "mcv4u-d4", ctx: /Limit Laws|Properties of Limits/i },
    { lesson: "mcv4u-d3", ctx: /Finding Limits: Numerical|A Preview of Calculus/i },
    { lesson: "mcv4u-d2", ctx: /Rates of Change and Behavior/i, prompt: /average rate/i },
    { lesson: "mcv4u-d2", ctx: /Derivative/i, prompt: /average rate/i },
    { lesson: "mcv4u-d7", ctx: /Defining the Derivative|^Precalculus 2e :: Derivatives/i, prompt: /tangent|slope/i, not: /plane/i },
    { lesson: "mcv4u-d10", ctx: /Defining the Derivative|Derivative as a Function|^Precalculus 2e :: Derivatives/i },
    // Unit 2: derivatives
    { lesson: "mcv4u-e3", ctx: /Implicit Differentiation/i },
    { lesson: "mcv4u-e4", ctx: /Related Rates/i },
    { lesson: "mcv4u-d17", ctx: /^Calculus Volume 1 :: The Chain Rule/i, not: /\\ln|e\^|\\sin|\\cos|\\tan|\\log/ },
    { lesson: "mcv4u-d14", ctx: /Differentiation Rules|Derivatives/i, prompt: /tangent line|normal line/i, not: /\\ln|e\^|\\sin|\\cos/ },
    { lesson: "mcv4u-d16", ctx: /Differentiation Rules/i, prompt: /\\frac\{[^}]*x/ },
    { lesson: "mcv4u-d15", ctx: /Differentiation Rules/i, prompt: /\)\s*\(/ },
    { lesson: "mcv4u-d13", ctx: /Differentiation Rules/i },
    // Unit 3: curve sketching
    { lesson: "mcv4u-e6", ctx: /Mean Value Theorem/i },
    { lesson: "mcv4u-e7", ctx: /L’Hôpital|L'Hôpital|Newton’s Method|Linear Approximations/i },
    { lesson: "mcv4u-d24", ctx: /Shape of a Graph|Maxima and Minima/i, prompt: /inflection/i },
    { lesson: "mcv4u-d23", ctx: /Shape of a Graph|Maxima and Minima/i, prompt: /concav/i },
    { lesson: "mcv4u-d33", ctx: /^Calculus Volume 1 :: Maxima and Minima/i, prompt: /absolute|interval|\[/i },
    { lesson: "mcv4u-d21", ctx: /^Calculus Volume 1 :: (Maxima and Minima|Derivatives and the Shape)/i, prompt: /critical|increasing|decreasing/i },
    { lesson: "mcv4u-d22", ctx: /^Calculus Volume 1 :: (Maxima and Minima|Derivatives and the Shape)/i },
    // Unit 4: motion and optimization
    { lesson: "mcv4u-d31", ctx: /Derivatives as Rates of Change/i, prompt: /velocity|acceleration|position|displacement/i },
    { lesson: "mcv4u-d37", ctx: /Derivatives as Rates of Change/i },
    { lesson: "mcv4u-d36", ctx: /Applied Optimization/i, prompt: /cost|revenue|profit|price/i },
    { lesson: "mcv4u-d35", ctx: /Applied Optimization/i, prompt: /distance|time|travel|minutes/i },
    { lesson: "mcv4u-d34", ctx: /Applied Optimization/i },
    // Unit 5: exponential and trigonometric derivatives
    { lesson: "mcv4u-e10", ctx: /Derivatives of Inverse Functions/i, prompt: /\\arc|\^\{-1\}/ },
    { lesson: "mcv4u-e9", ctx: /Derivatives of Exponential and Logarithmic/i, prompt: /\\ln|\\log|x\^x|logarithmic differentiation/i },
    { lesson: "mcv4u-d41", ctx: /Derivatives of Exponential and Logarithmic/i, prompt: /[2-9]\^\{?[^}]*x/ },
    { lesson: "mcv4u-d40", ctx: /Derivatives of Exponential and Logarithmic/i, prompt: /e\^/ },
    { lesson: "mcv4u-d44", ctx: /Derivatives of Trigonometric Functions|^Calculus Volume 1 :: The Chain Rule/i, prompt: TRIG, test: (p) => /\)\s*\(|\\frac|\^|\\(sin|cos|tan) ?\(?[0-9]*[a-z]\^|\\(sin|cos)\s*\\left\(/.test(p) },
    { lesson: "mcv4u-d43", ctx: /Derivatives of Trigonometric Functions/i, prompt: TRIG },
    { lesson: "mcv4u-e11", ctx: /Antiderivatives/i },
    { lesson: "mcv4u-e12", ctx: /Separable Equations|Basics of Differential|Exponential Growth and Decay \| /i },
    // Units 6-9: vectors, lines and planes
    { lesson: "mcv4u-d53", ctx: /Vectors/i, prompt: /velocity|airplane|plane flies|wind|current|boat|heading/i, not: /field/i },
    { lesson: "mcv4u-d52", ctx: /Vectors/i, prompt: /force|newtons|\bN\b|tension/i, not: /field/i },
    { lesson: "mcv4u-d61", ctx: /The Dot Product|Vectors/i, prompt: /projection|work/i },
    { lesson: "mcv4u-d59", ctx: /The Dot Product/i, prompt: /angle|orthogonal|perpendicular/i },
    { lesson: "mcv4u-d60", ctx: /The Dot Product/i },
    { lesson: "mcv4u-e15", ctx: /The Cross Product/i, prompt: /triple|volume|parallelepiped/i },
    { lesson: "mcv4u-d64", ctx: /The Cross Product/i, prompt: /area|torque|parallelogram|triangle/i },
    { lesson: "mcv4u-e16", ctx: /The Cross Product/i, prompt: /determinant/i, not: /\\vec|\\langle|\\times/ },
    { lesson: "mcv4u-d62", ctx: /The Cross Product/i },
    { lesson: "mcv4u-d78", ctx: /Equations of Lines and Planes in Space/i, prompt: /distance/i, test: (p) => /point/i.test(p) },
    { lesson: "mcv4u-d79", ctx: /Equations of Lines and Planes in Space/i, prompt: /distance/i },
    { lesson: "mcv4u-d73", ctx: /Equations of Lines and Planes in Space/i, prompt: /intersect/i, test: (p) => /line/i.test(p) && /plane/i.test(p) },
    { lesson: "mcv4u-d74", ctx: /Equations of Lines and Planes in Space/i, prompt: /intersect|skew|parallel/i, not: /plane/i },
    { lesson: "mcv4u-d75", ctx: /Equations of Lines and Planes in Space/i, prompt: /intersect|angle between/i },
    { lesson: "mcv4u-d70", ctx: /Equations of Lines and Planes in Space/i, prompt: /plane/i },
    { lesson: "mcv4u-d68", ctx: /Equations of Lines and Planes in Space/i },
    { lesson: "mcv4u-e17", ctx: /Vectors in Three Dimensions/i, prompt: /sphere/i },
    { lesson: "mcv4u-d56", ctx: /Vectors in Three Dimensions/i, prompt: /\[|\\langle|\\vec|magnitude|unit vector|\\hat/i, not: /\\cos t|\\sin t/ },
    { lesson: "mcv4u-e17", ctx: /Vectors in Three Dimensions/i, prompt: /sphere/i },
    { lesson: "mcv4u-d55", ctx: /Vectors in Three Dimensions/i },
    { lesson: "mcv4u-d54", ctx: /Vectors in the Plane|^Algebra and Trigonometry 2e :: Vectors/i, prompt: /component|magnitude|unit vector|\[|\\langle/i },
    { lesson: "mcv4u-d49", ctx: /Vectors in the Plane|^Algebra and Trigonometry 2e :: Vectors/i, not: /polar|rectangular/i },
    { lesson: "mcv4u-e18", ctx: /Gaussian Elimination/i },
    { lesson: "mcv4u-e16", ctx: /Matri|Determinant|Cramer/i },
  ],

  MDM4U: [
    // Units 1-2: counting
    { lesson: "mdm4u-d15", ctx: /Binomial Theorem/i, not: /geometric|sequence/i },
    { lesson: "mdm4u-d12", ctx: /Venn|Sets/i, not: /senator|bead/i },
    { lesson: "mdm4u-d7", ctx: /Counting Principles|Permutations/i, prompt: /letters|word|identical|alike/i },
    { lesson: "mdm4u-d4", ctx: /Counting Principles|Permutations/i, prompt: /!/, test: (p) => !/how many|ways/i.test(p) },
    { lesson: "mdm4u-d9", ctx: /Counting Principles/i, prompt: /choose|committee|C\(|select|combination|\\binom|subset|team/i },
    { lesson: "mdm4u-d5", ctx: /Counting Principles|Permutations/i, prompt: /arrange|order|P\(|line up|first|permutation/i },
    { lesson: "mdm4u-d3", ctx: /Counting Principles/i, prompt: /\bor\b/ },
    { lesson: "mdm4u-d2", ctx: /Counting Principles/i },
    // Units 3-4: probability
    { lesson: "mdm4u-d23", ctx: /Probability|Terminology|Two Basic Rules|Contingency|Tree/i, prompt: /given|conditional|P\([^)]*\|/i },
    { lesson: "mdm4u-d21", ctx: /Probability|Terminology|Two Basic Rules|Mutually Exclusive/i, prompt: /mutually exclusive|\bor\b|P\([^)]*\\cup/i },
    { lesson: "mdm4u-d22", ctx: /Probability|Terminology|Two Basic Rules|Independent/i, prompt: /independent|dependent|replacement|and then|both|\\cap/i },
    { lesson: "mdm4u-d25", ctx: /Probability/i, prompt: /C\(|choose|committee|select|hand/i, not: /\bmode\b/i },
    { lesson: "mdm4u-d29", ctx: /Expected Value|Discrete Random Variable/i, prompt: /expected|mean|average/i },
    { lesson: "mdm4u-d28", ctx: /Discrete Random Variable|Probability Distribution Function/i },
    { lesson: "mdm4u-d32", ctx: /Binomial Distribution/i },
    { lesson: "mdm4u-d34", ctx: /Hypergeometric/i },
    { lesson: "mdm4u-e8", ctx: /Geometric Distribution|Poisson/i },
    { lesson: "mdm4u-d30", ctx: /^.*Statistics.* :: The Uniform Distribution/i, prompt: /discrete|die|equally likely/i },
    { lesson: "mdm4u-d19", ctx: /Probability|Terminology/i, prompt: /probabilit|chance|odds/i },
    // Units 6-7: statistics
    { lesson: "mdm4u-d49", ctx: /Spread of the Data|Measures of the Center|standard deviation/i, prompt: /standard deviation|variance/i },
    { lesson: "mdm4u-d48", ctx: /Spread of the Data|Measures of the Center|Averages/i, prompt: /quartile|percentile|range|IQR/i },
    { lesson: "mdm4u-d47", ctx: /Measures of the Center|Geometric Mean|Arithmetic Mean|Averages/i, prompt: /mean|median|mode|average/i },
    { lesson: "mdm4u-d56", ctx: /Estimating the Binomial with the Normal/i },
    { lesson: "mdm4u-d55", ctx: /Normal Distribution/i, prompt: /percentile|find the value|what (score|value)|cutoff/i },
    { lesson: "mdm4u-d50", ctx: /Standard Normal/i, prompt: /z-score|z score|\bz\b|standard deviations? (above|below)/i },
    { lesson: "mdm4u-d54", ctx: /Normal Distribution/i },
    { lesson: "mdm4u-d52", ctx: /Continuous Probability|Uniform Distribution|Exponential Distribution/i },
    { lesson: "mdm4u-e11", ctx: /Central Limit Theorem/i },
    { lesson: "mdm4u-d57", ctx: /Confidence Interval|Population Proportion|Sample Size/i },
    { lesson: "mdm4u-e12", ctx: /Hypothesis|Rare Events|Type I/i },
    { lesson: "mdm4u-d62", ctx: /Outliers|residual/i },
    { lesson: "mdm4u-d61", ctx: /Prediction|Regression/i, prompt: /regression|predict|correlat|line of best fit/i },
    { lesson: "mdm4u-d60", ctx: /Correlation|Scatter Plots/i },
    { lesson: "mdm4u-e14", ctx: /Goodness-of-Fit|Test of Independence|Homogeneity|Chi-Square/i },
  ],
};

/** Every daily lesson an item belongs to (at most one per course). */
export function matchLessons(context: string, prompt: string, answer = ""): string[] {
  const out: string[] = [];
  for (const rules of Object.values(RULES)) {
    for (const r of rules ?? []) {
      if (!r.ctx.test(context)) continue;
      if (r.prompt && !r.prompt.test(prompt)) continue;
      if (r.not && r.not.test(prompt)) continue;
      if (r.answerNot && r.answerNot.test(answer)) continue;
      if (r.test && !r.test(prompt)) continue;
      out.push(r.lesson);
      break;
    }
  }
  return out;
}

/**
 * OpenStax context is "<section> | <objective>". In chapter reviews the objective is
 * the real section ("7.2 Factor Trinomials..." or a section title), so use it instead.
 */
export function effectiveContext(book: string, context: string, sectionTitles: Set<string>): string {
  const [section, objective = ""] = context.split(" | ");
  const numbered = objective.match(/^\d+\.\d+\s+(.*)$/);
  if (numbered) return `${book} :: ${numbered[1]} | ${objective}`;
  if (sectionTitles.has(objective.trim())) return `${book} :: ${objective} | ${objective}`;
  return `${book} :: ${section} | ${objective}`;
}
