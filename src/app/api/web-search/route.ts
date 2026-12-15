import { NextRequest, NextResponse } from "next/server";
import { BUILTIN_POSTS } from "@/data/posts-data";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { BUILTIN_XINGCE_QUESTIONS } from "@/data/xingce-questions";
import { callOpenAiCompatible, extractJsonBlock } from "@/lib/ai-gateway";
import {
  countCustomPosts,
  extractQuestionMeta,
  getDb,
  getUserProfile,
  insertCustomShenlunCases,
  listCustomShenlunCases,
} from "@/lib/db";
import { ensureQuestionIndexPopulated, getTotalQuestionCount } from "@/lib/question-bank";
import { uid } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type OptionKey,
  type PostItem,
  type ShenlunCase,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchMode = "question" | "shenlun" | "post";

interface WebSearchResultItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  engine: "so360" | "bing_cn" | "duckduckgo" | "github_open";
  engineLabel: string;
  isOfficial: boolean;
  relevanceScore: number;
  publishedHint?: string;
}

interface EngineStatusItem {
  engine: "so360" | "bing_cn" | "duckduckgo" | "github_open" | "local_sqlite";
  label: string;
  status: "ok" | "limited" | "timeout" | "error" | "empty";
  count: number;
  durationMs: number;
  message?: string;
}

interface OfficialPortalLink {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  tag: string;
  highlighted?: boolean;
}

interface LocalQuestionHit {
  kind: "question";
  id: string;
  module: XingceModule;
  moduleLabel: string;
  subType: string;
  source: string;
  stem: string;
  options: { key: OptionKey; text: string }[];
  answer: OptionKey;
  difficulty: number;
  trigger5s: string;
  score: number;
}

interface LocalPostHit {
  kind: "post";
  id: string;
  examName: string;
  department: string;
  positionName: string;
  code: string;
  city: string;
  regionLevel: PostItem["regionLevel"];
  quota: number;
  education: PostItem["education"];
  majors: string[];
  freshGradOnly: boolean;
  politicalStatus: PostItem["politicalStatus"];
  minExpYears: number;
  competitionRatio: number;
  interviewCutoff2025: number;
  interviewCutoff2024: number;
  interviewCutoff2023: number;
  notes: string;
  score: number;
}

interface LocalShenlunHit {
  kind: "shenlun";
  id: string;
  title: string;
  source: string;
  questionType: ShenlunCase["questionType"];
  questionTypeLabel: string;
  wordLimit: number;
  maxScore: number;
  prompt: string;
  requirements: string[];
  rubricCount: number;
  score: number;
}

type LocalMatchItem = LocalQuestionHit | LocalPostHit | LocalShenlunHit;

interface AiExtractionPayload {
  attempted: boolean;
  usedAi: boolean;
  message: string;
  questions?: XingceQuestion[];
  posts?: PostItem[];
  shenlunDrafts?: Partial<ShenlunCase>[];
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ENGINE_TIMEOUT_MS = 6000;

const PROVINCE_PORTALS: {
  key: string;
  aliases: string[];
  name: string;
  url: string;
  desc: string;
}[] = [
  {
    key: "北京",
    aliases: ["北京", "京考"],
    name: "北京市人事考试通用平台 / 首都之窗公招",
    url: "https://rsj.beijing.gov.cn/ywsite/bjpta/",
    desc: "京考公告、职位表、成绩与进面名单官方发布",
  },
  {
    key: "上海",
    aliases: ["上海", "沪考"],
    name: "上海市公务员局 / 上海市职业能力考试院",
    url: "https://www.shacs.gov.cn/",
    desc: "沪考招录公告、职位简章与调剂信息",
  },
  {
    key: "天津",
    aliases: ["天津", "津考"],
    name: "天津市公开招考公务员专题",
    url: "http://rsks.hrss.tj.gov.cn/",
    desc: "天津省考招录公告、职位表与成绩查询",
  },
  {
    key: "重庆",
    aliases: ["重庆", "渝考"],
    name: "重庆市人力资源和社会保障局 · 人事考试",
    url: "https://rlsbj.cq.gov.cn/ywzl/rsks/",
    desc: "重庆公务员招录职位表与进面分数线",
  },
  {
    key: "江苏",
    aliases: ["江苏", "苏考"],
    name: "江苏省人事考试网 · 官方公告检索",
    url: "https://www.so.com/s?q=site%3Ajshrss.jiangsu.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "江苏省考 A/B/C 类公告、职位表与考务信息（直达官网站内检索防拦截）",
  },
  {
    key: "浙江",
    aliases: ["浙江", "浙考"],
    name: "浙江省公务员考试录用网 · 官方公告检索",
    url: "https://www.so.com/s?q=site%3Azjks.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "浙江省考职位查询、历年进面分与公告",
  },
  {
    key: "广东",
    aliases: ["广东", "粤考", "深圳"],
    name: "广东省公务员考试录用管理信息系统",
    url: "https://ggfw.hrss.gd.gov.cn/gwyks/",
    desc: "广东省考及深圳公考职位表、公告与笔试合格线",
  },
  {
    key: "山东",
    aliases: ["山东", "鲁考"],
    name: "灯塔-党建在线 · 山东录用公务员专栏",
    url: "https://www.dtdjzx.gov.cn/",
    desc: "山东省考招录职位表、面试名单与政策文件",
  },
  {
    key: "河南",
    aliases: ["河南", "豫考"],
    name: "河南省人事考试中心",
    url: "http://www.hnrsks.com/",
    desc: "河南省考职位表、准考证与进面信息",
  },
  {
    key: "四川",
    aliases: ["四川", "川考"],
    name: "四川省人力资源和社会保障厅 · 人事考试专栏",
    url: "https://www.scpta.com.cn/",
    desc: "四川上下半年省考招录职位与成绩公示",
  },
  {
    key: "湖北",
    aliases: ["湖北", "鄂考"],
    name: "湖北省人事考试网",
    url: "https://rst.hubei.gov.cn/hbrsksw/",
    desc: "湖北省考招录公告、职位表与资格复审名单",
  },
  {
    key: "湖南",
    aliases: ["湖南", "湘考"],
    name: "湖南人事考试网 · 官方公告检索",
    url: "https://www.so.com/s?q=site%3Ahunanpea.com+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "湖南省考职位表、成绩与进面分数查询",
  },
  {
    key: "安徽",
    aliases: ["安徽", "皖考"],
    name: "安徽省人事考试网 · 官方公告检索",
    url: "https://www.so.com/s?q=site%3Aapta.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "安徽省考招录职位表、公告与调剂",
  },
  {
    key: "江西",
    aliases: ["江西", "赣考"],
    name: "江西人事考试网",
    url: "http://www.jxpta.com/",
    desc: "江西省考招录公告、职位与面试名单",
  },
  {
    key: "福建",
    aliases: ["福建", "闽考"],
    name: "福建省公务员考试录用网",
    url: "http://gwykl.fujian.gov.cn/",
    desc: "福建省考职位检索、报名人数与进面分",
  },
  {
    key: "河北",
    aliases: ["河北", "冀考"],
    name: "河北省公务员考试专题网站",
    url: "http://www.hebpta.com.cn/",
    desc: "河北省考公告、职位表与考区安排",
  },
  {
    key: "山西",
    aliases: ["山西", "晋考"],
    name: "山西人事考试专栏",
    url: "http://rst.shanxi.gov.cn/rsks/",
    desc: "山西省考招录公告、职位与资格复审",
  },
  {
    key: "辽宁",
    aliases: ["辽宁", "辽考"],
    name: "辽宁人事考试网",
    url: "https://www.lnrsks.com/",
    desc: "辽宁省考招录公告与职位信息",
  },
  {
    key: "吉林",
    aliases: ["吉林", "吉考"],
    name: "吉林公务员考试网",
    url: "http://www.jlgwyks.cn/",
    desc: "吉林省考职位表、公告与进面分数",
  },
  {
    key: "黑龙江",
    aliases: ["黑龙江", "黑考"],
    name: "黑龙江省公务员考试网",
    url: "http://www.hljsgwy.org.cn/",
    desc: "黑龙江省考职位表与成绩查询",
  },
  {
    key: "陕西",
    aliases: ["陕西", "陕考"],
    name: "陕西人事考试网",
    url: "http://www.sxrsks.cn/",
    desc: "陕西省考职位表、报名统计与进面名单",
  },
  {
    key: "甘肃",
    aliases: ["甘肃", "甘考"],
    name: "甘肃省人力资源和社会保障厅 · 人事考试",
    url: "https://ks.rst.gansu.gov.cn/",
    desc: "甘肃省考招录公告与职位表",
  },
  {
    key: "云南",
    aliases: ["云南", "云考"],
    name: "云南省公务员招录专栏 · 官方检索",
    url: "https://www.so.com/s?q=site%3Ayn.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "云南省考职位表与进面分数线",
  },
  {
    key: "贵州",
    aliases: ["贵州", "黔考"],
    name: "贵州人事考试信息网 · 官方检索",
    url: "https://www.so.com/s?q=site%3Aguizhou.gov.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "贵州省考招录公告、职位表与成绩",
  },
  {
    key: "广西",
    aliases: ["广西", "桂考"],
    name: "广西人事考试网 · 官方检索",
    url: "https://www.so.com/s?q=site%3Agxpta.com.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "广西区考招录公告与职位表",
  },
  {
    key: "海南",
    aliases: ["海南", "琼考"],
    name: "海南省考试局 / 南海先锋公招",
    url: "https://www.nanhaixf.gov.cn/",
    desc: "海南省考招录公告与岗位查询",
  },
  {
    key: "内蒙古",
    aliases: ["内蒙古", "蒙考"],
    name: "内蒙古人事考试网",
    url: "http://www.impta.com.cn/",
    desc: "内蒙古公务员招录职位表与公告",
  },
  {
    key: "新疆",
    aliases: ["新疆"],
    name: "新疆人事考试中心 · 官方检索",
    url: "https://www.so.com/s?q=site%3Axjrsks.com.cn+%E5%85%AC%E5%8A%A1%E5%91%98+%E8%81%8C%E4%BD%8D%E8%A1%A8",
    desc: "新疆公务员招录公告与职位查询",
  },
  {
    key: "宁夏",
    aliases: ["宁夏"],
    name: "宁夏人事考试中心",
    url: "https://www.nxpta.com/",
    desc: "宁夏公务员招录公告与职位信息",
  },
  {
    key: "青海",
    aliases: ["青海"],
    name: "青海省人事考试信息网",
    url: "http://www.qhpta.com/",
    desc: "青海省考招录公告与职位表",
  },
  {
    key: "西藏",
    aliases: ["西藏"],
    name: "西藏自治区人力资源和社会保障厅",
    url: "http://hrss.xizang.gov.cn/",
    desc: "西藏公考招录公告与考务信息",
  },
];

const OFFICIAL_DOMAIN_RE =
  /(\.gov\.cn|\.edu\.cn|scs\.gov\.cn|cpta\.com\.cn|pta\.|rsks|gwyks|github\.com)$/i;

const GONGKAO_SIGNAL_RE =
  /公务员|国考|省考|行测|申论|真题|职位|岗位|进面|分数线|报录比|税务|招录|选调|联考|考公|资料分析|判断推理|数量关系|言语|常识|政治理论|面试|笔试|模考|解析|答案|行政执法|事业编|公基|科员|主任科员/;

function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  return input
    .replace(/&nbsp;|&ensp;|&emsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&middot;|&#183;|&#0183;/gi, "·")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&ldquo;/gi, "“")
    .replace(/&rdquo;/gi, "”")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rsquo;/gi, "’")
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, hex: string) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff
        ? String.fromCodePoint(cp)
        : "";
    })
    .replace(/&#(\d{1,7});/g, (_, dec: string) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff
        ? String.fromCodePoint(cp)
        : "";
    });
}

function stripHtmlTags(raw: string): string {
  return decodeHtmlEntities(
    raw
      .replace(/<(?:script|style|noscript|svg)[\s\S]*?<\/(?:script|style|noscript|svg)>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function extractDomain(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    return u.hostname.replace(/^www\./i, "");
  } catch {
    return "web";
  }
}

function isOfficialDomain(domain: string): boolean {
  return OFFICIAL_DOMAIN_RE.test(domain);
}

function isSafeExternalUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function resolveBingRedirectUrl(rawHref: string): string {
  const cleaned = decodeHtmlEntities(rawHref).trim();
  if (!cleaned) return "";
  try {
    const u = new URL(cleaned, "https://cn.bing.com");
    if (u.pathname.startsWith("/ck/a")) {
      const encoded = u.searchParams.get("u");
      if (encoded && encoded.startsWith("a1")) {
        const b64 = encoded.slice(2).replace(/-/g, "+").replace(/_/g, "/");
        const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
        const decoded = Buffer.from(padded, "base64").toString("utf8");
        if (/^https?:\/\//i.test(decoded)) {
          return decoded;
        }
      }
    }
    return u.toString();
  } catch {
    return cleaned;
  }
}

function resolveDdgRedirectUrl(rawHref: string): string {
  let cleaned = decodeHtmlEntities(rawHref).trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("//")) cleaned = `https:${cleaned}`;
  try {
    const u = new URL(cleaned, "https://html.duckduckgo.com");
    const uddg = u.searchParams.get("uddg");
    if (uddg && /^https?:\/\//i.test(uddg)) {
      return uddg;
    }
    return u.toString();
  } catch {
    return cleaned;
  }
}

function normalizeUrlKey(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const cleanPath = u.pathname.replace(/\/+$/, "");
    return `${u.hostname.replace(/^www\./, "").toLowerCase()}${cleanPath}${u.search}`.slice(0, 220);
  } catch {
    return urlStr.toLowerCase().slice(0, 220);
  }
}

function normalizeMode(raw: unknown): SearchMode {
  if (raw === "post" || raw === "shenlun" || raw === "question") return raw;
  return "question";
}

function buildEnhancedQuery(rawQuery: string, mode: SearchMode): string {
  const q = rawQuery.trim();
  const additions: string[] = [];

  if (mode === "post") {
    if (!/公务员|国考|省考|选调|联考|事业编|京考|沪考|粤考|苏考|浙考|鲁考/.test(q)) {
      additions.push("公务员");
    }
    if (!/职位表|岗位/.test(q)) additions.push("职位表");
    if (!/进面|分数线/.test(q)) additions.push("进面分数线");
    if (!/报录比|竞争比/.test(q)) additions.push("报录比");
  } else if (mode === "shenlun") {
    if (!/公务员|国考|省考|选调|联考/.test(q)) additions.push("公务员");
    if (!/申论/.test(q)) additions.push("申论");
    if (!/真题|试卷/.test(q)) additions.push("真题");
    if (!/给定资料|材料/.test(q)) additions.push("给定资料");
    if (!/参考答案|解析|范文/.test(q)) additions.push("参考答案");
  } else {
    if (!/公务员|国考|省考|选调|联考/.test(q)) additions.push("公务员");
    if (!/行测/.test(q)) additions.push("行测");
    if (!/真题|例题|模拟/.test(q)) additions.push("真题");
    if (!/解析/.test(q)) additions.push("解析");
    if (!/答案/.test(q)) additions.push("答案");
  }

  return [q, ...additions].join(" ").replace(/\s+/g, " ").trim();
}

function tokenizeQuery(rawQuery: string): string[] {
  const baseParts = rawQuery
    .trim()
    .split(/[\s,，。；;、/|()（）【】\[\]+·]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const tokens = new Set<string>();
  for (const part of baseParts) {
    tokens.add(part.toLowerCase());

    // Split year prefix like "2026国考" -> "2026", "国考"
    const yearPrefix = part.match(/^(20\d{2})(.+)$/);
    if (yearPrefix) {
      tokens.add(yearPrefix[1]);
      if (yearPrefix[2].length >= 2) tokens.add(yearPrefix[2].toLowerCase());
    }

    // Split province + 省考/公考 like "江苏省考" -> "江苏", "省考"
    for (const p of PROVINCE_PORTALS) {
      for (const alias of p.aliases) {
        if (part.includes(alias) && part !== alias) {
          tokens.add(p.key);
          const rest = part.replace(alias, "").replace(/^20\d{2}/, "").trim();
          if (rest.length >= 2) tokens.add(rest.toLowerCase());
        }
      }
    }
  }

  return Array.from(tokens).filter((t) => t.length >= 2 || /^\d+$/.test(t));
}

function computeRelevance(
  title: string,
  snippet: string,
  domain: string,
  tokens: string[],
  mode: SearchMode
): { score: number; contentHits: number; hasGongkaoSignal: boolean } {
  const hay = `${title} ${snippet}`.toLowerCase();
  const titleLower = title.toLowerCase();
  let score = 0;
  let contentHits = 0;

  for (const tok of tokens) {
    const isYear = /^20\d{2}$/.test(tok);
    if (titleLower.includes(tok)) {
      score += isYear ? 8 : 22;
      if (!isYear) contentHits++;
    } else if (hay.includes(tok)) {
      score += isYear ? 4 : 12;
      if (!isYear) contentHits++;
    }
  }

  const hasGongkaoSignal = GONGKAO_SIGNAL_RE.test(hay);
  if (hasGongkaoSignal) score += 16;

  if (mode === "post" && /职位|岗位|进面|分数线|报录比|招录|招考|税务|公安|海关|发改/.test(hay)) {
    score += 14;
  } else if (mode === "shenlun" && /申论|给定资料|归纳概括|大作文|公文|对策|参考答案|行政执法/.test(hay)) {
    score += 14;
  } else if (mode === "question" && /行测|真题|解析|答案|资料分析|判断推理|数量关系|言语|政治理论|常识/.test(hay)) {
    score += 14;
  }

  if (isOfficialDomain(domain)) score += 18;
  if (/offcn|huatu|fenbi|chinagwy|gongkao|wenku|renrendoc|github\.com/i.test(domain)) {
    score += 8;
  }

  return { score, contentHits, hasGongkaoSignal };
}

async function fetchWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs = ENGINE_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      headers,
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================================
// Engine 1: 360 Chinese Live Web Search (so.com)
// ============================================================================
async function searchSo360(
  enhancedQuery: string,
  tokens: string[],
  mode: SearchMode
): Promise<{ items: WebSearchResultItem[]; status: EngineStatusItem }> {
  const t0 = Date.now();
  const url = `https://www.so.com/s?q=${encodeURIComponent(enhancedQuery)}`;

  try {
    const res = await fetchWithTimeout(url, {
      "User-Agent": BROWSER_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    });

    const durationMs = Date.now() - t0;
    if (!res.ok) {
      return {
        items: [],
        status: {
          engine: "so360",
          label: "360 中文实时引擎",
          status: res.status === 403 || res.status === 429 ? "limited" : "error",
          count: 0,
          durationMs,
          message: `HTTP ${res.status}`,
        },
      };
    }

    const html = await res.text();
    const blocks = html.split(/<li[^>]*class="[^"]*\bres-list\b[^"]*"[^>]*>/i).slice(1);
    const items: WebSearchResultItem[] = [];

    for (let i = 0; i < blocks.length && items.length < 10; i++) {
      const chunk = blocks[i].split(/<\/li>/i)[0] ?? blocks[i].slice(0, 6000);
      const h3Match = chunk.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
      if (!h3Match) continue;

      const aMatch = h3Match[1].match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!aMatch) continue;

      const title = stripHtmlTags(aMatch[2]);
      if (!title || title.length < 4 || /其他人还搜了|相关搜索/.test(title)) continue;

      const mdurlMatch =
        h3Match[1].match(/data-mdurl="([^"]+)"/i) || chunk.match(/data-mdurl="([^"]+)"/i);
      let href = decodeHtmlEntities((mdurlMatch?.[1] || aMatch[1]).trim());
      if (href.startsWith("/")) href = `https://www.so.com${href}`;
      if (!isSafeExternalUrl(href)) continue;

      const domain = extractDomain(href);
      if (/e\.360\.cn|mediav\.com|360kan\.com|image\.so\.com|video\.so\.com|baike\.so\.com/i.test(domain)) {
        continue;
      }

      // Extract clean descriptive snippet from remaining markup
      const bodyWithoutH3 = chunk
        .replace(/<h3[\s\S]*?<\/h3>/gi, " ")
        .replace(/<p[^>]*class="[^"]*res-linkinfo[^"]*"[^>]*>[\s\S]*?<\/p>/gi, " ")
        .replace(/<cite[\s\S]*?<\/cite>/gi, " ")
        .replace(/<(?:script|style)[\s\S]*?<\/(?:script|style)>/gi, " ");

      const candidateParts: string[] = [];
      const descMatches = bodyWithoutH3.matchAll(
        /<(?:p|div)[^>]*class="[^"]*(?:res-desc|g-ellipsis|res-rich|res-comm-con)[^"]*"[^>]*>([\s\S]*?)<\/(?:p|div)>/gi
      );
      for (const m of descMatches) {
        const clean = stripHtmlTags(m[1]);
        if (clean.length > 10) candidateParts.push(clean);
      }
      if (candidateParts.length === 0) {
        const fallbackClean = stripHtmlTags(bodyWithoutH3);
        if (fallbackClean.length > 10) candidateParts.push(fallbackClean);
      }

      const snippet = (candidateParts.join(" · ") || title)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 260);

      const dateMatch = snippet.match(/(20\d{2}年\d{1,2}月\d{1,2}日|\d+\s*天前)/);
      const rel = computeRelevance(title, snippet, domain, tokens, mode);

      items.push({
        id: `so_${i}_${Math.abs(title.length * 31 + i)}`,
        title,
        url: href,
        domain,
        snippet,
        engine: "so360",
        engineLabel: "360中文实时",
        isOfficial: isOfficialDomain(domain),
        relevanceScore: rel.score,
        publishedHint: dateMatch?.[1],
      });
    }

    return {
      items,
      status: {
        engine: "so360",
        label: "360 中文实时引擎",
        status: items.length > 0 ? "ok" : "empty",
        count: items.length,
        durationMs,
        message: items.length > 0 ? `实时命中 ${items.length} 条` : "本次未返回可解析条目",
      },
    };
  } catch (err) {
    const durationMs = Date.now() - t0;
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      items: [],
      status: {
        engine: "so360",
        label: "360 中文实时引擎",
        status: isAbort ? "timeout" : "error",
        count: 0,
        durationMs,
        message: isAbort ? "6s 请求超时，已平滑跳过" : err instanceof Error ? err.message.slice(0, 60) : "网络异常",
      },
    };
  }
}

// ============================================================================
// Engine 2: Bing CN / Bing Global HTML Search (cn.bing.com)
// ============================================================================
async function searchBingCn(
  enhancedQuery: string,
  tokens: string[],
  mode: SearchMode
): Promise<{ items: WebSearchResultItem[]; status: EngineStatusItem }> {
  const t0 = Date.now();
  const url = `https://cn.bing.com/search?q=${encodeURIComponent(enhancedQuery)}&setlang=zh-Hans&ensearch=0`;

  try {
    const res = await fetchWithTimeout(url, {
      "User-Agent": BROWSER_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    });

    const durationMs = Date.now() - t0;
    if (!res.ok) {
      return {
        items: [],
        status: {
          engine: "bing_cn",
          label: "Bing CN 网页搜索",
          status: res.status === 403 || res.status === 429 ? "limited" : "error",
          count: 0,
          durationMs,
          message: `HTTP ${res.status}`,
        },
      };
    }

    const html = await res.text();
    const parts = html.split(/<li[^>]*class="[^"]*\bb_algo\b[^"]*"[^>]*>/i).slice(1);
    const items: WebSearchResultItem[] = [];
    let filteredNoise = 0;

    for (let i = 0; i < parts.length && items.length < 10; i++) {
      const chunk = parts[i].slice(0, 7500);
      const h2Match = chunk.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
      if (!h2Match) continue;

      const aMatch = h2Match[1].match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!aMatch) continue;

      const href = resolveBingRedirectUrl(aMatch[1]);
      if (!isSafeExternalUrl(href)) continue;

      const title = stripHtmlTags(aMatch[2]);
      if (!title || title.length < 3) continue;

      const snippetMatch =
        chunk.match(/<p[^>]*class="[^"]*b_lineclamp[^"]*"[^>]*>([\s\S]*?)<\/p>/i) ||
        chunk.match(/<div[^>]*class="[^"]*b_caption[^"]*"[^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i);

      const snippet = stripHtmlTags(snippetMatch?.[1] || "")
        .replace(/阅读更多$/g, "")
        .trim()
        .slice(0, 260);

      const domain = extractDomain(href);
      const rel = computeRelevance(title, snippet, domain, tokens, mode);

      // Guard against Bing CN generic year-only fallback noise (e.g. holiday calendars)
      if (rel.contentHits === 0 && !rel.hasGongkaoSignal) {
        filteredNoise++;
        continue;
      }

      const dateMatch = snippet.match(/(20\d{2}年\d{1,2}月\d{1,2}日|\d+\s*天之前)/);

      items.push({
        id: `bing_${i}_${Math.abs(title.length * 17 + i)}`,
        title,
        url: href,
        domain,
        snippet: snippet || title,
        engine: "bing_cn",
        engineLabel: "Bing CN",
        isOfficial: isOfficialDomain(domain),
        relevanceScore: rel.score,
        publishedHint: dateMatch?.[1],
      });
    }

    return {
      items,
      status: {
        engine: "bing_cn",
        label: "Bing CN 网页搜索",
        status: items.length > 0 ? "ok" : filteredNoise > 0 ? "limited" : "empty",
        count: items.length,
        durationMs,
        message:
          items.length > 0
            ? `实时命中 ${items.length} 条`
            : filteredNoise > 0
            ? `已自动过滤 ${filteredNoise} 条低相关泛化结果`
            : "本次未命中有效条目",
      },
    };
  } catch (err) {
    const durationMs = Date.now() - t0;
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      items: [],
      status: {
        engine: "bing_cn",
        label: "Bing CN 网页搜索",
        status: isAbort ? "timeout" : "error",
        count: 0,
        durationMs,
        message: isAbort ? "6s 请求超时，已平滑跳过" : err instanceof Error ? err.message.slice(0, 60) : "网络异常",
      },
    };
  }
}

// ============================================================================
// Engine 3: DuckDuckGo HTML Lite (html.duckduckgo.com/html/)
// ============================================================================
async function searchDuckDuckGo(
  enhancedQuery: string,
  tokens: string[],
  mode: SearchMode
): Promise<{ items: WebSearchResultItem[]; status: EngineStatusItem }> {
  const t0 = Date.now();
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(enhancedQuery)}`;

  try {
    const res = await fetchWithTimeout(url, {
      "User-Agent": BROWSER_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    });

    const durationMs = Date.now() - t0;
    // DDG returns HTTP 202 when rate-limited / anomaly check — never bypass, report cleanly
    if (res.status === 202 || res.status === 403 || res.status === 429) {
      return {
        items: [],
        status: {
          engine: "duckduckgo",
          label: "DuckDuckGo Lite",
          status: "limited",
          count: 0,
          durationMs,
          message: `上游限流校验 (HTTP ${res.status})，已自动切换其他实时源`,
        },
      };
    }

    if (!res.ok) {
      return {
        items: [],
        status: {
          engine: "duckduckgo",
          label: "DuckDuckGo Lite",
          status: "error",
          count: 0,
          durationMs,
          message: `HTTP ${res.status}`,
        },
      };
    }

    const html = await res.text();
    const blocks = html.split(/<div[^>]*class="[^"]*\bresult\b[^"]*"[^>]*>/i).slice(1);
    const items: WebSearchResultItem[] = [];

    for (let i = 0; i < blocks.length && items.length < 10; i++) {
      const chunk = blocks[i].slice(0, 4000);
      const linkMatch = chunk.match(
        /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i
      );
      if (!linkMatch) continue;

      const href = resolveDdgRedirectUrl(linkMatch[1]);
      if (!isSafeExternalUrl(href)) continue;

      const title = stripHtmlTags(linkMatch[2]);
      if (!title || title.length < 3) continue;

      const snipMatch = chunk.match(
        /<(?:a|div|span)[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i
      );
      const snippet = stripHtmlTags(snipMatch?.[1] || "").slice(0, 260);
      const domain = extractDomain(href);
      const rel = computeRelevance(title, snippet, domain, tokens, mode);

      items.push({
        id: `ddg_${i}_${Math.abs(title.length * 19 + i)}`,
        title,
        url: href,
        domain,
        snippet: snippet || title,
        engine: "duckduckgo",
        engineLabel: "DuckDuckGo",
        isOfficial: isOfficialDomain(domain),
        relevanceScore: rel.score,
      });
    }

    return {
      items,
      status: {
        engine: "duckduckgo",
        label: "DuckDuckGo Lite",
        status: items.length > 0 ? "ok" : "empty",
        count: items.length,
        durationMs,
        message: items.length > 0 ? `实时命中 ${items.length} 条` : "本次未命中有效条目",
      },
    };
  } catch (err) {
    const durationMs = Date.now() - t0;
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      items: [],
      status: {
        engine: "duckduckgo",
        label: "DuckDuckGo Lite",
        status: isAbort ? "timeout" : "error",
        count: 0,
        durationMs,
        message: isAbort ? "6s 请求超时，已平滑跳过" : err instanceof Error ? err.message.slice(0, 60) : "网络异常",
      },
    };
  }
}

// ============================================================================
// Engine 4: GitHub Public Open-Source Exam Repo Search (Zero API Key)
// ============================================================================
async function searchGitHubOpenRepos(
  rawQuery: string,
  tokens: string[],
  mode: SearchMode
): Promise<{ items: WebSearchResultItem[]; status: EngineStatusItem }> {
  const t0 = Date.now();
  const modeKw = mode === "post" ? "公务员 职位" : mode === "shenlun" ? "公务员 申论" : "公务员 行测 真题";
  const coreTerms = tokens
    .filter((t) => !/^20\d{2}$/.test(t))
    .slice(0, 2)
    .join(" ");
  const ghQuery = `${coreTerms || rawQuery.slice(0, 24)} ${modeKw}`.trim();
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(ghQuery)}&sort=stars&per_page=4`;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        "User-Agent": "GongkaoBrain-OpenSearch/1.0",
        Accept: "application/vnd.github+json",
      },
      5000
    );

    const durationMs = Date.now() - t0;
    if (!res.ok) {
      return {
        items: [],
        status: {
          engine: "github_open",
          label: "GitHub 开源题库仓",
          status: res.status === 403 || res.status === 429 ? "limited" : "error",
          count: 0,
          durationMs,
          message: res.status === 403 ? "匿名速率上限，稍后再试" : `HTTP ${res.status}`,
        },
      };
    }

    const data = (await res.json()) as {
      items?: {
        id: number;
        full_name: string;
        html_url: string;
        description?: string | null;
        stargazers_count?: number;
        updated_at?: string;
        topics?: string[];
      }[];
    };

    const items: WebSearchResultItem[] = (data.items ?? [])
      .filter((repo) => repo.html_url && isSafeExternalUrl(repo.html_url))
      .map((repo) => {
        const stars = Number(repo.stargazers_count ?? 0);
        const title = `[开源仓 ★${stars}] ${repo.full_name}`;
        const desc = repo.description?.trim() || "开源公务员备考/真题/职位数据仓库";
        const topicsText =
          Array.isArray(repo.topics) && repo.topics.length > 0
            ? ` · 标签：${repo.topics.slice(0, 4).join(" / ")}`
            : "";
        const snippet = `${desc}${topicsText}`.slice(0, 240);
        const rel = computeRelevance(title, snippet, "github.com", tokens, mode);
        return {
          id: `gh_${repo.id}`,
          title,
          url: repo.html_url,
          domain: "github.com",
          snippet,
          engine: "github_open",
          engineLabel: "GitHub开源",
          isOfficial: true,
          relevanceScore: rel.score + Math.min(12, Math.floor(Math.log10(stars + 1) * 4)),
          publishedHint: repo.updated_at ? repo.updated_at.slice(0, 10) : undefined,
        };
      });

    return {
      items,
      status: {
        engine: "github_open",
        label: "GitHub 开源题库仓",
        status: items.length > 0 ? "ok" : "empty",
        count: items.length,
        durationMs,
        message: items.length > 0 ? `发现 ${items.length} 个开源仓` : "暂无匹配开源仓",
      },
    };
  } catch (err) {
    const durationMs = Date.now() - t0;
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      items: [],
      status: {
        engine: "github_open",
        label: "GitHub 开源题库仓",
        status: isAbort ? "timeout" : "error",
        count: 0,
        durationMs,
        message: isAbort ? "5s 请求超时" : "网络异常",
      },
    };
  }
}

// ============================================================================
// Engine 5: Local SQLite Mega-Bank Hybrid Search (< 10ms)
// ============================================================================
function searchLocalSqlite(
  rawQuery: string,
  tokens: string[],
  mode: SearchMode,
  limit = 10
): {
  matches: LocalMatchItem[];
  totalMatched: number;
  bankTotal: number;
  status: EngineStatusItem;
} {
  const t0 = Date.now();
  const safeTokens = tokens.slice(0, 5);
  const needle = rawQuery.trim().toLowerCase();

  try {
    if (mode === "question") {
      ensureQuestionIndexPopulated();
      const db = getDb();
      const bankTotal = getTotalQuestionCount();
      const seen = new Set<string>();
      const scored: LocalQuestionHit[] = [];

      const scoreQ = (q: XingceQuestion): number => {
        const meta = extractQuestionMeta(q);
        const hay = `${meta.searchText} ${q.source} ${q.subType} ${q.stem} ${XINGCE_MODULE_META[q.module].label}`.toLowerCase();
        let s = 0;
        if (hay.includes(needle)) s += 30;
        for (const t of safeTokens) {
          if (hay.includes(t)) s += /^20\d{2}$/.test(t) ? 8 : 16;
        }
        return s;
      };

      const pushQ = (q: XingceQuestion) => {
        if (seen.has(q.id)) return;
        const sc = scoreQ(q);
        if (sc <= 0) return;
        seen.add(q.id);
        scored.push({
          kind: "question",
          id: q.id,
          module: q.module,
          moduleLabel: XINGCE_MODULE_META[q.module]?.label ?? q.module,
          subType: q.subType,
          source: q.source,
          stem: q.stem,
          options: q.options.map((o) => ({ key: o.key, text: o.text })),
          answer: q.answer,
          difficulty: q.difficulty,
          trigger5s: q.analysis?.trigger5s ?? "",
          score: sc,
        });
      };

      for (const q of BUILTIN_XINGCE_QUESTIONS) pushQ(q);

      if (safeTokens.length > 0) {
        // Strict AND first for pinpoint accuracy
        const andWhere = safeTokens.map(() => "(search_text LIKE ? OR source LIKE ? OR province LIKE ? OR sub_type LIKE ?)").join(" AND ");
        const andParams: string[] = [];
        for (const t of safeTokens) {
          const p = `%${t}%`;
          andParams.push(p, p, p, p);
        }
        const andRows = db
          .prepare(`SELECT payload FROM custom_questions WHERE ${andWhere} ORDER BY exam_year DESC LIMIT 30`)
          .all(...andParams) as { payload: string }[];

        for (const r of andRows) {
          try {
            pushQ(JSON.parse(r.payload) as XingceQuestion);
          } catch {}
        }

        // Broaden with OR if strict AND has fewer than limit hits
        if (scored.length < limit) {
          const orWhere = safeTokens.map(() => "(search_text LIKE ? OR source LIKE ? OR province LIKE ? OR sub_type LIKE ?)").join(" OR ");
          const orRows = db
            .prepare(`SELECT payload FROM custom_questions WHERE ${orWhere} ORDER BY exam_year DESC LIMIT 80`)
            .all(...andParams) as { payload: string }[];
          for (const r of orRows) {
            try {
              pushQ(JSON.parse(r.payload) as XingceQuestion);
            } catch {}
          }
        }
      }

      scored.sort((a, b) => b.score - a.score);
      const durationMs = Date.now() - t0;
      return {
        matches: scored.slice(0, limit),
        totalMatched: scored.length,
        bankTotal,
        status: {
          engine: "local_sqlite",
          label: `本地 SQLite 题库 (${bankTotal.toLocaleString()}题)`,
          status: scored.length > 0 ? "ok" : "empty",
          count: scored.length,
          durationMs,
          message: `秒查命中 ${scored.length} 题`,
        },
      };
    }

    if (mode === "post") {
      const db = getDb();
      const customTotal = countCustomPosts();
      const bankTotal = BUILTIN_POSTS.length + customTotal;
      const seen = new Set<string>();
      const scored: LocalPostHit[] = [];

      const scorePost = (p: PostItem): number => {
        const hay = `${p.examName} ${p.department} ${p.positionName} ${p.code} ${p.city} ${p.regionLevel} ${p.education} ${p.majors.join(" ")} ${p.notes}`.toLowerCase();
        let s = 0;
        if (hay.includes(needle)) s += 35;
        for (const t of safeTokens) {
          if (hay.includes(t)) s += /^20\d{2}$/.test(t) ? 6 : 18;
        }
        return s;
      };

      const pushPost = (p: PostItem) => {
        if (seen.has(p.id)) return;
        const sc = scorePost(p);
        if (sc <= 0) return;
        seen.add(p.id);
        scored.push({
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
          majors: p.majors,
          freshGradOnly: p.freshGradOnly,
          politicalStatus: p.politicalStatus,
          minExpYears: p.minExpYears,
          competitionRatio: p.competitionRatio,
          interviewCutoff2025: p.interviewCutoff2025,
          interviewCutoff2024: p.interviewCutoff2024,
          interviewCutoff2023: p.interviewCutoff2023,
          notes: p.notes,
          score: sc,
        });
      };

      for (const p of BUILTIN_POSTS) pushPost(p);

      if (safeTokens.length > 0) {
        const andWhere = safeTokens
          .map(() => "(search_text LIKE ? OR province LIKE ? OR city LIKE ? OR majors_text LIKE ? OR (search_text = '' AND payload LIKE ?))")
          .join(" AND ");
        const andParams: string[] = [];
        for (const t of safeTokens) {
          const p = `%${t}%`;
          andParams.push(p, p, p, p, p);
        }
        const andRows = db
          .prepare(`SELECT payload FROM custom_posts WHERE ${andWhere} ORDER BY cutoff_2025 DESC LIMIT 40`)
          .all(...andParams) as { payload: string }[];
        for (const r of andRows) {
          try {
            pushPost(JSON.parse(r.payload) as PostItem);
          } catch {}
        }

        if (scored.length < limit) {
          const orWhere = safeTokens
            .map(() => "(search_text LIKE ? OR province LIKE ? OR city LIKE ? OR majors_text LIKE ? OR (search_text = '' AND payload LIKE ?))")
            .join(" OR ");
          const orRows = db
            .prepare(`SELECT payload FROM custom_posts WHERE ${orWhere} ORDER BY cutoff_2025 DESC LIMIT 80`)
            .all(...andParams) as { payload: string }[];
          for (const r of orRows) {
            try {
              pushPost(JSON.parse(r.payload) as PostItem);
            } catch {}
          }
        }
      }

      scored.sort((a, b) => b.score - a.score || b.interviewCutoff2025 - a.interviewCutoff2025);
      const durationMs = Date.now() - t0;
      return {
        matches: scored.slice(0, limit),
        totalMatched: scored.length,
        bankTotal,
        status: {
          engine: "local_sqlite",
          label: `本地 SQLite 职位库 (${bankTotal.toLocaleString()}岗)`,
          status: scored.length > 0 ? "ok" : "empty",
          count: scored.length,
          durationMs,
          message: `秒查命中 ${scored.length} 岗`,
        },
      };
    }

    // Shenlun mode
    const customCases = listCustomShenlunCases();
    const seenIds = new Set<string>();
    const allCases: ShenlunCase[] = [];
    for (const c of [...SHENLUN_CASES, ...customCases]) {
      if (!seenIds.has(c.id)) {
        seenIds.add(c.id);
        allCases.push(c);
      }
    }

    const scored: LocalShenlunHit[] = [];
    for (const c of allCases) {
      const matText = (c.materials ?? [])
        .flatMap((m) => [m.label, ...(m.paragraphs ?? []).map((p) => p.text)])
        .join(" ")
        .slice(0, 1200);
      const hay = `${c.title} ${c.source} ${c.questionTypeLabel} ${c.prompt} ${matText}`.toLowerCase();
      let s = 0;
      if (hay.includes(needle)) s += 35;
      for (const t of safeTokens) {
        if (hay.includes(t)) s += /^20\d{2}$/.test(t) ? 8 : 16;
      }
      if (s > 0) {
        scored.push({
          kind: "shenlun",
          id: c.id,
          title: c.title,
          source: c.source,
          questionType: c.questionType,
          questionTypeLabel: c.questionTypeLabel,
          wordLimit: c.wordLimit,
          maxScore: c.maxScore,
          prompt: c.prompt,
          requirements: c.requirements ?? [],
          rubricCount: c.rubricPoints?.length ?? 0,
          score: s,
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const durationMs = Date.now() - t0;
    return {
      matches: scored.slice(0, limit),
      totalMatched: scored.length,
      bankTotal: allCases.length,
      status: {
        engine: "local_sqlite",
        label: `本地 SQLite 申论库 (${allCases.length}套)`,
        status: scored.length > 0 ? "ok" : "empty",
        count: scored.length,
        durationMs,
        message: `秒查命中 ${scored.length} 套`,
      },
    };
  } catch (err) {
    return {
      matches: [],
      totalMatched: 0,
      bankTotal: 0,
      status: {
        engine: "local_sqlite",
        label: "本地 SQLite 数据库",
        status: "error",
        count: 0,
        durationMs: Date.now() - t0,
        message: err instanceof Error ? err.message.slice(0, 60) : "本地库读取繁忙",
      },
    };
  }
}

// ============================================================================
// Official Portals & Open-Source Direct Links Generator
// ============================================================================
function buildOfficialPortals(rawQuery: string, mode: SearchMode): OfficialPortalLink[] {
  const portals: OfficialPortalLink[] = [];
  const matchedProvinces = PROVINCE_PORTALS.filter((p) =>
    p.aliases.some((alias) => rawQuery.includes(alias))
  );

  for (const prov of matchedProvinces.slice(0, 2)) {
    portals.push({
      id: `prov_${prov.key}`,
      title: `${prov.key}官方招考通道 · ${prov.name}`,
      subtitle: prov.desc,
      url: prov.url,
      tag: `${prov.key}官方直达`,
      highlighted: true,
    });
  }

  portals.push({
    id: "scs_gov",
    title: "国家公务员局 · 中央机关及其直属机构考录专题",
    subtitle: "国考官方职位表下载、报名人数公示、进面名单与调剂公告权威源",
    url: "https://www.so.com/s?q=site%3Ascs.gov.cn+%E4%B8%AD%E5%A4%AE%E6%9C%BA%E5%85%B3+%E5%BD%95%E7%94%A8%E5%85%AC%E5%8A%A1%E5%91%98",
    tag: "国家权威官网",
    highlighted: /国考|中央|部委|税务|海关|金融监管/.test(rawQuery),
  });

  portals.push({
    id: "cpta_gov",
    title: "中国人事考试网 · 全国考务权威枢纽",
    subtitle: "各省人事考试网入口汇总、考务通知与成绩复核通道",
    url: "http://www.cpta.com.cn/",
    tag: "人事考试总站",
  });

  const govSiteQuery =
    mode === "post"
      ? `site:gov.cn ${rawQuery} 职位表 OR 进面 OR 面试名单`
      : mode === "shenlun"
      ? `site:gov.cn ${rawQuery} 申论 OR 政策解读`
      : `site:gov.cn ${rawQuery} 公务员 考试`;

  portals.push({
    id: "gov_cn_search",
    title: `全网政府官网 (.gov.cn) 精确检索「${rawQuery.slice(0, 18)}」`,
    subtitle: "限定 .gov.cn 政府域名检索原始公告、官方职位表与政策原文",
    url: `https://www.so.com/s?q=${encodeURIComponent(govSiteQuery)}`,
    tag: "gov.cn 精确搜",
  });

  const ghSearchTerm =
    mode === "post"
      ? `${rawQuery} 公务员 职位表`
      : mode === "shenlun"
      ? `${rawQuery} 申论 真题`
      : `${rawQuery} 行测 真题`;

  portals.push({
    id: "github_open_search",
    title: `GitHub 开源考公真题 / 职位表仓库精确检索`,
    subtitle: "直达开源社区历年行测/申论真题 JSON、Markdown 与职位分析项目",
    url: `https://github.com/search?q=${encodeURIComponent(ghSearchTerm)}&type=repositories`,
    tag: "GitHub 开源仓",
  });

  if (mode === "question" || mode === "shenlun") {
    portals.push({
      id: "chinagwy_search",
      title: `国家公务员考试网 · 历年真题库检索「${rawQuery.slice(0, 16)}」`,
      subtitle: "快速直达国考/省考行测与申论历年真题卷与参考答案",
      url: `https://www.so.com/s?q=${encodeURIComponent(`site:chinagwy.org ${rawQuery}`)}`,
      tag: "真题垂直站",
    });
  } else {
    portals.push({
      id: "offcn_post_search",
      title: `历年进面分数线 & 报录比汇总检索「${rawQuery.slice(0, 16)}」`,
      subtitle: "聚合查询历年税务/公安/市直/省直岗位最低进面分与竞争比",
      url: `https://www.so.com/s?q=${encodeURIComponent(`${rawQuery} 最低进面分数线 报录比 职位代码`)}`,
      tag: "分数线聚合",
    });
  }

  return portals;
}

// ============================================================================
// Heuristic + Optional BYOK AI Structured Extraction
// ============================================================================
function inferXingceModule(text: string): XingceModule {
  if (/同比|环比|比重|百分点|亿元|万吨|基期|现期|增长量|资料分析/.test(text)) return "ziliao";
  if (/习近平|中国式现代化|新质生产力|二十届|党中央|政治理论/.test(text)) return "zhengzhi";
  if (/削弱|加强|质疑|支持|推理|类比|定义|图推|判断推理/.test(text)) return "panduan";
  if (/填入画横线|依次填入|文段意在|这段文字|成语|言语理解/.test(text)) return "yanyu";
  if (/工程|速度|千米|概率|排列|组合|利润|浓度|数量关系/.test(text)) return "shuliang";
  if (/行政处罚|民法典|刑法|宪法|常识判断|法律|科技/.test(text)) return "changshi";
  return "yanyu";
}

function heuristicExtractPostFromSnippet(
  title: string,
  snippet: string,
  url: string,
  query: string
): PostItem {
  const hay = `${title} ${snippet} ${query}`;
  const yearMatch = hay.match(/(202[3-7])/);
  const year = yearMatch ? yearMatch[1] : "2026";
  const prov = PROVINCE_PORTALS.find((p) => p.aliases.some((a) => hay.includes(a)));
  const isGuokao = /国考|国家公务员|税务总局|海关|中央/.test(hay);

  const examName = isGuokao
    ? `${year}国家公务员考试`
    : prov
    ? `${year}${prov.key}省考`
    : `${year}公务员招录`;

  const deptMatch = hay.match(
    /(国家税务总局[^\s，,。；;、()（）]{2,16}|[^\s，,。；;、()（）]{2,10}(?:税务局|财政局|发改委|公安局|法院|检察院|人社局|海关|市场监管局|统计局|自然资源局|生态环境局|商务局))/
  );
  const department = deptMatch?.[1] || (prov ? `${prov.key}招录机关（待核对）` : "联网检索招录机关（待核对）");

  const posMatch = hay.match(
    /(一级(?:主任)?科员(?:及以下)?|一级行政执法员(?:及以下)?|综合管理岗|行政执法岗|财务会计岗|信息技术岗|二级主任科员(?:及以下)?)/
  );
  const positionName = posMatch?.[1] || title.replace(/[_|｜\-].*$/, "").slice(0, 26) || "综合管理岗";

  const codeMatch = hay.match(/\b(\d{8,14})\b/);
  const cutoffMatch = hay.match(/(?:进面分(?:数线)?|最低(?:面试)?分数?|笔试成绩)[^\d]{0,8}(\d{2,3}(?:\.\d)?)/);
  const cutoff2025 = cutoffMatch ? Math.min(180, Math.max(85, Number(cutoffMatch[1]))) : 132.0;

  const ratioMatch = hay.match(/(?:报录比|竞争比)[^\d]{0,6}(\d{1,4}(?:\.\d)?)\s*(?:[:：]1|倍)?/);
  const competitionRatio = ratioMatch ? Math.max(1, Number(ratioMatch[1])) : 45.0;

  const quotaMatch = hay.match(/(?:招录|招考|计划)[^\d]{0,4}(\d{1,2})\s*人/);
  const quota = quotaMatch ? Math.max(1, Number(quotaMatch[1])) : 1;

  const majors: string[] = [];
  for (const m of ["计算机类", "法学类", "经济学类", "财政学类", "金融学类", "汉语言文学", "会计学", "统计学类", "公共管理类", "工商管理类"]) {
    const short = m.replace(/类$/, "");
    if (hay.includes(short)) majors.push(m);
  }
  if (majors.length === 0) majors.push("不限专业（请按原文职位表核对）");

  const regionLevel: PostItem["regionLevel"] = /中央|部委|国家税务总局/.test(hay)
    ? "中央/部委"
    : /省直|省厅|省委/.test(hay)
    ? "省直"
    : /县|乡|镇|基层|街道/.test(hay)
    ? "基层/县乡"
    : "市直";

  const education: PostItem["education"] = /硕士|研究生/.test(hay)
    ? "硕士及以上"
    : /大专|专科/.test(hay)
    ? "大专及以上"
    : "本科及以上";

  return {
    id: uid("webpost"),
    examName,
    department,
    positionName,
    code: codeMatch?.[1] || `WEB${Date.now().toString().slice(-6)}`,
    city: prov ? `${prov.key}` : "待补充考区",
    regionLevel,
    quota,
    education,
    majors,
    freshGradOnly: /仅限应届|限应届/.test(hay),
    politicalStatus: /中共党员/.test(hay) ? "中共党员" : "不限",
    minExpYears: /两年基层|2年基层/.test(hay) ? 2 : 0,
    applicantCount2025: Math.round(quota * competitionRatio),
    competitionRatio,
    interviewCutoff2025: cutoff2025,
    interviewCutoff2024: Number((cutoff2025 - 1.2).toFixed(1)),
    interviewCutoff2023: Number((cutoff2025 - 2.0).toFixed(1)),
    notes: `[联网提取] ${snippet.slice(0, 120)} | 原文：${url}`,
  };
}

function heuristicExtractQuestionFromSnippet(
  title: string,
  snippet: string,
  url: string,
  query: string
): XingceQuestion | null {
  const combined = `${title}\n${snippet}`;
  const optRegex = /(?:^|[\n\s])([A-D])[.、．)）:：]\s*([^A-D\n]{1,60})/g;
  const found = new Map<OptionKey, string>();
  let m: RegExpExecArray | null;
  while ((m = optRegex.exec(combined)) !== null) {
    const key = m[1] as OptionKey;
    if (!found.has(key)) found.set(key, m[2].trim());
  }

  if (found.size < 4) return null;
  const ansMatch = combined.match(/(?:正确)?答案\s*[:：为是]?\s*([A-D])/i);
  const answer = (ansMatch?.[1]?.toUpperCase() as OptionKey) || "A";
  const mod = inferXingceModule(`${query} ${combined}`);

  return {
    id: uid("webq"),
    module: mod,
    subType: `${XINGCE_MODULE_META[mod].label}·联网真题`,
    source: `${title.slice(0, 42)}`,
    difficulty: 3,
    standardTimeSec: 60,
    stem: snippet.split(/[A][.、．)）:：]/)[0]?.trim() || title,
    options: (["A", "B", "C", "D"] as OptionKey[]).map((k) => ({
      key: k,
      text: found.get(k) || "",
    })),
    answer,
    analysis: {
      trigger5s: `联网检索提取（${XINGCE_MODULE_META[mod].label}）：核对原文完整解析后可纳入 FSRS 记忆队列。`,
      triggerKeywords: [XINGCE_MODULE_META[mod].label, "联网导入"],
      fastSolve: `来源摘要：${snippet.slice(0, 180)}（原文：${url}）`,
      traps: {
        A: answer === "A" ? "参考答案项（请对照原文核验）" : "干扰项",
        B: answer === "B" ? "参考答案项（请对照原文核验）" : "干扰项",
        C: answer === "C" ? "参考答案项（请对照原文核验）" : "干扰项",
        D: answer === "D" ? "参考答案项（请对照原文核验）" : "干扰项",
      },
    },
    isCustom: true,
  };
}

async function runAiStructuredExtraction(
  query: string,
  mode: SearchMode,
  webResults: WebSearchResultItem[],
  extraPageText?: string
): Promise<AiExtractionPayload> {
  const profile = getUserProfile();
  const aiConfig = profile.aiConfig;
  const aiReady = Boolean(aiConfig.enabled && aiConfig.apiKey?.trim() && aiConfig.baseUrl?.trim());

  if (!aiReady) {
    // Provide honest non-AI heuristic preview so UX still works seamlessly
    if (mode === "post" && webResults.length > 0) {
      return {
        attempted: true,
        usedAi: false,
        message: "未配置 BYOK AI Key，已启用本地规则引擎从实时摘要中预提炼岗位卡片，可编辑后一键导入 SQLite。",
        posts: webResults
          .slice(0, 3)
          .map((r) => heuristicExtractPostFromSnippet(r.title, r.snippet, r.url, query)),
      };
    }
    if (mode === "question" && webResults.length > 0) {
      const qs = webResults
        .map((r) => heuristicExtractQuestionFromSnippet(r.title, r.snippet, r.url, query))
        .filter((x): x is XingceQuestion => Boolean(x))
        .slice(0, 2);
      return {
        attempted: true,
        usedAi: false,
        message:
          qs.length > 0
            ? `未配置 BYOK AI Key，本地规则识别出 ${qs.length} 道带选项题目，可直接确认入库。`
            : "未配置 BYOK AI Key（可在「作战与AI设置」开启）；你也可点击任意结果卡片的「提取文本一键导入」粘贴完整原题入库。",
        questions: qs,
      };
    }
    return {
      attempted: true,
      usedAi: false,
      message: "未配置 BYOK AI Key；可点击任意检索结果的「提取并导入」补充给定资料与作答要求直接入库。",
      shenlunDrafts: webResults.slice(0, 2).map((r) => ({
        title: r.title.slice(0, 48),
        source: `${r.domain} · 联网检索`,
        questionType: /作文|论述/.test(`${query} ${r.title}`)
          ? "zuowen"
          : /对策|建议/.test(`${query} ${r.title}`)
          ? "duice"
          : /公文|应用|倡议|讲话|通知/.test(`${query} ${r.title}`)
          ? "yingyong"
          : "gaikuo",
        questionTypeLabel: /作文|论述/.test(`${query} ${r.title}`)
          ? "申发论述"
          : /对策|建议/.test(`${query} ${r.title}`)
          ? "提出对策"
          : /公文|应用|倡议|讲话|通知/.test(`${query} ${r.title}`)
          ? "贯彻执行"
          : "归纳概括",
        wordLimit: /作文|论述/.test(`${query} ${r.title}`) ? 1000 : 300,
        maxScore: /作文|论述/.test(`${query} ${r.title}`) ? 40 : 20,
        prompt: r.snippet,
      })),
    };
  }

  const contextPayload = [
    `用户查询：${query}`,
    `检索模式：${mode}`,
    ...webResults.slice(0, 6).map(
      (r, idx) =>
        `[${idx + 1}] 标题：${r.title}\n来源：${r.url}\n摘要：${r.snippet}`
    ),
    ...(extraPageText ? [`\n网页正文摘录：\n${extraPageText.slice(0, 4000)}`] : []),
  ].join("\n\n");

  if (mode === "post") {
    const aiRes = await callOpenAiCompatible(
      aiConfig,
      [
        {
          role: "system",
          content: `你是中国公务员考试职位表与进面分数线结构化提取专家。请根据实时联网检索结果，提炼 1~4 条标准岗位数据，严格输出 JSON：
{
  "posts": [
    {
      "examName": "如 2026国家公务员考试 / 2025广东省考",
      "department": "招录机关名称",
      "positionName": "职位名称",
      "code": "职位代码（未知可写如 待核对01）",
      "city": "工作地点城市",
      "regionLevel": "中央/部委|省直|市直|基层/县乡",
      "quota": 1,
      "education": "本科及以上|硕士及以上|大专及以上",
      "majors": ["专业要求1"],
      "freshGradOnly": false,
      "politicalStatus": "不限|中共党员",
      "minExpYears": 0,
      "applicantCount2025": 60,
      "competitionRatio": 60.0,
      "interviewCutoff2025": 134.5,
      "interviewCutoff2024": 133.0,
      "interviewCutoff2023": 131.5,
      "notes": "基于检索摘要整理（附来源域名与核对提醒）"
    }
  ]
}
注意：严格依据给定摘要中的真实数据，缺失字段做合理保守标注并在 notes 说明待核对官方职位表。`,
        },
        { role: "user", content: contextPayload },
      ],
      { temperature: 0.2, jsonMode: true, maxTokens: 1800 }
    );

    if (aiRes.ok) {
      const parsed = extractJsonBlock<{ posts?: Partial<PostItem>[] }>(aiRes.content);
      if (Array.isArray(parsed?.posts) && parsed.posts.length > 0) {
        const cleanPosts: PostItem[] = parsed.posts.slice(0, 4).map((p, idx) => ({
          id: uid("aipost"),
          examName: String(p.examName || "联网检索公考职位").slice(0, 60),
          department: String(p.department || "招录单位（待核对）").slice(0, 60),
          positionName: String(p.positionName || "综合管理岗").slice(0, 60),
          code: String(p.code || `AI${idx + 1}`).slice(0, 30),
          city: String(p.city || "待补充").slice(0, 30),
          regionLevel:
            p.regionLevel === "中央/部委" ||
            p.regionLevel === "省直" ||
            p.regionLevel === "市直" ||
            p.regionLevel === "基层/县乡"
              ? p.regionLevel
              : "市直",
          quota: Math.max(1, Math.round(Number(p.quota) || 1)),
          education:
            p.education === "硕士及以上" || p.education === "大专及以上"
              ? p.education
              : "本科及以上",
          majors:
            Array.isArray(p.majors) && p.majors.length > 0
              ? p.majors.map((m) => String(m).trim()).filter(Boolean)
              : ["不限专业"],
          freshGradOnly: Boolean(p.freshGradOnly),
          politicalStatus: p.politicalStatus === "中共党员" ? "中共党员" : "不限",
          minExpYears: Math.max(0, Math.round(Number(p.minExpYears) || 0)),
          applicantCount2025: Math.max(1, Math.round(Number(p.applicantCount2025) || 40)),
          competitionRatio: Number((Number(p.competitionRatio) || 40).toFixed(1)),
          interviewCutoff2025: Number((Number(p.interviewCutoff2025) || 132).toFixed(1)),
          interviewCutoff2024: Number((Number(p.interviewCutoff2024) || 130.5).toFixed(1)),
          interviewCutoff2023: Number((Number(p.interviewCutoff2023) || 129.5).toFixed(1)),
          notes: String(p.notes || "AI 联网检索结构化提炼，请以官方职位表为准").slice(0, 260),
        }));
        return {
          attempted: true,
          usedAi: true,
          message: `AI (${aiRes.model || aiConfig.model}) 已提炼 ${cleanPosts.length} 条标准职位预览，确认后可一键导入本地 SQLite 职位库。`,
          posts: cleanPosts,
        };
      }
    }

    return {
      attempted: true,
      usedAi: false,
      message: `AI 提炼降级：${aiRes.error || "未能解析 JSON"}，已使用本地规则预填。`,
      posts: webResults
        .slice(0, 2)
        .map((r) => heuristicExtractPostFromSnippet(r.title, r.snippet, r.url, query)),
    };
  }

  if (mode === "question") {
    const aiRes = await callOpenAiCompatible(
      aiConfig,
      [
        {
          role: "system",
          content: `你是中国公务员行测真题教研结构化引擎。请根据联网检索到的真题摘要/正文，提炼 1~2 道完整可刷题的标准化行测选择题（含 A/B/C/D 选项与三层起手式解析）。严格输出 JSON：
{
  "questions": [
    {
      "module": "zhengzhi|changshi|yanyu|shuliang|panduan|ziliao",
      "subType": "精准细分题型",
      "source": "真题年份与来源",
      "difficulty": 3,
      "standardTimeSec": 60,
      "material": "可选背景材料",
      "stem": "清晰完整题干",
      "options": [
        {"key":"A","text":"选项A"},
        {"key":"B","text":"选项B"},
        {"key":"C","text":"选项C"},
        {"key":"D","text":"选项D"}
      ],
      "answer": "A|B|C|D",
      "analysis": {
        "trigger5s": "5秒起手式破题反射",
        "triggerKeywords": ["信号词1","信号词2"],
        "fastSolve": "快速解析步骤",
        "traps": {"A":"...","B":"...","C":"...","D":"..."}
      }
    }
  ]
}`,
        },
        { role: "user", content: contextPayload },
      ],
      { temperature: 0.25, jsonMode: true, maxTokens: 2000 }
    );

    if (aiRes.ok) {
      const parsed = extractJsonBlock<{ questions?: Partial<XingceQuestion>[] }>(aiRes.content);
      if (Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
        const validQs: XingceQuestion[] = [];
        for (const item of parsed.questions.slice(0, 2)) {
          if (!item.stem || !Array.isArray(item.options) || item.options.length < 4) continue;
          const mod: XingceModule =
            item.module && item.module in XINGCE_MODULE_META
              ? item.module
              : inferXingceModule(`${query} ${item.stem}`);
          const ans: OptionKey =
            item.answer === "A" || item.answer === "B" || item.answer === "C" || item.answer === "D"
              ? item.answer
              : "A";
          const opts = (["A", "B", "C", "D"] as OptionKey[]).map((k, idx) => ({
            key: k,
            text: String(item.options?.[idx]?.text || "").trim() || `选项 ${k}`,
          }));
          validQs.push({
            id: uid("aiq"),
            module: mod,
            subType: String(item.subType || `${XINGCE_MODULE_META[mod].label}·联网真题`).slice(0, 40),
            source: String(item.source || `联网真题 · ${query.slice(0, 24)}`).slice(0, 60),
            difficulty: ([1, 2, 3, 4, 5].includes(Number(item.difficulty))
              ? Number(item.difficulty)
              : 3) as 1 | 2 | 3 | 4 | 5,
            standardTimeSec: Math.min(180, Math.max(25, Number(item.standardTimeSec) || 60)),
            ...(item.material ? { material: String(item.material).trim() } : {}),
            stem: String(item.stem).trim(),
            options: opts,
            answer: ans,
            analysis: {
              trigger5s: String(item.analysis?.trigger5s || "抓住题干核心设问词与限定条件快速破题。"),
              triggerKeywords:
                Array.isArray(item.analysis?.triggerKeywords) && item.analysis.triggerKeywords.length > 0
                  ? item.analysis.triggerKeywords.map(String).slice(0, 5)
                  : [XINGCE_MODULE_META[mod].label, "联网提炼"],
              fastSolve: String(item.analysis?.fastSolve || `正确答案为 ${ans}。`),
              traps: {
                A: String(item.analysis?.traps?.A || "核对题干条件"),
                B: String(item.analysis?.traps?.B || "核对题干条件"),
                C: String(item.analysis?.traps?.C || "核对题干条件"),
                D: String(item.analysis?.traps?.D || "核对题干条件"),
              },
            },
            isCustom: true,
          });
        }
        if (validQs.length > 0) {
          return {
            attempted: true,
            usedAi: true,
            message: `AI (${aiRes.model || aiConfig.model}) 已提炼 ${validQs.length} 道结构化行测题，确认后可一键导入本地题库。`,
            questions: validQs,
          };
        }
      }
    }

    return {
      attempted: true,
      usedAi: false,
      message: `AI 提炼未返回完整题目（${aiRes.error || "摘要中缺少完整选项"}），可打开原文复制整题一键导入。`,
      questions: [],
    };
  }

  // Shenlun mode AI extraction
  const aiRes = await callOpenAiCompatible(
    aiConfig,
    [
      {
        role: "system",
        content: `你是公务员申论真题教研结构化引擎。请根据联网检索摘要，整理 1 套申论真题练习卡草案，严格输出 JSON：
{
  "cases": [
    {
      "title": "真题标题",
      "source": "考试年份与卷别",
      "questionType": "gaikuo|duice|yingyong|zuowen",
      "questionTypeLabel": "归纳概括|提出对策|贯彻执行|申发论述",
      "wordLimit": 300,
      "maxScore": 20,
      "prompt": "完整作答题干",
      "requirements": ["作答要求1","作答要求2"],
      "demoDraft": "参考答题思路或要点骨架"
    }
  ]
}`,
      },
      { role: "user", content: contextPayload },
    ],
    { temperature: 0.25, jsonMode: true, maxTokens: 1600 }
  );

  if (aiRes.ok) {
    const parsed = extractJsonBlock<{ cases?: Partial<ShenlunCase>[] }>(aiRes.content);
    if (Array.isArray(parsed?.cases) && parsed.cases.length > 0) {
      return {
        attempted: true,
        usedAi: true,
        message: `AI (${aiRes.model || aiConfig.model}) 已提炼申论真题结构化草案，确认补充给定资料后可入库练习。`,
        shenlunDrafts: parsed.cases.slice(0, 2),
      };
    }
  }

  return {
    attempted: true,
    usedAi: false,
    message: `AI 申论提炼降级：${aiRes.error || "摘要信息有限"}，可点击结果卡片打开原文并粘贴入库。`,
    shenlunDrafts: [],
  };
}

async function safeFetchPageReadableText(url: string): Promise<string> {
  if (!isSafeExternalUrl(url)) return "";
  try {
    const res = await fetchWithTimeout(
      url,
      {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9",
      },
      5000
    );
    if (!res.ok) return "";
    const contentType = res.headers.get("content-type") || "";
    if (!/text\/html|text\/plain|application\/xhtml/i.test(contentType)) return "";
    const raw = (await res.text()).slice(0, 250_000);
    // Focus on <article> or <main> or <body> if present
    const mainMatch =
      raw.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
      raw.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
      raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const cleaned = stripHtmlTags(mainMatch?.[1] || raw);
    return cleaned.slice(0, 5000);
  } catch {
    return "";
  }
}

// ============================================================================
// Core Search Pipeline
// ============================================================================
async function executeHybridWebSearch(params: {
  query: string;
  mode: SearchMode;
  autoExtract: boolean;
}) {
  const totalStart = Date.now();
  const rawQuery = params.query.trim();
  const mode = params.mode;
  const enhancedQuery = buildEnhancedQuery(rawQuery, mode);
  const tokens = tokenizeQuery(rawQuery);

  // Run local SQLite synchronously + 4 zero-key live web sources in parallel
  const localResult = searchLocalSqlite(rawQuery, tokens, mode, 10);

  const [soSettled, bingSettled, ddgSettled, ghSettled] = await Promise.allSettled([
    searchSo360(enhancedQuery, tokens, mode),
    searchBingCn(enhancedQuery, tokens, mode),
    searchDuckDuckGo(enhancedQuery, tokens, mode),
    searchGitHubOpenRepos(rawQuery, tokens, mode),
  ]);

  const engineStatus: EngineStatusItem[] = [localResult.status];
  const rawWebItems: WebSearchResultItem[] = [];

  const collect = (
    settled: PromiseSettledResult<{ items: WebSearchResultItem[]; status: EngineStatusItem }>,
    fallbackEngine: EngineStatusItem["engine"],
    fallbackLabel: string
  ) => {
    if (settled.status === "fulfilled") {
      engineStatus.push(settled.value.status);
      rawWebItems.push(...settled.value.items);
    } else {
      engineStatus.push({
        engine: fallbackEngine,
        label: fallbackLabel,
        status: "error",
        count: 0,
        durationMs: 0,
        message: "引擎调用异常，已平滑降级",
      });
    }
  };

  collect(soSettled, "so360", "360 中文实时引擎");
  collect(bingSettled, "bing_cn", "Bing CN 网页搜索");
  collect(ddgSettled, "duckduckgo", "DuckDuckGo Lite");
  collect(ghSettled, "github_open", "GitHub 开源题库仓");

  // Deduplicate by normalized URL and normalized title prefix, then rank by relevance
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const deduped: WebSearchResultItem[] = [];

  rawWebItems.sort((a, b) => b.relevanceScore - a.relevanceScore);
  for (const item of rawWebItems) {
    const urlKey = normalizeUrlKey(item.url);
    const titleKey = item.title.replace(/[\s\-_|｜·.,，。()（）【】\[\]]+/g, "").toLowerCase().slice(0, 28);
    if (seenUrl.has(urlKey) || (titleKey.length >= 8 && seenTitle.has(titleKey))) {
      continue;
    }
    seenUrl.add(urlKey);
    if (titleKey.length >= 8) seenTitle.add(titleKey);
    deduped.push(item);
    if (deduped.length >= 18) break;
  }

  const officialPortals = buildOfficialPortals(rawQuery, mode);

  let aiExtraction: AiExtractionPayload | undefined;
  if (params.autoExtract) {
    aiExtraction = await runAiStructuredExtraction(rawQuery, mode, deduped);
  }

  const profile = getUserProfile();
  const aiConfigured = Boolean(
    profile.aiConfig.enabled && profile.aiConfig.apiKey?.trim() && profile.aiConfig.baseUrl?.trim()
  );

  return {
    ok: true,
    query: rawQuery,
    enhancedQuery,
    mode,
    tokens,
    totalDurationMs: Date.now() - totalStart,
    webResults: deduped,
    localMatches: localResult.matches,
    localTotalMatched: localResult.totalMatched,
    localBankTotal: localResult.bankTotal,
    officialPortals,
    engineStatus,
    aiConfigured,
    aiExtraction,
    searchedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Route Handlers (GET & POST) — Strictly Zero Raw 500
// ============================================================================
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = (sp.get("q") || sp.get("query") || "").trim();
    const mode = normalizeMode(sp.get("mode"));
    const autoExtract = sp.get("autoExtract") === "true" || sp.get("autoExtract") === "1";

    if (!query) {
      return NextResponse.json(
        {
          ok: false,
          error: "请提供查询词参数 ?q=...",
          mode,
          webResults: [],
          localMatches: [],
          localTotalMatched: 0,
          localBankTotal: 0,
          officialPortals: buildOfficialPortals("2026国考", mode),
          engineStatus: [],
        },
        { status: 400 }
      );
    }

    if (query.length > 160) {
      return NextResponse.json(
        {
          ok: false,
          error: "搜索关键词过长（上限 160 字），请精简关键词后重试。",
          webResults: [],
          localMatches: [],
          officialPortals: buildOfficialPortals(query.slice(0, 40), mode),
          engineStatus: [],
        },
        { status: 400 }
      );
    }

    const payload = await executeHybridWebSearch({ query, mode, autoExtract });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({
      ok: false,
      degraded: true,
      error: err instanceof Error ? err.message : "联网检索引擎暂时繁忙，已降级返回权威入口",
      webResults: [],
      localMatches: [],
      localTotalMatched: 0,
      localBankTotal: 0,
      officialPortals: buildOfficialPortals("国考", "question"),
      engineStatus: [],
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        {
          ok: false,
          error: "请求体必须是合法 JSON 对象",
          webResults: [],
          localMatches: [],
          officialPortals: [],
          engineStatus: [],
        },
        { status: 400 }
      );
    }

    // Optional Action 1: Single web result page-fetch + AI/Rule extraction
    if (body.action === "extract_item") {
      const mode = normalizeMode(body.mode);
      const item = (body.item ?? {}) as Partial<WebSearchResultItem>;
      const query = String(body.query ?? item.title ?? "").trim();
      const url = String(item.url ?? "").trim();
      const title = String(item.title ?? "联网检索结果").trim();
      const snippet = String(item.snippet ?? "").trim();

      const pageText = url ? await safeFetchPageReadableText(url) : "";
      const syntheticResult: WebSearchResultItem = {
        id: item.id || uid("ext"),
        title,
        url,
        domain: item.domain || extractDomain(url),
        snippet,
        engine: item.engine || "so360",
        engineLabel: item.engineLabel || "联网源",
        isOfficial: Boolean(item.isOfficial),
        relevanceScore: 100,
      };

      const extraction = await runAiStructuredExtraction(query, mode, [syntheticResult], pageText);
      return NextResponse.json({
        ok: true,
        pageFetched: pageText.length > 80,
        pageExcerpt: pageText.slice(0, 2400),
        extraction,
      });
    }

    // Optional Action 2: Save structured ShenlunCase into local SQLite custom_shenlun_cases
    if (body.action === "import_shenlun") {
      const raw = (body.shenlunCase ?? body) as Record<string, unknown>;
      const title = String(raw.title ?? "").trim();
      const prompt = String(raw.prompt ?? "").trim();
      if (!title || !prompt) {
        return NextResponse.json(
          { ok: false, error: "申论真题标题与作答题干不能为空" },
          { status: 400 }
        );
      }

      const qtRaw = String(raw.questionType ?? "gaikuo");
      const questionType: ShenlunCase["questionType"] =
        qtRaw === "duice" || qtRaw === "yingyong" || qtRaw === "zuowen" ? qtRaw : "gaikuo";
      const labelMap: Record<ShenlunCase["questionType"], string> = {
        gaikuo: "归纳概括",
        duice: "提出对策",
        yingyong: "贯彻执行",
        zuowen: "申发论述",
      };

      const materialRaw = String(raw.materialText ?? raw.material ?? "").trim();
      const paragraphs = (materialRaw || prompt)
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20)
        .map((text, idx) => ({ id: `p${idx + 1}`, text }));

      const reqs = Array.isArray(raw.requirements)
        ? raw.requirements.map((r) => String(r).trim()).filter(Boolean)
        : String(raw.requirements ?? "全面、准确、有条理，紧扣给定资料作答")
            .split(/[;\n；]+/)
            .map((s) => s.trim())
            .filter(Boolean);

      const wordLimit = Math.min(2000, Math.max(100, Math.round(Number(raw.wordLimit) || 300)));
      const maxScore = Math.min(100, Math.max(10, Math.round(Number(raw.maxScore) || 20)));
      const demoDraft = String(raw.demoDraft ?? "").trim();

      const newCase: ShenlunCase = {
        id: uid("sl_web"),
        title: title.slice(0, 90),
        source: String(raw.source || "联网检索导入申论真题").slice(0, 90),
        questionType,
        questionTypeLabel: labelMap[questionType],
        wordLimit,
        maxScore,
        prompt,
        requirements: reqs.length > 0 ? reqs : ["要点全面、表述规范、严控字数"],
        materials: [
          {
            id: "m1",
            label: `联网导入给定资料 · ${title.slice(0, 24)}`,
            paragraphs,
          },
        ],
        rubricPoints: [
          {
            id: "r1",
            title: "核心要点提炼",
            normPhrase: "紧扣题干设问与给定资料，提炼总括词分条作答",
            keywords: tokenizeQuery(`${title} ${prompt}`).slice(0, 6),
            weight: maxScore,
            sourceParagraphId: "p1",
            sourceQuote: (paragraphs[0]?.text || prompt).slice(0, 90),
          },
        ],
        translationPairs: [],
        demoDraft: demoDraft || `【联网真题练习骨架】\n一、核心总括词：紧扣「${title.slice(0, 20)}」展开。\n二、分条作答要点（请结合给定资料逐段提炼）。`,
      };

      const importedCount = insertCustomShenlunCases([newCase]);
      return NextResponse.json({
        ok: true,
        importedCount,
        shenlunCase: newCase,
      });
    }

    // Standard Hybrid Web Search
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const mode = normalizeMode(body.mode);
    const autoExtract = Boolean(body.autoExtract);

    if (!query) {
      return NextResponse.json(
        {
          ok: false,
          error: "请输入搜索关键词（如：2026国考 税务局 进面分数线）",
          mode,
          webResults: [],
          localMatches: [],
          localTotalMatched: 0,
          localBankTotal: 0,
          officialPortals: buildOfficialPortals("2026国考", mode),
          engineStatus: [],
        },
        { status: 400 }
      );
    }

    if (query.length > 160) {
      return NextResponse.json(
        {
          ok: false,
          error: "搜索关键词过长（上限 160 字），请精简后重试。",
          webResults: [],
          localMatches: [],
          officialPortals: buildOfficialPortals(query.slice(0, 40), mode),
          engineStatus: [],
        },
        { status: 400 }
      );
    }

    const payload = await executeHybridWebSearch({ query, mode, autoExtract });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({
      ok: false,
      degraded: true,
      error: err instanceof Error ? err.message : "实时联网检索引擎繁忙，请稍后重试",
      webResults: [],
      localMatches: [],
      localTotalMatched: 0,
      localBankTotal: 0,
      officialPortals: buildOfficialPortals("国考", "question"),
      engineStatus: [],
    });
  }
}
