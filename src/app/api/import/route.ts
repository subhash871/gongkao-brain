import { NextRequest, NextResponse } from "next/server";
import { callOpenAiCompatible, extractJsonBlock } from "@/lib/ai-gateway";
import { getUserProfile, insertCustomQuestions } from "@/lib/db";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { uid } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type MaterialTable,
  type OptionKey,
  type QuestionOption,
  type XingceAnalysis,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];
const VALID_MODULES = new Set<XingceModule>(
  Object.keys(XINGCE_MODULE_META) as XingceModule[]
);

function resolveModuleName(raw: unknown, fallbackText = ""): XingceModule {
  if (typeof raw === "string") {
    const s = raw.trim().toLowerCase();
    if (VALID_MODULES.has(s as XingceModule)) return s as XingceModule;
    if (/政治|理论|党/.test(s)) return "zhengzhi";
    if (/常识|法律|科技|人文/.test(s)) return "changshi";
    if (/言语|逻辑填空|片段阅读|成语/.test(s)) return "yanyu";
    if (/数量|数学|应用题|工程|行程/.test(s)) return "shuliang";
    if (/判断|图推|逻辑|削弱|加强|类比|定义/.test(s)) return "panduan";
    if (/资料|统计|比重|增长率|增长量/.test(s)) return "ziliao";
  }

  const text = fallbackText;
  if (/同比|环比|比重|百分点|亿元|万吨|基期|现期|增长量/.test(text)) return "ziliao";
  if (/习近平|中国式现代化|新质生产力|二十届|党中央|全面深化改革|高质量发展的/.test(text)) {
    return "zhengzhi";
  }
  if (/削弱|加强|质疑|支持|推出|类比|定义|图形|前提|论证/.test(text)) return "panduan";
  if (/填入画横线|依次填入|文段意在|这段文字|最恰当|成语|主旨/.test(text)) return "yanyu";
  if (/甲乙|工程|速度|千米|概率|排列|组合|利润|进价|折扣|浓度|年龄/.test(text)) {
    return "shuliang";
  }
  if (/行政处罚|民法典|刑法|宪法|古诗|节气|卫星|物理|生物|历史/.test(text)) {
    return "changshi";
  }
  return "yanyu";
}

function normalizeOptions(raw: unknown): QuestionOption[] | null {
  if (Array.isArray(raw)) {
    if (raw.length < 4) return null;
    const result: QuestionOption[] = [];
    for (let i = 0; i < 4; i++) {
      const item = raw[i];
      if (typeof item === "string") {
        const cleaned = item.replace(/^[A-D][.、．)）:：\s]+/i, "").trim();
        if (!cleaned) return null;
        result.push({ key: OPTION_KEYS[i], text: cleaned });
      } else if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const kRaw = String(obj.key ?? OPTION_KEYS[i]).trim().toUpperCase();
        const key = OPTION_KEYS.includes(kRaw as OptionKey)
          ? (kRaw as OptionKey)
          : OPTION_KEYS[i];
        const text = String(obj.text ?? "").trim();
        if (!text) return null;
        const safeOptSvg =
          typeof obj.svg === "string" && obj.svg.trim() ? sanitizeSvg(obj.svg) : undefined;
        result.push({
          key,
          text,
          ...(safeOptSvg ? { svg: safeOptSvg } : {}),
        });
      } else {
        return null;
      }
    }
    // Ensure ordered A, B, C, D
    const map = new Map<OptionKey, QuestionOption>();
    for (const o of result) map.set(o.key, o);
    if (map.size !== 4) return null;
    return OPTION_KEYS.map((k) => map.get(k)!);
  }

  if (raw && typeof raw === "object") {
    const rec = raw as Record<string, unknown>;
    const opts: QuestionOption[] = [];
    for (const k of OPTION_KEYS) {
      const v = rec[k] ?? rec[k.toLowerCase()];
      const text = typeof v === "string" ? v.trim() : "";
      if (!text) return null;
      opts.push({ key: k, text });
    }
    return opts;
  }

  return null;
}

function buildDefaultAnalysis(
  mod: XingceModule,
  answer: OptionKey,
  rawExplanation?: string,
  partial?: Partial<XingceAnalysis>
): XingceAnalysis {
  const modLabel = XINGCE_MODULE_META[mod].label;
  const cleanExp = rawExplanation?.trim() ?? "";

  const defaultTraps: Record<OptionKey, string> = {
    A: answer === "A" ? cleanExp || "符合题意与核心判据的正确选项。" : "干扰项，注意核对题干限定条件。",
    B: answer === "B" ? cleanExp || "符合题意与核心判据的正确选项。" : "干扰项，注意核对题干限定条件。",
    C: answer === "C" ? cleanExp || "符合题意与核心判据的正确选项。" : "干扰项，注意核对题干限定条件。",
    D: answer === "D" ? cleanExp || "符合题意与核心判据的正确选项。" : "干扰项，注意核对题干限定条件。",
  };

  return {
    trigger5s:
      typeof partial?.trigger5s === "string" && partial.trigger5s.trim()
        ? partial.trigger5s.trim()
        : `导入题目（${modLabel}）：先抓取题干核心设问词与限定条件，快速定位解题入口。`,
    triggerKeywords:
      Array.isArray(partial?.triggerKeywords) && partial.triggerKeywords.length > 0
        ? partial.triggerKeywords.map((k) => String(k).trim()).filter(Boolean)
        : [modLabel, "导入自建题"],
    fastSolve:
      typeof partial?.fastSolve === "string" && partial.fastSolve.trim()
        ? partial.fastSolve.trim()
        : cleanExp || `正确答案为 ${answer}，建议复盘时结合 5 秒起手式归纳同类型破题路径。`,
    fastFormula:
      typeof partial?.fastFormula === "string" && partial.fastFormula.trim()
        ? partial.fastFormula.trim()
        : undefined,
    traps: {
      A: String(partial?.traps?.A ?? defaultTraps.A),
      B: String(partial?.traps?.B ?? defaultTraps.B),
      C: String(partial?.traps?.C ?? defaultTraps.C),
      D: String(partial?.traps?.D ?? defaultTraps.D),
    },
  };
}

function normalizeJsonQuestion(
  raw: unknown,
  idx: number,
  defaultModule?: XingceModule,
  sourceLabel?: string
): { question?: XingceQuestion; warning?: string } {
  if (!raw || typeof raw !== "object") {
    return { warning: `第 ${idx + 1} 条数据不是合法对象，已跳过` };
  }
  const obj = raw as Record<string, unknown>;
  const stem = String(obj.stem ?? obj.question ?? obj.title ?? "").trim();
  if (!stem) {
    return { warning: `第 ${idx + 1} 条缺少题干（stem），已跳过` };
  }

  const options = normalizeOptions(obj.options);
  if (!options) {
    return { warning: `第 ${idx + 1} 条「${stem.slice(0, 18)}…」缺少完整的 A/B/C/D 四个选项，已跳过` };
  }

  const ansRaw = String(obj.answer ?? "").trim().toUpperCase().replace(/[^A-D]/g, "");
  const answer = OPTION_KEYS.includes(ansRaw[0] as OptionKey)
    ? (ansRaw[0] as OptionKey)
    : null;
  if (!answer) {
    return { warning: `第 ${idx + 1} 条「${stem.slice(0, 18)}…」答案无效（需为 A/B/C/D），已跳过` };
  }

  const material =
    typeof obj.material === "string" && obj.material.trim() ? obj.material.trim() : undefined;
  const mod = obj.module
    ? resolveModuleName(obj.module, `${material ?? ""} ${stem}`)
    : defaultModule ?? resolveModuleName("", `${material ?? ""} ${stem}`);

  const diffNum = Number(obj.difficulty ?? 3);
  const difficulty = (
    Number.isFinite(diffNum) ? Math.max(1, Math.min(5, Math.round(diffNum))) : 3
  ) as 1 | 2 | 3 | 4 | 5;

  const stdTimeNum = Number(obj.standardTimeSec ?? 60);
  const standardTimeSec =
    Number.isFinite(stdTimeNum) && stdTimeNum >= 15 && stdTimeNum <= 300
      ? Math.round(stdTimeNum)
      : Math.round(
          (XINGCE_MODULE_META[mod].defaultMinutes * 60) /
            XINGCE_MODULE_META[mod].defaultQuestions
        );

  const partialAnalysis =
    obj.analysis && typeof obj.analysis === "object"
      ? (obj.analysis as Partial<XingceAnalysis>)
      : undefined;
  const rawExp = typeof obj.explanation === "string" ? obj.explanation : undefined;

  let warningNote: string | undefined;
  let safeSvgGraphic: string | undefined;
  if (typeof obj.svgGraphic === "string" && obj.svgGraphic.trim()) {
    safeSvgGraphic = sanitizeSvg(obj.svgGraphic);
    if (!safeSvgGraphic) {
      warningNote = `第 ${idx + 1} 条题目的 svgGraphic 未通过安全白名单校验，已自动拦截剔除`;
    }
  }

  let validatedTable: MaterialTable | undefined;
  if (obj.materialTable && typeof obj.materialTable === "object") {
    const t = obj.materialTable as Record<string, unknown>;
    if (
      typeof t.title === "string" &&
      t.title.trim() &&
      Array.isArray(t.headers) &&
      t.headers.length > 0 &&
      Array.isArray(t.rows) &&
      t.rows.length > 0
    ) {
      validatedTable = {
        title: t.title.trim().slice(0, 120),
        ...(typeof t.unit === "string" && t.unit.trim() ? { unit: t.unit.trim().slice(0, 40) } : {}),
        headers: t.headers.map((h) => String(h ?? "").trim().slice(0, 60)),
        rows: t.rows
          .filter((r): r is unknown[] => Array.isArray(r))
          .slice(0, 50)
          .map((row) =>
            row.map((cell) =>
              typeof cell === "number" && Number.isFinite(cell)
                ? cell
                : String(cell ?? "").trim().slice(0, 80)
            )
          ),
      };
    } else {
      warningNote = warningNote
        ? `${warningNote}；materialTable 结构不完整已忽略`
        : `第 ${idx + 1} 条题目的 materialTable 结构不完整，已忽略`;
    }
  }

  const question: XingceQuestion = {
    id:
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : uid("custom"),
    module: mod,
    subType:
      typeof obj.subType === "string" && obj.subType.trim()
        ? obj.subType.trim().slice(0, 40)
        : `${XINGCE_MODULE_META[mod].label}·自建题`,
    source:
      typeof obj.source === "string" && obj.source.trim()
        ? obj.source.trim().slice(0, 60)
        : sourceLabel || "BYO-Paper 自建导入",
    difficulty,
    standardTimeSec,
    material,
    ...(validatedTable ? { materialTable: validatedTable } : {}),
    stem,
    ...(safeSvgGraphic ? { svgGraphic: safeSvgGraphic } : {}),
    options,
    answer,
    analysis: buildDefaultAnalysis(mod, answer, rawExp, partialAnalysis),
    isCustom: true,
  };

  return { question, warning: warningNote };
}

function splitMarkdownBlocks(raw: string): string[] {
  const normalized = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let sawOptionInCurrent = false;

  const isExplicitDivider = (line: string) => /^[-*_]{3,}\s*$/.test(line.trim());
  const isNewQuestionHeader = (line: string) =>
    /^(?:#{1,4}\s*)?(?:第\s*\d+\s*题|【题目?\s*\d*】|\d+\s*[.、．)）])/.test(line.trim());
  const hasOptionMarker = (line: string) =>
    /(?:^|\s)[A-D][.、．)）:：]\s*\S/.test(line.trim()) ||
    /^[（(][A-D][)）]\s*\S/.test(line.trim());

  for (const line of lines) {
    if (isExplicitDivider(line)) {
      if (current.some((l) => l.trim())) {
        blocks.push(current.join("\n").trim());
      }
      current = [];
      sawOptionInCurrent = false;
      continue;
    }

    if (sawOptionInCurrent && isNewQuestionHeader(line)) {
      blocks.push(current.join("\n").trim());
      current = [line];
      sawOptionInCurrent = false;
      continue;
    }

    if (hasOptionMarker(line)) {
      sawOptionInCurrent = true;
    }
    current.push(line);
  }

  if (current.some((l) => l.trim())) {
    blocks.push(current.join("\n").trim());
  }

  return blocks;
}

function parseSingleTextBlock(
  block: string,
  idx: number,
  defaultModule?: XingceModule,
  sourceLabel?: string
): { question?: XingceQuestion; warning?: string } {
  let working = block.trim();
  if (!working) return {};

  // Extract module tag like [资料分析] or 【政治理论】
  let explicitModule: string | undefined;
  const modTagMatch = working.match(
    /[\[【](政治理论|常识判断|言语理解|数量关系|判断推理|资料分析|zhengzhi|changshi|yanyu|shuliang|panduan|ziliao)[\]】]/i
  );
  if (modTagMatch) {
    explicitModule = modTagMatch[1];
    working = working.replace(modTagMatch[0], "").trim();
  }

  // Extract explanation
  let explanation = "";
  const expMatch = working.match(/(?:^|\n)\s*(?:【解析】|解析\s*[:：]|分析\s*[:：])([\s\S]*)$/);
  if (expMatch) {
    explanation = expMatch[1].trim();
    working = working.slice(0, expMatch.index).trim();
  }

  // Extract answer
  let answer: OptionKey | null = null;
  const ansPatterns = [
    /(?:^|\n)\s*(?:【(?:正确)?答案】|(?:正确)?答案\s*[:：]|Answer\s*[:：])\s*([A-D])/i,
    /(?:【(?:正确)?答案】|(?:正确)?答案\s*[:：]|Answer\s*[:：])\s*([A-D])/i,
  ];
  for (const re of ansPatterns) {
    const m = working.match(re);
    if (m) {
      answer = m[1].toUpperCase() as OptionKey;
      working = working.replace(m[0], "").trim();
      break;
    }
  }
  if (!answer && explanation) {
    const ansInExp = explanation.match(/(?:答案|故选|选择|正确选项为)\s*[:：为是]?\s*([A-D])/i);
    if (ansInExp) {
      answer = ansInExp[1].toUpperCase() as OptionKey;
    }
  }

  // Extract options A, B, C, D (supports both multiline and inline)
  const optionRegex =
    /(?:^|[\n\s])(?:[（(]?([A-D])[)）][.、．:：\s]?|([A-D])[.、．)）:：])\s*/g;
  const matches: { key: OptionKey; start: number; contentStart: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = optionRegex.exec(working)) !== null) {
    const key = (m[1] || m[2]).toUpperCase() as OptionKey;
    matches.push({
      key,
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  // Locate a clean A -> B -> C -> D sequence (preferring the last valid sequence if stem had letter refs)
  let bestSeq: typeof matches | null = null;
  for (let i = 0; i <= matches.length - 4; i++) {
    if (
      matches[i].key === "A" &&
      matches[i + 1].key === "B" &&
      matches[i + 2].key === "C" &&
      matches[i + 3].key === "D"
    ) {
      bestSeq = matches.slice(i, i + 4);
    }
  }

  if (!bestSeq) {
    return {
      warning: `第 ${idx + 1} 段未能解析出完整的 A/B/C/D 四个选项，已跳过`,
    };
  }

  const preOptionText = working.slice(0, bestSeq[0].start).trim();
  const options: QuestionOption[] = bestSeq.map((item, i) => {
    const end = i < 3 ? bestSeq![i + 1].start : working.length;
    return {
      key: item.key,
      text: working.slice(item.contentStart, end).replace(/\s+/g, " ").trim(),
    };
  });

  if (options.some((o) => !o.text)) {
    return { warning: `第 ${idx + 1} 题存在空白选项，已跳过` };
  }

  // Split optional 【材料】 from stem
  let material: string | undefined;
  let stem = preOptionText;
  const matMatch = preOptionText.match(/^(?:【材料】|材料\s*[:：])([\s\S]*?)\n+([\s\S]+)$/);
  if (matMatch) {
    material = matMatch[1].trim();
    stem = matMatch[2].trim();
  }

  stem = stem
    .replace(/^(?:#{1,4}\s*)?(?:第\s*\d+\s*题|【题目?\s*\d*】|\d+\s*[.、．)）])\s*/, "")
    .trim();

  if (!stem) {
    return { warning: `第 ${idx + 1} 题题干为空，已跳过` };
  }

  let missingAnswerWarning: string | undefined;
  if (!answer) {
    answer = "A";
    missingAnswerWarning = `第 ${idx + 1} 题未检测到“答案：X”标记，已暂设为 A，导入后可按需核对。`;
  }

  const mod = explicitModule
    ? resolveModuleName(explicitModule, `${material ?? ""} ${stem}`)
    : defaultModule ?? resolveModuleName("", `${material ?? ""} ${stem}`);

  const standardTimeSec = Math.round(
    (XINGCE_MODULE_META[mod].defaultMinutes * 60) /
      XINGCE_MODULE_META[mod].defaultQuestions
  );

  const question: XingceQuestion = {
    id: uid("custom"),
    module: mod,
    subType: `${XINGCE_MODULE_META[mod].label}·导入题`,
    source: sourceLabel || "BYO-Paper 文本导入",
    difficulty: 3,
    standardTimeSec,
    material,
    stem,
    options,
    answer,
    analysis: buildDefaultAnalysis(mod, answer, explanation),
    isCustom: true,
  };

  return { question, warning: missingAnswerWarning };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "请求体必须是合法 JSON 对象" },
        { status: 400 }
      );
    }

    const format =
      body.format === "json" || body.format === "markdown" || body.format === "raw_text"
        ? body.format
        : "raw_text";
    const content = typeof body.content === "string" ? body.content.trim() : "";

    if (!content) {
      return NextResponse.json(
        { ok: false, error: "导入内容 content 不能为空" },
        { status: 400 }
      );
    }

    if (content.length > 2_000_000) {
      return NextResponse.json(
        { ok: false, error: "单次导入内容超过 2MB 上限，请分批导入" },
        { status: 400 }
      );
    }

    const defaultModule =
      typeof body.defaultModule === "string" &&
      VALID_MODULES.has(body.defaultModule as XingceModule)
        ? (body.defaultModule as XingceModule)
        : undefined;
    const sourceLabel =
      typeof body.sourceLabel === "string" && body.sourceLabel.trim()
        ? body.sourceLabel.trim().slice(0, 60)
        : undefined;

    const warnings: string[] = [];
    let parsedQuestions: XingceQuestion[] = [];
    let skippedCount = 0;
    let usedAiEnrichment = false;

    if (format === "json") {
      let jsonData: unknown;
      try {
        jsonData = JSON.parse(content);
      } catch {
        return NextResponse.json(
          { ok: false, error: "JSON 格式解析失败，请检查括号、引号与逗号语法。" },
          { status: 400 }
        );
      }

      const rawList = Array.isArray(jsonData)
        ? jsonData
        : jsonData &&
          typeof jsonData === "object" &&
          Array.isArray((jsonData as Record<string, unknown>).questions)
        ? ((jsonData as Record<string, unknown>).questions as unknown[])
        : [jsonData];

      rawList.forEach((item, idx) => {
        const res = normalizeJsonQuestion(item, idx, defaultModule, sourceLabel);
        if (res.question) {
          parsedQuestions.push(res.question);
        } else {
          skippedCount++;
          if (res.warning) warnings.push(res.warning);
        }
      });
    } else {
      // Markdown / Raw Text mode
      const blocks = splitMarkdownBlocks(content);
      blocks.forEach((blk, idx) => {
        const res = parseSingleTextBlock(blk, idx, defaultModule, sourceLabel);
        if (res.question) {
          parsedQuestions.push(res.question);
          if (res.warning) warnings.push(res.warning);
        } else {
          skippedCount++;
          if (res.warning) warnings.push(res.warning);
        }
      });

      const profile = getUserProfile();
      const aiEnabled = Boolean(
        profile.aiConfig.enabled &&
          profile.aiConfig.apiKey?.trim() &&
          profile.aiConfig.baseUrl?.trim()
      );

      // AI enrichment for parsed questions, or AI extraction if regex found 0
      if (aiEnabled && parsedQuestions.length > 0 && parsedQuestions.length <= 8) {
        const aiRes = await callOpenAiCompatible(
          profile.aiConfig,
          [
            {
              role: "system",
              content: `你是公考行测教研解析专家。请为输入的题目补全三层起手式解析，严格输出 JSON：
{
  "items": [
    {
      "id": "原题id",
      "subType": "精准细分题型",
      "analysis": {
        "trigger5s": "5秒起手式条件反射",
        "triggerKeywords": ["信号词1", "信号词2"],
        "fastSolve": "极速破题步骤",
        "fastFormula": "可选速算公式",
        "traps": { "A": "...", "B": "...", "C": "...", "D": "..." }
      }
    }
  ]
}`,
            },
            {
              role: "user",
              content: JSON.stringify(
                parsedQuestions.map((q) => ({
                  id: q.id,
                  module: q.module,
                  material: q.material,
                  stem: q.stem,
                  options: q.options,
                  answer: q.answer,
                }))
              ),
            },
          ],
          { temperature: 0.25, jsonMode: true, maxTokens: 2200 }
        );

        if (aiRes.ok) {
          const enriched = extractJsonBlock<{
            items?: { id?: string; subType?: string; analysis?: Partial<XingceAnalysis> }[];
          }>(aiRes.content);

          if (enriched?.items && Array.isArray(enriched.items)) {
            const enrichMap = new Map(
              enriched.items.filter((x) => x.id).map((x) => [x.id!, x])
            );
            parsedQuestions = parsedQuestions.map((q) => {
              const hit = enrichMap.get(q.id);
              if (!hit) return q;
              usedAiEnrichment = true;
              return {
                ...q,
                subType: hit.subType?.trim() || q.subType,
                analysis: buildDefaultAnalysis(q.module, q.answer, q.analysis.fastSolve, hit.analysis),
              };
            });
          }
        }
      } else if (aiEnabled && parsedQuestions.length === 0) {
        const aiExtract = await callOpenAiCompatible(
          profile.aiConfig,
          [
            {
              role: "system",
              content: `你是公考题库结构化提取引擎。请从非标准文本中提取选择题，严格输出 JSON：
{
  "questions": [
    {
      "module": "zhengzhi|changshi|yanyu|shuliang|panduan|ziliao",
      "subType": "细分题型",
      "material": "可选材料",
      "stem": "题干",
      "options": [{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}],
      "answer": "A|B|C|D",
      "analysis": {
        "trigger5s": "5秒起手式",
        "triggerKeywords": ["关键词"],
        "fastSolve": "破题路径",
        "traps": {"A":"...","B":"...","C":"...","D":"..."}
      }
    }
  ]
}`,
            },
            {
              role: "user",
              content: content.slice(0, 8000),
            },
          ],
          { temperature: 0.2, jsonMode: true, maxTokens: 2200 }
        );

        if (aiExtract.ok) {
          const extracted = extractJsonBlock<{ questions?: unknown[] }>(aiExtract.content);
          if (Array.isArray(extracted?.questions)) {
            extracted.questions.forEach((item, idx) => {
              const res = normalizeJsonQuestion(item, idx, defaultModule, sourceLabel);
              if (res.question) {
                parsedQuestions.push(res.question);
                usedAiEnrichment = true;
              }
            });
          }
        }
      }
    }

    if (parsedQuestions.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "未能识别出可导入的合法题目。请确认包含题干、完整的 A/B/C/D 选项以及答案（如“答案：B”）。",
          warnings,
        },
        { status: 400 }
      );
    }

    const importedCount = insertCustomQuestions(parsedQuestions);

    return NextResponse.json({
      ok: true,
      importedCount,
      skippedCount,
      warnings,
      usedAiEnrichment,
      questions: parsedQuestions,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "题库导入服务异常",
      },
      { status: 500 }
    );
  }
}
