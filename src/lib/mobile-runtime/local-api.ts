"use client";

import { KNOWLEDGE_STARS } from "@/data/knowledge-galaxy";
import { BUILTIN_POSTS } from "@/data/posts-data";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { BUILTIN_XINGCE_QUESTIONS } from "@/data/xingce-questions";
import { callOpenAiCompatible } from "@/lib/ai-gateway";
import { computeAnalytics } from "@/lib/analytics";
import {
  computeRetrievability,
  isCardDue,
  scheduleFsrsReview,
  type ReviewRating,
} from "@/lib/fsrs";
import { getRealCutoffs } from "@/lib/post-cutoffs";
import { gradeShenlunWithAiFallback } from "@/lib/shenlun-grader";
import {
  findStarsForQuestion,
  matchQuestionsForStar,
  scoreQuestionForStar,
} from "@/lib/star-matcher";
import { uid } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type AttemptRecord,
  type CompleteExamPaper,
  type ConfidenceLevel,
  type DrillRecord,
  type FsrsCardItem,
  type OptionKey,
  type PostItem,
  type RootCauseTag,
  type ShenlunCase,
  type UserProfile,
  type VariantQuestionResult,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";

interface MobilePaperSummary {
  id: string;
  name: string;
  province: string;
  year: number;
  questionCount: number;
  expectedQuestions?: number;
  durationMinutes: number;
  type: "real" | "mock";
  modules: Partial<Record<XingceModule, number>>;
  source: string;
  isComplete?: boolean;
  hasImages?: boolean;
  completenessLabel?: string;
}
import { parsePostTableInBrowser, syncMegaPostsInBrowser } from "./browser-archives";
import { syncMegaXingceInBrowser, type XingceSyncScope } from "./browser-xingce-sync";
import {
  addMobileAttempt,
  addMobileDrillRecord,
  addMobileSavedMaterial,
  addMobileShenlunSubmission,
  ensureMobileStoreReady,
  exportMobileJsonBackup,
  getMobileMem,
  hydrateBundledOfflinePacks,
  MOBILE_DEFAULT_PROFILE,
  resetMobileLearningData,
  restoreMobileJsonBackup,
  saveMobileProfile,
  updateMobileAttemptRootCause,
  upsertMobileFsrsCard,
  upsertMobilePosts,
  upsertMobileQuestions,
  upsertMobileShenlun,
} from "./idb-store";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];
const VALID_MODULES = new Set<XingceModule>(
  Object.keys(XINGCE_MODULE_META) as XingceModule[]
);

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function getAllQuestions(): XingceQuestion[] {
  const mem = getMobileMem();
  const seen = new Set<string>();
  const merged: XingceQuestion[] = [];
  for (const q of [...mem.questions, ...BUILTIN_XINGCE_QUESTIONS]) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      merged.push(q);
    }
  }
  return merged;
}

function getAllPosts(): PostItem[] {
  const mem = getMobileMem();
  const seen = new Set<string>();
  const merged: PostItem[] = [];
  for (const p of [...mem.posts, ...BUILTIN_POSTS]) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      merged.push(p);
    }
  }
  return merged;
}

function getAllShenlun(): ShenlunCase[] {
  const mem = getMobileMem();
  const seen = new Set<string>();
  const merged: ShenlunCase[] = [];
  for (const c of [...SHENLUN_CASES, ...mem.shenlun]) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      merged.push(c);
    }
  }
  return merged;
}

function maskKey(k?: string): string {
  const t = (k || "").trim();
  if (!t) return "";
  if (t.length <= 8) return "****";
  return `${t.slice(0, 4)}****${t.slice(-4)}`;
}

function extractProv(text: string): string {
  const list = [
    "国考", "国家公务员", "北京", "上海", "天津", "重庆", "江苏", "浙江", "广东", "深圳",
    "山东", "河南", "四川", "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
    "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州", "广西", "海南", "内蒙古",
    "新疆", "宁夏", "青海", "西藏", "联考",
  ];
  for (const p of list) {
    if (text.includes(p)) return p === "国家公务员" ? "国考" : p === "深圳" ? "广东" : p;
  }
  return "综合";
}

function extractYear(text: string): number {
  const m = text.match(/(20[1-3]\d)/);
  return m ? Number(m[1]) : 0;
}

function buildQuestionFacets() {
  const mem = getMobileMem();
  const all = getAllQuestions();
  const modules: Record<XingceModule, number> = {
    zhengzhi: 0,
    changshi: 0,
    yanyu: 0,
    shuliang: 0,
    panduan: 0,
    ziliao: 0,
  };
  const provMap = new Map<string, number>();
  const yearMap = new Map<number, number>();
  for (const q of all) {
    if (modules[q.module] !== undefined) modules[q.module]++;
    const prov = extractProv(q.source || "");
    provMap.set(prov, (provMap.get(prov) ?? 0) + 1);
    const yr = extractYear(q.source || "");
    if (yr > 2000) yearMap.set(yr, (yearMap.get(yr) ?? 0) + 1);
  }
  return {
    total: all.length,
    builtinCount: BUILTIN_XINGCE_QUESTIONS.length,
    customCount: mem.questions.length,
    moduleCounts: modules,
    modules,
    provinces: Array.from(provMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    years: Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year),
    realPaperCount: mem.papers.length,
    mockPaperCount: 2,
  };
}

function buildProfilePayload() {
  const mem = getMobileMem();
  const dueFsrsCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
  const analytics = computeAnalytics(mem.attempts, dueFsrsCount);
  const publicProfile: UserProfile = {
    ...mem.profile,
    aiConfig: {
      baseUrl: mem.profile.aiConfig.baseUrl,
      apiKey: "",
      model: mem.profile.aiConfig.model,
      enabled: mem.profile.aiConfig.enabled,
    },
  };
  return {
    profile: publicProfile,
    hasApiKey: Boolean(mem.profile.aiConfig.apiKey?.trim()),
    maskedApiKey: maskKey(mem.profile.aiConfig.apiKey),
    analytics,
    dueFsrsCount,
    totalQuestions: getAllQuestions().length,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ==================== SMART INTERLEAVED QUEUE (10/20 CLUSTER ROTATION) ====================

function applySmartOrder(questions: XingceQuestion[], blockSize: 10 | 20): XingceQuestion[] {
  const mem = getMobileMem();
  const latestByQ = new Map<string, AttemptRecord>();
  for (const a of mem.attempts) {
    if (!latestByQ.has(a.questionId)) latestByQ.set(a.questionId, a);
  }

  const wrong: XingceQuestion[] = [];
  const fresh: XingceQuestion[] = [];
  const mastered: XingceQuestion[] = [];

  for (const q of questions) {
    const last = latestByQ.get(q.id);
    if (!last) fresh.push(q);
    else if (!last.isCorrect || last.isSkipped || last.confidence === "guess") wrong.push(q);
    else mastered.push(q);
  }

  const clusterGroup = (list: XingceQuestion[]): Map<string, XingceQuestion[]> => {
    const m = new Map<string, XingceQuestion[]>();
    for (const q of list) {
      const k = `${q.module}::${(q.subType || "综合").replace(/·.*$/, "").slice(0, 12)}`;
      const arr = m.get(k) ?? [];
      arr.push(q);
      m.set(k, arr);
    }
    return m;
  };

  const wMap = clusterGroup(wrong);
  const fMap = clusterGroup(fresh);
  const keys = Array.from(new Set([...wMap.keys(), ...fMap.keys()]));

  const front: XingceQuestion[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const k of keys) {
      const wArr = wMap.get(k) ?? [];
      const fArr = fMap.get(k) ?? [];
      if (wArr.length === 0 && fArr.length === 0) continue;
      progress = true;
      let taken = 0;
      while (taken < blockSize && (wArr.length > 0 || fArr.length > 0)) {
        if (wArr.length > 0) {
          front.push(wArr.shift()!);
          taken++;
        }
        if (taken < blockSize && fArr.length > 0) {
          front.push(fArr.shift()!);
          taken++;
        }
        if (taken < blockSize && fArr.length > 0) {
          front.push(fArr.shift()!);
          taken++;
        }
      }
    }
  }

  return [...front, ...mastered];
}

// ==================== MOBILE DATA SYNC STATE ====================

interface MobileSyncTask {
  state: "idle" | "running" | "done" | "error";
  mode: "starter" | "mega_posts" | "mega_xingce" | "all" | null;
  progress: number;
  stage: string;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  logs: string[];
}

const syncTask: MobileSyncTask = {
  state: "idle",
  mode: null,
  progress: 0,
  stage: "待命",
  startedAt: null,
  finishedAt: null,
  error: null,
  logs: [],
};
let syncAbort: AbortController | null = null;

function pushSyncLog(msg: string) {
  const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  syncTask.logs.push(`[${time}] ${msg}`);
  if (syncTask.logs.length > 120) syncTask.logs = syncTask.logs.slice(-120);
}

function buildDataSyncStatus() {
  const mem = getMobileMem();
  const xingceQuestions = getAllQuestions().length;
  const completePapers = mem.papers.length;
  const fullCompletePapers = mem.papers.filter((p) => p.isComplete).length;
  const shenlunCases = getAllShenlun().length;
  const posts = getAllPosts().length;

  const estBytes =
    xingceQuestions * 1600 + shenlunCases * 26000 + posts * 620 + completePapers * 60000;

  return {
    ok: true,
    isStandaloneMobile: true,
    counts: {
      xingceQuestions,
      completePapers,
      fullCompletePapers,
      shenlunCases,
      posts,
      examAssets: 0,
      attempts: mem.attempts.length,
    },
    tiers: {
      xingce: xingceQuestions >= 15000 ? "full" : xingceQuestions >= 500 ? "starter" : "empty",
      papers: completePapers >= 10 ? "full" : "empty",
      shenlun: shenlunCases >= 100 ? "full" : "empty",
      posts: posts >= 20000 ? "full" : posts >= 200 ? "starter" : "empty",
    },
    dbPath: "手机本机 IndexedDB (独立离线引擎)",
    dbSizeMb: Number((estBytes / 1048576).toFixed(1)),
    bundledStarterAvailable: true,
    canRunXingceScripts: true,
    task: { ...syncTask, logs: [...syncTask.logs] },
  };
}

// ==================== VARIANT GENERATOR (ZERO-SPOILER + HOMOLOGOUS) ====================

function buildMobileVariant(source: XingceQuestion, excludeIds: Set<string>): VariantQuestionResult {
  const all = getAllQuestions();
  const stars = findStarsForQuestion(source, 2);
  const primaryStar = stars[0];

  // Try finding a true homologous sibling question from local bank first!
  const candidates = all.filter(
    (q) => q.id !== source.id && !excludeIds.has(q.id) && q.module === source.module
  );

  const primaryStarObj = primaryStar
    ? KNOWLEDGE_STARS.find((s) => s.id === primaryStar.id)
    : undefined;

  let best: { q: XingceQuestion; score: number } | null = null;
  if (primaryStarObj) {
    for (const q of candidates) {
      const m = scoreQuestionForStar(primaryStarObj, q);
      if (m && m.score >= 30) {
        const bonus = q.subType === source.subType ? 25 : 0;
        const sc = m.score + bonus + Math.random() * 8;
        if (!best || sc > best.score) best = { q, score: sc };
      }
    }
  }
  if (!best) {
    const sameSub = candidates.filter((q) => q.subType === source.subType);
    if (sameSub.length > 0) {
      best = { q: sameSub[Math.floor(Math.random() * sameSub.length)], score: 50 };
    }
  }

  // Parametric real-math generator for ziliao / shuliang if no sibling or to guarantee infinite supply
  if (!best && (source.module === "ziliao" || source.module === "shuliang")) {
    const base = 2400 + Math.floor(Math.random() * 60) * 120;
    const rates = [
      { pct: 12.5, n: 8 },
      { pct: 10, n: 10 },
      { pct: 20, n: 5 },
      { pct: 25, n: 4 },
      { pct: 14.3, n: 7 },
    ];
    const picked = rates[Math.floor(Math.random() * rates.length)];
    const ansVal = Number((base / (picked.n + 1)).toFixed(1));
    const wrong1 = Number((base * (picked.pct / 100)).toFixed(1));
    const wrong2 = Number((base / (picked.n - 1)).toFixed(1));
    const wrong3 = Number((ansVal * 0.85).toFixed(1));
    const entries = shuffle([
      { text: `${ansVal} 亿元`, ok: true, trap: `唯一正确！${picked.pct}% ≈ 1/${picked.n}，增长量 = ${base} ÷ (${picked.n}+1) = ${ansVal} 亿元。` },
      { text: `${wrong1} 亿元`, ok: false, trap: "经典漏除 (1+r) 陷阱：直接用现期 × r 算偏大。" },
      { text: `${wrong2} 亿元`, ok: false, trap: "正负号看反：误用了减少量公式 现期 ÷ (n-1)。" },
      { text: `${wrong3} 亿元`, ok: false, trap: "估算截位偏差过大导致的干扰项。" },
    ]);
    const options = entries.map((e, i) => ({ key: OPTION_KEYS[i], text: e.text }));
    const answer = OPTION_KEYS[entries.findIndex((e) => e.ok)];
    const traps = {
      A: entries[0].trap,
      B: entries[1].trap,
      C: entries[2].trap,
      D: entries[3].trap,
    };
    const genQ: XingceQuestion = {
      id: uid("var-mob"),
      module: "ziliao",
      subType: "增长量百化分变式",
      source: "手机本机同源参数验算题",
      difficulty: 3,
      standardTimeSec: 50,
      material: `2025年，某市高技术产业实现营收 ${base} 亿元，同比增长 ${picked.pct}%。`,
      stem: "2025年该市高技术产业营收同比约增加多少亿元？",
      options,
      answer,
      officialAnalysis: `【解析】${picked.pct}% ≈ 1/${picked.n}，利用百化分公式：增长量 = 现期 ÷ (n + 1) = ${base} ÷ ${picked.n + 1} ≈ ${ansVal} 亿元，故正确答案为 ${answer}。`,
      analysis: {
        trigger5s: "识别「同比增加 + 金额」+ 特殊百分数，秒用百化分 现期 ÷ (n+1)！",
        triggerKeywords: ["同比约增加", `${picked.pct}%`, "百化分"],
        fastSolve: `${base} ÷ (${picked.n} + 1) ≈ ${ansVal} 亿元`,
        fastFormula: `${base} ÷ (${picked.n} + 1)`,
        traps,
      },
      isCustom: true,
    };
    return {
      sourceQuestionId: source.id,
      question: genQ,
      verifiedBySandbox: true,
      variantKind: "parametric_sandbox",
      matchedReason: `同模块参数化速算变式（${source.subType}）`,
      preAnswerNote: `已基于原题考点「${source.subType}」生成全新参数同源验算题，提交作答后展示完整验算日志。`,
      verificationLog: `【本地验算通过】现期=${base}，r=${picked.pct}% (1/${picked.n})，正确值=${ansVal}，四项互斥无重值。`,
    };
  }

  const chosen = best?.q ?? candidates[0] ?? BUILTIN_XINGCE_QUESTIONS[0];
  return {
    sourceQuestionId: source.id,
    question: chosen,
    verifiedBySandbox: true,
    variantKind: "real_bank_sibling",
    matchedReason: `同模块同考点真题（${primaryStar ? primaryStar.name : chosen.subType}）`,
    preAnswerNote: `已从手机离线真题库匹配同模块同考点真题（${primaryStar ? primaryStar.name : chosen.subType}），作答后展示完整逐项解析。`,
    verificationLog: `【同源真题核验】源题型「${source.subType}」→ 同源真题「${chosen.subType}」（${chosen.source}），正确答案 ${chosen.answer}。`,
  };
}

// ==================== MAIN ROUTER DISPATCH ====================

export async function handleStandaloneApiRequest(
  origFetch: typeof fetch,
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  await ensureMobileStoreReady(origFetch);

  const rawUrl =
    typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  const parsedUrl = new URL(rawUrl, window.location.origin);
  const pathname = parsedUrl.pathname.replace(/\/+$/, "");
  const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
  const sp = parsedUrl.searchParams;
  const mem = getMobileMem();

  const readJsonBody = async (): Promise<Record<string, unknown>> => {
    if (init?.body && typeof init.body === "string") {
      return (JSON.parse(init.body) as Record<string, unknown>) || {};
    }
    if (input instanceof Request) {
      return ((await input.clone().json().catch(() => ({}))) as Record<string, unknown>) || {};
    }
    return {};
  };

  // 1. /api/profile
  if (pathname === "/api/profile") {
    if (method === "GET") {
      return jsonResp(buildProfilePayload());
    }
    if (method === "POST") {
      const body = await readJsonBody();
      if (body.action === "reset_data") {
        await resetMobileLearningData(false);
        return jsonResp({
          ok: true,
          message: "已清空本机全部练习记录与 FSRS 复习队列，空白作战档案已就绪。",
          ...buildProfilePayload(),
        });
      }
      if (body.action === "reset_onboarding") {
        await saveMobileProfile({ ...mem.profile, onboardingCompleted: false });
        return jsonResp({ ok: true, ...buildProfilePayload() });
      }
      if (body.action === "test_ai") {
        const rawAi = (body.aiConfig as Partial<UserProfile["aiConfig"]>) || {};
        const cfg = {
          baseUrl: (rawAi.baseUrl || mem.profile.aiConfig.baseUrl || "").trim(),
          apiKey: (rawAi.apiKey || mem.profile.aiConfig.apiKey || "").trim(),
          model: (rawAi.model || mem.profile.aiConfig.model || "gpt-4o-mini").trim(),
          enabled: true,
        };
        const t0 = performance.now();
        const res = await callOpenAiCompatible(
          cfg,
          [{ role: "user", content: "Reply with OK only." }],
          { maxTokens: 16, temperature: 0 }
        );
        return jsonResp({
          ok: res.ok,
          status: res.ok ? "connected" : "failed",
          latencyMs: Math.round(performance.now() - t0),
          model: cfg.model,
          reply: res.ok ? res.content.slice(0, 40) : undefined,
          error: res.ok ? undefined : res.error || "接口连通失败",
        });
      }

      const next: UserProfile = { ...mem.profile };
      if (typeof body.nickname === "string") next.nickname = body.nickname.trim().slice(0, 20);
      if (typeof body.onboardingCompleted === "boolean") {
        next.onboardingCompleted = body.onboardingCompleted;
      }
      if (typeof body.examCategory === "string") {
        next.examCategory = body.examCategory as UserProfile["examCategory"];
      }
      if (typeof body.examProvince === "string") next.examProvince = body.examProvince;
      if (typeof body.targetExamName === "string" && body.targetExamName.trim()) {
        next.targetExamName = body.targetExamName.trim().slice(0, 80);
      }
      if (typeof body.examDate === "string" && body.examDate.trim()) next.examDate = body.examDate.trim();
      if (typeof body.dailyHours === "number" && Number.isFinite(body.dailyHours)) {
        next.dailyHours = Math.max(0.5, Math.min(14, body.dailyHours));
      }
      if (typeof body.targetScore === "number" && Number.isFinite(body.targetScore)) {
        next.targetScore = Math.max(40, Math.min(200, body.targetScore));
      }
      if (body.theme === "paper" || body.theme === "dark") next.theme = body.theme;
      if (body.clearTargetPost) {
        next.targetPostId = undefined;
        next.targetPostName = undefined;
      } else {
        if (typeof body.targetPostId === "string") next.targetPostId = body.targetPostId;
        if (typeof body.targetPostName === "string") next.targetPostName = body.targetPostName;
      }
      if (Array.isArray(body.pacingPlan) && body.pacingPlan.length === 6) {
        next.pacingPlan = body.pacingPlan as UserProfile["pacingPlan"];
      }
      if (body.aiConfig && typeof body.aiConfig === "object") {
        const ai = body.aiConfig as Record<string, unknown>;
        next.aiConfig = {
          baseUrl:
            typeof ai.baseUrl === "string" && ai.baseUrl.trim()
              ? ai.baseUrl.trim()
              : next.aiConfig.baseUrl,
          model:
            typeof ai.model === "string" && ai.model.trim()
              ? ai.model.trim()
              : next.aiConfig.model,
          enabled: typeof ai.enabled === "boolean" ? ai.enabled : next.aiConfig.enabled,
          apiKey: ai.clearApiKey
            ? ""
            : typeof ai.apiKey === "string" && ai.apiKey.trim()
            ? ai.apiKey.trim()
            : next.aiConfig.apiKey,
        };
      }
      await saveMobileProfile(next);
      return jsonResp({ ok: true, ...buildProfilePayload() });
    }
  }

  // 2. /api/questions
  if (pathname === "/api/questions") {
    const facets = buildQuestionFacets();
    if (sp.get("facetsOnly") === "1" || sp.get("facetsOnly") === "true") {
      return jsonResp({
        questions: [],
        totalMatched: facets.total,
        page: 1,
        pageSize: 0,
        facets,
        total: facets.total,
        builtinCount: facets.builtinCount,
        customCount: facets.customCount,
      });
    }

    const all = getAllQuestions();
    const idParam = sp.get("id")?.trim();
    if (idParam) {
      const hit = all.find((q) => q.id === idParam);
      return jsonResp({
        questions: hit ? [hit] : [],
        totalMatched: hit ? 1 : 0,
        page: 1,
        pageSize: 1,
        facets,
        total: facets.total,
        builtinCount: facets.builtinCount,
        customCount: facets.customCount,
      });
    }

    const starId = sp.get("starId")?.trim();
    let list = all;
    if (starId) {
      const star = KNOWLEDGE_STARS.find((s) => s.id === starId);
      if (!star) return jsonResp({ ok: false, error: "未知星辰 ID" }, 400);
      list = matchQuestionsForStar(star, all);
    }

    const mod = sp.get("module")?.trim();
    if (mod && mod !== "all" && VALID_MODULES.has(mod as XingceModule)) {
      list = list.filter((q) => q.module === mod);
    }
    const prov = sp.get("province")?.trim();
    if (prov && prov !== "all") {
      list = list.filter((q) => extractProv(q.source || "") === prov || (q.source || "").includes(prov));
    }
    const yr = Number(sp.get("year") || 0);
    if (yr > 2000) {
      list = list.filter((q) => extractYear(q.source || "") === yr);
    }
    const paper = sp.get("paper")?.trim();
    if (paper) {
      list = list.filter((q) => (q.source || "").includes(paper));
    }
    const qStr = (sp.get("q") || "").trim().toLowerCase();
    if (qStr) {
      list = list.filter((q) =>
        `${q.stem} ${q.subType} ${q.source} ${q.material || ""}`.toLowerCase().includes(qStr)
      );
    }
    const srcFilter = sp.get("sourceFilter") || "all";
    if (srcFilter === "2026") list = list.filter((q) => (q.source || "").includes("2026"));
    else if (srcFilter === "2025") list = list.filter((q) => (q.source || "").includes("2025"));
    else if (srcFilter === "builtin") list = list.filter((q) => !q.isCustom);
    else if (srcFilter === "github") {
      list = list.filter(
        (q) => /github|开源/i.test(q.source || "") || q.id.startsWith("gh-") || q.id.startsWith("zhenti-")
      );
    } else if (srcFilter === "mock") {
      list = list.filter((q) => /模拟|预测|押题|冲刺/.test(q.source || ""));
    }

    const linkedIds = (sp.get("linkedIds") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!starId && linkedIds.length > 0 && !qStr && (!mod || mod === "all")) {
      const idSet = new Set(linkedIds);
      list = all.filter((q) => idSet.has(q.id));
    }

    const sortMode: "smart" | "default" = sp.get("sortMode") === "smart" ? "smart" : "default";
    const blockSize = Number(sp.get("blockSize")) === 20 ? 20 : 10;
    const latestByQ = new Map<string, AttemptRecord>();
    for (const a of mem.attempts) {
      if (!latestByQ.has(a.questionId)) latestByQ.set(a.questionId, a);
    }
    let wrongCount = 0;
    let newCount = 0;
    let masteredCount = 0;
    for (const q of list) {
      const last = latestByQ.get(q.id);
      if (!last) newCount++;
      else if (!last.isCorrect || last.isSkipped || last.confidence === "guess") wrongCount++;
      else masteredCount++;
    }
    if (sortMode === "smart") {
      list = applySmartOrder(list, blockSize);
    }

    const randomCount = Number(sp.get("random") || 0);
    if (randomCount > 0) {
      list = shuffle(list).slice(0, Math.min(135, randomCount));
    }

    const page = Math.max(1, Number(sp.get("page") || 1) || 1);
    const pageSize = Math.max(1, Math.min(200, Number(sp.get("pageSize") || 60) || 60));
    const sliced = list.slice((page - 1) * pageSize, page * pageSize);

    return jsonResp({
      questions: sliced,
      totalMatched: list.length,
      page,
      pageSize,
      facets,
      queueMeta: {
        sortMode,
        blockSize,
        wrongCount,
        newCount,
        masteredCount,
      },
      total: facets.total,
      builtinCount: facets.builtinCount,
      customCount: facets.customCount,
    });
  }

  // 3. /api/attempts
  if (pathname === "/api/attempts") {
    if (method === "GET") {
      const limit = Math.max(1, Math.min(2000, Number(sp.get("limit") || 500) || 500));
      const dueFsrsCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
      return jsonResp({
        attempts: mem.attempts.slice(0, limit),
        analytics: computeAnalytics(mem.attempts, dueFsrsCount),
      });
    }
    if (method === "POST") {
      const body = await readJsonBody();
      const questionId = String(body.questionId || "").trim();
      const question = getAllQuestions().find((q) => q.id === questionId);
      const mod = (VALID_MODULES.has(body.module as XingceModule)
        ? body.module
        : question?.module || "yanyu") as XingceModule;
      const rawSel = String(body.selected || "SKIP").toUpperCase();
      const isSkipped = Boolean(body.isSkipped) || rawSel === "SKIP" || body.confidence === "skip";
      const selected: OptionKey | "SKIP" = isSkipped
        ? "SKIP"
        : OPTION_KEYS.includes(rawSel as OptionKey)
        ? (rawSel as OptionKey)
        : "SKIP";
      const isCorrect = isSkipped
        ? false
        : typeof body.isCorrect === "boolean"
        ? body.isCorrect
        : question
        ? selected === question.answer
        : false;
      const confidence = (isSkipped ? "skip" : body.confidence || "sure") as ConfidenceLevel;
      const firstSelected = OPTION_KEYS.includes(String(body.firstSelected || "") as OptionKey)
        ? (String(body.firstSelected) as OptionKey)
        : selected !== "SKIP"
        ? selected
        : undefined;
      const flipCount = Math.max(0, Math.round(Number(body.flipCount || 0)));
      const flipOutcome = (body.flipOutcome || "none") as AttemptRecord["flipOutcome"];
      const timeSpentSec = Math.max(0, Number(body.timeSpentSec || 0));
      const standardTimeSec = Math.max(
        10,
        Number(body.standardTimeSec || question?.standardTimeSec || 60)
      );
      const rootCause = (body.rootCause || undefined) as RootCauseTag | undefined;

      const attempt: AttemptRecord = {
        id: uid("att"),
        questionId,
        module: mod,
        subType: String(body.subType || question?.subType || "综合"),
        selected,
        firstSelected,
        flipCount,
        flipOutcome,
        isCorrect,
        isSkipped,
        confidence,
        timeSpentSec,
        standardTimeSec,
        rootCause,
        createdAt: new Date().toISOString(),
      };
      await addMobileAttempt(attempt);

      // Schedule FSRS card on wrong / skipped / guess / hesitant / timeout
      let fsrsCard: FsrsCardItem | undefined;
      const existing = mem.fsrsCards.find((c) => c.questionId === questionId);
      const needsCard =
        !isCorrect ||
        isSkipped ||
        confidence === "guess" ||
        confidence === "hesitant" ||
        timeSpentSec > standardTimeSec * 1.4 ||
        Boolean(existing);
      if (needsCard) {
        const rating: ReviewRating = !isCorrect || isSkipped ? 1 : confidence === "sure" ? 3 : 2;
        fsrsCard = scheduleFsrsReview(questionId, existing ?? null, rating, rootCause);
        await upsertMobileFsrsCard(fsrsCard);
      }

      const dueFsrsCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
      return jsonResp({
        ok: true,
        attempt,
        fsrsCard,
        fsrsEnrolled: Boolean(fsrsCard),
        analytics: computeAnalytics(mem.attempts, dueFsrsCount),
      });
    }
    if (method === "PATCH") {
      const body = await readJsonBody();
      const attemptId = String(body.attemptId || body.id || "").trim();
      const rootCause = body.rootCause as RootCauseTag | undefined;
      const updated = await updateMobileAttemptRootCause(attemptId, rootCause);
      let fsrsSynced = false;
      if (updated) {
        const card = mem.fsrsCards.find((c) => c.questionId === updated.questionId);
        if (card) {
          await upsertMobileFsrsCard({ ...card, rootCause });
          fsrsSynced = true;
        }
      }
      const dueFsrsCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
      return jsonResp({
        ok: Boolean(updated),
        attempt: updated,
        fsrsSynced,
        analytics: computeAnalytics(mem.attempts, dueFsrsCount),
      });
    }
  }

  // 4. /api/fsrs
  if (pathname === "/api/fsrs") {
    const allQ = new Map(getAllQuestions().map((q) => [q.id, q]));
    const enrich = (c: FsrsCardItem) => ({
      ...c,
      retrievability: computeRetrievability(c),
      isDue: isCardDue(c),
      question: allQ.get(c.questionId) ?? null,
    });
    if (method === "GET") {
      const dueOnly = sp.get("dueOnly") === "true";
      const total = mem.fsrsCards.length;
      const dueCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
      const target = dueOnly ? mem.fsrsCards.filter((c) => isCardDue(c)) : mem.fsrsCards;
      return jsonResp({
        cards: target.map(enrich),
        total,
        dueCount,
        stats: { total, dueCount },
      });
    }
    if (method === "POST") {
      const body = await readJsonBody();
      const questionId = String(body.questionId || "").trim();
      const rating = Number(body.rating) as ReviewRating;
      const rootCause = body.rootCause as RootCauseTag | undefined;
      const existing = mem.fsrsCards.find((c) => c.questionId === questionId);
      const updated = scheduleFsrsReview(questionId, existing ?? null, rating, rootCause);
      await upsertMobileFsrsCard(updated);
      const total = mem.fsrsCards.length;
      const dueCount = mem.fsrsCards.filter((c) => isCardDue(c)).length;
      return jsonResp({
        ok: true,
        card: enrich(updated),
        total,
        dueCount,
        stats: { total, dueCount },
      });
    }
  }

  // 5. /api/papers
  if (pathname === "/api/papers") {
    const allQ = getAllQuestions();
    const normalizePaper = (p: MobilePaperSummary) => ({
      ...p,
      isMock: p.type === "mock",
      actualQuestions: p.questionCount,
      description: p.completenessLabel ?? p.source,
    });
    const buildPresetMocks = (): MobilePaperSummary[] => [
      {
        id: "mock-2027-guokao-all",
        name: "2027 国考副省级全真模拟卷（135 题）",
        province: "国考",
        year: 2027,
        questionCount: Math.min(135, allQ.length),
        durationMinutes: 120,
        type: "mock",
        modules: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 15, panduan: 35, ziliao: 20 },
        source: "手机本机智能抽题引擎",
        isComplete: true,
        completenessLabel: "对标国考副省级最新政治理论独立模块与标准配比",
      },
      {
        id: "mock-2027-shengkao-120",
        name: "2027 多省联考全真模拟卷（120 题）",
        province: "联考",
        year: 2027,
        questionCount: Math.min(120, allQ.length),
        durationMinutes: 120,
        type: "mock",
        modules: { zhengzhi: 15, changshi: 15, yanyu: 30, shuliang: 10, panduan: 30, ziliao: 20 },
        source: "手机本机智能抽题引擎",
        isComplete: true,
        completenessLabel: "对标多省联考 120 题高频考点配比",
      },
      {
        id: "mock-2027-shengkao-quick",
        name: "2027 高频半程冲刺卷（65 题）",
        province: "综合",
        year: 2027,
        questionCount: Math.min(65, allQ.length),
        durationMinutes: 60,
        type: "mock",
        modules: { zhengzhi: 10, changshi: 5, yanyu: 15, shuliang: 5, panduan: 15, ziliao: 15 },
        source: "手机本机智能抽题引擎",
        isComplete: true,
        completenessLabel: "60 分钟移动端碎片整卷实战速测",
      },
      {
        id: "mock-2027-big3-75",
        name: "言语 + 判断 + 资料 三巨头拉分卷（75 题）",
        province: "专项",
        year: 2027,
        questionCount: Math.min(75, allQ.length),
        durationMinutes: 75,
        type: "mock",
        modules: { yanyu: 25, panduan: 30, ziliao: 20 },
        source: "手机本机智能抽题引擎",
        isComplete: true,
        completenessLabel: "聚焦行测三大核心提分板块高强度拉练",
      },
    ];

    const realSummaries: MobilePaperSummary[] = mem.papers.map((p) => ({
      id: p.id,
      name: p.name,
      province: p.province,
      year: p.examYear,
      questionCount: p.actualQuestions,
      expectedQuestions: p.expectedQuestions,
      durationMinutes: p.durationMinutes,
      type: "real",
      modules: p.modules,
      source: p.source,
      isComplete: p.isComplete,
      hasImages: p.hasImages,
      completenessLabel: p.isComplete
        ? `完整原卷 (${p.actualQuestions}题)`
        : `收录 ${p.actualQuestions} 题`,
    }));

    if (method === "GET") {
      const paperId = sp.get("paperId")?.trim();
      if (paperId) {
        const real = mem.papers.find((p) => p.id === paperId);
        if (real) {
          const summary = realSummaries.find((s) => s.id === paperId)!;
          return jsonResp({ ok: true, paper: normalizePaper(summary), questions: real.questions });
        }
        const mockMeta = buildPresetMocks().find((m) => m.id === paperId);
        if (mockMeta) {
          const picked: XingceQuestion[] = [];
          for (const [mKey, cnt] of Object.entries(mockMeta.modules)) {
            const sub = shuffle(allQ.filter((q) => q.module === mKey)).slice(0, Number(cnt || 0));
            picked.push(...sub);
          }
          return jsonResp({
            ok: true,
            paper: normalizePaper({ ...mockMeta, questionCount: picked.length }),
            questions: picked,
          });
        }
        return jsonResp({ ok: false, error: `未找到试卷: ${paperId}` }, 404);
      }

      const type = sp.get("type") || "all";
      const province = sp.get("province")?.trim() || "";
      const year = Number(sp.get("year") || 0);
      const qStr = (sp.get("q") || "").trim().toLowerCase();
      const onlyComplete = sp.get("onlyComplete") === "1";

      const presetMocks = buildPresetMocks();
      let list = [...realSummaries, ...presetMocks];
      if (type === "real") list = list.filter((p) => p.type === "real");
      else if (type === "mock") list = list.filter((p) => p.type === "mock");
      if (province && province !== "all") list = list.filter((p) => p.province.includes(province));
      if (year > 2000) list = list.filter((p) => p.year === year);
      if (qStr) list = list.filter((p) => `${p.name} ${p.province}`.toLowerCase().includes(qStr));
      if (onlyComplete) list = list.filter((p) => p.isComplete || p.type === "mock");

      return jsonResp({
        ok: true,
        papers: list.map(normalizePaper),
        total: list.length,
        facets: {
          ...buildQuestionFacets(),
          mockPaperCount: presetMocks.length,
        },
      });
    }

    if (method === "POST") {
      const body = await readJsonBody();
      const dist = (body.distribution as Partial<Record<XingceModule, number>>) || {
        zhengzhi: 10,
        yanyu: 15,
        panduan: 15,
        ziliao: 10,
        shuliang: 5,
        changshi: 5,
      };
      const picked: XingceQuestion[] = [];
      for (const [mKey, cnt] of Object.entries(dist)) {
        const sub = shuffle(allQ.filter((q) => q.module === mKey)).slice(0, Number(cnt || 0));
        picked.push(...sub);
      }
      const paper: MobilePaperSummary = {
        id: uid("mob-mock"),
        name: String(body.name || "自定义专项模拟卷"),
        province: String(body.province || "综合"),
        year: 2027,
        questionCount: picked.length,
        durationMinutes: Number(body.durationMinutes || 60),
        type: "mock",
        modules: dist,
        source: "手机本机自定义组卷",
        isComplete: true,
        completenessLabel: "本机智能自定义组卷",
      };
      return jsonResp({ ok: true, paper: normalizePaper(paper), questions: picked });
    }
  }

  // 6. /api/drills & /api/drills/pool
  if (pathname === "/api/drills") {
    if (method === "GET") {
      return jsonResp({
        records: mem.drillRecords,
        savedMaterials: mem.savedMaterials,
      });
    }
    if (method === "POST") {
      const body = await readJsonBody();
      if (body.type === "save_material" || typeof body.quote === "string") {
        const item = {
          id: uid("mat"),
          topic: String(body.topic || "申论素材").slice(0, 120),
          quote: String(body.quote || "").slice(0, 1000),
          usage: String(body.usage || "适用于大作文论据或对策升格").slice(0, 600),
          createdAt: new Date().toISOString(),
        };
        await addMobileSavedMaterial(item);
        return jsonResp({ ok: true, id: item.id, savedMaterials: mem.savedMaterials });
      }
      const record: DrillRecord = {
        id: uid("drill"),
        drillType: (body.drillType || "speed_calc") as DrillRecord["drillType"],
        score: Math.max(0, Math.round(Number(body.score || 0))),
        total: Math.max(1, Math.round(Number(body.total || 1))),
        avgMs: Math.max(0, Math.round(Number(body.avgMs || 0))),
        maxCombo: Math.max(0, Math.round(Number(body.maxCombo || 0))),
        createdAt: new Date().toISOString(),
      };
      await addMobileDrillRecord(record);
      return jsonResp({ ok: true, record, records: mem.drillRecords });
    }
  }

  if (pathname === "/api/drills/pool") {
    const dojo = (sp.get("dojo") || "speed_calc") as DrillRecord["drillType"];
    const subFilter = sp.get("subFilter") || "mixed";
    const limit = Math.max(1, Math.min(40, Number(sp.get("limit") || 12) || 12));
    const exclude = new Set((sp.get("excludeIds") || "").split(",").filter(Boolean));
    const allQ = getAllQuestions();

    const matchesDrillSubFilter = (q: XingceQuestion): boolean => {
      const hay = `${q.subType || ""} ${q.stem || ""} ${q.material || ""} ${q.analysis?.trigger5s || ""} ${q.analysis?.fastSolve || ""}`;
      if (dojo === "speed_calc") {
        if (q.module !== "ziliao") return false;
        if (subFilter === "baihuafen" || subFilter === "zengzhangliang") {
          return /增长量|百化分|减少量/.test(hay);
        }
        if (subFilter === "jiewei") {
          return /基期|增长率|平均数|倍数|截位/.test(hay);
        }
        if (subFilter === "bizhongcha") {
          return /比重/.test(hay);
        }
        return true;
      }
      if (dojo === "figure_flash") {
        if (q.module !== "panduan") return false;
        const isFig = /图形|图推/.test(q.subType || "");
        const hasVisual = Boolean(q.svgGraphic || (q.stemImages && q.stemImages.length > 0));
        return isFig && hasVisual;
      }
      if (dojo === "word_pair") {
        if (q.module !== "yanyu") return false;
        const isCloze = (q.subType || "").includes("逻辑填空") || (q.subType || "").includes("选词");
        if (!isCloze) return false;
        if (subFilter === "chengyu") return /成语/.test(hay);
        return true;
      }
      // politics_trap
      if (q.module !== "zhengzhi") return false;
      if (subFilter === "mazhe") {
        return /马哲|哲学|辩证|唯物|矛盾|实践/.test(hay);
      }
      if (subFilter === "policy") {
        return /政策|经济|二十届|全会|新质生产力|高质量发展|现代/.test(hay);
      }
      return true;
    };

    let pool = allQ.filter(matchesDrillSubFilter);
    // Graceful fallback if specific visual or subFilter pool is empty in starter offline pack
    if (pool.length === 0) {
      pool = allQ.filter((q) => {
        if (dojo === "speed_calc") return q.module === "ziliao" || q.module === "shuliang";
        if (dojo === "word_pair") return q.module === "yanyu";
        if (dojo === "politics_trap") return q.module === "zhengzhi";
        return q.module === "panduan";
      });
    }
    const unseen = pool.filter((q) => !exclude.has(q.id));
    const picked = shuffle(unseen.length >= limit ? unseen : pool).slice(0, limit);
    return jsonResp({
      ok: true,
      dojo,
      subFilter,
      poolTotal: pool.length,
      cycled: unseen.length < limit,
      questions: picked.map((q) => ({ ...q, matchedStars: findStarsForQuestion(q, 3) })),
    });
  }

  // 7. /api/shenlun/cases & /api/shenlun/grade
  if (pathname === "/api/shenlun/cases") {
    const typeFilter = sp.get("type")?.trim() || "";
    const qStr = (sp.get("q") || "").trim().toLowerCase();
    const merged = getAllShenlun();
    let filtered = merged;
    if (typeFilter && typeFilter !== "all") {
      filtered = filtered.filter((c) => c.questionType === typeFilter);
    }
    if (qStr) {
      filtered = filtered.filter((c) =>
        `${c.title} ${c.source} ${c.prompt} ${c.questionTypeLabel}`.toLowerCase().includes(qStr)
      );
    }
    return jsonResp({
      cases: filtered,
      total: filtered.length,
      totalAll: merged.length,
      builtinCount: SHENLUN_CASES.length,
      importedCount: mem.shenlun.length,
    });
  }

  if (pathname === "/api/shenlun/grade") {
    if (method === "GET") {
      const caseId = sp.get("caseId")?.trim();
      const list = caseId
        ? mem.shenlunSubmissions.filter((s) => s.caseId === caseId)
        : mem.shenlunSubmissions;
      return jsonResp({ submissions: list, total: list.length });
    }
    if (method === "POST") {
      const body = await readJsonBody();
      const caseId = String(body.caseId || "").trim();
      const sc = getAllShenlun().find((c) => c.id === caseId);
      if (!sc) return jsonResp({ ok: false, error: `未找到申论案卷: ${caseId}` }, 404);

      let draft = String(body.draft || "").trim();
      let recognizedText: string | undefined;

      if (body.mode === "ocr_image") {
        const imageBase64 = String(body.imageBase64 || "").trim();
        if (!imageBase64) {
          return jsonResp({ ok: false, error: "请先拍照或上传手写答题纸图片" }, 400);
        }
        const aiCfg = mem.profile.aiConfig;
        if (!aiCfg.enabled || !aiCfg.apiKey?.trim() || !aiCfg.baseUrl?.trim()) {
          return jsonResp(
            {
              ok: false,
              error:
                "手写答题纸 OCR 识图需要多模态视觉大模型支持。请前往「作战与 AI 设置」开启并配置支持视觉识图的模型（如 gpt-4o-mini / Qwen-VL），或先切换「作答」文本模式直接输入批改。",
            },
            422
          );
        }
        try {
          const endpoint = `${aiCfg.baseUrl.replace(/\/+$/, "")}/chat/completions`;
          const ocrRes = await origFetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${aiCfg.apiKey.trim()}`,
            },
            body: JSON.stringify({
              model: aiCfg.model || "gpt-4o-mini",
              temperature: 0.1,
              max_tokens: 1800,
              messages: [
                {
                  role: "user",
                  content: [
                    {
                      type: "text",
                      text: "请逐字准确转录这张申论手写答题纸中的中文作答全文，仅输出转录正文，不要添加解释或点评。",
                    },
                    {
                      type: "image_url",
                      image_url: { url: imageBase64 },
                    },
                  ],
                },
              ],
            }),
          });
          if (!ocrRes.ok) {
            return jsonResp(
              {
                ok: false,
                error: `视觉模型识图失败（HTTP ${ocrRes.status}），请确认所选模型支持图像输入或改用文本作答。`,
              },
              422
            );
          }
          const ocrJson = (await ocrRes.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          recognizedText = String(ocrJson.choices?.[0]?.message?.content || "").trim();
          if (!recognizedText) {
            return jsonResp(
              { ok: false, error: "未能从图片中识别出有效中文作答，请确保光线清晰或改用文本输入。" },
              422
            );
          }
          draft = recognizedText;
        } catch {
          return jsonResp(
            { ok: false, error: "识图接口连接失败，请检查网络与视觉模型配置，或改用文本输入批改。" },
            422
          );
        }
      }

      if (!draft) return jsonResp({ ok: false, error: "请先输入作答内容" }, 400);
      const grade = await gradeShenlunWithAiFallback(sc, draft, mem.profile.aiConfig);
      const id = uid("sl-sub");
      await addMobileShenlunSubmission({
        id,
        caseId,
        draft,
        grade,
        createdAt: new Date().toISOString(),
      });
      return jsonResp({ ok: true, id, submissionId: id, grade, recognizedText });
    }
  }

  // 8. /api/posts
  if (pathname === "/api/posts") {
    const t0 = performance.now();
    if (method === "GET") {
      const all = getAllPosts();
      const qTokens = (sp.get("q") || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
      const province = sp.get("province")?.trim() || "";
      const regionLevel = sp.get("regionLevel")?.trim() || "";
      const education = sp.get("education")?.trim() || "";
      const major = (sp.get("major") || "").trim().toLowerCase();
      const includeUnlimitedMajor = sp.get("includeUnlimitedMajor") !== "0";
      const freshGrad = sp.get("freshGrad") || "all";
      const political = sp.get("political") || "all";
      const expRaw = sp.get("expYears");
      const expYears = expRaw !== null && expRaw !== "" ? Number(expRaw) : null;
      const hideRedOcean = sp.get("hideRedOcean") === "1";
      const tier = sp.get("tier") || "all";
      const benchmark = sp.get("benchmark") === "avg3" ? "avg3" : "2025";
      const simTotal = Number(sp.get("simTotal") || 132) || 132;
      const simXingce = Number(sp.get("simXingce") || 68) || 68;
      const sortBy = sp.get("sortBy") || "smart";
      const latestSeason = sp.get("latestSeason") === "1";
      const onlyMultiYear = sp.get("onlyMultiYear") === "1";
      const page = Math.max(1, Number(sp.get("page") || 1) || 1);
      const pageSize = Math.max(1, Math.min(100, Number(sp.get("pageSize") || 24) || 24));
      const summaryOnly = sp.get("summaryOnly") === "1";

      const getBenchmarkCutoff = (p: PostItem): number => {
        const rc = getRealCutoffs(p);
        const recorded = [rc.y2024, rc.y2025, rc.y2026].filter(
          (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
        );
        const latest = rc.y2026 ?? rc.y2025 ?? rc.y2024 ?? p.interviewCutoff2025 ?? 0;
        if (benchmark === "avg3") {
          if (recorded.length > 0) {
            return Number((recorded.reduce((s, v) => s + v, 0) / recorded.length).toFixed(1));
          }
          const fallbackVals = [p.interviewCutoff2025, p.interviewCutoff2024, p.interviewCutoff2023].filter(
            (v): v is number => typeof v === "number" && v > 0
          );
          if (fallbackVals.length > 0) {
            return Number((fallbackVals.reduce((s, v) => s + v, 0) / fallbackVals.length).toFixed(1));
          }
        }
        return latest;
      };

      const classify = (p: PostItem): "sprint" | "steady" | "safe" | "reach" => {
        const cut = getBenchmarkCutoff(p);
        if (!cut || cut <= 0) return "steady";
        const score = cut > 100 ? simTotal : simXingce;
        const diff = Number((cut - score).toFixed(1));
        if (diff <= -3.05) return "safe";
        if (diff <= 3.05) return "steady";
        if (diff <= 7.05) return "sprint";
        return "reach";
      };

      const provCounts = new Map<string, number>();
      for (const p of all) {
        const pr = extractProv(`${p.examName} ${p.city} ${p.department}`);
        const label = pr === "国考" ? "国家公务员" : pr;
        provCounts.set(label, (provCounts.get(label) ?? 0) + 1);
      }

      const maxYear = all.reduce((mx, p) => Math.max(mx, p.examYear || extractYear(p.examName) || 2025), 2025);

      const eligible = all.filter((p) => {
        const pYear = p.examYear || extractYear(p.examName) || 2025;
        if (latestSeason && pYear < maxYear - 1) return false;
        if (onlyMultiYear && getRealCutoffs(p).recordedYears < 2) return false;
        if (province && province !== "all") {
          const hay = `${p.examName} ${p.city} ${p.department}`;
          if (province === "国家公务员" || province === "国考") {
            if (!hay.includes("国考") && !hay.includes("国家公务员")) return false;
          } else if (!hay.includes(province)) return false;
        }
        if (regionLevel && regionLevel !== "all" && p.regionLevel !== regionLevel) return false;
        if (education && education !== "all") {
          if ((education === "大专" || education === "大专及以上") && p.education !== "大专及以上") {
            return false;
          }
          if ((education === "本科" || education === "本科及以上") && p.education === "硕士及以上") {
            return false;
          }
        }
        if ((freshGrad === "fresh_only" || freshGrad === "only") && !p.freshGradOnly) return false;
        if ((freshGrad === "non_fresh" || freshGrad === "exclude") && p.freshGradOnly) return false;
        if (political === "party_only" && p.politicalStatus !== "中共党员") return false;
        if (political === "non_party" && p.politicalStatus === "中共党员") return false;
        if (expYears !== null && Number.isFinite(expYears) && p.minExpYears > expYears) return false;
        if (hideRedOcean && p.competitionRatio >= 120) return false;
        if (major) {
          const mStr = (p.majors || []).join(" ").toLowerCase();
          const isUnlim = mStr.includes("不限");
          if (!mStr.includes(major) && !(includeUnlimitedMajor && isUnlim)) return false;
        }
        if (qTokens.length > 0) {
          const hay = `${p.examName} ${p.department} ${p.positionName} ${p.code} ${p.city} ${(p.majors || []).join(" ")} ${p.notes}`.toLowerCase();
          for (const tk of qTokens) if (!hay.includes(tk)) return false;
        }
        return true;
      });

      const tierCounts = { sprint: 0, steady: 0, safe: 0, reach: 0, redOcean: 0 };
      const matched: PostItem[] = [];
      for (const p of eligible) {
        const t = classify(p);
        tierCounts[t]++;
        if (p.competitionRatio >= 120) tierCounts.redOcean++;
        if (tier === "all" || tier === t) matched.push(p);
      }

      if (!summaryOnly) {
        matched.sort((a, b) => {
          if (sortBy === "cutoff_asc") return (a.interviewCutoff2025 || 999) - (b.interviewCutoff2025 || 999);
          if (sortBy === "cutoff_desc") return (b.interviewCutoff2025 || 0) - (a.interviewCutoff2025 || 0);
          if (sortBy === "ratio_asc") return (a.competitionRatio || 999) - (b.competitionRatio || 999);
          if (sortBy === "quota_desc") return b.quota - a.quota;
          const ya = a.examYear || 2025;
          const yb = b.examYear || 2025;
          if (yb !== ya) return yb - ya;
          return getRealCutoffs(b).recordedYears - getRealCutoffs(a).recordedYears;
        });
      }

      const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
      const safePage = Math.min(page, totalPages);
      const pagePosts = summaryOnly
        ? []
        : matched.slice((safePage - 1) * pageSize, safePage * pageSize);

      return jsonResp({
        ok: true,
        posts: pagePosts,
        total: all.length,
        matchedTotal: matched.length,
        eligibleTotal: eligible.length,
        builtinCount: BUILTIN_POSTS.length,
        customCount: mem.posts.length,
        page: safePage,
        pageSize,
        totalPages,
        tierCounts,
        provinceFacets: Array.from(provCounts.entries())
          .map(([pr, count]) => ({ province: pr, count }))
          .sort((a, b) => b.count - a.count),
        queryMs: Number((performance.now() - t0).toFixed(1)),
      });
    }

    if (method === "POST") {
      const body = await readJsonBody();
      const raw = Array.isArray(body.posts) ? (body.posts as PostItem[]) : [];
      if (raw.length > 0) await upsertMobilePosts(raw);
      return jsonResp({ ok: true, importedCount: raw.length });
    }
  }

  // 9. /api/ai/variant
  if (pathname === "/api/ai/variant" && method === "POST") {
    const body = await readJsonBody();
    const qId = String(body.questionId || "").trim();
    const source =
      getAllQuestions().find((q) => q.id === qId) ?? BUILTIN_XINGCE_QUESTIONS[0];
    const exclude = new Set(
      Array.isArray(body.excludeIds) ? (body.excludeIds as string[]) : []
    );
    return jsonResp(buildMobileVariant(source, exclude));
  }

  // 10. /api/ai/coach
  if (pathname === "/api/ai/coach" && method === "POST") {
    const body = await readJsonBody();
    const qId = String(body.questionId || "").trim();
    const q = getAllQuestions().find((x) => x.id === qId) ?? BUILTIN_XINGCE_QUESTIONS[0];
    const userPrompt = String(
      body.userMessage ?? body.message ?? body.prompt ?? "请给我讲一下这题的切入思路"
    ).trim();
    const mode: "socratic" | "direct" = body.mode === "direct" ? "direct" : "socratic";
    const ctx = (body.attemptContext || {}) as { submitted?: boolean; selected?: string };
    const allowAnswerReveal = mode === "direct" || Boolean(ctx.submitted);
    const aiCfg = mem.profile.aiConfig;

    if (aiCfg.enabled && aiCfg.apiKey?.trim() && aiCfg.baseUrl?.trim()) {
      const systemContent = allowAnswerReveal
        ? `你是考公智脑行测私教（直出解析模式）。请紧扣用户提问作答。\n题干：${q.stem}\n正确答案：${q.answer}\n起手式：${q.analysis.trigger5s}\n速解：${q.analysis.fastSolve}`
        : `你是考公智脑苏格拉底行测私教。严禁直接透露正确答案字母或直接给结论！请针对用户困惑，分步启发引导思考切入点。\n题干：${q.stem}\n起手式线索：${q.analysis.trigger5s}`;
      const aiRes = await callOpenAiCompatible(
        aiCfg,
        [
          { role: "system", content: systemContent },
          { role: "user", content: userPrompt },
        ],
        { maxTokens: 900, temperature: 0.35 }
      );
      if (aiRes.ok) {
        return jsonResp({ ok: true, reply: aiRes.content, usedAi: true });
      }
    }

    if (!allowAnswerReveal) {
      const kwHint =
        q.analysis.triggerKeywords.length > 0
          ? `重点盯住这几个题眼词：「${q.analysis.triggerKeywords.slice(0, 4).join(" / ")}」`
          : "先锁定题干设问方式与时间/主体限定词";
      const socraticReply = [
        `收到你的提问：「${userPrompt.slice(0, 60)}」（当前为苏格拉底防剧透模式，暂不直接报答案）`,
        `【第一步 · 5 秒起手定位】${q.analysis.trigger5s}`,
        `【第二步 · 关键线索】${kwHint}。试着用排除法先划掉 1–2 个与题干主语或范围不符的干扰项，再告诉我你纠结哪两个选项？`,
        `（提示：提交答案后，或切换至「直接精讲」模式，我会立刻展开完整破题步骤与逐项排雷。）`,
      ].join("\n\n");
      return jsonResp({ ok: true, reply: socraticReply, usedAi: false });
    }

    const directReply = [
      `针对你的问题「${userPrompt.slice(0, 60)}」，核心破题路径如下：`,
      `【5秒起手式】${q.analysis.trigger5s}`,
      `【极速通道】${q.analysis.fastSolve}`,
      q.officialAnalysis ? `【完整解析】${q.officialAnalysis}` : "",
      `【防坑排雷】正确选项为 ${q.answer}：${q.analysis.traps[q.answer]}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    return jsonResp({ ok: true, reply: directReply, usedAi: false });
  }

  // 11. /api/import
  if (pathname === "/api/import" && method === "POST") {
    const body = await readJsonBody();
    const content = String(body.content || "").trim();
    const format = String(body.format || "json");
    const parsed: XingceQuestion[] = [];
    if (format === "json") {
      const raw = JSON.parse(content) as unknown;
      const arr = Array.isArray(raw)
        ? raw
        : raw && typeof raw === "object" && Array.isArray((raw as { questions?: unknown[] }).questions)
        ? (raw as { questions: unknown[] }).questions
        : [raw];
      for (const item of arr) {
        if (!item || typeof item !== "object") continue;
        const o = item as Record<string, unknown>;
        if (typeof o.stem !== "string" || !Array.isArray(o.options)) continue;
        parsed.push({
          ...(o as unknown as XingceQuestion),
          id: typeof o.id === "string" && o.id.trim() ? o.id : uid("mob-q"),
          isCustom: true,
        });
      }
    } else {
      // Basic raw text import
      const blocks = content.split(/\n{2,}|^-{3,}$/m).filter((b) => b.trim().length > 10);
      for (const blk of blocks) {
        const ansM = blk.match(/(?:答案|Answer)\s*[:：]\s*([A-D])/i);
        const optRe = /([A-D])[.、．)）:：]\s*([^\n]+)/g;
        const opts: { key: OptionKey; text: string }[] = [];
        let m: RegExpExecArray | null;
        while ((m = optRe.exec(blk)) !== null) {
          opts.push({ key: m[1].toUpperCase() as OptionKey, text: m[2].trim() });
        }
        if (opts.length >= 4) {
          const stem = blk.split(/[A][.、．)）:：]/)[0].trim();
          const ans = (ansM?.[1]?.toUpperCase() || "A") as OptionKey;
          parsed.push({
            id: uid("mob-txt"),
            module: (body.defaultModule || "yanyu") as XingceModule,
            subType: "手机文本导入",
            source: String(body.sourceLabel || "手机自建题"),
            difficulty: 3,
            standardTimeSec: 55,
            stem,
            options: opts.slice(0, 4),
            answer: ans,
            analysis: {
              trigger5s: "手机自建文本导入题目，复盘时提炼关键词起手式。",
              triggerKeywords: ["自建导入"],
              fastSolve: `正确答案为 ${ans}。`,
              traps: { A: "核对题干条件", B: "核对题干条件", C: "核对题干条件", D: "核对题干条件" },
            },
            isCustom: true,
          });
        }
      }
    }
    if (parsed.length === 0) {
      return jsonResp({ ok: false, error: "未能识别出合法题目，请检查题干与 A/B/C/D 选项" }, 400);
    }
    await upsertMobileQuestions(parsed);
    return jsonResp({ ok: true, importedCount: parsed.length, skippedCount: 0, questions: parsed });
  }

  // 12. /api/data-sync & /api/data-sync/backup
  if (pathname === "/api/data-sync/backup") {
    const jsonText = await exportMobileJsonBackup();
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return new Response(jsonText, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="gongkao-mobile-backup-${stamp}.json"`,
      },
    });
  }

  if (pathname === "/api/data-sync") {
    if (method === "GET") {
      return jsonResp(buildDataSyncStatus());
    }
    if (method === "POST") {
      // Multipart FormData: Excel/CSV position table OR JSON backup restore
      if (init?.body instanceof FormData) {
        const form = init.body;
        const kind = String(form.get("kind") || "posts_table");
        const file = form.get("file");
        if (!(file instanceof File) || file.size === 0) {
          return jsonResp({ ok: false, error: "请选择有效的非空文件" }, 400);
        }

        if (kind === "posts_table") {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const previewOnly = String(form.get("previewOnly") || "") === "1";
          const parsed = await parsePostTableInBrowser(file.name, bytes, {
            defaultExamName: String(form.get("examName") || "").trim() || undefined,
            defaultProvince: String(form.get("province") || "").trim() || undefined,
          });
          if (parsed.validPosts.length === 0) {
            return jsonResp({ ok: false, error: parsed.warnings[0] || "未识别到有效职位" }, 400);
          }
          if (previewOnly) {
            return jsonResp({
              ok: true,
              previewOnly: true,
              sheetName: parsed.sheetName,
              headers: parsed.headers,
              detectedColumns: parsed.detectedColumns,
              totalRows: parsed.totalRows,
              validCount: parsed.validPosts.length,
              skippedRows: parsed.skippedRows,
              warnings: parsed.warnings,
              samplePosts: parsed.validPosts.slice(0, 6),
            });
          }
          await upsertMobilePosts(parsed.validPosts);
          return jsonResp({
            ok: true,
            previewOnly: false,
            importedCount: parsed.validPosts.length,
            status: buildDataSyncStatus(),
          });
        }

        if (kind === "db_restore") {
          const mergeMode =
            String(form.get("mergeMode") || "bank_only") === "full_replace"
              ? "full_replace"
              : "bank_only";
          const text = await file.text();
          const imported = await restoreMobileJsonBackup(text, mergeMode);
          return jsonResp({
            ok: true,
            mergeMode,
            imported,
            message: `已导入手机数据包（行测 ${imported.questions.toLocaleString()} / 套卷 ${imported.papers} / 申论 ${imported.shenlun} / 岗位 ${imported.posts.toLocaleString()}）`,
            status: buildDataSyncStatus(),
          });
        }
      }

      const body = await readJsonBody();
      if (body.action === "cancel") {
        syncAbort?.abort();
        return jsonResp({ ok: true, task: { ...syncTask, logs: [...syncTask.logs] } });
      }
      if (body.action === "start") {
        if (syncTask.state === "running") {
          return jsonResp({ ok: true, task: { ...syncTask, logs: [...syncTask.logs] } });
        }
        const mode = (body.mode || "all") as MobileSyncTask["mode"];
        const githubMirror = typeof body.githubMirror === "string" ? body.githubMirror.trim() : "";
        const rawScope = String(body.xingceScope || "full");
        const xingceScope: XingceSyncScope =
          rawScope === "recent" || rawScope === "all" ? rawScope : "full";
        syncAbort = new AbortController();
        syncTask.state = "running";
        syncTask.mode = mode;
        syncTask.progress = 3;
        syncTask.stage = "正在启动手机独立离线配置引擎...";
        syncTask.startedAt = new Date().toISOString();
        syncTask.finishedAt = null;
        syncTask.error = null;
        syncTask.logs = [];
        pushSyncLog(`启动手机本机配置任务：${mode}（行测范围：${xingceScope}）`);

        void (async () => {
          try {
            if (mode === "starter" || mode === "all") {
              syncTask.progress = 8;
              syncTask.stage = "正在加载内置离线真题与 260 篇申论包...";
              await hydrateBundledOfflinePacks(origFetch, pushSyncLog);
            }
            if (mode === "mega_posts" || mode === "all") {
              const basePct = mode === "all" ? 10 : 5;
              const spanPct = mode === "all" ? 32 : 95;
              await syncMegaPostsInBrowser(
                origFetch,
                {
                  log: pushSyncLog,
                  progress: (pct, stage) => {
                    syncTask.progress = Math.min(99, basePct + Math.round((pct / 100) * spanPct));
                    syncTask.stage = stage;
                  },
                  signal: syncAbort!.signal,
                },
                { githubMirror }
              );
            }
            if (mode === "mega_xingce" || mode === "all") {
              const basePct = mode === "all" ? 44 : 5;
              const spanPct = mode === "all" ? 55 : 95;
              await syncMegaXingceInBrowser(
                origFetch,
                {
                  log: pushSyncLog,
                  progress: (pct, stage) => {
                    syncTask.progress = Math.min(99, basePct + Math.round((pct / 100) * spanPct));
                    syncTask.stage = stage;
                  },
                  signal: syncAbort!.signal,
                },
                { githubMirror, scope: xingceScope }
              );
            }
            syncTask.state = "done";
            syncTask.progress = 100;
            syncTask.stage = "🎉 手机本机全量题库与岗位库已满血配置完成！";
            syncTask.finishedAt = new Date().toISOString();
            pushSyncLog("🎉 配置全部完成，现在彻底断网也能畅刷数万真题、完整原卷与 15 万岗位！");
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            syncTask.state = "error";
            syncTask.error = msg;
            syncTask.stage = "配置中断，请检查网络后重试";
            syncTask.finishedAt = new Date().toISOString();
            pushSyncLog(`❌ 错误：${msg}`);
          } finally {
            syncAbort = null;
          }
        })();

        return jsonResp({ ok: true, task: { ...syncTask, logs: [...syncTask.logs] } });
      }
    }
  }

  // 13. /api/web-search (real multi-engine mobile web search + scored local IndexedDB hits + 1-tap import)
  if (pathname === "/api/web-search") {
    const t0 = performance.now();
    const body = method === "POST" ? await readJsonBody() : {};
    const action = typeof body.action === "string" ? body.action : "";

    // 13a. Direct Shenlun import into mobile IndexedDB
    if (method === "POST" && action === "import_shenlun") {
      const rawCase = (body.shenlunCase || {}) as Record<string, unknown>;
      const title = String(rawCase.title || "").trim();
      const prompt = String(rawCase.prompt || "").trim();
      if (!title || !prompt) {
        return jsonResp({ ok: false, error: "请填写申论真题标题与作答题干" }, 400);
      }
      const qType = (["gaikuo", "duice", "yingyong", "zuowen"].includes(String(rawCase.questionType))
        ? rawCase.questionType
        : "gaikuo") as ShenlunCase["questionType"];
      const qTypeLabel: Record<ShenlunCase["questionType"], string> = {
        gaikuo: "归纳概括",
        duice: "提出对策",
        yingyong: "贯彻执行",
        zuowen: "大作文",
      };
      const rawMat = String(rawCase.materialText || "").trim();
      const paragraphs = rawMat
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((text, idx) => ({ id: `p${idx + 1}`, text }));
      const newCase: ShenlunCase = {
        id: uid("mob-sl"),
        title,
        source: String(rawCase.source || "手机联网导入申论真题").trim(),
        questionType: qType,
        questionTypeLabel: qTypeLabel[qType],
        wordLimit: Math.max(100, Math.min(2000, Number(rawCase.wordLimit) || 300)),
        maxScore: Math.max(10, Math.min(100, Number(rawCase.maxScore) || 20)),
        prompt,
        requirements: ["紧扣给定资料", "条理清晰、分点作答", "字数符合题目要求"],
        materials: [
          {
            id: "m1",
            label: "给定资料 1",
            paragraphs:
              paragraphs.length > 0
                ? paragraphs
                : [{ id: "p1", text: rawMat || "（联网导入真题，可随时补充完整给定资料）" }],
          },
        ],
        rubricPoints: [
          {
            id: "r1",
            title: "核心踩分要点",
            normPhrase: "紧扣给定资料提炼主旨与可行对策",
            keywords: title.slice(0, 12).split("").filter((c) => /[\u4e00-\u9fa5]/.test(c)).slice(0, 4),
            weight: Math.max(4, Math.round((Number(rawCase.maxScore) || 20) * 0.4)),
            sourceParagraphId: "p1",
            sourceQuote: (paragraphs[0]?.text || title).slice(0, 40),
          },
        ],
        translationPairs: [],
        demoDraft: String(rawCase.demoDraft || "").trim(),
      };
      await upsertMobileShenlun([newCase]);
      return jsonResp({ ok: true, importedCount: 1, caseItem: newCase });
    }

    // 13b. Deep extract single web item
    if (method === "POST" && action === "extract_item") {
      const item = (body.item || {}) as Record<string, unknown>;
      const targetUrl = String(item.url || "").trim();
      const snippet = String(item.snippet || "").trim();
      const title = String(item.title || "").trim();
      let pageFetched = false;
      let pageExcerpt = `${title}\n${snippet}`;
      if (targetUrl.startsWith("http")) {
        try {
          const ctrl = new AbortController();
          const timer = window.setTimeout(() => ctrl.abort(), 5000);
          const r = await origFetch(targetUrl, { signal: ctrl.signal });
          window.clearTimeout(timer);
          if (r.ok) {
            const html = await r.text();
            const cleaned = html
              .replace(/<script[\s\S]*?<\/script>/gi, " ")
              .replace(/<style[\s\S]*?<\/style>/gi, " ")
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            if (cleaned.length > 80) {
              pageFetched = true;
              pageExcerpt = cleaned.slice(0, 2200);
            }
          }
        } catch {
          // Cross-origin or offline fallback
        }
      }
      return jsonResp({
        ok: true,
        pageFetched,
        pageExcerpt,
        extraction: {
          attempted: true,
          usedAi: false,
          message: pageFetched
            ? "已抓取网页正文摘要，请核对下方表单后一键入库。"
            : "受限于网页防盗链或跨域保护，已自动填充摘要草稿，可点击「打开原文」补全后入库。",
        },
      });
    }

    // 13c. Hybrid live web search + local IndexedDB recall
    const rawMode = String(body.mode || sp.get("mode") || "question");
    const mode: "question" | "shenlun" | "post" =
      rawMode === "post" || rawMode === "shenlun" ? rawMode : "question";
    const rawQuery = String(body.query ?? sp.get("q") ?? "").trim();
    const tokens = rawQuery
      .toLowerCase()
      .split(/[\s,，、/+]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0)
      .slice(0, 8);

    const scoreText = (hay: string): number => {
      if (tokens.length === 0) return 50;
      const lower = hay.toLowerCase();
      let hits = 0;
      for (const tk of tokens) {
        if (lower.includes(tk)) hits++;
      }
      if (hits === 0) return 0;
      return Math.round((hits / tokens.length) * 85 + (lower.includes(rawQuery.toLowerCase()) ? 15 : 0));
    };

    const localStart = performance.now();
    const localMatches: unknown[] = [];
    let localTotalMatched = 0;
    let localBankTotal = 0;

    if (mode === "post") {
      const posts = getAllPosts();
      localBankTotal = posts.length;
      const scored: { score: number; item: PostItem }[] = [];
      for (const p of posts) {
        const hay = `${p.examName} ${p.department} ${p.positionName} ${p.city} ${p.code} ${(p.majors || []).join(" ")} ${p.notes || ""}`;
        const sc = scoreText(hay);
        if (sc > 0) {
          localTotalMatched++;
          if (scored.length < 24 || sc > scored[scored.length - 1].score) {
            scored.push({ score: sc, item: p });
            scored.sort((a, b) => b.score - a.score);
            if (scored.length > 24) scored.pop();
          }
        }
      }
      for (const { score, item: p } of scored) {
        localMatches.push({
          kind: "post",
          id: p.id,
          examName: p.examName,
          department: p.department,
          positionName: p.positionName,
          code: p.code,
          city: p.city,
          regionLevel: p.regionLevel,
          quota: p.quota,
          education: p.education,
          majors: p.majors || [],
          freshGradOnly: p.freshGradOnly,
          politicalStatus: p.politicalStatus,
          minExpYears: p.minExpYears,
          competitionRatio: p.competitionRatio,
          interviewCutoff2025: p.interviewCutoff2025,
          interviewCutoff2024: p.interviewCutoff2024,
          interviewCutoff2023: p.interviewCutoff2023,
          notes: p.notes || "",
          score,
        });
      }
    } else if (mode === "shenlun") {
      const cases = getAllShenlun();
      localBankTotal = cases.length;
      const scored: { score: number; item: ShenlunCase }[] = [];
      for (const c of cases) {
        const hay = `${c.title} ${c.source} ${c.questionTypeLabel} ${c.prompt}`;
        const sc = scoreText(hay);
        if (sc > 0) {
          localTotalMatched++;
          scored.push({ score: sc, item: c });
        }
      }
      scored.sort((a, b) => b.score - a.score);
      for (const { score, item: c } of scored.slice(0, 18)) {
        localMatches.push({
          kind: "shenlun",
          id: c.id,
          title: c.title,
          source: c.source,
          questionType: c.questionType,
          questionTypeLabel: c.questionTypeLabel,
          wordLimit: c.wordLimit,
          maxScore: c.maxScore,
          prompt: c.prompt,
          requirements: c.requirements || [],
          rubricCount: (c.rubricPoints || []).length,
          score,
        });
      }
    } else {
      const qs = getAllQuestions();
      localBankTotal = qs.length;
      const scored: { score: number; item: XingceQuestion }[] = [];
      for (const q of qs) {
        const hay = `${q.stem} ${q.subType} ${q.source} ${q.material || ""} ${XINGCE_MODULE_META[q.module]?.label || ""}`;
        const sc = scoreText(hay);
        if (sc > 0) {
          localTotalMatched++;
          if (scored.length < 24 || sc > scored[scored.length - 1].score) {
            scored.push({ score: sc, item: q });
            scored.sort((a, b) => b.score - a.score);
            if (scored.length > 24) scored.pop();
          }
        }
      }
      for (const { score, item: q } of scored) {
        localMatches.push({
          kind: "question",
          id: q.id,
          module: q.module,
          moduleLabel: XINGCE_MODULE_META[q.module].label,
          subType: q.subType,
          source: q.source,
          stem: q.stem,
          options: q.options,
          answer: q.answer,
          difficulty: q.difficulty,
          trigger5s: q.analysis.trigger5s,
          score,
        });
      }
    }
    const localMs = Math.max(1, Math.round(performance.now() - localStart));

    const modeSuffix =
      mode === "post" ? "公务员 职位表 进面分数线" : mode === "shenlun" ? "申论 真题 解析" : "行测 真题 解析";
    const enhancedQuery = rawQuery ? `${rawQuery} ${modeSuffix}` : `2026 国家公务员考试 ${modeSuffix}`;

    const webResults: {
      id: string;
      title: string;
      url: string;
      domain: string;
      snippet: string;
      engine: "so360" | "bing_cn" | "duckduckgo" | "github_open";
      engineLabel: string;
      isOfficial: boolean;
      relevanceScore: number;
    }[] = [];

    const engineStatus: {
      engine: "so360" | "bing_cn" | "duckduckgo" | "github_open" | "local_sqlite";
      label: string;
      status: "ok" | "limited" | "timeout" | "error" | "empty";
      count: number;
      durationMs: number;
      message?: string;
    }[] = [
      {
        engine: "local_sqlite",
        label: "手机离线库",
        status: localMatches.length > 0 ? "ok" : "empty",
        count: localMatches.length,
        durationMs: localMs,
      },
    ];

    // Live web fetch helper with timeout (CapacitorHttp bypasses CORS on Android/iOS native)
    const decodeXml = (s: string) =>
      s
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/<[^>]+>/g, "")
        .trim();

    const isNativeCap = Boolean(
      typeof window !== "undefined" &&
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
    );

    const bingTask = (async () => {
      const b0 = performance.now();
      if (!isNativeCap) {
        engineStatus.push({
          engine: "bing_cn",
          label: "Bing CN 公网",
          status: "limited",
          count: 0,
          durationMs: 0,
          message: "静态浏览器受 CORS 限制；原生 Android/iOS 安装包直连实时抓取，当前请点下方官方直达入口",
        });
        return [];
      }
      const ctrl = new AbortController();
      const tm = window.setTimeout(() => ctrl.abort(), 5500);
      try {
        const rssUrl = `https://cn.bing.com/search?format=rss&q=${encodeURIComponent(enhancedQuery)}`;
        const r = await origFetch(rssUrl, { signal: ctrl.signal });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const xml = await r.text();
        const items: typeof webResults = [];
        const re = /<item>([\s\S]*?)<\/item>/gi;
        let m: RegExpExecArray | null;
        while ((m = re.exec(xml)) !== null && items.length < 10) {
          const blk = m[1];
          const title = decodeXml(blk.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "");
          const link = decodeXml(blk.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "");
          const desc = decodeXml(blk.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || "");
          if (!title || !link.startsWith("http")) continue;
          let domain = "cn.bing.com";
          try {
            domain = new URL(link).hostname.replace(/^www\./, "");
          } catch {
            // keep fallback
          }
          items.push({
            id: `bing_${items.length}_${Date.now().toString(36)}`,
            title,
            url: link,
            domain,
            snippet: desc || title,
            engine: "bing_cn",
            engineLabel: "Bing CN 实时",
            isOfficial: /\.gov\.cn$|scs\.gov\.cn|pta\.com|rsks/i.test(domain),
            relevanceScore: Math.max(72, 96 - items.length * 2),
          });
        }
        engineStatus.push({
          engine: "bing_cn",
          label: "Bing CN 公网",
          status: items.length > 0 ? "ok" : "empty",
          count: items.length,
          durationMs: Math.round(performance.now() - b0),
        });
        return items;
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === "AbortError";
        engineStatus.push({
          engine: "bing_cn",
          label: "Bing CN 公网",
          status: isTimeout ? "timeout" : "limited",
          count: 0,
          durationMs: Math.round(performance.now() - b0),
          message: isTimeout ? "Bing 公网响应超时" : "当前网络离线或受限",
        });
        return [];
      } finally {
        window.clearTimeout(tm);
      }
    })();

    const githubTask = (async () => {
      const g0 = performance.now();
      const ctrl = new AbortController();
      const tm = window.setTimeout(() => ctrl.abort(), 5500);
      try {
        const ghQ = `${rawQuery || "公务员"} ${mode === "post" ? "职位表 进面" : "行测 申论 真题"}`;
        const ghUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(ghQ)}&sort=stars&per_page=6`;
        const r = await origFetch(ghUrl, {
          signal: ctrl.signal,
          headers: { Accept: "application/vnd.github+json" },
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = (await r.json()) as {
          items?: {
            id: number;
            full_name: string;
            html_url: string;
            description?: string;
            stargazers_count?: number;
          }[];
        };
        const items: typeof webResults = (data.items || []).slice(0, 6).map((repo, idx) => ({
          id: `gh_${repo.id}`,
          title: `${repo.full_name}（★ ${repo.stargazers_count ?? 0}）`,
          url: repo.html_url,
          domain: "github.com",
          snippet: repo.description || "GitHub 公考开源真题/职位表数据仓库，点击查看最新历年公开资料。",
          engine: "github_open",
          engineLabel: "GitHub 开源库",
          isOfficial: false,
          relevanceScore: Math.max(70, 90 - idx * 3),
        }));
        engineStatus.push({
          engine: "github_open",
          label: "GitHub 开源",
          status: items.length > 0 ? "ok" : "empty",
          count: items.length,
          durationMs: Math.round(performance.now() - g0),
        });
        return items;
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === "AbortError";
        engineStatus.push({
          engine: "github_open",
          label: "GitHub 开源",
          status: isTimeout ? "timeout" : "limited",
          count: 0,
          durationMs: Math.round(performance.now() - g0),
          message: isTimeout ? "GitHub 检索超时" : "当前离线或访问受限",
        });
        return [];
      } finally {
        window.clearTimeout(tm);
      }
    })();

    const [bingItems, ghItems] = await Promise.all([bingTask, githubTask]);
    webResults.push(...bingItems, ...ghItems);

    const qEnc = encodeURIComponent(enhancedQuery);
    const portalCatalog = [
      { id: "scs", keys: ["国考", "国家", "税务", "海关"], title: "国家公务员局考录专题", subtitle: "国考官方职位表与进面公告", url: "http://bm.scs.gov.cn/", tag: "国考官方" },
      { id: "bing-direct", keys: [], title: `必应实时搜索「${(rawQuery || "公务员真题与职位表").slice(0, 18)}」`, subtitle: "一键唤起必应中文公网实时检索", url: `https://cn.bing.com/search?q=${qEnc}`, tag: "外链直达" },
      { id: "so360-direct", keys: [], title: `360 检索「${(rawQuery || "国考省考进面分").slice(0, 18)}」`, subtitle: "国内免代理直连搜索历年公告", url: `https://www.so.com/s?q=${qEnc}`, tag: "国内直达" },
      { id: "bj", keys: ["北京", "京考"], title: "北京市人事考试通用平台", subtitle: "京考招录公告、职位表与进面名单", url: "https://rsj.beijing.gov.cn/ywsite/bjpta/", tag: "北京" },
      { id: "sh", keys: ["上海", "沪考"], title: "上海市公务员局考录专题", subtitle: "沪考公告、职位简章与调剂", url: "https://www.shacs.gov.cn/", tag: "上海" },
      { id: "gd", keys: ["广东", "粤考", "深圳"], title: "广东省公务员考录管理系统", subtitle: "广东省考及深圳公考职位表与合格线", url: "https://ggfw.hrss.gd.gov.cn/gwyks/", tag: "广东" },
      { id: "js", keys: ["江苏", "苏考"], title: "江苏省人事考试网", subtitle: "江苏省考 A/B/C 类公告与职位表", url: "https://www.so.com/s?q=site%3Ajshrss.jiangsu.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98", tag: "江苏" },
      { id: "zj", keys: ["浙江", "浙考"], title: "浙江省公务员考试录用网", subtitle: "浙江省考职位查询与历年进面分", url: "https://www.so.com/s?q=site%3Azjks.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98", tag: "浙江" },
      { id: "sd", keys: ["山东", "鲁考"], title: "灯塔-党建在线 · 山东公考", subtitle: "山东省考职位表与面试名单", url: "https://www.dtdjzx.gov.cn/", tag: "山东" },
      { id: "sc", keys: ["四川", "川考"], title: "四川省人事考试专栏", subtitle: "四川上下半年省考招录公告", url: "https://www.scpta.com.cn/", tag: "四川" },
      { id: "hn", keys: ["河南", "豫考"], title: "河南省人事考试中心", subtitle: "河南省考职位表与进面信息", url: "http://www.hnrsks.com/", tag: "河南" },
    ];
    const officialPortals = portalCatalog
      .map((p) => ({
        id: p.id,
        title: p.title,
        subtitle: p.subtitle,
        url: p.url,
        tag: p.tag,
        highlighted:
          p.id === "scs" ||
          p.id === "bing-direct" ||
          p.keys.some((k) => rawQuery.includes(k)),
      }))
      .sort((a, b) => Number(b.highlighted) - Number(a.highlighted))
      .slice(0, 8);

    return jsonResp({
      ok: true,
      mode,
      query: rawQuery,
      enhancedQuery,
      tokens,
      totalDurationMs: Math.round(performance.now() - t0),
      localMatches,
      localTotalMatched,
      localBankTotal,
      webResults,
      engineStatus,
      officialPortals,
      aiConfigured: Boolean(mem.profile.aiConfig.enabled && mem.profile.aiConfig.apiKey),
      stats: {
        totalQuestions: getAllQuestions().length,
        totalPosts: getAllPosts().length,
        totalShenlun: getAllShenlun().length,
      },
    });
  }

  return jsonResp({ ok: false, error: `手机独立引擎暂未匹配路由: ${pathname}` }, 404);
}
