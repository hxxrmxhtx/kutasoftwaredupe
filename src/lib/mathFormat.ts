/**
 * Shared LaTeX formatting helpers. Every generator routes expressions through
 * these so output never contains things like `1x^2 + -3x + 0` or `\frac{2}{4}`.
 *
 * LaTeX produced here deliberately sticks to a small, safe subset (\frac,
 * \sqrt, ^{}, \left( \right), \cdot, \times, \vec, \circ, \angle) that both
 * KaTeX and @m2d/math (Word OMML) understand.
 */

export interface Frac {
  n: number;
  d: number;
}
export type Coef = number | Frac;

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

/** Build a reduced fraction with a positive denominator. */
export function frac(n: number, d = 1): Frac {
  if (d === 0) throw new Error("Zero denominator");
  if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error(`Non-integer fraction ${n}/${d}`);
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  const nn = (s * n) / g;
  return { n: nn === 0 ? 0 : nn, d: (s * d) / g };
}

export const toFrac = (c: Coef): Frac => (typeof c === "number" ? frac(c, 1) : frac(c.n, c.d));
export const fracAdd = (a: Coef, b: Coef): Frac => {
  const x = toFrac(a), y = toFrac(b);
  return frac(x.n * y.d + y.n * x.d, x.d * y.d);
};
export const fracSub = (a: Coef, b: Coef): Frac => {
  const y = toFrac(b);
  return fracAdd(a, { n: -y.n, d: y.d });
};
export const fracMul = (a: Coef, b: Coef): Frac => {
  const x = toFrac(a), y = toFrac(b);
  return frac(x.n * y.n, x.d * y.d);
};
export const fracDiv = (a: Coef, b: Coef): Frac => {
  const x = toFrac(a), y = toFrac(b);
  return frac(x.n * y.d, x.d * y.n);
};
export const fracEq = (a: Coef, b: Coef): boolean => {
  const x = toFrac(a), y = toFrac(b);
  return x.n === y.n && x.d === y.d;
};
export const isInt = (c: Coef): boolean => toFrac(c).d === 1;
export const fracValue = (c: Coef): number => {
  const f = toFrac(c);
  return f.n / f.d;
};

/** Plain-text rational for machine checks, e.g. "(-3/4)". */
export function textFrac(c: Coef): string {
  const f = toFrac(c);
  return f.d === 1 ? `(${f.n})` : `(${f.n}/${f.d})`;
}

/** `\frac{3}{4}`, `-\frac{3}{4}`, `5`. Always reduced; sign kept outside the fraction. */
export function formatFraction(n: number, d = 1): string {
  const f = frac(n, d);
  if (f.d === 1) return String(f.n);
  const body = `\\frac{${Math.abs(f.n)}}{${f.d}}`;
  return f.n < 0 ? `-${body}` : body;
}

export function formatCoefValue(c: Coef): string {
  const f = toFrac(c);
  return formatFraction(f.n, f.d);
}

/** Format a decimal for display: no trailing zeros, no "-0". */
export function formatNumber(x: number, maxDp = 4): string {
  const r = Number(x.toFixed(maxDp));
  const v = Object.is(r, -0) ? 0 : r;
  return String(v);
}

/** Round and always show exactly `dp` decimals (for measurement answers). */
export function formatFixed(x: number, dp: number): string {
  const s = x.toFixed(dp);
  return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s;
}

/** `x`, `x^2`, `x^{10}`, `x^{-3}`, "" for exponent 0. */
export function formatPower(base: string, exp: number | string): string {
  if (exp === 0 || exp === "0") return "";
  if (exp === 1 || exp === "1") return base;
  const e = String(exp);
  return e.length === 1 ? `${base}^${e}` : `${base}^{${e}}`;
}

/**
 * One signed term: coefficient times a variable part. Returns "" for a zero
 * coefficient. `formatTerm(-1, "x^2")` -> `-x^2`, `formatTerm(1, "")` -> `1`.
 */
export function formatTerm(coef: Coef, vars = ""): string {
  const f = toFrac(coef);
  if (f.n === 0) return "";
  if (!vars) return formatFraction(f.n, f.d);
  if (f.d === 1) {
    if (f.n === 1) return vars;
    if (f.n === -1) return `-${vars}`;
    return `${f.n}${vars}`;
  }
  return `${formatFraction(f.n, f.d)}${vars}`;
}

/** Join already-formatted signed terms: ["3x", "-2", ""] -> "3x - 2". */
export function joinTerms(terms: string[]): string {
  const parts = terms.filter((t) => t !== "");
  if (parts.length === 0) return "0";
  let out = parts[0];
  for (const t of parts.slice(1)) {
    out += t.startsWith("-") ? ` - ${t.slice(1)}` : ` + ${t}`;
  }
  return out;
}

/** Polynomial from coefficients, highest degree first: [2,-3,0,1] -> `2x^3 - 3x^2 + 1`. */
export function formatPolynomial(coeffs: Coef[], variable = "x"): string {
  const deg = coeffs.length - 1;
  return joinTerms(coeffs.map((c, i) => formatTerm(c, formatPower(variable, deg - i))));
}

/** `ax + b` -> e.g. `-x + 4`, `3x`, `-\frac{1}{2}x - 5`. */
export function formatLinear(a: Coef, b: Coef, variable = "x"): string {
  return formatPolynomial([a, b], variable);
}

/** Linear combination of named parts: [[2,"x"],[-1,"y"],[4,""]] -> `2x - y + 4`. */
export function formatCombo(parts: Array<[Coef, string]>): string {
  return joinTerms(parts.map(([c, v]) => formatTerm(c, v)));
}

/** Binomial factor `(ax + b)`; drops parentheses when b = 0 (`3x`). */
export function formatFactor(a: number, b: number, variable = "x"): string {
  if (b === 0) return formatTerm(a, variable);
  return `(${formatLinear(a, b, variable)})`;
}

/** `+ 3` / `- 3` for appending to an expression. */
export function formatSigned(c: Coef, vars = ""): string {
  const t = formatTerm(c, vars);
  if (t === "") return "";
  return t.startsWith("-") ? `- ${t.slice(1)}` : `+ ${t}`;
}

/** Wrap negatives in parentheses for substitution: -3 -> `(-3)`, 4 -> `4`. */
export function paren(c: Coef): string {
  const s = formatCoefValue(c);
  return s.startsWith("-") ? `\\left(${s}\\right)` : s;
}

/** `(3, -2)` */
export function formatPoint(...coords: Coef[]): string {
  return `\\left(${coords.map(formatCoefValue).join(", ")}\\right)`;
}

/** `[3, -2, 5]` vector component form. */
export function formatVector(...coords: Coef[]): string {
  return `\\left[${coords.map(formatCoefValue).join(", ")}\\right]`;
}

/** Machine-readable polynomial for mathjs checks: [2,-3,1] -> "(2)*x^2 + (-3)*x^1 + (1)". */
export function textPolynomial(coeffs: Coef[], variable = "x"): string {
  const deg = coeffs.length - 1;
  return coeffs
    .map((c, i) => {
      const p = deg - i;
      return p === 0 ? textFrac(c) : `${textFrac(c)}*${variable}^${p}`;
    })
    .join(" + ");
}

/** Simplified radical: sqrt(72) -> { outside: 6, inside: 2 }. */
export function simplifyRadical(n: number): { outside: number; inside: number } {
  let outside = 1;
  let inside = n;
  for (let k = 2; k * k <= inside; k++) {
    while (inside % (k * k) === 0) {
      inside /= k * k;
      outside *= k;
    }
  }
  return { outside, inside };
}

/** `6\sqrt{2}`, `\sqrt{5}`, `7` */
export function formatRadical(n: number): string {
  const { outside, inside } = simplifyRadical(n);
  if (inside === 1) return String(outside);
  return `${outside === 1 ? "" : outside}\\sqrt{${inside}}`;
}

/** "a 40" / "an 80" / "an 11": the indefinite article English uses before a spoken number. */
export function withArticle(n: number): string {
  const s = String(Math.abs(Math.trunc(n)));
  const an = s.startsWith("8") || /^1[18](\d{3})*$/.test(s);
  return `${an ? "an" : "a"} ${n}`;
}
