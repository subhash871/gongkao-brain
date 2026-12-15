"use client";

import type { PostItem, PostRealCutoffs } from "@/types/domain";
import { upsertMobilePosts } from "./idb-store";

/**
 * 100% browser-native archive, Excel (.xlsx), CSV (UTF-8 / GB18030), and in-phone mega posts sync.
 * Zero Node.js dependencies — works directly inside Android WebView & iOS WKWebView!
 */

async function decompressStreamBytes(
  input: Uint8Array,
  format: "gzip" | "deflate-raw"
): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("当前系统 WebView 不支持 DecompressionStream 解压，请升级系统 WebView / iOS 16.4+");
  }
  const ds = new DecompressionStream(format);
  const writer = ds.writable.getWriter();
  const safeCopy = new Uint8Array(input.byteLength);
  safeCopy.set(input);
  void writer.write(safeCopy).then(() => writer.close());
  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}

const UTF8 = new TextDecoder("utf-8");

function readNullAscii(buf: Uint8Array, start: number, len: number): string {
  let end = start;
  const max = Math.min(buf.length, start + len);
  while (end < max && buf[end] !== 0) end++;
  return UTF8.decode(buf.subarray(start, end));
}

export async function extractTarGzInBrowser(gzBytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const tar = await decompressStreamBytes(gzBytes, "gzip");
  const files = new Map<string, Uint8Array>();
  let offset = 0;
  let nextLongName: string | null = null;

  while (offset + 512 <= tar.length) {
    let allZero = true;
    for (let i = 0; i < 512; i++) {
      if (tar[offset + i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    const rawName = readNullAscii(tar, offset, 100);
    const sizeOctal = readNullAscii(tar, offset + 124, 12).trim();
    const size = parseInt(sizeOctal, 8) || 0;
    const typeFlag = String.fromCharCode(tar[offset + 156] || 48);
    const prefix = readNullAscii(tar, offset + 345, 155);

    const dataStart = offset + 512;
    const dataEnd = Math.min(tar.length, dataStart + size);
    const dataSlice = tar.subarray(dataStart, dataEnd);
    offset = dataStart + Math.ceil(size / 512) * 512;

    if (typeFlag === "L") {
      nextLongName = UTF8.decode(dataSlice).replace(/\0+$/, "");
      continue;
    }
    if (typeFlag === "x" || typeFlag === "g") {
      const pax = UTF8.decode(dataSlice);
      const m = pax.match(/\d+\s+path=([^\n]+)/);
      if (m && typeFlag === "x") nextLongName = m[1].trim();
      continue;
    }

    const fullName = (nextLongName ?? (prefix ? `${prefix}/${rawName}` : rawName))
      .replace(/^\.\//, "")
      .replace(/\\/g, "/");
    nextLongName = null;

    if (typeFlag === "0" || typeFlag === "\0" || typeFlag === "") {
      if (fullName && !fullName.endsWith("/")) {
        files.set(fullName, dataSlice);
      }
    }
  }
  return files;
}

export async function extractZipInBrowser(zipBytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let eocd = -1;
  const minOffset = Math.max(0, zipBytes.length - 65557);
  for (let i = zipBytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("无效的 ZIP / XLSX 文件格式");

  const cdCount = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  const files = new Map<string, Uint8Array>();

  let pos = cdOffset;
  for (let i = 0; i < cdCount; i++) {
    if (pos + 46 > zipBytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = UTF8.decode(zipBytes.subarray(pos + 46, pos + 46 + nameLen)).replace(/\\/g, "/");
    pos += 46 + nameLen + extraLen + commentLen;

    if (!name || name.endsWith("/") || localOffset + 30 > zipBytes.length) continue;
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const slice = zipBytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) files.set(name, slice);
    else if (method === 8) files.set(name, await decompressStreamBytes(slice, "deflate-raw"));
  }
  return files;
}

function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function colLettersToIndex(letters: string): number {
  let num = 0;
  for (let i = 0; i < letters.length; i++) num = num * 26 + (letters.charCodeAt(i) - 64);
  return Math.max(0, num - 1);
}

const HEADER_SIGNAL_RE =
  /部门|机关|单位|职位|岗位|代码|编码|人数|招录|招考|专业|学历|政治面貌|工作地|考区|进面|报录|备注/;

function matrixToRecords(matrix: string[][]): { headers: string[]; rows: Record<string, string>[] } {
  if (matrix.length === 0) return { headers: [], rows: [] };
  let headerIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < Math.min(matrix.length, 10); i++) {
    const nonEmpty = matrix[i].filter((c) => c.trim().length > 0);
    if (nonEmpty.length < 2) continue;
    let hits = 0;
    for (const cell of nonEmpty) if (HEADER_SIGNAL_RE.test(cell)) hits++;
    const score = hits * 10 + Math.min(nonEmpty.length, 12);
    if (score > bestScore) {
      bestScore = score;
      headerIdx = i;
    }
  }
  const seen = new Map<string, number>();
  const headers = matrix[headerIdx].map((h, i) => {
    const clean = h.replace(/\s+/g, " ").trim() || `列${i + 1}`;
    const c = seen.get(clean) ?? 0;
    seen.set(clean, c + 1);
    return c === 0 ? clean : `${clean}_${c + 1}`;
  });
  const rows: Record<string, string>[] = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const line = matrix[r];
    if (!line || line.every((c) => !c || !c.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) obj[headers[c]] = (line[c] ?? "").trim();
    rows.push(obj);
  }
  return { headers, rows };
}

export async function parseXlsxInBrowser(bytes: Uint8Array): Promise<{
  sheetName: string;
  headers: string[];
  rows: Record<string, string>[];
}> {
  const zip = await extractZipInBrowser(bytes);
  const sharedStrings: string[] = [];
  const ssBuf = zip.get("xl/sharedStrings.xml");
  if (ssBuf) {
    const ssXml = UTF8.decode(ssBuf);
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let m: RegExpExecArray | null;
    while ((m = siRe.exec(ssXml)) !== null) {
      const parts: string[] = [];
      const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
      let tm: RegExpExecArray | null;
      while ((tm = tRe.exec(m[1])) !== null) parts.push(unescapeXml(tm[1]));
      sharedStrings.push(parts.join(""));
    }
  }

  const sheetTargets: { name: string; path: string }[] = [];
  const wbBuf = zip.get("xl/workbook.xml");
  const relsBuf = zip.get("xl/_rels/workbook.xml.rels");
  if (wbBuf && relsBuf) {
    const relMap = new Map<string, string>();
    const relXml = UTF8.decode(relsBuf);
    const relRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/?>/g;
    let rm: RegExpExecArray | null;
    while ((rm = relRe.exec(relXml)) !== null) {
      let target = rm[2].replace(/^\/+/, "");
      if (!target.startsWith("xl/")) target = `xl/${target}`;
      relMap.set(rm[1], target);
    }
    const wbXml = UTF8.decode(wbBuf);
    const sheetRe = /<sheet\b([^>]+)\/?>/g;
    let sm: RegExpExecArray | null;
    while ((sm = sheetRe.exec(wbXml)) !== null) {
      const nameM = sm[1].match(/\bname="([^"]+)"/);
      const ridM = sm[1].match(/\br:id="([^"]+)"/);
      const target = ridM ? relMap.get(ridM[1]) : undefined;
      if (nameM && target && zip.has(target)) {
        sheetTargets.push({ name: unescapeXml(nameM[1]), path: target });
      }
    }
  }
  if (sheetTargets.length === 0) {
    for (const k of zip.keys()) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(k)) sheetTargets.push({ name: "Sheet1", path: k });
    }
  }
  if (sheetTargets.length === 0) throw new Error("未在 Excel 文件中找到有效工作表");

  let bestName = sheetTargets[0].name;
  let best = { headers: [] as string[], rows: [] as Record<string, string>[] };

  for (const sheet of sheetTargets) {
    const xmlBuf = zip.get(sheet.path);
    if (!xmlBuf) continue;
    const xml = UTF8.decode(xmlBuf);
    const matrix: string[][] = [];
    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let rowM: RegExpExecArray | null;
    while ((rowM = rowRe.exec(xml)) !== null) {
      const cells: string[] = [];
      const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      let cellM: RegExpExecArray | null;
      let autoCol = 0;
      while ((cellM = cellRe.exec(rowM[1])) !== null) {
        const refM = cellM[1].match(/\br="([A-Z]+)\d+"/i);
        const colIdx = refM ? colLettersToIndex(refM[1].toUpperCase()) : autoCol;
        autoCol = colIdx + 1;
        const typeM = cellM[1].match(/\bt="([^"]+)"/);
        const cellType = typeM ? typeM[1] : "";
        const body = cellM[2] ?? "";
        let val = "";
        if (cellType === "s") {
          const vM = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
          if (vM) val = sharedStrings[parseInt(vM[1].trim(), 10)] ?? "";
        } else if (cellType === "inlineStr") {
          const parts: string[] = [];
          const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
          let tm: RegExpExecArray | null;
          while ((tm = tRe.exec(body)) !== null) parts.push(unescapeXml(tm[1]));
          val = parts.join("");
        } else {
          const vM = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
          if (vM) val = unescapeXml(vM[1].trim());
        }
        while (cells.length <= colIdx) cells.push("");
        cells[colIdx] = val;
      }
      if (cells.some((c) => c.trim().length > 0)) matrix.push(cells);
    }
    const parsed = matrixToRecords(matrix);
    if (parsed.rows.length > best.rows.length) {
      best = parsed;
      bestName = sheet.name;
    }
  }
  return { sheetName: bestName, ...best };
}

function decodeChineseBytes(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return UTF8.decode(bytes.subarray(3));
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder("gb18030", { fatal: false }).decode(bytes);
    } catch {
      return UTF8.decode(bytes);
    }
  }
}

export function parseCsvInBrowser(bytes: Uint8Array): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const text = decodeChineseBytes(bytes).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const matrix: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === "," || ch === "\t") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) matrix.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) matrix.push(row);
  }
  return matrixToRecords(matrix);
}

function fastHash(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(4, "0").slice(0, 4);
}

function cleanStr(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}

function normKey(s: unknown): string {
  return cleanStr(s).replace(/[\s()（）【】[\]\-—·,，、。:：<>《》]+/g, "").toLowerCase();
}

function parseNum(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = cleanStr(v).replace(/[,，]/g, "");
  if (!s || /^(-|--|无|不限|暂无|null|none)$/i.test(s)) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function normEdu(raw: unknown): PostItem["education"] {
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

function normPol(raw: unknown, notes = ""): PostItem["politicalStatus"] {
  const s = cleanStr(raw);
  if (/不限|群众|无限制|团员/.test(s)) return "不限";
  if (s.includes("党员")) return "中共党员";
  if (/(?:限|要求|须为)中共(?:正式)?党员/.test(notes) && !notes.includes("不限")) return "中共党员";
  return "不限";
}

function normLevel(raw: unknown, dept: string, pos: string, isGk = false): PostItem["regionLevel"] {
  const text = `${cleanStr(raw)} ${dept} ${pos}`;
  if (isGk && /中央|部委/.test(text)) return "中央/部委";
  if (/中央|部委/.test(text)) return "中央/部委";
  if (/省直|省级|省厅|省局|省委|省政府|自治区直/.test(text) && !/县|乡|镇|街道|派出所/.test(text)) return "省直";
  if (/乡镇|街道|县委|县政府|区政府|派出所|税务所|基层/.test(text)) return "基层/县乡";
  return "市直";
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

function normCutoff(raw: unknown, scale: "100" | "200" | "300" = "200"): number | null {
  const v = parseNum(raw);
  if (v === null || v <= 20) return null;
  if (scale === "100") return v > 95 ? Number(v.toFixed(1)) : Number((v * 2).toFixed(1));
  if (scale === "300") return v <= 85 ? Number((v * 2).toFixed(1)) : Number(((v * 200) / 300).toFixed(1));
  if (v < 86) return Number((v * 2).toFixed(1));
  if (v > 180) return Number(((v * 200) / 300).toFixed(1));
  return Number(v.toFixed(1));
}

function buildCutoffs(y24: number | null, y25: number | null, y26: number | null) {
  const c24 = y24 && y24 > 0 ? Number(y24.toFixed(1)) : null;
  const c25 = y25 && y25 > 0 ? Number(y25.toFixed(1)) : null;
  const c26 = y26 && y26 > 0 ? Number(y26.toFixed(1)) : null;
  const recordedYears = [c24, c25, c26].filter((v) => v !== null).length;
  const latestYear: 2024 | 2025 | 2026 | undefined =
    c26 !== null ? 2026 : c25 !== null ? 2025 : c24 !== null ? 2024 : undefined;
  let provenanceLabel = "未公开逐岗进面分";
  if (c24 && c25 && c26) provenanceLabel = "24-26 三年官方实录";
  else if (c25 && c26) provenanceLabel = "25-26 两年官方实录";
  else if (c24 && c26) provenanceLabel = "24/26 两年官方实录";
  else if (c24 && c25) provenanceLabel = "24-25 两年官方实录";
  else if (c26) provenanceLabel = "2026 官方实录";
  else if (c25) provenanceLabel = "2025 官方实录";
  else if (c24) provenanceLabel = "2024 官方实录";

  const realCutoffs: PostRealCutoffs = {
    y2024: c24,
    y2025: c25,
    y2026: c26,
    recordedYears,
    ...(latestYear ? { latestYear } : {}),
    isEstimated: recordedYears === 0,
    provenanceLabel,
  };
  return {
    interviewCutoff2026: c26,
    interviewCutoff2025: c25 ?? c26 ?? c24 ?? 0,
    interviewCutoff2024: c24 && (c25 || c26) ? c24 : 0,
    interviewCutoff2023: 0,
    realCutoffs,
  };
}

const COL_PATTERNS: [string, RegExp][] = [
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

export async function parsePostTableInBrowser(
  filename: string,
  bytes: Uint8Array,
  options?: { defaultExamName?: string; defaultProvince?: string }
) {
  const parsed = filename.toLowerCase().endsWith(".xlsx")
    ? await parseXlsxInBrowser(bytes)
    : { sheetName: undefined, ...parseCsvInBrowser(bytes) };

  const detectedColumns: Record<string, string | undefined> = {};
  const used = new Set<string>();
  for (const [field, re] of COL_PATTERNS) {
    for (const h of parsed.headers) {
      if (used.has(h)) continue;
      if (re.test(h)) {
        detectedColumns[field] = h;
        used.add(h);
        break;
      }
    }
  }
  if (!detectedColumns.department) {
    detectedColumns.department = parsed.headers.find((h) => /单位|机关|部门|局|厅|委|院/.test(h));
  }
  if (!detectedColumns.positionName) {
    detectedColumns.positionName = parsed.headers.find(
      (h) => h !== detectedColumns.department && /职|岗|名称/.test(h)
    );
  }

  const baseExam =
    cleanStr(options?.defaultExamName) ||
    filename.replace(/\.(xlsx|csv)$/i, "").trim().slice(0, 48) ||
    "2027手机导入职位表";
  const defaultYear = Number(baseExam.match(/(20[2-3]\d)/)?.[1] || 2027);
  const defaultProv = cleanStr(options?.defaultProvince);

  const validPosts: PostItem[] = [];
  let skippedRows = 0;

  for (let i = 0; i < parsed.rows.length; i++) {
    const r = parsed.rows[i];
    const dept = detectedColumns.department ? cleanStr(r[detectedColumns.department]) : "";
    const bureau = detectedColumns.bureau ? cleanStr(r[detectedColumns.bureau]) : "";
    const pos = detectedColumns.positionName ? cleanStr(r[detectedColumns.positionName]) : "";
    if (!dept && !pos) {
      skippedRows++;
      continue;
    }
    const fullDept = (dept && bureau && bureau !== dept ? `${dept} · ${bureau}` : dept || bureau || "导入单位").slice(0, 90);
    const posName = (pos || "综合管理岗").slice(0, 90);
    const code = (detectedColumns.code ? cleanStr(r[detectedColumns.code]) : "") || `MOB${String(i + 1).padStart(5, "0")}`;
    const examName =
      (detectedColumns.examName ? cleanStr(r[detectedColumns.examName]) : "") ||
      (defaultProv && !baseExam.includes(defaultProv) ? `${defaultYear}${defaultProv}考招录` : baseExam);
    const examYear = Number(examName.match(/(20[2-3]\d)/)?.[1] || defaultYear);
    const notesRaw = detectedColumns.notes ? cleanStr(r[detectedColumns.notes]) : "";
    const quota = Math.max(1, Math.round(parseNum(detectedColumns.quota ? r[detectedColumns.quota] : "") ?? 1));
    const appRaw = parseNum(detectedColumns.applicants ? r[detectedColumns.applicants] : "");
    const ratioRaw = parseNum(detectedColumns.competitionRatio ? r[detectedColumns.competitionRatio] : "");
    const applicants = appRaw && appRaw > 0 ? Math.round(appRaw) : ratioRaw && ratioRaw > 0 ? Math.max(quota, Math.round(quota * ratioRaw)) : quota;
    const competitionRatio = Number(Math.max(0.5, ratioRaw && ratioRaw > 0 ? ratioRaw : applicants / quota).toFixed(1));
    const cf = buildCutoffs(
      normCutoff(detectedColumns.cutoff2024 ? r[detectedColumns.cutoff2024] : ""),
      normCutoff(detectedColumns.cutoff2025 ? r[detectedColumns.cutoff2025] : ""),
      normCutoff(detectedColumns.cutoff2026 ? r[detectedColumns.cutoff2026] : "")
    );
    const city =
      (detectedColumns.city ? cleanStr(r[detectedColumns.city]) : "") ||
      (defaultProv ? `${defaultProv}市` : "手机导入");
    const freshStr = `${detectedColumns.freshGrad ? cleanStr(r[detectedColumns.freshGrad]) : ""} ${notesRaw}`;
    const freshGradOnly = !/不限应届|非应届/.test(freshStr) && /(?:仅限|限|面向)(?:202[5678]年?)?应届|限应届/.test(freshStr);

    validPosts.push({
      id: `user-post-${fastHash(`${examName}|${code}|${fullDept}|${posName}`)}`,
      examName: examName.slice(0, 80),
      examYear,
      department: fullDept,
      positionName: posName,
      code: code.slice(0, 32),
      city: city.slice(0, 40),
      regionLevel: normLevel(detectedColumns.regionLevel ? r[detectedColumns.regionLevel] : "", fullDept, posName),
      quota,
      education: normEdu(detectedColumns.education ? r[detectedColumns.education] : ""),
      majors: parseMajors(detectedColumns.majors ? r[detectedColumns.majors] : ""),
      freshGradOnly,
      politicalStatus: normPol(detectedColumns.politicalStatus ? r[detectedColumns.politicalStatus] : "", notesRaw),
      minExpYears: Math.min(10, Math.max(0, Math.round(parseNum(detectedColumns.minExpYears ? r[detectedColumns.minExpYears] : "") ?? 0))),
      applicantCount2025: applicants,
      competitionRatio,
      ...cf,
      notes: (notesRaw || `手机端导入自 ${filename}`).slice(0, 220),
    });
  }

  return {
    sheetName: parsed.sheetName,
    headers: parsed.headers,
    detectedColumns,
    totalRows: parsed.rows.length,
    validPosts,
    skippedRows,
    warnings: validPosts.length === 0 ? ["未识别出有效职位行，请确认表格包含「部门/职位」列"] : [],
  };
}

const PROV_SCALE: Record<string, "100" | "200" | "300"> = {
  安徽: "100", 广东: "100", 贵州: "100", 黑龙江: "100", 河南: "100", 湖北: "100",
  湖南: "100", 辽宁: "100", 青海: "100", 山东: "100", 山西: "100", 云南: "100",
  陕西: "300", 宁夏: "300", 西藏: "300",
};

const PROV_CAPS: Record<string, string> = {
  北京: "北京市", 上海: "上海市", 天津: "天津市", 重庆: "重庆市", 江苏: "南京市",
  浙江: "杭州市", 广东: "广州市", 山东: "济南市", 河南: "郑州市", 四川: "成都市",
  湖北: "武汉市", 湖南: "长沙市", 安徽: "合肥市", 江西: "南昌市", 福建: "福州市",
  河北: "石家庄市", 山西: "太原市", 辽宁: "沈阳市", 吉林: "长春市", 黑龙江: "哈尔滨市",
  陕西: "西安市", 甘肃: "兰州市", 云南: "昆明市", 贵州: "贵阳市", 广西: "南宁市",
  海南: "海口市", 内蒙古: "呼和浩特市", 新疆: "乌鲁木齐市", 宁夏: "银川市", 青海: "西宁市", 西藏: "拉萨市",
};

export async function syncMegaPostsInBrowser(
  origFetch: typeof fetch,
  cb: { log: (m: string) => void; progress: (pct: number, stage: string) => void; signal: AbortSignal },
  options?: { githubMirror?: string }
): Promise<number> {
  const allPosts: PostItem[] = [];
  const mirror = (options?.githubMirror || "").trim().replace(/\/+$/, "");

  const fetchBytes = async (url: string): Promise<Uint8Array> => {
    const res = await origFetch(url, { signal: cb.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  };

  // 1. Download XxPuan 2027 latest National + Jiangsu + Shanghai + Tianjin via jsDelivr / GitHub mirror (CORS friendly!)
  cb.progress(10, "正在手机端拉取 2027 国考与江苏/上海/天津最新岗位表...");
  const fetchXxPuan = async (file: string): Promise<Record<string, unknown> | null> => {
    const urls = [
      `https://cdn.jsdelivr.net/gh/XxPuan/XxPuan.github.io@main/${file}`,
      ...(mirror ? [`${mirror}/https://raw.githubusercontent.com/XxPuan/XxPuan.github.io/main/${file}`] : []),
      `https://raw.githubusercontent.com/XxPuan/XxPuan.github.io/main/${file}`,
    ];
    for (const u of urls) {
      try {
        const res = await origFetch(u, { signal: cb.signal });
        if (!res.ok) continue;
        const txt = await res.text();
        const m = txt.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
        if (m) return JSON.parse(m[1]) as Record<string, unknown>;
      } catch {
        // try next
      }
    }
    return null;
  };

  const xxCovered = new Set<string>();
  const xxGk = await fetchXxPuan("job-data-gk.js");
  if (xxGk && Array.isArray(xxGk.posts)) {
    const S = Array.isArray(xxGk.S) ? (xxGk.S as string[]) : [];
    const list = xxGk.posts as Record<string, unknown>[];
    cb.log(`✓ 已拉取 2027 国考最新职位表：${list.length.toLocaleString()} 岗`);
    xxCovered.add("guokao");
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const dept = cleanStr(p.dp) || "中央国家机关";
      const bureau = cleanStr(p.ju);
      const posName = cleanStr(p.nm) || "综合管理岗";
      const fullDept = (bureau && bureau !== dept ? `${dept} · ${bureau}` : dept).slice(0, 90);
      const code = cleanStr(p.c) || `GK27${String(i + 1).padStart(5, "0")}`;
      const quota = Math.max(1, Math.round(parseNum(p.n) ?? 1));
      const lv = typeof p.lv === "number" && S[p.lv] ? S[p.lv] : "";
      const cf = buildCutoffs(null, null, null);
      allPosts.push({
        id: `real-post-${fastHash(`2027国家公务员考试|${code}|${fullDept}|${posName}`)}`,
        examName: "2027国家公务员考试",
        examYear: 2027,
        department: fullDept,
        positionName: posName.slice(0, 90),
        code: code.slice(0, 32),
        city: (cleanStr(p.cy) || cleanStr(p.lc) || cleanStr(p.pv) || "北京市").slice(0, 40),
        regionLevel: normLevel(lv, dept, posName, true),
        quota,
        education: normEdu(typeof p.ed === "number" ? S[p.ed] : p.ed),
        majors: parseMajors(p.mj),
        freshGradOnly: cleanStr(p.fr) === "1" || cleanStr(p.fr) === "2",
        politicalStatus: normPol(typeof p.pl === "number" ? S[p.pl] : p.pl, cleanStr(p.nt)),
        minExpYears: Math.round(parseNum(p.yr) ?? 0),
        applicantCount2025: quota,
        competitionRatio: 1,
        ...cf,
        notes: cleanStr(p.nt).slice(0, 200) || "2027 国考官方岗位",
      });
    }
  }

  for (const [file, prov, examName] of [
    ["job-data-sk.js", "江苏", "2027江苏省考"],
    ["job-data-sh.js", "上海", "2027上海市考"],
    ["job-data-tj.js", "天津", "2027天津市考"],
  ] as const) {
    const xx = await fetchXxPuan(file);
    if (xx && Array.isArray(xx.posts) && xx.posts.length > 0) {
      xxCovered.add(prov);
      const list = xx.posts as Record<string, unknown>[];
      cb.log(`✓ 已拉取 ${examName}：${list.length.toLocaleString()} 岗`);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const code = cleanStr(p.i) || `${prov}27${String(i + 1).padStart(5, "0")}`;
        const dept = (cleanStr(p.un) || `${prov}招录单位`).slice(0, 90);
        const posName = (cleanStr(p.nm) || "综合管理岗").slice(0, 90);
        const quota = Math.max(1, Math.round(parseNum(p.n) ?? 1));
        const ap = parseNum(p.ap);
        const applicants = ap && ap > 0 ? Math.round(ap) : quota;
        const cf = buildCutoffs(null, null, normCutoff(p.mn, "200"));
        allPosts.push({
          id: `real-post-${fastHash(`${examName}|${code}|${dept}|${posName}`)}`,
          examName,
          examYear: 2027,
          department: dept,
          positionName: posName,
          code: code.slice(0, 32),
          city: (cleanStr(p.cy) || cleanStr(p.dt) || PROV_CAPS[prov] || `${prov}市`).slice(0, 40),
          regionLevel: normLevel(p.lv, dept, posName),
          quota,
          education: normEdu(p.ed),
          majors: parseMajors(p.mj),
          freshGradOnly: cleanStr(p.fr) === "1" || cleanStr(p.fr) === "2",
          politicalStatus: normPol(p.pl, cleanStr(p.nt)),
          minExpYears: Math.round(parseNum(p.yr) ?? 0),
          applicantCount2025: applicants,
          competitionRatio: Number(Math.max(0.5, applicants / quota).toFixed(1)),
          ...cf,
          notes: cleanStr(p.nt).slice(0, 200) || cf.realCutoffs.provenanceLabel || examName,
        });
      }
    }
  }

  // 2. Download @ha7ch/kaogong-pro tarball from Alibaba npmmirror (fast in China!)
  cb.progress(32, "正在从国内阿里云镜像下载全国 31 省完整岗位包 (@ha7ch/kaogong-pro)...");
  let tgzBytes: Uint8Array | null = null;
  for (const reg of ["https://registry.npmmirror.com", "https://registry.npmjs.org"]) {
    try {
      const metaRes = await origFetch(`${reg}/@ha7ch/kaogong-pro/latest`, { signal: cb.signal });
      if (!metaRes.ok) continue;
      const meta = (await metaRes.json()) as { dist?: { tarball?: string } };
      if (!meta.dist?.tarball) continue;
      cb.log(`正在高速下载全国 31 省职位数据包（${reg}）...`);
      tgzBytes = await fetchBytes(meta.dist.tarball);
      break;
    } catch {
      cb.log(`镜像 ${reg} 暂不可达，尝试备用线路...`);
    }
  }

  if (tgzBytes) {
    cb.progress(54, "正在手机本机解压全国 31 省职位表与实录进面分...");
    const files = await extractTarGzInBrowser(tgzBytes);
    const readJsonGz = async (rel: string): Promise<unknown> => {
      const raw = files.get(`package/data/${rel}`);
      if (!raw) return null;
      const plain = rel.endsWith(".gz") ? await decompressStreamBytes(raw, "gzip") : raw;
      return JSON.parse(UTF8.decode(plain));
    };

    // Load 2026 & 2025 positions
    const pos26Raw = (await readJsonGz("positions/2026.json.gz")) as
      | Record<string, unknown>[]
      | { positions?: Record<string, unknown>[] }
      | null;
    const pos25Raw = (await readJsonGz("positions/2025.json.gz")) as
      | Record<string, unknown>[]
      | { positions?: Record<string, unknown>[] }
      | null;
    const p26 = Array.isArray(pos26Raw) ? pos26Raw : pos26Raw?.positions ?? [];
    const p25 = Array.isArray(pos25Raw) ? pos25Raw : pos25Raw?.positions ?? [];

    // Group latest positions per province
    const byProv = new Map<string, { year: number; list: Record<string, unknown>[] }>();
    for (const p of p26) {
      if (p.exam === "guokao") {
        if (!xxCovered.has("guokao")) {
          const cur = byProv.get("国家公务员") ?? { year: 2026, list: [] };
          cur.list.push(p);
          byProv.set("国家公务员", cur);
        }
      } else if (p.exam === "shengkao") {
        const prov = cleanStr(p.province);
        if (!prov || xxCovered.has(prov)) continue;
        const cur = byProv.get(prov) ?? { year: 2026, list: [] };
        cur.list.push(p);
        byProv.set(prov, cur);
      }
    }
    for (const p of p25) {
      if (p.exam !== "shengkao") continue;
      const prov = cleanStr(p.province);
      if (!prov || xxCovered.has(prov) || byProv.has(prov)) continue;
      const cur = byProv.get(prov) ?? { year: 2025, list: [] };
      cur.list.push(p);
      byProv.set(prov, cur);
    }

    // Load Guokao 2025/2026 cutoffs to enrich 2027 Guokao posts already added!
    const gk26Cut = new Map<string, number>();
    const gk25Cut = new Map<string, number>();
    const c26Json = (await readJsonGz("cutoffs/guokao-2026.json")) as {
      positions?: { position_id?: string; min_score?: number }[];
    } | null;
    for (const e of c26Json?.positions ?? []) {
      const nv = normCutoff(e.min_score, "200");
      if (e.position_id && nv) gk26Cut.set(cleanStr(e.position_id), nv);
    }
    const c25Json = (await readJsonGz("cutoffs/guokao-2025.json")) as {
      positions?: { position_id?: string; min_score?: number }[];
    } | null;
    for (const e of c25Json?.positions ?? []) {
      const nv = normCutoff(e.min_score, "200");
      if (e.position_id && nv) gk25Cut.set(cleanStr(e.position_id), nv);
    }

    // Backfill real cutoffs onto 2027 Guokao posts by code
    for (const post of allPosts) {
      if (post.examName !== "2027国家公务员考试") continue;
      const sc26 = gk26Cut.get(post.code) ?? null;
      const sc25 = gk25Cut.get(post.code) ?? null;
      if (sc26 || sc25) {
        Object.assign(post, buildCutoffs(null, sc25, sc26));
      }
    }

    cb.progress(72, "正在组装全国 31 省职位卡片...");
    for (const [prov, { year, list }] of byProv.entries()) {
      const scale = PROV_SCALE[prov] ?? "200";
      const examName = prov === "国家公务员" ? `${year}国家公务员考试` : `${year}${prov}省考`;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const dept = cleanStr(p.dept_name) || `${prov}招录单位`;
        const bureau = cleanStr(p.bureau);
        const posName = (cleanStr(p.position_name) || "综合管理岗").slice(0, 90);
        const fullDept = (bureau && bureau !== dept ? `${dept} · ${bureau}` : dept).slice(0, 90);
        const code = cleanStr(p.id) || `${prov}${year}${String(i + 1).padStart(5, "0")}`;
        const quota = Math.max(1, Math.round(parseNum(p.headcount ?? p.quota) ?? 1));
        const sc26 = prov === "国家公务员" ? gk26Cut.get(code) ?? null : null;
        const sc25 = prov === "国家公务员" ? gk25Cut.get(code) ?? null : null;
        const cf = buildCutoffs(null, sc25, sc26);
        const normSc = normCutoff(p.min_score, scale);
        if (normSc && !cf.realCutoffs.y2026) {
          Object.assign(cf, buildCutoffs(null, year === 2025 ? normSc : null, year === 2026 ? normSc : null));
        }
        allPosts.push({
          id: `real-post-${fastHash(`${examName}|${code}|${fullDept}|${posName}`)}`,
          examName,
          examYear: year,
          department: fullDept,
          positionName: posName,
          code: code.slice(0, 32),
          city: (cleanStr(p.work_location || p.city) || PROV_CAPS[prov] || `${prov}市`).slice(0, 40),
          regionLevel: normLevel(p.org_level, dept, posName, prov === "国家公务员"),
          quota,
          education: normEdu(p.education),
          majors: parseMajors(p.major),
          freshGradOnly: cleanStr(p.fresh_grad) === "true" || cleanStr(p.fresh_grad) === "1",
          politicalStatus: normPol(p.political, cleanStr(p.remarks)),
          minExpYears: Math.round(parseNum(p.work_exp) ?? 0),
          applicantCount2025: quota,
          competitionRatio: 1,
          ...cf,
          notes: cleanStr(p.remarks).slice(0, 200) || cf.realCutoffs.provenanceLabel || examName,
        });
      }
    }
    cb.log(`✓ 已解压整合全国 ${byProv.size + xxCovered.size} 考区：共 ${allPosts.length.toLocaleString()} 个真实岗位`);
  }

  if (allPosts.length === 0) {
    throw new Error("手机当前无法连接外部数据源，请检查网络或切换镜像线路后重试");
  }

  cb.progress(86, `正在将 ${allPosts.length.toLocaleString()} 条岗位写入手机本机 IndexedDB...`);
  await upsertMobilePosts(allPosts);
  cb.progress(100, `🎉 手机本机岗位库已满血武装：${allPosts.length.toLocaleString()} 岗！`);
  return allPosts.length;
}
