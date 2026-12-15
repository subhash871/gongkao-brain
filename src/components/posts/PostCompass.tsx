"use client";
import { getRealCutoffs } from "@/lib/post-cutoffs";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  Filter,
  Globe,
  Landmark,
  Lock,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  SectionTitle,
  MobileSheet,
  useMobileLayout,
  type Tone,
} from "@/components/ui/primitives";
import { LiveWebSearchPanel } from "@/components/search/LiveWebSearchPanel";
import type { AnalyticsSummary } from "@/lib/analytics";
import { cn, uid } from "@/lib/utils";
import type { PostItem, UserProfile } from "@/types/domain";

type PostTier = "sprint" | "steady" | "safe" | "reach";
type EducationFilter = "all" | "大专" | "本科" | "硕士";
type FreshGradFilter = "all" | "fresh_incl" | "fresh_only" | "non_fresh";
type PoliticalFilter = "all" | "non_party" | "party_all" | "party_only";
type RegionFilter = "all" | PostItem["regionLevel"];
type SortKey = "smart" | "cutoff_asc" | "cutoff_desc" | "ratio_asc" | "quota_desc";

interface ProfilePayload {
  profile: UserProfile;
  analytics?: AnalyticsSummary;
}

interface ProvinceFacet {
  province: string;
  count: number;
}

interface TierCounts {
  sprint: number;
  steady: number;
  safe: number;
  reach: number;
  redOcean: number;
}

interface PostsApiResponse {
  ok?: boolean;
  error?: string;
  posts?: unknown[];
  total?: number;
  matchedTotal?: number;
  eligibleTotal?: number;
  builtinCount?: number;
  customCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  tierCounts?: Partial<TierCounts>;
  provinceFacets?: unknown[];
  queryMs?: number;
}

const MAJOR_PRESETS = ["不限", "法学", "计算机", "汉语言", "财会", "经济学", "公共管理"];
const REGION_LEVELS: PostItem["regionLevel"][] = ["中央/部委", "省直", "市直", "基层/县乡"];
const PAGE_SIZE = 24;
const COLLAPSED_PROVINCE_LIMIT = 10;

const EMPTY_TIER_COUNTS: TierCounts = {
  sprint: 0,
  steady: 0,
  safe: 0,
  reach: 0,
  redOcean: 0,
};

function fmtCount(n: number): string {
  const safe = Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  return safe.toLocaleString("zh-CN");
}

function buildPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

function safeFiniteNumber(value: unknown, fallback: number, min?: number): number {
  let num: number;
  if (typeof value === "number") {
    num = value;
  } else if (typeof value === "string") {
    const cleaned = value.trim().replace(/[,，%\s人倍年分]/g, "").replace(/:1$/i, "");
    num = cleaned === "" ? Number.NaN : Number(cleaned);
  } else {
    num = Number.NaN;
  }
  if (!Number.isFinite(num)) return fallback;
  if (min !== undefined && num < min) return fallback;
  return num;
}

function safeString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (value === null || value === undefined) return fallback;
  const str = String(value).trim();
  return str.length > 0 ? str : fallback;
}

function safeMajors(value: unknown): string[] {
  if (Array.isArray(value)) {
    const arr = value
      .map((item) => (item === null || item === undefined ? "" : String(item).trim()))
      .filter(Boolean);
    return arr.length > 0 ? arr : ["不限"];
  }
  if (typeof value === "string" && value.trim()) {
    const arr = value
      .split(/[\/、，,;；|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return arr.length > 0 ? arr : ["不限"];
  }
  return ["不限"];
}

function normalizeRegionLevel(raw: string): PostItem["regionLevel"] {
  if (raw.includes("中央") || raw.includes("部委") || raw.includes("国家")) return "中央/部委";
  if (raw.includes("省")) return "省直";
  if (raw.includes("市")) return "市直";
  return "基层/县乡";
}

function normalizeEducation(raw: string): PostItem["education"] {
  if (raw.includes("硕士") || raw.includes("研究生") || raw.includes("博士")) return "硕士及以上";
  if (raw.includes("大专") || raw.includes("专科")) return "大专及以上";
  return "本科及以上";
}

function normalizePolitical(raw: string): PostItem["politicalStatus"] {
  return raw.includes("党员") ? "中共党员" : "不限";
}

function parseBool(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  return (
    v === "是" ||
    v === "true" ||
    v === "1" ||
    v === "yes" ||
    v.includes("仅限") ||
    v.includes("限应届")
  );
}

function sanitizePost(raw: unknown, idx: number): PostItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;

  const quota = Math.max(1, Math.round(safeFiniteNumber(item.quota, 1, 1)));
  const c25Raw = safeFiniteNumber(item.interviewCutoff2025 ?? item.cutoff2025, 0, 0.1);
  const interviewCutoff2025 = Number(c25Raw.toFixed(1));
  const c24Raw = safeFiniteNumber(
    item.interviewCutoff2024 ?? item.cutoff2024,
    0,
    0.1
  );
  const interviewCutoff2024 = Number(c24Raw.toFixed(1));
  const c23Raw = safeFiniteNumber(
    item.interviewCutoff2023 ?? item.cutoff2023,
    0,
    0.1
  );
  const interviewCutoff2023 = Number(c23Raw.toFixed(1));

  const ratioFallback = 45;
  const appMaybe = safeFiniteNumber(item.applicantCount2025, -1, 0);
  const ratioMaybe = safeFiniteNumber(item.competitionRatio, -1, 0);

  let competitionRatio: number;
  let applicantCount2025: number;

  if (ratioMaybe > 0 && appMaybe > 0) {
    competitionRatio = Number(ratioMaybe.toFixed(1));
    applicantCount2025 = Math.round(appMaybe);
  } else if (ratioMaybe > 0) {
    competitionRatio = Number(ratioMaybe.toFixed(1));
    applicantCount2025 = Math.max(quota, Math.round(competitionRatio * quota));
  } else if (appMaybe > 0) {
    applicantCount2025 = Math.round(appMaybe);
    competitionRatio = Number((applicantCount2025 / quota).toFixed(1));
  } else {
    competitionRatio = ratioFallback;
    applicantCount2025 = Math.max(quota, Math.round(ratioFallback * quota));
  }

  const freshRaw = item.freshGradOnly;
  const freshGradOnly =
    typeof freshRaw === "boolean"
      ? freshRaw
      : typeof freshRaw === "string"
      ? parseBool(freshRaw)
      : Boolean(freshRaw);

  return {
    realCutoffs: getRealCutoffs(item as Partial<PostItem>),
    examYear: typeof item.examYear === "number" ? item.examYear : undefined,
    interviewCutoff2026: typeof item.interviewCutoff2026 === "number" ? item.interviewCutoff2026 : null,
    id: safeString(item.id, `post_safe_${idx + 1}`),
    examName: safeString(item.examName, "公务员招录职位"),
    department: safeString(item.department, "招录单位"),
    positionName: safeString(item.positionName, `招录岗位 #${idx + 1}`),
    code: safeString(item.code, `POST${String(idx + 1).padStart(4, "0")}`),
    city: safeString(item.city, "待补充"),
    regionLevel: normalizeRegionLevel(safeString(item.regionLevel, "市直")),
    quota,
    education: normalizeEducation(safeString(item.education, "本科及以上")),
    majors: safeMajors(item.majors),
    freshGradOnly,
    politicalStatus: normalizePolitical(safeString(item.politicalStatus, "不限")),
    minExpYears: Math.max(0, Math.round(safeFiniteNumber(item.minExpYears, 0, 0))),
    applicantCount2025,
    competitionRatio,
    interviewCutoff2025,
    interviewCutoff2024,
    interviewCutoff2023,
    notes: safeString(item.notes, ""),
  };
}

function sanitizeProvinceFacets(raw: unknown): ProvinceFacet[] {
  if (!Array.isArray(raw)) return [];
  const list: ProvinceFacet[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const province = safeString(obj.province, "");
    const count = Math.max(0, Math.round(safeFiniteNumber(obj.count, 0, 0)));
    if (province && count > 0) {
      list.push({ province, count });
    }
  }
  return list;
}

function sanitizeTierCounts(raw: Partial<TierCounts> | undefined): TierCounts {
  if (!raw || typeof raw !== "object") return { ...EMPTY_TIER_COUNTS };
  return {
    sprint: Math.max(0, Math.round(safeFiniteNumber(raw.sprint, 0, 0))),
    steady: Math.max(0, Math.round(safeFiniteNumber(raw.steady, 0, 0))),
    safe: Math.max(0, Math.round(safeFiniteNumber(raw.safe, 0, 0))),
    reach: Math.max(0, Math.round(safeFiniteNumber(raw.reach, 0, 0))),
    redOcean: Math.max(0, Math.round(safeFiniteNumber(raw.redOcean, 0, 0))),
  };
}

const SAMPLE_CSV = `考试名称,招录单位,职位名称,职位代码,城市,层级,招录人数,学历要求,专业要求,仅限应届,政治面貌,最低基层年限,报名人数,竞争比,2025进面分,2024进面分,2023进面分,备注
2027省考联考,省数字政务局,算法治理与数据要素处一级科员,33010018,省会城市,省直,2,本科及以上,计算机类/软件工程/数据科学,否,不限,0,156,78,136.4,135.1,134.0,需熟悉政务系统项目管理
2027省考联考,某市财政局,预算绩效评价科一级科员,33020045,地级市主城,市直,3,本科及以上,财政学/会计学/经济学,是,不限,0,126,42,132.8,131.6,130.5,限应届毕业生报考，专业口径精准
2027省考联考,某市司法局,行政复议与应诉科一级科员,33020089,地级市主城,市直,2,本科及以上,法学类,否,中共党员,0,104,52,134.2,133.0,132.1,须通过国家统一法律职业资格考试A证
2027省考联考,某高新区管委会,综合治理与应急保障一级科员,33050112,强县新城,基层/县乡,4,大专及以上,不限,否,不限,0,580,145,131.6,130.4,129.2,专业不限竞争比偏高，服务期5年`;

function extractPosts(data: unknown): PostItem[] {
  let rawList: unknown[] = [];
  if (Array.isArray(data)) {
    rawList = data;
  } else if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.posts)) rawList = obj.posts;
    else if (Array.isArray(obj.items)) rawList = obj.items;
  }

  const safeList: PostItem[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const cleaned = sanitizePost(rawList[i], i);
    if (cleaned) safeList.push(cleaned);
  }
  return safeList;
}

function syncTopbarMission(profile: Partial<UserProfile>) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("gongkao-profile-updated", { detail: profile }));
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parsePostsInput(
  rawText: string
): { posts: PostItem[]; format: "csv" | "json"; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { posts: [], format: "csv", error: "请先粘贴或上传 CSV / JSON 职位表数据" };
  }

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const rawArr = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === "object" && Array.isArray((parsed as { posts?: unknown[] }).posts)
        ? (parsed as { posts: unknown[] }).posts
        : null;

      if (!rawArr) {
        return {
          posts: [],
          format: "json",
          error: "JSON 根节点需为职位数组或包含 posts 数组的对象",
        };
      }

      const posts: PostItem[] = rawArr
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => {
          const cutoff25 = Number(item.interviewCutoff2025 ?? item.cutoff2025 ?? 0);
          const cutoff24 = Number(item.interviewCutoff2024 ?? item.cutoff2024 ?? 0);
          const cutoff23 = Number(item.interviewCutoff2023 ?? item.cutoff2023 ?? 0);
          const quota = Math.max(1, Math.round(Number(item.quota ?? 1)));
          const applicants = Math.max(quota, Math.round(Number(item.applicantCount2025 ?? quota * 45)));
          const ratio = Number(item.competitionRatio ?? Math.round(applicants / quota));

          const majorsRaw = item.majors;
          const majors = Array.isArray(majorsRaw)
            ? majorsRaw.map(String).filter(Boolean)
            : typeof majorsRaw === "string"
            ? majorsRaw.split(/[\/、，,;；|]/).map((s) => s.trim()).filter(Boolean)
            : ["不限"];

          return {
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : uid(`post_j${idx}`),
            examName: String(item.examName ?? "自定义导入考试"),
            department: String(item.department ?? "招录单位"),
            positionName: String(item.positionName ?? `导入岗位 ${idx + 1}`),
            code: String(item.code ?? `IMP${String(idx + 1).padStart(4, "0")}`),
            city: String(item.city ?? "待补充"),
            regionLevel: normalizeRegionLevel(String(item.regionLevel ?? "市直")),
            quota,
            education: normalizeEducation(String(item.education ?? "本科及以上")),
            majors: majors.length > 0 ? majors : ["不限"],
            freshGradOnly: Boolean(item.freshGradOnly),
            politicalStatus: normalizePolitical(String(item.politicalStatus ?? "不限")),
            minExpYears: Math.max(0, Math.round(Number(item.minExpYears ?? 0))),
            applicantCount2025: applicants,
            competitionRatio: Number.isFinite(ratio) ? ratio : 45,
            interviewCutoff2025: Number.isFinite(cutoff25) ? Number(cutoff25.toFixed(1)) : 0,
            interviewCutoff2024: Number.isFinite(cutoff24) ? Number(cutoff24.toFixed(1)) : 0,
            interviewCutoff2023: Number.isFinite(cutoff23) ? Number(cutoff23.toFixed(1)) : 0,
            notes: String(item.notes ?? ""),
          };
        });

      if (posts.length === 0) {
        return { posts: [], format: "json", error: "JSON 中未解析到有效职位条目" };
      }
      return { posts, format: "json" };
    } catch (e) {
      return {
        posts: [],
        format: "json",
        error: `JSON 解析失败：${e instanceof Error ? e.message : "格式不合法"}`,
      };
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { posts: [], format: "csv", error: "CSV 至少需要包含 1 行表头和 1 行职位数据" };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, "").trim());
  const findCol = (aliases: string[]): number =>
    headers.findIndex((h) => {
      const lower = h.toLowerCase();
      return aliases.some((a) => lower.includes(a.toLowerCase()));
    });

  const idxExam = findCol(["考试", "exam"]);
  const idxDept = findCol(["招录单位", "招录机关", "部门", "单位", "department"]);
  const idxPos = findCol(["职位名称", "岗位名称", "职位", "岗位", "position"]);
  const idxCode = findCol(["职位代码", "代码", "code"]);
  const idxCity = findCol(["城市", "地区", "工作地点", "city"]);
  const idxLevel = findCol(["层级", "级别", "regionlevel", "level"]);
  const idxQuota = findCol(["招录人数", "招考人数", "计划数", "人数", "quota"]);
  const idxEdu = findCol(["学历", "education"]);
  const idxMajor = findCol(["专业", "major"]);
  const idxFresh = findCol(["应届", "fresh"]);
  const idxPol = findCol(["政治", "党员", "political"]);
  const idxExp = findCol(["基层", "年限", "exp"]);
  const idxApp = findCol(["报名人数", "报考人数", "applicant"]);
  const idxRatio = findCol(["竞争比", "报录比", "ratio"]);
  const idxC25 = findCol(["2025", "cutoff2025", "进面分"]);
  const idxC24 = findCol(["2024", "cutoff2024"]);
  const idxC23 = findCol(["2023", "cutoff2023"]);
  const idxNotes = findCol(["备注", "说明", "notes"]);

  const posts: PostItem[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = splitCsvLine(lines[r]);
    if (cols.every((c) => !c)) continue;
    const get = (i: number, fallback = "") =>
      i >= 0 && cols[i] !== undefined ? cols[i].trim() : fallback;

    const department = get(idxDept, cols[1] ?? "招录单位");
    const positionName = get(idxPos, cols[2] ?? "");
    if (!department && !positionName) continue;

    const quotaNum = Number(get(idxQuota, "1"));
    const quota = Number.isFinite(quotaNum) && quotaNum > 0 ? Math.round(quotaNum) : 1;

    const c25Raw = Number(get(idxC25, "132.5"));
    const interviewCutoff2025 =
      Number.isFinite(c25Raw) && c25Raw > 0 ? Number(c25Raw.toFixed(1)) : 132.5;
    const c24Raw = Number(get(idxC24, ""));
    const interviewCutoff2024 =
      Number.isFinite(c24Raw) && c24Raw > 0
        ? Number(c24Raw.toFixed(1))
        : 0;
    const c23Raw = Number(get(idxC23, ""));
    const interviewCutoff2023 =
      Number.isFinite(c23Raw) && c23Raw > 0
        ? Number(c23Raw.toFixed(1))
        : 0;

    const ratioRaw = Number(get(idxRatio, "").replace(/:1$/i, ""));
    const appRaw = Number(get(idxApp, ""));
    const competitionRatio =
      Number.isFinite(ratioRaw) && ratioRaw > 0
        ? Number(ratioRaw.toFixed(1))
        : Number.isFinite(appRaw) && appRaw > 0
        ? Number((appRaw / quota).toFixed(1))
        : 45;
    const applicantCount2025 =
      Number.isFinite(appRaw) && appRaw > 0
        ? Math.round(appRaw)
        : Math.round(competitionRatio * quota);

    const majorsText = get(idxMajor, "不限");
    const majors = majorsText
      .split(/[\/、，,;；|]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const expRaw = Number(get(idxExp, "0").replace(/[^\d.]/g, ""));

    posts.push({
      id: uid(`post_csv${r}`),
      examName: get(idxExam, "自定义导入职位表"),
      department: department || "招录单位",
      positionName: positionName || `岗位 #${r}`,
      code: get(idxCode, `CSV${String(r).padStart(4, "0")}`),
      city: get(idxCity, "未知城市"),
      regionLevel: normalizeRegionLevel(get(idxLevel, "市直")),
      quota,
      education: normalizeEducation(get(idxEdu, "本科及以上")),
      majors: majors.length > 0 ? majors : ["不限"],
      freshGradOnly: parseBool(get(idxFresh, "否")),
      politicalStatus: normalizePolitical(get(idxPol, "不限")),
      minExpYears: Number.isFinite(expRaw) ? Math.max(0, Math.round(expRaw)) : 0,
      applicantCount2025,
      competitionRatio,
      interviewCutoff2025,
      interviewCutoff2024,
      interviewCutoff2023,
      notes: get(idxNotes, ""),
    });
  }

  if (posts.length === 0) {
    return {
      posts: [],
      format: "csv",
      error: "未能从 CSV 解析出有效岗位，请核对表头与逗号分隔格式",
    };
  }

  return { posts, format: "csv" };
}

function classifyPost(
  post: PostItem,
  simTotalScore: number,
  simXingceScore: number,
  simShenlunScore: number,
  benchmarkMode: "2025" | "avg3"
): {
  tier: PostTier;
  tierLabel: string;
  tierTone: Tone;
  isDualScale: boolean;
  benchmarkScore: number;
  avg3Score: number;
  diff: number;
  isRedOcean: boolean;
  safeTotalTarget: number;
  safeXingceTarget: number;
} {
  const real = getRealCutoffs(post);
  const recorded = [real.y2024,real.y2025,real.y2026].filter((v): v is number => v != null);
  const c25 = real.y2026 ?? real.y2025 ?? real.y2024 ?? safeFiniteNumber(post.interviewCutoff2025, 0, 0);
  const ratio = safeFiniteNumber(post?.competitionRatio, 45, 0);
  const safeTotal = safeFiniteNumber(simTotalScore, 136.4, 0);
  const safeXingce = safeFiniteNumber(simXingceScore, 68.4, 0);
  const safeShenlun = safeFiniteNumber(simShenlunScore, 68.0, 0);

  const isDualScale = c25 > 100;
  const avg3Score = recorded.length ? Number((recorded.reduce((a,b) => a+b,0)/recorded.length).toFixed(1)) : c25;
  const benchmarkScore = benchmarkMode === "2025" ? c25 : avg3Score;
  const comparableUserScore = isDualScale ? safeTotal : safeXingce;
  const diff = Number((benchmarkScore - comparableUserScore).toFixed(1));
  const isRedOcean = ratio >= 120;

  const safeTotalTarget = Number((c25 + 1.5).toFixed(1));
  const safeXingceTarget = isDualScale
    ? Number(Math.max(40, Math.min(95, safeTotalTarget - safeShenlun)).toFixed(1))
    : Number(Math.max(40, Math.min(95, c25 + 1.5)).toFixed(1));

  if (diff < -3) {
    return {
      tier: "safe",
      tierLabel: "🛡️ 保底岗",
      tierTone: "success",
      isDualScale,
      benchmarkScore,
      avg3Score,
      diff,
      isRedOcean,
      safeTotalTarget,
      safeXingceTarget,
    };
  }
  if (diff <= 3) {
    return {
      tier: "steady",
      tierLabel: "✅ 稳妥岗",
      tierTone: "primary",
      isDualScale,
      benchmarkScore,
      avg3Score,
      diff,
      isRedOcean,
      safeTotalTarget,
      safeXingceTarget,
    };
  }
  if (diff <= 7) {
    return {
      tier: "sprint",
      tierLabel: "🔥 冲刺岗",
      tierTone: "warning",
      isDualScale,
      benchmarkScore,
      avg3Score,
      diff,
      isRedOcean,
      safeTotalTarget,
      safeXingceTarget,
    };
  }
  return {
    tier: "reach",
    tierLabel: "⚡ 强冲高门槛",
    tierTone: "danger",
    isDualScale,
    benchmarkScore,
    avg3Score,
    diff,
    isRedOcean,
    safeTotalTarget,
    safeXingceTarget,
  };
}

function CutoffSparkline({ post }: { post: PostItem }) {
  const r = getRealCutoffs(post);
  const values = [r.y2024, r.y2025, r.y2026];
  const valid = values.filter((v): v is number => typeof v === "number");
  const min = Math.min(...valid, 0), max = Math.max(...valid, 1);
  const y = (v: number) => 45 - (v-min)/(max-min || 1)*35;
  return <div className="rounded-lg border p-3"><strong>{r.provenanceLabel}</strong><svg viewBox="0 0 180 50" className="h-12 w-full" aria-label="2024至2026年已公开进面分">{values.map((v,i) => v == null ? null : <g key={i}>{i > 0 && values[i-1] != null && <line x1={15+(i-1)*75} y1={y(values[i-1]!)} x2={15+i*75} y2={y(v)} stroke="currentColor" />}<circle cx={15+i*75} cy={y(v)} r="3" fill="currentColor" /></g>)}</svg><div className="flex justify-between">{values.map((v,i) => <div key={i}>{2024+i}年<div>{v == null ? <span className="text-slate-400">— 未公开</span> : v.toFixed(1)}</div></div>)}</div></div>;
}

export function PostCompass() {
  const mobile = useMobileLayout();
  const pageSize = mobile ? 8 : PAGE_SIZE;
  const [sheet, setSheet] = useState<"scores" | "filters" | null>(null);
  useEffect(() => {
    setSheet(null);
    setCurrentPage(1);
    setPageJumpInput("");
  }, [mobile]);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listTopRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reqSeqRef = useRef(0);
  const targetPostIdRef = useRef<string>("");

  // Server-driven post page & aggregations
  const [showWebSearch, setShowWebSearch] = useState(false);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [matchedTotal, setMatchedTotal] = useState<number>(0);
  const [eligibleTotal, setEligibleTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [tierCounts, setTierCounts] = useState<TierCounts>({ ...EMPTY_TIER_COUNTS });
  const [provinceFacets, setProvinceFacets] = useState<ProvinceFacet[]>([]);
  const [queryMs, setQueryMs] = useState<number | null>(null);

  // User profile & simulation score sandbox
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [realXingceScore, setRealXingceScore] = useState<number>(68.4);
  const [simXingceScore, setSimXingceScore] = useState<number>(68.4);
  const [simShenlunScore, setSimShenlunScore] = useState<number>(68.0);
  const [debouncedScores, setDebouncedScores] = useState<{
    simTotal: number;
    simXingce: number;
  }>({ simTotal: 136.4, simXingce: 68.4 });
  const [benchmarkMode, setBenchmarkMode] = useState<"2025" | "avg3">("2025");

  // Loading & error states
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Filters
  const [latestSeason, setLatestSeason] = useState(false);
  const [onlyMultiYear, setOnlyMultiYear] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [batchFilter, setBatchFilter] = useState<string>("all");
  const [showMoreProvinces, setShowMoreProvinces] = useState(false);
  const [education, setEducation] = useState<EducationFilter>("all");
  const [major, setMajor] = useState("");
  const [debouncedMajor, setDebouncedMajor] = useState("");
  const [includeUnlimitedMajor, setIncludeUnlimitedMajor] = useState(true);
  const [freshGrad, setFreshGrad] = useState<FreshGradFilter>("all");
  const [political, setPolitical] = useState<PoliticalFilter>("all");
  const [expYears, setExpYears] = useState<number | "all">("all");
  const [regionLevel, setRegionLevel] = useState<RegionFilter>("all");
  const [tierFilter, setTierFilter] = useState<"all" | PostTier>("all");
  const [hideRedOcean, setHideRedOcean] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("smart");

  // Server pagination state (24 posts per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageJumpInput, setPageJumpInput] = useState("");

  // Lock state
  const [lockingId, setLockingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Import panel state
  useEffect(() => {
    if (!mobile || toast?.type !== "success") return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [mobile, toast]);

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const simTotalScore = Number((simXingceScore + simShenlunScore).toFixed(1));

  // Initial profile fetch (aligns realXingceScore & targetPostId before first query)
  const loadProfile = useCallback(async (preserveScores = false) => {
    try {
      const profileRes = await fetch("/api/profile", { cache: "no-store" });
      if (profileRes.ok) {
        const profJson = (await profileRes.json()) as ProfilePayload;
        if (profJson.profile) {
          setProfile(profJson.profile);
          targetPostIdRef.current = profJson.profile.targetPostId ?? "";
        }
        const est = profJson.analytics?.estimatedXingceScore;
        if (typeof est === "number" && Number.isFinite(est)) {
          setRealXingceScore(est);
          if (!preserveScores) {
            const initShenlun = 68.0;
            const initTotal = Number((est + initShenlun).toFixed(1));
            setSimXingceScore(est);
            setSimShenlunScore(initShenlun);
            setDebouncedScores({ simTotal: initTotal, simXingce: est });
          }
        }
      }
    } catch {
      // Non-blocking: posts still query cleanly with default score estimates
    } finally {
      setProfileReady(true);
    }
  }, []);

  useEffect(() => {
    void loadProfile(false);
  }, [loadProfile]);

  // 250ms debounce for keyword search input
  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed === debouncedKeyword) return;
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(trimmed);
      setCurrentPage(1);
      setPageJumpInput("");
    }, 250);
    return () => window.clearTimeout(timer);

  }, [keyword, debouncedKeyword]);

  // 250ms debounce for major search input
  useEffect(() => {
    const trimmed = major.trim();
    if (trimmed === debouncedMajor) return;
    const timer = window.setTimeout(() => {
      setDebouncedMajor(trimmed);
      setCurrentPage(1);
      setPageJumpInput("");
    }, 250);
    return () => window.clearTimeout(timer);
  }, [major, debouncedMajor]);

  // 180ms debounce for score simulation sliders
  useEffect(() => {
    if (
      Math.abs(debouncedScores.simTotal - simTotalScore) < 0.01 &&
      Math.abs(debouncedScores.simXingce - simXingceScore) < 0.01
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedScores({
        simTotal: simTotalScore,
        simXingce: simXingceScore,
      });
      setCurrentPage(1);
      setPageJumpInput("");
    }, 180);
    return () => window.clearTimeout(timer);
  }, [simTotalScore, simXingceScore, debouncedScores.simTotal, debouncedScores.simXingce]);

  // Server-driven query effect with AbortController race protection
  useEffect(() => {
    if (!profileReady) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++reqSeqRef.current;

    const params = new URLSearchParams();
    if (latestSeason) params.set("latestSeason", "1");
    if (onlyMultiYear) params.set("onlyMultiYear", "1");
    if (debouncedKeyword) params.set("q", debouncedKeyword);
    if (batchFilter !== "all") params.set("province", batchFilter);
    if (regionLevel !== "all") params.set("regionLevel", regionLevel);
    if (education !== "all") params.set("education", education);
    if (debouncedMajor) {
      params.set("major", debouncedMajor);
      params.set("includeUnlimitedMajor", includeUnlimitedMajor ? "1" : "0");
    }
    if (freshGrad !== "all") params.set("freshGrad", freshGrad);
    if (political !== "all") params.set("political", political);
    if (expYears !== "all") params.set("expYears", String(expYears));
    if (hideRedOcean) params.set("hideRedOcean", "1");
    if (tierFilter !== "all") params.set("tier", tierFilter);
    params.set("simTotal", debouncedScores.simTotal.toFixed(1));
    params.set("simXingce", debouncedScores.simXingce.toFixed(1));
    params.set("benchmark", benchmarkMode);
    params.set("sortBy", sortBy);
    params.set("page", String(currentPage));
    params.set("pageSize", String(pageSize));
    if (sortBy === "smart" && targetPostIdRef.current) {
      params.set("targetPostId", targetPostIdRef.current);
    }

    setFetching(true);

    void (async () => {
      try {
        const res = await fetch(`/api/posts?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        const json = (await res.json().catch(() => null)) as PostsApiResponse | null;
        if (seq !== reqSeqRef.current) return;

        if (!res.ok || json?.ok === false) {
          throw new Error(json?.error ?? `加载职位库失败 (${res.status})`);
        }

        const safePosts = extractPosts(json);
        const srvTotal = Math.max(0, Math.round(safeFiniteNumber(json?.total, safePosts.length, 0)));
        const srvMatched = Math.max(
          0,
          Math.round(safeFiniteNumber(json?.matchedTotal, safePosts.length, 0))
        );
        const srvEligible = Math.max(
          0,
          Math.round(safeFiniteNumber(json?.eligibleTotal, srvMatched, 0))
        );
        const srvTotalPages = Math.max(
          1,
          Math.round(
            safeFiniteNumber(json?.totalPages, Math.max(1, Math.ceil(srvMatched / pageSize)), 1)
          )
        );
        const srvPage = Math.min(
          srvTotalPages,
          Math.max(1, Math.round(safeFiniteNumber(json?.page, currentPage, 1)))
        );

        setPosts(safePosts);
        setTotalCount(srvTotal);
        setMatchedTotal(srvMatched);
        setEligibleTotal(srvEligible);
        setTotalPages(srvTotalPages);
        if (srvPage !== currentPage) {
          setCurrentPage(srvPage);
        }
        setTierCounts(sanitizeTierCounts(json?.tierCounts));
        setProvinceFacets(sanitizeProvinceFacets(json?.provinceFacets));
        setQueryMs(
          typeof json?.queryMs === "number" && Number.isFinite(json.queryMs)
            ? json.queryMs
            : null
        );
        setError(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (seq !== reqSeqRef.current) return;
        setError(err instanceof Error ? err.message : "加载智能选岗数据失败");
      } finally {
        if (seq === reqSeqRef.current) {
          setInitialLoading(false);
          setFetching(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    latestSeason, onlyMultiYear,
    profileReady,
    debouncedKeyword,
    batchFilter,
    regionLevel,
    education,
    debouncedMajor,
    includeUnlimitedMajor,
    freshGrad,
    political,
    expYears,
    hideRedOcean,
    tierFilter,
    debouncedScores,
    benchmarkMode,
    sortBy,
    currentPage,
    pageSize,
    reloadNonce,
  ]);

  const handleManualRefresh = useCallback(() => {
    void loadProfile(true);
    setReloadNonce((n) => n + 1);
  }, [loadProfile]);

  const parsedPreview = useMemo(() => {
    if (!importText.trim()) return null;
    return parsePostsInput(importText);
  }, [importText]);

  // Decorate the <=24 visible page posts with live 60fps tier classification during slider drags
  const decoratedPagePosts = useMemo(
    () =>
      posts.map((post) => ({
        post,
        meta: classifyPost(post, simTotalScore, simXingceScore, simShenlunScore, benchmarkMode),
      })),
    [posts, simTotalScore, simXingceScore, simShenlunScore, benchmarkMode]
  );

  // Split server-aggregated 30+ province facets into primary capsules + expandable overflow
  const { primaryProvinceFacets, extraProvinceFacets, coveredProvinceCount } = useMemo(() => {
    const primary = provinceFacets.slice(0, COLLAPSED_PROVINCE_LIMIT);
    const extra = provinceFacets.slice(COLLAPSED_PROVINCE_LIMIT);

    // Always keep currently selected province visible even when collapsed
    if (
      batchFilter !== "all" &&
      !primary.some((f) => f.province === batchFilter)
    ) {
      const idx = extra.findIndex((f) => f.province === batchFilter);
      if (idx >= 0) {
        primary.push(extra[idx]);
        extra.splice(idx, 1);
      }
    }

    const covered = provinceFacets.filter((f) => f.province !== "其他").length;
    return {
      primaryProvinceFacets: primary,
      extraProvinceFacets: extra,
      coveredProvinceCount: covered,
    };
  }, [provinceFacets, batchFilter]);

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const pageNumbers = useMemo(
    () => buildPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const pageRangeStart = matchedTotal === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const pageRangeEnd = Math.min(matchedTotal, (safePage - 1) * pageSize + posts.length);

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), totalPages);
      setCurrentPage(clamped);
      setPageJumpInput("");
      window.requestAnimationFrame(() => {
        listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [totalPages]
  );

  const handleLockPost = async (
    post: PostItem,
    safeXingceTarget: number,
    safeTotalTarget: number,
    isDualScale: boolean
  ) => {
    setLockingId(post.id);
    setToast(null);
    const targetPostName = `${post.department} · ${post.positionName}`;

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPostId: post.id,
          targetPostName,
          targetScore: safeXingceTarget,
        }),
      });

      const json = (await res.json().catch(() => null)) as
        | ({ ok?: boolean; error?: string; profile?: UserProfile } & Partial<ProfilePayload>)
        | null;

      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error ?? "锁定目标岗位失败");
      }

      targetPostIdRef.current = post.id;

      const nextProfile: UserProfile | null =
        json?.profile ??
        (profile
          ? {
              ...profile,
              targetPostId: post.id,
              targetPostName,
              targetScore: safeXingceTarget,
            }
          : null);

      if (nextProfile) {
        setProfile(nextProfile);
        syncTopbarMission(nextProfile);
      } else {
        syncTopbarMission({
          targetPostId: post.id,
          targetPostName,
          targetScore: safeXingceTarget,
        });
      }

      router.refresh();
      setToast({
        type: "success",
        text: mobile ? `已设为目标岗 · 行测目标 ${safeXingceTarget.toFixed(1)} 分` : isDualScale
          ? `已锁定「${targetPostName}」（最新双科参考 ${safeFiniteNumber(post.interviewCutoff2025, 132.5).toFixed(1)}，安全总分线 ${safeFiniteNumber(safeTotalTarget, 134).toFixed(1)}），主作战台行测目标线已同步为 ${safeFiniteNumber(safeXingceTarget, 76).toFixed(1)} 分！`
          : `已锁定「${targetPostName}」，主作战台目标进面线已同步更新为 ${safeFiniteNumber(safeXingceTarget, 76).toFixed(1)} 分（最新参考线 +1.5 安全边际）！`,
      });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "锁定岗位失败，请稍后重试",
      });
    } finally {
      setLockingId(null);
    }
  };

  const handleImportSubmit = async () => {
    setImportFeedback(null);
    const parsed = parsePostsInput(importText);
    if (parsed.posts.length === 0) {
      setImportFeedback({
        type: "error",
        text: parsed.error ?? "未解析到有效职位条目",
      });
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ posts: parsed.posts }),
      });

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        importedCount?: number;
        imported?: number;
        count?: number;
        error?: string;
      } | null;

      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error ?? `导入失败 (${res.status})`);
      }

      // Trigger instant server re-query from SQLite while keeping user's score slider position
      setCurrentPage(1);
      setReloadNonce((n) => n + 1);

      const count = json?.importedCount ?? json?.imported ?? json?.count ?? parsed.posts.length;
      setImportFeedback({
        type: "success",
        text: `成功导入 ${fmtCount(count)} 个职位并写入本地 SQLite 索引库！`,
      });
      setImportText("");
    } catch (err) {
      setImportFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "导入职位表失败",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportText(reader.result);
        setImportFeedback(null);
      }
    };
    reader.readAsText(file, "utf-8");
  };

  const resetFilters = () => {
    setLatestSeason(false);
    setOnlyMultiYear(false);
    setKeyword("");
    setDebouncedKeyword("");
    setBatchFilter("all");
    setEducation("all");
    setMajor("");
    setDebouncedMajor("");
    setIncludeUnlimitedMajor(true);
    setFreshGrad("all");
    setPolitical("all");
    setExpYears("all");
    setRegionLevel("all");
    setTierFilter("all");
    setHideRedOcean(false);
    setSortBy("smart");
    setCurrentPage(1);
    setPageJumpInput("");
  };

  const scores = (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <SlidersHorizontal className="size-4 text-[var(--accent-primary)]" />
                <h2 className="text-sm font-semibold">模拟估分定级沙盘（双科 200 分制）</h2>
                <Badge tone="neutral" className="font-mono">
                  当前行测真实估分 {realXingceScore.toFixed(1)}
                </Badge>
              </div>
              <p className="hidden md:block mt-1 text-xs text-[var(--text-secondary)]">
                微调「行测估分」与「申论估分」模拟提分后的选岗格局，服务端索引毫秒级重算全国万级岗位冲 / 稳 / 保定级分布。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setBenchmarkMode("2025");
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    benchmarkMode === "2025"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  )}
                >
                  比对最新实录 / 参考线
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBenchmarkMode("avg3");
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    benchmarkMode === "avg3"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  )}
                >
                  比对三年均分
                </button>
              </div>

              {(Math.abs(simXingceScore - realXingceScore) > 0.05 ||
                Math.abs(simShenlunScore - 68.0) > 0.05) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const resetTotal = Number((realXingceScore + 68.0).toFixed(1));
                    setSimXingceScore(realXingceScore);
                    setSimShenlunScore(68.0);
                    setDebouncedScores({ simTotal: resetTotal, simXingce: realXingceScore });
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                  title="恢复当前真实估分"
                >
                  <RotateCcw className="size-3.5" />
                  复位
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
            {/* Total display */}
            <div className="flex items-baseline justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 md:col-span-4 md:flex-col md:items-start">
              <span className="text-[11px] text-[var(--text-muted)]">模拟笔试双科总分</span>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-bold tracking-tight text-[var(--accent-primary)] tabular-nums">
                  {simTotalScore.toFixed(1)}
                </span>
                <span className="text-xs text-[var(--text-muted)]">/ 200</span>
              </div>
              <span className="hidden text-[10px] text-[var(--text-muted)] md:inline">
                行测 {simXingceScore.toFixed(1)} + 申论 {simShenlunScore.toFixed(1)}
              </span>
            </div>

            {/* Dual sliders */}
            <div className="space-y-3 md:col-span-8">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">行测估分滑块</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {simXingceScore.toFixed(1)} 分
                  </span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={90}
                  step={0.5}
                  value={simXingceScore}
                  onChange={(e) => setSimXingceScore(Number(e.target.value))}
                  aria-label="模拟行测估分滑块"
                  className="mt-1 w-full max-md:min-h-10 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">申论预估分滑块</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {simShenlunScore.toFixed(1)} 分
                  </span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={88}
                  step={0.5}
                  value={simShenlunScore}
                  onChange={(e) => setSimShenlunScore(Number(e.target.value))}
                  aria-label="模拟申论估分滑块"
                  className="mt-1 w-full max-md:min-h-10 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
            <Badge tone="warning">
              🔥 冲刺岗：高出估分 3~7 分（{fmtCount(tierCounts.sprint)}）
            </Badge>
            <Badge tone="primary">
              ✅ 稳妥岗：估分 ±3 分区间（{fmtCount(tierCounts.steady)}）
            </Badge>
            <Badge tone="success">
              🛡️ 保底岗：低于估分 3 分以上（{fmtCount(tierCounts.safe)}）
            </Badge>
            <Badge tone="danger">
              ⚠️ 高危红海：竞争比 ≥ 120:1（{fmtCount(tierCounts.redOcean)}）
            </Badge>
          </div>
        </Card>

        {/* Current locked target card */}
        <Card className="flex flex-col justify-between xl:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Lock className="size-3.5 text-[var(--accent-primary)]" />
                当前已锁定目标岗位
              </span>
              <Badge tone="primary" className="font-mono">
                行测目标{" "}
                {typeof profile?.targetScore === "number" && Number.isFinite(profile.targetScore)
                  ? profile.targetScore.toFixed(1)
                  : "76.0"}
              </Badge>
            </div>
            <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-[var(--text-primary)]">
              {profile?.targetPostName || "尚未锁定具体岗位"}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              锁定岗位后，系统将按「最新实录 / 参考线 + 1.5 安全边际」自动折算行测目标线，实时同步至主作战台与顶部导航栏。
            </p>
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <Database className="size-3.5 text-[var(--accent-primary)]" />
                全国真实职位库：
                <strong className="font-mono text-sm text-[var(--text-primary)] tabular-nums">
                  {fmtCount(totalCount)}
                </strong>
                岗
              </span>
              {queryMs !== null && (
                <Badge tone="neutral" className="font-mono text-[10px]">
                  <Zap className="size-2.5" />
                  {queryMs.toFixed(1)}ms
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">
                当前精准命中：
                <strong className="ml-1 font-mono text-[var(--accent-primary)] tabular-nums">
                  {fmtCount(matchedTotal)}
                </strong>{" "}
                岗
              </span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                查看作战进度
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </Card>
      </div>
  );

  const filters = (
      <Card className="max-md:!border-0 max-md:!p-0 max-md:!shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="hidden md:inline size-4 text-[var(--accent-primary)]" />
            <h2 className="hidden md:inline text-sm font-semibold">个人条件极速筛选台</h2>
            <Badge tone="primary" className="font-mono tabular-nums">
              全国真实职位库：{fmtCount(totalCount)} 岗
            </Badge>
            <Badge tone="neutral" className="font-mono tabular-nums">
              精准命中 {fmtCount(matchedTotal)} 岗
            </Badge>
            {fetching && !initialLoading && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)]">
                <RefreshCw className="size-3 animate-spin" />
                极速检索中…
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
              <input type="checkbox" checked={latestSeason} onChange={e => {
                setLatestSeason(e.target.checked); setCurrentPage(1); setPageJumpInput("");
              }} />仅看 2026/2027 最新考季
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
              <input type="checkbox" checked={onlyMultiYear} onChange={e => {
                setOnlyMultiYear(e.target.checked); setCurrentPage(1); setPageJumpInput("");
              }} />仅看多年度真实对比岗
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={hideRedOcean}
                onChange={(e) => {
                  setHideRedOcean(e.target.checked);
                  setCurrentPage(1);
                  setPageJumpInput("");
                }}
              />
              排除高危红海 (≥120:1)
            </label>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortKey);
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              aria-label="岗位排序方式"
              className="py-1.5 text-xs"
            >
              <option value="smart">智能推荐（稳妥优先）</option>
              <option value="cutoff_asc">最新参考线：低 → 高</option>
              <option value="cutoff_desc">最新参考线：高 → 低</option>
              <option value="ratio_asc">竞争比：冷门优先</option>
              <option value="quota_desc">招录人数：多 → 少</option>
            </select>

            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="size-3.5" />
              重置
            </Button>
          </div>
        </div>

        {/* Server-Aggregated National Province & Guokao Capsules */}
        {mobile && (
          <label className="mt-4 flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
            招录省份 / 国考
            <select value={batchFilter} onChange={e => { setBatchFilter(e.target.value); setCurrentPage(1); setPageJumpInput(""); }}>
              <option value="all">全部省份 / 国考</option>
              {provinceFacets.map(facet => (
                <option key={facet.province} value={facet.province}>{facet.province} · {fmtCount(facet.count)} 岗</option>
              ))}
            </select>
          </label>
        )}
        <div className="mt-4 hidden md:flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)]">
            <Landmark className="size-3.5 text-[var(--accent-primary)]" />
            招录省份/国考
            {coveredProvinceCount > 0 && (
              <span className="font-mono text-[10px] font-normal">
                ({coveredProvinceCount}省市/国考)
              </span>
            )}
            ：
          </span>

          <button
            type="button"
            onClick={() => {
              setBatchFilter("all");
              setCurrentPage(1);
              setPageJumpInput("");
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
              batchFilter === "all"
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold shadow-xs"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            )}
          >
            <span>全部</span>
            <span
              className={cn(
                "font-mono text-[10px] tabular-nums",
                batchFilter === "all" ? "opacity-90" : "text-[var(--text-muted)]"
              )}
            >
              {fmtCount(totalCount)}
            </span>
          </button>

          {primaryProvinceFacets.map((item) => {
            const active = batchFilter === item.province;
            return (
              <button
                key={item.province}
                type="button"
                onClick={() => {
                  setBatchFilter(active ? "all" : item.province);
                  setCurrentPage(1);
                  setPageJumpInput("");
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold shadow-xs"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>{item.province}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    active ? "opacity-90" : "text-[var(--text-muted)]"
                  )}
                >
                  {fmtCount(item.count)}
                </span>
              </button>
            );
          })}

          {extraProvinceFacets.length > 0 && (
            <>
              {showMoreProvinces &&
                extraProvinceFacets.map((item) => {
                  const active = batchFilter === item.province;
                  return (
                    <button
                      key={item.province}
                      type="button"
                      onClick={() => {
                        setBatchFilter(active ? "all" : item.province);
                        setCurrentPage(1);
                        setPageJumpInput("");
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold shadow-xs"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <span>{item.province}</span>
                      <span
                        className={cn(
                          "font-mono text-[10px] tabular-nums",
                          active ? "opacity-90" : "text-[var(--text-muted)]"
                        )}
                      >
                        {fmtCount(item.count)}
                      </span>
                    </button>
                  );
                })}
              <button
                type="button"
                onClick={() => setShowMoreProvinces((v) => !v)}
                className="rounded-full border border-dashed border-[var(--border-strong)] bg-transparent px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-soft)]"
              >
                {showMoreProvinces
                  ? "收起省份"
                  : `+ 展开更多省份 (${extraProvinceFacets.length})`}
              </button>
            </>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {/* Keyword / City */}
          <div className="col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              关键词 / 城市 / 招录部门
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索部门、城市、岗位名称、专业或职位代码..."
                aria-label="搜索部门、城市、岗位名称、专业或职位代码"
                className="w-full pl-9 pr-8 text-xs"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setDebouncedKeyword("");
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                  aria-label="清空搜索词"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Education */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              我的学历（向下兼容）
            </label>
            <select
              value={education}
              onChange={(e) => {
                setEducation(e.target.value as EducationFilter);
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className="w-full text-xs"
            >
              <option value="all">全部学历要求</option>
              <option value="大专">大专（仅大专及以上）</option>
              <option value="本科">本科（含本科/大专岗）</option>
              <option value="硕士">硕士（全学历可报）</option>
            </select>
          </div>

          {/* Fresh Grad */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              应届生身份
            </label>
            <select
              value={freshGrad}
              onChange={(e) => {
                setFreshGrad(e.target.value as FreshGradFilter);
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className="w-full text-xs"
            >
              <option value="all">全部岗位</option>
              <option value="fresh_incl">应届生（全部可报）</option>
              <option value="fresh_only">仅看应届生专属岗</option>
              <option value="non_fresh">非应届（排除限应届）</option>
            </select>
          </div>

          {/* Political Status */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              政治面貌
            </label>
            <select
              value={political}
              onChange={(e) => {
                setPolitical(e.target.value as PoliticalFilter);
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className="w-full text-xs"
            >
              <option value="all">全部</option>
              <option value="non_party">群众/团员（排除限党员）</option>
              <option value="party_all">中共党员（全部可报）</option>
              <option value="party_only">仅看中共党员专属</option>
            </select>
          </div>

          {/* Base experience */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
              我的基层工作年限
            </label>
            <select
              value={expYears === "all" ? "all" : String(expYears)}
              onChange={(e) => {
                setExpYears(e.target.value === "all" ? "all" : Number(e.target.value));
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className="w-full text-xs"
            >
              <option value="all">不限（看全部）</option>
              <option value="0">0 年（无基层经历）</option>
              <option value="2">2 年及以上</option>
              <option value="3">3 年及以上</option>
              <option value="5">5 年及以上</option>
            </select>
          </div>
        </div>

        {/* Major + Region Level quick bar */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">专业关键词：</span>
            <input
              type="text"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder="输入专业如 法学/计算机"
              aria-label="专业关键词"
              className="w-40 py-1.5 text-xs"
            />
            {MAJOR_PRESETS.map((preset) => {
              const active = major === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const nextMajor = active ? "" : preset;
                    setMajor(nextMajor);
                    setDebouncedMajor(nextMajor);
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {preset}
                </button>
              );
            })}
            {major && major !== "不限" && (
              <label className="ml-1 inline-flex cursor-pointer items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <input
                  type="checkbox"
                  checked={includeUnlimitedMajor}
                  onChange={(e) => {
                    setIncludeUnlimitedMajor(e.target.checked);
                    setCurrentPage(1);
                    setPageJumpInput("");
                  }}
                />
                含“专业不限”
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">层级：</span>
            <button
              type="button"
              onClick={() => {
                setRegionLevel("all");
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className={cn(
                "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                regionLevel === "all"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
              )}
            >
              全部
            </button>
            {REGION_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => {
                  setRegionLevel(regionLevel === lv ? "all" : lv);
                  setCurrentPage(1);
                  setPageJumpInput("");
                }}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  regionLevel === lv
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                )}
              >
                {lv}
              </button>
            ))}
          </div>
        </div>

        {/* Tier filter tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: `全部定级 (${fmtCount(eligibleTotal)})` },
              { key: "sprint", label: `🔥 冲刺岗 (${fmtCount(tierCounts.sprint)})` },
              { key: "steady", label: `✅ 稳妥岗 (${fmtCount(tierCounts.steady)})` },
              { key: "safe", label: `🛡️ 保底岗 (${fmtCount(tierCounts.safe)})` },
              { key: "reach", label: `⚡ 强冲高门槛 (${fmtCount(tierCounts.reach)})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setTierFilter(tab.key);
                setCurrentPage(1);
                setPageJumpInput("");
              }}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                tierFilter === tab.key
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>
  );

  const filterCount = [keyword.trim(), major.trim(), batchFilter !== "all", regionLevel !== "all",
    education !== "all", freshGrad !== "all", political !== "all", expYears !== "all", hideRedOcean,
    latestSeason, onlyMultiYear, tierFilter !== "all"].filter(Boolean).length;

  return (
    <div className="mobile-touch space-y-3 md:space-y-6">
      {mobile ? (
        <div className="sticky top-[var(--mobile-top)] z-10 flex items-center gap-1.5 bg-[var(--bg-canvas)] py-2">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium">估分 <strong className="font-mono text-xl text-[var(--accent-primary)]">{simTotalScore.toFixed(1)}</strong></div>
            <div className="flex flex-wrap gap-x-2 text-[11px] font-medium tabular-nums" aria-busy={fetching}>
              {tierCounts.reach > 0 && (
                <span className="text-[var(--danger)]">强冲 {fmtCount(tierCounts.reach)}</span>
              )}
              <span className="text-[var(--warning)]">冲 {fmtCount(tierCounts.sprint)}</span>
              <span className="text-[var(--accent-primary)]">稳 {fmtCount(tierCounts.steady)}</span>
              <span className="text-[var(--success)]">保 {fmtCount(tierCounts.safe)}</span>
            </div>
          </div>
          <Button variant="secondary" size="sm" aria-haspopup="dialog" onClick={() => setSheet("scores")}>调估分</Button>
          <Button size="sm" aria-haspopup="dialog" onClick={() => setSheet("filters")}>
            <Filter size={14} />筛选条件{filterCount > 0 && ` · ${filterCount}`}
          </Button>
        </div>
      ) : (
      <SectionTitle className="hidden md:flex"
        eyebrow="POST COMPASS · 万级智能选岗罗盘与分数线沙盘"
        title="选岗定级与进面线推演"
        description="基于本地 SQLite 多维索引引擎与你的真实行测估分，毫秒级检索全国国省考海量岗位，实时测算「冲 / 稳 / 保」三维定级并将目标进面线一键反写回作战总控舱。"
        action={
          <>
            <Button
              variant={showWebSearch ? "primary" : "secondary"}
              size="sm"
              onClick={() => setShowWebSearch((v) => !v)}
            >
              <Globe className="size-4" />
              {showWebSearch ? "收起联网查岗" : "联网查最新职位/进面分"}
            </Button>
            <Button
              variant={showImport ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowImport((v) => !v)}
            >
              <Upload className="size-4" />
              {showImport ? "收起导入面板" : "导入官方职位表 (CSV/JSON)"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleManualRefresh}
              disabled={fetching}
            >
              <RefreshCw className={cn("size-4", fetching && "animate-spin")} />
              刷新
            </Button>
          </>
        }
      />
      )}
      {mobile && sheet && (
        <MobileSheet title={sheet === "scores" ? "调整估分" : "筛选条件"} onClose={() => setSheet(null)}
          footer={<Button className="w-full" onClick={() => { setSheet(null); window.scrollTo({ top: 0, behavior: "instant" }); }}>
            {fetching ? "正在更新岗位…" : `查看 ${fmtCount(matchedTotal)} 个岗位`}
          </Button>}>
          {sheet === "scores" ? scores : <>
            {filters}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
              <Button size="sm" variant="secondary" onClick={() => { setShowWebSearch(v => !v); setSheet(null); window.scrollTo({ top: 0, behavior: "instant" }); }}>
                <Globe size={15} />{showWebSearch ? "收起联网查岗" : "联网查岗"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => { setShowImport(v => !v); setSheet(null); window.scrollTo({ top: 0, behavior: "instant" }); }}>
                <Upload size={15} />{showImport ? "收起导入" : "导入职位表"}
              </Button>
              <Button size="sm" variant="ghost" disabled={fetching} onClick={handleManualRefresh}><RefreshCw size={15} />刷新</Button>
            </div>
          </>}
        </MobileSheet>
      )}
      {showWebSearch && (
        <LiveWebSearchPanel defaultMode="post" compact initialQuery={keyword} />
      )}

      {/* Feedback toast */}
      {toast && (
        <div
          className={cn(
            "max-md:fixed max-md:inset-x-3 max-md:bottom-[calc(var(--mobile-bottom)+12px)] max-md:z-40 max-md:shadow-[var(--shadow-float)] flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
            toast.type === "success"
              ? "border-[var(--success)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)]"
              : "border-[var(--danger)]/40 bg-[var(--bg-surface)] text-[var(--danger)]"
          )}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0 text-[var(--success)]" />
            ) : (
              <AlertTriangle className="size-4 shrink-0 text-[var(--danger)]" />
            )}
            <span>{toast.text}</span>
          </div>
          <div className="flex items-center gap-3">
            {toast.type === "success" && (
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                返回作战总控舱
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="关闭提示"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* CSV / JSON IMPORT DRAWER */}
      {showImport && (
        <Card className="border-[var(--accent-primary)]/40">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-[var(--accent-primary)]" />
                官方职位表 CSV / JSON 一键导入
              </span>
            }
            description="支持粘贴国省考官方 CSV 职位表或标准 JSON 数组，本地实时解析预览后持久化至 SQLite 索引库。"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setImportText(SAMPLE_CSV);
                    setImportFeedback(null);
                  }}
                >
                  <Sparkles className="size-3.5" />
                  填入示例 CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-3.5" />
                  选择本地文件
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json,.txt"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
                />
              </div>
            }
          />

          <div className="mt-4 space-y-3">
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportFeedback(null);
              }}
              placeholder="在此粘贴 CSV（含表头：考试名称,招录单位,职位名称,职位代码,城市,层级,招录人数,学历要求,专业要求,仅限应届,政治面貌,最低基层年限,报名人数,竞争比,2025进面分,2024进面分,2023进面分,备注）或 JSON 职位数组..."
              className="w-full font-mono text-xs leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                {parsedPreview ? (
                  parsedPreview.posts.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--success)]">
                      <CheckCircle2 className="size-3.5" />
                      实时解析成功：识别 {fmtCount(parsedPreview.posts.length)} 个职位（
                      {parsedPreview.format.toUpperCase()} 格式）
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[var(--danger)]">
                      <AlertTriangle className="size-3.5" />
                      {parsedPreview.error}
                    </span>
                  )
                ) : (
                  <span className="text-[var(--text-muted)]">
                    提示：点击右上角「填入示例 CSV」可一键生成标准官方职位表样例。
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {importText && (
                  <Button variant="ghost" size="sm" onClick={() => setImportText("")}>
                    清空
                  </Button>
                )}
                <Button
                  size="sm"
                  loading={importing}
                  disabled={!parsedPreview || parsedPreview.posts.length === 0}
                  onClick={() => void handleImportSubmit()}
                >
                  <Upload className="size-3.5" />
                  导入并写入职位库
                </Button>
              </div>
            </div>

            {importFeedback && (
              <div
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs",
                  importFeedback.type === "success"
                    ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                    : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
                )}
              >
                {importFeedback.text}
              </div>
            )}
          </div>
        </Card>
      )}

      {!mobile && <div className="hidden space-y-6 md:block">{scores}{filters}</div>}

      {/* POST LIST */}
      <div ref={listTopRef} className="scroll-mt-[calc(var(--mobile-top)+84px)] space-y-3 md:scroll-mt-24 md:space-y-4">
        {!initialLoading && !error && matchedTotal > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] md:rounded-xl md:border md:border-[var(--border-subtle)] md:bg-[var(--bg-surface)]/80 md:px-4 md:py-2">
            <span className="md:hidden">{fmtCount(matchedTotal)} 岗 · {safePage}/{totalPages} 页</span>
            <div className="hidden md:flex flex-wrap items-center gap-2 font-mono tabular-nums">
              <span>
                当前展示第{" "}
                <strong className="text-[var(--text-primary)]">
                  {fmtCount(pageRangeStart)}–{fmtCount(pageRangeEnd)}
                </strong>{" "}
                岗
              </span>
              <span className="text-[var(--border-strong)]">·</span>
              <span>
                精准命中{" "}
                <strong className="text-[var(--text-primary)]">{fmtCount(matchedTotal)}</strong>{" "}
                岗（第 {fmtCount(safePage)} / {fmtCount(totalPages)} 页，每页 {PAGE_SIZE} 岗）
              </span>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage <= 1 || fetching}
                  onClick={() => goToPage(safePage - 1)}
                  className="md:!min-h-[26px] !px-2 !text-xs"
                >
                  <ChevronLeft className="size-3.5" />
                  上一页
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={safePage >= totalPages || fetching}
                  onClick={() => goToPage(safePage + 1)}
                  className="md:!min-h-[26px] !px-2 !text-xs"
                >
                  下一页
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}

        {initialLoading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="ui-card h-64 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <Card>
            <EmptyState
              title="职位库加载失败"
              description={error}
              icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
              action={<Button onClick={handleManualRefresh}>重试加载</Button>}
            />
          </Card>
        ) : decoratedPagePosts.length === 0 ? (
          <Card>
            <EmptyState
              title="当前筛选条件下暂无匹配岗位"
              description="可以放宽专业关键词、省份批次、学历限制或拖动上方模拟估分滑块，也可导入自定义 CSV 官方职位表。"
              icon={<Target className="size-5" />}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={resetFilters}>
                    重置全部筛选
                  </Button>
                  <Button onClick={() => { setShowImport(true); if (mobile) window.scrollTo({ top: 0, behavior: "instant" }); }}>导入 CSV 职位表</Button>
                </div>
              }
            />
          </Card>
        ) : (
          <>
            <div
              className={cn(
                "grid grid-cols-1 gap-4 transition-opacity duration-150 lg:grid-cols-2",
                fetching && "opacity-70"
              )}
            >
              {decoratedPagePosts.map(({ post, meta }) => {
                const isLocked = profile?.targetPostId === post.id;
                const isLocking = lockingId === post.id;
                const postMajors =
                  Array.isArray(post.majors) && post.majors.length > 0 ? post.majors : ["不限"];
                const safeRatio = safeFiniteNumber(post.competitionRatio, 45, 0);
                const safeQuota = Math.max(1, Math.round(safeFiniteNumber(post.quota, 1, 1)));
                const safeApplicants = Math.max(
                  safeQuota,
                  Math.round(safeFiniteNumber(post.applicantCount2025, safeQuota * safeRatio, 0))
                );
                const safeExp = Math.max(0, Math.round(safeFiniteNumber(post.minExpYears, 0, 0)));

                if (mobile) {
                  const cuts = getRealCutoffs(post);
                  const years = [cuts.y2026, cuts.y2025, cuts.y2024];
                  const tierName = { sprint: "冲刺", steady: "稳妥", safe: "保底", reach: "强冲" }[meta.tier];
                  return (
                    <Card key={post.id} className={cn("space-y-3 !p-4", isLocked && "border-[var(--accent-primary)]")}>
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs leading-5 text-[var(--text-secondary)]">{post.department}</p>
                          <h3 className="mt-0.5 text-base leading-6 font-semibold">{post.positionName}</h3>
                        </div>
                        <Badge tone={meta.tierTone} className="shrink-0 !rounded-lg !px-2.5 !py-1 !text-xs">{tierName}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1"><MapPin size={13} />{post.city}</span>
                        <span>{post.education}</span><span>招 {safeQuota} 人</span>
                        <span className={meta.isRedOcean ? "font-semibold text-[var(--danger)]" : ""}>竞争比 {safeRatio}:1</span>
                      </div>
                      <div className="grid grid-cols-3 divide-x rounded-xl bg-[var(--bg-canvas)] py-2.5 text-center">
                        {years.map((value, i) => (
                          <div key={i}>
                            <p className="text-[11px] text-[var(--text-secondary)]">{2026 - i} 进面分</p>
                            {value == null
                              ? <span className="inline-block text-xs leading-6 text-[var(--text-secondary)]">未公开</span>
                              : <strong className="font-mono text-base tabular-nums">{value.toFixed(1)}</strong>}
                          </div>
                        ))}
                      </div>
                      <details className="text-xs leading-6 text-[var(--text-secondary)]">
                        <summary className="min-h-10 cursor-pointer py-2 font-medium">
                          报考条件 · {post.freshGradOnly ? "仅应届" : "应往届均可"} · {safeExp ? `${safeExp} 年基层经历` : "不限基层年限"}
                        </summary>
                        <p>{post.examName} · {post.regionLevel} · {post.code}</p>
                        <p>专业要求　{postMajors.join(" / ")}</p>
                        <p>政治面貌　{post.politicalStatus}</p>
                        <p>{cuts.provenanceLabel} · {benchmarkMode === "avg3" ? "均分" : "参考线"} {meta.benchmarkScore.toFixed(1)} 分</p>
                        <p>2025 报考人数 {fmtCount(safeApplicants)} · 行测目标 {meta.safeXingceTarget.toFixed(1)} 分</p>
                        {post.notes && <p>{post.notes}</p>}
                      </details>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                        <span className="text-xs text-[var(--text-secondary)]">{meta.isDualScale ? "双科" : "行测"}目标 <strong className="font-mono text-base text-[var(--accent-primary)]">{meta.safeTotalTarget.toFixed(1)}</strong></span>
                        <Button variant={isLocked ? "secondary" : "primary"} loading={isLocking}
                          disabled={!!lockingId || fetching}
                          onClick={() => void handleLockPost(post, meta.safeXingceTarget, meta.safeTotalTarget, meta.isDualScale)}>
                          {isLocked ? <CheckCircle2 size={15} /> : <Target size={15} />}{isLocked ? "当前目标岗" : "设为目标岗"}
                        </Button>
                      </div>
                    </Card>
                  );
                }

                return (
                  <Card
                    key={post.id}
                    className={cn(
                      "flex flex-col justify-between p-5 transition-all",
                      isLocked &&
                        "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/25"
                    )}
                  >
                    <div className="space-y-4">
                      {/* Top row */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                            <Badge tone="neutral">{post.regionLevel}</Badge>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" />
                              {post.city}
                            </span>
                            <span>·</span>
                            <span className="font-mono">{post.code}</span>
                            <span>·</span>
                            <span className="truncate">{post.examName}</span>
                          </div>

                          <h3 className="mt-2 text-base font-semibold tracking-tight text-[var(--text-primary)]">
                            {post.department} · {post.positionName}
                          </h3>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          <Badge tone={meta.tierTone}>{meta.tierLabel}</Badge>
                          {meta.isRedOcean && (
                            <Badge tone="danger">
                              <ShieldAlert className="size-3" />
                              高危红海
                            </Badge>
                          )}
                          {isLocked && (
                            <Badge tone="primary">
                              <Check className="size-3" />
                              当前目标
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* 3-year sparkline + competition metrics */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-7">
                          <CutoffSparkline post={post} />
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:col-span-5">
                          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-2">
                            <div className="text-[10px] text-[var(--text-muted)]">2025 报录比</div>
                            <div
                              className={cn(
                                "mt-1 font-mono text-base font-bold tabular-nums",
                                meta.isRedOcean
                                  ? "text-[var(--danger)]"
                                  : safeRatio <= 60
                                  ? "text-[var(--success)]"
                                  : "text-[var(--text-primary)]"
                              )}
                            >
                              {safeRatio}:1
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              招{safeQuota} / 报{fmtCount(safeApplicants)}
                            </div>
                          </div>

                          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-2">
                            <div className="text-[10px] text-[var(--text-muted)]">
                              较估分 ({benchmarkMode === "2025" ? "25线" : "3年均"})
                            </div>
                            <div
                              className={cn(
                                "mt-1 font-mono text-base font-bold tabular-nums",
                                meta.diff > 3
                                  ? "text-[var(--warning)]"
                                  : meta.diff < -3
                                  ? "text-[var(--success)]"
                                  : "text-[var(--accent-primary)]"
                              )}
                            >
                              {meta.diff > 0 ? `+${meta.diff.toFixed(1)}` : meta.diff.toFixed(1)}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              均分 {meta.avg3Score.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Conditions */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                          学历：{post.education}
                        </span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                          专业：{postMajors.join(" / ")}
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5",
                            post.freshGradOnly
                              ? "bg-[var(--accent-soft)] font-medium text-[var(--accent-primary)]"
                              : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                          )}
                        >
                          {post.freshGradOnly ? "仅限应届生" : "应届/往届均可"}
                        </span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                          政治面貌：{post.politicalStatus}
                        </span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                          {safeExp > 0 ? `${safeExp}年基层经历` : "无基层年限"}
                        </span>
                      </div>

                      {post.notes && (
                        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                          备注：{post.notes}
                        </p>
                      )}
                    </div>

                    {/* Footer action */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
                      <div className="text-xs text-[var(--text-secondary)]">
                        安全目标线：
                        <span className="ml-1 font-mono font-bold text-[var(--accent-primary)]">
                          {meta.safeTotalTarget.toFixed(1)} 分
                        </span>
                        {meta.isDualScale && (
                          <span className="ml-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                            (折合行测 {meta.safeXingceTarget.toFixed(1)})
                          </span>
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant={isLocked ? "secondary" : "primary"}
                        loading={isLocking}
                        onClick={() =>
                          void handleLockPost(
                            post,
                            meta.safeXingceTarget,
                            meta.safeTotalTarget,
                            meta.isDualScale
                          )
                        }
                      >
                        {isLocked ? (
                          <>
                            <CheckCircle2 className="size-3.5 text-[var(--success)]" />
                            已锁定为目标岗位
                          </>
                        ) : (
                          <>
                            <Lock className="size-3.5" />
                            锁定为我的目标岗位
                          </>
                        )}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <Card className="!p-3.5 sm:!p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    显示{" "}
                    <strong className="text-[var(--text-primary)]">
                      {fmtCount(pageRangeStart)}–{fmtCount(pageRangeEnd)}
                    </strong>{" "}
                    /{" "}
                    <strong className="text-[var(--text-primary)]">
                      {fmtCount(matchedTotal)}
                    </strong>{" "}
                    岗
                    <span className="ml-2">
                      （第 {fmtCount(safePage)} / {fmtCount(totalPages)} 页）
                    </span>
                  </div>

                  <div className="flex flex-wrap max-md:w-full max-md:justify-between items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage <= 1 || fetching}
                      onClick={() => goToPage(safePage - 1)}
                      className="md:!min-h-[32px] !px-2.5 !text-xs"
                    >
                      <ChevronLeft className="size-3.5" />
                      上一页
                    </Button>

                    {mobile ? <span className="text-xs tabular-nums">{safePage} / {totalPages}</span> : pageNumbers.map((item, idx) =>
                      item === "ellipsis" ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="px-1.5 font-mono text-xs text-[var(--text-muted)]"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          disabled={fetching}
                          onClick={() => goToPage(item)}
                          aria-current={item === safePage ? "page" : undefined}
                          className={cn(
                            "flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs tabular-nums transition-colors",
                            item === safePage
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {fmtCount(item)}
                        </button>
                      )
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages || fetching}
                      onClick={() => goToPage(safePage + 1)}
                      className="md:!min-h-[32px] !px-2.5 !text-xs"
                    >
                      下一页
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = Number.parseInt(pageJumpInput, 10);
                      if (Number.isFinite(parsed) && parsed >= 1) {
                        goToPage(parsed);
                      }
                    }}
                    className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]"
                  >
                    <span>跳至</span>
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      value={pageJumpInput}
                      onChange={(e) => setPageJumpInput(e.target.value)}
                      placeholder={String(safePage)}
                      aria-label="跳转页码"
                      className="h-10 md:h-8 w-20 rounded-lg px-2 text-center font-mono text-xs"
                    />
                    <span>页</span>
                    <Button
                      type="submit"
                      size="sm"
                      variant="secondary"
                      disabled={!pageJumpInput.trim() || fetching}
                      className="md:!min-h-[32px] !px-2.5 !text-xs"
                    >
                      直达
                    </Button>
                  </form>
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Legend note */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" />
          定级算法说明：冲刺（+3~+7分）· 稳妥（±3分）· 保底（低于3分以上）· 红海预警（竞争比 ≥ 120:1）。
        </span>
        <span className="inline-flex items-center gap-1">
          <Shield className="size-3.5" />
          全量职位索引与自定义导入职位均保存于本地 SQLite，服务端分页毫秒级响应。
        </span>
      </div>
    </div>
  );
}

export default PostCompass;
