import { KNOWLEDGE_STARS } from "@/data/knowledge-galaxy";
import { matchQuestionsForStar } from "@/lib/star-matcher";
import { BUILTIN_XINGCE_QUESTIONS } from "@/data/xingce-questions";
import {
  getCompletePaperById,
  listCompletePaperSummaries,
  countCustomQuestions,
  extractQuestionMeta,
  getCustomQuestionById,
  getDb,
} from "@/lib/db";
import { XINGCE_MODULE_META, type XingceModule, type XingceQuestion } from "@/types/domain";

export interface QuestionBankFacets {
  total: number;
  builtinCount: number;
  customCount: number;
  provinces: { name: string; count: number }[];
  years: { year: number; count: number }[];
  moduleCounts: Record<XingceModule, number>;
  realPaperCount: number;
  mockPaperCount: number;
}

export interface ExamPaperSummary {
  isComplete?: boolean;
  expectedQuestions?: number;
  actualQuestions?: number;
  hasImages?: boolean;
  id: string;
  name: string;
  province: string;
  year: number;
  questionCount: number;
  durationMinutes: number;
  isMock: boolean;
  modules: Partial<Record<XingceModule, number>>;
  description: string;
}

let backfilledOnce = false;
let starPoolVersion = "";
const starPools = new Map<XingceModule, XingceQuestion[]>();

/** Ensure any pre-existing custom_questions rows with empty metadata columns get indexed once. */
export function ensureQuestionIndexPopulated(): void {
  if (backfilledOnce) return;
  const db = getDb();
  const missing = db
    .prepare("SELECT COUNT(*) as c FROM custom_questions WHERE province = '' OR search_text = ''")
    .get() as { c: number } | undefined;
  if (!missing || Number(missing.c) === 0) {
    backfilledOnce = true;
    return;
  }
  const rows = db
    .prepare("SELECT id, payload FROM custom_questions WHERE province = '' OR search_text = ''")
    .all() as { id: string; payload: string }[];
  const update = db.prepare(`
    UPDATE custom_questions
    SET sub_type = ?, province = ?, exam_year = ?, paper_name = ?, source = ?, is_mock = ?, search_text = ?
    WHERE id = ?
  `);
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const r of rows) {
      const q = JSON.parse(r.payload) as XingceQuestion;
      const m = extractQuestionMeta(q);
      update.run(m.subType, m.province, m.examYear, m.paperName, m.source, m.isMock, m.searchText, r.id);
    }
    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    throw err;
  }
  backfilledOnce = true;
}

export function getTotalQuestionCount(): number {
  return BUILTIN_XINGCE_QUESTIONS.length + countCustomQuestions();
}

export function getQuestionByIdFast(id: string): XingceQuestion | undefined {
  const builtin = BUILTIN_XINGCE_QUESTIONS.find((q) => q.id === id);
  if (builtin) return builtin;
  return getCustomQuestionById(id) ?? undefined;
}

export function getQuestionsByIdsFast(ids: string[]): XingceQuestion[] {
  if (ids.length === 0) return [];
  const builtinMap = new Map(BUILTIN_XINGCE_QUESTIONS.map((q) => [q.id, q]));
  const result = new Map<string, XingceQuestion>();
  const missing: string[] = [];

  for (const id of ids) {
    const b = builtinMap.get(id);
    if (b) result.set(id, b);
    else missing.push(id);
  }

  if (missing.length > 0) {
    const db = getDb();
    const placeholders = missing.map(() => "?").join(",");
    const rows = db
      .prepare(`SELECT id, payload FROM custom_questions WHERE id IN (${placeholders})`)
      .all(...missing) as { id: string; payload: string }[];
    for (const r of rows) {
      result.set(r.id, JSON.parse(r.payload) as XingceQuestion);
    }
  }

  return ids.map((id) => result.get(id)).filter((q): q is XingceQuestion => Boolean(q));
}

export function getQuestionFacets(): QuestionBankFacets {
  ensureQuestionIndexPopulated();
  const db = getDb();

  const moduleCounts: Record<XingceModule, number> = {
    zhengzhi: 0,
    changshi: 0,
    yanyu: 0,
    shuliang: 0,
    panduan: 0,
    ziliao: 0,
  };
  const provMap = new Map<string, number>();
  const yearMap = new Map<number, number>();

  for (const q of BUILTIN_XINGCE_QUESTIONS) {
    moduleCounts[q.module] += 1;
    const m = extractQuestionMeta(q);
    provMap.set(m.province, (provMap.get(m.province) ?? 0) + 1);
    if (m.examYear > 0) yearMap.set(m.examYear, (yearMap.get(m.examYear) ?? 0) + 1);
  }

  const modRows = db
    .prepare("SELECT module, COUNT(*) as c FROM custom_questions GROUP BY module")
    .all() as { module: XingceModule; c: number }[];
  for (const r of modRows) {
    if (r.module in moduleCounts) moduleCounts[r.module] += Number(r.c);
  }

  const provRows = db
    .prepare("SELECT province, COUNT(*) as c FROM custom_questions WHERE province != '' GROUP BY province ORDER BY c DESC")
    .all() as { province: string; c: number }[];
  for (const r of provRows) {
    provMap.set(r.province, (provMap.get(r.province) ?? 0) + Number(r.c));
  }

  const yearRows = db
    .prepare("SELECT exam_year, COUNT(*) as c FROM custom_questions WHERE exam_year > 0 GROUP BY exam_year ORDER BY exam_year DESC")
    .all() as { exam_year: number; c: number }[];
  for (const r of yearRows) {
    yearMap.set(Number(r.exam_year), (yearMap.get(Number(r.exam_year)) ?? 0) + Number(r.c));
  }

  const realPaperRow = db
    .prepare("SELECT COUNT(DISTINCT paper_name) as c FROM custom_questions WHERE is_mock = 0 AND paper_name != ''")
    .get() as { c: number } | undefined;

  const customCount = countCustomQuestions();
  return {
    total: BUILTIN_XINGCE_QUESTIONS.length + customCount,
    builtinCount: BUILTIN_XINGCE_QUESTIONS.length,
    customCount,
    provinces: Array.from(provMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    years: Array.from(yearMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year),
    moduleCounts,
    realPaperCount: Number(realPaperRow?.c ?? 0),
    mockPaperCount: PRESET_MOCK_PAPERS.length,
  };
}

export interface QuestionQueueMeta {
  sortMode: "smart" | "default";
  blockSize: number;
  wrongCount: number;
  newCount: number;
  masteredCount: number;
}

export interface QueryQuestionParams {
  starId?: string;
  module?: string;
  province?: string;
  year?: number;
  paper?: string;
  q?: string;
  sourceFilter?: string; // "all" | "2026" | "2025" | "github" | "builtin" | "mock"
  starKeywords?: string[];
  linkedIds?: string[];
  page?: number;
  pageSize?: number;
  randomCount?: number;
  sortMode?: "smart" | "default";
  blockSize?: number;
}

interface LightQuestionRow {
  id: string;
  module: XingceModule;
  subType: string;
  examYear: number;
}

function interleaveWrongAndFresh(
  wrong: LightQuestionRow[],
  fresh: LightQuestionRow[]
): LightQuestionRow[] {
  if (wrong.length === 0) return fresh;
  if (fresh.length === 0) return wrong;
  const out: LightQuestionRow[] = [];
  let wi = 0;
  let fi = 0;
  const freshPerWrong = Math.max(1, Math.min(2, Math.floor(fresh.length / wrong.length)));
  while (wi < wrong.length || fi < fresh.length) {
    if (wi < wrong.length) {
      out.push(wrong[wi++]);
    }
    for (let k = 0; k < freshPerWrong && fi < fresh.length; k++) {
      out.push(fresh[fi++]);
    }
  }
  return out;
}

function roundRobinClustersByBlock(
  clusters: LightQuestionRow[][],
  blockSize: number
): string[] {
  const cursors = clusters.map(() => 0);
  const result: string[] = [];
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (let c = 0; c < clusters.length; c++) {
      const list = clusters[c];
      const cur = cursors[c];
      if (cur >= list.length) continue;
      const end = Math.min(list.length, cur + blockSize);
      for (let i = cur; i < end; i++) {
        result.push(list[i].id);
      }
      cursors[c] = end;
      progressed = true;
    }
  }
  return result;
}

function normalizeClusterLabel(module: XingceModule, rawSubType: string): string {
  const s = rawSubType.trim();
  if (module === "panduan") {
    if (/图形|图推/.test(s)) return "图形推理";
    if (/削弱/.test(s)) return "削弱论证";
    if (/加强|前提/.test(s)) return "加强论证";
    if (/翻译|真假/.test(s)) return "翻译推理";
    if (/类比/.test(s)) return "类比推理";
    if (/定义/.test(s)) return "定义判断";
    if (/分析推理|组合排列/.test(s)) return "分析推理";
    if (/逻辑/.test(s)) return "逻辑推理";
  }
  if (module === "yanyu") {
    if (/逻辑填空|实词|成语|搭配/.test(s)) return "逻辑填空";
    if (/语句排序/.test(s)) return "语句排序";
    if (/语句填空/.test(s)) return "语句填空";
    if (/细节/.test(s)) return "细节判断";
    if (/标题/.test(s)) return "标题填入";
    if (/接语/.test(s)) return "接语选择";
    if (/语病|病句|修辞/.test(s)) return "语病与修辞";
    if (/意图/.test(s)) return "意图判断";
    if (/中心|主旨/.test(s)) return "中心理解";
  }
  if (module === "ziliao") {
    if (/两期比重/.test(s)) return "两期比重";
    if (/基期比重/.test(s)) return "基期比重";
    if (/现期比重|比重/.test(s)) return "现期比重";
    if (/增长量|百化分/.test(s)) return "增长量计算";
    if (/基期量|基期计算/.test(s)) return "基期量计算";
    if (/间隔增长率/.test(s)) return "间隔增长率";
    if (/混合增长率/.test(s)) return "混合增长率";
    if (/增长率/.test(s)) return "增长率计算";
    if (/平均数/.test(s)) return "平均数计算";
    if (/倍数|比值/.test(s)) return "倍数与比值";
    if (/综合分析/.test(s)) return "综合分析";
  }
  if (module === "shuliang") {
    if (/工程/.test(s)) return "工程问题";
    if (/行程/.test(s)) return "行程问题";
    if (/排列组合/.test(s)) return "排列组合";
    if (/概率/.test(s)) return "概率问题";
    if (/经济|利润/.test(s)) return "经济利润";
    if (/几何/.test(s)) return "几何问题";
    if (/最值/.test(s)) return "最值构造";
    if (/容斥/.test(s)) return "容斥问题";
    if (/日期|年龄/.test(s)) return "日期年龄";
    if (/数字推理/.test(s)) return "数字推理";
    if (/和差倍比/.test(s)) return "和差倍比";
  }
  if (module === "changshi") {
    if (/行政法/.test(s)) return "行政法";
    if (/法律/.test(s)) return "法律常识";
    if (/人文|历史/.test(s)) return "人文历史";
    if (/科技/.test(s)) return "科技常识";
    if (/地理|国情/.test(s)) return "地理国情";
    if (/经济/.test(s)) return "经济常识";
  }
  if (module === "zhengzhi") {
    if (/马哲|哲学/.test(s)) return "马哲原理";
    if (/党建|党史/.test(s)) return "党建与党史";
    if (/政策|经济/.test(s)) return "政策与经济理论";
    return "政治理论";
  }
  return s || "综合题型";
}

function buildSmartClusteredOrder(
  rows: LightQuestionRow[],
  blockSize: number
): { orderedIds: string[]; meta: QuestionQueueMeta } {
  const db = getDb();
  const attemptRows = db
    .prepare(
      "SELECT question_id, is_correct, is_skipped FROM attempts ORDER BY created_at DESC"
    )
    .all() as { question_id: string; is_correct: number; is_skipped: number }[];

  const latestStatus = new Map<string, "wrong" | "mastered">();
  for (const r of attemptRows) {
    if (latestStatus.has(r.question_id)) continue;
    const isMastered = r.is_correct === 1 && r.is_skipped === 0;
    latestStatus.set(r.question_id, isMastered ? "mastered" : "wrong");
  }

  interface FrontBucket {
    key: string;
    wrong: LightQuestionRow[];
    fresh: LightQuestionRow[];
  }
  const frontMap = new Map<string, FrontBucket>();
  const backMap = new Map<string, LightQuestionRow[]>();

  let wrongCount = 0;
  let newCount = 0;
  let masteredCount = 0;

  for (const row of rows) {
    const clusterName = normalizeClusterLabel(row.module, row.subType);
    const key = `${row.module}::${clusterName}`;
    const status = latestStatus.get(row.id);
    if (status === "mastered") {
      masteredCount++;
      const list = backMap.get(key) ?? [];
      list.push(row);
      backMap.set(key, list);
    } else {
      let bucket = frontMap.get(key);
      if (!bucket) {
        bucket = { key, wrong: [], fresh: [] };
        frontMap.set(key, bucket);
      }
      if (status === "wrong") {
        wrongCount++;
        bucket.wrong.push(row);
      } else {
        newCount++;
        bucket.fresh.push(row);
      }
    }
  }

  // Prioritize clusters that contain wrong questions first, then by cluster size
  const sortedFrontBuckets = Array.from(frontMap.values()).sort((a, b) => {
    const aHasWrong = a.wrong.length > 0 ? 1 : 0;
    const bHasWrong = b.wrong.length > 0 ? 1 : 0;
    if (aHasWrong !== bHasWrong) return bHasWrong - aHasWrong;
    if (a.wrong.length !== b.wrong.length) return b.wrong.length - a.wrong.length;
    return b.fresh.length - a.fresh.length || a.key.localeCompare(b.key);
  });

  const frontClusters = sortedFrontBuckets.map((b) =>
    interleaveWrongAndFresh(b.wrong, b.fresh)
  );
  const backClusters = Array.from(backMap.entries())
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([, list]) => list);

  const frontIds = roundRobinClustersByBlock(frontClusters, blockSize);
  const backIds = roundRobinClustersByBlock(backClusters, blockSize);

  return {
    orderedIds: [...frontIds, ...backIds],
    meta: {
      sortMode: "smart",
      blockSize,
      wrongCount,
      newCount,
      masteredCount,
    },
  };
}

export function queryQuestionBank(params: QueryQuestionParams): {
  questions: XingceQuestion[];
  totalMatched: number;
  page: number;
  pageSize: number;
  queueMeta?: QuestionQueueMeta;
} {
  ensureQuestionIndexPopulated();
  const db = getDb();

  const page = Math.max(1, Math.round(params.page ?? 1));
  const pageSize = Math.max(1, Math.min(200, Math.round(params.pageSize ?? 60)));

  const modFilter =
    params.module && params.module !== "all" && params.module in XINGCE_MODULE_META
      ? (params.module as XingceModule)
      : undefined;
  const provFilter = params.province && params.province !== "all" ? params.province.trim() : undefined;
  const yearFilter = params.year && params.year > 2000 ? params.year : undefined;
  const paperFilter = params.paper?.trim() || undefined;
  const qNeedle = params.q?.trim().toLowerCase() || undefined;
  const srcFilter = params.sourceFilter?.trim() || "all";
  const starKws = (params.starKeywords ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const linkedIdSet = new Set((params.linkedIds ?? []).filter(Boolean));

  if (params.starId) {
    const star = KNOWLEDGE_STARS.find(s => s.id === params.starId);
    if (!star || !star.module) return { questions: [], totalMatched: 0, page, pageSize };
    const version = String(db.prepare("PRAGMA data_version").get()?.data_version) + ":" + db.prepare("SELECT total_changes() AS n").get()?.n;
    if (starPoolVersion !== version) { starPools.clear(); starPoolVersion = version; }
    let pool = starPools.get(star.module);
    if (!pool) {
      const rows = db.prepare("SELECT payload FROM custom_questions WHERE module = ?").all(star.module) as {payload: string}[];
      pool = [...BUILTIN_XINGCE_QUESTIONS.filter(q => q.module === star.module), ...rows.map(r => JSON.parse(r.payload) as XingceQuestion)];
      starPools.set(star.module, pool);
    }
    const matched = matchQuestionsForStar(star, pool).filter(q => {
      const m = extractQuestionMeta(q);
      return (!modFilter || q.module === modFilter) && (!provFilter || m.province === provFilter) && (!yearFilter || m.examYear === yearFilter) && (!paperFilter || m.paperName === paperFilter) && (!qNeedle || m.searchText.includes(qNeedle)) && (srcFilter !== "github" || /github|开源/i.test(q.source) || q.id.startsWith("gh-")) && (srcFilter !== "builtin" || BUILTIN_XINGCE_QUESTIONS.some(b => b.id === q.id)) && (srcFilter !== "mock" || !!m.isMock) && (!/^(2025|2026)$/.test(srcFilter) || m.examYear === Number(srcFilter));
    });
    const unique = [...new Map(matched.map(q => [q.id, q])).values()];
    return { questions: unique.slice((page-1)*pageSize,page*pageSize), totalMatched: unique.length, page, pageSize };
  }

  // 1. Filter built-in questions in memory (only 24 items, < 0.1ms)
  const matchedBuiltin: XingceQuestion[] = [];
  if (srcFilter !== "github" && srcFilter !== "mock") {
    for (const q of BUILTIN_XINGCE_QUESTIONS) {
      const explicitHit = linkedIdSet.has(q.id);
      if (!explicitHit) {
        if (modFilter && q.module !== modFilter) continue;
        const m = extractQuestionMeta(q);
        if (provFilter && m.province !== provFilter) continue;
        if (yearFilter && m.examYear !== yearFilter) continue;
        if (paperFilter && m.paperName !== paperFilter) continue;
        if (srcFilter === "2026" && m.examYear !== 2026) continue;
        if (srcFilter === "2025" && m.examYear !== 2025) continue;
        if (qNeedle && !m.searchText.includes(qNeedle)) continue;
        if (starKws.length > 0 && !starKws.some((kw) => q.subType.trim().toLowerCase() === kw)) continue;
      }
      matchedBuiltin.push(q);
    }
  }

  if (srcFilter === "builtin") {
    const start = (page - 1) * pageSize;
    if (params.sortMode === "smart") {
      const bSize = params.blockSize === 20 ? 20 : 10;
      const lightRows: LightQuestionRow[] = matchedBuiltin.map((q) => ({
        id: q.id,
        module: q.module,
        subType: q.subType,
        examYear: extractQuestionMeta(q).examYear,
      }));
      const { orderedIds, meta } = buildSmartClusteredOrder(lightRows, bSize);
      const pageIds = orderedIds.slice(start, start + pageSize);
      return {
        questions: getQuestionsByIdsFast(pageIds),
        totalMatched: orderedIds.length,
        page,
        pageSize,
        queueMeta: meta,
      };
    }
    return {
      questions: matchedBuiltin.slice(start, start + pageSize),
      totalMatched: matchedBuiltin.length,
      page,
      pageSize,
    };
  }

  // 2. Build indexed SQL query for custom_questions (10k~30k+ rows in < 5ms)
  const where: string[] = [];
  const sqlParams: (string | number)[] = [];

  if (modFilter) {
    where.push("module = ?");
    sqlParams.push(modFilter);
  }
  if (provFilter) {
    where.push("province = ?");
    sqlParams.push(provFilter);
  }
  if (yearFilter) {
    where.push("exam_year = ?");
    sqlParams.push(yearFilter);
  }
  if (paperFilter) {
    where.push("paper_name = ?");
    sqlParams.push(paperFilter);
  }
  if (srcFilter === "2026") {
    where.push("exam_year = 2026");
  } else if (srcFilter === "2025") {
    where.push("exam_year = 2025");
  } else if (srcFilter === "github") {
    where.push("(source LIKE '%GitHub%' OR source LIKE '%开源%' OR id LIKE 'gh-%')");
  } else if (srcFilter === "mock") {
    where.push("is_mock = 1");
  }
  if (qNeedle) {
    where.push("search_text LIKE ?");
    sqlParams.push(`%${qNeedle}%`);
  }
  if (starKws.length > 0) {
    where.push(`sub_type IN (${starKws.slice(0, 12).map(() => "?").join(",")})`);
    sqlParams.push(...starKws.slice(0, 12));
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  if (params.randomCount && params.randomCount > 0) {
    const want = Math.min(135, Math.max(1, Math.round(params.randomCount)));
    const rows = db
      .prepare(`SELECT payload FROM custom_questions ${whereSql} ORDER BY RANDOM() LIMIT ?`)
      .all(...sqlParams, want) as { payload: string }[];
    const list = rows.map((r) => JSON.parse(r.payload) as XingceQuestion);
    return {
      questions: list.length >= want ? list : [...matchedBuiltin, ...list].slice(0, want),
      totalMatched: matchedBuiltin.length + list.length,
      page: 1,
      pageSize: want,
    };
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) as c FROM custom_questions ${whereSql}`)
    .get(...sqlParams) as { c: number } | undefined;
  const customTotal = Number(countRow?.c ?? 0);
  const totalMatched = matchedBuiltin.length + customTotal;

  const offset = (page - 1) * pageSize;

  // Smart Thinking-Chain Queue: mastered pushed to back, wrong+new interleaved in front,
  // same Knowledge Point clustered in rotating blocks of 10 or 20 questions!
  if (params.sortMode === "smart") {
    const bSize = params.blockSize === 20 ? 20 : 10;
    const customLightRows = db
      .prepare(
        `SELECT id, module, sub_type, exam_year FROM custom_questions ${whereSql} ORDER BY exam_year DESC, id ASC`
      )
      .all(...sqlParams) as {
      id: string;
      module: XingceModule;
      sub_type: string;
      exam_year: number;
    }[];

    const seenIdSet = new Set<string>();
    const combinedLight: LightQuestionRow[] = [];
    for (const q of matchedBuiltin) {
      if (seenIdSet.has(q.id)) continue;
      seenIdSet.add(q.id);
      combinedLight.push({
        id: q.id,
        module: q.module,
        subType: q.subType,
        examYear: extractQuestionMeta(q).examYear,
      });
    }
    for (const r of customLightRows) {
      if (seenIdSet.has(r.id)) continue;
      seenIdSet.add(r.id);
      combinedLight.push({
        id: r.id,
        module: r.module,
        subType: r.sub_type || "综合题型",
        examYear: Number(r.exam_year) || 0,
      });
    }

    const { orderedIds, meta } = buildSmartClusteredOrder(combinedLight, bSize);
    const pageIds = orderedIds.slice(offset, offset + pageSize);
    return {
      questions: getQuestionsByIdsFast(pageIds),
      totalMatched: orderedIds.length,
      page,
      pageSize,
      queueMeta: meta,
    };
  }

  const results: XingceQuestion[] = [];

  if (offset < matchedBuiltin.length) {
    results.push(...matchedBuiltin.slice(offset, offset + pageSize));
  }

  const remaining = pageSize - results.length;
  if (remaining > 0) {
    const customOffset = Math.max(0, offset - matchedBuiltin.length);
    const rows = db
      .prepare(
        `SELECT payload FROM custom_questions ${whereSql} ORDER BY exam_year DESC, id ASC LIMIT ? OFFSET ?`
      )
      .all(...sqlParams, remaining, customOffset) as { payload: string }[];
    for (const r of rows) {
      results.push(JSON.parse(r.payload) as XingceQuestion);
    }
  }

  return {
    questions: results,
    totalMatched,
    page,
    pageSize,
  };
}

// ============================================================================
// Preset Full-Length & Provincial Mock Exam Papers (全真模拟卷体系)
// ============================================================================

export interface MockPaperPreset {
  id: string;
  name: string;
  province: string;
  year: number;
  durationMinutes: number;
  description: string;
  distribution: Record<XingceModule, number>;
  preferProvince?: string;
}

export const PRESET_MOCK_PAPERS: MockPaperPreset[] = [
  {
    id: "mock-gk-fs-01",
    name: "2027国考副省级 · 全真高仿真模拟卷（一）",
    province: "国考",
    year: 2027,
    durationMinutes: 120,
    description: "严格对标国考副省级 135 题结构（含 20 道政治理论独立模块），全真配速压力演练。",
    distribution: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 15, panduan: 35, ziliao: 20 },
  },
  {
    id: "mock-gk-ds-02",
    name: "2027国考地市级 · 全真高仿真模拟卷（二）",
    province: "国考",
    year: 2027,
    durationMinutes: 120,
    description: "对标国考地市级 130 题结构，强化言语/判断/资料三大拉分基本盘。",
    distribution: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 10, panduan: 35, ziliao: 20 },
  },
  {
    id: "mock-gk-xz-03",
    name: "2027国考行政执法类 · 专项模拟卷（三）",
    province: "国考",
    year: 2027,
    durationMinutes: 120,
    description: "突出法治实务、行政执法常识与基层情境逻辑推理。",
    distribution: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 10, panduan: 35, ziliao: 20 },
  },
  {
    id: "mock-lk-04",
    name: "2027多省联考 · 标准 120 题全真模拟卷（A卷）",
    province: "联考",
    year: 2027,
    durationMinutes: 120,
    description: "适配河南/湖北/湖南/安徽/江西/陕西/云南/贵州等联考省份 120 题经典配比。",
    distribution: { zhengzhi: 15, changshi: 15, yanyu: 30, shuliang: 10, panduan: 30, ziliao: 20 },
  },
  {
    id: "mock-js-05",
    name: "2027江苏省考 A类 · 巅峰提速模拟卷",
    province: "江苏",
    year: 2027,
    durationMinutes: 120,
    description: "对标江苏高难度高强度数资与判断推理节奏，优先抽取历年江浙真题基因。",
    distribution: { zhengzhi: 15, changshi: 15, yanyu: 30, shuliang: 15, panduan: 35, ziliao: 20 },
    preferProvince: "江苏",
  },
  {
    id: "mock-zj-06",
    name: "2027浙江省考 A类 · 高强节奏模拟卷",
    province: "浙江",
    year: 2027,
    durationMinutes: 120,
    description: "对标浙江 A 类 130 题高密度数资与逻辑挑战。",
    distribution: { zhengzhi: 15, changshi: 15, yanyu: 30, shuliang: 15, panduan: 35, ziliao: 20 },
    preferProvince: "浙江",
  },
  {
    id: "mock-gd-07",
    name: "2027广东省考（县级/乡镇）· 实战模拟卷",
    province: "广东",
    year: 2027,
    durationMinutes: 90,
    description: "90 分钟 100 题紧凑节奏，重点演练科学推理思维、数量与资料极速抢分。",
    distribution: { zhengzhi: 15, changshi: 10, yanyu: 20, shuliang: 15, panduan: 25, ziliao: 15 },
    preferProvince: "广东",
  },
  {
    id: "mock-sd-08",
    name: "2027山东省考 · 90分钟极速冲刺模拟卷",
    province: "山东",
    year: 2027,
    durationMinutes: 90,
    description: "对标山东 90 分钟 90 题高分内卷战场，一秒不废、精准止损。",
    distribution: { zhengzhi: 12, changshi: 10, yanyu: 23, shuliang: 10, panduan: 20, ziliao: 15 },
    preferProvince: "山东",
  },
  {
    id: "mock-bj-09",
    name: "2027京考 / 沪考 · 综合实力模拟卷",
    province: "北京",
    year: 2027,
    durationMinutes: 120,
    description: "对标北京/上海时政深度与篇章阅读/数资综合素养。",
    distribution: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 15, panduan: 30, ziliao: 20 },
    preferProvince: "北京",
  },
  {
    id: "mock-sc-10",
    name: "2027四川省考 · 标准 100 题提分模考卷",
    province: "四川",
    year: 2027,
    durationMinutes: 120,
    description: "贴合四川上下半年省考命题风格与稳定分值配比。",
    distribution: { zhengzhi: 12, changshi: 13, yanyu: 25, shuliang: 10, panduan: 25, ziliao: 15 },
    preferProvince: "四川",
  },
  {
    id: "mock-sprint-11",
    name: "考前 60 分钟 · 高频拉分黄金半程模拟卷",
    province: "全国通用",
    year: 2027,
    durationMinutes: 60,
    description: "专为在职备考党设计的 60 分钟 65 题高压半程模考，高效拉满考场状态。",
    distribution: { zhengzhi: 10, changshi: 5, yanyu: 15, shuliang: 5, panduan: 15, ziliao: 15 },
  },
  {
    id: "mock-shuzi-12",
    name: "行测 75+ 决胜专场 · 资料+判断+言语三巨头狂飙卷",
    province: "全国通用",
    year: 2027,
    durationMinutes: 75,
    description: "直击占分 75% 的三大核心拉分模块（言语25 + 判断30 + 资料20），专练连贯抗疲劳。",
    distribution: { zhengzhi: 0, changshi: 0, yanyu: 25, shuliang: 0, panduan: 30, ziliao: 20 },
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function listExamPapers(filter?: {
  province?: string;
  year?: number;
  q?: string;
  type?: "all" | "real" | "mock";
}): ExamPaperSummary[] {
  ensureQuestionIndexPopulated();
  const db = getDb();
  const type = filter?.type ?? "all";
  const prov = filter?.province && filter.province !== "all" ? filter.province.trim() : "";
  const year = filter?.year && filter.year > 2000 ? filter.year : 0;
  const q = filter?.q?.trim().toLowerCase() || "";

  const papers: ExamPaperSummary[] = type === "mock" ? [] : listCompletePaperSummaries().map(p => ({ ...p, year: p.examYear, questionCount: p.actualQuestions, isMock: false, isComplete: p.isComplete && p.expectedQuestions > 0 && p.actualQuestions === p.expectedQuestions, description: p.isComplete && p.actualQuestions === p.expectedQuestions ? `完整原卷 · ${p.actualQuestions} 题${p.hasImages ? " · 含图推图表" : ""}` : `已收录 ${p.actualQuestions}/${p.expectedQuestions} 题 · 非完整卷` }));

  if (type === "all" || type === "mock") {
    for (const preset of PRESET_MOCK_PAPERS) {
      const totalQ = Object.values(preset.distribution).reduce((s, n) => s + n, 0);
      papers.push({
        id: preset.id,
        name: preset.name,
        province: preset.province,
        year: preset.year,
        questionCount: totalQ,
        durationMinutes: preset.durationMinutes,
        isMock: true,
        modules: preset.distribution,
        description: preset.description,
      });
    }
  }

  if (type === "all" || type === "real") {
    const rows = db
      .prepare(`
        SELECT paper_name, province, exam_year, COUNT(*) as cnt
        FROM custom_questions
        WHERE paper_name != '' AND is_mock = 0
        GROUP BY paper_name
        HAVING cnt >= 10
        ORDER BY exam_year DESC, cnt DESC
        LIMIT 300
      `)
      .all() as { paper_name: string; province: string; exam_year: number; cnt: number }[];

    const modBreakdownRows = db
      .prepare(`
        SELECT paper_name, module, COUNT(*) as cnt
        FROM custom_questions
        WHERE paper_name != '' AND is_mock = 0
        GROUP BY paper_name, module
      `)
      .all() as { paper_name: string; module: XingceModule; cnt: number }[];

    const modMap = new Map<string, Partial<Record<XingceModule, number>>>();
    for (const mr of modBreakdownRows) {
      const entry = modMap.get(mr.paper_name) ?? {};
      entry[mr.module] = Number(mr.cnt);
      modMap.set(mr.paper_name, entry);
    }

    for (const r of rows) {
      const cnt = Number(r.cnt);
      papers.push({
        id: `real::${encodeURIComponent(r.paper_name)}`,
        name: r.paper_name,
        province: r.province || "综合",
        year: Number(r.exam_year) || 2025,
        questionCount: cnt,
        durationMinutes: Math.max(20, Math.min(120, Math.round(cnt * 0.92))),
        isMock: false,
        isComplete: false,
        expectedQuestions: 0,
        actualQuestions: cnt,
        hasImages: false,
        modules: modMap.get(r.paper_name) ?? {},
        description: `历年真实开源原卷 · 完整收录 ${cnt} 道纯文本可作答真题（自动记录 ROI 与 FSRS）。`,
      });
    }
  }

  return papers.sort((a,b) => Number(!!b.isComplete)-Number(!!a.isComplete) || b.year-a.year).filter((p) => {
    if (prov && p.province !== prov && !p.name.includes(prov)) return false;
    if (year && p.year !== year) return false;
    if (q && !`${p.name} ${p.province} ${p.description}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function buildPaperQuestions(
  paperId: string,
  customSpec?: {
    name?: string;
    province?: string;
    durationMinutes?: number;
    distribution?: Partial<Record<XingceModule, number>>;
  }
): { paper: ExamPaperSummary; questions: XingceQuestion[] } | null {
  ensureQuestionIndexPopulated();
  const db = getDb();
  const modulesOrder: XingceModule[] = [
    "zhengzhi",
    "changshi",
    "yanyu",
    "shuliang",
    "panduan",
    "ziliao",
  ];

  const complete = getCompletePaperById(paperId);
  if (complete) {
    const questions = [...complete.questions].sort((a,b) => (a.questionNo ?? 0)-(b.questionNo ?? 0));
    const isComplete = complete.isComplete && complete.expectedQuestions > 0 && questions.length === complete.expectedQuestions && new Set(questions.map(q => q.id)).size === questions.length;
    return { paper: { ...complete, actualQuestions: questions.length, isComplete, year: complete.examYear, questionCount: questions.length, isMock: false, description: isComplete ? "完整原卷" : "收录不完整，待核验" }, questions };
  }
  if (!paperId.startsWith("real::") && paperId !== "custom-random" && !PRESET_MOCK_PAPERS.some(p => p.id === paperId)) return null;
  // Case 1: Real historical paper from SQLite
  if (paperId.startsWith("real::")) {
    const paperName = decodeURIComponent(paperId.slice("real::".length));
    const rows = db
      .prepare(
        "SELECT payload, province, exam_year FROM custom_questions WHERE paper_name = ? ORDER BY id ASC"
      )
      .all(paperName) as { payload: string; province: string; exam_year: number }[];
    if (rows.length === 0) return null;
    const questions = rows.map((r) => JSON.parse(r.payload) as XingceQuestion);
    // Sort in standard exam module order
    questions.sort((a, b) => modulesOrder.indexOf(a.module) - modulesOrder.indexOf(b.module));
    const modCounts: Partial<Record<XingceModule, number>> = {};
    for (const q of questions) modCounts[q.module] = (modCounts[q.module] ?? 0) + 1;

    return {
      paper: {
        id: paperId,
        name: paperName,
        province: rows[0].province || "综合",
        year: Number(rows[0].exam_year) || 2025,
        questionCount: questions.length,
        durationMinutes: Math.max(20, Math.min(120, Math.round(questions.length * 0.92))),
        isMock: false,
        modules: modCounts,
        description: `历年真实开源原卷 · 共 ${questions.length} 题`,
      },
      questions,
    };
  }

  // Case 2: Preset Mock Paper or Custom On-Demand Mock Paper
  const preset = PRESET_MOCK_PAPERS.find((p) => p.id === paperId);
  const distribution: Partial<Record<XingceModule, number>> =
    customSpec?.distribution ??
    preset?.distribution ?? {
      zhengzhi: 15,
      changshi: 15,
      yanyu: 30,
      shuliang: 10,
      panduan: 30,
      ziliao: 20,
    };
  const preferProvince = customSpec?.province || preset?.preferProvince || "";
  const isCustomRandom = paperId === "custom-random";
  const seed = isCustomRandom ? Math.floor(Math.random() * 100000) : deterministicHash(paperId);

  const pickedQuestions: XingceQuestion[] = [];
  const usedIds = new Set<string>();

  for (const mod of modulesOrder) {
    const need = Math.max(0, Math.min(50, Math.round(distribution[mod] ?? 0)));
    if (need === 0) continue;

    // Fetch candidate pool for this module (preferring province if specified)
    let pool: XingceQuestion[] = [];
    if (preferProvince && preferProvince !== "all" && preferProvince !== "全国通用") {
      const provRows = db
        .prepare(
          "SELECT payload FROM custom_questions WHERE module = ? AND province = ? ORDER BY exam_year DESC, id ASC LIMIT ?"
        )
        .all(mod, preferProvince, need * 3) as { payload: string }[];
      pool.push(...provRows.map((r) => JSON.parse(r.payload) as XingceQuestion));
    }

    const totalModRow = db
      .prepare("SELECT COUNT(*) as c FROM custom_questions WHERE module = ?")
      .get(mod) as { c: number } | undefined;
    const totalMod = Number(totalModRow?.c ?? 0);
    const offset = totalMod > need ? seed % Math.max(1, totalMod - need) : 0;

    const generalRows = isCustomRandom
      ? (db
          .prepare("SELECT payload FROM custom_questions WHERE module = ? ORDER BY RANDOM() LIMIT ?")
          .all(mod, need * 2) as { payload: string }[])
      : (db
          .prepare(
            "SELECT payload FROM custom_questions WHERE module = ? ORDER BY exam_year DESC, id ASC LIMIT ? OFFSET ?"
          )
          .all(mod, need * 2, offset) as { payload: string }[]);

    pool.push(...generalRows.map((r) => JSON.parse(r.payload) as XingceQuestion));
    pool.push(...BUILTIN_XINGCE_QUESTIONS.filter((q) => q.module === mod));

    let count = 0;
    for (const q of pool) {
      if (count >= need) break;
      if (usedIds.has(q.id)) continue;
      usedIds.add(q.id);
      pickedQuestions.push(q);
      count++;
    }
  }

  const actualMods: Partial<Record<XingceModule, number>> = {};
  for (const q of pickedQuestions) actualMods[q.module] = (actualMods[q.module] ?? 0) + 1;

  return {
    paper: {
      id: preset?.id ?? `mock-custom-${Date.now()}`,
      name: customSpec?.name || preset?.name || "自定义全真限时模拟卷",
      province: customSpec?.province || preset?.province || "全国通用",
      year: preset?.year ?? 2027,
      questionCount: pickedQuestions.length,
      durationMinutes:
        customSpec?.durationMinutes ??
        preset?.durationMinutes ??
        Math.max(20, Math.min(120, Math.round(pickedQuestions.length * 0.92))),
      isMock: true,
      modules: actualMods,
      description: preset?.description ?? `智能按模块配比生成的全真限时模拟卷（共 ${pickedQuestions.length} 题）`,
    },
    questions: pickedQuestions,
  };
}
