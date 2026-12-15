"use client";

import type {
  CompleteExamPaper,
  MaterialTable,
  OptionKey,
  QuestionOption,
  XingceModule,
  XingceQuestion,
} from "@/types/domain";
import { upsertMobilePapers, upsertMobileQuestions } from "./idb-store";

export interface GwyCatalogEntry {
  path: string;
  province: string;
  year: number;
  name: string;
  size: number;
}

export type XingceSyncScope = "recent" | "full" | "all";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

function hashStr(s: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619);
    h2 = Math.imul(h2 ^ (ch + i), 2654435761);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(4, "0").slice(0, 4);
}

function encodeRepoPath(relPath: string): string {
  return relPath
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function buildRawFileUrl(relPath: string, mirrorPrefix: string): string {
  const raw = `https://raw.githubusercontent.com/ProfessorZhi/gwy-zhenti/main/${encodeRepoPath(relPath)}`;
  const cleanMirror = mirrorPrefix.trim().replace(/\/+$/, "");
  return cleanMirror ? `${cleanMirror}/${raw}` : raw;
}

function resolveRelativeRepoPath(mdPath: string, relImg: string): string {
  const cleaned = relImg.trim().replace(/^<|>$/g, "").replace(/^\.\//, "");
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  const dirParts = mdPath.split("/").slice(0, -1);
  for (const seg of cleaned.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") dirParts.pop();
    else dirParts.push(seg);
  }
  return dirParts.join("/");
}

function mapModuleLabel(label: string): XingceModule | null {
  if (label.includes("政治")) return "zhengzhi";
  if (label.includes("常识")) return "changshi";
  if (label.includes("言语")) return "yanyu";
  if (label.includes("数量") || label.includes("数字推理")) return "shuliang";
  if (label.includes("判断")) return "panduan";
  if (label.includes("资料")) return "ziliao";
  return null;
}

function parseOverviewModuleRanges(md: string): { mod: XingceModule; start: number; end: number }[] {
  const ranges: { mod: XingceModule; start: number; end: number }[] = [];
  const rowRe = /^\|\s*([^|\n]+?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*[–—\-~～]\s*(\d+)\s*\|/gm;
  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(md)) !== null) {
    const mod = mapModuleLabel(m[1]);
    const start = Number(m[3]);
    const end = Number(m[4]);
    if (mod && start > 0 && end >= start) {
      ranges.push({ mod, start, end });
    }
  }
  return ranges;
}

function inferModuleFallback(stem: string, tag: string, hasMaterial: boolean): XingceModule {
  const hay = `${tag} ${stem}`;
  if (hasMaterial && /同比|环比|比重|百分点|亿元|万吨|基期|现期|增长量|增长率|平均数|顺差|逆差/.test(hay)) {
    return "ziliao";
  }
  if (/习近平|中国式现代化|新质生产力|二十届|党中央|党的领导|马克思主义|唯物/.test(hay)) {
    return "zhengzhi";
  }
  if (/图形|削弱|加强|质疑|支持|推出|类比推理|根据上述定义|填入问号处|外表面展开图|六面体/.test(hay)) {
    return "panduan";
  }
  if (/填入画横线|依次填入|文段意在|这段文字|最恰当|最适合填入|重新排列/.test(hay)) {
    return "yanyu";
  }
  if (/甲乙|工程|速度|千米|概率|排列|组合|利润|售价|进价|折扣|浓度|年龄|多少元|多少天/.test(hay)) {
    return "shuliang";
  }
  return "changshi";
}

function cleanMdText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\\~/g, "~")
    .replace(/<ins[^>]*>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/ins>/gi, "______")
    .replace(/<u[^>]*>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/u>/gi, "______")
    .replace(/<u[^>]*>([^<]{1,24})<\/u>/gi, "「$1」")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:p|div|span|strong|b|em|i|u|ins|sup|sub|font)(?:\s+[^>]*)?>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractImagesFromMarkdown(
  raw: string,
  mdPath: string,
  mirrorPrefix: string
): { text: string; images: string[] } {
  const images: string[] = [];
  const text = raw.replace(/!\[[^\]]*\]\(([^)\n]+)\)/g, (_, rawRel: string) => {
    const trimmed = rawRel.trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) {
      images.push(trimmed);
    } else {
      const repoRel = resolveRelativeRepoPath(mdPath, trimmed);
      images.push(buildRawFileUrl(repoRel, mirrorPrefix));
    }
    return "";
  });
  return { text, images };
}

function extractMaterialTable(raw: string): { text: string; table?: MaterialTable } {
  const lines = raw.split("\n");
  const out: string[] = [];
  let table: MaterialTable | undefined;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (
      !table &&
      line.startsWith("|") &&
      line.endsWith("|") &&
      i + 1 < lines.length &&
      /^\|[\s:|\-]+\|$/.test(lines[i + 1].trim())
    ) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = parseCells(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      if (headers.length >= 2 && rows.length >= 1) {
        table = {
          title: "统计资料表",
          headers,
          rows,
        };
        continue;
      }
    }
    out.push(lines[i]);
    i++;
  }

  return { text: out.join("\n"), table };
}

export function parseGwyPaperMarkdown(
  md: string,
  entry: GwyCatalogEntry,
  mirrorPrefix: string
): CompleteExamPaper | null {
  const normalized = md.replace(/\r\n/g, "\n");
  const ranges = parseOverviewModuleRanges(normalized);

  // Locate body start (`## 题目` or first `### 第 1 题`)
  const bodyStartIdx = normalized.search(/^##\s*题目\b/m);
  const body = bodyStartIdx >= 0 ? normalized.slice(bodyStartIdx) : normalized;

  // Split into sequential blocks of `## 材料 ...`, `## <module>`, and `### 第 N 题`
  const tokenRe = /^(##\s+[^\n]+|###\s+第\s*\d+\s*题[^\n]*)/gm;
  const markers: { idx: number; header: string }[] = [];
  let mk: RegExpExecArray | null;
  while ((mk = tokenRe.exec(body)) !== null) {
    markers.push({ idx: mk.index, header: mk[1].trim() });
  }
  if (markers.length === 0) return null;

  let activeMaterialText: string | undefined;
  let activeMaterialImages: string[] | undefined;
  let activeMaterialTable: MaterialTable | undefined;
  let activeMaterialModule: XingceModule | null = null;
  let activeSectionModule: XingceModule | null = null;

  const questions: XingceQuestion[] = [];
  const moduleCounts: Partial<Record<XingceModule, number>> = {};
  let hasImages = false;

  for (let i = 0; i < markers.length; i++) {
    const cur = markers[i];
    const nextIdx = i + 1 < markers.length ? markers[i + 1].idx : body.length;
    const chunk = body.slice(cur.idx + cur.header.length, nextIdx).trim();

    if (cur.header.startsWith("## ")) {
      const title = cur.header.replace(/^##\s+/, "").trim();
      if (/^材料\b/.test(title)) {
        const { text: noImg, images } = extractImagesFromMarkdown(chunk, entry.path, mirrorPrefix);
        const { text: noTbl, table } = extractMaterialTable(noImg);
        activeMaterialText = cleanMdText(noTbl) || undefined;
        activeMaterialImages = images.length > 0 ? images : undefined;
        activeMaterialTable = table;
        activeMaterialModule = null; // bound on first question using it
        if (images.length > 0) hasImages = true;
      } else {
        const mapped = mapModuleLabel(title);
        if (mapped) activeSectionModule = mapped;
        // New non-material section clears previous shared material
        activeMaterialText = undefined;
        activeMaterialImages = undefined;
        activeMaterialTable = undefined;
        activeMaterialModule = null;
      }
      continue;
    }

    // Parse `### 第 N 题`
    const qNoMatch = cur.header.match(/第\s*(\d+)\s*题/);
    const qNo = qNoMatch ? Number(qNoMatch[1]) : questions.length + 1;

    // Extract `<details>...</details>` answer & analysis block
    const detailsMatch = chunk.match(/<details>[\s\S]*?<\/details>/i);
    const detailsBlock = detailsMatch ? detailsMatch[0] : "";
    const preDetails = detailsMatch ? chunk.slice(0, detailsMatch.index).trim() : chunk;

    // Parse answer
    const ansMatch =
      detailsBlock.match(/\*\*参考答案[^*\n]*\*\*\s*\n+\s*([A-D])\b/i) ||
      detailsBlock.match(/(?:正确答案|参考答案|答案)[：:\s\*]*([A-D])\b/i) ||
      detailsBlock.match(/故正确答案为\s*([A-D])\b/i);
    if (!ansMatch) continue;
    const answer = ansMatch[1].toUpperCase() as OptionKey;

    // Parse official analysis & subType tag
    const analysisMatch = detailsBlock.match(/\*\*解析\*\*\s*\n+([\s\S]*?)(?:\n\*\*(?:考点|来源)\*\*|<\/details>|$)/);
    const rawAnalysis = analysisMatch ? analysisMatch[1] : "";
    const { text: analysisNoImg } = extractImagesFromMarkdown(rawAnalysis, entry.path, mirrorPrefix);
    const officialAnalysis = cleanMdText(analysisNoImg);

    const tagMatch = detailsBlock.match(/\*\*考点\*\*[：:\s]*([^\n<]+)/);
    const rawTag = tagMatch ? tagMatch[1].trim().split(/[、,，/]/)[0].trim() : "";

    // Split options A / B / C / D from preDetails
    const optRe = /(?:^|\n)\s*([A-D])\.\s*/g;
    const optMatches: { key: OptionKey; start: number; contentStart: number }[] = [];
    let om: RegExpExecArray | null;
    while ((om = optRe.exec(preDetails)) !== null) {
      optMatches.push({
        key: om[1].toUpperCase() as OptionKey,
        start: om.index,
        contentStart: om.index + om[0].length,
      });
    }
    let bestSeq: typeof optMatches | null = null;
    for (let k = 0; k <= optMatches.length - 4; k++) {
      if (
        optMatches[k].key === "A" &&
        optMatches[k + 1].key === "B" &&
        optMatches[k + 2].key === "C" &&
        optMatches[k + 3].key === "D"
      ) {
        bestSeq = optMatches.slice(k, k + 4);
      }
    }
    if (!bestSeq) continue;

    const rawStem = preDetails.slice(0, bestSeq[0].start);
    const { text: stemNoImg, images: stemImages } = extractImagesFromMarkdown(
      rawStem,
      entry.path,
      mirrorPrefix
    );
    const stem = cleanMdText(stemNoImg);
    if (!stem && stemImages.length === 0) continue;
    if (stemImages.length > 0) hasImages = true;

    const options: QuestionOption[] = bestSeq.map((item, idx) => {
      const end = idx < 3 ? bestSeq![idx + 1].start : preDetails.length;
      const rawOpt = preDetails.slice(item.contentStart, end);
      const { text: optNoImg, images: optImgs } = extractImagesFromMarkdown(
        rawOpt,
        entry.path,
        mirrorPrefix
      );
      if (optImgs.length > 0) hasImages = true;
      return {
        key: item.key,
        text: cleanMdText(optNoImg) || item.key,
        ...(optImgs[0] ? { image: optImgs[0] } : {}),
      };
    });

    // Resolve module from overview ranges first!
    let mod: XingceModule | null = null;
    for (const r of ranges) {
      if (qNo >= r.start && qNo <= r.end) {
        mod = r.mod;
        break;
      }
    }
    if (!mod) mod = activeSectionModule;
    if (!mod) {
      mod = inferModuleFallback(
        stem,
        rawTag,
        Boolean(activeMaterialText || activeMaterialTable || activeMaterialImages)
      );
    }

    // Clear active shared material if module changed (e.g. from yanyu reading to shuliang)
    if (activeMaterialModule && activeMaterialModule !== mod) {
      activeMaterialText = undefined;
      activeMaterialImages = undefined;
      activeMaterialTable = undefined;
      activeMaterialModule = null;
    } else if (
      (activeMaterialText || activeMaterialTable || activeMaterialImages) &&
      !activeMaterialModule
    ) {
      activeMaterialModule = mod;
    }

    const subType =
      rawTag.slice(0, 24) ||
      (stemImages.length > 0 && mod === "panduan" ? "图形推理" : `${mod === "ziliao" ? "资料分析" : "综合专项"}`);

    const paperSlug = `mob-${entry.year}-${hashStr(entry.path)}`;
    const qId = `${paperSlug}-q${qNo}`;
    const fastSummary =
      officialAnalysis.split("\n").find((l) => l.trim().length > 10)?.slice(0, 160) ||
      `正确答案为 ${answer}，详见完整解析。`;

    const traps: Record<OptionKey, string> = {
      A: answer === "A" ? "正确选项，详见完整逐项解析。" : "干扰项，请对照完整解析核对排除依据。",
      B: answer === "B" ? "正确选项，详见完整逐项解析。" : "干扰项，请对照完整解析核对排除依据。",
      C: answer === "C" ? "正确选项，详见完整逐项解析。" : "干扰项，请对照完整解析核对排除依据。",
      D: answer === "D" ? "正确选项，详见完整逐项解析。" : "干扰项，请对照完整解析核对排除依据。",
    };

    moduleCounts[mod] = (moduleCounts[mod] ?? 0) + 1;

    questions.push({
      id: qId,
      module: mod,
      subType,
      source: `${entry.name} · 第${qNo}题`,
      difficulty: 3,
      standardTimeSec: mod === "ziliao" || mod === "shuliang" ? 70 : mod === "panduan" ? 55 : 45,
      questionNo: qNo,
      ...(activeMaterialText ? { material: activeMaterialText } : {}),
      ...(activeMaterialImages ? { materialImages: activeMaterialImages } : {}),
      ...(activeMaterialTable ? { materialTable: activeMaterialTable } : {}),
      stem: stem || "请观察题干图形，选择最合适的一项：",
      ...(stemImages.length > 0 ? { stemImages } : {}),
      options,
      answer,
      officialAnalysis: officialAnalysis || `本题参考答案为 ${answer}。`,
      analysis: {
        trigger5s: `【${subType}】先抓题干设问词与核心限定，结合考点快速定位破题口。`,
        triggerKeywords: [subType, entry.province, `${entry.year}年`],
        fastSolve: fastSummary,
        traps,
      },
      isCustom: true,
    });
  }

  if (questions.length < 15) return null;

  const expected = ranges.reduce((mx, r) => Math.max(mx, r.end), questions.length);
  return {
    id: `mob-real-${entry.year}-${hashStr(entry.path)}`,
    name: entry.name,
    province: entry.province,
    examYear: entry.year,
    examType: entry.province === "国考" ? "国考完整原卷" : `${entry.province}省考真题卷`,
    expectedQuestions: expected,
    actualQuestions: questions.length,
    isComplete: questions.length >= Math.min(expected, 90),
    hasImages,
    durationMinutes: questions.length >= 115 ? 120 : Math.max(60, Math.round(questions.length * 0.9)),
    source: "ProfessorZhi/gwy-zhenti",
    modules: moduleCounts,
    questions,
  };
}

export async function syncMegaXingceInBrowser(
  origFetch: typeof fetch,
  cb: {
    log: (m: string) => void;
    progress: (pct: number, stage: string) => void;
    signal: AbortSignal;
  },
  options?: { githubMirror?: string; scope?: XingceSyncScope }
): Promise<{ papers: number; questions: number }> {
  const scope: XingceSyncScope = options?.scope ?? "full";
  const mirror = (options?.githubMirror || "").trim().replace(/\/+$/, "");

  cb.progress(3, "正在读取内置 406 套全国历年行测真题目录...");
  const catRes = await origFetch("/mobile-pack/gwy-catalog.json", {
    cache: "no-store",
    signal: cb.signal,
  });
  if (!catRes.ok) {
    throw new Error("未找到内置真题目录 /mobile-pack/gwy-catalog.json");
  }
  const allEntries = (await catRes.json()) as GwyCatalogEntry[];
  const minYear = scope === "recent" ? 2024 : scope === "all" ? 2018 : 2020;
  const targets = allEntries.filter((e) => e.year >= minYear);

  cb.log(
    `准备在手机端并发拉取 ${minYear}–2026 全国历年行测原卷：共 ${targets.length} 套（线路：${
      mirror || "GitHub 直连"
    }）`
  );

  const fetchPaperMd = async (entry: GwyCatalogEntry): Promise<string | null> => {
    const urls = [buildRawFileUrl(entry.path, mirror)];
    if (mirror) {
      urls.push(buildRawFileUrl(entry.path, ""));
    }
    for (const url of urls) {
      try {
        const r = await origFetch(url, { signal: cb.signal });
        if (r.ok) {
          const text = await r.text();
          if (text.length > 1000) return text;
        }
      } catch {
        if (cb.signal.aborted) throw new Error("用户中止了同步任务");
      }
    }
    return null;
  };

  const CONCURRENCY = 8;
  let cursor = 0;
  let completed = 0;
  let failed = 0;
  let totalPapersSaved = 0;
  let totalQuestionsSaved = 0;
  const seenStemFingerprints = new Set<string>();

  const pendingPapers: CompleteExamPaper[] = [];
  const pendingQuestions: XingceQuestion[] = [];

  const flushBatch = async () => {
    if (pendingPapers.length > 0) {
      const pBatch = pendingPapers.splice(0, pendingPapers.length);
      await upsertMobilePapers(pBatch);
      totalPapersSaved += pBatch.length;
    }
    if (pendingQuestions.length > 0) {
      const qBatch = pendingQuestions.splice(0, pendingQuestions.length);
      await upsertMobileQuestions(qBatch);
      totalQuestionsSaved += qBatch.length;
    }
  };

  const worker = async () => {
    while (true) {
      if (cb.signal.aborted) return;
      const idx = cursor++;
      if (idx >= targets.length) return;
      const entry = targets[idx];
      const md = await fetchPaperMd(entry);
      completed++;
      if (md) {
        const paper = parseGwyPaperMarkdown(md, entry, mirror);
        if (paper) {
          pendingPapers.push(paper);
          for (const q of paper.questions) {
            const fp = `${q.module}|${q.stem.replace(/\s+/g, "").slice(0, 60)}|${q.options
              .map((o) => o.text.slice(0, 12))
              .join("")}`;
            if (!seenStemFingerprints.has(fp)) {
              seenStemFingerprints.add(fp);
              pendingQuestions.push(q);
            }
          }
        }
      } else {
        failed++;
      }

      if (pendingPapers.length >= 12) {
        await flushBatch();
      }
      if (completed % 6 === 0 || completed === targets.length) {
        const pct = 5 + Math.round((completed / targets.length) * 90);
        cb.progress(
          pct,
          `正在手机端同步真题原卷：${completed}/${targets.length} 套（已入库 ${(
            totalQuestionsSaved + pendingQuestions.length
          ).toLocaleString()} 道去重真题）...`
        );
      }
      if (completed % 25 === 0) {
        cb.log(
          `进度 ${completed}/${targets.length} 套：已入库 ${
            totalPapersSaved + pendingPapers.length
          } 套原卷 · ${(totalQuestionsSaved + pendingQuestions.length).toLocaleString()} 道去重真题`
        );
      }
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  if (cb.signal.aborted) throw new Error("同步任务已被用户中止");

  await flushBatch();

  if (totalPapersSaved === 0) {
    throw new Error("未能拉取到任何真题试卷，请检查手机网络或切换镜像线路后重试");
  }

  cb.log(
    `✓ 手机本机行测大题库同步完成：${totalPapersSaved} 套完整原卷 · ${totalQuestionsSaved.toLocaleString()} 道去重真题（跳过 ${failed} 份不可达）`
  );
  cb.progress(
    100,
    `🎉 已装入 ${totalPapersSaved} 套原卷 + ${totalQuestionsSaved.toLocaleString()} 道行测真题！`
  );
  return { papers: totalPapersSaved, questions: totalQuestionsSaved };
}
