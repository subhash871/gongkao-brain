/**
 * Deterministic safe arithmetic evaluator for Civil Service math/data-analysis
 * anti-hallucination guardrails. Never uses eval() or Function() on arbitrary code.
 */

type Token =
  | { type: "num"; value: number }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "^" }
  | { type: "lparen" }
  | { type: "rparen" };

function tokenize(expr: string): Token[] {
  const cleaned = expr.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if ((ch >= "0" && ch <= "9") || ch === ".") {
      let numStr = "";
      while (i < cleaned.length && ((cleaned[i] >= "0" && cleaned[i] <= "9") || cleaned[i] === ".")) {
        numStr += cleaned[i++];
      }
      if (i < cleaned.length && cleaned[i] === "%") {
        i++;
        const n = Number(numStr);
        if (!Number.isFinite(n)) throw new Error(`无效数字: ${numStr}%`);
        tokens.push({ type: "num", value: n / 100 });
      } else {
        const n = Number(numStr);
        if (!Number.isFinite(n)) throw new Error(`无效数字: ${numStr}`);
        tokens.push({ type: "num", value: n });
      }
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    throw new Error(`包含非安全字符: ${ch}`);
  }
  return tokens;
}

const MAX_EXPR_LENGTH = 256;
const MAX_TOKEN_COUNT = 128;
const MAX_RECURSION_DEPTH = 32;

function assertFinite(n: number): number {
  if (!Number.isFinite(n)) {
    throw new Error("中间计算溢出或产生非有限数值");
  }
  return n;
}

export function safeEvaluateMath(expr: string): { ok: boolean; value?: number; error?: string } {
  try {
    if (typeof expr !== "string" || expr.trim().length === 0) {
      throw new Error("空表达式");
    }
    if (expr.length > MAX_EXPR_LENGTH) {
      throw new Error(`表达式过长（上限 ${MAX_EXPR_LENGTH} 字符）`);
    }
    const tokens = tokenize(expr);
    if (tokens.length > MAX_TOKEN_COUNT) {
      throw new Error(`表达式复杂度超限（上限 ${MAX_TOKEN_COUNT} 记号）`);
    }
    let pos = 0;

    function parseExpr(depth: number): number {
      if (depth > MAX_RECURSION_DEPTH) throw new Error("表达式嵌套过深");
      let left = parseTerm(depth + 1);
      while (pos < tokens.length) {
        const t = tokens[pos];
        if (t.type === "op" && (t.value === "+" || t.value === "-")) {
          pos++;
          const right = parseTerm(depth + 1);
          left = assertFinite(t.value === "+" ? left + right : left - right);
        } else {
          break;
        }
      }
      return left;
    }

    function parseTerm(depth: number): number {
      if (depth > MAX_RECURSION_DEPTH) throw new Error("表达式嵌套过深");
      let left = parseUnary(depth + 1);
      while (pos < tokens.length) {
        const t = tokens[pos];
        if (t.type === "op" && (t.value === "*" || t.value === "/")) {
          pos++;
          const right = parseUnary(depth + 1);
          if (t.value === "/" && Math.abs(right) < 1e-12) {
            throw new Error("除数为零");
          }
          left = assertFinite(t.value === "*" ? left * right : left / right);
        } else {
          break;
        }
      }
      return left;
    }

    // Standard math precedence: -2^2 = -(2^2) = -4, (-2)^2 = 4, 2^-3 = 0.125
    function parseUnary(depth: number): number {
      if (depth > MAX_RECURSION_DEPTH) throw new Error("表达式嵌套过深");
      const t = tokens[pos];
      if (t && t.type === "op" && (t.value === "+" || t.value === "-")) {
        pos++;
        const v = parseUnary(depth + 1);
        return assertFinite(t.value === "-" ? -v : v);
      }
      return parsePower(depth + 1);
    }

    function parsePower(depth: number): number {
      if (depth > MAX_RECURSION_DEPTH) throw new Error("表达式嵌套过深");
      let base = parsePrimary(depth + 1);
      if (pos < tokens.length) {
        const t = tokens[pos];
        if (t.type === "op" && t.value === "^") {
          pos++;
          const exp = parseUnary(depth + 1);
          base = assertFinite(Math.pow(base, exp));
        }
      }
      return base;
    }

    function parsePrimary(depth: number): number {
      if (depth > MAX_RECURSION_DEPTH) throw new Error("表达式嵌套过深");
      const t = tokens[pos];
      if (!t) throw new Error("表达式意外结束");
      if (t.type === "num") {
        pos++;
        return assertFinite(t.value);
      }
      if (t.type === "lparen") {
        pos++;
        const val = parseExpr(depth + 1);
        const close = tokens[pos];
        if (!close || close.type !== "rparen") {
          throw new Error("缺少右括号");
        }
        pos++;
        return val;
      }
      throw new Error("无效表达式语法");
    }

    const result = parseExpr(0);
    if (pos !== tokens.length) throw new Error("表达式存在多余符号");
    return { ok: true, value: assertFinite(result) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "算式解析失败" };
  }
}

export interface SpeedCalcItem {
  id: string;
  category: "baihuafen" | "jiewei" | "zengzhangliang" | "bizhongcha";
  categoryLabel: string;
  prompt: string;
  formulaHint: string;
  options: { key: "A" | "B" | "C" | "D"; text: string }[];
  answer: "A" | "B" | "C" | "D";
  exactValue: string;
  trickExplain: string;
}

const BAIHUAFEN_TABLE: { frac: number; pct: number; label: string }[] = [
  { frac: 3, pct: 33.3, label: "1/3" },
  { frac: 4, pct: 25.0, label: "1/4" },
  { frac: 5, pct: 20.0, label: "1/5" },
  { frac: 6, pct: 16.7, label: "1/6" },
  { frac: 7, pct: 14.3, label: "1/7" },
  { frac: 8, pct: 12.5, label: "1/8" },
  { frac: 9, pct: 11.1, label: "1/9" },
  { frac: 11, pct: 9.1, label: "1/11" },
  { frac: 12, pct: 8.3, label: "1/12" },
  { frac: 13, pct: 7.7, label: "1/13" },
  { frac: 14, pct: 7.1, label: "1/14" },
  { frac: 15, pct: 6.7, label: "1/15" },
  { frac: 16, pct: 6.25, label: "1/16" },
  { frac: 17, pct: 5.9, label: "1/17" },
  { frac: 18, pct: 5.6, label: "1/18" },
  { frac: 19, pct: 5.3, label: "1/19" },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateDeterministicSpeedCalc(
  category: "mixed" | SpeedCalcItem["category"] = "mixed"
): SpeedCalcItem {
  const cats: SpeedCalcItem["category"][] = [
    "baihuafen",
    "jiewei",
    "zengzhangliang",
    "bizhongcha",
  ];
  const picked =
    category === "mixed" ? cats[Math.floor(Math.random() * cats.length)] : category;
  const id = `calc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const keys: ("A" | "B" | "C" | "D")[] = ["A", "B", "C", "D"];

  if (picked === "baihuafen") {
    const target = BAIHUAFEN_TABLE[Math.floor(Math.random() * BAIHUAFEN_TABLE.length)];
    const distractors = shuffle(BAIHUAFEN_TABLE.filter((x) => x.frac !== target.frac)).slice(0, 3);
    const pool = shuffle([target, ...distractors]);
    const ansIdx = pool.findIndex((x) => x.frac === target.frac);
    return {
      id,
      category: "baihuafen",
      categoryLabel: "百化分条件反射",
      prompt: `r = ${target.pct}% 最接近以下哪个特征分数？`,
      formulaHint: "增长量公式：现期 ÷ (n + 1)",
      options: pool.map((x, idx) => ({ key: keys[idx], text: x.label })),
      answer: keys[ansIdx],
      exactValue: `${target.label} ≈ ${(100 / target.frac).toFixed(2)}%`,
      trickExplain: `${target.pct}% ≈ ${target.label}，考场看到该增速，计算增长量直接 现期 ÷ ${target.frac + 1}！`,
    };
  }

  if (picked === "zengzhangliang") {
    const target = BAIHUAFEN_TABLE[Math.floor(Math.random() * 10)];
    const base = (Math.floor(Math.random() * 60) + 25) * 100; // 2500 ~ 8400
    const r = target.pct / 100;
    const exact = (base * r) / (1 + r);
    const multipliers = [1, 0.84, 1.16, 1.32];
    const values = shuffle(
      multipliers.map((m, i) => ({
        isRight: i === 0,
        val: Math.round(exact * m),
      }))
    );
    const ansIdx = values.findIndex((v) => v.isRight);
    return {
      id,
      category: "zengzhangliang",
      categoryLabel: "增长量百化分秒杀",
      prompt: `现期值 = ${base} 亿元，同比增长率 r = ${target.pct}%，则同比增长量约为（  ）亿元`,
      formulaHint: `百化分：${target.pct}% ≈ ${target.label} → 增长量 ≈ 现期 ÷ (${target.frac} + 1)`,
      options: values.map((v, idx) => ({ key: keys[idx], text: `${v.val} 亿元` })),
      answer: keys[ansIdx],
      exactValue: `${exact.toFixed(1)} 亿元`,
      trickExplain: `${target.pct}% ≈ ${target.label}，增长量 ≈ ${base} ÷ ${target.frac + 1} ≈ ${(base / (target.frac + 1)).toFixed(1)}（精确值 ${exact.toFixed(1)}）`,
    };
  }

  if (picked === "jiewei") {
    const numerator = Math.floor(Math.random() * 65000) + 18000;
    const denominator = Math.floor(Math.random() * 45000) + 12000;
    const exact = numerator / denominator;
    const offsets = [0, 0.14, -0.13, 0.27];
    const vals = shuffle(
      offsets.map((off, i) => ({
        isRight: i === 0,
        val: Math.max(0.15, exact * (1 + off)).toFixed(2),
      }))
    );
    const ansIdx = vals.findIndex((v) => v.isRight);
    const d3 = Math.round(denominator / 100);
    return {
      id,
      category: "jiewei",
      categoryLabel: "截位直除实战",
      prompt: `计算：${numerator} ÷ ${denominator} ≈ ？`,
      formulaHint: "选项首位或次位差距 ≥10% 时，分母留三位快速直除",
      options: vals.map((v, idx) => ({ key: keys[idx], text: v.val })),
      answer: keys[ansIdx],
      exactValue: exact.toFixed(4),
      trickExplain: `分母截三位约 ${d3}，${(numerator / 100).toFixed(0)} ÷ ${d3} ≈ ${exact.toFixed(2)}，首位次位直接锁定唯一项！`,
    };
  }

  // bizhongcha (Two-period proportion difference)
  const A = Math.floor(Math.random() * 3500) + 1200;
  const B = A * (Math.floor(Math.random() * 3) + 2) + Math.floor(Math.random() * 800);
  const aPct = Number((Math.random() * 14 + 4).toFixed(1));
  const diffRaw = Number((Math.random() * 5 + 2.2).toFixed(1));
  const rising = Math.random() > 0.45;
  const bPct = Number((rising ? aPct - diffRaw : aPct + diffRaw).toFixed(1));
  const exactPp = ((A / B) * (aPct - bPct)) / (1 + aPct / 100);
  const absExact = Math.abs(exactPp);
  const absDiff = Math.abs(aPct - bPct);

  const rightDir = rising ? "上升" : "下降";
  const wrongDir = rising ? "下降" : "上升";
  const smallText = `${absExact.toFixed(1)} 个百分点`;
  const bigText = `${(absDiff + 1.4).toFixed(1)} 个百分点`;

  const rawOptions = shuffle([
    { isRight: true, text: `${rightDir}约 ${smallText}` },
    { isRight: false, text: `${wrongDir}约 ${smallText}` },
    { isRight: false, text: `${rightDir}约 ${bigText}` },
    { isRight: false, text: `${wrongDir}约 ${bigText}` },
  ]);
  const ansIdx = rawOptions.findIndex((x) => x.isRight);

  return {
    id,
    category: "bizhongcha",
    categoryLabel: "两期比重差 5 秒秒杀",
    prompt: `部分 A = ${A}（增速 a = ${aPct}%），总体 B = ${B}（增速 b = ${bPct}%），现期比重较上年（  ）`,
    formulaHint: "先判 a - b 正负定升降，再看 |结果| < |a - b| 秒杀！",
    options: rawOptions.map((o, idx) => ({ key: keys[idx], text: o.text })),
    answer: keys[ansIdx],
    exactValue: `${rightDir} ${absExact.toFixed(2)} 个百分点`,
    trickExplain: `第一步：a(${aPct}%) ${rising ? ">" : "<"} b(${bPct}%) → 比重${rightDir}，排除两项；第二步：|Δ| < |a-b| = ${absDiff.toFixed(1)}个百分点，直接秒选 ${rightDir}约 ${smallText}！`,
  };
}
