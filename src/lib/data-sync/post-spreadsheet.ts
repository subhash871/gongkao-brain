import crypto from "node:crypto";
import type { PostItem, PostRealCutoffs } from "@/types/domain";
import { parseCsvRows, parseXlsxRows } from "./archives";

export interface DetectedPostColumns {
  department?: string;
  bureau?: string;
  positionName?: string;
  code?: string;
  city?: string;
  province?: string;
  regionLevel?: string;
  quota?: string;
  education?: string;
  majors?: string;
  politicalStatus?: string;
  freshGrad?: string;
  minExpYears?: string;
  applicants?: string;
  competitionRatio?: string;
  cutoff2026?: string;
  cutoff2025?: string;
  cutoff2024?: string;
  examName?: string;
  notes?: string;
}

export interface ParsedPostTableResult {
  sheetName?: string;
  headers: string[];
  detectedColumns: DetectedPostColumns;
  totalRows: number;
  validPosts: PostItem[];
  skippedRows: number;
  warnings: string[];
}

const COLUMN_PATTERNS: [keyof DetectedPostColumns, RegExp][] = [
  ["code", /^(职位代码|岗位代码|职位编码|岗位编码|招考职位代码|代码|编号|code)$/i],
  ["department", /(部门名称|招录机关|招考单位|用人单位|单位名称|招录单位|招考机关|主管单位|部门|department)/i],
  ["bureau", /(用人司局|内设机构|招考部门|所属科室|司局|下属机构|bureau)/i],
  ["positionName", /(职位名称|岗位名称|招考职位|招考岗位|^职位$|^岗位$|position)/i],
  ["city", /(工作地点|工作地区|所属地市|考区|所在市|城市|地市|地区|落户地点|city)/i],
  ["province", /(省份|所属省|考试地区|考区省|province)/i],
  ["regionLevel", /(机构层级|职位层级|隶属关系|层级|单位性质|regionLevel)/i],
  ["quota", /(招考人数|招录人数|计划招录|招录计划|计划数|招聘人数|人数|名额|quota)/i],
  ["education", /(学历要求|最低学历|学历学位|学历|文化程度|education)/i],
  ["majors", /(专业要求|专业限制|专业目录|专业|本科专业|学科门类|majors?)/i],
  ["politicalStatus", /(政治面貌|党员要求|political)/i],
  ["freshGrad", /(招考对象|是否限应届|应届|面向群体|职位类别|fresh)/i],
  ["minExpYears", /(基层工作最低年限|基层工作经历|工作年限|最低工作年限|工作经历|exp)/i],
  ["applicants", /(过审人数|报名人数|缴费人数|报考人数|审查通过人数|applicant)/i],
  ["competitionRatio", /(报录比|竞争比|比例|ratio)/i],
  ["cutoff2026", /(2026.*进面|2026.*分数|26.*进面|上年进面分|最新进面分|最低进面分|进面分数线|进面分|笔试最低)/i],
  ["cutoff2025", /(2025.*进面|2025.*分数|25.*进面)/i],
  ["cutoff2024", /(2024.*进面|2024.*分数|24.*进面)/i],
  ["examName", /(考试名称|考季|招考项目|批次|examName)/i],
  ["notes", /(备注|职位简介|其他条件|岗位说明|说明|notes)/i],
];

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}

function parseNum(raw: string): number | null {
  const s = cleanStr(raw).replace(/[,，]/g, "");
  if (!s || /^(-|--|无|不限|暂无|null|none)$/i.test(s)) return null;
  if (s.includes(":") || s.includes("：")) {
    const parts = s.split(/[:：]/).map((x) => Number(x.replace(/[^\d.]/g, "")));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[1] > 0) {
      return parts[0] === 1 && parts[1] > 1 ? parts[1] : parts[0] / parts[1];
    }
  }
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : null;
}

function detectColumns(headers: string[]): DetectedPostColumns {
  const mapping: DetectedPostColumns = {};
  const used = new Set<string>();

  for (const [field, regex] of COLUMN_PATTERNS) {
    for (const h of headers) {
      if (used.has(h)) continue;
      if (regex.test(h)) {
        mapping[field] = h;
        used.add(h);
        break;
      }
    }
  }

  // Fallback: if no explicit department/positionName, use fuzzy contains
  if (!mapping.department) {
    mapping.department = headers.find((h) => /单位|机关|部门|公司|局|厅|委|院/.test(h));
  }
  if (!mapping.positionName) {
    mapping.positionName = headers.find((h) => h !== mapping.department && /职|岗|名称/.test(h));
  }
  return mapping;
}

function normalizeEducation(raw: string): PostItem["education"] {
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

function normalizePolitical(raw: string, notes: string): PostItem["politicalStatus"] {
  const s = cleanStr(raw);
  if (/不限|群众|无限制|团员/.test(s)) return "不限";
  if (s.includes("党员")) return "中共党员";
  if (/(?:限|要求|须为)中共(?:正式)?党员/.test(notes) && !notes.includes("不限")) return "中共党员";
  return "不限";
}

function normalizeRegionLevel(raw: string, dept: string, pos: string): PostItem["regionLevel"] {
  const text = `${raw} ${dept} ${pos}`;
  if (/中央|部委|国家税务总局机关|国务院/.test(text)) return "中央/部委";
  if (/省直|省级|省厅|省局|省委|省政府|自治区直/.test(text) && !/县|乡|镇|街道|派出所/.test(text)) {
    return "省直";
  }
  if (/乡镇|街道|县委|县政府|县局|区政府|派出所|税务所|基层|村|社区/.test(text)) {
    return "基层/县乡";
  }
  return "市直";
}

function parseMajors(raw: string): string[] {
  const s = cleanStr(raw);
  if (!s || /^(无|无限制|不限|不限专业|专业不限|所有专业|学科门类不限)$/.test(s)) {
    return ["不限"];
  }
  const parts = s
    .replace(/(?:大学)?(?:本科|研究生|硕士|专科|大专)[阶段]*[：:]/g, "、")
    .replace(/[（(][A-Za-z]?\d{4,6}[A-Za-z]?[）)]/g, "")
    .split(/[、，,;；/|]+/)
    .map((p) => p.replace(/^[A-Za-z]?\d{2,6}\s*/, "").trim())
    .filter((p) => p.length > 0 && p.length <= 45);
  const uniq = Array.from(new Set(parts)).slice(0, 24);
  return uniq.length > 0 ? uniq : ["不限"];
}

function parseMinExp(raw: string, notes: string): number {
  const text = `${raw} ${notes}`;
  if (!text.trim() || /^(无|无限制|不限|0)$/.test(cleanStr(raw))) return 0;
  const numM = text.match(/([1-6])\s*年以上(?:基层|相关)?工作经/);
  if (numM) return Number(numM[1]);
  const direct = parseNum(raw);
  if (direct !== null && direct >= 1 && direct <= 10) return Math.round(direct);
  const zh: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5 };
  for (const [k, v] of Object.entries(zh)) {
    if (text.includes(`${k}年`)) return v;
  }
  return 0;
}

function parseFreshGrad(raw: string, notes: string): boolean {
  const s = `${raw} ${notes}`;
  if (/不限应届|非应届/.test(s)) return false;
  return /(?:仅限|限|面向)(?:202[5678]年?)?应届|限应届|应届高校毕业生/.test(s);
}

function normalizeCutoff(raw: string): number | null {
  const v = parseNum(raw);
  if (v === null || v <= 20) return null;
  if (v <= 90) return Number((v * 2).toFixed(1));
  if (v > 210) return Number(((v * 200) / 300).toFixed(1));
  return Number(v.toFixed(1));
}

export function parsePostTableFile(
  filename: string,
  buffer: Buffer,
  options?: { defaultExamName?: string; defaultProvince?: string }
): ParsedPostTableResult {
  const lower = filename.toLowerCase();
  const parsed = lower.endsWith(".xlsx")
    ? parseXlsxRows(buffer)
    : { sheetName: undefined, ...parseCsvRows(buffer) };

  const detectedColumns = detectColumns(parsed.headers);
  const warnings: string[] = [];

  if (!detectedColumns.department && !detectedColumns.positionName) {
    warnings.push(
      `未能自动识别「部门名称」或「职位名称」列（当前表头：${parsed.headers.slice(0, 8).join(" / ")}）。请确认上传的是标准职位表。`
    );
  }

  const baseExam =
    cleanStr(options?.defaultExamName) ||
    filename.replace(/\.(xlsx|csv)$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 48) ||
    "2027用户导入职位表";
  const yearMatch = baseExam.match(/(20[2-3]\d)/);
  const defaultYear = yearMatch ? Number(yearMatch[1]) : 2027;
  const defaultProv = cleanStr(options?.defaultProvince);

  const validPosts: PostItem[] = [];
  let skippedRows = 0;

  for (let idx = 0; idx < parsed.rows.length; idx++) {
    const r = parsed.rows[idx];
    const deptRaw = detectedColumns.department ? cleanStr(r[detectedColumns.department]) : "";
    const bureauRaw = detectedColumns.bureau ? cleanStr(r[detectedColumns.bureau]) : "";
    const posRaw = detectedColumns.positionName ? cleanStr(r[detectedColumns.positionName]) : "";

    if (!deptRaw && !posRaw) {
      skippedRows++;
      continue;
    }

    const department =
      deptRaw && bureauRaw && bureauRaw !== deptRaw
        ? `${deptRaw} · ${bureauRaw}`.slice(0, 90)
        : (deptRaw || bureauRaw || "自定义导入单位").slice(0, 90);
    const positionName = (posRaw || "综合管理岗").slice(0, 90);
    const code =
      (detectedColumns.code ? cleanStr(r[detectedColumns.code]) : "") ||
      `USR${String(idx + 1).padStart(5, "0")}`;

    const examName =
      (detectedColumns.examName ? cleanStr(r[detectedColumns.examName]) : "") ||
      (defaultProv && !baseExam.includes(defaultProv) ? `${defaultYear}${defaultProv}考招录` : baseExam);
    const examYear = Number(examName.match(/(20[2-3]\d)/)?.[1] || defaultYear);

    const provCell = detectedColumns.province ? cleanStr(r[detectedColumns.province]) : defaultProv;
    const cityCell = detectedColumns.city ? cleanStr(r[detectedColumns.city]) : "";
    const city = (cityCell || (provCell ? `${provCell}市` : "本地导入")).slice(0, 40);

    const notesRaw = detectedColumns.notes ? cleanStr(r[detectedColumns.notes]) : "";
    const quota = Math.max(
      1,
      Math.round(parseNum(detectedColumns.quota ? r[detectedColumns.quota] : "") ?? 1)
    );
    const education = normalizeEducation(detectedColumns.education ? r[detectedColumns.education] : "");
    const majors = parseMajors(detectedColumns.majors ? r[detectedColumns.majors] : "");
    const politicalStatus = normalizePolitical(
      detectedColumns.politicalStatus ? r[detectedColumns.politicalStatus] : "",
      notesRaw
    );
    const freshGradOnly = parseFreshGrad(
      detectedColumns.freshGrad ? r[detectedColumns.freshGrad] : "",
      notesRaw
    );
    const minExpYears = parseMinExp(
      detectedColumns.minExpYears ? r[detectedColumns.minExpYears] : "",
      notesRaw
    );
    const regionLevel = normalizeRegionLevel(
      detectedColumns.regionLevel ? r[detectedColumns.regionLevel] : "",
      department,
      positionName
    );

    const applicantsRaw = parseNum(detectedColumns.applicants ? r[detectedColumns.applicants] : "");
    const ratioRaw = parseNum(
      detectedColumns.competitionRatio ? r[detectedColumns.competitionRatio] : ""
    );
    const applicants =
      applicantsRaw && applicantsRaw > 0
        ? Math.round(applicantsRaw)
        : ratioRaw && ratioRaw > 0
        ? Math.max(quota, Math.round(quota * ratioRaw))
        : quota;
    const competitionRatio = Number(
      Math.max(0.5, ratioRaw && ratioRaw > 0 ? ratioRaw : applicants / quota).toFixed(1)
    );

    const c26 = normalizeCutoff(detectedColumns.cutoff2026 ? r[detectedColumns.cutoff2026] : "");
    const c25 = normalizeCutoff(detectedColumns.cutoff2025 ? r[detectedColumns.cutoff2025] : "");
    const c24 = normalizeCutoff(detectedColumns.cutoff2024 ? r[detectedColumns.cutoff2024] : "");

    const recordedYears = [c24, c25, c26].filter((v) => v !== null).length;
    const latestYear: 2024 | 2025 | 2026 | undefined =
      c26 !== null ? 2026 : c25 !== null ? 2025 : c24 !== null ? 2024 : undefined;
    const realCutoffs: PostRealCutoffs = {
      y2024: c24,
      y2025: c25,
      y2026: c26,
      recordedYears,
      ...(latestYear ? { latestYear } : {}),
      isEstimated: recordedYears === 0,
      provenanceLabel: recordedYears > 0 ? "用户导入实录进面分" : "用户导入（未附进面分）",
    };

    const digest = crypto
      .createHash("md5")
      .update(`${examName}|${code}|${department}|${positionName}`)
      .digest("hex")
      .slice(0, 12);

    validPosts.push({
      id: `user-post-${digest}`,
      examName: examName.slice(0, 80),
      examYear,
      department,
      positionName,
      code: code.slice(0, 32),
      city,
      regionLevel,
      quota,
      education,
      majors,
      freshGradOnly,
      politicalStatus,
      minExpYears,
      applicantCount2025: applicants,
      competitionRatio,
      interviewCutoff2026: c26,
      interviewCutoff2025: c25 ?? c26 ?? c24 ?? 0,
      interviewCutoff2024: c24 && (c25 || c26) ? c24 : 0,
      interviewCutoff2023: 0,
      realCutoffs,
      notes: (notesRaw || `自定义导入自 ${filename}`).slice(0, 220),
    });
  }

  return {
    sheetName: parsed.sheetName,
    headers: parsed.headers,
    detectedColumns,
    totalRows: parsed.rows.length,
    validPosts,
    skippedRows,
    warnings,
  };
}
