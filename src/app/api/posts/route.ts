import { getRealCutoffs } from "@/lib/post-cutoffs";
import { NextRequest, NextResponse } from "next/server";
import { BUILTIN_POSTS } from "@/data/posts-data";
import {
  extractPostIndexMeta,
  getDb,
  insertCustomPosts,
  runInTransaction,
} from "@/lib/db";
import { uid } from "@/lib/utils";
import type { PostItem } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PostTier = "sprint" | "steady" | "safe" | "reach";
type SortKey = "smart" | "cutoff_asc" | "cutoff_desc" | "ratio_asc" | "quota_desc";
type BenchmarkMode = "2025" | "avg3";
type SQLParam = string | number | null;

interface PostIndexMeta {
  examName: string;
  province: string;
  city: string;
  regionLevel: PostItem["regionLevel"];
  education: PostItem["education"];
  majorsText: string;
  freshGradOnly: number;
  politicalStatus: PostItem["politicalStatus"];
  minExpYears: number;
  quota: number;
  competitionRatio: number;
  cutoff2025: number;
  cutoffAvg3: number;
  searchText: string;
}

interface IndexedPostEntry {
  post: PostItem;
  meta: PostIndexMeta;
}

interface TierCounts {
  sprint: number;
  steady: number;
  safe: number;
  reach: number;
  redOcean: number;
}

interface ProvinceFacet {
  province: string;
  count: number;
}

interface QueryOptions {
  examYear: number;
  latestSeason: boolean;
  onlyMultiYear: boolean;
  qTokens: string[];
  province: string;
  regionLevel: string;
  education: string;
  major: string;
  includeUnlimitedMajor: boolean;
  freshGrad: string;
  political: string;
  expYears: number | null;
  hideRedOcean: boolean;
  tier: "all" | PostTier;
  simTotal: number;
  simXingce: number;
  benchmark: BenchmarkMode;
  sortBy: SortKey;
  page: number;
  pageSize: number;
  summaryOnly: boolean;
  targetPostId: string;
}

const MAJOR_SYNONYMS: Record<string, string[]> = {
  汉语言: ["汉语言", "中国语言文学", "中文", "新闻传播"],
  财会: ["财会", "会计", "财务", "财政", "审计"],
  经济学: ["经济", "金融", "财政", "统计"],
  计算机: ["计算机", "软件", "大数据", "数据科学", "网络空间安全", "信息安全", "人工智能"],
  法学: ["法学", "法律"],
  公共管理: ["公共管理", "行政管理", "政治学"],
};

const VALID_REGION_LEVELS = new Set<string>(["中央/部委", "省直", "市直", "基层/县乡"]);
const VALID_TIERS = new Set<string>(["sprint", "steady", "safe", "reach"]);
const VALID_SORTS = new Set<string>(["smart", "cutoff_asc", "cutoff_desc", "ratio_asc", "quota_desc"]);

// Half-step boundary epsilon matching Number((cutoff - score).toFixed(1)) exactly
const BOUND_SAFE_OFFSET = 3.049999; // diff_rounded <= -3.1 (< -3)
const BOUND_STEADY_OFFSET = 3.049999; // -3.0 <= diff_rounded <= 3.0
const BOUND_SPRINT_OFFSET = 7.049999; // 3.1 <= diff_rounded <= 7.0

const TIER_RANK: Record<PostTier, number> = {
  steady: 0,
  sprint: 1,
  safe: 2,
  reach: 3,
};

const BUILTIN_INDEXED: IndexedPostEntry[] = BUILTIN_POSTS.map((post) => ({
  post,
  meta: extractPostIndexMeta(post),
}));

const BUILTIN_IDS = BUILTIN_POSTS.map((p) => p.id);
const BUILTIN_ID_PLACEHOLDERS = BUILTIN_IDS.map(() => "?").join(",");

let indexSearchVerified = false;
let coveringIndexEnsured = false;

function ensurePostIndexPopulated(): void {
  const db = getDb();

  // Create covering index for ultra-fast tierCounts + smart-sort page scans on 50k+ rows
  if (!coveringIndexEnsured) {
    try {
      db.exec(
        "CREATE INDEX IF NOT EXISTS idx_cp_ratio_cov ON custom_posts(competition_ratio, id, cutoff_2025, cutoff_avg3);"
      );
    } catch {
      // Ignore if momentarily locked; base indexes still work
    }
    coveringIndexEnsured = true;
  }

  // O(log N) indexed probe via idx_cp_province (< 0.05ms)
  const missingProv = db
    .prepare("SELECT 1 FROM custom_posts WHERE province = '' LIMIT 1")
    .get();

  let needsBackfill = Boolean(missingProv);
  if (!needsBackfill && !indexSearchVerified) {
    const missingSearch = db
      .prepare("SELECT 1 FROM custom_posts WHERE search_text = '' LIMIT 1")
      .get();
    needsBackfill = Boolean(missingSearch);
  }

  if (!needsBackfill) {
    indexSearchVerified = true;
    return;
  }

  const selectBatch = db.prepare(
    "SELECT id, payload FROM custom_posts WHERE province = '' OR search_text = '' LIMIT 2000"
  );
  const updateStmt = db.prepare(`
    UPDATE custom_posts
    SET exam_name = ?,
        province = ?,
        city = ?,
        region_level = ?,
        education = ?,
        majors_text = ?,
        fresh_grad_only = ?,
        political_status = ?,
        min_exp_years = ?,
        quota = ?,
        competition_ratio = ?,
        cutoff_2025 = ?,
        cutoff_avg3 = ?,
        search_text = ?
    WHERE id = ?
  `);

  while (true) {
    const rows = selectBatch.all() as { id: string; payload: string }[];
    if (rows.length === 0) break;

    runInTransaction(() => {
      for (const row of rows) {
        let parsed: PostItem | null = null;
        try {
          parsed = JSON.parse(row.payload) as PostItem;
        } catch {
          parsed = null;
        }
        if (!parsed) {
          updateStmt.run(
            "",
            "其他",
            "",
            "市直",
            "本科及以上",
            "不限",
            0,
            "不限",
            0,
            1,
            0,
            0,
            0,
            row.id.toLowerCase() || "unknown",
            row.id
          );
          continue;
        }
        const m = extractPostIndexMeta(parsed);
        updateStmt.run(
          m.examName,
          m.province || "其他",
          m.city,
          m.regionLevel,
          m.education,
          m.majorsText || "不限",
          m.freshGradOnly,
          m.politicalStatus,
          m.minExpYears,
          m.quota,
          m.competitionRatio,
          m.cutoff2025,
          m.cutoffAvg3,
          m.searchText || row.id.toLowerCase() || "post",
          row.id
        );
      }
    });

    if (rows.length < 2000) break;
  }

  indexSearchVerified = true;
}

function parseFiniteParam(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const num = Number(raw);
  return Number.isFinite(num) ? num : fallback;
}

function parseQueryOptions(sp: URLSearchParams): QueryOptions {
  const rawQ = (sp.get("q") ?? "").trim().toLowerCase();
  const qTokens = rawQ
    ? rawQ
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];

  let province = (sp.get("province") ?? "all").trim();
  if (!province || province === "all") province = "all";
  else if (province === "国考") province = "国家公务员";

  const rawRegion = (sp.get("regionLevel") ?? "all").trim();
  const regionLevel = VALID_REGION_LEVELS.has(rawRegion) ? rawRegion : "all";

  let education = (sp.get("education") ?? "all").trim();
  if (education === "大专及以上") education = "大专";
  else if (education === "本科及以上") education = "本科";
  else if (education === "硕士及以上") education = "硕士";
  else if (education !== "大专" && education !== "本科" && education !== "硕士") {
    education = "all";
  }

  const major = (sp.get("major") ?? "").trim();
  const incUnlimitedRaw = (sp.get("includeUnlimitedMajor") ?? "1").trim().toLowerCase();
  const includeUnlimitedMajor = incUnlimitedRaw !== "0" && incUnlimitedRaw !== "false";

  const rawFresh = (sp.get("freshGrad") ?? "all").trim();
  const freshGrad =
    rawFresh === "fresh_only" || rawFresh === "non_fresh" || rawFresh === "fresh_incl"
      ? rawFresh
      : "all";

  const rawPol = (sp.get("political") ?? "all").trim();
  const political =
    rawPol === "non_party" || rawPol === "party_only" || rawPol === "party_all"
      ? rawPol
      : "all";

  const rawExp = (sp.get("expYears") ?? "all").trim();
  let expYears: number | null = null;
  if (rawExp && rawExp !== "all") {
    const parsedExp = Number(rawExp);
    if (Number.isFinite(parsedExp) && parsedExp >= 0) {
      expYears = Math.round(parsedExp);
    }
  }

  const hideRedOceanRaw = (sp.get("hideRedOcean") ?? "0").trim().toLowerCase();
  const hideRedOcean = hideRedOceanRaw === "1" || hideRedOceanRaw === "true";

  const rawTier = (sp.get("tier") ?? "all").trim();
  const tier: "all" | PostTier = VALID_TIERS.has(rawTier) ? (rawTier as PostTier) : "all";

  const simTotal = parseFiniteParam(sp.get("simTotal"), 136);
  const simXingce = parseFiniteParam(sp.get("simXingce"), 68);
  const benchmark: BenchmarkMode = sp.get("benchmark") === "avg3" ? "avg3" : "2025";

  const rawSort = (sp.get("sortBy") ?? "smart").trim();
  const sortBy: SortKey = VALID_SORTS.has(rawSort) ? (rawSort as SortKey) : "smart";

  const pageRaw = Math.floor(parseFiniteParam(sp.get("page"), 1));
  const page = Math.max(1, pageRaw);

  const pageSizeRaw = Math.floor(parseFiniteParam(sp.get("pageSize"), 24));
  const pageSize = Math.min(60, Math.max(1, pageSizeRaw));

  const summaryRaw = (sp.get("summaryOnly") ?? "0").trim().toLowerCase();
  const summaryOnly = summaryRaw === "1" || summaryRaw === "true";

  const targetPostId = (sp.get("targetPostId") ?? "").trim();

  return {
    examYear: [2025,2026,2027].includes(Number(sp.get("examYear"))) ? Number(sp.get("examYear")) : 0,
    latestSeason: sp.get("latestSeason") === "1",
    onlyMultiYear: sp.get("onlyMultiYear") === "1",
    qTokens,
    province,
    regionLevel,
    education,
    major,
    includeUnlimitedMajor,
    freshGrad,
    political,
    expYears,
    hideRedOcean,
    tier,
    simTotal,
    simXingce,
    benchmark,
    sortBy,
    page,
    pageSize,
    summaryOnly,
    targetPostId,
  };
}

function getTierThresholds(simTotal: number, simXingce: number) {
  return {
    safeDual: simTotal - BOUND_SAFE_OFFSET,
    safeSingle: simXingce - BOUND_SAFE_OFFSET,
    steadyDual: simTotal + BOUND_STEADY_OFFSET,
    steadySingle: simXingce + BOUND_STEADY_OFFSET,
    sprintDual: simTotal + BOUND_SPRINT_OFFSET,
    sprintSingle: simXingce + BOUND_SPRINT_OFFSET,
  };
}

function buildTierPredicateSql(
  tier: PostTier,
  benchmark: BenchmarkMode,
  simTotal: number,
  simXingce: number,
  preventCutoffIndex = false
): { sql: string; params: SQLParam[] } {
  const c25 = preventCutoffIndex ? "+cutoff_2025" : "cutoff_2025";
  const c =
    benchmark === "avg3"
      ? preventCutoffIndex
        ? "+cutoff_avg3"
        : "cutoff_avg3"
      : c25;
  const t = getTierThresholds(simTotal, simXingce);

  if (tier === "safe") {
    return {
      sql: `((${c25} > 100 AND ${c} < ?) OR (${c25} <= 100 AND ${c} < ?))`,
      params: [t.safeDual, t.safeSingle],
    };
  }
  if (tier === "steady") {
    return {
      sql: `((${c25} > 100 AND ${c} >= ? AND ${c} <= ?) OR (${c25} <= 100 AND ${c} >= ? AND ${c} <= ?))`,
      params: [t.safeDual, t.steadyDual, t.safeSingle, t.steadySingle],
    };
  }
  if (tier === "sprint") {
    return {
      sql: `((${c25} > 100 AND ${c} > ? AND ${c} <= ?) OR (${c25} <= 100 AND ${c} > ? AND ${c} <= ?))`,
      params: [t.steadyDual, t.sprintDual, t.steadySingle, t.sprintSingle],
    };
  }
  return {
    sql: `((${c25} > 100 AND ${c} > ?) OR (${c25} <= 100 AND ${c} > ?))`,
    params: [t.sprintDual, t.sprintSingle],
  };
}

function classifyMetaTier(
  meta: Pick<PostIndexMeta, "cutoff2025" | "cutoffAvg3">,
  benchmark: BenchmarkMode,
  simTotal: number,
  simXingce: number
): PostTier {
  const isDual = meta.cutoff2025 > 100;
  const val = benchmark === "avg3" ? meta.cutoffAvg3 : meta.cutoff2025;
  const t = getTierThresholds(simTotal, simXingce);
  const safeMax = isDual ? t.safeDual : t.safeSingle;
  const steadyMax = isDual ? t.steadyDual : t.steadySingle;
  const sprintMax = isDual ? t.sprintDual : t.sprintSingle;

  if (val < safeMax) return "safe";
  if (val <= steadyMax) return "steady";
  if (val <= sprintMax) return "sprint";
  return "reach";
}

function getMajorNeedles(major: string): string[] {
  if (!major) return [];
  if (MAJOR_SYNONYMS[major]) {
    return MAJOR_SYNONYMS[major].map((s) => s.toLowerCase());
  }
  return [major.toLowerCase()];
}

function buildBaseWhereSql(opts: QueryOptions): {
  clauses: string[];
  params: SQLParam[];
} {
  const clauses: string[] = [];
  const params: SQLParam[] = [];

  if (opts.province !== "all") {
    clauses.push("province = ?");
    params.push(opts.province);
  }

  if (opts.regionLevel !== "all") {
    clauses.push("region_level = ?");
    params.push(opts.regionLevel);
  }

  if (opts.education === "大专") {
    clauses.push("education = '大专及以上'");
  } else if (opts.education === "本科") {
    clauses.push("education IN ('大专及以上', '本科及以上')");
  }

  if (opts.major === "不限" || opts.major === "不限专业") {
    clauses.push("instr(majors_text, '不限') > 0");
  } else if (opts.major) {
    const needles = getMajorNeedles(opts.major);
    const orParts: string[] = [];
    for (const needle of needles) {
      orParts.push("instr(majors_text, ?) > 0");
      params.push(needle);
    }
    if (opts.includeUnlimitedMajor) {
      orParts.push("instr(majors_text, '不限') > 0");
      orParts.push("majors_text = ''");
    }
    clauses.push(`(${orParts.join(" OR ")})`);
  }

  if (opts.freshGrad === "fresh_only") {
    clauses.push("fresh_grad_only = 1");
  } else if (opts.freshGrad === "non_fresh") {
    clauses.push("fresh_grad_only = 0");
  }

  if (opts.political === "non_party") {
    clauses.push("political_status != '中共党员'");
  } else if (opts.political === "party_only") {
    clauses.push("political_status = '中共党员'");
  }

  if (opts.expYears !== null) {
    clauses.push("min_exp_years <= ?");
    params.push(opts.expYears);
  }

  if (opts.hideRedOcean) {
    clauses.push("competition_ratio < 120");
  }

  for (const token of opts.qTokens) {
    clauses.push("(instr(search_text, ?) > 0 OR instr(majors_text, ?) > 0)");
    params.push(token, token);
  }

  if (opts.examYear) { clauses.push("exam_year = ?"); params.push(opts.examYear); }
  if (opts.latestSeason) clauses.push("exam_year IN (2026,2027)");
  if (opts.onlyMultiYear) clauses.push("recorded_years >= 2");
  return { clauses, params };
}

function matchesBuiltinBaseFilters(entry: IndexedPostEntry, opts: QueryOptions): boolean {
  if (opts.examYear && entry.post.examYear !== opts.examYear) return false;
  if (opts.latestSeason && ![2026,2027].includes(entry.post.examYear || 0)) return false;
  if (opts.onlyMultiYear && getRealCutoffs(entry.post).recordedYears < 2) return false;

  const m = entry.meta;

  if (opts.province !== "all" && m.province !== opts.province) return false;
  if (opts.regionLevel !== "all" && m.regionLevel !== opts.regionLevel) return false;

  if (opts.education === "大专" && m.education !== "大专及以上") return false;
  if (opts.education === "本科" && m.education === "硕士及以上") return false;

  if (opts.major === "不限" || opts.major === "不限专业") {
    if (!m.majorsText.includes("不限")) return false;
  } else if (opts.major) {
    const needles = getMajorNeedles(opts.major);
    const directHit = needles.some((n) => m.majorsText.includes(n));
    const isUnlimited = m.majorsText.includes("不限") || m.majorsText === "";
    if (!directHit && !(opts.includeUnlimitedMajor && isUnlimited)) return false;
  }

  if (opts.freshGrad === "fresh_only" && m.freshGradOnly !== 1) return false;
  if (opts.freshGrad === "non_fresh" && m.freshGradOnly !== 0) return false;

  if (opts.political === "non_party" && m.politicalStatus === "中共党员") return false;
  if (opts.political === "party_only" && m.politicalStatus !== "中共党员") return false;

  if (opts.expYears !== null && m.minExpYears > opts.expYears) return false;
  if (opts.hideRedOcean && m.competitionRatio >= 120) return false;

  for (const token of opts.qTokens) {
    if (!m.searchText.includes(token) && !m.majorsText.includes(token)) return false;
  }

  return true;
}

function compareIdAsc(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareIndexedEntries(
  a: IndexedPostEntry,
  b: IndexedPostEntry,
  opts: QueryOptions
): number {
  if (opts.sortBy === "smart") {
    const yearDiff = (b.post.examYear || 0)-(a.post.examYear || 0);
    if (yearDiff) return yearDiff;
    const recordedDiff = getRealCutoffs(b.post).recordedYears-getRealCutoffs(a.post).recordedYears;
    if (recordedDiff) return recordedDiff;
    return a.meta.competitionRatio-b.meta.competitionRatio || compareIdAsc(a.post.id,b.post.id);
  }

  if (opts.sortBy === "cutoff_asc") {
    if (a.meta.cutoff2025 !== b.meta.cutoff2025) {
      return a.meta.cutoff2025 - b.meta.cutoff2025;
    }
    return compareIdAsc(a.post.id, b.post.id);
  }
  if (opts.sortBy === "cutoff_desc") {
    if (a.meta.cutoff2025 !== b.meta.cutoff2025) {
      return b.meta.cutoff2025 - a.meta.cutoff2025;
    }
    return compareIdAsc(a.post.id, b.post.id);
  }
  if (opts.sortBy === "ratio_asc") {
    if (a.meta.competitionRatio !== b.meta.competitionRatio) {
      return a.meta.competitionRatio - b.meta.competitionRatio;
    }
    return compareIdAsc(a.post.id, b.post.id);
  }
  if (opts.sortBy === "quota_desc") {
    if (a.meta.quota !== b.meta.quota) {
      return b.meta.quota - a.meta.quota;
    }
    if (a.meta.competitionRatio !== b.meta.competitionRatio) {
      return a.meta.competitionRatio - b.meta.competitionRatio;
    }
    return compareIdAsc(a.post.id, b.post.id);
  }

  // smart: locked target first -> steady -> sprint -> safe -> reach -> competitionRatio ASC -> id ASC
  if (opts.targetPostId) {
    const aLocked = a.post.id === opts.targetPostId ? 0 : 1;
    const bLocked = b.post.id === opts.targetPostId ? 0 : 1;
    if (aLocked !== bLocked) return aLocked - bLocked;
  }

  const tierA = classifyMetaTier(a.meta, opts.benchmark, opts.simTotal, opts.simXingce);
  const tierB = classifyMetaTier(b.meta, opts.benchmark, opts.simTotal, opts.simXingce);
  if (TIER_RANK[tierA] !== TIER_RANK[tierB]) {
    return TIER_RANK[tierA] - TIER_RANK[tierB];
  }
  if (a.meta.competitionRatio !== b.meta.competitionRatio) {
    return a.meta.competitionRatio - b.meta.competitionRatio;
  }
  return compareIdAsc(a.post.id, b.post.id);
}

function hydrateRowsByIds(ids: string[]): IndexedPostEntry[] {
  if (ids.length === 0) return [];
  const db = getDb();
  const ph = ids.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT id, exam_name, province, city, region_level, education, majors_text,
              fresh_grad_only, political_status, min_exp_years, quota,
              competition_ratio, cutoff_2025, cutoff_avg3, search_text, payload
       FROM custom_posts
       WHERE id IN (${ph})`
    )
    .all(...ids) as Record<string, unknown>[];

  const byId = new Map<string, IndexedPostEntry>();
  for (const r of rows) {
    try {
      const post = JSON.parse(String(r.payload)) as PostItem;
      byId.set(String(r.id), {
        post,
        meta: {
          examName: String(r.exam_name ?? ""),
          province: String(r.province ?? "其他"),
          city: String(r.city ?? ""),
          regionLevel: (String(r.region_level || "市直") as PostItem["regionLevel"]),
          education: (String(r.education || "本科及以上") as PostItem["education"]),
          majorsText: String(r.majors_text ?? ""),
          freshGradOnly: Number(r.fresh_grad_only ?? 0),
          politicalStatus: (String(r.political_status || "不限") as PostItem["politicalStatus"]),
          minExpYears: Number(r.min_exp_years ?? 0),
          quota: Number(r.quota ?? 1),
          competitionRatio: Number(r.competition_ratio ?? 0),
          cutoff2025: Number(r.cutoff_2025 ?? 0),
          cutoffAvg3: Number(r.cutoff_avg3 ?? 0),
          searchText: String(r.search_text ?? ""),
        },
      });
    } catch {
      // Skip malformed row
    }
  }

  const ordered: IndexedPostEntry[] = [];
  for (const id of ids) {
    const entry = byId.get(id);
    if (entry) ordered.push(entry);
  }
  return ordered;
}

function fetchCustomWindow(
  opts: QueryOptions,
  baseClauses: string[],
  baseParams: SQLParam[],
  customTierCounts: TierCounts,
  startIdx: number,
  limit: number
): IndexedPostEntry[] {
  if (limit <= 0) return [];
  const db = getDb();

  // Build non-smart sort queries (2-phase: lightweight ID fetch -> hydrate <= 84 payloads)
  if (opts.sortBy !== "smart") {
    const clauses = [...baseClauses];
    const params = [...baseParams];
    if (opts.tier !== "all") {
      const tp = buildTierPredicateSql(opts.tier, opts.benchmark, opts.simTotal, opts.simXingce);
      clauses.push(tp.sql);
      params.push(...tp.params);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const avoidOrderIndex = opts.qTokens.length > 0 || Boolean(opts.major);
    const c25Order = avoidOrderIndex ? "+cutoff_2025" : "cutoff_2025";
    const ratioOrder = avoidOrderIndex ? "+competition_ratio" : "competition_ratio";
    const orderSql =
      opts.sortBy === "cutoff_asc"
        ? `ORDER BY ${c25Order} ASC, id ASC`
        : opts.sortBy === "cutoff_desc"
        ? `ORDER BY ${c25Order} DESC, id ASC`
        : opts.sortBy === "ratio_asc"
        ? `ORDER BY ${ratioOrder} ASC, id ASC`
        : "ORDER BY quota DESC, competition_ratio ASC, id ASC";

    const idRows = db
      .prepare(`SELECT id FROM custom_posts ${whereSql} ${orderSql} LIMIT ? OFFSET ?`)
      .all(...params, limit, startIdx) as { id: string }[];

    return hydrateRowsByIds(idRows.map((r) => r.id));
  }

  // Smart sort: locked target post (if matched in custom_posts) -> steady -> sprint -> safe -> reach
  // Each tier bucket orders by competition_ratio ASC, id ASC (leverages idx_cp_ratio!)
  let lockedId: string | null = null;
  let lockedTier: PostTier | null = null;

  if (opts.targetPostId) {
    const lockClauses = ["id = ?", ...baseClauses];
    const lockParams: SQLParam[] = [opts.targetPostId, ...baseParams];
    if (opts.tier !== "all") {
      const tp = buildTierPredicateSql(opts.tier, opts.benchmark, opts.simTotal, opts.simXingce);
      lockClauses.push(tp.sql);
      lockParams.push(...tp.params);
    }
    const lockRow = db
      .prepare(
        `SELECT id, cutoff_2025, cutoff_avg3 FROM custom_posts WHERE ${lockClauses.join(" AND ")} LIMIT 1`
      )
      .get(...lockParams) as
      | { id: string; cutoff_2025: number; cutoff_avg3: number }
      | undefined;

    if (lockRow) {
      lockedId = lockRow.id;
      lockedTier = classifyMetaTier(
        {
          cutoff2025: Number(lockRow.cutoff_2025 ?? 0),
          cutoffAvg3: Number(lockRow.cutoff_avg3 ?? 0),
        },
        opts.benchmark,
        opts.simTotal,
        opts.simXingce
      );
    }
  }

  const collectedIds: string[] = [];
  let remainingOffset = startIdx;
  let remainingNeed = limit;

  if (lockedId) {
    if (remainingOffset === 0) {
      collectedIds.push(lockedId);
      remainingNeed -= 1;
    } else {
      remainingOffset -= 1;
    }
  }

  if (remainingNeed > 0) {
    const buckets: PostTier[] =
      opts.tier === "all" ? ["steady", "sprint", "safe", "reach"] : [opts.tier];

    for (const bucket of buckets) {
      if (remainingNeed <= 0) break;
      const rawCount = customTierCounts[bucket];
      const bucketCount = lockedId && lockedTier === bucket ? Math.max(0, rawCount - 1) : rawCount;
      if (bucketCount <= 0) continue;

      if (remainingOffset >= bucketCount) {
        remainingOffset -= bucketCount;
        continue;
      }

      const take = Math.min(remainingNeed, bucketCount - remainingOffset);
      // When unfiltered, force covering index idx_cp_ratio_cov instead of MULTI-INDEX OR on cutoff_2025
      const preventCutoffIdx = baseClauses.length === 0;
      const tp = buildTierPredicateSql(
        bucket,
        opts.benchmark,
        opts.simTotal,
        opts.simXingce,
        preventCutoffIdx
      );
      const clauses = [...baseClauses, tp.sql];
      const params: SQLParam[] = [...baseParams, ...tp.params];
      if (lockedId) {
        clauses.push("id != ?");
        params.push(lockedId);
      }

      const idRows = db
        .prepare(
          `SELECT id FROM custom_posts WHERE ${clauses.join(" AND ")} ORDER BY competition_ratio ASC, id ASC LIMIT ? OFFSET ?`
        )
        .all(...params, take, remainingOffset) as { id: string }[];

      for (const r of idRows) {
        collectedIds.push(r.id);
      }
      remainingNeed -= idRows.length;
      remainingOffset = 0;
    }
  }

  return hydrateRowsByIds(collectedIds);
}

function mergeSortedEntries(
  left: IndexedPostEntry[],
  right: IndexedPostEntry[],
  opts: QueryOptions
): IndexedPostEntry[] {
  const out: IndexedPostEntry[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (compareIndexedEntries(left[i], right[j], opts) <= 0) {
      out.push(left[i++]);
    } else {
      out.push(right[j++]);
    }
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}

function parseCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function normalizeRegionLevel(raw: string): PostItem["regionLevel"] {
  if (/中央|部委|国家/.test(raw)) return "中央/部委";
  if (/省直|省级|省委|省政府|省厅/.test(raw)) return "省直";
  if (/基层|县|乡|镇|街道|村/.test(raw)) return "基层/县乡";
  return "市直";
}

function normalizeEducation(raw: string): PostItem["education"] {
  if (/硕士|研究生|博士/.test(raw)) return "硕士及以上";
  if (/大专|专科/.test(raw)) return "大专及以上";
  return "本科及以上";
}

function normalizePolitical(raw: string): PostItem["politicalStatus"] {
  return /党员/.test(raw) ? "中共党员" : "不限";
}

function parseBoolFlag(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  const s = String(raw ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "是" || /仅限应届|限应届|应届生/.test(s);
}

function parseNumberOrDefault(raw: unknown, fallback: number): number {
  const cleaned = String(raw ?? "").replace(/[,，%\s人倍年分]/g, "").replace(/:1$/, "");
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function parseMajors(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const arr = raw.map((x) => String(x).trim()).filter(Boolean);
    return arr.length > 0 ? arr : ["不限专业"];
  }
  const s = String(raw ?? "").trim();
  if (!s) return ["不限专业"];
  const parts = s
    .split(/[、，,;；/|]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : ["不限专业"];
}

function normalizePostObject(
  raw: Record<string, unknown>,
  idx: number
): { post?: PostItem; warning?: string } {
  const pick = (...keys: string[]): unknown => {
    for (const k of keys) {
      if (raw[k] !== undefined && String(raw[k]).trim() !== "") return raw[k];
    }
    return undefined;
  };

  const department = String(
    pick("department", "招录机关", "单位名称", "部门", "招录单位") ?? ""
  ).trim();
  const positionName = String(
    pick("positionName", "职位名称", "岗位名称", "职位", "岗位") ?? ""
  ).trim();

  if (!department && !positionName) {
    return { warning: `第 ${idx + 1} 行缺少招录机关或职位名称，已跳过` };
  }

  const quota = Math.max(
    1,
    Math.round(parseNumberOrDefault(pick("quota", "招考人数", "招录人数", "录用计划", "计划数"), 1))
  );
  const applicantCount2025 = Math.round(
    parseNumberOrDefault(
      pick("applicantCount2025", "报名人数", "2025报名人数", "过审人数"),
      quota * 35
    )
  );
  const rawRatio = pick("competitionRatio", "竞争比", "报录比");
  const competitionRatio =
    rawRatio !== undefined
      ? Number(parseNumberOrDefault(rawRatio, applicantCount2025 / quota).toFixed(1))
      : Number((applicantCount2025 / quota).toFixed(1));

  const cutoff2025 = Number(
    parseNumberOrDefault(
      pick("interviewCutoff2025", "2025进面分", "进面分", "最低进面分"),
      0
    ).toFixed(1)
  );
  const cutoff2024 = Number(
    parseNumberOrDefault(pick("interviewCutoff2024", "2024进面分"), 0).toFixed(1)
  );
  const cutoff2023 = Number(
    parseNumberOrDefault(pick("interviewCutoff2023", "2023进面分"), 0).toFixed(1)
  );

  const city = String(pick("city", "工作地点", "城市", "地区", "考区") ?? "省会/市直").trim();
  const rawLevel = String(pick("regionLevel", "层级", "机构层级", "部门层级") ?? department);

  const post: PostItem = {
    id: String(pick("id") ?? uid("post")).trim(),
    examName: String(pick("examName", "考试名称", "考试", "批次") ?? "自导入公考职位表").trim(),
    department: department || "招录单位未填",
    positionName: positionName || "综合管理岗",
    code: String(pick("code", "职位代码", "岗位代码", "代码") ?? `IMP${String(idx + 1).padStart(4, "0")}`).trim(),
    city,
    regionLevel: normalizeRegionLevel(rawLevel),
    quota,
    education: normalizeEducation(String(pick("education", "学历", "学历要求") ?? "本科及以上")),
    majors: parseMajors(pick("majors", "专业", "专业要求")),
    freshGradOnly: parseBoolFlag(pick("freshGradOnly", "仅限应届", "应届", "应届要求")),
    politicalStatus: normalizePolitical(
      String(pick("politicalStatus", "政治面貌") ?? "不限")
    ),
    minExpYears: Math.round(
      parseNumberOrDefault(pick("minExpYears", "基层工作年限", "工作年限"), 0)
    ),
    applicantCount2025,
    competitionRatio,
    interviewCutoff2025: cutoff2025,
    interviewCutoff2024: cutoff2024,
    interviewCutoff2023: cutoff2023,
    notes: String(pick("notes", "备注", "其他条件") ?? "用户批量导入职位").trim(),
  };

  post.examYear = Number(pick("examYear", "招考年度")) || Number(post.examName.match(/20\d{2}/)?.[0]) || undefined;
  post.interviewCutoff2026 = parseNumberOrDefault(pick("interviewCutoff2026", "2026进面分"), 0) || null;
  if (raw.realCutoffs && typeof raw.realCutoffs === "object") post.realCutoffs = raw.realCutoffs as PostItem["realCutoffs"];
  post.realCutoffs = getRealCutoffs(post);
  return { post };
}

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  try {
    ensurePostIndexPopulated();
    const db = getDb();
    const opts = parseQueryOptions(req.nextUrl.searchParams);

    // 1. Check which builtin IDs are overridden in custom_posts (O(24 log N) primary key lookup)
    const overriddenRows = db
      .prepare(`SELECT id FROM custom_posts WHERE id IN (${BUILTIN_ID_PLACEHOLDERS})`)
      .all(...BUILTIN_IDS) as { id: string }[];
    const overriddenSet = new Set(overriddenRows.map((r) => r.id));
    const activeBuiltins = BUILTIN_INDEXED.filter((entry) => !overriddenSet.has(entry.post.id));

    // 2. Province facets via covering index scan on idx_cp_province (< 2ms on 50k rows)
    const dbProvRows = db
      .prepare("SELECT province, COUNT(*) AS count FROM custom_posts GROUP BY province")
      .all() as { province: string; count: number }[];

    const facetMap = new Map<string, number>();
    let customCount = 0;
    for (const row of dbProvRows) {
      const prov = row.province || "其他";
      const cnt = Number(row.count ?? 0);
      customCount += cnt;
      facetMap.set(prov, (facetMap.get(prov) ?? 0) + cnt);
    }
    for (const entry of activeBuiltins) {
      const prov = entry.meta.province || "其他";
      facetMap.set(prov, (facetMap.get(prov) ?? 0) + 1);
    }

    const provinceFacets: ProvinceFacet[] = Array.from(facetMap.entries())
      .map(([province, count]) => ({ province, count }))
      .sort((a, b) => {
        if (a.province === "其他" && b.province !== "其他") return 1;
        if (b.province === "其他" && a.province !== "其他") return -1;
        if (b.count !== a.count) return b.count - a.count;
        return compareIdAsc(a.province, b.province);
      });

    const total = customCount + activeBuiltins.length;

    // Fast path for CommandCockpit / overview summary
    if (opts.summaryOnly) {
      return NextResponse.json({
        ok: true,
        summaryOnly: true,
        total,
        builtinCount: BUILTIN_POSTS.length,
        customCount,
        provinceFacets,
        queryMs: Number((performance.now() - startedAt).toFixed(1)),
      });
    }

    // 3. Base SQL WHERE (all filters except tier) + single-pass tierCounts aggregation
    const { clauses: baseClauses, params: baseParams } = buildBaseWhereSql(opts);
    const baseWhereSql = baseClauses.length > 0 ? `WHERE ${baseClauses.join(" AND ")}` : "";
    const cCol = opts.benchmark === "avg3" ? "cutoff_avg3" : "cutoff_2025";
    const t = getTierThresholds(opts.simTotal, opts.simXingce);

    interface LightCustomRow {
      id: string;
      cutoff_2025: number;
      cutoff_avg3: number;
      competition_ratio: number;
      quota: number;
      tier: PostTier;
    }

    // For full-table keyword search without province narrowing, do ONE scan for both tierCounts + sorting
    const useSingleScanTextSearch = opts.sortBy !== "smart" && opts.qTokens.length > 0 && opts.province === "all";
    let singleScanMatchedRows: LightCustomRow[] | null = null;
    const customTierCounts: TierCounts = {
      safe: 0,
      steady: 0,
      sprint: 0,
      reach: 0,
      redOcean: 0,
    };
    let eligibleCustomTotal = 0;

    if (useSingleScanTextSearch) {
      const rawLight = db
        .prepare(
          `SELECT id, cutoff_2025, cutoff_avg3, competition_ratio, quota
           FROM custom_posts
           ${baseWhereSql}`
        )
        .all(...baseParams) as {
        id: string;
        cutoff_2025: number;
        cutoff_avg3: number;
        competition_ratio: number;
        quota: number;
      }[];

      eligibleCustomTotal = rawLight.length;
      singleScanMatchedRows = [];
      for (const r of rawLight) {
        const c25 = Number(r.cutoff_2025 ?? 0);
        const avg3 = Number(r.cutoff_avg3 ?? 0);
        const ratio = Number(r.competition_ratio ?? 0);
        const quota = Number(r.quota ?? 1);
        const rowTier = classifyMetaTier(
          { cutoff2025: c25, cutoffAvg3: avg3 },
          opts.benchmark,
          opts.simTotal,
          opts.simXingce
        );
        customTierCounts[rowTier] += 1;
        if (ratio >= 120) customTierCounts.redOcean += 1;
        if (opts.tier === "all" || opts.tier === rowTier) {
          singleScanMatchedRows.push({
            id: String(r.id),
            cutoff_2025: c25,
            cutoff_avg3: avg3,
            competition_ratio: ratio,
            quota,
            tier: rowTier,
          });
        }
      }
    } else {
      const aggRow = db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND ${cCol} < ?) OR (cutoff_2025 <= 100 AND ${cCol} < ?) THEN 1 ELSE 0 END), 0) AS safe_cnt,
             COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND ${cCol} >= ? AND ${cCol} <= ?) OR (cutoff_2025 <= 100 AND ${cCol} >= ? AND ${cCol} <= ?) THEN 1 ELSE 0 END), 0) AS steady_cnt,
             COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND ${cCol} > ? AND ${cCol} <= ?) OR (cutoff_2025 <= 100 AND ${cCol} > ? AND ${cCol} <= ?) THEN 1 ELSE 0 END), 0) AS sprint_cnt,
             COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND ${cCol} > ?) OR (cutoff_2025 <= 100 AND ${cCol} > ?) THEN 1 ELSE 0 END), 0) AS reach_cnt,
             COALESCE(SUM(CASE WHEN competition_ratio >= 120 THEN 1 ELSE 0 END), 0) AS red_ocean_cnt
           FROM custom_posts
           ${baseWhereSql}`
        )
        .get(
          t.safeDual,
          t.safeSingle,
          t.safeDual,
          t.steadyDual,
          t.safeSingle,
          t.steadySingle,
          t.steadyDual,
          t.sprintDual,
          t.steadySingle,
          t.sprintSingle,
          t.sprintDual,
          t.sprintSingle,
          ...baseParams
        ) as Record<string, number> | undefined;

      customTierCounts.safe = Number(aggRow?.safe_cnt ?? 0);
      customTierCounts.steady = Number(aggRow?.steady_cnt ?? 0);
      customTierCounts.sprint = Number(aggRow?.sprint_cnt ?? 0);
      customTierCounts.reach = Number(aggRow?.reach_cnt ?? 0);
      customTierCounts.redOcean = Number(aggRow?.red_ocean_cnt ?? 0);
      eligibleCustomTotal = Number(aggRow?.total ?? 0);
    }

    const getCustomWindow = (startIdx: number, limit: number): IndexedPostEntry[] => {
      if (limit <= 0) return [];
      if (opts.sortBy === "smart") {
        const clauses = [...baseClauses]; const params = [...baseParams];
        if (opts.tier !== "all") { const predicate = buildTierPredicateSql(opts.tier, opts.benchmark, opts.simTotal, opts.simXingce); clauses.push(predicate.sql); params.push(...predicate.params); }
        const rows = db.prepare(`SELECT id FROM custom_posts ${clauses.length ? "WHERE " + clauses.join(" AND ") : ""} ORDER BY exam_year DESC, (recorded_years > 0) DESC, recorded_years DESC, competition_ratio ASC, id ASC LIMIT ? OFFSET ?`).all(...params, limit, startIdx) as {id:string}[];
        return hydrateRowsByIds(rows.map(r => r.id));
      }
      if (singleScanMatchedRows !== null) {
        singleScanMatchedRows.sort((a, b) => {
          if (opts.sortBy === "cutoff_asc") {
            return a.cutoff_2025 !== b.cutoff_2025
              ? a.cutoff_2025 - b.cutoff_2025
              : compareIdAsc(a.id, b.id);
          }
          if (opts.sortBy === "cutoff_desc") {
            return a.cutoff_2025 !== b.cutoff_2025
              ? b.cutoff_2025 - a.cutoff_2025
              : compareIdAsc(a.id, b.id);
          }
          if (opts.sortBy === "ratio_asc") {
            return a.competition_ratio !== b.competition_ratio
              ? a.competition_ratio - b.competition_ratio
              : compareIdAsc(a.id, b.id);
          }
          if (opts.sortBy === "quota_desc") {
            if (a.quota !== b.quota) return b.quota - a.quota;
            if (a.competition_ratio !== b.competition_ratio) {
              return a.competition_ratio - b.competition_ratio;
            }
            return compareIdAsc(a.id, b.id);
          }
          if (opts.targetPostId) {
            const aLocked = a.id === opts.targetPostId ? 0 : 1;
            const bLocked = b.id === opts.targetPostId ? 0 : 1;
            if (aLocked !== bLocked) return aLocked - bLocked;
          }
          if (TIER_RANK[a.tier] !== TIER_RANK[b.tier]) {
            return TIER_RANK[a.tier] - TIER_RANK[b.tier];
          }
          if (a.competition_ratio !== b.competition_ratio) {
            return a.competition_ratio - b.competition_ratio;
          }
          return compareIdAsc(a.id, b.id);
        });
        const slicedIds = singleScanMatchedRows
          .slice(startIdx, startIdx + limit)
          .map((r) => r.id);
        return hydrateRowsByIds(slicedIds);
      }
      return fetchCustomWindow(
        opts,
        baseClauses,
        baseParams,
        customTierCounts,
        startIdx,
        limit
      );
    };

    // 4. Filter active builtin posts in memory (<= 24 items) & merge tierCounts
    const tierCounts: TierCounts = { ...customTierCounts };
    const eligibleBuiltins: IndexedPostEntry[] = [];
    const matchedBuiltins: IndexedPostEntry[] = [];

    for (const entry of activeBuiltins) {
      if (!matchesBuiltinBaseFilters(entry, opts)) continue;
      eligibleBuiltins.push(entry);
      const entryTier = classifyMetaTier(entry.meta, opts.benchmark, opts.simTotal, opts.simXingce);
      tierCounts[entryTier] += 1;
      if (entry.meta.competitionRatio >= 120) {
        tierCounts.redOcean += 1;
      }
      if (opts.tier === "all" || opts.tier === entryTier) {
        matchedBuiltins.push(entry);
      }
    }

    const eligibleTotal = eligibleCustomTotal + eligibleBuiltins.length;
    const matchedTotal = opts.tier === "all" ? eligibleTotal : tierCounts[opts.tier];
    const totalPages = Math.max(1, Math.ceil(matchedTotal / opts.pageSize));
    const safePage = Math.min(opts.page, totalPages);
    const offset = (safePage - 1) * opts.pageSize;

    // 5. Fetch exact paginated window merging SQLite + matchedBuiltins
    let pagePosts: PostItem[] = [];

    if (matchedTotal > 0) {
      if (matchedBuiltins.length === 0) {
        const customRows = getCustomWindow(offset, opts.pageSize);
        pagePosts = customRows.map((entry) => entry.post);
      } else {
        matchedBuiltins.sort((a, b) => compareIndexedEntries(a, b, opts));
        const mLen = matchedBuiltins.length;
        const startIdx = Math.max(0, offset - mLen);
        const needCustom = offset + opts.pageSize - startIdx;

        const customWindow = getCustomWindow(startIdx, needCustom);

        if (customWindow.length === 0) {
          if (startIdx === 0) {
            pagePosts = matchedBuiltins
              .slice(offset, offset + opts.pageSize)
              .map((entry) => entry.post);
          } else {
            pagePosts = [];
          }
        } else {
          let prefixCount = 0;
          let builtinsInWindow = matchedBuiltins;
          if (startIdx > 0) {
            const pivot = customWindow[0];
            let beforeCount = 0;
            const afterBuiltins: IndexedPostEntry[] = [];
            for (const b of matchedBuiltins) {
              if (compareIndexedEntries(b, pivot, opts) < 0) {
                beforeCount += 1;
              } else {
                afterBuiltins.push(b);
              }
            }
            prefixCount = startIdx + beforeCount;
            builtinsInWindow = afterBuiltins;
          }

          const merged = mergeSortedEntries(customWindow, builtinsInWindow, opts);
          const sliceStart = Math.max(0, offset - prefixCount);
          pagePosts = merged
            .slice(sliceStart, sliceStart + opts.pageSize)
            .map((entry) => entry.post);
        }
      }
    }

    return NextResponse.json({
      ok: true,
      posts: pagePosts,
      total,
      matchedTotal,
      eligibleTotal,
      builtinCount: BUILTIN_POSTS.length,
      customCount,
      page: safePage,
      pageSize: opts.pageSize,
      totalPages,
      tierCounts,
      provinceFacets,
      queryMs: Number((performance.now() - startedAt).toFixed(1)),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "加载职位库失败",
      },
      { status: 500 }
    );
  }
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

    const warnings: string[] = [];
    const validPosts: PostItem[] = [];
    let skippedCount = 0;

    // Direct array payload { posts: [...] }
    if (Array.isArray(body.posts)) {
      body.posts.forEach((item, idx) => {
        if (!item || typeof item !== "object") {
          skippedCount++;
          warnings.push(`第 ${idx + 1} 条不是合法职位对象，已跳过`);
          return;
        }
        const res = normalizePostObject(item as Record<string, unknown>, idx);
        if (res.post) validPosts.push(res.post);
        else {
          skippedCount++;
          if (res.warning) warnings.push(res.warning);
        }
      });
    } else {
      const content =
        typeof body.content === "string"
          ? body.content.trim()
          : typeof body.csv === "string"
          ? body.csv.trim()
          : "";

      if (!content) {
        return NextResponse.json(
          { ok: false, error: "请提供 CSV/JSON 职位表文本（content）或 posts 数组" },
          { status: 400 }
        );
      }

      const explicitFormat =
        body.format === "json" || body.format === "csv" ? body.format : undefined;
      const inferredFormat: "json" | "csv" =
        explicitFormat ?? (/^[\[{]/.test(content) ? "json" : "csv");

      if (inferredFormat === "json") {
        let parsed: unknown;
        try {
          parsed = JSON.parse(content);
        } catch {
          return NextResponse.json(
            { ok: false, error: "职位表 JSON 解析失败，请检查格式语法。" },
            { status: 400 }
          );
        }

        const list = Array.isArray(parsed)
          ? parsed
          : parsed &&
            typeof parsed === "object" &&
            Array.isArray((parsed as Record<string, unknown>).posts)
          ? ((parsed as Record<string, unknown>).posts as unknown[])
          : [parsed];

        list.forEach((item, idx) => {
          if (!item || typeof item !== "object") {
            skippedCount++;
            warnings.push(`第 ${idx + 1} 条不是合法对象，已跳过`);
            return;
          }
          const res = normalizePostObject(item as Record<string, unknown>, idx);
          if (res.post) validPosts.push(res.post);
          else {
            skippedCount++;
            if (res.warning) warnings.push(res.warning);
          }
        });
      } else {
        // CSV parsing
        const rows = parseCsvRows(content);
        if (rows.length < 2) {
          return NextResponse.json(
            {
              ok: false,
              error: "CSV 职位表至少需要包含 1 行表头和 1 行职位数据。",
            },
            { status: 400 }
          );
        }

        const headers = rows[0].map((h) => h.trim());
        for (let r = 1; r < rows.length; r++) {
          const cells = rows[r];
          const record: Record<string, unknown> = {};
          headers.forEach((header, colIdx) => {
            if (header) {
              record[header] = cells[colIdx] ?? "";
            }
          });
          const res = normalizePostObject(record, r);
          if (res.post) validPosts.push(res.post);
          else {
            skippedCount++;
            if (res.warning) warnings.push(res.warning);
          }
        }
      }
    }

    if (validPosts.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "未能解析出有效职位记录，请检查表头字段（如 招录机关/职位名称/城市/学历/进面分）。",
          warnings,
        },
        { status: 400 }
      );
    }

    const importedCount = insertCustomPosts(validPosts);

    return NextResponse.json({
      ok: true,
      importedCount,
      skippedCount,
      warnings: warnings.slice(0, 50),
      posts: validPosts.slice(0, 200),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "导入职位表失败",
      },
      { status: 500 }
    );
  }
}
