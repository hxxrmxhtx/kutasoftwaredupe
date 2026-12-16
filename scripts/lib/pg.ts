import { evaluate } from "mathjs";
import { createRng } from "../../src/lib/rng";

/**
 * A deliberately small reader for WeBWorK .pg problem files.
 *
 * `parsePgMeta` reads the `## DBsubject(...)` style tagging header.
 * `instantiatePg` runs the *simple* subset of PG that most single-answer
 * arithmetic/algebra templates use: scalar assignments built from numbers,
 * variables, arithmetic, random()/non_zero_random(), `do {...} until (...)`
 * retry loops, one text block (BEGIN_TEXT, TEXT(EV2(<<EOT)) or BEGIN_PGML) and
 * exactly one numeric answer. Everything is evaluated with mathjs (never eval), and
 * anything outside the subset throws PgUnsupported so the file becomes a
 * "blueprint" for a human to port into a TypeScript generator instead.
 */

export class PgUnsupported extends Error {}

export interface PgMeta {
  subject?: string;
  chapter?: string;
  section?: string;
  level?: number;
  keywords: string[];
  author?: string;
  institution?: string;
}

const metaValue = (src: string, tag: string): string | undefined => {
  const m = src.match(new RegExp(`^##\\s*${tag}\\s*\\((.*)\\)\\s*$`, "mi"));
  if (!m) return undefined;
  const v = m[1].trim().replace(/^['"]|['"]$/g, "").trim();
  return v || undefined;
};

export function parsePgMeta(src: string): PgMeta {
  const level = Number(metaValue(src, "Level"));
  const kw = metaValue(src, "KEYWORDS");
  return {
    subject: metaValue(src, "DBsubject"),
    chapter: metaValue(src, "DBchapter"),
    section: metaValue(src, "DBsection"),
    level: Number.isFinite(level) && level >= 1 && level <= 6 ? level : undefined,
    keywords: kw ? kw.split(",").map((k) => k.trim().replace(/^['"]|['"]$/g, "").trim()).filter(Boolean) : [],
    author: metaValue(src, "Author"),
    institution: metaValue(src, "Institution"),
  };
}

/** Value of a PG variable: a number, optionally with a unit or currency marker. */
interface PgValue {
  n: number;
  unit?: string;
  currency?: boolean;
}

export interface PgInstance {
  promptLatex: string;
  answerLatex: string;
}

const DISPLAY_VARS: Record<string, string> = {
  PAR: "\n\n",
  BR: "\n\n",
  BBOLD: "",
  EBOLD: "",
  BITALIC: "",
  EITALIC: "",
  BCENTER: "",
  ECENTER: "",
  SPACE: " ",
  HR: "\n\n",
  LQ: "“",
  RQ: "”",
  DOLLAR: "\\$",
  BUL: "",
  EUL: "",
};

const IGNORED_STATEMENT = [
  /^DOCUMENT\(\)$/,
  /^ENDDOCUMENT\(\)$/,
  /^loadMacros\(/s,
  /^TEXT\(\s*beginproblem\(\)\s*\)$/,
  /^\$showPartialCorrectAnswers\s*=/,
  /^\$showPartialCredit\w*\s*=/,
  /^Context\(\s*["'](Numeric|Currency|LimitedNumeric|Fraction|LimitedFraction)["']\s*\)$/,
  /^Context\(\)->(flags|currency|variables|noreduce|texStrings|normalStrings)\b/,
  /^COMMENT\(/,
  /^install_problem_grader\(/,
  /^\$refreshCachedImages\s*=/,
  /^\$PROBLEM_GRADER/,
];

/** Pull the problem text and answer blanks out of the file, leaving placeholders. */
function extractBlocks(src: string): { code: string; text: string; pgml: boolean } {
  let code = src.replace(/^\s*#.*$/gm, "").replace(/^ENDDOCUMENT\(\);[\s\S]*$/m, "ENDDOCUMENT();");
  const texts: Array<{ body: string; pgml: boolean }> = [];
  // Drop solution / hint blocks entirely.
  code = code.replace(/BEGIN_(PGML_)?(SOLUTION|HINT)[\s\S]*?END_(PGML_)?(SOLUTION|HINT)/g, "");
  code = code.replace(/SOLUTION\(\s*EV3\(\s*<<'?(\w+)'?\s*\)\s*\)\s*;[\s\S]*?^\1\s*$/gm, "");
  code = code.replace(/HINT\(\s*EV3\(\s*<<'?(\w+)'?\s*\)\s*\)\s*;[\s\S]*?^\1\s*$/gm, "");
  code = code.replace(/BEGIN_PGML\b([\s\S]*?)END_PGML\b/g, (_m, body: string) => {
    texts.push({ body, pgml: true });
    return ";__TEXT__;";
  });
  code = code.replace(/BEGIN_TEXT\b([\s\S]*?)END_TEXT\b/g, (_m, body: string) => {
    texts.push({ body, pgml: false });
    return ";__TEXT__;";
  });
  code = code.replace(/TEXT\(\s*EV[23]\(\s*<<'?(\w+)'?\s*\)\s*\)\s*;([\s\S]*?)^\1\s*$/gm, (_m, _tag, body: string) => {
    texts.push({ body, pgml: false });
    return ";__TEXT__;";
  });
  // Trailing "# comment" on code lines (not "$#array").
  code = code.replace(/(^|[;)}\s])#(?!#).*$/gm, "$1");
  if (texts.length !== 1) throw new PgUnsupported(texts.length ? "several text blocks" : "no text block");
  return { code, text: texts[0].body, pgml: texts[0].pgml };
}

/** Split top-level statements on ';' (no nested braces except do{...}until). */
function statements(code: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  let quote: string | null = null;
  for (const ch of code) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    if (ch === "{" || ch === "(") depth++;
    if (ch === "}" || ch === ")") depth--;
    if (ch === ";" && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const fmtNum = (n: number): string => {
  if (!Number.isFinite(n)) throw new PgUnsupported("non-finite value");
  const r = Math.round(n * 1e6) / 1e6;
  if (Math.abs(r - n) > 1e-9 * Math.max(1, Math.abs(n))) throw new PgUnsupported("long decimal");
  return String(r);
};

class Interp {
  vars = new Map<string, PgValue>();
  answerVars: string[] = [];
  constructor(private rand: () => number) {}

  /** Evaluate a Perl numeric expression via mathjs after substituting known values. */
  expr(src: string): PgValue {
    let s = src.trim();
    let unit: string | undefined;
    let currency = false;
    const wrap = s.match(/^(Real|Compute|Currency|NumberWithUnits|Fraction)\((.*)\)$/s);
    if (wrap) {
      const inner = wrap[2].trim();
      if (wrap[1] === "Currency") currency = true;
      if (wrap[1] === "NumberWithUnits") {
        const m = inner.match(/^"([^"]*?)\s+([a-zA-Z^0-9]+)"$/) ?? inner.match(/^"([^"]*)"\s*,\s*"([^"]+)"$/);
        if (!m) throw new PgUnsupported("NumberWithUnits form");
        return { n: this.expr(m[1].replace(/^"|"$/g, "")).n, unit: m[2] };
      }
      const str = inner.match(/^"([^"]*)"$/);
      s = str ? str[1] : inner;
      if (wrap[1] === "Fraction") {
        const parts = s.split(",");
        if (parts.length !== 2) throw new PgUnsupported("Fraction form");
        return { n: this.expr(parts[0]).n / this.expr(parts[1]).n };
      }
    }
    // random(a,b[,step]) / non_zero_random(a,b[,step]) / list_random(...)
    for (let guard = 0; guard < 20; guard++) {
      const m = s.match(/\b(non_zero_random|random|list_random)\(([^()]*)\)/);
      if (!m) break;
      const args = m[2].split(",").map((a) => this.expr(a).n);
      let value: number;
      if (m[1] === "list_random") value = args[Math.floor(this.rand() * args.length)];
      else {
        const [a, b, step = 1] = args;
        if (!(step > 0) || b < a || (b - a) / step > 10000) throw new PgUnsupported("random range");
        const k = Math.floor((b - a) / step + 1e-9) + 1;
        let tries = 0;
        do {
          value = a + step * Math.floor(this.rand() * k);
          value = Math.round(value * 1e9) / 1e9;
        } while (m[1] === "non_zero_random" && value === 0 && ++tries < 100);
      }
      s = s.slice(0, m.index) + `(${value})` + s.slice(m.index! + m[0].length);
    }
    s = s.replace(/\$\{?(\w+)\}?/g, (_m, name: string) => {
      const v = this.vars.get(name);
      if (!v) throw new PgUnsupported(`unknown variable $${name}`);
      if (v.currency) currency = true;
      if (v.unit) unit = v.unit;
      return `(${v.n})`;
    });
    if (/[@"'\[\]{}$]|->|=~|\?|\bx\b/.test(s)) throw new PgUnsupported(`expression: ${src.slice(0, 40)}`);
    if (/\^/.test(s)) throw new PgUnsupported("perl xor"); // ^ is XOR in Perl, never a power
    const js = s
      .replace(/\*\*/g, "^")
      .replace(/&&/g, " and ")
      .replace(/\|\|/g, " or ")
      .replace(/(?<![<>=!])!(?!=)/g, " not ")
      .replace(/%/g, " mod ")
      .replace(/\bint\(/g, "fix(")
      .replace(/\beq\b/g, "==")
      .replace(/\bne\b/g, "!=");
    if (/[a-zA-Z_]\w*/.test(js.replace(/\b(sqrt|abs|fix|round|floor|ceil|exp|log|pi|e|and|or|not|mod|gcd|lcm)\b/g, "")))
      throw new PgUnsupported(`function in: ${src.slice(0, 40)}`);
    let n: unknown;
    try {
      n = evaluate(js);
    } catch {
      throw new PgUnsupported(`mathjs: ${src.slice(0, 40)}`);
    }
    if (typeof n === "boolean") return { n: n ? 1 : 0 };
    if (typeof n !== "number" || !Number.isFinite(n)) throw new PgUnsupported("non-numeric value");
    return { n, unit, currency };
  }

  run(stmt: string): void {
    if (stmt === "__TEXT__" || IGNORED_STATEMENT.some((re) => re.test(stmt))) return;
    const wloop = stmt.match(/^while\s*\(([\s\S]*?)\)\s*\{([\s\S]*)\}$/);
    if (wloop) {
      const body = statements(wloop[2]);
      for (let i = 0; i < 200; i++) {
        if (this.expr(wloop[1]).n === 0) return;
        body.forEach((b) => this.run(b));
      }
      throw new PgUnsupported("retry loop never settled");
    }
    const loop = stmt.match(/^do\s*\{([\s\S]*)\}\s*(until|while)\s*\(([\s\S]*)\)$/);
    if (loop) {
      const body = statements(loop[1]);
      for (let i = 0; i < 200; i++) {
        body.forEach((b) => this.run(b));
        const c = this.expr(loop[3]).n !== 0;
        if ((loop[2] === "until") === c) return;
      }
      throw new PgUnsupported("retry loop never settled");
    }
    const assign = stmt.match(/^\$(\w+)\s*=\s*([\s\S]+)$/);
    if (assign) {
      if (/^(Formula|List|Point|Vector|Matrix|Interval|String|PopUp|RadioButtons)\(/.test(assign[2].trim()))
        throw new PgUnsupported(`MathObject ${assign[2].trim().split("(")[0]}`);
      const cmp = assign[2].match(/^\$(\w+)\s*->\s*cmp\(.*\)$/s);
      if (cmp) return void this.vars.set(assign[1], this.vars.get(cmp[1]) ?? this.expr(`$${cmp[1]}`));
      this.vars.set(assign[1], this.expr(assign[2]));
      return;
    }
    const ans = stmt.match(/^ANS\(\s*(?:(?:num_cmp|std_num_cmp|exact_no_trig|arith_num_cmp|strict_num_cmp)\(\s*\$(\w+)[^)]*\)|\$(\w+)\s*->\s*cmp\([^)]*\)|Compute\(\s*\$(\w+)\s*\)\s*->\s*cmp\([^)]*\))\s*\)$/s);
    if (ans) {
      this.answerVars.push(ans[1] ?? ans[2] ?? ans[3]);
      return;
    }
    throw new PgUnsupported(`statement: ${stmt.slice(0, 50).replace(/\s+/g, " ")}`);
  }
}

/** Format an answer exactly: integers, simple fractions or short decimals only. */
export function formatAnswer(v: PgValue): string {
  const { n } = v;
  let tex: string | null = null;
  if (Math.abs(n - Math.round(n)) < 1e-9) tex = String(Math.round(n));
  else if (Math.abs(n * 100 - Math.round(n * 100)) < 1e-7) tex = (Math.round(n * 100) / 100).toString();
  else {
    for (let d = 2; d <= 100 && !tex; d++) {
      const num = Math.round(n * d);
      if (Math.abs(num / d - n) < 1e-9) tex = `${num < 0 ? "-" : ""}\\frac{${Math.abs(num)}}{${d}}`;
    }
  }
  if (tex === null) throw new PgUnsupported("answer is not exact");
  if (v.currency) return `\\$${tex}`;
  if (v.unit) return `${tex}\\text{ ${v.unit}}`;
  return tex;
}

/** Tidy interpolated math: "x + -3" -> "x - 3"; reject "1x" and "0x" style coefficients. */
export function tidyMath(tex: string): string {
  const t = tex
    .replace(/\+\s*\(\s*-\s*(\d[\d.]*)\s*\)(?![\d^])/g, "- $1")
    .replace(/\+\s*-\s*(\d[\d.]*)(?![\d.^])/g, "- $1")
    .replace(/-\s*\(\s*-\s*(\d[\d.]*)\s*\)|-\s+-\s*(\d[\d.]*)/g, (_m, a?: string, b?: string) => `+ ${a ?? b}`)
    .replace(/\+\s*-/g, "-");
  if (/(^|[^\d.\\a-zA-Z{])[01]\s*(?=[a-z(])(?!\s*(cm|m|ft|in|kg|g)\b)/.test(t.replace(/\\[a-zA-Z]+/g, " ")))
    throw new PgUnsupported("1x / 0x coefficient");
  return t;
}

function interpolate(text: string, interp: Interp, pgml: boolean): string {
  const value = (name: string): string => {
    if (name in DISPLAY_VARS) return DISPLAY_VARS[name];
    const v = interp.vars.get(name);
    if (!v) throw new PgUnsupported(`text uses unknown $${name}`);
    const s = fmtNum(v.n);
    return v.currency ? `\\$${s}` : v.unit ? `${s} ${v.unit}` : s;
  };
  let s = text;
  if (pgml) {
    if (/\[@|\[%|\[<|\[!|\[\|/.test(s)) throw new PgUnsupported("PGML command / image / table");
    s = s
      .replace(/\[_+\](\{[^}]*\})*(\*)?/g, "\u0001")
      .replace(/\[``([\s\S]*?)``\]\*?/g, (_m, m: string) => `$$${m}$$`)
      .replace(/\[`([\s\S]*?)`\]\*?/g, (_m, m: string) => `$${m}$`)
      .replace(/\[\$(\w+)\]\*?/g, (_m, n: string) => value(n))
      .replace(/^\s*>>\s*|\s*<<\s*$/gm, "")
      .replace(/(^|\s)_([^_\n]+)_(?=\s|[.,;:!?]|$)/g, "$1$2")
      .replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,;:!?]|$)/g, "$1$2")
      .replace(/^ {4,}/gm, "")
      .replace(/ {2,}$/gm, "");
    if (/\[[^\]]*\]\{/.test(s)) throw new PgUnsupported("unparsed PGML");
  } else {
    if (/\\\{(?!\s*ans_rule\(\s*\d*\s*\)\s*\\\})/.test(s)) throw new PgUnsupported("perl code in text");
    s = s
      .replace(/\\\{\s*ans_rule\(\s*\d*\s*\)\s*\\\}/g, "\u0001")
      .replace(/\\\(([\s\S]*?)\\\)/g, (_m, m: string) => `\u0000${m}\u0000`)
      .replace(/\\\[([\s\S]*?)\\\]/g, (_m, m: string) => `\u0000\u0000${m}\u0000\u0000`)
      .replace(/\$\{(\w+)\}|\$(\w+)/g, (_m, a?: string, b?: string) => value((a ?? b)!))
      .replace(/\u0000/g, "$");
  }
  if (/<[a-z][^>]*>/i.test(s)) throw new PgUnsupported("HTML in text");
  // Tidy math segments.
  s = s.replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (m, d?: string, i?: string) => (d ? `$$${tidyMath(d.trim())}$$` : `$${tidyMath(i!.trim())}$`));
  const paras = s
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t\n]+/g, " ").trim())
    .filter((p) => p && p !== "\u0001");
  // A blank at the end of the prompt is just where the student writes; mid-sentence it becomes a line.
  const last = paras.length - 1;
  if (last >= 0) {
    paras[last] = paras[last]
      .replace(/\s*\u0001\s*([.?:]?)\s*$/, "$1")
      .replace(/\s*\$\s*=\s*\$\s*$/, "")
      .replace(/\s*=\s*$/, "")
      .replace(/\s*=\s*\$\s*([.?]?)$/, "$$$1")
      .trim();
    const labelOnly = /^((your )?answer( is)?|[A-Za-z]+( [A-Za-z]+){0,2})\s*:?$/i.test(paras[last]);
    if (last > 0 && (labelOnly || /^\$[^$]*=\s*\$$|^\$\s*[a-z]\s*\$$/i.test(paras[last]))) paras.pop();
  }
  if (paras.length) {
    paras[0] = paras[0].replace(/^[;:,.\s]+/, "");
    const l = paras.length - 1;
    // A trailing answer label after the question ("... = 4x+7$. $x$") is noise.
    paras[l] = paras[l].replace(/([.?!:])\s*\$\s*[a-zA-Z]\s*=?\s*\$\s*$/, "$1");
  }
  // PG's "a(n)" placeholder, resolved now that the following word is known ("a(n) 8" -> "an 8").
  const article = (_: string, next: string) =>
    `${/^([aeiou]|8|1[18](\D|$))/i.test(next.replace(/^\$/, "")) ? "an" : "a"} ${next}`;
  return paras
    .map((p) => p.replace(/\s*\u0001\s*/g, " ____ ").replace(/\ba\(n\)\s+(\S+)/g, article).trim())
    .filter(Boolean)
    .join("\n\n");
}

/** Count the answer blanks a student would see. */
export function answerBlankCount(src: string): number {
  const rules = (src.match(/ans_rule\(/g) ?? []).length;
  const pgml = (src.match(/\[_+\]/g) ?? []).length;
  const box = (src.match(/ans_box\(|ans_radio_buttons|pop_up_list/g) ?? []).length;
  return rules + pgml + box;
}

const MEDIA = /image\(|PGgraphmacros|init_graph|DataTable|begintable|\[!|PGtikz|createTikZImage|insertGraph|plot_functions|\.png|\.gif/i;

/** Run the problem with one seed. Throws PgUnsupported when outside the subset. */
function rngFn(seed: number): () => number {
  const rng = createRng(seed);
  return () => rng.next();
}

export function instantiatePg(src: string, seed: number): PgInstance {
  if (MEDIA.test(src)) throw new PgUnsupported("needs media");
  if (answerBlankCount(src) !== 1) throw new PgUnsupported("not exactly one answer blank");
  const { code, text, pgml } = extractBlocks(src);
  const interp = new Interp(rngFn(seed));
  for (const st of statements(code)) interp.run(st);
  const pgmlAns = text.match(/\[_+\]\{\s*\$(\w+)\s*\}/);
  const answerVar = pgmlAns?.[1] ?? interp.answerVars[0];
  if (!answerVar || interp.answerVars.length > 1) throw new PgUnsupported("answer not found");
  const v = interp.vars.get(answerVar);
  if (!v) throw new PgUnsupported("answer variable undefined");
  const promptLatex = interpolate(text, interp, pgml);
  if (promptLatex.length < 15) throw new PgUnsupported("prompt too short");
  return { promptLatex, answerLatex: formatAnswer(v) };
}
