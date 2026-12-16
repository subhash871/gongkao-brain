#!/usr/bin/env node
/**
 * 考公智脑 · 超巨量历年国考 + 全国31省市省考行测真题全量清洗入库脚本
 *
 * 零外部依赖：仅使用 Node.js 内置模块（node:fs / node:path / node:sqlite / node:child_process / node:crypto）。
 *
 * 真实公开 GitHub 开源数据源：
 *   1. jangviktor-web/GongkaoNaoku  (Apache-2.0)
 *      - 2016–2026 全国历年国考 + 31省市省考/选调生行测真题 SQLite 库（含蒸馏库母题抽象/推理链/最快解法/易错点）
 *   2. ProfessorZhi/gwy-zhenti      (Non-Commercial Study & Research Only)
 *      - 2008–2026 国考 + 全国31省市省考 735 份行测真题 Markdown 全库（补齐海量纯文本数量关系、资料分析及多省历年全卷）
 *
 * 用法：
 *   node scripts/import-mega-bank.mjs              # 自动克隆(如不存在)、清洗去重、入库 SQLite、生成清单并清理临时目录
 *   node scripts/import-mega-bank.mjs --keep-tmp   # 保留临时克隆目录以便调试
 *   node scripts/import-mega-bank.mjs --reuse-for-papers  # 保留原卷仓库，供 build-complete-papers.mjs 复用和清理
 *   node scripts/import-mega-bank.mjs --min-year 2008  # 指定最早年份（默认 2008 全量）
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { ensureGongkaoNaoku, ensureGwyZhenti } from "./_repo-fetch.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const OPEN_BANK_DIR = process.env.GONGKAO_OPEN_BANK_DIR?.trim()
  ? path.resolve(process.env.GONGKAO_OPEN_BANK_DIR.trim())
  : path.join(DATA_DIR, "open-bank");
const DB_PATH = process.env.GONGKAO_DB_PATH?.trim()
  ? path.resolve(process.env.GONGKAO_DB_PATH.trim())
  : path.join(DATA_DIR, "gongkao-brain.db");
const TMP_BASE_DIR = process.env.GONGKAO_TMP_DIR?.trim()
  ? path.resolve(process.env.GONGKAO_TMP_DIR.trim())
  : OPEN_BANK_DIR;
const MANIFEST_PATH = path.join(path.dirname(DB_PATH), "mega-bank-manifest.json");

const TMP_NAOKU_DIR = path.join(TMP_BASE_DIR, "_tmp_naoku");
// 连续构建原卷时，第二个脚本会复用并清理同一份源码。
const reuseForPapers = process.argv.includes("--reuse-for-papers");
const TMP_PZ_DIR = reuseForPapers
  ? path.join(TMP_BASE_DIR, "_tmp_complete_papers", "gwy-zhenti")
  : path.join(TMP_BASE_DIR, "_tmp_pz");

const OPTION_KEYS = ["A", "B", "C", "D"];
const VALID_MODULES = ["zhengzhi", "changshi", "yanyu", "shuliang", "panduan", "ziliao"];

// 与 src/lib/db.ts 的 extractQuestionMeta 保持 100% 一致的省份识别顺序
const PROV_LIST = [
  "国考", "国家公务员", "北京", "上海", "天津", "重庆",
  "江苏", "浙江", "广东", "深圳", "山东", "河南", "四川",
  "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
  "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州",
  "广西", "海南", "内蒙古", "新疆", "宁夏", "青海", "西藏", "联考", "选调",
];

// 联考多省同题去重时，优先保留权威卷/大省卷的归属顺序
const PROVINCE_PRIORITY = [
  "国考", "浙江", "江苏", "广东", "山东", "北京", "上海", "四川", "深圳",
  "河南", "湖北", "湖南", "安徽", "辽宁", "河北", "陕西", "福建", "江西",
  "云南", "重庆", "广西", "贵州", "黑龙江", "吉林", "山西", "天津",
  "内蒙古", "甘肃", "新疆", "青海", "宁夏", "海南", "西藏", "联考", "选调",
];

const REPO_LICENSES = [
  {
    repo: "jangviktor-web/GongkaoNaoku",
    url: "https://github.com/jangviktor-web/GongkaoNaoku",
    license: "Apache-2.0",
    notes: "开源考公脑库分片 SQLite 全库（含蒸馏库母题抽象、推理链、最快解法、易错点及人工核验数据），遵循 Apache-2.0 协议。",
  },
  {
    repo: "ProfessorZhi/gwy-zhenti",
    url: "https://github.com/ProfessorZhi/gwy-zhenti",
    license: "Non-Commercial Study & Research Only",
    notes: "2008–2026 国考与全国31省市省考行测真题 Markdown 全库，仅限个人学习与研究使用，不得用于商业用途。",
  },
];

// ==================== 文本清洗与视觉依赖过滤 ====================

const IMAGE_SYNTAX_RE =
  /!\[[^\]]*\]\([^)]+\)|!\[\[[^\]]+\]\]|<img\b|\/90-图片\/|图片\/assets-|formula-[0-9a-f]+\.(?:webp|png|jpg|jpeg|gif)/i;

function hasImageSyntax(text) {
  if (!text) return false;
  return IMAGE_SYNTAX_RE.test(text);
}

const VISUAL_DEPENDENCY_RE =
  /从所给的?四个选项中.{0,8}填入问号处|外表面展开图|多面体|三视图|正视图|俯视图|左视图|主视图|立体图形|平面拼合|六面体|纸盒|折叠而成|左图为|右图为|下图为|如图所示|如下表所示|以下柱状图|以下折线图|以下饼状图|下列饼状图|下列柱状图|下列折线图|统计图可知|统计图可得|定位统计图|定位统计表|定位表格|根据统计图|根据图表|见下图|见右图|见左图|图\s*[12①②]\s*中|图[①②③④⑤⑥]|图形推理|下图中|左图中|右图中|把下面的六个图形分为两类|从四个图中选出唯一的一项|左边给定的是/;

function hasVisualDependency(text) {
  if (!text) return false;
  return VISUAL_DEPENDENCY_RE.test(text);
}

function cleanText(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/\r\n/g, "\n")
    // 1. 空白下划线标签 -> 统一填空横线
    .replace(/<ins[^>]*>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/ins>/gi, "______")
    .replace(/<u[^>]*>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/u>/gi, "______")
    // 2. 非空白下划线词（如 <u>端正</u>）保留语义标记，避免失去画线词信息
    .replace(/<u[^>]*>([^<]{1,24})<\/u>/gi, "「$1」")
    .replace(/(?:&nbsp;){4,}/gi, "______")
    .replace(/\u00a0{4,}/g, "______")
    // 3. 段落/换行 HTML 标签
    .replace(/<\/p>\s*<p(?:\s+[^>]*)?>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:p|div|span|strong|b|em|i|u|ins|sup|sub|font|label|section)(?:\s+[^>]*)?>/gi, "")
    // 4. 修正源库公式偶发 OCR 符号
    .replace(/（π_1）/g, "（r1）")
    .replace(/（π_2）/g, "（r2）")
    .replace(/（7年间）/g, "（r间）")
    // 5. HTML 实体反转义
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ldquo;/gi, "“")
    .replace(/&rdquo;/gi, "”")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rsquo;/gi, "’")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "…")
    // 6. Markdown 转义符与连续下划线规整
    .replace(/\\([~*_`[\]()#+-])/g, "$1")
    .replace(/_{4,}|＿{3,}/g, "______")
    .replace(/\s*✅\s*/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/^[ \t\u3000]+/gm, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripOptionText(raw) {
  return cleanText(raw)
    .replace(/^[A-D]\s*[.、．:：]\s*/i, "")
    .replace(/\n+/g, " ")
    .trim();
}

function makeFingerprint(stem, options) {
  const normStem = stem
    .replace(/[\s\p{P}\p{S}]/gu, "")
    .slice(0, 72)
    .toLowerCase();
  const normOpts = options
    .map((o) => o.text.replace(/[\s\p{P}\p{S}]/gu, "").slice(0, 18).toLowerCase())
    .sort()
    .join("|");
  return `${normStem}::${normOpts}`;
}

function parseFrontmatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([^:]+):\s*(.*)$/);
    if (!kv) continue;
    meta[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return meta;
}

// ==================== 省份 & 试卷名规范化（双源无缝拼卷） ====================

function detectProvince(rawPaper, regionHint = "") {
  const hay1 = String(rawPaper || "");
  const hay2 = String(regionHint || "");
  for (const hay of [hay1, hay2]) {
    if (!hay) continue;
    if (/国考|国家公务员|中央机关/.test(hay)) return "国考";
    if (hay.includes("广州")) return "广东";
    if (hay.includes("新疆兵团") || hay.includes("生产建设兵团")) return "新疆";
    for (const p of PROV_LIST) {
      if (p === "国家公务员" || p === "选调" || p === "联考") continue;
      if (hay.includes(p)) return p;
    }
  }
  const combined = `${hay1} ${hay2}`;
  if (combined.includes("联考")) return "联考";
  if (combined.includes("选调")) return "选调";
  return "综合/其他";
}

function detectPaperVariant(rawPaper, fileHint = "") {
  const text = `${rawPaper || ""} ${fileHint || ""}`;
  const tags = [];

  if (/广州/.test(text)) tags.push("广州");
  if (/新疆兵团|生产建设兵团/.test(text)) tags.push("兵团");
  if (/滨海新区/.test(text)) tags.push("滨海新区");

  if (/副省级|省级以上|副省/.test(text)) tags.push("副省级");
  else if (/地市级|市地级|市\(地\)级|市（地）级/.test(text)) tags.push("地市级");
  else if (/行政执法/.test(text)) tags.push("行政执法");

  if (/选调/.test(text)) {
    if (/思维能力/.test(text)) tags.push("选调生-思维能力");
    else if (/综合行政能力/.test(text)) tags.push("选调生-综合行政能力");
    else tags.push("选调生");
  }

  if (/[（(]?\s*A\s*[类卷]\s*[）)]?|行测-A类/i.test(text)) tags.push("A类");
  else if (/[（(]?\s*B\s*[类卷]\s*[）)]?|行测-B类/i.test(text)) tags.push("B类");
  else if (/[（(]?\s*C\s*[类卷]\s*[）)]?|行测-C类/i.test(text)) tags.push("C类");
  else if (/甲级/.test(text)) tags.push("甲级");
  else if (/乙级/.test(text)) tags.push("乙级");
  else if (/丙级/.test(text)) tags.push("丙级");

  if (/县级[、+及和]乡镇|县乡卷/.test(text)) tags.push("县乡卷");
  else if (/县级以上|区级及以上/.test(text)) tags.push("县级以上");
  else if (/县级/.test(text)) tags.push("县级卷");
  else if (/乡镇/.test(text)) tags.push("乡镇卷");
  else if (/省直/.test(text)) tags.push("省直");

  if (/公检法/.test(text)) tags.push("公检法");
  else if (/法检|法院、检察院/.test(text)) tags.push("法检");
  else if (/政法干警/.test(text)) tags.push("政法干警");
  else if (/公安/.test(text)) tags.push("公安");

  if (/下半年/.test(text)) tags.push("下半年");
  else if (/上半年/.test(text)) tags.push("上半年");
  else if (/春季/.test(text)) tags.push("春季");
  else if (/秋季/.test(text)) tags.push("秋季");

  const dateMatch = text.match(/(\d{1,2}月\d{1,2}日)/);
  if (dateMatch && /广州/.test(text)) tags.push(dateMatch[1]);
  if (/单考区/.test(text)) tags.push("单考区");

  // 去重并避免出现 ·（因为 db.ts extractQuestionMeta 按 · 切分 paperName）
  const uniq = Array.from(new Set(tags));
  return uniq.join("-").replace(/·/g, "-");
}

function canonicalizePaperName(rawPaper, regionHint = "", yearHint = "", fileHint = "") {
  const yearMatch =
    String(rawPaper || "").match(/(20[0-2]\d)/) ||
    String(yearHint || "").match(/(20[0-2]\d)/) ||
    String(fileHint || "").match(/(20[0-2]\d)/);
  const year = yearMatch ? Number(yearMatch[1]) : 0;
  const province = detectProvince(rawPaper, regionHint);
  const variant = detectPaperVariant(rawPaper, fileHint);

  let base;
  if (province === "国考") {
    base = `${year ? `${year}年` : ""}国考《行测》`;
  } else if (province === "深圳") {
    base = `${year ? `${year}年` : ""}深圳市考《行测》`;
  } else if (province === "联考") {
    base = `${year ? `${year}年` : ""}多省联考《行测》`;
  } else if (province === "选调") {
    base = `${year ? `${year}年` : ""}选调生《行测》`;
  } else if (province === "综合/其他") {
    base = `${year ? `${year}年` : ""}公考《行测》`;
  } else {
    base = `${year ? `${year}年` : ""}${province}省考《行测》`;
  }

  const paperName = (variant ? `${base}（${variant}）` : base).replace(/·/g, "-").slice(0, 80);
  return { paperName, province, examYear: year };
}

// 与 src/lib/db.ts 的 extractQuestionMeta 完全一致
function extractQuestionMeta(q) {
  const src = String(q.source ?? "");
  const yearMatch = src.match(/(20[0-2]\d)/);
  const examYear = yearMatch ? Number(yearMatch[1]) : 0;

  let province = "综合/其他";
  for (const p of PROV_LIST) {
    if (src.includes(p)) {
      province = p === "国家公务员" ? "国考" : p;
      break;
    }
  }

  const isMock = /模拟|预测|模考|冲刺卷|密卷/.test(src) ? 1 : 0;
  const paperName = src.split("·")[0]?.trim().slice(0, 80) || src.slice(0, 80);
  const searchText = [
    q.subType,
    q.source,
    q.stem,
    q.analysis?.trigger5s ?? "",
    ...(q.analysis?.triggerKeywords ?? []),
  ]
    .join(" ")
    .toLowerCase()
    .slice(0, 600);

  return {
    subType: String(q.subType ?? "").slice(0, 60),
    province,
    examYear,
    paperName,
    source: src.slice(0, 120),
    isMock,
    searchText,
  };
}

// ==================== 模块、题型分类与结构化解析 ====================

function mapModuleName(name) {
  if (!name) return null;
  if (name.includes("政治理论")) return "zhengzhi";
  if (name.includes("常识")) return "changshi";
  if (name.includes("言语")) return "yanyu";
  if (name.includes("数量")) return "shuliang";
  if (name.includes("判断")) return "panduan";
  if (name.includes("资料")) return "ziliao";
  return null;
}

function optionsLookLikeWords(stem) {
  return /填入画横线部分最恰当|依次填入/.test(stem) && stem.includes("______");
}

function classifySubType(module, rawTag, stem, explanation) {
  const tag = `${rawTag || ""}`;
  const full = `${tag} ${stem} ${explanation.slice(0, 260)}`;

  if (module === "zhengzhi") {
    if (/唯物辩证|唯物论|辩证法|认识论|历史唯物|马克思主义哲学|矛盾的普遍性|矛盾的特殊性|量变与质变|真理尺度|价值尺度|辩证否定|扬弃|主次矛盾|感性认识|理性认识/.test(full))
      return "马哲原理";
    if (/政治经济学|商品的价值量|剩余价值|社会必要劳动时间|具体劳动|抽象劳动|价值尺度职能|马克思主义政治经济/.test(full))
      return "政治经济学";
    if (/党史|党建|自我革命|党的纪律|巡视|党章|延安|遵义|中央八项规定|全面从严治党/.test(full))
      return "党建与党史";
    if (/新质生产力|高质量发展|财政政策|货币政策|宏观调控|金融|扩大内需|统一大市场|三农|农业强国|共同富裕|实体经济/.test(full))
      return "政策与经济理论";
    return "政治理论";
  }

  if (module === "changshi") {
    if (/行政处罚|行政复议|行政许可|行政强制|行政诉讼|公务员法|依法行政/.test(full)) return "行政法";
    if (/宪法|民法典|刑法|立法法|法律|违法|罪|权利|合同|继承|仲裁/.test(full)) return "法律常识";
    if (/航天|卫星|芯片|量子|基因|生物|物理|化学|医学|人工智能|科技|核能|能源|材料|大气/.test(full))
      return "科技常识";
    if (/诗|词|朝|汉|唐|宋|明|清|先秦|文物|典籍|书法|戏曲|非遗|历史|文化|民俗/.test(full)) return "人文历史";
    if (/地理|气候|河流|山脉|节气|洋流|高原|盆地|土壤|生态|自然资源/.test(full)) return "地理国情";
    if (/GDP|CPI|PPI|汇率|通胀|利率|财政|税收|市场|经济常识|消费/.test(full)) return "经济常识";
    return "综合常识";
  }

  if (module === "yanyu") {
    if (/排序|重新排列|语序/.test(stem) || /语句排序/.test(tag)) return "语句排序";
    if (/语病|病句|歧义|错别字/.test(stem) || /病句|歧义/.test(tag)) return "语病与修辞";
    if (/最适合填入|填入画横线|填入文中|填入划横线/.test(stem)) {
      if (stem.includes("依次填入") || /成语|实词|逻辑填空|选词填空/.test(tag) || optionsLookLikeWords(stem)) {
        return "逻辑填空";
      }
      return "语句填空";
    }
    if (/接下来最可能|最可能讲述|下文/.test(stem) || /接语/.test(tag)) return "接语选择";
    if (/标题/.test(stem) || /标题/.test(tag)) return "标题填入";
    if (/相符|不相符|正确|不正确|没有提及|未提及|推断|符合文意|不符合文意/.test(stem) || /细节/.test(tag))
      return "细节判断";
    if (/意在|旨在|启示|告诉我们|主要想说/.test(stem) || /意图/.test(tag)) return "意图判断";
    if (/篇章阅读/.test(tag)) return "篇章阅读";
    return "中心理解";
  }

  if (module === "shuliang") {
    if (/数字推理|数列/.test(tag) || /^[\d\s,，、./\-+()（）]+$/.test(stem.replace(/[？?：:()（）空缺填入下面数列中]/g, "").trim()))
      return "数字推理";
    if (/和差倍比/.test(tag)) return "和差倍比";
    if (/工程/.test(tag)) return "工程问题";
    if (/行程|相遇|追及|流水/.test(tag)) return "行程问题";
    if (/经济利润/.test(tag)) return "经济利润";
    if (/排列组合/.test(tag)) return "排列组合";
    if (/概率/.test(tag)) return "概率问题";
    if (/几何/.test(tag)) return "几何问题";
    if (/容斥/.test(tag)) return "容斥问题";
    if (/最值|数列构造|抽屉/.test(tag)) return "最值构造";
    if (/年龄|日期|星期/.test(tag)) return "日期年龄";

    if (/工程|施工|合作完成|单独完成|工作效率/.test(full)) return "工程问题";
    if (/速度|路程|相遇|追及|环形跑道|顺水|逆水|行程/.test(full)) return "行程问题";
    if (/利润|售价|成本|折扣|盈利|亏损|打折|涨价|降价|进价/.test(full)) return "经济利润";
    if (/排列|组合|多少种|排法|相邻|不相邻|选出|分配方案/.test(full)) return "排列组合";
    if (/概率|随机|抽奖|战胜|至少有一次/.test(full)) return "概率问题";
    if (/几何|周长|体积|表面积|半径|直径|三角形|正方形|长方形|矩形|圆柱|圆锥|正方体|长方体/.test(full))
      return "几何问题";
    if (/容斥|都参与|都不参与|至少参加|交集/.test(full)) return "容斥问题";
    if (/至少|至多|最多|最少|最值|数列构造|抽屉/.test(full)) return "最值构造";
    if (/星期|日期|年龄/.test(full)) return "日期年龄";
    if (/和差倍比|倍数|方程|公顷|人数/.test(full)) return "和差倍比";
    return "数学运算";
  }

  if (module === "panduan") {
    if (/定义判断|单定义|多定义/.test(tag) || /根据上述定义/.test(stem)) return "定义判断";
    if (/类比推理|语义关系|逻辑关系|语法关系|对应关系/.test(tag) || /^[^。？！\n]{2,22}[：:][^。？！\n]{2,22}$/.test(stem.trim()))
      return "类比推理";
    if (/削弱|质疑|反驳/.test(stem) || /削弱/.test(tag)) return "削弱论证";
    if (/加强|支持|前提|假设/.test(stem) || /加强/.test(tag)) return "加强论证";
    if (/字符位置|符号串|位置规律/.test(tag)) return "符号规律";
    if (/翻译推理|逆否|推出|由此可以推出|不能推出/.test(full)) return "翻译推理";
    if (/分析推理|一拖五|排列组合/.test(tag)) return "分析推理";
    return "逻辑推理";
  }

  if (module === "ziliao") {
    if (/两期比重|比重差|比重比上年|比重较上年|百分点/.test(full) && /比重|占比/.test(full)) return "两期比重";
    if (/基期比重/.test(full)) return "基期比重";
    if (/现期比重|占.*比重|占比/.test(full)) return "现期比重";
    if (/混合增长率|混合增速/.test(full)) return "混合增长率";
    if (/间隔增长率|隔年.*增长率|间隔基期/.test(full)) return "间隔增长率";
    if (/平均数|月均|日均|人均|每手|每件|户均/.test(full)) return "平均数计算";
    if (/增长量|同比增量|同比增加.*(万|亿|吨|元|件)/.test(full)) return "增长量计算";
    if (/基期量|基期计算|基期和差/.test(full)) return "基期量计算";
    if (/增长率|同比增速|增幅|降幅/.test(full)) return "增长率计算";
    if (/倍数|比值/.test(full)) return "倍数与比值";
    return "综合分析";
  }

  return "综合专项";
}

function refineYanyuSubType(subType, options) {
  if (subType === "语句填空" && options.every((o) => o.text.length <= 14 && !/[，。；？！]/.test(o.text))) {
    return "逻辑填空";
  }
  return subType;
}

function estimateStandardTime(module, subType) {
  const map = {
    zhengzhi: 40,
    changshi: 35,
    yanyu: subType === "逻辑填空" ? 45 : subType === "语句排序" ? 60 : 55,
    shuliang: subType === "数字推理" ? 50 : 75,
    panduan: subType === "类比推理" ? 40 : subType === "定义判断" ? 55 : 60,
    ziliao: 70,
  };
  return map[module] ?? 55;
}

function estimateDifficulty(module, subType, stem, explanation) {
  if (module === "shuliang") {
    if (/排列组合|概率|几何|最值/.test(subType)) return 4;
    return 3;
  }
  if (module === "ziliao") {
    if (/两期比重|间隔增长率|混合增长率|综合分析/.test(subType)) return 4;
    return 3;
  }
  if (module === "panduan") {
    if (/削弱论证|加强论证|翻译推理|分析推理/.test(subType)) return 4;
    if (/类比推理/.test(subType)) return 2;
    return 3;
  }
  if (stem.length > 260 || explanation.length > 750) return 4;
  if (module === "changshi" && stem.length < 100) return 2;
  return 3;
}

function isSelectFalseStem(stem) {
  return /不正确|不准确|不属于|不符合|错误的是|有误的是|未提及|没有提及|不能推出|最不能/.test(stem);
}

function extractTriggerKeywords(module, subType, rawTag, stem, explanation, featureStr = "") {
  const kws = new Set();
  if (featureStr) {
    for (const part of featureStr.split(/[、,，;；/]+/)) {
      const p = part.trim().replace(/^['"“”『』]|['"“”『』]$/g, "");
      if (p.length >= 2 && p.length <= 16) kws.add(p);
      if (kws.size >= 4) break;
    }
  }
  kws.add(subType);

  if (isSelectFalseStem(stem)) {
    const m = stem.match(/不正确|不准确|不属于|不符合|错误的是|有误的是|未提及|没有提及|不能推出|最不能/);
    if (m) kws.add(`选非:${m[0]}`);
  }

  if (rawTag && kws.size < 5) {
    for (const part of rawTag.split(/[、,，/—\-·\s（）()]+/)) {
      const p = part.trim();
      if (p.length >= 2 && p.length <= 14 && !/^\d+$/.test(p) && p !== "其他句式" && p !== "其他建设") {
        kws.add(p);
      }
      if (kws.size >= 4) break;
    }
  }

  if (kws.size < 5) {
    for (const m of stem.matchAll(/[《“]([^》”]{2,12})[》”]/g)) {
      kws.add(m[1]);
      if (kws.size >= 5) break;
    }
  }

  const cuePatterns = {
    zhengzhi: /高质量发展|新质生产力|中国式现代化|人民至上|全过程人民民主|自我革命|五年规划|财政政策|货币政策|粮食安全|文化强国|农业强国|矛盾|辩证|价值|真理/g,
    changshi: /行政处罚|行政强制|行政复议|立法法|民法典|宪法|量子|航天|人工智能|碳中和|CPI|PPI|GDP|利率|汇率/g,
    yanyu: /然而|但是|不过|其实|事实上|因此|所以|唯有|必须|亟须|不仅|而且/g,
    shuliang: /效率|相遇|追及|利润|成本|概率|排列|组合|至少|至多|面积|体积|倍/g,
    panduan: /最能削弱|最能反驳|最能质疑|最能加强|最能支持|前提|假设|根据上述定义|由此可以推出/g,
    ziliao: /比重|占比|百分点|同比增速|同比增长|环比|月均|日均|人均|年均|基期|累计|超过|翻番/g,
  };

  const re = cuePatterns[module];
  if (re && kws.size < 5) {
    for (const m of `${stem} ${explanation.slice(0, 200)}`.matchAll(re)) {
      kws.add(m[0]);
      if (kws.size >= 5) break;
    }
  }

  return Array.from(kws).slice(0, 5);
}

function buildTrigger5s(module, subType, stem) {
  const negHint = isSelectFalseStem(stem) ? "先圈题干否定词（选非题），严防看反！" : "";
  switch (module) {
    case "zhengzhi":
      return `${negHint}定位「${subType}」核心政策/原理表述，逐项核对主体、时间节点与核心定语，排除张冠李戴与绝对化表述。`.trim();
    case "changshi":
      return `${negHint}「${subType}」快扫高频硬考点：核查法条权限、科技原理或历史时序，30 秒内果断排雷不恋战。`.trim();
    case "yanyu":
      if (subType === "逻辑填空") {
        return "先抓空格前后对应词、并列/转折/解释关系与固定搭配，再比对词义侧重、轻重程度与感情色彩。";
      }
      if (subType === "语句排序") {
        return "排序不硬读：先看首句特征（背景/定义优先，指代/转折/结论不做首句）排掉 2 项，再用指代词或话题一致捆绑秒杀。";
      }
      if (subType === "细节判断") {
        return `${negHint}采用“选项回原文定位”法，重点盯防偷换概念、无中生有、绝对化与因果倒置。`.trim();
      }
      return "一眼扫关联词骨架（转折后、因果结论、必要条件对策句），抓文段主题词与核心观点，排除背景与片面项。";
    case "shuliang":
      if (subType === "数字推理") {
        return "先看数列单调性与增幅：平缓做多级差/和，陡增看倍数/幂次，项数多看奇偶分组或交叉规律。";
      }
      return `识别为「${subType}」母题：先锁定核心等量关系或比例/赋值切入点，能代入排除或比例秒杀就不硬解复杂方程。`;
    case "panduan":
      if (subType === "定义判断") {
        return `${negHint}先切定义核心要件（主体、客体、方式/条件、目的/结果），优先用“主体/方式”两把快刀秒排干扰项。`.trim();
      }
      if (subType === "类比推理") {
        return "先造句锁定一级逻辑/语义关系（近反义、包含、交叉、对应、动宾），难分时立刻做词性、主客体或褒贬二级辨析。";
      }
      if (subType === "削弱论证") {
        return "先划论点与论据！话题跳跃优先找“拆桥”；因果关系优先找“因果倒置/否定论点/另有他因”，速排无关项。";
      }
      if (subType === "加强论证") {
        return "先划论点与论据！概念不同优先找“搭桥”；话题一致或只有论点时找“补充论据/解释原因/排除他因”。";
      }
      return `${negHint}先翻译题干逻辑关系（如果就→前推后，只有才→后推前），严格应用逆否等价与德摩根定律推演。`.trim();
    case "ziliao":
      if (subType === "两期比重") {
        return "看到“比重较上年提高/降低X个百分点”，先比部分增速 a 与整体增速 b 定升降，再用 |Δ| < |a - b| 估幅度。";
      }
      if (subType === "混合增长率") {
        return "识别整体=部分1+部分2求增速：立刻用“混合居中不正中，偏向基期量大的一方”定区间，必要时线段法速算。";
      }
      if (subType === "间隔增长率") {
        return "时间跨两期 → 立刻套间隔增长率 r间 = r1 + r2 + r1×r2，算准 r1×r2 尾项再截位直除。";
      }
      if (subType === "增长量计算") {
        return "求增长量优先将增速 r 化为 1/n（百化分）：增长用 现期÷(n+1)，下降用 现期÷(n-1)，5 秒估算锁定区间。";
      }
      return `先圈题干时间节点、统计指标与单位，识别为「${subType}」后直接套公式，结合选项量级截位估算。`;
    default:
      return `${negHint}先定位题干关键信息与设问方向，再逐项排除干扰项。`.trim();
  }
}

function extractFastFormula(module, explanation) {
  if (module !== "shuliang" && module !== "ziliao") return undefined;
  for (const line of explanation.split(/\n+/)) {
    const matches = [
      ...line.matchAll(
        /(?:公式[：:]\s*)?([A-Za-z0-9_\u4e00-\u9fa5()（）.\-%]+(?:\s*[=≈÷×+\-/<>]\s*[A-Za-z0-9_\u4e00-\u9fa5()（）.\-%^+]+){2,})/g
      ),
    ];
    for (const m of matches) {
      const f = m[1]
        .replace(/^(?:可得|则|故|即)?(?:所求|题目所求|增长量|基期量|比重|平均数)?\s*/g, "")
        .trim();
      if (f.length >= 8 && f.length <= 120 && /[=≈]/.test(f) && /\d/.test(f)) {
        return f;
      }
    }
  }
  return undefined;
}

function extractOptionTraps(explanation, answer, options, selectFalse) {
  const found = { A: "", B: "", C: "", D: "" };
  const paragraphs = explanation
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of paragraphs) {
    const lead = para.slice(0, 28);
    const mentioned = [...lead.matchAll(/([A-D])(?:\s*项|[、,，和与](?=[A-D]))/g)].map((m) => m[1]);
    if (mentioned.length >= 2) {
      const body = para.slice(0, 200);
      for (const k of new Set(mentioned)) {
        if (!found[k]) found[k] = body;
      }
      continue;
    }
    const singleLead = para.match(/^(?:第\d+步[：:]\s*)?([A-D])\s*项[：:，,\s]?([\s\S]+)/);
    if (singleLead) {
      const k = singleLead[1];
      if (!found[k]) found[k] = para.replace(/^第\d+步[：:]\s*/, "").slice(0, 200);
    }
  }

  const flat = explanation.replace(/\n+/g, " ");
  for (const k of OPTION_KEYS) {
    if (found[k]) continue;
    const re = new RegExp(`(?:^|[。；;！!，,\\s])(${k}\\s*项[^。；;\\n]{6,160}[。；;]?)`);
    const m = flat.match(re);
    if (m) found[k] = m[1].trim();
  }

  const optMap = Object.fromEntries(options.map((o) => [o.key, o.text]));
  for (const k of OPTION_KEYS) {
    if (found[k]) {
      const prefix =
        k === answer
          ? selectFalse
            ? "【选非命中】"
            : "【正确答案】"
          : selectFalse
            ? "【符合排除】"
            : "【干扰排除】";
      if (!found[k].startsWith("【")) {
        found[k] = `${prefix}${found[k]}`;
      }
      continue;
    }
    const snippet = optMap[k].slice(0, 36);
    if (k === answer) {
      found[k] = selectFalse
        ? `【选非命中】“${snippet}”与题干要求或事实不符，符合选非设问。`
        : `【唯一正确】“${snippet}”完全契合题干条件与核心推导。`;
    } else {
      found[k] = selectFalse
        ? `【符合排除】“${snippet}”符合题干或原文表述，本题选非故排除。`
        : `【干扰排除】“${snippet}”与题干精确条件或推导结果不符。`;
    }
  }
  return found;
}

function cleanFastSolve(explanation) {
  return explanation
    .replace(/【文段出处】[\s\S]*$/m, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ==================== 克隆与分片合并工具 ====================

function assembleNaokuDb(naokuDir) {
  const outPath = path.join(naokuDir, "kaogong.db");
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 50 * 1024 * 1024) {
    return outPath;
  }
  const parts = fs
    .readdirSync(naokuDir)
    .filter((f) => f.startsWith("kaogong.db.part-"))
    .sort();
  if (parts.length === 0) {
    throw new Error(`未找到 GongkaoNaoku 分片文件 kaogong.db.part-* (${naokuDir})`);
  }
  const fd = fs.openSync(outPath, "w");
  try {
    for (const part of parts) {
      const buf = fs.readFileSync(path.join(naokuDir, part));
      fs.writeSync(fd, buf);
    }
  } finally {
    fs.closeSync(fd);
  }
  console.log(
    `  · 已合并 ${parts.length} 个 SQLite 分片 -> kaogong.db (${(fs.statSync(outPath).size / 1048576).toFixed(1)} MB)`
  );
  return outPath;
}

// ==================== Source 1: jangviktor-web/GongkaoNaoku (Apache-2.0) ====================

function loadGongkaoNaoku(naokuDbPath, minYear) {
  const db = new DatabaseSync(naokuDbPath, { readOnly: true });
  const mats = new Map();
  for (const m of db.prepare("SELECT mid, body FROM materials").all()) {
    mats.set(String(m.mid), String(m.body || ""));
  }

  const verifiedMap = new Map();
  for (const v of db.prepare("SELECT * FROM review_verified").all()) {
    verifiedMap.set(String(v.qid), v);
  }

  // 蒸馏库优先于原始库，高年份优先于低年份
  const rows = db
    .prepare(`
      SELECT id, qid, module, category, kadian, region, year, paper,
             ask_model, reasoning, fastest, pitfalls, mother,
             stem, options, answer, analysis, material, material_ref,
             doubt, has_image, qtype, source
      FROM questions
      WHERE qtype = 'single'
      ORDER BY CASE WHEN source = '蒸馏库' THEN 0 ELSE 1 END,
               CAST(year AS INTEGER) DESC,
               id ASC
    `)
    .all();

  const stats = {
    scanned: rows.length,
    kept: 0,
    distilledKept: 0,
    skippedImage: 0,
    skippedVisual: 0,
    skippedDoubt: 0,
    skippedInvalid: 0,
  };

  const results = [];

  for (const r of rows) {
    const mod = mapModuleName(r.module);
    if (!mod || !VALID_MODULES.includes(mod)) {
      stats.skippedInvalid++;
      continue;
    }

    const qid = String(r.qid || r.id);
    const verified = verifiedMap.get(qid);

    // 跳过未经确认的疑点题，确保题库权威零争议
    if (r.doubt && String(r.doubt).trim() && (!verified || verified.status !== "confirmed")) {
      stats.skippedDoubt++;
      continue;
    }

    const rawStem = String(r.stem || "");
    const rawOpts = String(r.options || "");
    const rawMat =
      r.material && r.material !== "（无）" && String(r.material).trim()
        ? String(r.material)
        : r.material_ref
          ? mats.get(String(r.material_ref)) || ""
          : "";
    const rawAnalysis = String(r.analysis || "");

    // 严格校验题干、选项、材料零图片
    if (hasImageSyntax(rawStem) || hasImageSyntax(rawOpts) || hasImageSyntax(rawMat)) {
      stats.skippedImage++;
      continue;
    }

    // 解析选项 JSON
    let parsedOpts;
    try {
      parsedOpts = JSON.parse(rawOpts);
    } catch {
      stats.skippedInvalid++;
      continue;
    }
    if (!Array.isArray(parsedOpts) || parsedOpts.length !== 4) {
      stats.skippedInvalid++;
      continue;
    }

    const options = [];
    let optBad = false;
    for (const key of OPTION_KEYS) {
      const item = parsedOpts.find((o) => String(o.key || "").trim().toUpperCase() === key);
      if (!item) {
        optBad = true;
        break;
      }
      // 优先使用 html 以保留 <u>加点/画线词</u> 语义，若无则回退 label
      const rawChoice = item.html || item.label || "";
      if (hasImageSyntax(rawChoice)) {
        optBad = true;
        break;
      }
      const text = stripOptionText(rawChoice);
      if (!text) {
        optBad = true;
        break;
      }
      options.push({ key, text });
    }
    if (optBad || options.length !== 4) {
      stats.skippedInvalid++;
      continue;
    }

    const answer = String(verified?.verified_answer || r.answer || "").trim().toUpperCase();
    if (!OPTION_KEYS.includes(answer)) {
      stats.skippedInvalid++;
      continue;
    }

    const stem = cleanText(rawStem);
    if (!stem || stem.length < 4) {
      stats.skippedInvalid++;
      continue;
    }
    if (hasVisualDependency(stem)) {
      stats.skippedVisual++;
      continue;
    }

    const material = rawMat ? cleanText(rawMat) : undefined;
    if (mod === "ziliao") {
      if (!material || material.length < 110 || hasVisualDependency(material)) {
        stats.skippedVisual++;
        continue;
      }
    }

    // 处理蒸馏库深度解析与官方解析
    const rawMother = String(r.mother || "");
    const motherParts = rawMother.split(/\*\*同类特征\*\*[：:]?/);
    const motherAbstract = cleanText((motherParts[0] || "").replace(/^>\s*🧩?\s*/gm, ""));
    const featureStr = cleanText(motherParts[1] || "");
    const askModel = cleanText(r.ask_model || "");
    const fastest = cleanText((r.fastest || "").replace(/^⚡\s*/, ""));
    const rawReasoning = String(r.reasoning || "").split(/\n*\*\*最快解法\*\*[：:]?/)[0] || "";
    const reasoning = cleanText(rawReasoning);
    const pitfalls = cleanText((r.pitfalls || "").replace(/^[-*]\s*⚠\s*/gm, ""));
    const verifiedSup = verified?.supplement ? cleanText(verified.supplement) : "";

    const analysisHasImg = hasImageSyntax(rawAnalysis);
    const cleanOfficial = analysisHasImg ? "" : cleanFastSolve(cleanText(rawAnalysis));

    const distilledPure =
      (fastest.length >= 15 || reasoning.length >= 25) &&
      !hasImageSyntax(fastest) &&
      !hasImageSyntax(reasoning) &&
      !hasImageSyntax(pitfalls) &&
      !hasImageSyntax(motherAbstract);

    // 若官方解析含公式图，仅当蒸馏库提供了完整纯文本最快解法/推理链时才收录！
    if (analysisHasImg && !distilledPure) {
      stats.skippedImage++;
      continue;
    }

    let fastSolve = "";
    if (distilledPure) {
      const blocks = [];
      if (fastest) blocks.push(`【最快解法】${fastest}`);
      if (reasoning) blocks.push(`【推理链】\n${reasoning}`);
      if (verifiedSup) blocks.push(`【核验补充】${verifiedSup}`);
      else if (cleanOfficial && cleanOfficial.length <= 900 && !reasoning) {
        blocks.push(cleanOfficial);
      }
      fastSolve = blocks.join("\n\n");
    } else {
      fastSolve = [cleanOfficial, verifiedSup ? `【核验补充】${verifiedSup}` : ""].filter(Boolean).join("\n\n");
    }

    if (!fastSolve || fastSolve.length < 18 || hasImageSyntax(fastSolve)) {
      stats.skippedInvalid++;
      continue;
    }
    if (mod === "ziliao" && hasVisualDependency(fastSolve)) {
      stats.skippedVisual++;
      continue;
    }

    const { paperName, examYear } = canonicalizePaperName(r.paper, r.region, r.year);
    if (examYear > 0 && examYear < minYear) continue;

    const rawTag = [r.category, r.kadian].filter(Boolean).join(" / ");
    let subType = classifySubType(mod, rawTag, stem, fastSolve);
    if (mod === "yanyu") subType = refineYanyuSubType(subType, options);

    const selectFalse = isSelectFalseStem(stem);
    const trigger5s =
      (motherAbstract.length >= 12 ? motherAbstract.slice(0, 220) : "") ||
      (askModel.length >= 12 ? askModel.slice(0, 220) : "") ||
      buildTrigger5s(mod, subType, stem);

    const triggerKeywords = extractTriggerKeywords(mod, subType, rawTag, stem, fastSolve, featureStr);
    const fastFormula = extractFastFormula(mod, fastSolve);
    const trapSrc = [pitfalls, reasoning, cleanOfficial].filter(Boolean).join("\n");
    const traps = extractOptionTraps(trapSrc, answer, options, selectFalse);

    const sourceTag = distilledPure
      ? "GitHub开源(GongkaoNaoku蒸馏库 · Apache-2.0)"
      : "GitHub开源(GongkaoNaoku · Apache-2.0)";

    results.push({
      id: `gh-nk-${String(r.id).padStart(6, "0")}-${qid}`,
      module: mod,
      subType,
      source: `${paperName} · ${sourceTag}`,
      difficulty: estimateDifficulty(mod, subType, stem, fastSolve),
      standardTimeSec: estimateStandardTime(mod, subType),
      ...(material && material.length >= 30 ? { material } : {}),
      stem,
      options,
      answer,
      analysis: {
        trigger5s,
        triggerKeywords,
        fastSolve,
        ...(fastFormula ? { fastFormula } : {}),
        traps,
      },
      isCustom: true,
      _repo: "jangviktor-web/GongkaoNaoku",
      _distilled: distilledPure,
    });

    stats.kept++;
    if (distilledPure) stats.distilledKept++;
  }

  db.close();
  return { questions: results, stats };
}

// ==================== Source 2: ProfessorZhi/gwy-zhenti ====================

function walkXingceMdFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if ([".git", "images", "assets", "node_modules", "图片", "tools", "deploy"].includes(ent.name)) continue;
      walkXingceMdFiles(p, out);
    } else if (ent.isFile() && ent.name.endsWith(".md") && ent.name.includes("行测")) {
      out.push(p);
    }
  }
  return out;
}

function questionUsesPassage(module, stem, material, qsAfterMat) {
  if (!material) return false;
  if (module === "ziliao") return true;
  if (qsAfterMat >= 5) return false;

  if (module === "yanyu") {
    // 明确属于独立题型的，立即切断前文篇章材料
    if (/依次填入|重新排列|语序正确|没有语病|有语病|错别字|文言句式|修辞手法/.test(stem) && !/文中|本文|文章|画横线处|第[一二三四五\d]+段/.test(stem)) {
      return false;
    }
    if (stem.length > 140) return false;
    if (/本文|文章|文中|作者|上文|文段|第[一二三四五六七八九十\d]+段|标题|画横线|填入.*[一二三四五\d]+处|根据材料|上述材料|主人公/.test(stem)) {
      return true;
    }
    // 若题干短且与材料共享引号/书名号实体词，亦视为篇章子题
    for (const m of stem.matchAll(/[《“]([^》”]{2,12})[》”]/g)) {
      if (material.includes(m[1])) return true;
    }
    return false;
  }

  if (module === "panduan") {
    if (/根据上述定义/.test(stem)) return false;
    if (/^[^。？！\n]{2,22}[：:][^。？！\n]{2,22}$/.test(stem.trim())) return false;
    if (stem.length > 170) return false;
    return /如果|可以|不可能|一定|以下哪|下列哪|安排|顺序|上述|材料|分别|同时|哪[2两3三]/.test(stem);
  }

  if (module === "changshi" || module === "zhengzhi") {
    if (stem.length > 130) return false;
    return /上述|材料|本案|案情|该市|S市|上述做法|根据材料|下列说法/.test(stem);
  }

  return false;
}

function parseProfessorZhiFile(filePath, pzRoot, minYear) {
  const rel = path.relative(pzRoot, filePath).replace(/\\/g, "/");
  const parts = rel.split("/");
  const regionHint = parts[0] === "国考" ? "国考" : parts[1] || "";
  const yearHint = parts[0] === "国考" ? parts[1] : parts[2] || "";
  const fileHint = path.basename(filePath, ".md");

  const yearNum = Number(yearHint);
  if (yearNum > 0 && yearNum < minYear) return [];

  const md = fs.readFileSync(filePath, "utf8");
  const fm = parseFrontmatter(md);
  const titleMatch = md.match(/^#\s+([^\n]+)/m);
  const rawTitle = titleMatch ? titleMatch[1].trim() : `${yearHint}年${regionHint}${fileHint}`;

  const { paperName, examYear } = canonicalizePaperName(rawTitle, fm["地区"] || regionHint, fm["年份"] || yearHint, fileHint);
  if (examYear > 0 && examYear < minYear) return [];

  // 试卷短码（用于稳定唯一 ID，排序保留原卷题号顺序）
  const paperHash = crypto.createHash("sha1").update(rel).digest("hex").slice(0, 8);
  const paperCode = `${examYear || "0000"}-${paperHash}`;

  // 1. 解析概览表
  const overviewMatch = md.match(/<!-- gwy:overview:start -->([\s\S]*?)<!-- gwy:overview:end -->/);
  const qModuleRanges = [];
  if (overviewMatch) {
    for (const m of overviewMatch[1].matchAll(/\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*[–\-~]\s*(\d+)\s*\|/g)) {
      qModuleRanges.push({
        module: mapModuleName(m[1].trim()),
        start: Number(m[3]),
        end: Number(m[4]),
      });
    }
  }
  const resolveModule = (qNum) => {
    for (const r of qModuleRanges) {
      if (qNum >= r.start && qNum <= r.end) return r.module;
    }
    return null;
  };

  // 2. 顺序解析材料块与题目块
  const bodyIdx = md.indexOf("\n## 题目");
  const body = bodyIdx >= 0 ? md.slice(bodyIdx + 1) : md;
  const blocks = body.split(/\n(?=(?:## 材料 \d+|### 第 \d+ 题))/);

  let currentMaterial = null;
  let currentMaterialHasImg = false;
  let qsAfterMat = 0;
  let lastModule = null;
  const parsed = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (trimmed.startsWith("## 材料")) {
      const lines = trimmed.split("\n").slice(1).join("\n").trim();
      currentMaterialHasImg = hasImageSyntax(lines);
      currentMaterial = cleanText(lines);
      qsAfterMat = 0;
      continue;
    }

    const qHead = trimmed.match(/^### 第 (\d+) 题\s*\n([\s\S]+)$/);
    if (!qHead) continue;

    const qNum = Number(qHead[1]);
    const module = resolveModule(qNum);
    if (!module || !VALID_MODULES.includes(module)) {
      lastModule = null;
      currentMaterial = null;
      currentMaterialHasImg = false;
      qsAfterMat = 0;
      continue;
    }

    if (lastModule !== null && lastModule !== module) {
      currentMaterial = null;
      currentMaterialHasImg = false;
      qsAfterMat = 0;
    }
    lastModule = module;

    const qBody = qHead[2];
    const detailsIdx = qBody.indexOf("<details>");
    if (detailsIdx < 0) continue;

    const frontPart = qBody.slice(0, detailsIdx).trim();
    const detailsPart = qBody.slice(detailsIdx);

    if (hasImageSyntax(frontPart) || hasImageSyntax(detailsPart)) {
      if (currentMaterial) qsAfterMat++;
      continue;
    }

    // 切分题干与 A/B/C/D 选项
    const optStartMatch = frontPart.match(/(?:^|\n)A\.\s+/);
    if (!optStartMatch) {
      if (currentMaterial) qsAfterMat++;
      continue;
    }
    const optStartIdx = optStartMatch.index + (optStartMatch[0].startsWith("\n") ? 1 : 0);
    const stemRaw = frontPart.slice(0, optStartIdx).trim();
    const optsRaw = frontPart.slice(optStartIdx).trim();

    const optParts = optsRaw.split(/\n(?=[A-D]\.\s+)/);
    const options = [];
    for (const key of OPTION_KEYS) {
      const line = optParts.find((p) => new RegExp(`^${key}\\.\\s+`).test(p));
      if (!line) break;
      const text = stripOptionText(line);
      if (!text || hasImageSyntax(text)) break;
      options.push({ key, text });
    }
    if (options.length !== 4) {
      if (currentMaterial) qsAfterMat++;
      continue;
    }

    const stem = cleanText(stemRaw);
    if (!stem || stem.length < 4 || hasVisualDependency(stem)) {
      if (currentMaterial) qsAfterMat++;
      continue;
    }

    // 精确判定该题是否依赖当前材料，彻底防止跨题材料泄漏
    let attachedMaterial = undefined;
    if (module === "ziliao") {
      if (currentMaterialHasImg || !currentMaterial || currentMaterial.length < 120 || hasVisualDependency(currentMaterial)) {
        qsAfterMat++;
        continue;
      }
      attachedMaterial = currentMaterial;
      qsAfterMat++;
    } else if (currentMaterial) {
      if (questionUsesPassage(module, stem, currentMaterial, qsAfterMat)) {
        if (currentMaterialHasImg) {
          qsAfterMat++;
          continue;
        }
        attachedMaterial = currentMaterial;
        qsAfterMat++;
      } else {
        // 已进入独立题区域，清空前序材料避免污染后续题目
        currentMaterial = null;
        currentMaterialHasImg = false;
        qsAfterMat = 0;
      }
    }

    // 严格单选答案匹配（拒绝多选如 A、B、C 或 ABC）
    const ansMatch = detailsPart.match(/\*\*参考答案[^*\n]*\*\*\s*\n+\s*([A-D])\s*(?:\r?\n|$)/);
    if (!ansMatch) continue;
    const answer = ansMatch[1];

    const expMatch = detailsPart.match(/\*\*解析\*\*\s*\n+([\s\S]*?)(?:\n\*\*(?:考点|来源)\*\*|\n<\/details>)/);
    if (!expMatch) continue;
    const explanation = cleanText(expMatch[1]);
    if (!explanation || explanation.length < 18 || hasImageSyntax(explanation)) continue;

    if (module === "ziliao" && hasVisualDependency(explanation)) continue;

    const rawTag = detailsPart.match(/\*\*考点\*\*[：:]\s*([^\n]+)/)?.[1]?.trim() || "";
    let subType = classifySubType(module, rawTag, stem, explanation);
    if (module === "yanyu") subType = refineYanyuSubType(subType, options);

    const selectFalse = isSelectFalseStem(stem);
    const trigger5s = buildTrigger5s(module, subType, stem);
    const triggerKeywords = extractTriggerKeywords(module, subType, rawTag, stem, explanation);
    const fastSolve = cleanFastSolve(explanation);
    const fastFormula = extractFastFormula(module, explanation);
    const traps = extractOptionTraps(explanation, answer, options, selectFalse);

    parsed.push({
      id: `gh-pz-${paperCode}-${String(qNum).padStart(3, "0")}`,
      module,
      subType,
      source: `${paperName} · GitHub开源(ProfessorZhi/gwy-zhenti)`,
      difficulty: estimateDifficulty(module, subType, stem, explanation),
      standardTimeSec: estimateStandardTime(module, subType),
      ...(attachedMaterial ? { material: attachedMaterial } : {}),
      stem,
      options,
      answer,
      analysis: {
        trigger5s,
        triggerKeywords,
        fastSolve,
        ...(fastFormula ? { fastFormula } : {}),
        traps,
      },
      isCustom: true,
      _repo: "ProfessorZhi/gwy-zhenti",
      _distilled: false,
    });
  }

  return parsed;
}

function loadProfessorZhi(pzRoot, minYear) {
  const files = [
    ...walkXingceMdFiles(path.join(pzRoot, "国考")),
    ...walkXingceMdFiles(path.join(pzRoot, "省考")),
  ];

  // 排序：高年份优先 -> 权威大省优先，保证联考去重时归属最清晰的代表卷
  files.sort((a, b) => {
    const relA = path.relative(pzRoot, a).replace(/\\/g, "/");
    const relB = path.relative(pzRoot, b).replace(/\\/g, "/");
    const yrA = Number(relA.match(/(20[0-2]\d)/)?.[1] || 0);
    const yrB = Number(relB.match(/(20[0-2]\d)/)?.[1] || 0);
    if (yrA !== yrB) return yrB - yrA;
    const pA = relA.startsWith("国考/") ? "国考" : relA.split("/")[1] || "";
    const pB = relB.startsWith("国考/") ? "国考" : relB.split("/")[1] || "";
    const iA = PROVINCE_PRIORITY.indexOf(pA);
    const iB = PROVINCE_PRIORITY.indexOf(pB);
    const rA = iA >= 0 ? iA : 999;
    const rB = iB >= 0 ? iB : 999;
    if (rA !== rB) return rA - rB;
    return relA.localeCompare(relB);
  });

  const all = [];
  let parsedFiles = 0;
  for (const f of files) {
    const qs = parseProfessorZhiFile(f, pzRoot, minYear);
    if (qs.length > 0) {
      parsedFiles++;
      all.push(...qs);
    }
  }
  return {
    questions: all,
    stats: {
      totalFiles: files.length,
      parsedFiles,
      rawParsedQuestions: all.length,
    },
  };
}

// ==================== SQLite 架构迁移 + 批量事务入库 ====================

function ensureSchemaAndIndexes(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 15000;
    PRAGMA temp_store = MEMORY;
    CREATE TABLE IF NOT EXISTS custom_questions (
      id TEXT PRIMARY KEY,
      module TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const cols = new Set(db.prepare("PRAGMA table_info(custom_questions)").all().map((c) => c.name));
  if (!cols.has("sub_type")) db.exec("ALTER TABLE custom_questions ADD COLUMN sub_type TEXT NOT NULL DEFAULT '';");
  if (!cols.has("province")) db.exec("ALTER TABLE custom_questions ADD COLUMN province TEXT NOT NULL DEFAULT '';");
  if (!cols.has("exam_year")) db.exec("ALTER TABLE custom_questions ADD COLUMN exam_year INTEGER NOT NULL DEFAULT 0;");
  if (!cols.has("paper_name")) db.exec("ALTER TABLE custom_questions ADD COLUMN paper_name TEXT NOT NULL DEFAULT '';");
  if (!cols.has("source")) db.exec("ALTER TABLE custom_questions ADD COLUMN source TEXT NOT NULL DEFAULT '';");
  if (!cols.has("is_mock")) db.exec("ALTER TABLE custom_questions ADD COLUMN is_mock INTEGER NOT NULL DEFAULT 0;");
  if (!cols.has("search_text")) db.exec("ALTER TABLE custom_questions ADD COLUMN search_text TEXT NOT NULL DEFAULT '';");

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cq_module ON custom_questions(module);
    CREATE INDEX IF NOT EXISTS idx_cq_province ON custom_questions(province);
    CREATE INDEX IF NOT EXISTS idx_cq_year ON custom_questions(exam_year);
    CREATE INDEX IF NOT EXISTS idx_cq_paper ON custom_questions(paper_name);
    CREATE INDEX IF NOT EXISTS idx_cq_subtype ON custom_questions(sub_type);
    CREATE INDEX IF NOT EXISTS idx_cq_mock ON custom_questions(is_mock);
    CREATE INDEX IF NOT EXISTS idx_cq_paper_cover ON custom_questions(is_mock, paper_name, province, exam_year, module);
    CREATE INDEX IF NOT EXISTS idx_cq_prov_year ON custom_questions(province, exam_year DESC, id ASC);
    CREATE INDEX IF NOT EXISTS idx_cq_mod_year ON custom_questions(module, exam_year DESC, id ASC);
  `);
}

function importToSqlite(questions) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  ensureSchemaAndIndexes(db);

  const now = new Date().toISOString();

  // 1. 清理旧的 GitHub 导入题（完整保留任何用户手动导入的非 gh-* 题目）
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM custom_questions WHERE id LIKE 'gh-%'").run();
    db.exec("COMMIT");
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch {}
    throw err;
  }

  // 2. 分批事务高速写入（每批 2,000 条，兼顾极速写入与 WAL 并发友好）
  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO custom_questions (
      id, module, sub_type, province, exam_year, paper_name, source, is_mock, search_text, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const BATCH_SIZE = 2000;
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const q of batch) {
        const m = extractQuestionMeta(q);
        insertStmt.run(
          q.id,
          q.module,
          m.subType,
          m.province,
          m.examYear,
          m.paperName,
          m.source,
          m.isMock,
          m.searchText,
          JSON.stringify(q),
          now
        );
      }
      db.exec("COMMIT");
    } catch (err) {
      try { db.exec("ROLLBACK"); } catch {}
      throw err;
    }
  }

  // 3. 回填任何存量非 gh-* 题目的索引列
  const missingRows = db
    .prepare("SELECT id, payload FROM custom_questions WHERE province = '' OR search_text = ''")
    .all();
  if (missingRows.length > 0) {
    const upd = db.prepare(`
      UPDATE custom_questions
      SET sub_type = ?, province = ?, exam_year = ?, paper_name = ?, source = ?, is_mock = ?, search_text = ?
      WHERE id = ?
    `);
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const r of missingRows) {
        const q = JSON.parse(r.payload);
        const m = extractQuestionMeta(q);
        upd.run(m.subType, m.province, m.examYear, m.paperName, m.source, m.isMock, m.searchText, r.id);
      }
      db.exec("COMMIT");
    } catch (err) {
      try { db.exec("ROLLBACK"); } catch {}
      throw err;
    }
  }

  // 4. 更新 SQLite 统计信息并合并 WAL 以优化查询计划与体积
  db.exec("ANALYZE");
  try {
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  } catch {
    // 并发读写时忽略 checkpoint 锁争用
  }

  // 5. 验收与查询性能基准测试（预热后实测）
  db.prepare("SELECT COUNT(*) as c FROM custom_questions").get();
  const t0 = performance.now();
  const totalCount = Number(db.prepare("SELECT COUNT(*) as c FROM custom_questions").get().c);
  const tCountMs = performance.now() - t0;

  db.prepare("SELECT province, COUNT(*) as c FROM custom_questions GROUP BY province ORDER BY c DESC").all();
  const t1 = performance.now();
  const provRows = db
    .prepare("SELECT province, COUNT(*) as c FROM custom_questions GROUP BY province ORDER BY c DESC")
    .all();
  const tProvMs = performance.now() - t1;

  db.prepare("SELECT exam_year, COUNT(*) as c FROM custom_questions WHERE exam_year > 0 GROUP BY exam_year ORDER BY exam_year DESC").all();
  const t2 = performance.now();
  const yearRows = db
    .prepare("SELECT exam_year, COUNT(*) as c FROM custom_questions WHERE exam_year > 0 GROUP BY exam_year ORDER BY exam_year DESC")
    .all();
  const tYearMs = performance.now() - t2;

  db.prepare("SELECT id, paper_name, exam_year FROM custom_questions WHERE province = '江苏' AND exam_year >= 2023 ORDER BY exam_year DESC LIMIT 60").all();
  const t3 = performance.now();
  const jsSample = db
    .prepare("SELECT id, paper_name, exam_year FROM custom_questions WHERE province = '江苏' AND exam_year >= 2023 ORDER BY exam_year DESC LIMIT 60")
    .all();
  const tProvYearMs = performance.now() - t3;

  const modRows = db
    .prepare("SELECT module, COUNT(*) as c FROM custom_questions GROUP BY module ORDER BY c DESC")
    .all();

  const subTypeRows = db
    .prepare("SELECT module, sub_type, COUNT(*) as c FROM custom_questions GROUP BY module, sub_type ORDER BY c DESC LIMIT 40")
    .all();

  const paperQuerySql = `
    SELECT paper_name, province, exam_year, COUNT(*) as c
    FROM custom_questions
    WHERE paper_name != '' AND is_mock = 0
    GROUP BY paper_name
    HAVING c >= 10
    ORDER BY exam_year DESC, c DESC
  `;
  db.prepare(paperQuerySql).all();
  const t4 = performance.now();
  const paperRows10 = db.prepare(paperQuerySql).all();
  const tPaperListMs = performance.now() - t4;

  const paperRows50 = paperRows10.filter((r) => Number(r.c) >= 50);

  db.close();

  return {
    totalCount,
    benchmarksMs: {
      countAll: Number(tCountMs.toFixed(2)),
      groupByProvince: Number(tProvMs.toFixed(2)),
      groupByYear: Number(tYearMs.toFixed(2)),
      filterProvinceAndYear60: Number(tProvYearMs.toFixed(2)),
      listRealPapers: Number(tPaperListMs.toFixed(2)),
      sampleMatched: jsSample.length,
    },
    provinces: provRows.map((r) => ({ province: r.province, count: Number(r.c) })),
    years: yearRows.map((r) => ({ year: Number(r.exam_year), count: Number(r.c) })),
    modules: Object.fromEntries(modRows.map((r) => [r.module, Number(r.c)])),
    topSubTypes: subTypeRows.map((r) => ({ module: r.module, subType: r.sub_type, count: Number(r.c) })),
    realPaperCountGe10: paperRows10.length,
    realPaperCountGe50: paperRows50.length,
    topPapers: paperRows10.slice(0, 40).map((r) => ({
      paperName: r.paper_name,
      province: r.province,
      year: Number(r.exam_year),
      count: Number(r.c),
    })),
  };
}

// ==================== 主流程 ====================

async function main() {
  const startTime = performance.now();
  const keepTmp = process.argv.includes("--keep-tmp");
  const minYearIdx = process.argv.indexOf("--min-year");
  const minYear = minYearIdx >= 0 ? Number(process.argv[minYearIdx + 1]) || 2008 : 2008;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.mkdirSync(TMP_BASE_DIR, { recursive: true });

  console.log("=================================================================");
  console.log(`考公智脑 · 超巨量历年国考+全国各省省考行测真题入库 (minYear=${minYear})`);
  console.log("=================================================================");

  // Step 1: 准备仓库
  console.log("\n[1/5] 准备开源真题仓库...");
  await ensureGongkaoNaoku(TMP_NAOKU_DIR);
  await ensureGwyZhenti(TMP_PZ_DIR);

  // Step 2: 解析 Source 1 (GongkaoNaoku)
  console.log("\n[2/5] 合并分片 SQLite 并清洗 jangviktor-web/GongkaoNaoku (Apache-2.0)...");
  const naokuDbPath = assembleNaokuDb(TMP_NAOKU_DIR);
  const naokuRes = loadGongkaoNaoku(naokuDbPath, minYear);
  console.log(
    `  ✓ GongkaoNaoku 解析完成：扫描 ${naokuRes.stats.scanned} -> 收录 ${naokuRes.stats.kept} 题（其中蒸馏库深度标注 ${naokuRes.stats.distilledKept} 题）`
  );

  // Step 3: 解析 Source 2 (ProfessorZhi/gwy-zhenti)
  console.log("\n[3/5] 全量扫描解析 ProfessorZhi/gwy-zhenti 历年国省考行测 Markdown...");
  const pzRes = loadProfessorZhi(TMP_PZ_DIR, minYear);
  if (!naokuRes.questions.length || !pzRes.questions.length) {
    throw new Error("有题库未解析出符合年份的真题，已停止导入并保留现有题库。请检查仓库内容和年份设置。");
  }
  console.log(
    `  ✓ ProfessorZhi 解析完成：扫描 ${pzRes.stats.totalFiles} 份试卷（有效 ${pzRes.stats.parsedFiles} 份）-> 候选 ${pzRes.stats.rawParsedQuestions} 题`
  );

  // Step 4: 全局指纹去重合并 + 硬质量完整性校验
  console.log("\n[4/5] 全局规范化题干+选项指纹去重与零缺陷硬校验...");
  const seenFingerprints = new Set();
  const seenIds = new Set();
  const merged = [];
  const sourceContribution = {
    "jangviktor-web/GongkaoNaoku": { total: 0, distilled: 0, byModule: {} },
    "ProfessorZhi/gwy-zhenti": { total: 0, distilled: 0, byModule: {} },
  };

  for (const q of [...naokuRes.questions, ...pzRes.questions]) {
    if (seenIds.has(q.id)) continue;
    const fp = makeFingerprint(q.stem, q.options);
    if (seenFingerprints.has(fp)) continue;

    // 最终硬校验：零图片、零缺项、零非法答案
    if (!VALID_MODULES.includes(q.module)) continue;
    if (!OPTION_KEYS.includes(q.answer)) continue;
    if (!Array.isArray(q.options) || q.options.length !== 4) continue;
    if (
      hasImageSyntax(q.stem) ||
      hasImageSyntax(q.material) ||
      hasImageSyntax(q.analysis?.fastSolve) ||
      hasImageSyntax(q.analysis?.trigger5s)
    ) {
      continue;
    }
    let badOpt = false;
    const optTexts = new Set();
    for (const o of q.options) {
      const t = (o.text || "").trim();
      if (!t || hasImageSyntax(t) || /^(?:缺|略|暂缺|（缺）|\(缺\))$/.test(t)) {
        badOpt = true;
        break;
      }
      optTexts.add(t);
    }
    if (badOpt || optTexts.size !== 4) continue;
    if (/暂缺|本题缺失|题干缺失|选项缺失/.test(q.stem)) continue;
    let badTrap = false;
    for (const k of OPTION_KEYS) {
      if (!q.analysis?.traps?.[k] || hasImageSyntax(q.analysis.traps[k])) {
        badTrap = true;
        break;
      }
    }
    if (badTrap) continue;

    seenIds.add(q.id);
    seenFingerprints.add(fp);

    const repo = q._repo;
    sourceContribution[repo].total++;
    if (q._distilled) sourceContribution[repo].distilled++;
    sourceContribution[repo].byModule[q.module] = (sourceContribution[repo].byModule[q.module] || 0) + 1;

    const { _repo, _distilled, ...cleanQ } = q;
    merged.push(cleanQ);
  }

  if (!merged.length) throw new Error("没有通过完整性校验的真题，已保留现有题库。");
  console.log(`  ✓ 全局去重合并完成：共 ${merged.length} 道 100% 纯文本完整真题`);
  console.log(
    `    · GongkaoNaoku 贡献: ${sourceContribution["jangviktor-web/GongkaoNaoku"].total} 题（蒸馏库 ${sourceContribution["jangviktor-web/GongkaoNaoku"].distilled} 题）`
  );
  console.log(
    `    · ProfessorZhi 增量贡献: ${sourceContribution["ProfessorZhi/gwy-zhenti"].total} 题`
  );

  // Step 5: 批量事务写入 SQLite 并落盘统计清单
  console.log("\n[5/5] 分批事务写入 SQLite 并生成统计清单...");
  const dbReport = importToSqlite(merged);
  const dbSizeMb = Number((fs.statSync(DB_PATH).size / 1048576).toFixed(2));

  const manifest = {
    generatedAt: new Date().toISOString(),
    minYear,
    totalCustomQuestionsInDb: dbReport.totalCount,
    importedUniqueCount: merged.length,
    dbSizeMb,
    provinceCount: dbReport.provinces.length,
    yearSpan:
      dbReport.years.length > 0
        ? `${dbReport.years[dbReport.years.length - 1].year}-${dbReport.years[0].year}`
        : "",
    realPaperCountGe10: dbReport.realPaperCountGe10,
    realPaperCountGe50: dbReport.realPaperCountGe50,
    moduleDistribution: dbReport.modules,
    provinceDistribution: dbReport.provinces,
    yearDistribution: dbReport.years,
    topSubTypes: dbReport.topSubTypes,
    topRealPapers: dbReport.topPapers,
    sourceContribution,
    queryBenchmarksMs: dbReport.benchmarksMs,
    qualityGuarantees: [
      "100% 真实公开 GitHub 历年国考与全国各省省考行测真题，零人工编造",
      "严格零图片/零外链图/零公式图残缺（逐字段正则核验 stem/options/material/analysis/traps）",
      "严格单选题：仅保留 A/B/C/D 四选项齐全且唯一明确单选答案",
      "跨仓库规范化题干+选项指纹全局去重，并统一标准化 paper_name 自动拼接双源同一试卷",
      "剔除源库未经人工复核确认的疑点争议题",
    ],
    licenses: REPO_LICENSES,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  console.log(`  ✓ 统计清单已落盘: ${MANIFEST_PATH}`);

  if (!keepTmp) {
    console.log("\n[清理] 正在删除临时克隆目录以保持工作区洁净...");
    if (fs.existsSync(TMP_NAOKU_DIR)) fs.rmSync(TMP_NAOKU_DIR, { recursive: true, force: true });
    if (!reuseForPapers && fs.existsSync(TMP_PZ_DIR)) fs.rmSync(TMP_PZ_DIR, { recursive: true, force: true });
    console.log(reuseForPapers ? "  ✓ 已保留 gwy-zhenti 供原卷构建复用" : "  ✓ 临时克隆目录已彻底清理");
  }

  const elapsedSec = ((performance.now() - startTime) / 1000).toFixed(1);
  console.log("\n====================== 验收战报 ======================");
  console.log(`总入库题数 (custom_questions): ${dbReport.totalCount} 题 (${dbSizeMb} MB)`);
  console.log(`覆盖省市/考区数: ${dbReport.provinces.length} 个 | 年份跨度: ${manifest.yearSpan}`);
  console.log(`可组真实原卷 (>=10题): ${dbReport.realPaperCountGe10} 套 | 完整大卷 (>=50题): ${dbReport.realPaperCountGe50} 套`);
  console.log("六大模块分布:", dbReport.modules);
  console.log("索引查询耗时 (ms):", dbReport.benchmarksMs);
  console.log(`总耗时: ${elapsedSec}s`);
  console.log("======================================================");
}

main().catch((err) => {
  console.error("[import-mega-bank] 同步失败:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
