import {
  ROOT_CAUSE_META,
  XINGCE_MODULE_META,
  type AttemptRecord,
  type PacingModuleConfig,
  type RootCauseTag,
  type XingceModule,
} from "@/types/domain";

export type RoiQuadrant = "gold" | "speedup" | "stoploss" | "blindspot";

export interface SubTypeRoiPoint {
  key: string;
  module: XingceModule;
  moduleLabel: string;
  subType: string;
  attempts: number;
  accuracy: number; // 0..100
  trueAccuracy: number; // excludes lucky guesses
  avgTimeRatio: number; // avgTimeSec / standardTimeSec
  avgTimeSec: number;
  standardTimeSec: number;
  quadrant: RoiQuadrant;
  advice: string;
}

export interface FlipFlopStats {
  totalFlips: number;
  rightToWrong: number;
  wrongToRight: number;
  wrongToWrong: number;
  netQuestionDelta: number;
  estimatedScoreDelta: number;
  verdict: string;
}

export interface ModulePerformance {
  module: XingceModule;
  label: string;
  attempts: number;
  accuracy: number;
  trueAccuracy: number;
  avgTimeSec: number;
  standardTimeSec: number;
  scorePerMin: number;
  luckyGuesses: number;
  skips: number;
}

export interface AnalyticsSummary {
  totalAttempts: number;
  overallAccuracy: number;
  trueAccuracy: number;
  luckyGuessCount: number;
  skipCount: number;
  estimatedXingceScore: number;
  quadrantPoints: SubTypeRoiPoint[];
  flipFlop: FlipFlopStats;
  rootCauseLeaderboard: {
    tag: RootCauseTag;
    label: string;
    short: string;
    color: string;
    tip: string;
    count: number;
  }[];
  moduleStats: ModulePerformance[];
  dailyMissions: {
    id: string;
    title: string;
    reason: string;
    estMinutes: number;
    expectedGain: string;
    href: string;
    badge: string;
    priority: "P0" | "P1" | "P2";
  }[];
}

export function classifyQuadrant(
  trueAccuracy: number,
  avgTimeRatio: number
): { quadrant: RoiQuadrant; advice: string } {
  if (trueAccuracy >= 72 && avgTimeRatio <= 1.15) {
    return { quadrant: "gold", advice: "黄金基本盘：稳分护城河，低频保温即可" };
  }
  if (trueAccuracy >= 65 && avgTimeRatio > 1.15) {
    return { quadrant: "speedup", advice: "提速提效区：会做但超时，专刷速算/起手式提速" };
  }
  if (trueAccuracy < 65 && avgTimeRatio > 1.15) {
    return { quadrant: "stoploss", advice: "战略止损区：耗时高且易错，考场建议10秒战略弃题" };
  }
  return { quadrant: "blindspot", advice: "伪掌握/高危盲区：落入命题陷阱或蒙对，立刻进FSRS消灭" };
}

export function computeAnalytics(
  attempts: AttemptRecord[],
  dueFsrsCount = 0
): AnalyticsSummary {
  const totalAttempts = attempts.length;
  const nonSkip = attempts.filter((a) => !a.isSkipped);
  const correctCount = nonSkip.filter((a) => a.isCorrect).length;
  const luckyGuessCount = nonSkip.filter(
    (a) => a.isCorrect && (a.confidence === "guess" || a.rootCause === "lucky_guess")
  ).length;
  const trueCorrectCount = Math.max(0, correctCount - luckyGuessCount);
  const skipCount = attempts.filter((a) => a.isSkipped).length;

  const overallAccuracy = nonSkip.length
    ? Math.round((correctCount / nonSkip.length) * 100)
    : 0;
  const trueAccuracy = nonSkip.length
    ? Math.round((trueCorrectCount / nonSkip.length) * 100)
    : 0;

  // SubType grouping for ROI 4-quadrant
  const subMap = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    const key = `${a.module}::${a.subType}`;
    const arr = subMap.get(key) ?? [];
    arr.push(a);
    subMap.set(key, arr);
  }

  const isLuckyGuess = (a: AttemptRecord) =>
    a.isCorrect && (a.confidence === "guess" || a.rootCause === "lucky_guess");

  const quadrantPoints: SubTypeRoiPoint[] = [];
  for (const [key, list] of subMap.entries()) {
    const first = list[0];
    const valid = list.filter((x) => !x.isSkipped);
    const acc = valid.length
      ? Math.round((valid.filter((x) => x.isCorrect).length / valid.length) * 100)
      : 0;
    const trueAcc = valid.length
      ? Math.round(
          (valid.filter((x) => x.isCorrect && !isLuckyGuess(x)).length / valid.length) * 100
        )
      : 0;
    // Use active (non-skipped) attempts for avgTimeSec so skipping quickly never inflates ROI speed
    const timeSample = valid.length > 0 ? valid : list;
    const avgTimeSec = timeSample.reduce((s, x) => s + x.timeSpentSec, 0) / timeSample.length;
    const stdSec = timeSample.reduce((s, x) => s + x.standardTimeSec, 0) / timeSample.length;
    const avgTimeRatio = Number((avgTimeSec / Math.max(1, stdSec)).toFixed(2));
    const { quadrant, advice } = classifyQuadrant(trueAcc, avgTimeRatio);

    quadrantPoints.push({
      key,
      module: first.module,
      moduleLabel: XINGCE_MODULE_META[first.module].label,
      subType: first.subType,
      attempts: list.length,
      accuracy: acc,
      trueAccuracy: trueAcc,
      avgTimeRatio,
      avgTimeSec: Math.round(avgTimeSec),
      standardTimeSec: Math.round(stdSec),
      quadrant,
      advice,
    });
  }

  // Flip-flop analytics
  const flipped = attempts.filter((a) => a.flipCount > 0);
  const rightToWrong = flipped.filter((a) => a.flipOutcome === "right_to_wrong").length;
  const wrongToRight = flipped.filter((a) => a.flipOutcome === "wrong_to_right").length;
  const wrongToWrong = flipped.filter((a) => a.flipOutcome === "wrong_to_wrong").length;
  const netQuestionDelta = wrongToRight - rightToWrong;
  const estimatedScoreDelta = Number((netQuestionDelta * 0.8).toFixed(1));
  const verdict =
    flipped.length === 0
      ? "暂无改选样本：做题时若修改已选答案，系统将自动审计你的改选胜率。"
      : netQuestionDelta < 0
      ? `改选净亏 ${Math.abs(netQuestionDelta)} 题（约 ${estimatedScoreDelta} 分），二选一纠结时请优先信任第一直觉！`
      : netQuestionDelta > 0
      ? `改选净赚 +${netQuestionDelta} 题（约 +${estimatedScoreDelta} 分），你的二次复核具备正收益！`
      : "改选盈亏持平，建议缩短二选一纠结耗时以节省考场时间。";

  // Root cause leaderboard
  const rcCounts = new Map<RootCauseTag, number>();
  for (const a of attempts) {
    if (a.rootCause) {
      rcCounts.set(a.rootCause, (rcCounts.get(a.rootCause) ?? 0) + 1);
    }
  }
  const rootCauseLeaderboard = Array.from(rcCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({
      tag,
      count,
      ...ROOT_CAUSE_META[tag],
    }));

  // Module stats
  const modules: XingceModule[] = [
    "zhengzhi",
    "changshi",
    "yanyu",
    "shuliang",
    "panduan",
    "ziliao",
  ];
  const moduleStats: ModulePerformance[] = modules.map((mod) => {
    const meta = XINGCE_MODULE_META[mod];
    const list = attempts.filter((a) => a.module === mod);
    const valid = list.filter((a) => !a.isSkipped);
    const acc = valid.length
      ? Math.round((valid.filter((a) => a.isCorrect).length / valid.length) * 100)
      : 62;
    const lucky = valid.filter((a) => isLuckyGuess(a)).length;
    const trueAcc = valid.length
      ? Math.round(
          (Math.max(0, valid.filter((a) => a.isCorrect).length - lucky) / valid.length) * 100
        )
      : 58;
    const avgSec = valid.length
      ? valid.reduce((s, a) => s + a.timeSpentSec, 0) / valid.length
      : (meta.defaultMinutes * 60) / meta.defaultQuestions;
    const stdSec = valid.length
      ? valid.reduce((s, a) => s + a.standardTimeSec, 0) / valid.length
      : (meta.defaultMinutes * 60) / meta.defaultQuestions;
    const totalTimeMin = list.length
      ? Math.max(0.2, list.reduce((s, a) => s + a.timeSpentSec, 0) / 60)
      : Math.max(0.2, avgSec / 60);
    const earnedPoints = valid.length
      ? valid.filter((a) => a.isCorrect).length * meta.scorePerQuestion
      : (acc / 100) * meta.scorePerQuestion;
    const scorePerMin = Number((earnedPoints / totalTimeMin).toFixed(2));
    return {
      module: mod,
      label: meta.label,
      attempts: list.length,
      accuracy: acc,
      trueAccuracy: trueAcc,
      avgTimeSec: Math.round(avgSec),
      standardTimeSec: Math.round(stdSec),
      scorePerMin,
      luckyGuesses: lucky,
      skips: list.filter((a) => a.isSkipped).length,
    };
  });

  // Weighted estimated Xingce score (out of 100)
  const rawScore = moduleStats.reduce((sum, m) => {
    const meta = XINGCE_MODULE_META[m.module];
    const expected = (m.accuracy / 100) * meta.defaultQuestions * meta.scorePerQuestion;
    return sum + expected;
  }, 0);
  const maxRaw = modules.reduce(
    (s, mod) => s + XINGCE_MODULE_META[mod].defaultQuestions * XINGCE_MODULE_META[mod].scorePerQuestion,
    0
  );
  const estimatedXingceScore = Number(((rawScore / maxRaw) * 100).toFixed(1));

  // Dynamic ROI Daily Missions
  const dailyMissions: AnalyticsSummary["dailyMissions"] = [];
  if (dueFsrsCount > 0) {
    dailyMissions.push({
      id: "mission-fsrs",
      title: `清空 ${dueFsrsCount} 道到期 FSRS 错题与蒙对漏洞`,
      reason: "记忆半衰期临界点：今天复测同源变式题可防止遗忘清零",
      estMinutes: Math.min(25, Math.max(8, dueFsrsCount * 3)),
      expectedGain: "+1.8 ~ 2.4 分",
      href: "/fsrs",
      badge: "记忆抢救 · P0",
      priority: "P0",
    });
  }

  const speedupItems = quadrantPoints.filter((p) => p.quadrant === "speedup");
  if (speedupItems.length > 0) {
    dailyMissions.push({
      id: "mission-speed",
      title: `资料分析速算提速：消灭「${speedupItems[0].subType}」超时黑洞`,
      reason: `当前平均耗时 ${speedupItems[0].avgTimeSec}s（基准 ${speedupItems[0].standardTimeSec}s），压缩耗时能多抢 3 道题`,
      estMinutes: 12,
      expectedGain: "+2.2 分",
      href: "/drills",
      badge: "最高 ROI · P0",
      priority: "P0",
    });
  } else {
    dailyMissions.push({
      id: "mission-drills",
      title: "肌肉记忆道场：百化分 + 图推 5 秒识图闪击",
      reason: "12 分钟高密度视觉/速算条件反射，拉开与普通考生的起手速度差",
      estMinutes: 12,
      expectedGain: "+1.5 分",
      href: "/drills",
      badge: "肌肉记忆 · P1",
      priority: "P1",
    });
  }

  dailyMissions.push({
    id: "mission-shenlun",
    title: "申论材料解剖台：完成 1 篇基层治理概括题 + Git-Diff 微创升格",
    reason: "治好材料漏点与口语化痛点，把 12/20 分答案微创改造成 17.5/20 分",
    estMinutes: 25,
    expectedGain: "+3.0 分",
    href: "/shenlun",
    badge: "申论破局 · P1",
    priority: "P1",
  });

  dailyMissions.push({
    id: "mission-xingce",
    title: "行测思维链实战：政治理论 + 判断推理 10 题配速演练",
    reason:
      rightToWrong > 0
        ? `检测到 ${rightToWrong} 次从对改错，重点训练第一直觉锚定与 10 秒战略跳过`
        : "全键盘极速刷题，标定置信度并构建反出题人雷达",
    estMinutes: 18,
    expectedGain: "+1.6 分",
    href: "/xingce",
    badge: "实战思维链 · P2",
    priority: "P2",
  });

  return {
    totalAttempts,
    overallAccuracy,
    trueAccuracy,
    luckyGuessCount,
    skipCount,
    estimatedXingceScore,
    quadrantPoints,
    flipFlop: {
      totalFlips: flipped.length,
      rightToWrong,
      wrongToRight,
      wrongToWrong,
      netQuestionDelta,
      estimatedScoreDelta,
      verdict,
    },
    rootCauseLeaderboard,
    moduleStats,
    dailyMissions,
  };
}

export function simulatePacingScore(
  plan: PacingModuleConfig[],
  moduleStats: ModulePerformance[]
): {
  totalMinutes: number;
  expectedScore: number;
  moduleBreakdown: {
    module: XingceModule;
    label: string;
    order: number;
    minutes: number;
    attemptedQuestions: number;
    skippedGuessed: number;
    fatigueFactor: number;
    expectedPoints: number;
  }[];
  strategyTips: string[];
} {
  const sorted = [...plan].sort((a, b) => a.order - b.order);
  let elapsedMin = 0;
  let totalRawPoints = 0;
  let maxRawPoints = 0;

  const moduleBreakdown = sorted.map((cfg) => {
    const meta = XINGCE_MODULE_META[cfg.module];
    const stat = moduleStats.find((s) => s.module === cfg.module);
    const baseAcc = (stat?.accuracy ?? 65) / 100;
    const avgSec = Math.max(20, stat?.avgTimeSec ?? (meta.defaultMinutes * 60) / meta.defaultQuestions);

    // Fatigue penalty rises after 75 min, especially for heavy calculation/logic modules
    const midTime = elapsedMin + cfg.minutes / 2;
    const isHeavy = cfg.module === "ziliao" || cfg.module === "shuliang" || cfg.module === "panduan";
    const fatigueFactor =
      midTime > 80 && isHeavy
        ? Math.max(0.84, 1 - (midTime - 80) * 0.0038)
        : midTime > 95
        ? 0.94
        : 1.0;

    elapsedMin += cfg.minutes;

    // Conservative pacing model: setting skipThresholdSec below avgSec does NOT magically speed up
    // solving at full accuracy — instead, questions exceeding the cutoff are abandoned early (~45% scan cost)
    // and earn guessing expectation (25%), while remaining questions take realistic solve time.
    const budgetSec = cfg.minutes * 60;
    const earlySkipRate =
      cfg.skipThresholdSec < avgSec
        ? Math.min(0.75, Math.max(0, (avgSec - cfg.skipThresholdSec) / avgSec))
        : 0;
    const scanCostSec = Math.min(25, Math.max(10, cfg.skipThresholdSec * 0.45));
    const solveCostSec = Math.min(avgSec, Math.max(20, cfg.skipThresholdSec * 0.95));
    const blendedSecPerQ =
      (1 - earlySkipRate) * solveCostSec + earlySkipRate * scanCostSec;

    const reached = Math.min(cfg.questionCount, Math.floor(budgetSec / Math.max(12, blendedSecPerQ)));
    const doable = Math.max(0, Math.round(reached * (1 - earlySkipRate)));
    const skippedGuessed = Math.max(0, cfg.questionCount - doable);

    // Guessing remaining/abandoned questions yields ~25% expected accuracy
    const expectedRight = doable * baseAcc * fatigueFactor + skippedGuessed * 0.25;
    const expectedPoints = Number((expectedRight * meta.scorePerQuestion).toFixed(2));
    totalRawPoints += expectedPoints;
    maxRawPoints += cfg.questionCount * meta.scorePerQuestion;

    return {
      module: cfg.module,
      label: meta.label,
      order: cfg.order,
      minutes: cfg.minutes,
      attemptedQuestions: doable,
      skippedGuessed,
      fatigueFactor: Number(fatigueFactor.toFixed(2)),
      expectedPoints,
    };
  });

  const expectedScore = Number(((totalRawPoints / Math.max(1, maxRawPoints)) * 100).toFixed(1));
  const strategyTips: string[] = [];

  const ziliaoItem = moduleBreakdown.find((m) => m.module === "ziliao");
  if (ziliaoItem && ziliaoItem.order >= 5) {
    strategyTips.push(
      "⚠️ 资料分析排在考场后段，高疲劳期计算失误率显著放大，建议前移至第 2 或第 3 模块以稳拿 90% 得分率！"
    );
  }
  const shuliangItem = moduleBreakdown.find((m) => m.module === "shuliang");
  if (shuliangItem && shuliangItem.minutes > 18) {
    strategyTips.push(
      "💡 数量关系分配超过 18 分钟边际收益递减，建议控制在 12~15 分钟专挑 5 道送分题，其余战略蒙同选项。"
    );
  }
  if (elapsedMin > 120) {
    strategyTips.push(
      `🚨 总预算 ${elapsedMin} 分钟超出国省考 120 分钟上限（含涂卡建议控制在 115 分钟内），请压缩耗时黑洞模块！`
    );
  } else if (elapsedMin <= 115) {
    strategyTips.push(
      `✅ 已预留 ${120 - elapsedMin} 分钟安全缓冲/涂卡机动时间，抗崩盘能力极佳。`
    );
  }

  return {
    totalMinutes: elapsedMin,
    expectedScore,
    moduleBreakdown,
    strategyTips,
  };
}
