import type { CheckedGenerator } from "./define";
import { exponentLaws } from "./mth1w/exponentLaws";
import { graphingLines } from "./mth1w/graphingLines";
import { scientificNotation } from "./mth1w/scientificNotation";
import { simplifyExpressions } from "./mth1w/simplifyExpressions";
import { slope } from "./mth1w/slope";
import { solveLinear } from "./mth1w/solveLinear";
import { surfaceAreaVolume } from "./mth1w/surfaceAreaVolume";
import { factorQuadratics } from "./mpm2d/factorQuadratics";
import { linearSystems } from "./mpm2d/linearSystems";
import { similarTriangles } from "./mpm2d/similarTriangles";
import { solveQuadratic } from "./mpm2d/solveQuadratic";
import { trigRatios } from "./mpm2d/trigRatios";
import { vertexForm } from "./mpm2d/vertexForm";
import { functionNotation } from "./mcr3u/functionNotation";
import { inverseFunctions } from "./mcr3u/inverseFunctions";
import { rationalExponents } from "./mcr3u/rationalExponents";
import { specialAngles } from "./mcr3u/specialAngles";
import { transformations } from "./mcr3u/transformations";
import { logarithms } from "./mhf4u/logarithms";
import { logEquations } from "./mhf4u/logEquations";
import { radianMeasure } from "./mhf4u/radianMeasure";
import { remainderTheorem } from "./mhf4u/remainderTheorem";
import { powerRule } from "./mcv4u/powerRule";
import { productQuotient } from "./mcv4u/productQuotient";
import { vectorOps } from "./mcv4u/vectors";
import { centralTendency } from "./mdm4u/centralTendency";
import { counting } from "./mdm4u/counting";
import { probability } from "./mdm4u/probability";
import { compoundInterest, appreciation, presentValue, annuityAmount, annuityPresentValue } from "./finance";
import { quartilesMth1w, quartilesMdm4u, standardDeviation } from "./statistics";
import { midpoint, circleAtOrigin, medians, perpendicularBisectors, altitudes, pointLineDistance, classifyTriangles } from "./mpm2d/analyticGeometry";
import { sineLaw, cosineLawSide, cosineLawAngle, trigLawApplications } from "./mpm2d/trigLaws";
import { discriminant } from "./mpm2d/discriminant";
import { finiteDifferences, instantaneousRate } from "./mhf4u/ratesAndDifferences";
import { combiningRules, motionProblems, derivativeExp, lines2dVector, lines2dScalar, ratesWithLimits } from "./mcv4u/calculusExtra";
import { factorials, additiveCounting, subsets, pascal, circular, probabilityPermutations } from "./mdm4u/countingExtra";
import { uniformDistribution, binomialDistribution, hypergeometricDistribution, normalDistribution } from "./mdm4u/distributions";

/** Every procedural generator, keyed by lessonId. */
export const GENERATORS: Record<string, CheckedGenerator> = Object.fromEntries(
  [
    exponentLaws,
    scientificNotation,
    solveLinear,
    simplifyExpressions,
    slope,
    graphingLines,
    surfaceAreaVolume,
    linearSystems,
    factorQuadratics,
    solveQuadratic,
    vertexForm,
    trigRatios,
    similarTriangles,
    functionNotation,
    inverseFunctions,
    transformations,
    rationalExponents,
    specialAngles,
    remainderTheorem,
    logarithms,
    logEquations,
    radianMeasure,
    powerRule,
    productQuotient,
    vectorOps,
    counting,
    probability,
    // Daily-lesson generators (lesson ids from the Ontario outline).
    compoundInterest, appreciation, presentValue, annuityAmount, annuityPresentValue,
    quartilesMth1w, quartilesMdm4u, standardDeviation,
    midpoint, circleAtOrigin, medians, perpendicularBisectors, altitudes, pointLineDistance, classifyTriangles,
    sineLaw, cosineLawSide, cosineLawAngle, trigLawApplications, discriminant,
    finiteDifferences, instantaneousRate,
    combiningRules, motionProblems, derivativeExp, lines2dVector, lines2dScalar, ratesWithLimits,
    factorials, additiveCounting, subsets, pascal, circular, probabilityPermutations,
    uniformDistribution, binomialDistribution, hypergeometricDistribution, normalDistribution,
    centralTendency,
  ].map((g) => [g.lessonId, g]),
);
