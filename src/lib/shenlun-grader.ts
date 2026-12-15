import { callOpenAiCompatible, extractJsonBlock } from "@/lib/ai-gateway";
import type {
  AiConfig,
  DiffSegment,
  ShenlunCase,
  ShenlunGradeResult,
  ShenlunPointGrade,
} from "@/types/domain";

const COLLOQUIAL_PATTERNS: { pattern: RegExp; formal: string; note: string }[] = [
  {
    pattern: /很多老百姓|好多群众|大家伙/g,
    formal: "广大群众",
    note: "口语化表达替换为体制内规范主语（+规范度）",
  },
  {
    pattern: /搞得不好|做得不行|太差劲/g,
    formal: "运行效能不足、服务短板突出",
    note: "去情绪化口语，改用客观行政评估表述",
  },
  {
    pattern: /花钱修路通网|修柏油路拉宽带/g,
    formal: "完善交通与数字基础设施建设",
    note: "去事例流水账，提炼前置总括词（省格且踩分）",
  },
  {
    pattern: /没人管|不管不问|互相踢皮球/g,
    formal: "权责边界不清、协同监管缺位",
    note: "将日常俗语升格为治理机制术语",
  },
  {
    pattern: /网上卖货|拍短视频卖货|搞直播带货/g,
    formal: "依托电商直播等数字新业态拓宽产销渠道",
    note: "白话动作转化为产业政策规范词",
  },
  {
    pattern: /钱不够|缺钱|没经费/g,
    formal: "资金保障不足、多元化投入机制尚不健全",
    note: "财务口语升格为财政与要素保障表述",
  },
  {
    pattern: /太麻烦|跑好多趟|手续繁琐/g,
    formal: "办事流程冗长、政务服务集成度不高",
    note: "精准对接“高效办成一件事”政务规范语境",
  },
];

export function countShenlunGridChars(text: string): number {
  return text.replace(/\r?\n/g, "").length;
}

function buildDeterministicDiff(
  draft: string,
  shenlunCase: ShenlunCase,
  missedPoints: ShenlunPointGrade[]
): { diffSegments: DiffSegment[]; upgradedText: string } {
  const segments: DiffSegment[] = [];
  let cursor = draft.trim();
  const upgradedParts: string[] = [];

  // Apply colloquial -> formal micro-replacements sentence by sentence
  const sentences = cursor.split(/([。！？\n]+)/).filter((s) => s.length > 0);
  for (const piece of sentences) {
    if (/^[。！？\n]+$/.test(piece)) {
      segments.push({ type: "keep", text: piece });
      upgradedParts.push(piece);
      continue;
    }

    let matchedRule: { pattern: RegExp; formal: string; note: string } | null = null;
    for (const rule of COLLOQUIAL_PATTERNS) {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(piece)) {
        matchedRule = rule;
        break;
      }
    }

    if (matchedRule) {
      matchedRule.pattern.lastIndex = 0;
      const replaced = piece.replace(matchedRule.pattern, matchedRule.formal);
      segments.push({
        type: "del",
        text: piece,
        note: matchedRule.note,
      });
      segments.push({
        type: "add",
        text: replaced,
        note: matchedRule.note,
      });
      upgradedParts.push(replaced);
    } else {
      segments.push({ type: "keep", text: piece });
      upgradedParts.push(piece);
    }
  }

  // Also check if draft lacks numbered structure (一、/1.)
  const hasNumbering = /[1-6一二三四五六][、.．]/.test(draft);
  if (!hasNumbering && draft.trim().length > 25) {
    segments.unshift({
      type: "add",
      text: "【建议分条作答·核心总括词前置】\n",
      note: "阅卷老师每题仅看 15~25 秒，无分条序号会严重遮蔽采分点",
    });
  }

  // Append missed rubric points as structured green additions
  if (missedPoints.length > 0) {
    segments.push({ type: "keep", text: "\n" });
    missedPoints.forEach((mp, idx) => {
      const addition = `${idx + 1}. ${mp.normPhrase}（溯源材料，补全核心得分点）。\n`;
      segments.push({
        type: "add",
        text: addition,
        note: `补全遗漏采分点「${mp.title}」(+${mp.weight}分)，见材料高亮句`,
      });
      upgradedParts.push(`\n${addition.trim()}`);
    });
  }

  // Check if case-specific colloquial terms exist
  for (const pair of shenlunCase.translationPairs.slice(0, 3)) {
    if (draft.includes(pair.colloquial) && !draft.includes(pair.formal)) {
      segments.push({
        type: "add",
        text: `【规范词微创替换建议】“${pair.colloquial}” → “${pair.formal}”\n`,
        note: `本题专属高频规范词升格（${pair.category}）`,
      });
    }
  }

  return {
    diffSegments: segments,
    upgradedText: upgradedParts.join("").trim(),
  };
}

export function gradeShenlunDeterministic(
  shenlunCase: ShenlunCase,
  draft: string
): ShenlunGradeResult {
  const clean = draft.trim();
  const wordCount = countShenlunGridChars(clean);

  const pointBreakdown: ShenlunPointGrade[] = shenlunCase.rubricPoints.map((rp) => {
    const hits = rp.keywords.filter((kw) => clean.includes(kw));
    const ratio = hits.length / Math.max(1, Math.min(3, rp.keywords.length));
    let status: "hit" | "partial" | "missed" = "missed";
    let earned = 0;
    let feedback = `未命中核心要点，建议点击溯源查看材料原句并提炼“${rp.normPhrase}”。`;

    if (ratio >= 0.66 || clean.includes(rp.normPhrase.slice(0, 6))) {
      status = "hit";
      earned = rp.weight;
      feedback = `精准命中关键词（${hits.slice(0, 3).join("、")}），表述贴近采分标准。`;
    } else if (hits.length >= 1) {
      status = "partial";
      earned = Number((rp.weight * 0.55).toFixed(1));
      feedback = `仅触及部分表层词（${hits.join("、")}），缺少前置总括词「${rp.title}」，扣去部分层次分。`;
    }

    return {
      rubricId: rp.id,
      title: rp.title,
      normPhrase: rp.normPhrase,
      status,
      earned,
      weight: rp.weight,
      sourceParagraphId: rp.sourceParagraphId,
      sourceQuote: rp.sourceQuote,
      feedback,
    };
  });

  const maxRubricWeight = shenlunCase.rubricPoints.reduce((s, r) => s + r.weight, 0);
  const earnedRubric = pointBreakdown.reduce((s, p) => s + p.earned, 0);
  const pointsHitPct = Math.round((earnedRubric / Math.max(1, maxRubricWeight)) * 100);

  // Structure score (numbering + colon front-loaded topic words + paragraphing)
  const hasNumbering = /[1-6一二三四五六][、.．]/.test(clean);
  const hasFrontLoadedColon = /[：:]/.test(clean);
  const lineCount = clean.split(/\n+/).filter((l) => l.trim().length > 0).length;
  let structureScore = 52;
  if (hasNumbering) structureScore += 22;
  if (hasFrontLoadedColon) structureScore += 16;
  if (lineCount >= 3) structureScore += 10;
  structureScore = Math.min(98, structureScore);

  // Gov style score (penalize colloquialisms, reward formal phrases)
  let colloquialHits = 0;
  for (const r of COLLOQUIAL_PATTERNS) {
    r.pattern.lastIndex = 0;
    if (r.pattern.test(clean)) colloquialHits++;
  }
  const formalHits = shenlunCase.translationPairs.filter((tp) =>
    clean.includes(tp.formal.slice(0, 4))
  ).length;
  const govStyleScore = Math.max(
    45,
    Math.min(96, 72 - colloquialHits * 11 + formalHits * 7)
  );

  // Word control score
  const ratio = wordCount / Math.max(1, shenlunCase.wordLimit);
  let wordControlScore = 95;
  if (wordCount < 40) {
    wordControlScore = 30;
  } else if (ratio > 1.05) {
    wordControlScore = Math.max(40, Math.round(95 - (ratio - 1.0) * 180));
  } else if (ratio < 0.65) {
    wordControlScore = Math.max(50, Math.round(95 - (0.75 - ratio) * 120));
  }

  // Final total score mapped to maxScore
  const weightedRatio =
    (pointsHitPct * 0.6 +
      structureScore * 0.16 +
      govStyleScore * 0.14 +
      wordControlScore * 0.1) /
    100;
  const totalScore = Number(
    Math.min(shenlunCase.maxScore, Math.max(0, weightedRatio * shenlunCase.maxScore)).toFixed(1)
  );

  const pct = totalScore / shenlunCase.maxScore;
  const gradeTier =
    pct >= 0.82
      ? "一类卷 · 进面稳分水准"
      : pct >= 0.68
      ? "二类上 · 微创提炼即破 75+"
      : pct >= 0.52
      ? "二类下 · 存在材料漏点与口语化"
      : "三类卷 · 亟需强化材料解剖与分条提炼";

  const missed = pointBreakdown.filter((p) => p.status !== "hit");
  const { diffSegments, upgradedText } = buildDeterministicDiff(clean, shenlunCase, missed);

  const summaryAdvice: string[] = [];
  if (missed.length > 0) {
    summaryAdvice.push(
      `遗漏/残缺 ${missed.length} 个核心采分点（${missed.map((m) => m.title).join("、")}），点击下方卡片可直接在左侧原文高亮溯源。`
    );
  } else {
    summaryAdvice.push("核心要点覆盖全面！下一步重点打磨前置总括词的精炼度，腾出格子补充关键细节。");
  }
  if (!hasFrontLoadedColon || !hasNumbering) {
    summaryAdvice.push("强烈建议采用「1. 核心总括词：具体做法/表现」结构，让阅卷人 3 秒扫出你的全部分数。");
  }
  if (colloquialHits > 0) {
    summaryAdvice.push(`检测到 ${colloquialHits} 处口语化/事例化表述，已为你生成红删绿增的体制内规范词升格对比。`);
  }
  if (ratio > 1.0) {
    summaryAdvice.push(`当前 ${wordCount} 格超出上限 ${shenlunCase.wordLimit} 格，考场超格会被直接截断丢分！`);
  }

  return {
    caseId: shenlunCase.id,
    totalScore,
    maxScore: shenlunCase.maxScore,
    gradeTier,
    wordCount,
    wordLimit: shenlunCase.wordLimit,
    dimensions: {
      pointsHit: pointsHitPct,
      structure: structureScore,
      govStyle: govStyleScore,
      wordControl: wordControlScore,
    },
    pointBreakdown,
    diffSegments,
    upgradedText,
    summaryAdvice,
    usedAi: false,
    createdAt: new Date().toISOString(),
  };
}

export async function gradeShenlunWithAiFallback(
  shenlunCase: ShenlunCase,
  draft: string,
  aiConfig: AiConfig
): Promise<ShenlunGradeResult> {
  const baseline = gradeShenlunDeterministic(shenlunCase, draft);
  if (!aiConfig.enabled || !aiConfig.apiKey.trim()) {
    return baseline;
  }

  const rubricText = shenlunCase.rubricPoints
    .map(
      (r) =>
        `- id:${r.id} | 标题:${r.title} | 规范表达:${r.normPhrase} | 权重:${r.weight} | 原文段落:${r.sourceParagraphId}`
    )
    .join("\n");

  const aiRes = await callOpenAiCompatible(
    aiConfig,
    [
      {
        role: "system",
        content: `你是资深国考/省考申论阅卷组组长。请严格按四维度（要点命中、逻辑结构、公文规范、字数控制）批改考生作答，并在保留考生原有表达骨架的基础上，生成红删绿增的 Git-Diff 风格微创升格。
必须严格输出 JSON 对象，字段包括：
{
  "totalScore": number (满分${shenlunCase.maxScore}),
  "gradeTier": string,
  "dimensions": { "pointsHit": 0-100, "structure": 0-100, "govStyle": 0-100, "wordControl": 0-100 },
  "pointFeedback": [{ "rubricId": string, "status": "hit"|"partial"|"missed", "earned": number, "feedback": string }],
  "diffSegments": [{ "type": "keep"|"del"|"add", "text": string, "note"?: string }],
  "upgradedText": string,
  "summaryAdvice": string[]
}`,
      },
      {
        role: "user",
        content: `题目：${shenlunCase.prompt}（上限${shenlunCase.wordLimit}字，满分${shenlunCase.maxScore}分）
采分点标准：
${rubricText}

考生作答（${baseline.wordCount}字）：
${draft}`,
      },
    ],
    { temperature: 0.25, jsonMode: true, maxTokens: 2000 }
  );

  if (!aiRes.ok) return baseline;

  const parsed = extractJsonBlock<Record<string, unknown>>(aiRes.content);

  if (
    !parsed ||
    typeof parsed !== "object" ||
    typeof parsed.totalScore !== "number" ||
    !Number.isFinite(parsed.totalScore)
  ) {
    return baseline;
  }

  const clampPct = (v: unknown, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.round(Math.min(100, Math.max(0, v)))
      : fallback;

  const rawDims =
    parsed.dimensions && typeof parsed.dimensions === "object"
      ? (parsed.dimensions as Record<string, unknown>)
      : null;

  const validatedDimensions: ShenlunGradeResult["dimensions"] = {
    pointsHit: clampPct(rawDims?.pointsHit, baseline.dimensions.pointsHit),
    structure: clampPct(rawDims?.structure, baseline.dimensions.structure),
    govStyle: clampPct(rawDims?.govStyle, baseline.dimensions.govStyle),
    wordControl: clampPct(rawDims?.wordControl, baseline.dimensions.wordControl),
  };

  const validStatuses = new Set(["hit", "partial", "missed"]);
  const rawFeedback = Array.isArray(parsed.pointFeedback) ? parsed.pointFeedback : [];
  const mergedBreakdown = baseline.pointBreakdown.map((basePt) => {
    const found = rawFeedback.find(
      (f): f is Record<string, unknown> =>
        Boolean(f && typeof f === "object" && (f as Record<string, unknown>).rubricId === basePt.rubricId)
    );
    if (!found) return basePt;
    const status =
      typeof found.status === "string" && validStatuses.has(found.status)
        ? (found.status as "hit" | "partial" | "missed")
        : basePt.status;
    const earned =
      typeof found.earned === "number" && Number.isFinite(found.earned)
        ? Number(Math.min(basePt.weight, Math.max(0, found.earned)).toFixed(1))
        : basePt.earned;
    const feedback =
      typeof found.feedback === "string" && found.feedback.trim()
        ? found.feedback.trim()
        : basePt.feedback;
    return { ...basePt, status, earned, feedback };
  });

  const validDiffTypes = new Set(["keep", "del", "add"]);
  const rawDiffs = Array.isArray(parsed.diffSegments) ? parsed.diffSegments : [];
  const validatedDiffs: DiffSegment[] = rawDiffs
    .filter(
      (seg): seg is Record<string, unknown> =>
        Boolean(
          seg &&
            typeof seg === "object" &&
            typeof (seg as Record<string, unknown>).type === "string" &&
            validDiffTypes.has((seg as Record<string, unknown>).type as string) &&
            typeof (seg as Record<string, unknown>).text === "string"
        )
    )
    .map((seg) => ({
      type: seg.type as DiffSegment["type"],
      text: String(seg.text),
      ...(typeof seg.note === "string" && seg.note.trim() ? { note: seg.note.trim() } : {}),
    }));

  const validatedAdvice = Array.isArray(parsed.summaryAdvice)
    ? parsed.summaryAdvice
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim())
    : [];

  return {
    ...baseline,
    totalScore: Number(Math.min(shenlunCase.maxScore, Math.max(0, parsed.totalScore)).toFixed(1)),
    gradeTier:
      typeof parsed.gradeTier === "string" && parsed.gradeTier.trim()
        ? parsed.gradeTier.trim()
        : baseline.gradeTier,
    dimensions: validatedDimensions,
    pointBreakdown: mergedBreakdown,
    diffSegments: validatedDiffs.length > 0 ? validatedDiffs : baseline.diffSegments,
    upgradedText:
      typeof parsed.upgradedText === "string" && parsed.upgradedText.trim()
        ? parsed.upgradedText.trim()
        : baseline.upgradedText,
    summaryAdvice: validatedAdvice.length > 0 ? validatedAdvice : baseline.summaryAdvice,
    usedAi: true,
  };
}
