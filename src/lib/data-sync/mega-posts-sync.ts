import crypto from "node:crypto";
import zlib from "node:zlib";
import { extractPostIndexMeta, getDb } from "@/lib/db";
import type { PostItem, PostRealCutoffs } from "@/types/domain";
import { extractTarGzFiles } from "./archives";

export interface SyncProgressCallbacks {
  log: (msg: string) => void;
  progress: (pct: number, stage: string) => void;
  signal: AbortSignal;
}

const PROVINCE_CAPITALS: Record<string, string> = {
  北京: "北京市", 上海: "上海市", 天津: "天津市", 重庆: "重庆市",
  江苏: "南京市", 浙江: "杭州市", 广东: "广州市", 山东: "济南市",
  河南: "郑州市", 四川: "成都市", 湖北: "武汉市", 湖南: "长沙市",
  安徽: "合肥市", 江西: "南昌市", 福建: "福州市", 河北: "石家庄市",
  山西: "太原市", 辽宁: "沈阳市", 吉林: "长春市", 黑龙江: "哈尔滨市",
  陕西: "西安市", 甘肃: "兰州市", 云南: "昆明市", 贵州: "贵阳市",
  广西: "南宁市", 海南: "海口市", 内蒙古: "呼和浩特市", 新疆: "乌鲁木齐市",
  宁夏: "银川市", 青海: "西宁市", 西藏: "拉萨市",
};

const PROV_SCORE_SCALE: Record<string, "100" | "200" | "300"> = {
  安徽: "100", 广东: "100", 贵州: "100", 黑龙江: "100",
  河南: "100", 湖北: "100", 湖南: "100", 辽宁: "100",
  青海: "100", 山东: "100", 山西: "100", 云南: "100",
  陕西: "300", 宁夏: "300", 西藏: "300",
  重庆: "200", 广西: "200", 江苏: "200", 江西: "200", 浙江: "200",
};

const KP_PROVINCE_PLAN: {
  province: string;
  posYear: number;
  scoreSpecs: [string, number][];
}[] = [
  { province: "广东", posYear: 2026, scoreSpecs: [["guangdong", 2025], ["guangdong", 2026]] },
  { province: "河南", posYear: 2026, scoreSpecs: [["henan", 2025], ["henan", 2026]] },
  { province: "湖南", posYear: 2026, scoreSpecs: [["hunan", 2026]] },
  { province: "云南", posYear: 2026, scoreSpecs: [["yunnan", 2026]] },
  { province: "河北", posYear: 2026, scoreSpecs: [["hebei", 2026]] },
  { province: "山东", posYear: 2026, scoreSpecs: [["shandong", 2026]] },
  { province: "湖北", posYear: 2026, scoreSpecs: [["hubei", 2025]] },
  { province: "四川", posYear: 2026, scoreSpecs: [["sichuan", 2026]] },
  { province: "江西", posYear: 2026, scoreSpecs: [["jiangxi", 2026]] },
  { province: "内蒙古", posYear: 2026, scoreSpecs: [["neimenggu", 2026]] },
  { province: "吉林", posYear: 2026, scoreSpecs: [] },
  { province: "福建", posYear: 2026, scoreSpecs: [] },
  { province: "浙江", posYear: 2026, scoreSpecs: [["zhejiang", 2026]] },
  { province: "安徽", posYear: 2026, scoreSpecs: [["anhui", 2025]] },
  { province: "广西", posYear: 2026, scoreSpecs: [["guangxi", 2026]] },
  { province: "重庆", posYear: 2026, scoreSpecs: [["chongqing", 2025]] },
  { province: "新疆", posYear: 2026, scoreSpecs: [] },
  { province: "北京", posYear: 2026, scoreSpecs: [["beijing", 2026]] },
  { province: "海南", posYear: 2026, scoreSpecs: [["hainan", 2026]] },
  { province: "青海", posYear: 2026, scoreSpecs: [["qinghai", 2026]] },
  { province: "宁夏", posYear: 2026, scoreSpecs: [["ningxia", 2026]] },
  { province: "西藏", posYear: 2026, scoreSpecs: [["xizang", 2025], ["xizang", 2026]] },
  { province: "辽宁", posYear: 2025, scoreSpecs: [["liaoning", 2025]] },
  { province: "黑龙江", posYear: 2025, scoreSpecs: [["heilongjiang", 2025], ["heilongjiang", 2026]] },
  { province: "山西", posYear: 2025, scoreSpecs: [["shanxi", 2025]] },
  { province: "陕西", posYear: 2025, scoreSpecs: [["shaanxi", 2025]] },
  { province: "甘肃", posYear: 2025, scoreSpecs: [] },
  { province: "贵州", posYear: 2025, scoreSpecs: [["guizhou", 2026]] },
  // Also include Jiangsu / Shanghai / Tianjin fallback in case XxPuan GitHub is unreachable
  { province: "江苏", posYear: 2025, scoreSpecs: [["jiangsu", 2025]] },
  { province: "上海", posYear: 2025, scoreSpecs: [] },
  { province: "天津", posYear: 2025, scoreSpecs: [] },
];

function cleanStr(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}

function normKey(s: unknown): string {
  return cleanStr(s)
    .replace(/[\s()（）【】[\]\-—·,，、。:：<>《》]+/g, "")
    .toLowerCase();
}

function parseFloatSafe(val: unknown): number | null {
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const s = cleanStr(val).replace(/[,，]/g, "");
  if (!s || /^(-|--|无|不限|暂无|none|null)$/i.test(s)) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function normalizeEducation(raw: unknown): PostItem["education"] {
  const s = cleanStr(raw);
  if (!s) return "本科及以上";
  if ((s.includes("大专") || s.includes("专科")) && !s.includes("本科") && !s.includes("硕士")) {
    return "大专及以上";
  }
  if (/大专及以上|专科及以上|大专以上|大专或本科/.test(s)) return "大专及以上";
  if ((s.includes("硕士") || s.includes("研究生") || s.includes("博士")) && !s.includes("本科")) {
    return "硕士及以上";
  }
  return "本科及以上";
}

function normalizePolitical(raw: unknown, extra = ""): PostItem["politicalStatus"] {
  const s = cleanStr(raw);
  if (/不限|群众|无限制|团员/.test(s)) return "不限";
  if (s.includes("党员")) return "中共党员";
  if (/(?:限|要求|须为)中共(?:正式)?党员/.test(extra) && !extra.includes("不限")) return "中共党员";
  return "不限";
}

function parseFreshGrad(raw: unknown, notes = ""): boolean {
  const s = `${cleanStr(raw)} ${notes}`;
  if (/不限应届|非应届/.test(s)) return false;
  return /^(1|true|是)$/i.test(cleanStr(raw)) || /(?:仅限|限|面向)(?:202[567]年?)?应届|限应届/.test(s);
}

function parseMinExp(raw: unknown, notes = ""): number {
  const n = parseFloatSafe(raw);
  if (n !== null && n > 0 && n <= 10) return Math.round(n);
  const text = `${cleanStr(raw)} ${notes}`;
  const m = text.match(/([1-6])\s*年以上(?:基层|相关)?工作经/);
  if (m) return Number(m[1]);
  return 0;
}

function parseMajors(raw: unknown): string[] {
  const s = cleanStr(raw);
  if (!s || /^(无|无限制|不限|不限专业|专业不限|所有专业)$/.test(s)) return ["不限"];
  const parts = s
    .replace(/(?:大学)?(?:本科|研究生|硕士|专科|大专)[阶段]*[：:]/g, "、")
    .replace(/[（(][A-Za-z]?\d{4,6}[A-Za-z]?[）)]/g, "")
    .split(/[、，,;；/|]+/)
    .map((p) => p.replace(/^[A-Za-z]?\d{2,6}\s*/, "").trim())
    .filter((p) => p.length > 0 && p.length <= 45);
  const uniq = Array.from(new Set(parts)).slice(0, 24);
  return uniq.length > 0 ? uniq : ["不限"];
}

function inferRegionLevel(
  rawLevel: unknown,
  dept: string,
  bureau: string,
  pos: string,
  isGuokao = false
): PostItem["regionLevel"] {
  const lv = cleanStr(rawLevel);
  const org = `${dept} ${bureau} ${pos}`;
  if (isGuokao && /中央|部委/.test(lv)) return "中央/部委";
  if (/中央|部委/.test(lv)) return "中央/部委";
  if (/省直|省级|区直|自治区级|垂直/.test(lv)) return "省直";
  if (/县|乡|镇|街道|基层|区级/.test(lv)) return "基层/县乡";
  if (/市|州|盟/.test(lv)) return "市直";
  if (/省直|省委|省政府|省厅|省局/.test(org) && !/县|乡|镇|街道|派出所/.test(org)) return "省直";
  if (/乡镇|街道|县委|县政府|区政府|派出所|税务所|基层/.test(org)) return "基层/县乡";
  return "市直";
}

function normalizeCutoff(
  rawVal: unknown,
  scale: "100" | "200" | "300",
  xingce?: unknown,
  shenlun?: unknown
): number | null {
  const xc = parseFloatSafe(xingce);
  const sl = parseFloatSafe(shenlun);
  if (scale === "100" && xc !== null && sl !== null && xc >= 20 && xc <= 100 && sl >= 20 && sl <= 100) {
    const sum = Number((xc + sl).toFixed(1));
    if (sum >= 75 && sum <= 185) return sum;
  }
  const v = parseFloatSafe(rawVal);
  if (v === null || v <= 20) return null;
  if (scale === "100") return v > 95 ? Number(v.toFixed(1)) : Number((v * 2).toFixed(1));
  if (scale === "300") return v <= 85 ? Number((v * 2).toFixed(1)) : Number(((v * 200) / 300).toFixed(1));
  if (v < 86) return Number((v * 2).toFixed(1));
  if (v > 165) return Number(((v * 200) / 300).toFixed(1));
  return Number(v.toFixed(1));
}

function buildHonestCutoffs(
  y2024: number | null,
  y2025: number | null,
  y2026: number | null
): {
  interviewCutoff2026: number | null;
  interviewCutoff2025: number;
  interviewCutoff2024: number;
  interviewCutoff2023: number;
  realCutoffs: PostRealCutoffs;
} {
  const c24 = y2024 && y2024 > 0 ? Number(y2024.toFixed(1)) : null;
  const c25 = y2025 && y2025 > 0 ? Number(y2025.toFixed(1)) : null;
  const c26 = y2026 && y2026 > 0 ? Number(y2026.toFixed(1)) : null;
  const recordedYears = [c24, c25, c26].filter((v) => v !== null).length;
  const latestYear: 2024 | 2025 | 2026 | undefined =
    c26 !== null ? 2026 : c25 !== null ? 2025 : c24 !== null ? 2024 : undefined;
  let provenanceLabel = "未公开逐岗进面分";
  if (c24 !== null && c25 !== null && c26 !== null) provenanceLabel = "24-26 三年官方实录";
  else if (c25 !== null && c26 !== null) provenanceLabel = "25-26 两年官方实录";
  else if (c24 !== null && c26 !== null) provenanceLabel = "24/26 两年官方实录";
  else if (c24 !== null && c25 !== null) provenanceLabel = "24-25 两年官方实录";
  else if (c26 !== null) provenanceLabel = "2026 官方实录";
  else if (c25 !== null) provenanceLabel = "2025 官方实录";
  else if (c24 !== null) provenanceLabel = "2024 官方实录";

  return {
    interviewCutoff2026: c26,
    interviewCutoff2025: c25 ?? c26 ?? c24 ?? 0,
    interviewCutoff2024: c24 && (c25 || c26) ? c24 : 0,
    interviewCutoff2023: 0,
    realCutoffs: {
      y2024: c24,
      y2025: c25,
      y2026: c26,
      recordedYears,
      ...(latestYear ? { latestYear } : {}),
      isEstimated: recordedYears === 0,
      provenanceLabel,
    },
  };
}

function makePostId(examName: string, code: string, dept: string, pos: string): string {
  const digest = crypto
    .createHash("md5")
    .update(`${examName}|${code}|${dept}|${pos}`)
    .digest("hex")
    .slice(0, 12);
  return `real-post-${digest}`;
}

async function fetchBuffer(url: string, signal: AbortSignal): Promise<Buffer> {
  const res = await fetch(url, {
    redirect: "follow",
    signal,
    headers: { "User-Agent": "GongKaoBrain/1.0" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
  return Buffer.from(await res.arrayBuffer());
}

async function fetchText(url: string, signal: AbortSignal): Promise<string> {
  const buf = await fetchBuffer(url, signal);
  return buf.toString("utf8");
}

function buildGithubRawUrls(ownerRepo: string, filePath: string, githubMirror?: string): string[] {
  const rawUrl = `https://raw.githubusercontent.com/${ownerRepo}/main/${filePath}`;
  const urls: string[] = [];
  const mirror = (githubMirror || "").trim().replace(/\/+$/, "");
  if (mirror) {
    urls.push(`${mirror}/${rawUrl}`);
  }
  urls.push(rawUrl);
  // jsDelivr CDN fallback (works reliably in mainland China!)
  urls.push(`https://cdn.jsdelivr.net/gh/${ownerRepo}@main/${filePath}`);
  return urls;
}

async function fetchXxPuanJson(
  filename: string,
  signal: AbortSignal,
  githubMirror?: string
): Promise<Record<string, unknown> | null> {
  const urls = buildGithubRawUrls("XxPuan/XxPuan.github.io", filename, githubMirror);
  for (const url of urls) {
    try {
      const txt = await fetchText(url, signal);
      const m = txt.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
      if (m) {
        return JSON.parse(m[1]) as Record<string, unknown>;
      }
    } catch {
      // try next mirror
    }
  }
  return null;
}

function writePostsInBatches(posts: PostItem[], log: (m: string) => void): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO custom_posts (
      id, exam_name, exam_year, province, city, region_level, education, majors_text,
      fresh_grad_only, political_status, min_exp_years, quota,
      competition_ratio, cutoff_2025, cutoff_avg3, recorded_years, has_real_diff, search_text, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  const BATCH = 2000;
  let written = 0;

  for (let i = 0; i < posts.length; i += BATCH) {
    const slice = posts.slice(i, i + BATCH);
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const p of slice) {
        const m = extractPostIndexMeta(p);
        stmt.run(
          p.id,
          m.examName,
          m.examYear,
          m.province,
          m.city,
          m.regionLevel,
          m.education,
          m.majorsText,
          m.freshGradOnly,
          m.politicalStatus,
          m.minExpYears,
          m.quota,
          m.competitionRatio,
          m.cutoff2025,
          m.cutoffAvg3,
          m.recordedYears,
          m.hasRealDiff,
          m.searchText,
          JSON.stringify(p),
          now
        );
      }
      db.exec("COMMIT");
      written += slice.length;
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore
      }
      throw err;
    }
  }
  db.exec("ANALYZE custom_posts;");
  log(`✓ 已分批极速写入 SQLite 岗位库：共 ${written.toLocaleString()} 条真实岗位`);
  return written;
}

export async function syncMegaPostsPureNode(
  cb: SyncProgressCallbacks,
  options?: { githubMirror?: string; npmRegistry?: string }
): Promise<{ imported: number; sources: string[] }> {
  const sources: string[] = [];
  const registries = [
    options?.npmRegistry?.trim().replace(/\/+$/, ""),
    "https://registry.npmmirror.com",
    "https://registry.npmjs.org",
  ].filter((x): x is string => Boolean(x));

  cb.progress(5, "正在连接国内镜像下载 @ha7ch/kaogong-pro 岗位数据包...");
  cb.log("正在从 npm 镜像获取全国 31 省与国考官方职位数据包 (@ha7ch/kaogong-pro)...");

  let tgzBuf: Buffer | null = null;
  let usedRegistry = "";
  let lastErr: unknown = null;

  for (const reg of registries) {
    try {
      const metaText = await fetchText(`${reg}/@ha7ch/kaogong-pro/latest`, cb.signal);
      const meta = JSON.parse(metaText) as { version?: string; dist?: { tarball?: string } };
      const tarballUrl = meta.dist?.tarball;
      if (!tarballUrl) throw new Error("未返回 tarball 地址");
      cb.log(`发现数据源 v${meta.version || "latest"}（线路：${reg}），正在下载压缩包...`);
      tgzBuf = await fetchBuffer(tarballUrl, cb.signal);
      usedRegistry = reg;
      break;
    } catch (err) {
      lastErr = err;
      cb.log(`线路 ${reg} 暂不可用，切换备用线路...`);
    }
  }

  if (!tgzBuf) {
    throw new Error(
      `无法下载岗位数据包：${lastErr instanceof Error ? lastErr.message : String(lastErr)}`
    );
  }

  sources.push(`@ha7ch/kaogong-pro (${usedRegistry})`);
  cb.progress(22, "正在纯内存解压 2024–2026 全国官方职位档案...");
  cb.log(`下载完成（${(tgzBuf.length / 1048576).toFixed(1)} MB），正在零依赖解压...`);

  const files = extractTarGzFiles(tgzBuf);
  const readJsonGz = (relPath: string): unknown => {
    const buf = files.get(`package/data/${relPath}`);
    if (!buf) return null;
    const raw = relPath.endsWith(".gz") ? zlib.gunzipSync(buf) : buf;
    return JSON.parse(raw.toString("utf8"));
  };

  // Load 2024..2026 positions
  type RawPos = Record<string, unknown>;
  const gkByYear = new Map<number, RawPos[]>();
  const skByYear = new Map<number, Map<string, RawPos[]>>();

  for (const yr of [2024, 2025, 2026]) {
    const parsed = readJsonGz(`positions/${yr}.json.gz`) as
      | RawPos[]
      | { positions?: RawPos[] }
      | null;
    const arr = Array.isArray(parsed) ? parsed : parsed?.positions ?? [];
    const gkList: RawPos[] = [];
    const skMap = new Map<string, RawPos[]>();
    for (const p of arr) {
      if (p.exam === "guokao") gkList.push(p);
      else if (p.exam === "shengkao") {
        const prov = cleanStr(p.province);
        if (!skMap.has(prov)) skMap.set(prov, []);
        skMap.get(prov)!.push(p);
      }
    }
    gkByYear.set(yr, gkList);
    skByYear.set(yr, skMap);
  }

  // Index national exam cutoffs 2024..2026
  const gkCutById = new Map<number, Map<string, number>>();
  const gkCutByKey = new Map<number, Map<string, number>>();
  for (const yr of [2024, 2025, 2026]) {
    const byId = new Map<string, number>();
    const byKey = new Map<string, number>();
    const posMap = new Map<string, RawPos>();
    for (const p of gkByYear.get(yr) ?? []) {
      const pid = cleanStr(p.id);
      if (pid) posMap.set(pid, p);
    }
    const cutJson = readJsonGz(`cutoffs/guokao-${yr}.json`) as
      | { positions?: { position_id?: string; min_score?: number }[] }
      | null;
    for (const entry of cutJson?.positions ?? []) {
      const pid = cleanStr(entry.position_id);
      const nv = normalizeCutoff(entry.min_score, "200");
      if (!pid || nv === null) continue;
      byId.set(pid, nv);
      const ref = posMap.get(pid);
      if (ref) {
        const k = `${normKey(ref.dept_name)}|${normKey(ref.bureau)}|${normKey(ref.position_name)}`;
        if (k.length > 4 && !byKey.has(k)) byKey.set(k, nv);
      }
    }
    gkCutById.set(yr, byId);
    gkCutByKey.set(yr, byKey);
  }

  cb.progress(40, "正在拉取 2027 最新国考与江苏/上海/天津职位表...");
  const allPosts: PostItem[] = [];
  const xxpuanCoveredProvinces = new Set<string>();

  // Try fetching XxPuan 2027 latest tables (National + Jiangsu + Shanghai + Tianjin)
  const xxGk = await fetchXxPuanJson("job-data-gk.js", cb.signal, options?.githubMirror);
  if (xxGk && Array.isArray(xxGk.posts)) {
    const S = Array.isArray(xxGk.S) ? (xxGk.S as string[]) : [];
    const postsArr = xxGk.posts as Record<string, unknown>[];
    cb.log(`✓ 已获取 2027 国考最新职位表：${postsArr.length.toLocaleString()} 个岗位`);
    sources.push("XxPuan 2027国考");
    for (let idx = 0; idx < postsArr.length; idx++) {
      const p = postsArr[idx];
      const dept = cleanStr(p.dp) || "中央国家机关";
      const bureau = cleanStr(p.ju);
      const posName = cleanStr(p.nm) || "综合管理岗";
      const code = cleanStr(p.c) || `GK27${String(idx + 1).padStart(5, "0")}`;
      const fullDept = bureau && bureau !== dept ? `${dept} · ${bureau}` : dept;
      const lvRaw = typeof p.lv === "number" && S[p.lv] ? S[p.lv] : "";
      const city = cleanStr(p.cy) || cleanStr(p.lc) || cleanStr(p.pv) || "北京市";
      const quota = Math.max(1, Math.round(parseFloatSafe(p.n) ?? 1));
      const key = `${normKey(dept)}|${normKey(bureau)}|${normKey(posName)}`;

      const c26 = gkCutById.get(2026)?.get(code) ?? gkCutByKey.get(2026)?.get(key) ?? null;
      const c25 = gkCutById.get(2025)?.get(code) ?? gkCutByKey.get(2025)?.get(key) ?? null;
      const c24 = gkCutById.get(2024)?.get(code) ?? gkCutByKey.get(2024)?.get(key) ?? null;
      const cf = buildHonestCutoffs(c24, c25, c26);

      const examName = "2027国家公务员考试";
      allPosts.push({
        id: makePostId(examName, code, fullDept, posName),
        examName,
        examYear: 2027,
        department: fullDept.slice(0, 90),
        positionName: posName.slice(0, 90),
        code: code.slice(0, 32),
        city: city.slice(0, 40),
        regionLevel: inferRegionLevel(lvRaw, dept, bureau, posName, true),
        quota,
        education: normalizeEducation(typeof p.ed === "number" ? S[p.ed] : p.ed),
        majors: parseMajors(p.mj),
        freshGradOnly: parseFreshGrad(p.fr, cleanStr(p.nt)),
        politicalStatus: normalizePolitical(typeof p.pl === "number" ? S[p.pl] : p.pl, cleanStr(p.nt)),
        minExpYears: parseMinExp(p.yr, cleanStr(p.nt)),
        applicantCount2025: quota,
        competitionRatio: 1,
        ...cf,
        notes: cleanStr(p.nt).slice(0, 200) || cf.realCutoffs.provenanceLabel || "官方招考岗位",
      });
    }
  } else {
    // Fallback: use 2026 Guokao from @ha7ch/kaogong-pro
    const gk26 = gkByYear.get(2026) ?? [];
    cb.log(`使用 @ha7ch/kaogong-pro 2026 国考全量职位表（${gk26.length.toLocaleString()} 岗）`);
    for (let idx = 0; idx < gk26.length; idx++) {
      const p = gk26[idx];
      const dept = cleanStr(p.dept_name) || "中央国家机关";
      const bureau = cleanStr(p.bureau);
      const posName = cleanStr(p.position_name) || "综合管理岗";
      const code = cleanStr(p.id) || `GK26${String(idx + 1).padStart(5, "0")}`;
      const fullDept = bureau && bureau !== dept ? `${dept} · ${bureau}` : dept;
      const key = `${normKey(dept)}|${normKey(bureau)}|${normKey(posName)}`;
      const c26 = gkCutById.get(2026)?.get(code) ?? gkCutByKey.get(2026)?.get(key) ?? null;
      const c25 = gkCutById.get(2025)?.get(code) ?? gkCutByKey.get(2025)?.get(key) ?? null;
      const c24 = gkCutById.get(2024)?.get(code) ?? gkCutByKey.get(2024)?.get(key) ?? null;
      const cf = buildHonestCutoffs(c24, c25, c26);
      const quota = Math.max(1, Math.round(parseFloatSafe(p.headcount ?? p.quota) ?? 1));
      const examName = "2026国家公务员考试";
      allPosts.push({
        id: makePostId(examName, code, fullDept, posName),
        examName,
        examYear: 2026,
        department: fullDept.slice(0, 90),
        positionName: posName.slice(0, 90),
        code: code.slice(0, 32),
        city: (cleanStr(p.work_location) || "北京市").slice(0, 40),
        regionLevel: inferRegionLevel(p.org_level, dept, bureau, posName, true),
        quota,
        education: normalizeEducation(p.education),
        majors: parseMajors(p.major),
        freshGradOnly: parseFreshGrad(p.fresh_grad, cleanStr(p.remarks)),
        politicalStatus: normalizePolitical(p.political, cleanStr(p.remarks)),
        minExpYears: parseMinExp(p.work_exp, cleanStr(p.remarks)),
        applicantCount2025: quota,
        competitionRatio: 1,
        ...cf,
        notes: cleanStr(p.remarks).slice(0, 200) || cf.realCutoffs.provenanceLabel || "官方招考岗位",
      });
    }
  }

  // Try XxPuan 2027 Jiangsu / Shanghai / Tianjin
  for (const [file, prov, examName] of [
    ["job-data-sk.js", "江苏", "2027江苏省考"],
    ["job-data-sh.js", "上海", "2027上海市考"],
    ["job-data-tj.js", "天津", "2027天津市考"],
  ] as const) {
    const xx = await fetchXxPuanJson(file, cb.signal, options?.githubMirror);
    if (xx && Array.isArray(xx.posts) && xx.posts.length > 0) {
      xxpuanCoveredProvinces.add(prov);
      const postsArr = xx.posts as Record<string, unknown>[];
      cb.log(`✓ 已获取 ${examName}：${postsArr.length.toLocaleString()} 个岗位`);
      sources.push(`XxPuan ${examName}`);
      for (let idx = 0; idx < postsArr.length; idx++) {
        const p = postsArr[idx];
        const code = cleanStr(p.i) || `${prov}27${String(idx + 1).padStart(5, "0")}`;
        const dept = cleanStr(p.un) || `${prov}省招录单位`;
        const posName = cleanStr(p.nm) || "综合管理岗";
        const quota = Math.max(1, Math.round(parseFloatSafe(p.n) ?? 1));
        const ap = parseFloatSafe(p.ap);
        const applicants = ap && ap > 0 ? Math.round(ap) : quota;
        const ratio = Number(Math.max(0.5, applicants / quota).toFixed(1));
        const c26 = normalizeCutoff(p.mn, "200");
        const cf = buildHonestCutoffs(null, null, c26);
        allPosts.push({
          id: makePostId(examName, code, dept, posName),
          examName,
          examYear: 2027,
          department: dept.slice(0, 90),
          positionName: posName.slice(0, 90),
          code: code.slice(0, 32),
          city: (cleanStr(p.cy) || cleanStr(p.dt) || PROVINCE_CAPITALS[prov] || `${prov}市`).slice(0, 40),
          regionLevel: inferRegionLevel(p.lv, dept, "", posName),
          quota,
          education: normalizeEducation(p.ed),
          majors: parseMajors(p.mj),
          freshGradOnly: parseFreshGrad(p.fr, cleanStr(p.nt)),
          politicalStatus: normalizePolitical(p.pl, cleanStr(p.nt)),
          minExpYears: parseMinExp(p.yr, cleanStr(p.nt)),
          applicantCount2025: applicants,
          competitionRatio: ratio,
          ...cf,
          notes: cleanStr(p.nt).slice(0, 200) || cf.realCutoffs.provenanceLabel || "官方招考岗位",
        });
      }
    }
  }

  cb.progress(58, "正在整合全国 31 省市省考职位表与历年实录进面分...");

  // Build all provincial posts from @ha7ch/kaogong-pro
  for (let pIdx = 0; pIdx < KP_PROVINCE_PLAN.length; pIdx++) {
    const plan = KP_PROVINCE_PLAN[pIdx];
    if (xxpuanCoveredProvinces.has(plan.province)) continue;

    const rawList =
      skByYear.get(plan.posYear)?.get(plan.province) ??
      skByYear.get(2025)?.get(plan.province) ??
      skByYear.get(2026)?.get(plan.province) ??
      [];
    if (rawList.length === 0) continue;

    const scale = PROV_SCORE_SCALE[plan.province] ?? "200";
    // Index real scores by code & (dept, pos)
    const scoresByYr = new Map<
      number,
      {
        byCode: Map<string, { score: number | null; applicants: number | null }>;
        byDn: Map<string, { score: number | null; applicants: number | null }>;
      }
    >();

    for (const [slug, sYr] of plan.scoreSpecs) {
      const rawScoreFile = readJsonGz(`scores/${slug}-${sYr}.json.gz`) as
        | { records?: Record<string, unknown>[] }
        | Record<string, unknown>[]
        | null;
      const records = Array.isArray(rawScoreFile)
        ? rawScoreFile
        : rawScoreFile?.records ?? [];
      if (records.length === 0) continue;
      const byCode = new Map<string, { score: number | null; applicants: number | null }>();
      const byDn = new Map<string, { score: number | null; applicants: number | null }>();
      for (const rec of records) {
        const sc = normalizeCutoff(
          rec.min_score ?? rec.score ?? rec.cutoff,
          scale,
          rec.xingce,
          rec.shenlun
        );
        const app = parseFloatSafe(rec.applicants ?? rec.applied ?? rec.register_count);
        const entry = { score: sc, applicants: app && app > 0 ? Math.round(app) : null };
        const code = cleanStr(rec.code);
        if (code && !byCode.has(code)) byCode.set(code, entry);
        const k = `${normKey(rec.dept)}|${normKey(rec.name)}`;
        if (k.length > 3 && !byDn.has(k)) byDn.set(k, entry);
      }
      scoresByYr.set(sYr, { byCode, byDn });
    }

    const examName = `${plan.posYear}${plan.province}省考`;
    const defaultCity = PROVINCE_CAPITALS[plan.province] || `${plan.province}市`;

    for (let idx = 0; idx < rawList.length; idx++) {
      const p = rawList[idx];
      const dept = cleanStr(p.dept_name) || `${plan.province}招录单位`;
      const bureau = cleanStr(p.bureau);
      const posName = cleanStr(p.position_name) || "综合管理岗";
      const code = cleanStr(p.id) || `${plan.province}${plan.posYear}${String(idx + 1).padStart(5, "0")}`;
      const fullDept = bureau && bureau !== dept ? `${dept} · ${bureau}` : dept;
      const quota = Math.max(1, Math.round(parseFloatSafe(p.headcount ?? p.quota) ?? 1));
      const dnKey = `${normKey(dept)}|${normKey(posName)}`;
      const bnKey = `${normKey(bureau)}|${normKey(posName)}`;

      const lookupYr = (yr: number) => {
        const idxMap = scoresByYr.get(yr);
        if (!idxMap) return null;
        return idxMap.byCode.get(code) ?? idxMap.byDn.get(dnKey) ?? idxMap.byDn.get(bnKey) ?? null;
      };

      const s26 = lookupYr(2026);
      const s25 = lookupYr(2025);
      const cf = buildHonestCutoffs(null, s25?.score ?? null, s26?.score ?? null);
      const appCount = s26?.applicants ?? s25?.applicants ?? quota;
      const ratio = Number(Math.max(0.5, appCount / quota).toFixed(1));
      const city = cleanStr(p.work_location || p.city) || defaultCity;

      allPosts.push({
        id: makePostId(examName, code, fullDept, posName),
        examName,
        examYear: plan.posYear,
        department: fullDept.slice(0, 90),
        positionName: posName.slice(0, 90),
        code: code.slice(0, 32),
        city: city.slice(0, 40),
        regionLevel: inferRegionLevel(p.org_level, dept, bureau, posName),
        quota,
        education: normalizeEducation(p.education),
        majors: parseMajors(p.major),
        freshGradOnly: parseFreshGrad(p.fresh_grad, cleanStr(p.remarks)),
        politicalStatus: normalizePolitical(p.political, cleanStr(p.remarks)),
        minExpYears: parseMinExp(p.work_exp, cleanStr(p.remarks)),
        applicantCount2025: appCount,
        competitionRatio: ratio,
        ...cf,
        notes: cleanStr(p.remarks).slice(0, 200) || cf.realCutoffs.provenanceLabel || "官方招考岗位",
      });
    }

    const pct = 58 + Math.round(((pIdx + 1) / KP_PROVINCE_PLAN.length) * 24);
    cb.progress(pct, `已解析 ${plan.province}（累计 ${allPosts.length.toLocaleString()} 岗）...`);
  }

  cb.progress(85, `正在批量写入 ${allPosts.length.toLocaleString()} 条真实岗位至本地 SQLite...`);
  const imported = writePostsInBatches(allPosts, cb.log);
  cb.progress(100, `岗位库同步完成：共入库 ${imported.toLocaleString()} 个全国真实岗位`);

  return { imported, sources };
}
