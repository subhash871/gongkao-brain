import zlib from "node:zlib";

/**
 * Pure-Node zero-dependency archive & spreadsheet decoders:
 * - .tar.gz (USTAR / PAX / GNU long name)
 * - .zip (Central Directory Store + Deflate)
 * - .xlsx (OOXML sharedStrings + worksheet XML with auto header detection)
 * - .csv (UTF-8 / GB18030 auto-detection + RFC 4180 quoting)
 */

export function extractTarGzFiles(gzBuf: Buffer): Map<string, Buffer> {
  const tarBuf = zlib.gunzipSync(gzBuf);
  const files = new Map<string, Buffer>();

  let offset = 0;
  let nextLongName: string | null = null;

  while (offset + 512 <= tarBuf.length) {
    const header = tarBuf.subarray(offset, offset + 512);
    // Two zero blocks signal end of archive
    let allZero = true;
    for (let i = 0; i < 512; i++) {
      if (header[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    const rawName = readNullStr(header, 0, 100);
    const sizeOctal = readNullStr(header, 124, 12).trim();
    const size = parseInt(sizeOctal, 8) || 0;
    const typeFlag = String.fromCharCode(header[156] || 48);
    const prefix = readNullStr(header, 345, 155);

    const dataStart = offset + 512;
    const dataEnd = Math.min(tarBuf.length, dataStart + size);
    const dataBlock = tarBuf.subarray(dataStart, dataEnd);
    const paddedSize = Math.ceil(size / 512) * 512;
    offset = dataStart + paddedSize;

    if (typeFlag === "L") {
      // GNU long filename
      nextLongName = dataBlock.toString("utf8").replace(/\0+$/, "");
      continue;
    }

    if (typeFlag === "x" || typeFlag === "g") {
      // PAX extended header
      const paxText = dataBlock.toString("utf8");
      const m = paxText.match(/\d+\s+path=([^\n]+)/);
      if (m && typeFlag === "x") {
        nextLongName = m[1].trim();
      }
      continue;
    }

    const fullName = (nextLongName ?? (prefix ? `${prefix}/${rawName}` : rawName))
      .replace(/^\.\//, "")
      .replace(/\\/g, "/");
    nextLongName = null;

    if (typeFlag === "0" || typeFlag === "\0" || typeFlag === "") {
      if (fullName && !fullName.endsWith("/")) {
        files.set(fullName, Buffer.from(dataBlock));
      }
    }
  }

  return files;
}

function readNullStr(buf: Buffer, start: number, len: number): string {
  const slice = buf.subarray(start, start + len);
  const zero = slice.indexOf(0);
  return (zero >= 0 ? slice.subarray(0, zero) : slice).toString("utf8");
}

export function extractZipFiles(zipBuf: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuf.length - 65557);
  for (let i = zipBuf.length - 22; i >= minOffset; i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("无效的 ZIP / XLSX 文件格式（未找到中央目录）");
  }

  const cdCount = zipBuf.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
  let pos = cdOffset;

  for (let idx = 0; idx < cdCount; idx++) {
    if (pos + 46 > zipBuf.length || zipBuf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = zipBuf.readUInt16LE(pos + 10);
    const compSize = zipBuf.readUInt32LE(pos + 20);
    const nameLen = zipBuf.readUInt16LE(pos + 28);
    const extraLen = zipBuf.readUInt16LE(pos + 30);
    const commentLen = zipBuf.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(pos + 42);
    const name = zipBuf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8").replace(/\\/g, "/");
    pos += 46 + nameLen + extraLen + commentLen;

    if (!name || name.endsWith("/")) continue;
    if (localHeaderOffset + 30 > zipBuf.length) continue;
    const lNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const lExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compSlice = zipBuf.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(name, Buffer.from(compSlice));
    } else if (method === 8) {
      files.set(name, zlib.inflateRawSync(compSlice));
    }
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
  for (let i = 0; i < letters.length; i++) {
    num = num * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, num - 1);
}

const HEADER_SIGNAL_RE =
  /部门|机关|单位|职位|岗位|代码|编码|人数|招录|招考|专业|学历|政治面貌|工作地|考区|进面|报录|备注/;

function pickHeaderRowIndex(matrix: string[][]): number {
  const limit = Math.min(matrix.length, 10);
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < limit; i++) {
    const row = matrix[i];
    const nonEmpty = row.filter((c) => c.trim().length > 0);
    if (nonEmpty.length < 2) continue;
    let hits = 0;
    for (const cell of nonEmpty) {
      if (HEADER_SIGNAL_RE.test(cell)) hits++;
    }
    const score = hits * 10 + Math.min(nonEmpty.length, 12);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function matrixToRecords(matrix: string[][]): {
  headers: string[];
  rows: Record<string, string>[];
} {
  if (matrix.length === 0) return { headers: [], rows: [] };
  const headerIdx = pickHeaderRowIndex(matrix);
  const rawHeaders = matrix[headerIdx].map((h, i) => {
    const clean = h.replace(/\s+/g, " ").trim();
    return clean || `列${i + 1}`;
  });

  // Ensure unique header names
  const seen = new Map<string, number>();
  const headers = rawHeaders.map((h) => {
    const count = seen.get(h) ?? 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });

  const rows: Record<string, string>[] = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const line = matrix[r];
    if (!line || line.every((c) => !c || !c.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = (line[c] ?? "").trim();
    }
    rows.push(obj);
  }
  return { headers, rows };
}

export function parseXlsxRows(xlsxBuf: Buffer): {
  sheetName: string;
  headers: string[];
  rows: Record<string, string>[];
} {
  const zip = extractZipFiles(xlsxBuf);
  const wbBuf = zip.get("xl/workbook.xml");
  const relsBuf = zip.get("xl/_rels/workbook.xml.rels");

  // Parse sharedStrings.xml if present
  const sharedStrings: string[] = [];
  const ssBuf = zip.get("xl/sharedStrings.xml");
  if (ssBuf) {
    const ssXml = ssBuf.toString("utf8");
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let m: RegExpExecArray | null;
    while ((m = siRe.exec(ssXml)) !== null) {
      const inner = m[1];
      const parts: string[] = [];
      const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
      let tm: RegExpExecArray | null;
      while ((tm = tRe.exec(inner)) !== null) {
        parts.push(unescapeXml(tm[1]));
      }
      sharedStrings.push(parts.join(""));
    }
  }

  // Resolve sheets list
  const sheetTargets: { name: string; path: string }[] = [];
  if (wbBuf && relsBuf) {
    const relsXml = relsBuf.toString("utf8");
    const relMap = new Map<string, string>();
    const relRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/?>/g;
    let rm: RegExpExecArray | null;
    while ((rm = relRe.exec(relsXml)) !== null) {
      let target = rm[2].replace(/^\/+/, "");
      if (!target.startsWith("xl/")) target = `xl/${target}`;
      relMap.set(rm[1], target);
    }

    const wbXml = wbBuf.toString("utf8");
    const sheetRe = /<sheet\b([^>]+)\/?>/g;
    let sm: RegExpExecArray | null;
    while ((sm = sheetRe.exec(wbXml)) !== null) {
      const attrs = sm[1];
      const nameM = attrs.match(/\bname="([^"]+)"/);
      const ridM = attrs.match(/\br:id="([^"]+)"/);
      if (nameM && ridM) {
        const target = relMap.get(ridM[1]);
        if (target && zip.has(target)) {
          sheetTargets.push({ name: unescapeXml(nameM[1]), path: target });
        }
      }
    }
  }

  if (sheetTargets.length === 0) {
    for (const key of zip.keys()) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(key)) {
        sheetTargets.push({ name: key.split("/").pop() || "Sheet1", path: key });
      }
    }
  }

  if (sheetTargets.length === 0) {
    throw new Error("未在 Excel (.xlsx) 文件中找到有效工作表");
  }

  // Parse all sheets and pick the sheet with the most valid rows (official workbooks often put instructions on Sheet 1 and positions on Sheet 2!)
  let bestSheetName = sheetTargets[0].name;
  let bestResult: { headers: string[]; rows: Record<string, string>[] } = {
    headers: [],
    rows: [],
  };

  for (const sheet of sheetTargets) {
    const xmlBuf = zip.get(sheet.path);
    if (!xmlBuf) continue;
    const xml = xmlBuf.toString("utf8");
    const matrix: string[][] = [];

    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let rowM: RegExpExecArray | null;
    while ((rowM = rowRe.exec(xml)) !== null) {
      const rowXml = rowM[1];
      const cells: string[] = [];
      const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      let cellM: RegExpExecArray | null;
      let autoCol = 0;

      while ((cellM = cellRe.exec(rowXml)) !== null) {
        const attrs = cellM[1];
        const body = cellM[2] ?? "";
        const refM = attrs.match(/\br="([A-Z]+)\d+"/i);
        const colIdx = refM ? colLettersToIndex(refM[1].toUpperCase()) : autoCol;
        autoCol = colIdx + 1;

        const typeM = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeM ? typeM[1] : "";

        let val = "";
        if (cellType === "s") {
          const vM = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
          if (vM) {
            const idx = parseInt(vM[1].trim(), 10);
            val = Number.isFinite(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : "";
          }
        } else if (cellType === "inlineStr") {
          const parts: string[] = [];
          const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
          let tm: RegExpExecArray | null;
          while ((tm = tRe.exec(body)) !== null) {
            parts.push(unescapeXml(tm[1]));
          }
          val = parts.join("");
        } else {
          const vM = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
          if (vM) val = unescapeXml(vM[1].trim());
        }

        while (cells.length <= colIdx) cells.push("");
        cells[colIdx] = val;
      }

      if (cells.some((c) => c.trim().length > 0)) {
        matrix.push(cells);
      }
    }

    const parsed = matrixToRecords(matrix);
    if (parsed.rows.length > bestResult.rows.length) {
      bestResult = parsed;
      bestSheetName = sheet.name;
    }
  }

  return { sheetName: bestSheetName, ...bestResult };
}

export function decodeChineseFriendlyText(buf: Buffer): string {
  // Check UTF-8 BOM
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString("utf8");
  }
  // Strict UTF-8 check first
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    return decoder.decode(buf);
  } catch {
    // Fallback to GB18030 (covers GBK / GB2312 exported by Excel on Chinese Windows!)
    try {
      const gbk = new TextDecoder("gb18030", { fatal: false });
      return gbk.decode(buf);
    } catch {
      return buf.toString("utf8");
    }
  }
}

export function parseCsvRows(csvBuf: Buffer): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const text = decodeChineseFriendlyText(csvBuf).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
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
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === "," || ch === "\t") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) matrix.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) matrix.push(row);
  }

  return matrixToRecords(matrix);
}
