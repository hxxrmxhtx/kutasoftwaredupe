import type { CourseCode } from "@/lib/types";

/**
 * Ontario Grades 9-12 curriculum tree: Course -> Unit -> Lesson (micro-skill).
 * A lesson is "available" when it has a procedural generator (src/generators)
 * and/or items in a bank shard (src/data/bank/<course>/<unit>.json).
 */
export interface Lesson {
  id: string;
  title: string;
}
export interface Unit {
  id: string;
  title: string;
  lessons: Lesson[];
}
export interface Course {
  code: CourseCode;
  grade: number;
  title: string;
  units: Unit[];
}

export const CURRICULUM: Course[] = [
  {
    code: "MTH1W",
    grade: 9,
    title: "Mathematics (De-streamed)",
    units: [
      {
        id: "mth1w-number",
        title: "Number",
        lessons: [
          { id: "mth1w-exponent-laws", title: "Exponent laws" },
          { id: "mth1w-scientific-notation", title: "Scientific notation" },
        ],
      },
      {
        id: "mth1w-algebra",
        title: "Algebra",
        lessons: [
          { id: "mth1w-solve-linear", title: "Solving linear equations" },
          { id: "mth1w-simplify-expressions", title: "Simplifying algebraic expressions" },
        ],
      },
      {
        id: "mth1w-linear",
        title: "Linear relations",
        lessons: [
          { id: "mth1w-slope", title: "Slope and equations of lines" },
          { id: "mth1w-graphing-lines", title: "Graphing linear relations" },
        ],
      },
      {
        id: "mth1w-geometry",
        title: "Geometry & measurement",
        lessons: [{ id: "mth1w-surface-area-volume", title: "Surface area and volume" }],
      },
    ],
  },
  {
    code: "MPM2D",
    grade: 10,
    title: "Principles of Mathematics",
    units: [
      {
        id: "mpm2d-linear-systems",
        title: "Linear systems",
        lessons: [{ id: "mpm2d-linear-systems", title: "Solving linear systems" }],
      },
      {
        id: "mpm2d-quadratics",
        title: "Quadratic expressions & equations",
        lessons: [
          { id: "mpm2d-factor-quadratics", title: "Factoring quadratics" },
          { id: "mpm2d-solve-quadratic", title: "Solving quadratics by factoring" },
          { id: "mpm2d-quadratic-concepts", title: "Reasoning about quadratics" },
          { id: "mpm2d-vertex-form", title: "Vertex form and completing the square" },
        ],
      },
      {
        id: "mpm2d-trigonometry",
        title: "Trigonometry",
        lessons: [
          { id: "mpm2d-trig-ratios", title: "Primary trigonometric ratios" },
          { id: "mpm2d-similar-triangles", title: "Similar triangles" },
        ],
      },
    ],
  },
  {
    code: "MCR3U",
    grade: 11,
    title: "Functions",
    units: [
      {
        id: "mcr3u-functions",
        title: "Characteristics of functions",
        lessons: [
          { id: "mcr3u-function-notation", title: "Function notation" },
          { id: "mcr3u-inverse-linear", title: "Inverse of a linear function" },
          { id: "mcr3u-transformations", title: "Transformations of functions" },
        ],
      },
      {
        id: "mcr3u-exponential",
        title: "Exponential functions",
        lessons: [{ id: "mcr3u-rational-exponents", title: "Rational exponents" }],
      },
      {
        id: "mcr3u-trig",
        title: "Trigonometric functions",
        lessons: [{ id: "mcr3u-special-angles", title: "Special angles and the CAST rule" }],
      },
    ],
  },
  {
    code: "MHF4U",
    grade: 12,
    title: "Advanced Functions",
    units: [
      {
        id: "mhf4u-polynomial",
        title: "Polynomial functions",
        lessons: [{ id: "mhf4u-remainder-theorem", title: "Remainder and factor theorems" }],
      },
      {
        id: "mhf4u-exponential-log",
        title: "Exponential & logarithmic functions",
        lessons: [
          { id: "mhf4u-evaluate-logs", title: "Evaluating logarithms" },
          { id: "mhf4u-log-equations", title: "Solving exponential and log equations" },
        ],
      },
      {
        id: "mhf4u-trig",
        title: "Trigonometric functions",
        lessons: [{ id: "mhf4u-radian-measure", title: "Radian measure" }],
      },
    ],
  },
  {
    code: "MCV4U",
    grade: 12,
    title: "Calculus and Vectors",
    units: [
      {
        id: "mcv4u-derivatives",
        title: "Derivatives",
        lessons: [
          { id: "mcv4u-power-rule", title: "Power rule" },
          { id: "mcv4u-product-quotient", title: "Product and quotient rules" },
        ],
      },
      {
        id: "mcv4u-vectors",
        title: "Vectors",
        lessons: [{ id: "mcv4u-vector-operations", title: "Vector operations in 2-space and 3-space" }],
      },
    ],
  },
  {
    code: "MDM4U",
    grade: 12,
    title: "Data Management",
    units: [
      {
        id: "mdm4u-counting",
        title: "Counting & probability",
        lessons: [
          { id: "mdm4u-permutations-combinations", title: "Permutations and combinations" },
          { id: "mdm4u-probability", title: "Probability" },
        ],
      },
      {
        id: "mdm4u-statistics",
        title: "One-variable statistics",
        lessons: [{ id: "mdm4u-measures-central-tendency", title: "Measures of central tendency" }],
      },
    ],
  },
];

export interface LessonRef {
  course: Course;
  unit: Unit;
  lesson: Lesson;
}

export const LESSON_INDEX: Record<string, LessonRef> = Object.fromEntries(
  CURRICULUM.flatMap((course) =>
    course.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.id, { course, unit, lesson }] as const)),
  ),
);
