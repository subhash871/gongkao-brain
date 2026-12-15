#!/usr/bin/env node
/**
 * 考公智脑 · GitHub 开源历年国考/省考全量申论真题抓取、深度拆解与 SQLite 导入脚本
 *
 * 零外部依赖：仅使用 Node.js 内置 fetch、node:fs、node:path、node:sqlite、node:crypto。
 *
 * 数据来源：
 *   ProfessorZhi/gwy-zhenti — 2016–2026 国考(副省级/地市级/行政执法)与全国多省省考/联考申论真题库
 *
 * 输出文件：
 *   - data/open-bank/github-shenlun-cases.json  标准化 ShenlunCase[] 真题库
 *   - data/open-bank/shenlun-sources.json       来源、年份、省份与题型分布审计元数据
 *   - data/gongkao-brain.db#custom_shenlun_cases 幂等写入（仅管理 id LIKE 'gh-sl-%'）
 *
 * 用法：
 *   node scripts/import-github-shenlun.mjs --local-repo data/open-bank/_tmp_gwy_shenlun
 *   node scripts/import-github-shenlun.mjs              # 自动优先检测本地克隆目录，否则实时从 GitHub 拉取
 *   node scripts/import-github-shenlun.mjs --from-json  # 离线模式：从已有 JSON 校验并幂等导入 SQLite
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const OPEN_BANK_DIR = process.env.GONGKAO_OPEN_BANK_DIR?.trim()
  ? path.resolve(process.env.GONGKAO_OPEN_BANK_DIR.trim())
  : path.join(DATA_DIR, "open-bank");
const DEFAULT_LOCAL_REPO = path.join(OPEN_BANK_DIR, "_tmp_gwy_shenlun");
const CASES_JSON_PATH = path.join(OPEN_BANK_DIR, "github-shenlun-cases.json");
const SOURCES_JSON_PATH = path.join(OPEN_BANK_DIR, "shenlun-sources.json");
const DB_PATH = process.env.GONGKAO_DB_PATH?.trim()
  ? path.resolve(process.env.GONGKAO_DB_PATH.trim())
  : path.join(DATA_DIR, "gongkao-brain.db");

const REPO = "ProfessorZhi/gwy-zhenti";
const BRANCH = "main";
const REPO_URL = "https://github.com/ProfessorZhi/gwy-zhenti";

const MIN_YEAR = 2016;
const MAX_YEAR = 2026;

const QUESTION_TYPE_LABELS = {
  gaikuo: "归纳概括",
  duice: "提出对策",
  yingyong: "贯彻执行·应用文",
  zuowen: "申论大作文",
};

// 四大题型均衡高配额（总计 260 道高质量历年国省考申论真题，兼顾全量深度与前端加载极速）
const TYPE_QUOTAS = {
  gaikuo: 76,
  duice: 60,
  yingyong: 64,
  zuowen: 60,
};

// 重点省市与国考优先队列（保障国考 + 14大核心省市 + 多省联考全覆盖）
const CORE_PROVINCES = [
  "浙江", "江苏", "广东", "山东", "河南", "四川", "安徽",
  "湖北", "湖南", "北京", "上海", "辽宁", "陕西", "福建",
];

const PRIORITY_REGIONS = [
  "国考",
  ...CORE_PROVINCES,
  "重庆", "河北", "江西", "山西", "广西", "黑龙江", "吉林",
  "云南", "贵州", "天津", "深圳", "海南", "内蒙古", "甘肃",
  "青海", "宁夏", "新疆", "广州", "新疆兵团", "公安招警和公检法", "西藏",
];

const REGION_CODES = {
  国考: "gk",
  浙江: "zj",
  江苏: "js",
  广东: "gd",
  山东: "sd",
  河南: "hn",
  四川: "sc",
  安徽: "ah",
  湖北: "hb",
  湖南: "hunan",
  北京: "bj",
  上海: "sh",
  辽宁: "ln",
  陕西: "sn",
  福建: "fj",
  重庆: "cq",
  河北: "he",
  江西: "jx",
  山西: "sx",
  广西: "gx",
  黑龙江: "hlj",
  吉林: "jl",
  云南: "yn",
  贵州: "gz",
  天津: "tj",
  深圳: "sz",
  海南: "hi",
  内蒙古: "nm",
  甘肃: "gs",
  青海: "qh",
  宁夏: "nx",
  新疆: "xj",
  新疆兵团: "xjbt",
  广州: "gzh",
  公安招警和公检法: "gajf",
  西藏: "xz",
};

const VARIANT_CODES = {
  副省级: "fs",
  地市级: "ds",
  行政执法: "zf",
  统考: "tk",
  A类: "a",
  B类: "b",
  C类: "c",
  A卷: "aj",
  B卷: "bj",
  "A、乡镇选调卷": "a",
  "A卷-省直": "asz",
  "B卷-公检法": "bgjf",
  "C卷-县乡": "cxx",
  一卷: "v1",
  二卷: "v2",
  三卷: "v3",
  甲级: "jia",
  乙级: "yi",
  丙卷: "bing",
  省市: "ss",
  省市卷: "ss",
  省级: "sj",
  省级卷: "sj",
  省直: "sz",
  省市县卷: "ssx",
  省州市卷: "szs",
  省市州级: "ssz",
  市级卷: "shij",
  市区卷: "sq",
  市县卷: "sx",
  州县卷: "zx",
  县级卷: "xj",
  县乡卷: "xx",
  县镇: "xz",
  乡镇卷: "xzj",
  区县卷: "qx",
  区级: "qj",
  区级卷: "qj",
  街镇卷: "jz",
  旗县卷: "qix",
  盟市卷: "ms",
  通用卷: "ty",
  上半年: "sbn",
  下半年: "xbn",
  上半年A卷: "sbna",
  上半年B卷: "sbnb",
  上半年C卷: "sbnc",
  上半年省市卷: "sbnss",
  上半年省市县卷: "sbnssx",
  上半年县乡卷: "sbnxx",
  上半年乡镇卷: "sbnxz",
  上半年行政执法卷: "sbnzf",
  下半年省市县卷: "xbnssx",
  下半年乡镇卷: "xbnxz",
  下半年行政执法卷: "xbnzf",
  选调生: "xds",
  集中选调生: "jzxds",
  普通选调生: "ptxds",
  "定向、常规选调生": "dxxds",
  名校优生选调: "mxxds",
  公检法卷: "gjf",
  法检: "fj",
  公安: "ga",
  公安院校联考: "galk",
  联考天津卷: "lktj",
  单考区: "dkq",
  双考区: "skq",
  司法所: "sfs",
  滨海新区: "bhxq",
  急需紧缺岗位: "jqgw",
  兵团: "bt",
  "3月24日": "0324",
  "3月25日": "0325",
  "政法干警（专科类）": "zfgjzk",
  "政法干警（本硕类）": "zfgjbs",
};

// 远端 API 限流时的精选兜底清单（覆盖 2016–2026 国考 + 核心省考）
const FALLBACK_REMOTE_PATHS = [
  "国考/2026/申论-副省级.md", "国考/2026/申论-地市级.md", "国考/2026/申论-行政执法.md",
  "国考/2025/申论-副省级.md", "国考/2025/申论-地市级.md", "国考/2025/申论-行政执法.md",
  "国考/2024/申论-副省级.md", "国考/2024/申论-地市级.md", "国考/2024/申论-行政执法.md",
  "国考/2023/申论-副省级.md", "国考/2023/申论-地市级.md", "国考/2023/申论-行政执法.md",
  "国考/2022/申论-副省级.md", "国考/2022/申论-地市级.md", "国考/2022/申论-行政执法.md",
  "国考/2021/申论-副省级.md", "国考/2021/申论-地市级.md",
  "国考/2020/申论-副省级.md", "国考/2020/申论-地市级.md",
  "国考/2019/申论-副省级.md", "国考/2019/申论-地市级.md",
  "国考/2018/申论-副省级.md", "国考/2018/申论-地市级.md",
  "国考/2017/申论-副省级.md", "国考/2017/申论-地市级.md",
  "国考/2016/申论-副省级.md", "国考/2016/申论-地市级.md",
  "省考/浙江/2026/申论-A类.md", "省考/浙江/2025/申论-A类.md", "省考/浙江/2024/申论-A类.md",
  "省考/江苏/2025/申论-A、乡镇选调卷.md", "省考/江苏/2024/申论-A类.md", "省考/江苏/2023/申论-A类.md",
  "省考/广东/2026/申论-省市.md", "省考/广东/2025/申论-省市.md", "省考/广东/2024/申论-省市.md",
  "省考/山东/2025/申论-A类.md", "省考/山东/2024/申论-A类.md", "省考/山东/2023/申论-A类.md",
  "省考/河南/2026/申论-市级卷.md", "省考/河南/2025/申论-市级卷.md", "省考/河南/2024/申论-市级卷.md",
  "省考/四川/2026/申论-省市卷.md", "省考/四川/2025/申论-省市卷.md", "省考/四川/2024/申论-上半年省市卷.md",
  "省考/安徽/2026/申论-A类.md", "省考/安徽/2025/申论-A类.md", "省考/安徽/2024/申论-A类.md",
  "省考/湖北/2025/申论-省市卷.md", "省考/湖北/2024/申论-省市卷.md",
  "省考/湖南/2025/申论-通用卷.md", "省考/湖南/2024/申论-通用卷.md",
  "省考/北京/2025/申论-统考.md", "省考/北京/2024/申论-统考.md",
  "省考/上海/2026/申论-统考.md", "省考/上海/2025/申论-A卷.md",
  "省考/辽宁/2026/申论-A类.md", "省考/辽宁/2025/申论-A类.md",
  "省考/陕西/2025/申论-A类.md", "省考/陕西/2024/申论-B类.md",
  "省考/福建/2025/申论-省市卷.md", "省考/福建/2024/申论-省市卷.md",
];

// ==================== 试卷元信息构建与发现 ====================

function shortHash(str) {
  return crypto.createHash("sha1").update(str).digest("hex").slice(0, 6);
}

function buildPaperDescriptor(relPath) {
  const norm = relPath.split(path.sep).join("/");
  if (norm.startsWith("资料缺失/") || !norm.endsWith(".md")) return null;
  const parts = norm.split("/");
  const baseName = path.basename(norm, ".md");
  if (!baseName.includes("申论")) return null;

  let region = "";
  let year = 0;
  if (parts[0] === "国考" && parts.length >= 3) {
    region = "国考";
    year = Number(parts[1]);
  } else if (parts[0] === "省考" && parts.length >= 4) {
    region = parts[1];
    year = Number(parts[2]);
  } else {
    return null;
  }

  if (!Number.isFinite(year) || year < MIN_YEAR || year > MAX_YEAR) return null;

  const variantRaw = baseName.replace(/^申论[-—_]?/, "").trim() || "统考";
  const regCode = REGION_CODES[region] || `r${shortHash(region).slice(0, 4)}`;
  const varCode = VARIANT_CODES[variantRaw] || `v${shortHash(variantRaw).slice(0, 5)}`;

  // 兼容原 24 套 ID 命名格式，同时确保跨卷零冲突
  const code =
    variantRaw === "统考" && (region === "北京" || region === "上海")
      ? `${year}${regCode}`
      : `${year}${regCode}-${varCode}`;

  const variantDisplay =
    variantRaw === "统考"
      ? ""
      : variantRaw.endsWith("卷") || variantRaw.endsWith("级") || variantRaw.endsWith("执法")
      ? `(${variantRaw})`
      : `(${variantRaw})`;

  const label =
    region === "国考"
      ? `${year}国考申论(${variantRaw})`
      : `${year}${region}省考申论${variantDisplay}`;

  return {
    path: norm,
    code,
    label,
    year,
    region,
    variant: variantRaw,
  };
}

function discoverLocalPapers(localRepoDir) {
  const found = [];
  const seenCodes = new Map();

  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if ([".git", "node_modules", "tools", "images", "资料缺失"].includes(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.name.endsWith(".md") && ent.name.includes("申论")) {
        const rel = path.relative(localRepoDir, full).split(path.sep).join("/");
        const desc = buildPaperDescriptor(rel);
        if (!desc) continue;
        // 避免同地区同年极罕见不同变体 slug 冲突
        const prev = seenCodes.get(desc.code) || 0;
        seenCodes.set(desc.code, prev + 1);
        if (prev > 0) {
          desc.code = `${desc.code}-${prev + 1}`;
        }
        desc.fullPath = full;
        found.push(desc);
      }
    }
  }

  walk(localRepoDir);
  return sortPapersByPriority(found);
}

function sortPapersByPriority(papers) {
  return papers.sort((a, b) => {
    const pa = PRIORITY_REGIONS.indexOf(a.region);
    const pb = PRIORITY_REGIONS.indexOf(b.region);
    const ra = pa === -1 ? 99 : pa;
    const rb = pb === -1 ? 99 : pb;
    if (ra !== rb) return ra - rb;
    if (b.year !== a.year) return b.year - a.year;
    return a.path.localeCompare(b.path, "zh-CN");
  });
}

// ==================== HTTP 与文本清洗工具 ====================

function rawUrl(filePath) {
  const encodedPath = filePath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${encodedPath}`;
}

async function fetchTextWithRetry(url, retries = 4) {
  const headers = { "User-Agent": "gongkao-brain-shenlun-importer/2.0" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(url, { headers, signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * attempt + Math.floor(Math.random() * 350)));
      }
    }
  }
  console.warn(`[WARN] 抓取失败 (${url}): ${lastErr?.message || lastErr}`);
  return null;
}

async function discoverRemotePapers() {
  const treeUrl = `https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`;
  const text = await fetchTextWithRetry(treeUrl, 3);
  if (text) {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.tree)) {
        const seenCodes = new Map();
        const papers = [];
        for (const item of data.tree) {
          if (item.type !== "blob" || !item.path?.endsWith(".md")) continue;
          const desc = buildPaperDescriptor(item.path);
          if (!desc) continue;
          const prev = seenCodes.get(desc.code) || 0;
          seenCodes.set(desc.code, prev + 1);
          if (prev > 0) desc.code = `${desc.code}-${prev + 1}`;
          papers.push(desc);
        }
        if (papers.length > 0) {
          return sortPapersByPriority(papers);
        }
      }
    } catch {
      // fall back to curated list
    }
  }
  return sortPapersByPriority(FALLBACK_REMOTE_PATHS.map(buildPaperDescriptor).filter(Boolean));
}

async function mapConcurrent(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

function cleanText(raw) {
  if (!raw) return "";
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/<summary>[\s\S]*?<\/summary>/gi, "")
    .replace(/<\/?(?:details)\b[^>]*>/gi, "")
    .replace(/<\/p>\s*<p(?:\s+[^>]*)?>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:p|div|span|strong|b|em|i|u|ins|sup|sub|font|a|blockquote|table|thead|tbody|tr|td|th)(?:\s+[^>]*)?>/gi, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&mdash;/g, "—")
    .replace(/\\([~*_`[\]()#+\-=.!>\\])/g, "$1")
    .replace(/\u00a0/g, " ")
    .replace(/^>?\s*粉笔(?:申论)?页面[^\n]*$/gm, "")
    .replace(/^>?\s*已收录[^\n]*投稿参考答案[^\n]*$/gm, "")
    .replace(/^\*\*解析状态unknown[^\n]*$/gm, "")
    .replace(/^[ \t\u3000]+/gm, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripMarkdownBold(text) {
  return (text || "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*\*/g, "")
    .trim();
}

function hasImageSyntax(text) {
  if (!text) return false;
  return /!\[[^\]]*\]\([^)]+\)|<img\b/i.test(text);
}

function truncateClean(text, maxLen, addPeriod = false) {
  const s = (text || "").trim();
  if (s.length <= maxLen) return s;
  const sub = s.slice(0, maxLen);
  const lastEnd = Math.max(sub.lastIndexOf("。"), sub.lastIndexOf("！"), sub.lastIndexOf("？"));
  if (lastEnd >= Math.floor(maxLen * 0.45)) {
    return sub.slice(0, lastEnd + 1).trim();
  }
  const lastPause = Math.max(sub.lastIndexOf("；"), sub.lastIndexOf("，"), sub.lastIndexOf("："));
  if (lastPause >= Math.floor(maxLen * 0.52)) {
    const cut = sub.slice(0, lastPause).replace(/[，、；：“"（(]+$/, "").trim();
    return addPeriod ? `${cut}。` : cut;
  }
  const cut = sub.replace(/[，、；：“"（(]+$/, "").trim();
  return addPeriod ? `${cut}。` : cut;
}

function cleanPhraseTitle(raw, maxLen = 18) {
  let s = (raw || "")
    .replace(/^[，,、。；：:\s]+/, "")
    .replace(/^(?:（[一二三四五六七八九十\d]+）|\([一二三四五六七八九十\d]+\)|[一二三四五六七八九十]+[、.．]|\d+[.、．]|[①②③④⑤⑥⑦⑧⑨⑩])\s*/, "")
    .replace(/[“”"'《》]/g, "")
    .replace(/[。，；：？！、]+$/, "")
    .trim();
  // 清洗形如 【措施】2.xxx 的内部序号
  s = s.replace(/^(【[^】]{1,8}】)\s*(?:\d+[.、．]|[①②③④⑤⑥]|[（(]\d+[）)])\s*/, "$1");
  if (s.length <= maxLen) return s;
  const pause = Math.max(s.lastIndexOf("，", maxLen), s.lastIndexOf("、", maxLen), s.lastIndexOf("：", maxLen));
  if (pause >= Math.max(8, Math.floor(maxLen * 0.55))) return s.slice(0, pause).trim();
  return s.slice(0, maxLen).trim();
}

function buildSubThesisTitle(firstSent, idx) {
  const clean = (firstSent || "")
    .replace(/[“”"'《》]/g, "")
    .replace(/[。，；：？！、]+$/, "")
    .trim();
  let core = clean;
  // 若句式为“实现XX目标，要/需/应/须/必须/离不开/在于YYY”，优先提取后半句核心举措，避免各分论点撞前缀
  const pivotM = clean.match(/^[^，,]{4,14}[，,]\s*((?:要|需要?|应|应该|须|必须|重在|在于|离不开|关键在于|核心在于|旨在|唯有|坚持|强化|完善|筑牢|厚植|聚焦|深化|推动).{4,})$/);
  if (pivotM && pivotM[1].length >= 6) {
    core = pivotM[1];
  }
  return `分论点${["一", "二", "三", "四"][idx]}：${cleanPhraseTitle(core, 18)}`;
}

// ==================== 中文关键词抽取与段落溯源引擎 ====================

const CN_STOPWORDS = new Set([
  "的", "了", "和", "与", "及", "在", "是", "对", "为", "以", "将", "把", "从", "向", "由", "到",
  "并", "且", "等", "中", "上", "下", "内", "外", "个", "一", "二", "三", "四", "五", "六",
  "通过", "进行", "开展", "加强", "推动", "促进", "实现", "提升", "提高", "完善", "建立", "健全",
  "工作", "方面", "问题", "措施", "建议", "对策", "成效", "内容", "情况", "相关", "主要", "具体",
  "进一步", "不断", "积极", "有效", "全面", "深入", "持续", "切实", "充分", "大力", "统筹", "坚持",
  "我们", "他们", "自己", "这个", "那个", "这些", "那些", "可以", "应该", "需要", "必须", "能够",
  "同时", "此外", "而且", "但是", "然而", "因此", "所以", "总之", "例如", "比如", "其中", "包括",
  "材料", "资料", "给定", "本题", "参考", "答案", "要求", "说明", "如下", "以上", "以下", "部分",
]);

function extractChineseTerms(text) {
  const clean = text.replace(/[“”"'《》【】（）()、，。；：？！\s\dA-Za-z.\-]+/g, " ");
  const chunks = clean.split(/\s+/).filter((c) => c.length >= 2);
  const terms = [];
  const seen = new Set();

  // 1) 提取引号/书名号内的专有高亮词
  for (const m of text.matchAll(/[“《]([^”》]{2,10})[”》]/g)) {
    const t = m[1].trim();
    if (t.length >= 2 && t.length <= 8 && !CN_STOPWORDS.has(t) && !seen.has(t)) {
      seen.add(t);
      terms.push(t);
    }
  }

  // 2) 提取 2~6 字核心实词短语
  for (const chunk of chunks) {
    if (chunk.length >= 2 && chunk.length <= 6 && !CN_STOPWORDS.has(chunk) && !seen.has(chunk)) {
      seen.add(chunk);
      terms.push(chunk);
    } else if (chunk.length > 6) {
      const subParts = chunk.split(/[的与和及并在为以将把从向由到被让使给]/).filter((s) => s.length >= 2);
      for (const sp of subParts) {
        const candidate = sp.length <= 5 ? sp : sp.slice(0, 4);
        if (candidate.length >= 2 && !CN_STOPWORDS.has(candidate) && !seen.has(candidate)) {
          seen.add(candidate);
          terms.push(candidate);
        }
        if (sp.length >= 6) {
          const tail = sp.slice(-4);
          if (!CN_STOPWORDS.has(tail) && !seen.has(tail)) {
            seen.add(tail);
            terms.push(tail);
          }
        }
      }
    }
  }
  return terms;
}

function charBigrams(str) {
  const s = str.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, "");
  const set = new Set();
  for (let i = 0; i < s.length - 1; i++) {
    set.add(s.slice(i, i + 2));
  }
  return set;
}

function scoreOverlap(textA, textB) {
  const bgA = charBigrams(textA);
  const bgB = charBigrams(textB);
  if (bgA.size === 0 || bgB.size === 0) return 0;
  let hits = 0;
  for (const g of bgA) {
    if (bgB.has(g)) hits++;
  }
  return hits / Math.sqrt(bgA.size * Math.min(bgB.size, bgA.size * 4));
}

function splitSentences(paragraphText) {
  // 保持右引号/右括号归属前句，彻底杜绝句首出现孤立“””
  const parts = paragraphText
    .split(/(?<=[。！？；][”"’'」』）)]?)(?![”"’'」』）)])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 14);
  return parts.length > 0 ? parts : [paragraphText];
}

function trimStrayLeadingPunct(quote, paraText) {
  let q = quote.trim();
  const stripped = q.replace(/^[”"’'」』）)，、；：。！？\s]+/, "").trim();
  if (stripped.length >= 12 && paraText.includes(stripped)) {
    q = stripped;
  }
  return q;
}

function findBestSourceQuote(normPhrase, title, allParagraphs, usedParaCounts) {
  const query = `${title} ${normPhrase}`;
  const candidateParas = allParagraphs.filter((p) => p.text.length >= 24);
  const searchPool = candidateParas.length > 0 ? candidateParas : allParagraphs;
  let bestPara = searchPool[0];
  let bestAdjScore = -1;
  let bestRawScore = 0;

  for (const para of searchPool) {
    const rawSc = scoreOverlap(query, para.text);
    const used = usedParaCounts.get(para.id) || 0;
    // 轻微多样性折扣，避免多个采分点扎堆挤在同一段（前提是其他段落确有语义重叠）
    const penalty = rawSc > 0.14 ? 1 / (1 + used * 0.18) : 1;
    const adjSc = rawSc * penalty;
    if (adjSc > bestAdjScore) {
      bestAdjScore = adjSc;
      bestRawScore = rawSc;
      bestPara = para;
    }
  }

  usedParaCounts.set(bestPara.id, (usedParaCounts.get(bestPara.id) || 0) + 1);

  const sentences = splitSentences(bestPara.text);
  let bestSent = sentences[0];
  let bestSentScore = -1;
  for (const sent of sentences) {
    const sc = scoreOverlap(query, sent);
    if (sc > bestSentScore) {
      bestSentScore = sc;
      bestSent = sent;
    }
  }

  let quote = bestSent;
  if (quote.length > 105) {
    const clauses = quote.split(/(?<=[，、；：])/).filter(Boolean);
    let bestWindow = quote.slice(0, 96);
    let bestWinScore = -1;
    for (let i = 0; i < clauses.length; i++) {
      let acc = "";
      for (let j = i; j < clauses.length && acc.length + clauses[j].length <= 105; j++) {
        acc += clauses[j];
        if (acc.length >= 24) {
          const sc = scoreOverlap(query, acc);
          if (sc > bestWinScore && bestPara.text.includes(acc)) {
            bestWinScore = sc;
            bestWindow = acc;
          }
        }
      }
    }
    quote = bestWindow;
  }

  quote = trimStrayLeadingPunct(quote, bestPara.text);

  // 兜底保证 quote 100% 是 bestPara.text 的精确子串
  if (!quote || !bestPara.text.includes(quote)) {
    quote = bestPara.text.slice(0, Math.min(88, bestPara.text.length)).trim();
  }
  if (!bestPara.text.includes(quote)) {
    quote = bestPara.text;
  }

  return {
    sourceParagraphId: bestPara.id,
    sourceQuote: quote,
    matchScore: Math.max(bestRawScore, bestSentScore),
  };
}

function inferAnnotationType(quote, questionType) {
  if (/指出|强调|表示|认为|条例|规划|意见|文件|精神|提出[“"]|正如/.test(quote)) return "authority";
  if (/不足|缺乏|漏洞|困难|难题|困境|滞后|短板|矛盾|流失|萎缩|亏损|停业|违规|污染|痛点|不完善|严峻|薄弱/.test(quote)) {
    return "problem";
  }
  if (/由于|因为|源于|根源|导致|制约|原因|一方面.*另一方面/.test(quote)) return "cause";
  if (/同比|增长|突破|提升|下降\d|扭亏|大幅|显著|好评|获评|成效|翻番|实现.*增收|万元|亿元/.test(quote)) {
    return "effect";
  }
  if (questionType === "duice") return "problem";
  return "action";
}

// ==================== 题型判定、要点拆解与规范词生成 ====================

function parseCnOrNum(token) {
  const n = Number(token);
  if (Number.isFinite(n) && n > 0) return n;
  const cnMap = {
    一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
    十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15,
  };
  return cnMap[token] || 0;
}

function parseChineseMaterialNums(text, totalMaterials = 20) {
  const nums = new Set();
  const numTok = "(?:1[0-5]|[1-9]|十[一二三四五]?|[一二三四五六七八九])";

  // 1) 匹配区间写法：“给定资料1—3” / “资料 1-4” / “材料一至三” / ““材料1”~“材料4”” / “给定资料（1）—（3）”
  const rangeRe = new RegExp(
    `(?:给定资料|给定材料|资料|材料)\\s*[（(]?(${numTok})[）)]?[”"》]?\\s*[—\\-~～至到]\\s*[“"《]?(?:给定资料|给定材料|资料|材料)?\\s*[（(]?(${numTok})[）)]?`,
    "g"
  );
  for (const m of text.matchAll(rangeRe)) {
    const a = parseCnOrNum(m[1]);
    const b = parseCnOrNum(m[2]);
    if (a >= 1 && b >= a) {
      for (let i = a; i <= Math.min(b, totalMaterials); i++) nums.add(i);
    }
  }

  // 2) 匹配单则与枚举写法：“给定资料1、2、3” / “给定资料1和2” / ““材料2”“材料3”和“材料4”” / “资料一、二”
  const listRe = new RegExp(
    `(?:给定资料|给定材料|资料|材料)\\s*[（(]?(${numTok})[）)]?(?:[”"》]?\\s*(?:[、,，和与及]\\s*)?[“"《]?(?:(?:给定资料|给定材料|资料|材料)\\s*)?[（(]?(${numTok})[）)]?)*`,
    "g"
  );
  const tokRe = new RegExp(numTok, "g");
  for (const m of text.matchAll(listRe)) {
    for (const d of m[0].matchAll(tokRe)) {
      const n = parseCnOrNum(d[0]);
      if (n >= 1 && n <= totalMaterials) nums.add(n);
    }
  }

  return Array.from(nums).sort((a, b) => a - b);
}

function parseRawMentionedMaxMatNum(text) {
  const all = parseChineseMaterialNums(text, 30);
  return all.length > 0 ? all[all.length - 1] : 0;
}

function hasAllMaterialsDirective(prompt, reqText, questionType) {
  if (questionType === "zuowen") return true;
  const full = `${prompt}\n${reqText}`;

  // 明确要求全卷材料
  if (
    /(?:全部|所有|整篇|整套|全篇|各则|多则)(?:给定)?(?:资料|材料)/.test(full) ||
    /上述(?:全部)?(?:给定)?(?:资料|材料)/.test(full) ||
    /(?:不拘泥于|不限于)[“"《]?(?:给定)?(?:资料|材料)/.test(full)
  ) {
    return true;
  }

  // 剥离已经明确带有编号的资料引用后，检查是否仍存在不限定编号的泛指“给定资料/给定材料/资料/材料”
  const numTok = "(?:1[0-5]|[1-9]|十[一二三四五]?|[一二三四五六七八九])";
  const numberedRe = new RegExp(
    `[“"《]?(?:给定资料|给定材料|资料|材料)\\s*[（(]?${numTok}[）)]?(?:[”"》]?\\s*(?:[—\\-~～至到、,，和与及]\\s*)?[“"《]?(?:(?:给定资料|给定材料|资料|材料)\\s*)?[（(]?${numTok}[）)]?)*[”"》]?`,
    "g"
  );
  const hasExplicitNum = numberedRe.test(prompt);
  const strippedPrompt = prompt.replace(numberedRe, "[MAT_REF]");

  // 若题干在引用了单则句子后又写“参考给定资料”或“结合给定资料”（无编号），代表作答需立足全卷
  if (/(?:参考|结合|根据|依据|围绕|阅读|综合|立足|纵观)[“"《]?(?:给定资料|给定材料)(?![\s（(]*\[MAT_REF\])/.test(strippedPrompt)) {
    return true;
  }
  // 若题干没有任何具体材料编号，但写了“结合资料/根据材料/阅读材料/参考资料”
  if (!hasExplicitNum && /(?:参考|结合|根据|依据|围绕|阅读|综合|立足)[“"《]?(?:资料|材料)/.test(strippedPrompt)) {
    return true;
  }

  return false;
}

function formatMaterialRange(matNums) {
  if (!matNums || matNums.length === 0) return "";
  const sorted = [...matNums].sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}—${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}—${prev}`);
  return `给定资料 ${ranges.join("、")}`;
}

function buildCitedMaterialsLabel(matNums, totalMaterials, totalParagraphs) {
  const rangeLabel = formatMaterialRange(matNums);
  const isWholePaper = matNums.length === totalMaterials && totalMaterials >= 2;
  const scopeTag = isWholePaper ? `整卷全部 ${matNums.length} 则材料` : `全部 ${matNums.length} 则材料`;
  return `完整收录：${rangeLabel}（${scopeTag} · ${totalParagraphs} 段 · 零截断）`;
}

function classifyQuestionType(prompt, rawTag, wordLimit, maxScore) {
  const tag = rawTag || "";
  const isDocWord =
    /(?:草拟|拟写|拟定|撰写|起草|编写|写一份|写一篇|写一则|写一封|写一段|代拟|制作一份).{0,32}(?:短评|网评|时评|评论|提纲|要点|汇报|公开信|倡议书|倡议|工作指南|指南|报告|交流材料|发言稿|发言材料|讲话稿|演讲稿|简报|推介|编者按|宣传稿|宣传材料|讲解稿|解说词|导游词|主持词|备忘录|总结|方案|建议书|反馈|导言|引言|前言|序言|回信|回复|复函|回函|通知|通告|通报|说明|新闻稿|通稿|介绍|经验材料|调研|答复|整改|心得|推介词|开幕词|致辞|信件|感谢信|慰问信|表扬信|建议函|承诺书|公约|手册|微推文|推文|新闻报道|报道|专报|专刊|案例|访谈)/.test(
      prompt
    );

  if (
    /文章写作|大作文|议论文|策论文|申发论述/.test(tag) ||
    /写一篇文章|撰写一篇文章|自选角度|自选立意|联系实际.{0,12}写一篇|不拘泥于给定资料|不限于给定资料|参考给定资料.*写一篇/.test(
      prompt
    ) ||
    (wordLimit >= 800 && !isDocWord) ||
    (maxScore >= 35 && wordLimit >= 750 && !isDocWord)
  ) {
    return "zuowen";
  }

  if (
    /公文|应用文|发言|讲话|提纲|短评|评论|倡议|宣传|通知|公开信|汇报|报告|指南|方案|简报|编者按|推介|讲解|调研|事务性文书|贯彻执行/.test(
      tag
    ) ||
    isDocWord
  ) {
    return "yingyong";
  }

  if (
    /对策|提出对策|解决问题/.test(tag) ||
    /提出.{0,22}(?:对策|建议|整改|改进|解决办法|解决措施|工作建议|具体措施|治理建议|可行性建议|思路与措施)|给出.{0,14}(?:对策|建议|解决办法|整改措施)|如何(?:解决|破解|改进|改善|整治|治理|应对|补齐|化解|消除)|针对.{0,24}(?:问题|困境|难题|现象|短板).{0,16}(?:提出|给出).{0,12}(?:建议|对策|措施|办法)/.test(
      prompt
    )
  ) {
    return "duice";
  }

  return "gaikuo";
}

function extractWordLimit(reqText, prompt, questionType) {
  const full = `${reqText} ${prompt}`;
  const rangeM = full.match(/(\d{3,4})\s*[—\-~～到至]\s*(\d{3,4})\s*余?字/);
  if (rangeM) {
    const hi = Number(rangeM[2]);
    if (hi >= 100 && hi <= 1600) return hi;
  }
  for (const m of full.matchAll(/(?:不超过|控制在|不少于|不少|在|约|左右|篇幅|字数)?\s*(\d{3,4})\s*余?字(?:以内|左右|以上)?/g)) {
    const val = Number(m[1]);
    if (val >= 100 && val <= 1600) return val;
  }
  if (questionType === "zuowen") return 1000;
  if (questionType === "yingyong") return 450;
  return 300;
}

function extractMaxScore(prompt, reqText, questionType) {
  const full = `${prompt} ${reqText}`;
  const m = full.match(/[（(]\s*(\d{1,2})\s*分\s*[）)]|满分\s*(\d{1,2})\s*分|分值[：:]\s*(\d{1,2})\s*分/);
  if (m) {
    const v = Number(m[1] || m[2] || m[3]);
    if (v >= 10 && v <= 60) return v;
  }
  if (questionType === "zuowen") return 35;
  if (questionType === "yingyong") return 20;
  return 15;
}

function extractRequirements(reqBlock, wordLimit, questionType) {
  const lines = reqBlock
    .replace(/^(?:作答)?要求[：:]?\s*/m, "")
    .split(/\n+/)
    .map((l) => l.replace(/^[（(]\d+[）)]\s*/, "").replace(/[；;。]+$/, "").trim())
    .filter((l) => l.length >= 4 && !/^参考答案/.test(l));

  if (lines.length >= 2) return lines.slice(0, 5);

  const flat = reqBlock
    .replace(/^(?:作答)?要求[：:]?\s*/m, "")
    .split(/[。；;]+/)
    .map((s) => s.replace(/^[（(]\d+[）)]\s*/, "").trim())
    .filter((s) => s.length >= 4);

  if (flat.length >= 1) return flat.slice(0, 4);

  return questionType === "zuowen"
    ? ["观点明确，见解深刻", "参考给定资料，但不拘泥于给定资料", "思路清晰，语言流畅", `字数 ${wordLimit} 字左右`]
    : ["紧扣给定资料，全面准确", "条理清晰，前置总括词", `字数不超过 ${wordLimit} 字`];
}

function distributeWeights(count, maxScore) {
  const base = Math.floor((maxScore * 2) / count) / 2;
  const weights = Array(count).fill(base);
  let remainder = Number((maxScore - base * count).toFixed(1));
  let idx = 0;
  while (remainder >= 0.49) {
    weights[idx % count] = Number((weights[idx % count] + 0.5).toFixed(1));
    remainder = Number((remainder - 0.5).toFixed(1));
    idx++;
  }
  return weights;
}

function formatCleanAnswerText(raw, questionType) {
  const cleaned = cleanText(raw);
  if (!cleaned) return "";
  const paras = cleaned
    .split(/\n+/)
    .map((p) => stripMarkdownBold(p).trim())
    .filter(
      (p) =>
        p.length >= 1 &&
        !/^(?:——\s*[\u4e00-\u9fa5A-Za-z]{2,8}|参考答案[一二12]?[：:]?|参考范文[一二12]?[：:]?)$/.test(p)
    );
  const sep = questionType === "zuowen" || questionType === "yingyong" ? "\n\n" : "\n";
  return paras.join(sep).trim();
}

function extractArticleCommentary(articleRaw) {
  const cleaned = cleanText(articleRaw);
  if (!cleaned) return "";

  const blocks = [];
  for (const m of cleaned.matchAll(/【([^】]{12,})】/g)) {
    const inner = stripMarkdownBold(m[1])
      .replace(/\s*\n+\s*/g, " ")
      .replace(/★/g, " · ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (inner.length >= 12) {
      blocks.push(`▸ ${inner}`);
    }
  }
  if (blocks.length >= 2) {
    return blocks.join("\n");
  }
  return stripMarkdownBold(cleaned);
}

function extractAnswerAndAnalysis(detailsPart, questionType) {
  const ansStart = detailsPart.match(/\*\*参考答案(?:（[^）]+）)?[：:]?\*\*\s*\n+/);
  if (!ansStart) {
    return {
      primaryAnswer: "",
      referenceAnswer: "",
      answerNote: "",
      rawAnalysisText: "",
      hasAuthoritativeRawAnalysis: false,
    };
  }

  let after = detailsPart.slice(ansStart.index + ansStart[0].length);
  after = after.replace(/^(?:\*\*)?(?:参考答案|参考范文|范文)[一1]?(?:\*\*)?[：:]?\s*\n*/, "");

  const stopRe =
    /\n(?:\*\*)?(?:【)?(?:参考答案说明|答案说明|解析|文章分析|范文分析|赋分说明|评分说明|参考(?:答案|范文)[二2]|范文[二2]|考点|来源)(?:】)?[：:]?(?:\*\*)?(?:[：:]|\s*\n|\s*$)|\n!\[|\n<\/details>/;
  const stopMatch = after.match(stopRe);
  const primaryRaw = stopMatch ? after.slice(0, stopMatch.index) : after;

  // 1) 提取“参考答案说明”（兼容加粗、方括号与纯文本写法，无论位于 **解析** 前或后）
  const noteMatch = detailsPart.match(
    /(?:\*\*|【)?参考答案说明[：:]?(?:\*\*|】)?[：:]?\s*([\s\S]+?)(?=\n(?:\*\*)?(?:【)?(?:解析|文章分析|范文分析|参考(?:答案|范文)[二2]|范文[二2]|赋分说明|评分说明|考点|来源)(?:】)?[：:]?(?:\*\*)?|\n!\[|\n<\/details>|<\/details>|$)/
  );
  const answerNote = noteMatch ? stripMarkdownBold(cleanText(noteMatch[1])) : "";

  // 2) 提取大作文权威“文章分析 / 范文分析”（兼容 **文章分析** / **文章分析：** / 【文章分析】 / 范文分析：）
  const artMatch = detailsPart.match(
    /(?:\n|^)\s*(?:\*\*|【)?(?:文章分析|范文分析)[：:]?(?:\*\*|】)?[：:]?\s*\n+([\s\S]+?)(?=\n(?:\*\*)?(?:【)?(?:参考(?:答案|范文)[二2]|范文[二2]|赋分说明|评分说明|考点|来源)(?:】)?[：:]?(?:\*\*)?|\n<\/details>|<\/details>|$)/
  );
  const articleCommentary = artMatch ? extractArticleCommentary(artMatch[1]) : "";

  // 3) 提取“赋分说明 / 评分说明”（如有）
  const scoreNoteMatch = detailsPart.match(
    /(?:\*\*|【)?(?:赋分说明|评分说明)[：:]?(?:\*\*|】)?[：:]?\s*([\s\S]+?)(?=\n(?:\*\*)?(?:【)?(?:解析|参考(?:答案|范文)[二2]|范文[二2]|考点|来源)(?:】)?[：:]?(?:\*\*)?|\n!\[|\n<\/details>|<\/details>|$)/
  );
  const scoringNote = scoreNoteMatch ? stripMarkdownBold(cleanText(scoreNoteMatch[1])) : "";

  // 4) 若上述均缺失，兜底提取 **解析** 下的非推广纯文字内容
  let extraAnalysis = "";
  if (!answerNote && !articleCommentary) {
    const parseMatch = detailsPart.match(
      /\*\*解析[：:]?\*\*\s*\n+([\s\S]+?)(?=\n(?:\*\*(?:参考(?:答案|范文)[二2]|考点|来源)|<\/details>)|<\/details>|$)/
    );
    if (parseMatch) {
      const candidate = stripMarkdownBold(cleanText(parseMatch[1]));
      if (candidate.length >= 25) {
        extraAnalysis = candidate;
      }
    }
  }

  const rawAnalysisParts = [];
  if (answerNote) rawAnalysisParts.push(`【参考答案说明】\n${answerNote}`);
  if (articleCommentary) rawAnalysisParts.push(`【原卷逐段文章精批】\n${articleCommentary}`);
  if (scoringNote) rawAnalysisParts.push(`【赋分与评分要点】\n${scoringNote}`);
  if (extraAnalysis) rawAnalysisParts.push(`【原卷文字解析】\n${extraAnalysis}`);

  const rawAnalysisText = rawAnalysisParts.join("\n\n").trim();

  return {
    primaryAnswer: cleanText(primaryRaw),
    referenceAnswer: formatCleanAnswerText(primaryRaw, questionType),
    answerNote,
    rawAnalysisText,
    hasAuthoritativeRawAnalysis: rawAnalysisText.length >= 30,
  };
}

function buildOfficialAnalysis({
  questionType,
  rawTag,
  wordLimit,
  maxScore,
  citedMaterials,
  requirements,
  rawAnalysisText,
  rubricPoints,
  paraLocationMap,
  translationPairs,
  essayOutlineGuide,
  referenceAnswer,
}) {
  const sections = [];

  // 一、审题破题与作答范围
  const methodTipByType = {
    gaikuo:
      "作答须坚持“忠于给定资料、前置总括词、去事例化与去口语化、同类合并分条”，将材料中的具体案例升格为党政规范表述。",
    duice:
      "作答须紧扣材料显性与隐性问题，确保“问题定位与对策建议一一对应”，每条对策应尽量写明责任主体、具体抓手与预期成效，杜绝空喊口号。",
    yingyong:
      "作答须严格把握题干赋予的公务身份、受众对象与使用场景，补齐文种格式要素（标题、称谓、开篇过渡、主体分条、结语/落款），兼顾内容全面与语体得体。",
    zuowen:
      "立意须锚定题干核心句与全卷材料主旨，严防单边跑题；谋篇建议采用“总—分—总”五段三分式结构，每段首句亮明分论点并融合材料鲜活论据与时代政策表达。",
  };

  const reqSummary = requirements.map((r, i) => `（${i + 1}）${r}`).join("；");
  sections.push(
    [
      "一、审题破题与作答范围",
      `1. 题型与分值定位：本题属于「${QUESTION_TYPE_LABELS[questionType]}」（原卷考点：${rawTag || QUESTION_TYPE_LABELS[questionType]}），分值 ${maxScore} 分，字数控制要求为 ${wordLimit} 字${questionType === "zuowen" ? "左右" : "以内"}。`,
      `2. 作答材料范围：${citedMaterials}。审读时务必覆盖上述全部指定范围，严防漏看跨则材料要点。`,
      `3. 作答要求拆解：${reqSummary}。${methodTipByType[questionType]}`,
    ].join("\n")
  );

  // 二、原卷权威教研解析与结构点评
  if (rawAnalysisText && rawAnalysisText.length >= 25) {
    sections.push(`二、原卷权威教研解析与结构点评\n${rawAnalysisText}`);
  } else {
    const ansParas = referenceAnswer.split(/\n+/).filter((p) => p.trim().length > 0);
    const dimTitles = rubricPoints.map((rp) => `“${rp.title}”`).join("、");
    sections.push(
      [
        "二、答题结构与作答逻辑拆解",
        `本题参考答案共划分为 ${ansParas.length} 个自然段落/条目，整体紧扣题干设问依次围绕 ${dimTitles} 等核心维度展开，各采分要点界限清晰、并列递进且无内容交叉，符合高分阅卷“按点给分、逻辑鲜明”的评分标准。`,
      ].join("\n")
    );
  }

  // 三、逐则材料要点定位与整合逻辑
  const pointLines = rubricPoints.map((rp, idx) => {
    const loc = paraLocationMap.get(rp.sourceParagraphId);
    const locStr = loc
      ? `给定资料 ${loc.matNum} · 第 ${loc.paraIdxInMat} 段（${rp.sourceParagraphId}）`
      : `段落 ${rp.sourceParagraphId}`;
    return [
      `${idx + 1}. 【${rp.title}】（参考权重 ${rp.weight} 分｜定位：${locStr}）`,
      `   · 原文依据：“${rp.sourceQuote}”`,
      `   · 整合升格：${rp.normPhrase}`,
    ].join("\n");
  });
  sections.push(`三、逐则材料要点定位与整合逻辑\n${pointLines.join("\n")}`);

  // 四、高分避坑与提分锦囊
  if (questionType === "zuowen" && essayOutlineGuide) {
    const subLines = essayOutlineGuide.subTheses.map((s) => `   · ${s}`).join("\n");
    const trapLines = essayOutlineGuide.antiOffTopicTraps.map((t, i) => `   ${i + 1}）${t}`).join("\n");
    sections.push(
      [
        "四、大作文立意布局与防跑题警示",
        `• 核心总论点：${essayOutlineGuide.coreThesis}`,
        `• 推荐分论点布局：\n${subLines}`,
        `• 高频跑题与失分预警：\n${trapLines}`,
      ].join("\n")
    );
  } else {
    const pairTips = (translationPairs || [])
      .slice(0, 3)
      .map((tp) => `   · 避免口语「${tp.colloquial}」 → 升格为「${tp.formal}」`)
      .join("\n");
    const avgCharsPerPoint = Math.max(30, Math.floor((wordLimit * 0.86) / Math.max(1, rubricPoints.length)));
    sections.push(
      [
        "四、高分规范表达与字数分配锦囊",
        `• 篇幅建议：全题共 ${rubricPoints.length} 个核心采分维度，建议每条要点控制在约 ${avgCharsPerPoint} 字左右，优先写全核心关键词，再视余字补充必要细节。`,
        pairTips ? `• 考场高频升格示范：\n${pairTips}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  return sections.join("\n\n").trim();
}

function parseRubricSegments(primaryAnswer, answerNote, questionType) {
  const rawParas = primaryAnswer
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 4 && !/^(?:字数|总字数|注[：:]|评分标准)/.test(p));

  let segments = [];

  if (questionType === "zuowen") {
    const bodyParas = rawParas.filter((p, idx) => !(idx === 0 && p.length < 36) && p.length >= 24);
    if (bodyParas.length >= 4) {
      segments.push({
        title: "立意破题·总论点锚定",
        normPhrase: truncateClean(stripMarkdownBold(bodyParas[0]), 135, true),
        isThesis: true,
      });
      const middle = bodyParas.slice(1, bodyParas.length - 1).slice(0, 4);
      middle.forEach((mp, idx) => {
        const boldM = mp.match(/^\*\*([^*]{8,65})\*\*/);
        const plain = stripMarkdownBold(mp);
        const firstSent = (boldM ? boldM[1] : plain.split(/[。！？]/)[0]).replace(/[。，；：]+$/, "").trim();
        const shortTitle = buildSubThesisTitle(firstSent, idx);
        segments.push({
          title: shortTitle,
          normPhrase: truncateClean(plain, 140, true),
          subThesis: firstSent,
        });
      });
      if (segments.length < 6) {
        const tail = stripMarkdownBold(bodyParas[bodyParas.length - 1]);
        segments.push({
          title: "结构升华与政务评论语风",
          normPhrase: truncateClean(tail, 130, true),
        });
      }
    }
  } else {
    const numberedItems = [];
    let currentGroup = "";

    for (const para of rawParas) {
      const plainPara = stripMarkdownBold(para);

      // 识别独立的小节标题行（如 “一、存在的问题：” / “措施：” / “（一）主要做法”）
      if (
        plainPara.length <= 22 &&
        /^(?:[一二三四五六][、.．]|[（(][一二三四五六][）)]|【[^】]+】|问题|原因|措施|对策|成效|意义|经验|做法|亮点|不足|建议)[：:]?/.test(
          plainPara
        ) &&
        !/[。！？]/.test(plainPara)
      ) {
        currentGroup = plainPara
          .replace(/^(?:[一二三四五六][、.．]|[（(][一二三四五六][）)])\s*/, "")
          .replace(/[【】：:]/g, "")
          .trim()
          .slice(0, 8);
        continue;
      }

      if (/^(?:\d+\s*[.、．]|事项[一二三四五六][：:]|[（(]\d+[）)]|[①②③④⑤⑥⑦⑧])/.test(plainPara)) {
        const innerSubs = plainPara
          .split(/(?=[①②③④⑤⑥⑦⑧]|(?<=[。；])\s*[（(]\d+[）)])/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 16);
        if (innerSubs.length >= 3 && rawParas.length <= 4) {
          for (const sub of innerSubs) {
            numberedItems.push(currentGroup ? `【${currentGroup}】${sub}` : sub);
          }
        } else {
          numberedItems.push(currentGroup ? `【${currentGroup}】${plainPara}` : plainPara);
        }
        continue;
      }

      if (/^[一二三四五六][、.．]/.test(plainPara)) {
        const prefixM = plainPara.match(/^([一二三四五六][、.．][^：:。\n]{1,12}[：:])([\s\S]+)$/);
        const prefixLabel = prefixM
          ? prefixM[1].replace(/^[一二三四五六][、.．]/, "").replace(/[：:]$/, "").trim()
          : "";
        const rest = prefixM ? prefixM[2].trim() : plainPara;
        const subItems = rest
          .split(/(?=(?:^|[。；])\s*(?:\d+[.、．]|[①②③④⑤⑥]|[（(]\d+[）)]))/)
          .map((s) => s.replace(/^[。；\s]+/, "").trim())
          .filter((s) => s.length >= 14);
        if (subItems.length >= 2) {
          for (const si of subItems) {
            numberedItems.push(prefixLabel ? `【${prefixLabel}】${si}` : si);
          }
        } else if (plainPara.length >= 18) {
          numberedItems.push(plainPara);
        }
        continue;
      }

      // 单段内含多个 （1）...（2）...（3）... 或 1....2....3....
      const inlineParts = plainPara
        .split(/(?=[（(]\d+[）)]|[①②③④⑤⑥])/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 16);
      if (inlineParts.length >= 3) {
        for (const ip of inlineParts) {
          numberedItems.push(currentGroup ? `【${currentGroup}】${ip}` : ip);
        }
      }
    }

    if (numberedItems.length >= 3) {
      const parsedItems = numberedItems
        .map((item) => {
          const cleanItem = item
            .replace(/^(【[^】]{1,8}】)\s*(?:\d+\s*[.、．]|[①②③④⑤⑥⑦⑧]\s*|[（(]\d+[）)]\s*|事项[一二三四五六][：:]\s*)/, "$1")
            .replace(/^(?:\d+\s*[.、．]|[①②③④⑤⑥⑦⑧]\s*|[（(]\d+[）)]\s*|事项[一二三四五六][：:]\s*|[一二三四五六][、.．]\s*)/, "")
            .trim();
          const groupM = cleanItem.match(/^(【[^】]{1,8}】)/);
          const groupKey = groupM ? groupM[1] : "_default";
          const parts = cleanItem.split(/[。：:！？]/).map((x) => x.trim()).filter(Boolean);
          let lead = parts[0] || cleanItem;
          // 若冒号前仅剩2~3字标签（如“背景”“措施”），拼接后一分句确保标题信息量充足
          const bareLead = lead.replace(/^【[^】]{1,8}】/, "").trim();
          if (bareLead.length <= 3 && parts[1]) {
            lead = `${lead}·${parts[1]}`;
          }
          const title = cleanPhraseTitle(lead, 20);
          return { title, normPhrase: truncateClean(cleanItem, 145, true), _group: groupKey };
        })
        .filter((seg) => seg.title.length >= 3 && seg.normPhrase.length >= 16);

      // 若存在多个分组（如【问题】/【对策】或【经济效益】/【社会效益】/【生态效益】）且总数超6，按分组轮询均衡抽取
      const groupKeys = Array.from(new Set(parsedItems.map((x) => x._group)));
      let chosen;
      if (parsedItems.length > 6 && groupKeys.length >= 2) {
        const gMap = new Map(groupKeys.map((k) => [k, []]));
        for (const it of parsedItems) gMap.get(it._group).push(it);
        const pickedSet = new Set();
        const roundPicked = [];
        let moved = true;
        while (roundPicked.length < 6 && moved) {
          moved = false;
          for (const k of groupKeys) {
            const list = gMap.get(k);
            if (list.length > 0 && roundPicked.length < 6) {
              const item = list.shift();
              pickedSet.add(item);
              roundPicked.push(item);
              moved = true;
            }
          }
        }
        // 还原原答案逻辑顺序（如先问题后对策）
        chosen = parsedItems.filter((it) => pickedSet.has(it));
      } else {
        chosen = parsedItems.slice(0, 6);
      }
      segments = chosen.map(({ title, normPhrase }) => ({ title, normPhrase }));
    } else {
      const contentParas = rawParas
        .map((p) => stripMarkdownBold(p))
        .filter((p, idx) => !(idx === 0 && p.length < 28) && p.length >= 24);
      const picked = contentParas.length >= 4 ? contentParas.slice(0, 6) : rawParas.map(stripMarkdownBold).filter((p) => p.length >= 18).slice(0, 6);
      segments = picked.map((plain) => {
        const parts = plain.split(/[。：:！？]/).map((x) => x.trim()).filter(Boolean);
        let lead = parts[0] || plain;
        if (lead.length <= 3 && parts[1]) lead = `${lead}·${parts[1]}`;
        const title = cleanPhraseTitle(lead, 20);
        return { title, normPhrase: truncateClean(plain, 145, true) };
      });
    }
  }

  // 若不足 4 个要点，尝试按句号补充拆分最长段落，确保 4~6 个采分点
  if (segments.length > 0 && segments.length < 4) {
    const expanded = [];
    for (let idx = 0; idx < segments.length; idx++) {
      const seg = segments[idx];
      const remainingOrig = segments.length - idx - 1;
      if (expanded.length + 1 + remainingOrig < 4 && seg.normPhrase.length > 70) {
        const sents = splitSentences(seg.normPhrase);
        if (sents.length >= 2) {
          const half = Math.ceil(sents.length / 2);
          const partA = sents.slice(0, half).join("");
          const partB = sents.slice(half).join("");
          expanded.push({ title: cleanPhraseTitle(partA.split(/[。：:，]/)[0], 18), normPhrase: partA });
          expanded.push({ title: cleanPhraseTitle(partB.split(/[。：:，]/)[0], 18), normPhrase: partB });
          continue;
        }
      }
      expanded.push(seg);
    }
    segments = expanded.slice(0, 6);
  }

  return segments.filter((s) => s.title.length >= 2 && s.normPhrase.length >= 16).slice(0, 6);
}

// 专题化规范词替换词典（覆盖基层治理、产业发展、生态文明、民生三农、文旅文化、法治执法、人才科教、城市更新）
const DOMAIN_TRANSLATION_BANK = [
  {
    trigger: /治理|社区|基层|网格|街道|居民|群众|服务|政务|窗口|办事/,
    pairs: [
      {
        colloquial: "很多老百姓办事太麻烦、跑好多趟",
        formal: "群众办事流程冗长、政务服务集成度与便捷度有待提升",
        category: "政务服务",
        context: "避免大白话描述办事难，升格为流程再造与政务效能术语",
      },
      {
        colloquial: "各部门没人管、互相踢皮球",
        formal: "跨部门权责边界不清、协同联动与长效监管机制缺位",
        category: "基层治理",
        context: "将日常俗语转化为高频体制内治理诊断表述",
      },
      {
        colloquial: "听老百姓意见大家一起商量",
        formal: "畅通民意诉求表达渠道，构建多元主体共建共治共享治理格局",
        category: "多元共治",
        context: "紧扣基层民主协商与精细化治理高频采分词",
      },
    ],
  },
  {
    trigger: /产业|企业|创新|科技|工艺|制造|转型|数字|电商|研发|市场|经济|人工智能|智能/,
    pairs: [
      {
        colloquial: "企业没经费、缺钱搞研发",
        formal: "科创要素保障不足、多元化投融资与金融支持体系尚不健全",
        category: "产业要素",
        context: "财务口语升格为财政金融与要素配置规范表达",
      },
      {
        colloquial: "靠拍短视频网上卖货打开销路",
        formal: "依托电商直播与数字新业态拓宽产销渠道，塑造品牌溢价",
        category: "数字经济",
        context: "将具体商业动作提炼为产业升级规范表述",
      },
      {
        colloquial: "把老手艺和现代机器结合起来",
        formal: "坚持守正创新，推动传统技艺传承与现代化智能制造深度融合",
        category: "转型升级",
        context: "凸显辩证思维与产业高质量发展站位",
      },
    ],
  },
  {
    trigger: /生态|绿色|环保|灯光|污染|节能|减排|废水|危废|星空|森林|河流|低碳|双碳|湿地/,
    pairs: [
      {
        colloquial: "既想赚钱又怕把环境搞坏",
        formal: "统筹经济发展与生态保护，守牢绿色低碳可持续发展底线",
        category: "生态文明",
        context: "准确体现“两山”理念与高质量发展辩证关系",
      },
      {
        colloquial: "不让乱排乱放、管住污染源",
        formal: "严把项目准入与源头防控关口，健全全链条生态监管与精准治理机制",
        category: "环境治理",
        context: "去口语化，突出制度约束与常态长效",
      },
    ],
  },
  {
    trigger: /养老|民生|医疗|教育|就业|职工|工会|培训|弱势|老人|农村|乡村|农业|农民|振兴/,
    pairs: [
      {
        colloquial: "老人看病养老花钱多、家人照顾不过来",
        formal: "普惠型养老服务供给不足，农村家庭照料与医养结合兜底保障承压",
        category: "民生保障",
        context: "将个案诉求升格为公共服务供给侧结构性问题",
      },
      {
        colloquial: "带动村民在家门口挣钱增收",
        formal: "延伸富民产业链条，拓宽农民就近就业增收致富渠道",
        category: "乡村振兴",
        context: "申论三农与共同富裕高频得分表达",
      },
    ],
  },
  {
    trigger: /执法|法治|监管|处罚|合规|交警|城管|市场监管|安全|消防|应急|投诉|维权/,
    pairs: [
      {
        colloquial: "上面查得太死、搞一刀切",
        formal: "监管标准与基层实际适配度不足，缺乏分类施策与柔性治理缓冲机制",
        category: "执法温度",
        context: "兼顾法治底线与民生温度的高分评论表述",
      },
      {
        colloquial: "光靠罚款治标不治本",
        formal: "坚持执法与服务并重，推行包容审慎监管与源头普法引导",
        category: "法治治理",
        context: "行政执法类申论高分规范表述",
      },
    ],
  },
  {
    trigger: /文化|文旅|旅游|非遗|民宿|古镇|历史|博物馆|体育|品牌|宣传|书院|文物/,
    pairs: [
      {
        colloquial: "游客来了拍完照就走、留不住人",
        formal: "文旅业态供给单一、沉浸式体验与二次消费链条尚不完善",
        category: "文旅融合",
        context: "从表面客流现象穿透至产业供给深度",
      },
      {
        colloquial: "讲好本地故事吸引外地人来玩",
        formal: "深挖地域历史文化底蕴，创新特色场景供给与精准品牌推介",
        category: "文化赋能",
        context: "避免空洞表述，落脚到文化IP与消费转化",
      },
    ],
  },
  {
    trigger: /人才|青年|高校|大学|毕业生|返乡|创业|干部|考核|激励|留住/,
    pairs: [
      {
        colloquial: "年轻人不愿意留下来、留不住人才",
        formal: "区域引才育才留才生态有待优化，青年发展型环境与职业成长通道尚不完善",
        category: "人才生态",
        context: "将人才流失现象转化为系统性制度诊断",
      },
    ],
  },
  {
    trigger: /城市|更新|老旧小区|交通|停车|改造|公园|街区|商圈|县域|城镇/,
    pairs: [
      {
        colloquial: "老小区破旧杂乱、拆了又可惜",
        formal: "统筹城市有机更新与历史文脉赓续，推行“微改造、精提升”人居环境整治",
        category: "城市更新",
        context: "城建与基层治理类高频加分词",
      },
    ],
  },
];

function buildTranslationPairs(fullText, rubricPoints) {
  const pairs = [];
  const seen = new Set();

  for (const group of DOMAIN_TRANSLATION_BANK) {
    if (group.trigger.test(fullText)) {
      for (const p of group.pairs) {
        if (!seen.has(p.colloquial)) {
          seen.add(p.colloquial);
          pairs.push(p);
        }
      }
    }
  }

  for (const rp of rubricPoints) {
    if (pairs.length >= 6) break;
    const shortQuote = rp.sourceQuote.replace(/[“”"]/g, "").slice(0, 26);
    if (shortQuote.length >= 10 && !seen.has(shortQuote)) {
      seen.add(shortQuote);
      pairs.push({
        colloquial: `照抄材料事例：“${shortQuote}…”`,
        formal: rp.normPhrase.slice(0, 48),
        category: "材料提炼",
        context: `去事例化提炼自本案核心得分点「${rp.title}」`,
      });
    }
  }

  const fallbacks = [
    {
      colloquial: "搞得不好、落不到实处",
      formal: "运行效能不足、长效落实机制尚不健全",
      category: "行政规范",
      context: "去情绪化口语，改用客观行政评估表述",
    },
    {
      colloquial: "大家积极性不高",
      formal: "多元主体内生动力与正向激励机制尚未充分激活",
      category: "机制激励",
      context: "体制内标准归因表达",
    },
  ];
  for (const fb of fallbacks) {
    if (pairs.length >= 5) break;
    if (!seen.has(fb.colloquial)) {
      seen.add(fb.colloquial);
      pairs.push(fb);
    }
  }

  return pairs.slice(0, 6);
}

function buildEssayOutlineGuide(primaryAnswer, prompt, rubricPoints, title) {
  const paras = primaryAnswer
    .split(/\n+/)
    .map((p) => stripMarkdownBold(p))
    .filter((p) => p.length >= 25);

  const coreThesis =
    (paras[0] ? truncateClean(paras[0], 155, true) : "") ||
    `紧扣「${title}」核心命题，立足给定资料辩证把握关键矛盾，以系统思维与务实举措推动高质量发展。`;

  const subTheses = [];
  const subPoints = rubricPoints.filter((rp) => rp.title.startsWith("分论点"));
  subPoints.forEach((rp, idx) => {
    const firstSent = splitSentences(rp.normPhrase)[0] || rp.normPhrase;
    subTheses.push(`分论点${["一", "二", "三", "四"][idx]}：${truncateClean(firstSent, 95, true)}`);
  });

  if (subTheses.length < 3) {
    for (const rp of rubricPoints) {
      if (subTheses.length >= 3) break;
      const firstSent = splitSentences(rp.normPhrase)[0] || rp.normPhrase;
      const line = `${rp.title}：${truncateClean(firstSent, 90, true)}`;
      if (!subTheses.includes(line)) subTheses.push(line);
    }
  }

  const quoteInPrompt = prompt.match(/[“"]([^”"]{8,45})[”"]/)?.[1];
  return {
    coreThesis,
    subTheses: subTheses.slice(0, 4),
    antiOffTopicTraps: [
      quoteInPrompt
        ? `脱离题干锚定句坑：切忌撇开“${quoteInPrompt}”自行发挥，开头与各分论点必须紧扣原句核心关系破题！`
        : "单边跑题坑：切忌只抓住材料某一个局部案例展开，忽略多则给定资料共同指向的深层治理主线！",
      "空喊宏大口号坑：通篇堆砌万能套话而不回扣给定资料中的具体典型案例与事实论据，极易沦为三类卷。",
      "论点交叉失衡坑：各分论点须保持清晰并列或递进逻辑，每段首句亮明中心句并配齐道理论证与事例支撑。",
    ],
  };
}

function buildDemoDraft(caseTitle, questionType, rubricPoints, wordLimit) {
  const hitCount = Math.min(2, Math.max(1, rubricPoints.length - 2));
  const hitParts = rubricPoints.slice(0, hitCount).map((rp) => {
    const s = truncateClean(rp.normPhrase, questionType === "zuowen" ? 75 : 58, false);
    return s.replace(/[。！？]+$/, "");
  });
  const shortTopic = caseTitle.replace(/^.*?·/, "").replace(/（[^）]+）$/, "").slice(0, 18);

  let draft = "";
  if (questionType === "zuowen") {
    draft = `${shortTopic}\n\n围绕当前推进高质量发展与精细化治理的时代命题，不少地方在实践初期搞得不好，面对复杂问题往往存在没人管或者互相踢皮球的情况，导致很多老百姓获得感不强。唯有立足实际找准突破口，方能行稳致远。\n\n首先，${hitParts[0] || "要统筹兼顾长远规划与现实需求"}。在具体推进过程中，如果缺乏科学制度设计和长效机制，遇到缺钱或协同难题就容易半途而废，必须以务实举措夯实根基。\n\n其次，${hitParts[1] || "要坚持守正创新与因地制宜相结合"}。各地既要盘活自身特色资源优势，也要注重倾听广大群众的真实期盼，防止政策脱离实际、流于形式。\n\n总之，面向未来新征程，我们要持续深化改革创新、补齐短板弱项，不断开创经济社会高质量发展新局面。`;
  } else if (questionType === "yingyong") {
    draft = `关于${shortTopic}的工作材料\n\n目前相关工作整体推进有序，但部分环节还搞得不好，一些基层流程太麻烦，很多老百姓反映不够方便。现将核心情况汇报如下：\n一是${hitParts[0] || "推进基础工作落实"}。二是${hitParts[1] || "强化重点环节管理"}。下一步建议继续抓紧整改落实，补齐短板，切实提升工作实效。`;
  } else if (questionType === "duice") {
    draft = `当前存在的主要问题是部分环节搞得不好，部门之间有时互相踢皮球，同时基层存在缺钱和流程太麻烦的情况。针对上述问题，建议采取以下对策：${hitParts[0] || "首先完善制度规范并压实责任"}；同时${hitParts[1] || "优化服务流程并加强监督管理"}，切实解决群众急难愁盼问题。`;
  } else {
    draft = `从给定资料来看，相关工作前期存在一定短板，部分事务推进太麻烦、一些环节搞得不好。为此当地采取了多项举措：首先，${hitParts[0] || "加强统筹规划与制度建设"}。其次，${hitParts[1] || "强化协同推进与精细管理"}。这些做法回应了很多老百姓的关切，取得了积极成效。`;
  }

  const maxLen = Math.max(140, Math.min(wordLimit - 10, questionType === "zuowen" ? 420 : wordLimit - 10));
  return truncateClean(draft, maxLen, true);
}

function buildCaseTitle(paper, qNum, prompt, questionType, primaryAnswer, rubricPoints) {
  const firstAnsLine = stripMarkdownBold((primaryAnswer || "").split(/\n+/)[0] || "").trim();
  const shortPaper = paper.label.replace(/申论/, "");
  const suffix = QUESTION_TYPE_LABELS[questionType].split("·")[0];

  // 1) 大作文 / 应用文优先采用参考范文规范标题
  if (
    (questionType === "zuowen" || questionType === "yingyong") &&
    firstAnsLine.length >= 4 &&
    firstAnsLine.length <= 24 &&
    !/^(?:1[.、]|一[、.]|事项|根据|围绕|各位|尊敬|当前|随着|参考答案|答[：:]|（[一二三四五六\d]+）)/.test(firstAnsLine) &&
    !/[。！？：:]$/.test(firstAnsLine)
  ) {
    return `${shortPaper}·${firstAnsLine}（${suffix}）`;
  }

  // 2) 提取题干中非“给定资料/给定材料”的有效书名号或引号主题词
  const quoted = [...prompt.matchAll(/[“《]([^”》]{2,22})[”》]/g)]
    .map((m) => m[1].trim())
    .filter((t) => !/^(?:给定资料|给定材料|材料|资料)/.test(t) && !/[。！？]/.test(t));

  let core = quoted[0] || "";
  if (!core || core.length < 3) {
    // 3) 优先定位设问主句（跳过背景铺垫句），再深度剥离材料引导语、角色设定与指令动词
    const promptSents = prompt.split(/[。！？]/).map((s) => s.trim()).filter(Boolean);
    const askSent =
      promptSents.find((s) => /请|谈谈|概括|归纳|梳理|总结|简述|分析|指出|提出|撰写|拟写|草拟|起草|编写|列出|阐述|评析/.test(s)) ||
      prompt;
    let stripped = askSent
      .replace(/[（(]\s*\d+分\s*[）)]/g, "")
      .replace(/^[（(]?[一二三四五六\d]+[）)、.．]\s*/, "")
      .replace(/^(?:假设|假如|如果)你是[^，。]*[，,]/, "")
      .replace(/^[“"]?(?:给定资料|给定材料|资料|材料)\s*[\d一二三四五六七八九十—\-、~～至到]*[”"]?[中里]?(?:提到|反映|介绍|列举|讲述|描述|呈现|显示)?了?/, "")
      .replace(/^请?(?:结合|根据|仔细阅读|认真阅读|参考|针对)[“"]?(?:给定资料|给定材料|资料|材料)[^，。]*[”"]?[，,、]?/, "")
      .replace(/^(?:请你?|请就|试|就)(?:简要|全面|准确|具体)?(?:概括|归纳|梳理|总结|简述|说明|谈一谈|谈谈|分析|指出|提出|撰写|拟写|草拟|起草|编写|列出|阐述|评析)/, "")
      .replace(/^[“"]?(?:给定资料|给定材料|资料|材料)\s*[\d一二三四五六七八九十—\-、]*[^，。]*[中里][”"]?(?:的)?/, "")
      .trim();
    stripped = stripped.replace(/^(?:围绕|关于|针对)/, "").trim();
    core = cleanPhraseTitle(stripped, 18);
  }

  if (!core || core.length < 3 || /^(?:给定|材料|资料|请你|一|二|三)/.test(core)) {
    const rpFallback = cleanPhraseTitle(rubricPoints?.[0]?.title || "", 16);
    core = rpFallback.length >= 4 ? rpFallback : `第${qNum}题核心实训`;
  }

  return `${shortPaper}·${core}（${suffix}）`;
}

// ==================== Markdown 试卷解析器 ====================

function parseShenlunPaper(md, paper) {
  const matIdx = md.indexOf("\n## 给定材料");
  const qIdx = md.indexOf("\n## 题目");
  if (matIdx < 0 || qIdx < 0 || qIdx <= matIdx) return [];

  const materialsSection = md.slice(matIdx + 1, qIdx);
  const questionsSection = md.slice(qIdx + 1);

  const matBlocksRaw = materialsSection.split(/\n(?=### 材料 \d+)/).slice(1);
  const materialMap = new Map();

  for (const blk of matBlocksRaw) {
    const hm = blk.match(/^### 材料 (\d+)\s*\n([\s\S]+)$/);
    if (!hm) continue;
    const matNum = Number(hm[1]);
    const rawBody = hm[2];
    if (hasImageSyntax(rawBody)) {
      materialMap.set(matNum, { num: matNum, hasImage: true, paragraphs: [] });
      continue;
    }
    // 100% 零截断：保留全部有文字内容的自然段（包括对话、小标题、过渡段）
    const paras = cleanText(rawBody)
      .split(/\n+/)
      .map((p) => stripMarkdownBold(p).trim())
      .filter((p) => p.length >= 1 && !/^[…—\-_=*·•\s]+$/.test(p));
    materialMap.set(matNum, { num: matNum, hasImage: false, paragraphs: paras });
  }

  const allMaterialNums = Array.from(materialMap.keys()).sort((a, b) => a - b);
  const totalMaterials = allMaterialNums.length;
  if (totalMaterials === 0) return [];

  const qBlocksRaw = questionsSection.split(/\n(?=### 第 \d+ 题)/).slice(1);
  const cases = [];

  for (const qBlk of qBlocksRaw) {
    const qHead = qBlk.match(/^### 第 (\d+) 题\s*\n([\s\S]+)$/);
    if (!qHead) continue;
    const qNum = Number(qHead[1]);
    const qBody = qHead[2];

    const detailsIdx = qBody.indexOf("<details>");
    if (detailsIdx < 0) continue;

    const frontPart = qBody.slice(0, detailsIdx).trim();
    const detailsPart = qBody.slice(detailsIdx);

    const frontLines = frontPart
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (frontLines.length === 0) continue;

    let promptLines = [];
    let relLine = "";
    let reqLines = [];
    let inReq = false;

    for (const line of frontLines) {
      if (line.startsWith("关联材料")) {
        relLine = line;
        continue;
      }
      if (/^(?:作答要求|要求[：:]|作答说明)/.test(line)) {
        inReq = true;
        reqLines.push(line);
        continue;
      }
      if (inReq) {
        reqLines.push(line);
      } else {
        promptLines.push(line);
      }
    }

    const prompt = cleanText(stripMarkdownBold(promptLines.join(" ")));
    if (!prompt || prompt.length < 15) continue;

    const reqText = cleanText(reqLines.join("\n"));
    const rawTag = detailsPart.match(/\*\*考点\*\*[：:]\s*([^\n]+)/)?.[1]?.trim() || "";

    const preLimit = extractWordLimit(reqText, prompt, "gaikuo");
    const preScore = extractMaxScore(prompt, reqText, "gaikuo");
    const questionType = classifyQuestionType(prompt, rawTag, preLimit, preScore);
    const wordLimit = extractWordLimit(reqText, prompt, questionType);
    const maxScore = extractMaxScore(prompt, reqText, questionType);
    const requirements = extractRequirements(reqText, wordLimit, questionType);

    // 100% 完整引用材料解析（彻底杜绝“多则/全卷只列一则”或编号错位）
    const maxMentioned = parseRawMentionedMaxMatNum(prompt);
    if (maxMentioned > totalMaterials) {
      // 原卷材料被上游合并导致编号越界，直接跳过以保证 100% 严丝合缝
      continue;
    }

    const promptNums = parseChineseMaterialNums(prompt, totalMaterials);
    const relNums = parseChineseMaterialNums(cleanText(relLine), totalMaterials);
    const wantsAllMaterials = hasAllMaterialsDirective(prompt, reqText, questionType);

    let matNums = [];
    if (wantsAllMaterials) {
      // 提及“全部给定资料”、未限定单则的“给定资料”、或大作文 -> 完整保留整卷全部给定资料 1..N
      matNums = [...allMaterialNums];
    } else if (promptNums.length > 0) {
      // 检测原卷与上游编号是否错位（例如题干写材料4但关联材料只指向材料1且毫无交集）
      if (relNums.length > 0 && !promptNums.some((n) => relNums.includes(n))) {
        continue;
      }
      if (promptNums.length >= 2) {
        // 明确多则引用（如“给定资料1—3”“给定资料2、3、4”“给定资料1和2”）：100% 收录全部指定材料
        matNums = [...promptNums];
      } else {
        // 题干明确单则：若 relNums 指向非全卷的精准多则（包含该单则）则取并集，否则精准收录该单则
        if (relNums.length > 1 && relNums.length < totalMaterials && relNums.includes(promptNums[0])) {
          matNums = Array.from(new Set([...promptNums, ...relNums])).sort((a, b) => a - b);
        } else {
          matNums = [...promptNums];
        }
      }
    } else if (relNums.length > 0) {
      matNums = [...relNums];
    } else {
      matNums = [...allMaterialNums];
    }

    // 完整性硬门槛：被引用的任意一则材料若含图片或缺失正文，直接跳过本题（绝不缺则残缺入库！）
    if (matNums.length === 0) continue;
    if ((wantsAllMaterials || questionType === "zuowen") && totalMaterials >= 2 && matNums.length < 2) {
      continue;
    }
    const anyMissingOrImage = matNums.some((mn) => {
      const mInfo = materialMap.get(mn);
      return !mInfo || mInfo.hasImage || mInfo.paragraphs.length === 0;
    });
    if (anyMissingOrImage) continue;

    // 100% 零截断收集全部引用材料的全部段落（ID 全局唯一 p1..pN）
    const selectedMaterials = [];
    const allParagraphs = [];
    const paraLocationMap = new Map();
    let pCounter = 0;

    for (const mn of matNums) {
      const mInfo = materialMap.get(mn);
      const rawParas = mInfo.paragraphs; // 绝不 slice 截断！

      const previewPara = rawParas.find((p) => p.length >= 10) || rawParas[0];
      const firstSnippet = previewPara.slice(0, 18).replace(/[，。：:、；“”"]+/g, "").trim();
      const blockLabel = firstSnippet.length >= 4 ? `给定资料 ${mn} · ${firstSnippet}…` : `给定资料 ${mn}`;

      const blockParas = rawParas.map((text, idxInMat) => {
        pCounter += 1;
        const pId = `p${pCounter}`;
        const pObj = { id: pId, text, keySnippets: [] };
        allParagraphs.push(pObj);
        paraLocationMap.set(pId, { matNum: mn, matLabel: blockLabel, paraIdxInMat: idxInMat + 1 });
        return pObj;
      });

      selectedMaterials.push({
        id: `m${mn}`,
        label: blockLabel,
        paragraphs: blockParas,
      });
    }

    const totalMaterialChars = allParagraphs.reduce((s, p) => s + p.text.length, 0);
    if (selectedMaterials.length !== matNums.length || allParagraphs.length < 2 || totalMaterialChars < 380) {
      continue;
    }

    const citedMaterials = buildCitedMaterialsLabel(matNums, totalMaterials, allParagraphs.length);

    // 提取完整参考答案 + 原卷权威教研解析
    const {
      primaryAnswer,
      referenceAnswer,
      answerNote,
      rawAnalysisText,
      hasAuthoritativeRawAnalysis,
    } = extractAnswerAndAnalysis(detailsPart, questionType);

    if (!primaryAnswer || primaryAnswer.length < 85 || !referenceAnswer || referenceAnswer.length < 85) {
      continue;
    }
    if (questionType === "zuowen" && referenceAnswer.length < 550) {
      continue;
    }

    const rawSegments = parseRubricSegments(primaryAnswer, answerNote, questionType);
    if (rawSegments.length < 4) continue;

    const weights = distributeWeights(rawSegments.length, maxScore);
    const usedParaCounts = new Map();
    let matchScoreSum = 0;

    const rubricPoints = rawSegments.map((seg, idx) => {
      const { sourceParagraphId, sourceQuote, matchScore } = findBestSourceQuote(
        seg.normPhrase,
        seg.title,
        allParagraphs,
        usedParaCounts
      );
      matchScoreSum += matchScore;

      const termsFromAns = extractChineseTerms(`${seg.title} ${seg.normPhrase}`);
      const termsFromQuote = extractChineseTerms(sourceQuote);

      const kwSet = new Set();
      for (const t of termsFromAns) {
        if (t.length >= 2 && t.length <= 7) kwSet.add(t);
        if (kwSet.size >= 5) break;
      }
      for (const t of termsFromQuote) {
        if (kwSet.size >= 6) break;
        if (t.length >= 2 && t.length <= 6) kwSet.add(t);
      }
      const keywords = Array.from(kwSet).slice(0, 6);
      if (keywords.length === 0) keywords.push(seg.title.slice(0, 4));

      const targetPara = allParagraphs.find((p) => p.id === sourceParagraphId);
      if (targetPara && targetPara.text.includes(sourceQuote)) {
        const dup = targetPara.keySnippets.some((ks) => ks.text === sourceQuote);
        if (!dup && targetPara.keySnippets.length < 2) {
          targetPara.keySnippets.push({
            text: sourceQuote,
            type: inferAnnotationType(sourceQuote, questionType),
            normTerm: seg.title,
          });
        }
      }

      return {
        id: `rp-${idx + 1}`,
        title: seg.title,
        normPhrase: seg.normPhrase,
        keywords,
        weight: weights[idx],
        sourceParagraphId,
        sourceQuote,
      };
    });

    // 为尚未带高亮片段的重点段落自动补 1 条精确子串 keySnippet
    for (const para of allParagraphs) {
      if (para.keySnippets.length > 0 || para.text.length < 24) continue;
      const sents = splitSentences(para.text);
      const signalSent = sents.find(
        (s) =>
          s.length >= 18 &&
          s.length <= 95 &&
          /指出|强调|表示|条例|规划|不足|难题|创新|打造|依托|同比|增长|突破|机制|平台|制度/.test(s)
      );
      if (signalSent) {
        const cleanSent = trimStrayLeadingPunct(signalSent, para.text);
        if (cleanSent.length >= 16 && para.text.includes(cleanSent)) {
          const type = inferAnnotationType(cleanSent, questionType);
          const typeLabelMap = {
            authority: "权威定调与政策方向",
            problem: "现实短板与核心痛点",
            cause: "深层症结与制约因素",
            effect: "阶段成效与数据印证",
            action: "关键做法与制度抓手",
          };
          para.keySnippets.push({
            text: cleanSent,
            type,
            normTerm: typeLabelMap[type],
          });
        }
      }
    }

    for (const para of allParagraphs) {
      if (para.keySnippets.length === 0) {
        delete para.keySnippets;
      }
    }

    const title = buildCaseTitle(paper, qNum, prompt, questionType, primaryAnswer, rubricPoints);
    const fullContext = `${prompt}\n${allParagraphs.map((p) => p.text).join("\n")}`;
    const translationPairs = buildTranslationPairs(fullContext, rubricPoints);
    const demoDraft = buildDemoDraft(title, questionType, rubricPoints, wordLimit);
    const essayOutlineGuide =
      questionType === "zuowen"
        ? buildEssayOutlineGuide(primaryAnswer, prompt, rubricPoints, title)
        : undefined;

    const officialAnalysis = buildOfficialAnalysis({
      questionType,
      rawTag,
      wordLimit,
      maxScore,
      citedMaterials,
      requirements,
      rawAnalysisText,
      rubricPoints,
      paraLocationMap,
      translationPairs,
      essayOutlineGuide,
      referenceAnswer,
    });

    const avgMatchScore = matchScoreSum / rubricPoints.length;
    const distinctTraceParas = new Set(rubricPoints.map((rp) => rp.sourceParagraphId)).size;
    // 综合质量评分（优先选取原卷自带权威教研解析 + 完整参考答案 + 高溯源重合度的真题）
    const qualityScore =
      avgMatchScore * 40 +
      Math.min(distinctTraceParas, 5) * 4 +
      (hasAuthoritativeRawAnalysis ? 18 : 0) +
      (referenceAnswer.length >= (questionType === "zuowen" ? 800 : 180) ? 6 : 2) +
      (paper.year - MIN_YEAR) * 0.75 +
      (title.includes("核心实训") ? -5 : 2) +
      (paper.region === "国考" ? 6 : CORE_PROVINCES.includes(paper.region) ? 3 : 0);

    const caseObj = {
      id: `gh-sl-${paper.code}-q${qNum}`,
      title,
      source: `${paper.label} · 第${qNum}题 · GitHub开源(${REPO})`,
      questionType,
      questionTypeLabel: QUESTION_TYPE_LABELS[questionType],
      wordLimit,
      maxScore,
      citedMaterials,
      prompt,
      requirements,
      materials: selectedMaterials,
      rubricPoints,
      officialAnalysis,
      referenceAnswer,
      translationPairs,
      demoDraft,
      ...(essayOutlineGuide ? { essayOutlineGuide } : {}),
      _meta: {
        paperPath: paper.path,
        year: paper.year,
        region: paper.region,
        variant: paper.variant,
        rawTag: rawTag || QUESTION_TYPE_LABELS[questionType],
        qualityScore,
        avgMatchScore,
        distinctTraceParas,
        hasAuthoritativeRawAnalysis,
        materialCount: selectedMaterials.length,
        paragraphCount: allParagraphs.length,
        firstParaFp: allParagraphs[0].text.replace(/[\s\p{P}\p{S}]/gu, "").slice(0, 32),
      },
    };

    cases.push(caseObj);
  }

  return cases;
}

// ==================== 去重、联考识别与多维度均衡精选 ====================

function buildPromptFingerprint(prompt) {
  return prompt
    .replace(/[（(]\s*\d+分\s*[）)]/g, "")
    .replace(/(?:给定资料|给定材料|资料|材料)\s*[1-9一二三四五六七八九十—\-、~～至到]+/g, "")
    .replace(/^[（(]?[一二三四五六\d]+[）)、.．]\s*/, "")
    .replace(/[\s\p{P}\p{S}]/gu, "")
    .slice(0, 42);
}

function deduplicateAndTagJointExams(allCandidates) {
  // 统计同一设问或同材料首段在同年多省联考中出现的省份集合，精准识别多省联考题
  const fpYearRegions = new Map();
  const matYearRegions = new Map();
  for (const c of allCandidates) {
    const fp = buildPromptFingerprint(c.prompt);
    const pKey = `${c._meta.year}::${fp}`;
    if (!fpYearRegions.has(pKey)) fpYearRegions.set(pKey, new Set());
    fpYearRegions.get(pKey).add(c._meta.region);

    const mKey = `${c._meta.year}::${c._meta.firstParaFp}`;
    if (c._meta.firstParaFp.length >= 20) {
      if (!matYearRegions.has(mKey)) matYearRegions.set(mKey, new Set());
      matYearRegions.get(mKey).add(c._meta.region);
    }
  }

  // 按质量 + 地区优先级排序，保留每道去重真题的最优版本
  const sorted = [...allCandidates].sort((a, b) => {
    const aGk = a._meta.region === "国考" ? 1 : 0;
    const bGk = b._meta.region === "国考" ? 1 : 0;
    if (aGk !== bGk) return bGk - aGk;
    if (b._meta.year !== a._meta.year) return b._meta.year - a._meta.year;
    return b._meta.qualityScore - a._meta.qualityScore;
  });

  const seenPromptFp = new Set();
  const seenParaPromptFp = new Set();
  const unique = [];

  for (const c of sorted) {
    const fp = buildPromptFingerprint(c.prompt);
    const paraFp = `${c._meta.firstParaFp}::${c.questionType}::${fp.slice(0, 16)}`;
    if (seenPromptFp.has(fp) || seenParaPromptFp.has(paraFp)) continue;
    seenPromptFp.add(fp);
    seenParaPromptFp.add(paraFp);

    // 若同年同题或同材料在 >= 3 个省份共同出现且非国考，自动标注为“多省联考”便于检索
    const regsPrompt = fpYearRegions.get(`${c._meta.year}::${fp}`);
    const regsMat = matYearRegions.get(`${c._meta.year}::${c._meta.firstParaFp}`);
    const jointCount = Math.max(regsPrompt ? regsPrompt.size : 0, regsMat ? regsMat.size : 0);
    if (c._meta.region !== "国考" && jointCount >= 3) {
      c._meta.isJointExam = true;
      c._meta.jointProvinceCount = jointCount;
      if (!c.source.includes("联考")) {
        c.source = c.source.replace(" · GitHub开源", ` · 多省联考(${jointCount}省同卷) · GitHub开源`);
      }
    }

    unique.push(c);
  }

  return unique;
}

function roundRobinByGroup(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const k = keyFn(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  // 组内按年份倒序 + 质量倒序
  for (const list of map.values()) {
    list.sort((a, b) => {
      if (b._meta.year !== a._meta.year) return b._meta.year - a._meta.year;
      return b._meta.qualityScore - a._meta.qualityScore;
    });
  }
  const queues = Array.from(map.values());
  const out = [];
  let moved = true;
  while (moved) {
    moved = false;
    for (const q of queues) {
      if (q.length > 0) {
        out.push(q.shift());
        moved = true;
      }
    }
  }
  return out;
}

function selectBalancedCases(uniqueCandidates) {
  const byType = { gaikuo: [], duice: [], yingyong: [], zuowen: [] };
  for (const c of uniqueCandidates) {
    if (byType[c.questionType]) {
      byType[c.questionType].push(c);
    }
  }

  const finalCases = [];

  for (const [qType, quota] of Object.entries(TYPE_QUOTAS)) {
    const pool = byType[qType] || [];

    // 1) 拆分为：国考池 / 14大核心省考池 / 其他全国省考与联考池
    const guokaoPool = pool.filter((x) => x._meta.region === "国考");
    const coreProvPool = pool.filter((x) => CORE_PROVINCES.includes(x._meta.region));
    const otherProvPool = pool.filter(
      (x) => x._meta.region !== "国考" && !CORE_PROVINCES.includes(x._meta.region)
    );

    // 国考按 2026..2016 年份轮询，确保 11 年国考(副省/地市/行政执法)全覆盖
    const gkOrdered = roundRobinByGroup(guokaoPool, (x) => String(x._meta.year));
    // 14大核心省按省份轮询（每省内按 2026..2016 年份 + 质量排序），避免单省垄断
    const coreOrdered = roundRobinByGroup(coreProvPool, (x) => x._meta.region);
    // 其余全国省市按省份轮询
    const otherOrdered = roundRobinByGroup(otherProvPool, (x) => x._meta.region);

    // 目标配比：国考 ~38%（尽可能收录全量高质量 2016-2026 国考），14大核心省 ~44%，其余省市 ~18%
    const gkCap = Math.min(gkOrdered.length, Math.round(quota * 0.42));
    const otherCap = Math.min(otherOrdered.length, Math.round(quota * 0.18));
    const coreCap = Math.min(coreOrdered.length, quota - gkCap - otherCap);

    const picked = [
      ...gkOrdered.slice(0, gkCap),
      ...coreOrdered.slice(0, coreCap),
      ...otherOrdered.slice(0, otherCap),
    ];

    // 若某池不足则按 国考 -> 核心省 -> 其他省 顺次补满配额
    const leftovers = [
      ...gkOrdered.slice(gkCap),
      ...coreOrdered.slice(coreCap),
      ...otherOrdered.slice(otherCap),
    ];
    let li = 0;
    while (picked.length < quota && li < leftovers.length) {
      picked.push(leftovers[li++]);
    }

    finalCases.push(...picked);
  }

  // 最终排序：按最新年份优先 -> 国考优先 -> 题型轮替，使前端默认首屏和展开列表直观有序
  const typeOrder = { gaikuo: 0, duice: 1, yingyong: 2, zuowen: 3 };
  finalCases.sort((a, b) => {
    if (b._meta.year !== a._meta.year) return b._meta.year - a._meta.year;
    const aGk = a._meta.region === "国考" ? 0 : CORE_PROVINCES.includes(a._meta.region) ? 1 : 2;
    const bGk = b._meta.region === "国考" ? 0 : CORE_PROVINCES.includes(b._meta.region) ? 1 : 2;
    if (aGk !== bGk) return aGk - bGk;
    if (typeOrder[a.questionType] !== typeOrder[b.questionType]) {
      return typeOrder[a.questionType] - typeOrder[b.questionType];
    }
    return b._meta.qualityScore - a._meta.qualityScore;
  });

  return finalCases;
}

// ==================== 硬校验与 SQLite 幂等入库 ====================

function assertValidShenlunCase(c, idx) {
  const tag = `第 ${idx + 1} 案 (${c?.id ?? "unknown"})`;
  if (!c.id || !c.id.startsWith("gh-sl-")) throw new Error(`${tag}: id 必须以 gh-sl- 开头`);
  if (!["gaikuo", "duice", "yingyong", "zuowen"].includes(c.questionType)) {
    throw new Error(`${tag}: 非法 questionType=${c.questionType}`);
  }
  for (const f of [
    "title",
    "source",
    "questionTypeLabel",
    "citedMaterials",
    "prompt",
    "officialAnalysis",
    "referenceAnswer",
    "demoDraft",
  ]) {
    if (typeof c[f] !== "string" || c[f].trim().length === 0) {
      throw new Error(`${tag}: 字段 ${f} 不能为空`);
    }
  }
  if (c.officialAnalysis.trim().length < 180) {
    throw new Error(`${tag}: officialAnalysis 过短 (${c.officialAnalysis.trim().length} 字)`);
  }
  if (c.referenceAnswer.trim().length < (c.questionType === "zuowen" ? 550 : 85)) {
    throw new Error(`${tag}: referenceAnswer 过短 (${c.referenceAnswer.trim().length} 字)`);
  }
  const dirtyRe = /!\[[^\]]*\]\([^)]+\)|<img\b|<ins>|<\/ins>|<\/details>|粉笔申论页面对本题只提供|没有单独的文字解析/;
  if (dirtyRe.test(c.officialAnalysis)) {
    throw new Error(`${tag}: officialAnalysis 含有未清洗残留标记或推广文本`);
  }
  if (dirtyRe.test(c.referenceAnswer)) {
    throw new Error(`${tag}: referenceAnswer 含有未清洗残留标记或推广文本`);
  }
  if (/(?:【文章分析】|【范文分析】|范文分析[：:]|【标题的优点|参考答案说明[：:]|参考(?:答案|范文)[二2])/.test(c.referenceAnswer)) {
    throw new Error(`${tag}: referenceAnswer 混入了解析或第二套范文段`);
  }

  if (!Number.isFinite(c.wordLimit) || c.wordLimit < 100 || c.wordLimit > 1600) {
    throw new Error(`${tag}: 非法 wordLimit=${c.wordLimit}`);
  }
  if (!Number.isFinite(c.maxScore) || c.maxScore < 10 || c.maxScore > 60) {
    throw new Error(`${tag}: 非法 maxScore=${c.maxScore}`);
  }
  if (!Array.isArray(c.requirements) || c.requirements.length === 0) throw new Error(`${tag}: requirements 不能为空`);
  if (!Array.isArray(c.materials) || c.materials.length === 0) throw new Error(`${tag}: materials 不能为空`);

  // 硬审计：多则材料引用 / 全部给定资料 / 大作文 绝不能只保留 1 则材料！
  const reqJoined = c.requirements.join("\n");
  const explicitPromptNums = parseChineseMaterialNums(c.prompt, 20);
  const requiresMulti =
    c.questionType === "zuowen" ||
    explicitPromptNums.length >= 2 ||
    hasAllMaterialsDirective(c.prompt, reqJoined, c.questionType);

  if (requiresMulti && c.materials.length < 2) {
    throw new Error(`${tag}: 题干引用多则/全卷材料但仅收录 ${c.materials.length} 则 (slCitesMultiButHasOne 违规)`);
  }
  const matIdSet = new Set(c.materials.map((m) => m.id));
  for (const num of explicitPromptNums) {
    if (!matIdSet.has(`m${num}`)) {
      throw new Error(`${tag}: 题干明确引用给定资料 ${num}，但 materials 缺少 m${num}`);
    }
  }

  const paraMap = new Map();
  for (const m of c.materials) {
    if (!m.id || !m.label || !Array.isArray(m.paragraphs) || m.paragraphs.length === 0) {
      throw new Error(`${tag}: 材料块结构非法`);
    }
    for (const p of m.paragraphs) {
      if (!p.id || !p.text || hasImageSyntax(p.text)) {
        throw new Error(`${tag}: 段落 ${p.id} 为空或含图片标记`);
      }
      if (paraMap.has(p.id)) {
        throw new Error(`${tag}: 检测到重复段落 ID ${p.id}`);
      }
      paraMap.set(p.id, p.text);
      if (p.keySnippets) {
        for (const ks of p.keySnippets) {
          if (!p.text.includes(ks.text)) {
            throw new Error(`${tag}: keySnippet 未精确命中段落 ${p.id}`);
          }
        }
      }
    }
  }
  if (paraMap.size < 2) {
    throw new Error(`${tag}: 材料段落总数不足 (${paraMap.size})`);
  }

  if (!Array.isArray(c.rubricPoints) || c.rubricPoints.length < 4 || c.rubricPoints.length > 6) {
    throw new Error(`${tag}: rubricPoints 须为 4~6 个，实际=${c.rubricPoints?.length}`);
  }
  for (const rp of c.rubricPoints) {
    if (!paraMap.has(rp.sourceParagraphId)) {
      throw new Error(`${tag}: rubricPoint ${rp.id} 溯源段落 ${rp.sourceParagraphId} 不存在`);
    }
    if (!rp.sourceQuote || !paraMap.get(rp.sourceParagraphId).includes(rp.sourceQuote)) {
      throw new Error(`${tag}: rubricPoint ${rp.id} sourceQuote 不是段落精确子串`);
    }
    if (!Array.isArray(rp.keywords) || rp.keywords.length === 0) {
      throw new Error(`${tag}: rubricPoint ${rp.id} keywords 不能为空`);
    }
  }

  if (!Array.isArray(c.translationPairs) || c.translationPairs.length < 3) {
    throw new Error(`${tag}: translationPairs 须至少 3 对`);
  }
  if (c.questionType === "zuowen") {
    if (
      !c.essayOutlineGuide?.coreThesis ||
      !Array.isArray(c.essayOutlineGuide.subTheses) ||
      c.essayOutlineGuide.subTheses.length < 2
    ) {
      throw new Error(`${tag}: 大作文缺少完整 essayOutlineGuide`);
    }
  }
}

async function importToSqlite(cases) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 30000;
    CREATE TABLE IF NOT EXISTS custom_shenlun_cases (
      id TEXT PRIMARY KEY,
      question_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const baseMs = Date.now();
  const maxRetries = 10;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("DELETE FROM custom_shenlun_cases WHERE id LIKE 'gh-sl-%'").run();
        const stmt = db.prepare(
          "INSERT OR REPLACE INTO custom_shenlun_cases (id, question_type, payload, created_at) VALUES (?, ?, ?, ?)"
        );
        cases.forEach((c, idx) => {
          // 按精选排序递减 1 秒，确保前端 ORDER BY created_at DESC 稳定呈现最新国省考真题
          const ts = new Date(baseMs - idx * 1000).toISOString();
          stmt.run(c.id, c.questionType, JSON.stringify(c), ts);
        });
        db.exec("COMMIT");
        lastErr = null;
        break;
      } catch (innerErr) {
        try {
          db.exec("ROLLBACK");
        } catch {
          // ignore
        }
        throw innerErr;
      }
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      const isBusy = /SQLITE_BUSY|database is locked|locked|busy/i.test(msg);
      if (isBusy && attempt < maxRetries) {
        const waitMs = 600 * attempt + Math.floor(Math.random() * 400);
        console.warn(`[WARN] SQLite 锁竞争，第 ${attempt}/${maxRetries} 次重试（等待 ${waitMs}ms）...`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      db.close();
      throw err;
    }
  }

  if (lastErr) {
    db.close();
    throw lastErr;
  }

  const totalRow = db.prepare("SELECT COUNT(*) as c FROM custom_shenlun_cases").get();
  const ghRow = db.prepare("SELECT COUNT(*) as c FROM custom_shenlun_cases WHERE id LIKE 'gh-sl-%'").get();
  const byType = db
    .prepare(
      "SELECT question_type, COUNT(*) as c FROM custom_shenlun_cases WHERE id LIKE 'gh-sl-%' GROUP BY question_type ORDER BY question_type"
    )
    .all();
  db.close();

  return {
    totalInDb: Number(totalRow.c),
    githubImportedInDb: Number(ghRow.c),
    byTypeInDb: Object.fromEntries(byType.map((r) => [r.question_type, Number(r.c)])),
  };
}

// ==================== 主流程 ====================

function parseLocalRepoArg() {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--local-repo" && args[i + 1]) {
      return path.resolve(args[i + 1]);
    }
    if (args[i].startsWith("--local-repo=")) {
      return path.resolve(args[i].slice("--local-repo=".length));
    }
  }
  if (fs.existsSync(DEFAULT_LOCAL_REPO)) {
    return DEFAULT_LOCAL_REPO;
  }
  return null;
}

async function fetchAllShenlun() {
  const localRepoDir = parseLocalRepoArg();
  const scannedPapers = [];
  const allCandidates = [];

  if (localRepoDir && fs.existsSync(localRepoDir)) {
    const papers = discoverLocalPapers(localRepoDir);
    console.log(
      `==> 本地仓库模式：正在全量扫描 ${localRepoDir} 中的 ${papers.length} 份 ${MIN_YEAR}–${MAX_YEAR} 国省考申论真题卷...`
    );
    for (const paper of papers) {
      const md = fs.readFileSync(paper.fullPath, "utf8");
      scannedPapers.push(paper.path);
      const parsed = parseShenlunPaper(md, paper);
      allCandidates.push(...parsed);
    }
    console.log(
      `    ✓ 已扫描 ${scannedPapers.length} 份试卷，解析出 ${allCandidates.length} 道合格候选申论真题`
    );
  } else {
    const papers = await discoverRemotePapers();
    console.log(`==> 远端模式：正在从 GitHub (${REPO}) 抓取 ${papers.length} 份 ${MIN_YEAR}–${MAX_YEAR} 申论真题卷...`);
    await mapConcurrent(papers, 8, async (paper) => {
      const url = rawUrl(paper.path);
      const md = await fetchTextWithRetry(url);
      if (!md) return;
      scannedPapers.push(paper.path);
      const parsed = parseShenlunPaper(md, paper);
      allCandidates.push(...parsed);
    });
    console.log(
      `    ✓ 已抓取 ${scannedPapers.length} 份试卷，解析出 ${allCandidates.length} 道合格候选申论真题`
    );
  }

  const uniqueCandidates = deduplicateAndTagJointExams(allCandidates);
  console.log(`    ✓ 跨省去重与联考识别后剩余 ${uniqueCandidates.length} 道独立历年真题`);

  const selected = selectBalancedCases(uniqueCandidates);

  const byType = { gaikuo: 0, duice: 0, yingyong: 0, zuowen: 0 };
  const byRegion = {};
  const byYear = {};
  const usedPapersSet = new Set();
  let jointExamCount = 0;
  let authoritativeRawAnalysisCount = 0;
  let multiMaterialCaseCount = 0;
  let totalMaterialBlocks = 0;
  let totalParagraphBlocks = 0;
  const cleanCases = [];

  for (const c of selected) {
    byType[c.questionType] += 1;
    byRegion[c._meta.region] = (byRegion[c._meta.region] || 0) + 1;
    byYear[String(c._meta.year)] = (byYear[String(c._meta.year)] || 0) + 1;
    usedPapersSet.add(c._meta.paperPath);
    if (c._meta.isJointExam) jointExamCount += 1;
    if (c._meta.hasAuthoritativeRawAnalysis) authoritativeRawAnalysisCount += 1;
    if (c.materials.length >= 2) multiMaterialCaseCount += 1;
    totalMaterialBlocks += c.materials.length;
    totalParagraphBlocks += c._meta.paragraphCount || c.materials.reduce((s, m) => s + m.paragraphs.length, 0);
    const { _meta, ...clean } = c;
    cleanCases.push(clean);
  }

  const sortedByRegion = Object.fromEntries(
    Object.entries(byRegion).sort((a, b) => b[1] - a[1])
  );
  const sortedByYear = Object.fromEntries(
    Object.entries(byYear).sort((a, b) => Number(a[0]) - Number(b[0]))
  );

  const sourcesMeta = {
    generatedAt: new Date().toISOString(),
    totalCases: cleanCases.length,
    rawParsedCandidates: allCandidates.length,
    uniqueParsedCandidates: uniqueCandidates.length,
    jointExamTaggedCount: jointExamCount,
    authoritativeRawAnalysisCount,
    multiMaterialCaseCount,
    totalMaterialBlocks,
    totalParagraphBlocks,
    questionTypeDistribution: byType,
    regionCount: Object.keys(sortedByRegion).length,
    regionDistribution: sortedByRegion,
    yearRange: `${MIN_YEAR}-${MAX_YEAR}`,
    yearDistribution: sortedByYear,
    repository: {
      repo: REPO,
      url: REPO_URL,
      branch: BRANCH,
      license: "Non-Commercial Study & Research Only (see README.md)",
      licenseNotes: "仅限个人学习与研究使用，不得用于商业用途；试题著作权归原权利人所有。",
      scannedPaperCount: scannedPapers.length,
      usedPaperCount: usedPapersSet.size,
      usedPapers: Array.from(usedPapersSet).sort(),
    },
    qualityChecks: [
      `100% 源自真实 ${MIN_YEAR}–${MAX_YEAR} 国考(副省级/地市级/行政执法)与全国多省省考/联考申论真题卷`,
      "100% 完整引用材料零截断：单则/多则/全部给定资料与大作文全部原卷自然段一字不漏，slCitesMultiButHasOne = 0",
      "100% 配备深度审题解析 (officialAnalysis) 与完整高分参考答案 (referenceAnswer)，含原卷权威参考答案说明与大作文逐段文章精批",
      "每案 4~6 个可溯源 rubricPoints，100% 通过 sourceParagraphId 存在且 sourceQuote 精确子串校验 (traceErrors = 0)",
      "所有大作文(zuowen)均附 coreThesis + subTheses + antiOffTopicTraps 立意导航；每案配套专题化 translationPairs 与 demoDraft",
    ],
  };

  if (!fs.existsSync(OPEN_BANK_DIR)) {
    fs.mkdirSync(OPEN_BANK_DIR, { recursive: true });
  }
  fs.writeFileSync(CASES_JSON_PATH, JSON.stringify(cleanCases, null, 2), "utf8");
  fs.writeFileSync(SOURCES_JSON_PATH, JSON.stringify(sourcesMeta, null, 2), "utf8");

  return { cases: cleanCases, metadata: sourcesMeta };
}

async function main() {
  const fromJson = process.argv.includes("--from-json");
  let cases;
  let metadata = null;

  if (fromJson) {
    if (!fs.existsSync(CASES_JSON_PATH)) {
      throw new Error(`找不到离线申论真题库文件：${CASES_JSON_PATH}`);
    }
    cases = JSON.parse(fs.readFileSync(CASES_JSON_PATH, "utf8"));
    console.log(`==> 离线模式：已读取 ${cases.length} 道标准化申论真题`);
  } else {
    const res = await fetchAllShenlun();
    cases = res.cases;
    metadata = res.metadata;
  }

  const seenIds = new Set();
  cases.forEach((c, idx) => {
    assertValidShenlunCase(c, idx);
    if (seenIds.has(c.id)) throw new Error(`检测到重复申论 ID: ${c.id}`);
    seenIds.add(c.id);
  });

  console.log(`\n==> 正在幂等导入 ${cases.length} 道历年真实申论真题至 SQLite (${DB_PATH})...`);
  const dbReport = await importToSqlite(cases);

  console.log("\n✅ 申论真题库导入完成！");
  console.log(`   - 标准化真题 JSON: ${CASES_JSON_PATH}`);
  console.log(`   - 来源元数据 JSON: ${SOURCES_JSON_PATH}`);
  console.log(`   - SQLite 数据库:   ${DB_PATH}`);
  console.log(
    `   - 本次写入申论题:  ${dbReport.githubImportedInDb} 道 (custom_shenlun_cases 总计 ${dbReport.totalInDb} 道)`
  );
  console.log("   - 四大题型分布:    ", JSON.stringify(dbReport.byTypeInDb));
  if (metadata) {
    console.log(`   - 地区覆盖 (${metadata.regionCount}省/国考):`, JSON.stringify(metadata.regionDistribution));
    console.log("   - 年份覆盖分布:    ", JSON.stringify(metadata.yearDistribution));
    console.log(`   - 多省联考标注:    ${metadata.jointExamTaggedCount} 道`);
  }
}

main().catch((err) => {
  console.error("❌ 申论真题导入脚本执行失败:", err);
  process.exit(1);
});
