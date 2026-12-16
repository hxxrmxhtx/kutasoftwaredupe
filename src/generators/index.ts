import type { CheckedGenerator } from "./define";
import { exponentLaws } from "./mth1w/exponentLaws";
import { slope } from "./mth1w/slope";
import { solveLinear } from "./mth1w/solveLinear";
import { factorQuadratics } from "./mpm2d/factorQuadratics";
import { linearSystems } from "./mpm2d/linearSystems";
import { solveQuadratic } from "./mpm2d/solveQuadratic";
import { trigRatios } from "./mpm2d/trigRatios";
import { functionNotation } from "./mcr3u/functionNotation";
import { inverseFunctions } from "./mcr3u/inverseFunctions";
import { logarithms } from "./mhf4u/logarithms";
import { powerRule } from "./mcv4u/powerRule";
import { vectorOps } from "./mcv4u/vectors";
import { counting } from "./mdm4u/counting";

/** Every procedural generator, keyed by lessonId. */
export const GENERATORS: Record<string, CheckedGenerator> = Object.fromEntries(
  [
    exponentLaws,
    solveLinear,
    slope,
    factorQuadratics,
    solveQuadratic,
    linearSystems,
    trigRatios,
    functionNotation,
    inverseFunctions,
    logarithms,
    powerRule,
    vectorOps,
    counting,
  ].map((g) => [g.lessonId, g]),
);
