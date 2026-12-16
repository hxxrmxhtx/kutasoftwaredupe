import { describe, expect, it } from "vitest";
import {
  formatFactor,
  formatFraction,
  formatLinear,
  formatPolynomial,
  formatRadical,
  formatTerm,
  frac,
} from "@/lib/mathFormat";

describe("mathFormat", () => {
  it("formats polynomials without ugly coefficients", () => {
    expect(formatPolynomial([1, -3, 0])).toBe("x^2 - 3x");
    expect(formatPolynomial([-1, 0, 5])).toBe("-x^2 + 5");
    expect(formatPolynomial([0, 0, 0])).toBe("0");
    expect(formatPolynomial([2, 1, -1])).toBe("2x^2 + x - 1");
    expect(formatPolynomial([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe("x^{10}");
  });
  it("reduces fractions and keeps the sign outside", () => {
    expect(formatFraction(2, 4)).toBe("\\frac{1}{2}");
    expect(formatFraction(3, -6)).toBe("-\\frac{1}{2}");
    expect(formatFraction(8, 4)).toBe("2");
    expect(formatFraction(0, 5)).toBe("0");
  });
  it("formats terms and linear expressions", () => {
    expect(formatTerm(-1, "x")).toBe("-x");
    expect(formatTerm(frac(-1, 2), "x")).toBe("-\\frac{1}{2}x");
    expect(formatLinear(3, 0)).toBe("3x");
    expect(formatLinear(1, -4)).toBe("x - 4");
    expect(formatFactor(2, -1)).toBe("(2x - 1)");
    expect(formatFactor(3, 0)).toBe("3x");
  });
  it("simplifies radicals", () => {
    expect(formatRadical(72)).toBe("6\\sqrt{2}");
    expect(formatRadical(49)).toBe("7");
    expect(formatRadical(5)).toBe("\\sqrt{5}");
  });
});
