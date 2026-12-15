"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  Database,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Highlighter,
  History,
  ImagePlus,
  LayoutGrid,
  Lightbulb,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  ScanText,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { ShenlunGradeReport } from "@/components/shenlun/ShenlunGradeReport";
import { LiveWebSearchPanel } from "@/components/search/LiveWebSearchPanel";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Kbd,
  ProgressBar,
  SectionTitle,
  MobileSheet,
  useMobileLayout,
  type Tone,
} from "@/components/ui/primitives";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { cn, formatSeconds, uid } from "@/lib/utils";
import {
  ANNOTATION_META,
  type AnnotationType,
  type ShenlunCase,
  type ShenlunGradeResult,
  type ShenlunParagraph,
} from "@/types/domain";

const PEN_ORDER: AnnotationType[] = [
  "problem",
  "cause",
  "action",
  "effect",
  "authority",
];

const GRID_COLUMNS = 25;

type RightTab = "editor" | "ocr" | "translate" | "outline" | "reference";
type EditorViewMode = "split" | "text" | "grid";
type CaseTypeFilter = "all" | ShenlunCase["questionType"];
type MobileSection = "materials" | "answer" | "review";
const CASE_PAGE_SIZE = 8;
const mobileSections = [
  { id: "materials", label: "材料原文", icon: FileText },
  { id: "answer", label: "审题作答", icon: PenTool },
  { id: "review", label: "批改与解析", icon: Sparkles },
] as const;

const CASE_TYPE_FILTERS: { key: CaseTypeFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "gaikuo", label: "归纳概括" },
  { key: "duice", label: "提出对策" },
  { key: "yingyong", label: "贯彻执行" },
  { key: "zuowen", label: "大作文" },
];

const QUESTION_TYPE_LABELS: Record<ShenlunCase["questionType"], string> = {
  gaikuo: "归纳概括",
  duice: "提出对策",
  yingyong: "贯彻执行",
  zuowen: "大作文",
};

function sanitizeShenlunCase(raw: unknown): ShenlunCase | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === "string" ? obj.id.trim() : "";
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  if (!id || !title) return null;

  const rawType = obj.questionType;
  const questionType: ShenlunCase["questionType"] =
    rawType === "gaikuo" ||
    rawType === "duice" ||
    rawType === "yingyong" ||
    rawType === "zuowen"
      ? rawType
      : "gaikuo";

  const wordLimitNum = Number(obj.wordLimit);
  const maxScoreNum = Number(obj.maxScore);
  const materials = Array.isArray(obj.materials)
    ? (obj.materials as ShenlunCase["materials"]).filter(
        (b) => b && typeof b === "object" && Array.isArray(b.paragraphs)
      )
    : [];

  return {
    id,
    title,
    source: typeof obj.source === "string" && obj.source.trim() ? obj.source.trim() : "申论历年真题",
    questionType,
    questionTypeLabel:
      typeof obj.questionTypeLabel === "string" && obj.questionTypeLabel.trim()
        ? obj.questionTypeLabel.trim()
        : QUESTION_TYPE_LABELS[questionType],
    wordLimit: Number.isFinite(wordLimitNum) && wordLimitNum > 0 ? Math.round(wordLimitNum) : 250,
    maxScore: Number.isFinite(maxScoreNum) && maxScoreNum > 0 ? Math.round(maxScoreNum) : 20,
    prompt: typeof obj.prompt === "string" ? obj.prompt : "",
    requirements: Array.isArray(obj.requirements)
      ? obj.requirements.map(String).filter(Boolean)
      : [],
    materials,
    citedMaterials: typeof obj.citedMaterials === "string" ? obj.citedMaterials : undefined,
    officialAnalysis: typeof obj.officialAnalysis === "string" ? obj.officialAnalysis : undefined,
    referenceAnswer: typeof obj.referenceAnswer === "string" ? obj.referenceAnswer : undefined,
    rubricPoints: Array.isArray(obj.rubricPoints)
      ? (obj.rubricPoints as ShenlunCase["rubricPoints"])
      : [],
    translationPairs: Array.isArray(obj.translationPairs)
      ? (obj.translationPairs as ShenlunCase["translationPairs"])
      : [],
    demoDraft: typeof obj.demoDraft === "string" ? obj.demoDraft : "",
    essayOutlineGuide:
      obj.essayOutlineGuide && typeof obj.essayOutlineGuide === "object"
        ? (obj.essayOutlineGuide as ShenlunCase["essayOutlineGuide"])
        : undefined,
  };
}

interface UserAnnotation {
  id: string;
  paragraphId: string;
  paragraphCode: string;
  type: AnnotationType;
  text: string;
  normTerm?: string;
  createdAt: string;
}

interface PendingSelection {
  paragraphId: string;
  paragraphCode: string;
  text: string;
}

interface LocatedTarget {
  paragraphId: string;
  quote: string;
  nonce: number;
}

interface SubmissionRecord {
  id: string;
  caseId: string;
  draft: string;
  grade: ShenlunGradeResult;
  createdAt: string;
}

interface OcrMeta {
  recognizedText?: string;
  ocrNotice?: string;
  ocrUsedAi?: boolean;
}

interface OutlineDiagnosis {
  coreScore: number;
  structureScore: number;
  overallVerdict: string;
  overallTone: Tone;
  matchedKeywords: string[];
  missingKeywords: string[];
  trapAlerts: { trap: string; warning: boolean; reason: string }[];
  suggestions: string[];
}

interface TextSpan {
  start: number;
  end: number;
  kind: "located" | "user" | "snippet";
  priority: number;
  annotationType?: AnnotationType;
  normTerm?: string;
}

function countGridChars(text: string): number {
  return text.replace(/\r?\n/g, "").length;
}

function questionTypeTone(type: ShenlunCase["questionType"]): Tone {
  switch (type) {
    case "gaikuo":
      return "primary";
    case "duice":
      return "warning";
    case "yingyong":
      return "success";
    case "zuowen":
      return "danger";
  }
}

function findQuoteRanges(text: string, quote: string): { start: number; end: number }[] {
  const cleaned = quote.trim();
  if (!cleaned) return [];

  const exact = text.indexOf(cleaned);
  if (exact !== -1) {
    return [{ start: exact, end: exact + cleaned.length }];
  }

  const stripped = cleaned.replace(/^[“”"「『….\s]+|[“”"」』….\s]+$/g, "");
  if (stripped.length >= 3) {
    const idx = text.indexOf(stripped);
    if (idx !== -1) {
      return [{ start: idx, end: idx + stripped.length }];
    }
  }

  const fragments = stripped
    .split(/[…]{1,2}|\.{3,}|[；;。\n]+/)
    .map((f) => f.trim())
    .filter((f) => f.length >= 4);

  const ranges: { start: number; end: number }[] = [];
  for (const frag of fragments) {
    const idx = text.indexOf(frag);
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + frag.length });
    }
  }
  return ranges;
}

function renderAnnotatedParagraph(
  text: string,
  spans: TextSpan[]
): ReactNode {
  if (spans.length === 0) return text;

  const boundarySet = new Set<number>([0, text.length]);
  for (const s of spans) {
    if (s.start >= 0 && s.end <= text.length && s.start < s.end) {
      boundarySet.add(s.start);
      boundarySet.add(s.end);
    }
  }
  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

  const pieces: ReactNode[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (start >= end) continue;

    const covering = spans.filter((s) => s.start <= start && s.end >= end);
    const slice = text.slice(start, end);
    if (covering.length === 0) {
      pieces.push(<span key={`${start}-${end}`}>{slice}</span>);
      continue;
    }

    covering.sort((a, b) => b.priority - a.priority);
    const top = covering[0];

    if (top.kind === "located") {
      pieces.push(
        <mark
          key={`${start}-${end}`}
          className="rounded px-1 py-0.5 font-semibold text-[var(--text-primary)] ring-2 ring-[var(--warning)]/70"
          style={{
            background: "color-mix(in srgb, var(--warning) 28%, var(--bg-surface))",
            boxDecorationBreak: "clone",
          }}
        >
          {slice}
        </mark>
      );
      continue;
    }

    const meta = top.annotationType ? ANNOTATION_META[top.annotationType] : undefined;
    if (meta) {
      pieces.push(
        <span
          key={`${start}-${end}`}
          title={
            top.normTerm
              ? `${meta.label} · 参考规范词：${top.normTerm}`
              : `${meta.label}（已标画）`
          }
          className="rounded-xs px-0.5 transition-colors"
          style={{
            backgroundColor: meta.bg,
            borderBottom:
              top.kind === "snippet"
                ? `2px dashed ${meta.border}`
                : `2px solid ${meta.border}`,
            boxDecorationBreak: "clone",
          }}
        >
          {slice}
        </span>
      );
    } else {
      pieces.push(<span key={`${start}-${end}`}>{slice}</span>);
    }
  }

  return pieces;
}

function matchNormTerm(
  excerpt: string,
  paragraph: ShenlunParagraph,
  shenlunCase: ShenlunCase
): string | undefined {
  if (paragraph.keySnippets) {
    const matchedSnippet = paragraph.keySnippets.find(
      (ks) =>
        excerpt.includes(ks.text) ||
        ks.text.includes(excerpt) ||
        (excerpt.length >= 4 && ks.text.includes(excerpt.slice(0, 4)))
    );
    if (matchedSnippet) return matchedSnippet.normTerm;
  }

  const matchedPair = shenlunCase.translationPairs.find(
    (tp) => excerpt.includes(tp.colloquial) || tp.colloquial.includes(excerpt)
  );
  if (matchedPair) return matchedPair.formal;

  const matchedRubric = shenlunCase.rubricPoints.find(
    (rp) =>
      rp.sourceParagraphId === paragraph.id &&
      rp.keywords.some((kw) => excerpt.includes(kw))
  );
  if (matchedRubric) return matchedRubric.normPhrase;

  return undefined;
}

function synthesizeDraftFromAnnotations(
  annotations: UserAnnotation[],
  shenlunCase: ShenlunCase
): string {
  const orderedGroups: { type: AnnotationType; items: UserAnnotation[] }[] = [];
  for (const pen of PEN_ORDER) {
    const groupItems = annotations.filter((a) => a.type === pen);
    if (groupItems.length > 0) {
      orderedGroups.push({ type: pen, items: groupItems });
    }
  }

  const lines: string[] = [];
  let seq = 1;
  for (const group of orderedGroups) {
    for (const item of group.items) {
      let body = item.normTerm;
      if (!body) {
        let converted = item.text.trim();
        for (const pair of shenlunCase.translationPairs) {
          if (converted.includes(pair.colloquial)) {
            converted = converted.replaceAll(pair.colloquial, pair.formal);
          }
        }
        const prefix = ANNOTATION_META[item.type].label.split("/")[0];
        body = `${prefix}聚焦：${converted.replace(/[。；;]+$/, "")}`;
      }
      const cleanBody = body.replace(/[。]+$/, "");
      lines.push(`${seq}. ${cleanBody}。`);
      seq += 1;
    }
  }

  return lines.join("\n");
}

function buildGridCells(
  draft: string,
  wordLimit: number,
  expandFullEssay: boolean
): {
  cells: {
    char: string;
    boxIndex: number;
    charIndex: number;
    isOverflow: boolean;
    milestone?: string;
  }[];
  occupiedBoxes: number;
  totalRows: number;
  maxPossibleRows: number;
} {
  const lines = draft.split(/\r?\n/);
  const cells: {
    char: string;
    boxIndex: number;
    charIndex: number;
    isOverflow: boolean;
    milestone?: string;
  }[] = [];

  let charIndex = 0;
  let boxIndex = 0;

  lines.forEach((line, lineIdx) => {
    const chars = Array.from(line);
    if (chars.length === 0 && lineIdx < lines.length - 1) {
      // Blank paragraph line consumes 1 visual row
      for (let pad = 0; pad < GRID_COLUMNS; pad++) {
        boxIndex += 1;
        cells.push({
          char: "",
          boxIndex,
          charIndex,
          isOverflow: false,
        });
      }
      return;
    }

    for (const ch of chars) {
      charIndex += 1;
      boxIndex += 1;
      cells.push({
        char: ch,
        boxIndex,
        charIndex,
        isOverflow: charIndex > wordLimit || boxIndex > wordLimit,
      });
    }

    // Pad remaining cells on the current row when user pressed Enter
    if (lineIdx < lines.length - 1) {
      const rem = boxIndex % GRID_COLUMNS;
      if (rem !== 0) {
        const padCount = GRID_COLUMNS - rem;
        for (let pad = 0; pad < padCount; pad++) {
          boxIndex += 1;
          cells.push({
            char: "",
            boxIndex,
            charIndex,
            isOverflow: false,
          });
        }
      }
    }
  });

  const occupiedBoxes = boxIndex;
  const maxPossibleRows = Math.ceil(wordLimit / GRID_COLUMNS);
  const usedRows = Math.max(1, Math.ceil(occupiedBoxes / GRID_COLUMNS));

  const targetRows =
    wordLimit <= 450 || expandFullEssay
      ? Math.max(usedRows + (occupiedBoxes > wordLimit ? 1 : 0), maxPossibleRows)
      : Math.max(usedRows + 2, Math.min(maxPossibleRows, 12));

  const totalCells = targetRows * GRID_COLUMNS;
  while (cells.length < totalCells) {
    boxIndex += 1;
    cells.push({
      char: "",
      boxIndex,
      charIndex,
      isOverflow: false,
    });
  }

  for (const cell of cells) {
    if (cell.boxIndex === wordLimit) {
      cell.milestone = `限${wordLimit}`;
    } else if (cell.boxIndex % 100 === 0) {
      cell.milestone = `${cell.boxIndex}字`;
    }
  }

  return {
    cells,
    occupiedBoxes,
    totalRows: targetRows,
    maxPossibleRows,
  };
}

function generateMockHandwrittenSheetDataUrl(shenlunCase: ShenlunCase): string {
  const canvas = document.createElement("canvas");
  const cols = 20;
  const rows = 10;
  const cell = 34;
  const padX = 44;
  const padY = 74;
  canvas.width = padX * 2 + cols * cell;
  canvas.height = padY + rows * cell + 48;

  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Paper background
  ctx.fillStyle = "#faf6ee";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header
  ctx.fillStyle = "#9b3b2f";
  ctx.font = "bold 16px 'Songti SC', 'SimSun', serif";
  ctx.fillText(`申论手写答题卡（标准样卷）· ${shenlunCase.title.slice(0, 22)}`, padX, 34);
  ctx.fillStyle = "#7a6f61";
  ctx.font = "12px monospace";
  ctx.fillText(
    `限 ${shenlunCase.wordLimit} 字 · 20×10 方格实拍样卷`,
    padX,
    56
  );

  // Draw red grid
  ctx.strokeStyle = "rgba(181, 67, 53, 0.42)";
  ctx.lineWidth = 1;
  for (let r = 0; r <= rows; r++) {
    const y = padY + r * cell;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + cols * cell, y);
    ctx.stroke();
  }
  for (let c = 0; c <= cols; c++) {
    const x = padX + c * cell;
    ctx.beginPath();
    ctx.moveTo(x, padY);
    ctx.lineTo(x, padY + rows * cell);
    ctx.stroke();
  }

  // Fill handwritten-like text from demoDraft
  const chars = Array.from(shenlunCase.demoDraft.replace(/\r?\n/g, "  ")).slice(
    0,
    cols * rows
  );
  ctx.fillStyle = "#1c2430";
  ctx.font = "19px 'KaiTi', 'STKaiti', 'Songti SC', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  chars.forEach((ch, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const jitterX = ((idx * 17) % 5) - 2;
    const jitterY = ((idx * 13) % 5) - 2;
    const cx = padX + c * cell + cell / 2 + jitterX * 0.6;
    const cy = padY + r * cell + cell / 2 + jitterY * 0.6;
    ctx.fillText(ch, cx, cy);
  });

  // Footer marker
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(181, 67, 53, 0.72)";
  ctx.font = "11px monospace";
  ctx.fillText("200字", padX + cols * cell, padY + rows * cell + 20);

  return canvas.toDataURL("image/png");
}

function diagnoseEssayOutline(
  shenlunCase: ShenlunCase,
  title: string,
  coreThesis: string,
  subTheses: [string, string, string]
): OutlineDiagnosis {
  const combined = `${title} ${coreThesis} ${subTheses.join(" ")}`.trim();
  const filledSubs = subTheses.map((s) => s.trim()).filter((s) => s.length >= 4);

  const guide = shenlunCase.essayOutlineGuide;
  const targetKeywords = Array.from(
    new Set([
      ...shenlunCase.rubricPoints.flatMap((rp) => rp.keywords.slice(0, 2)),
      ...(guide
        ? guide.coreThesis
            .split(/[，。、；：！？\s“”"（）()]+/)
            .filter((t) => t.length >= 2 && t.length <= 8)
            .slice(0, 6)
        : []),
    ])
  ).slice(0, 10);

  const matchedKeywords = targetKeywords.filter((kw) => combined.includes(kw));
  const missingKeywords = targetKeywords
    .filter((kw) => !combined.includes(kw))
    .slice(0, 5);

  const kwRatio =
    targetKeywords.length > 0 ? matchedKeywords.length / Math.min(5, targetKeywords.length) : 0.6;

  let coreScore = 40;
  if (coreThesis.trim().length >= 12) coreScore += 22;
  if (coreThesis.trim().length >= 20 && coreThesis.trim().length <= 90) coreScore += 10;
  coreScore += Math.round(Math.min(1, kwRatio) * 26);
  coreScore = Math.min(98, coreScore);

  let structureScore = 36;
  structureScore += filledSubs.length * 16;
  const uniqueSubs = new Set(filledSubs.map((s) => s.slice(0, 8)));
  if (filledSubs.length === 3 && uniqueSubs.size === 3) structureScore += 10;
  if (title.trim().length >= 6) structureScore += 4;
  structureScore = Math.min(98, structureScore);

  const traps = guide?.antiOffTopicTraps ?? [
    "避免脱离给定资料空谈宏大口号，分论点须能从材料中寻得逻辑锚点",
    "避免三个分论点语义交叉重叠，建议按并列维度或「意义—路径—保障」递进",
    "避免仅谈单一主体或单一维度，须兼顾题干中的核心辩证关系",
  ];

  const hasGov = combined.includes("政府");
  const hasMarket = combined.includes("市场");
  const isDualRelationPrompt =
    shenlunCase.prompt.includes("政府") && shenlunCase.prompt.includes("市场");
  const singleSidedRisk = isDualRelationPrompt && (!hasGov || !hasMarket);

  const trapAlerts = traps.map((trap, idx) => {
    const lowCoverage = matchedKeywords.length <= 1;
    const incompleteSubs = filledSubs.length < 3;
    let warning = false;
    let reason = "当前立意架构已基本规避此陷阱，展开正文时注意持续扣题";

    if (idx === 0) {
      warning = singleSidedRisk || lowCoverage || coreThesis.trim().length < 12;
      if (singleSidedRisk) {
        reason =
          "高危预警：未同时扣住「有为政府」与「有效市场」双边协同关系，极易落入单边跑题三类卷！";
      } else if (warning) {
        reason = "总论点偏简略或缺少材料核心锚点，建议紧扣题干原话确立中心立意";
      }
    } else if (idx === 1) {
      warning = incompleteSubs || singleSidedRisk;
      if (warning) {
        reason = "分论点尚不完整或辩证平衡不足，建议用 3 个分论点分别阐释边界与协同";
      }
    } else {
      warning = kwRatio < 0.45;
      if (warning) {
        reason =
          "检测到具体材料锚点（如容错机制、中试平台、场景开放等）融入偏少，谨防空喊口号";
      }
    }
    return { trap, warning, reason };
  });

  const avg = Math.round((coreScore + structureScore) / 2);
  let overallVerdict = "立意精准 · 一类文骨架已成型";
  let overallTone: Tone = "success";
  if (avg < 60) {
    overallVerdict = "存在偏题/单薄风险 · 建议先校正总论点与三段骨架";
    overallTone = "danger";
  } else if (avg < 78) {
    overallVerdict = "方向基本正确 · 补齐核心政策锚点即可冲一类";
    overallTone = "warning";
  }

  const suggestions: string[] = [];
  if (filledSubs.length < 3) {
    suggestions.push(
      `目前仅填写了 ${filledSubs.length}/3 个有效分论点，大作文标准 5 段三分式需补全至 3 个互不交叉的分论点。`
    );
  }
  if (missingKeywords.length > 0) {
    suggestions.push(
      `建议在总论点或分论点句首自然嵌入材料高频锚点词：${missingKeywords.slice(0, 4).join("、")}。`
    );
  }
  if (!title.trim()) {
    suggestions.push("建议拟定「动词+主旨」或「对仗破题」式标题（如《以……之笔，绘……新卷》），开篇亮明站位。");
  }
  if (suggestions.length === 0) {
    suggestions.push("总分架构严谨、立意紧扣题眼！可点击「将提纲带入方格纸扩写」直接成文并提交阅卷精批。");
  }

  return {
    coreScore,
    structureScore,
    overallVerdict,
    overallTone,
    matchedKeywords,
    missingKeywords,
    trapAlerts,
    suggestions,
  };
}

function ProgressCurveChart({
  submissions,
  maxScore,
  activeId,
  onSelect,
}: {
  submissions: SubmissionRecord[];
  maxScore: number;
  activeId?: string;
  onSelect: (rec: SubmissionRecord) => void;
}) {
  const ordered = useMemo(() => [...submissions].reverse(), [submissions]);
  if (ordered.length === 0) return null;

  const width = 460;
  const height = 132;
  const padX = 28;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const targetY = padY + plotH * (1 - 0.8);
  const points = ordered.map((rec, idx) => {
    const x =
      ordered.length === 1
        ? padX + plotW / 2
        : padX + (idx / (ordered.length - 1)) * plotW;
    const pct = maxScore > 0 ? Math.min(1, Math.max(0, rec.grade.totalScore / maxScore)) : 0;
    const y = padY + plotH * (1 - pct);
    return { x, y, rec };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
        ` L ${points[points.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : "";

  const firstScore = ordered[0].grade.totalScore;
  const latestScore = ordered[ordered.length - 1].grade.totalScore;
  const delta = Number((latestScore - firstScore).toFixed(1));
  const bestScore = Math.max(...ordered.map((r) => r.grade.totalScore));

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <TrendingUp className="size-3.5 text-[var(--accent-primary)]" />
          <span>本案提分进化曲线（共 {ordered.length} 次精批）</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="text-[var(--text-muted)]">
            最高 <strong className="text-[var(--text-primary)]">{bestScore.toFixed(1)}</strong>/{maxScore}
          </span>
          {ordered.length >= 2 && (
            <Badge tone={delta > 0 ? "success" : delta < 0 ? "danger" : "neutral"}>
              {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} 分
            </Badge>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-32 w-full overflow-visible"
        role="img"
        aria-label="申论历史得分进步曲线"
      >
        {/* 80% 一类卷目标线 */}
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="var(--success)"
          strokeDasharray="4 4"
          strokeOpacity={0.5}
          strokeWidth={1}
        />
        <text
          x={width - padX}
          y={targetY - 4}
          textAnchor="end"
          fill="var(--success)"
          fontSize="9"
          fontFamily="var(--font-numeric)"
        >
          一类线 {(maxScore * 0.8).toFixed(0)}分
        </text>

        {/* 底线 */}
        <line
          x1={padX}
          y1={padY + plotH}
          x2={width - padX}
          y2={padY + plotH}
          stroke="var(--border-strong)"
          strokeOpacity={0.5}
          strokeWidth={1}
        />

        {areaPath && (
          <path
            d={areaPath}
            fill="var(--accent-primary)"
            fillOpacity={0.1}
          />
        )}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {points.map((pt, idx) => {
          const isCurrent = pt.rec.id === activeId;
          return (
            <g
              key={pt.rec.id}
              onClick={() => onSelect(pt.rec)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isCurrent ? 6 : 4.2}
                fill={isCurrent ? "var(--accent-primary)" : "var(--bg-surface)"}
                stroke="var(--accent-primary)"
                strokeWidth={2}
              />
              <text
                x={pt.x}
                y={pt.y - 9}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="10"
                fontWeight={isCurrent ? "700" : "500"}
                fontFamily="var(--font-numeric)"
              >
                {pt.rec.grade.totalScore.toFixed(1)}
              </text>
              <text
                x={pt.x}
                y={padY + plotH + 13}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="9"
                fontFamily="var(--font-numeric)"
              >
                #{idx + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ShenlunWorkbench() {
  const mobile = useMobileLayout();
  const [section, setSection] = useState<MobileSection>("materials");
  const [casePicker, setCasePicker] = useState(false);
  const [casePage, setCasePage] = useState(0);
  const sectionScroll = useRef({ materials: 0, answer: 0, review: 0 });
  const pickerTop = useRef<HTMLDivElement>(null);

  function switchSection(next: MobileSection) {
    if (!mobile || section === next) return;
    sectionScroll.current[section] = window.scrollY;
    setSection(next);
    window.requestAnimationFrame(() => window.scrollTo({ top: sectionScroll.current[next], behavior: "instant" }));
  }

  const [cases, setCases] = useState<ShenlunCase[]>(SHENLUN_CASES);
  const [loadingCases, setLoadingCases] = useState(false);
  const [casesImportedCount, setCasesImportedCount] = useState(0);
  const [activeCaseId, setActiveCaseId] = useState<string>(SHENLUN_CASES[0]?.id ?? "");

  // Case selector filter & collapsible grid state
  const [caseTypeFilter, setCaseTypeFilter] = useState<CaseTypeFilter>("all");
  const [caseSearch, setCaseSearch] = useState("");
  const [caseGridExpanded, setCaseGridExpanded] = useState(false);

  const pendingUrlCaseIdRef = useRef<string | null>(null);

  const currentCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) ?? cases[0],
    [activeCaseId, cases]
  );

  const caseTypeCounts = useMemo(() => {
    const counts: Record<CaseTypeFilter, number> = {
      all: cases.length,
      gaikuo: 0,
      duice: 0,
      yingyong: 0,
      zuowen: 0,
    };
    for (const item of cases) {
      counts[item.questionType] = (counts[item.questionType] ?? 0) + 1;
    }
    return counts;
  }, [cases]);

  const filteredCases = useMemo(() => {
    const kw = caseSearch.trim().toLowerCase();
    return cases.filter((item) => {
      if (caseTypeFilter !== "all" && item.questionType !== caseTypeFilter) {
        return false;
      }
      if (kw) {
        const hay = `${item.title} ${item.source} ${item.prompt} ${item.questionTypeLabel} ${item.id}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [cases, caseTypeFilter, caseSearch]);

  const casePages = Math.max(1, Math.ceil(filteredCases.length / CASE_PAGE_SIZE));
  const pickerPage = Math.min(casePage, casePages - 1);
  useEffect(() => { setCasePage(0); }, [caseTypeFilter, caseSearch]);
  useEffect(() => { if (mobile && casePicker) pickerTop.current?.parentElement?.scrollTo({ top: 0, behavior: "instant" }); }, [pickerPage, mobile, casePicker]);

  const displayedCases = useMemo(() => {
    if (mobile) return filteredCases.slice(pickerPage * CASE_PAGE_SIZE, (pickerPage + 1) * CASE_PAGE_SIZE);
    const isSearching = caseSearch.trim().length > 0;
    if (caseGridExpanded || isSearching || filteredCases.length <= 3) {
      return filteredCases;
    }
    // Compact featured view: show 3 cases and ensure active case is visible if inside filter
    const activeInFiltered = currentCase
      ? filteredCases.find((c) => c.id === currentCase.id)
      : undefined;
    if (!activeInFiltered) {
      return filteredCases.slice(0, 3);
    }
    const others = filteredCases.filter((c) => c.id !== activeInFiltered.id).slice(0, 2);
    return [activeInFiltered, ...others];
  }, [caseGridExpanded, caseSearch, filteredCases, currentCase, mobile, pickerPage]);

  const currentFilteredIndex = useMemo(() => {
    if (!currentCase) return -1;
    return filteredCases.findIndex((c) => c.id === currentCase.id);
  }, [filteredCases, currentCase]);

  // Left-pane material anatomy state
  const [showWebSearch, setShowWebSearch] = useState(false);
  const [activePen, setActivePen] = useState<AnnotationType>("problem");
  const [showKeySnippets, setShowKeySnippets] = useState(false);
  const [annotationsByCase, setAnnotationsByCase] = useState<
    Record<string, UserAnnotation[]>
  >({});
  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [clipboardExpanded, setClipboardExpanded] = useState(true);
  const [locatedTarget, setLocatedTarget] = useState<LocatedTarget | null>(null);
  const paragraphRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Right-pane tabs & editor state
  const [activeTab, setActiveTab] = useState<RightTab>("editor");
  const [editorViewMode, setEditorViewMode] = useState<EditorViewMode>("split");
  const [phoneView, setPhoneView] = useState<EditorViewMode>("text");
  const viewMode = mobile ? phoneView : editorViewMode;
  useEffect(() => {
    if (!mobile) setCasePicker(false);
    else if (activeTab === "reference") { setSection("review"); setActiveTab("editor"); }
  }, [mobile, activeTab]);
  const [isWriting, setIsWriting] = useState(false);

  // Sync mobile soft keyboard height & hide bottom tab bar while editing Shenlun draft
  useEffect(() => {
    if (!mobile || !isWriting) {
      delete document.body.dataset.writing;
      document.documentElement.style.removeProperty("--keyboard-inset");
      return;
    }
    document.body.dataset.writing = "true";
    const vv = window.visualViewport;
    const syncKeyboard = () => {
      if (!vv) return;
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--keyboard-inset", `${Math.round(inset)}px`);
    };
    syncKeyboard();
    vv?.addEventListener("resize", syncKeyboard);
    vv?.addEventListener("scroll", syncKeyboard);
    return () => {
      delete document.body.dataset.writing;
      document.documentElement.style.removeProperty("--keyboard-inset");
      vv?.removeEventListener("resize", syncKeyboard);
      vv?.removeEventListener("scroll", syncKeyboard);
    };
  }, [mobile, isWriting]);

  const [expandFullGrid, setExpandFullGrid] = useState(false);
  const [draftsByCase, setDraftsByCase] = useState<Record<string, string>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Grading & history state
  const [isGrading, setIsGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ShenlunGradeResult | null>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | undefined>(
    undefined
  );
  const [ocrMeta, setOcrMeta] = useState<OcrMeta>({});
  const [history, setHistory] = useState<SubmissionRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const reportRef = useRef<HTMLDivElement | null>(null);
  const activeCaseIdRef = useRef<string>(activeCaseId);
  const gradeReqSeqRef = useRef<number>(0);
  const historyReqSeqRef = useRef<number>(0);
  const gradeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    activeCaseIdRef.current = activeCaseId;
  }, [activeCaseId]);

  // Tab 2: OCR state
  const [ocrImageDataUrl, setOcrImageDataUrl] = useState<string | null>(null);
  const [ocrFileName, setOcrFileName] = useState<string>("");
  const [ocrFileSizeLabel, setOcrFileSizeLabel] = useState<string>("");
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tab 3: Translation dojo state
  const [quizMaskMode, setQuizMaskMode] = useState(true);
  const [revealedPairs, setRevealedPairs] = useState<Record<string, boolean>>({});
  const [masteredPairs, setMasteredPairs] = useState<Record<string, boolean>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>("全部");
  const [copiedPairKey, setCopiedPairKey] = useState<string | null>(null);

  // Tab 4: 5-min outline sandbox state
  const [outlineSeconds, setOutlineSeconds] = useState(300);
  const [outlineRunning, setOutlineRunning] = useState(false);
  const [outlineTitle, setOutlineTitle] = useState("");
  const [outlineCore, setOutlineCore] = useState("");
  const [outlineSubs, setOutlineSubs] = useState<[string, string, string]>(["", "", ""]);
  const [outlineDiagnosis, setOutlineDiagnosis] = useState<OutlineDiagnosis | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Read optional ?caseId=... from URL & load dynamic open-source Shenlun cases bank
  useEffect(() => {
    const controller = new AbortController();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlCaseId = params.get("caseId")?.trim() || null;
      if (urlCaseId) {
        if (SHENLUN_CASES.some((c) => c.id === urlCaseId)) {
          activeCaseIdRef.current = urlCaseId;
          setActiveCaseId(urlCaseId);
          pendingUrlCaseIdRef.current = null;
        } else {
          pendingUrlCaseIdRef.current = urlCaseId;
        }
      }
    }

    async function loadCases() {
      setLoadingCases(true);
      try {
        const res = await fetch("/api/shenlun/cases", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          cases?: unknown[];
          importedCount?: number;
        };
        if (!Array.isArray(data.cases) || data.cases.length === 0) return;

        const cleaned = data.cases
          .map((item) => sanitizeShenlunCase(item))
          .filter((item): item is ShenlunCase => item !== null);

        if (cleaned.length === 0) return;

        setCases(cleaned);
        if (typeof data.importedCount === "number" && Number.isFinite(data.importedCount)) {
          setCasesImportedCount(data.importedCount);
        } else {
          setCasesImportedCount(Math.max(0, cleaned.length - SHENLUN_CASES.length));
        }

        const pendingId = pendingUrlCaseIdRef.current;
        if (pendingId) {
          const matched = cleaned.find((c) => c.id === pendingId);
          if (matched) {
            pendingUrlCaseIdRef.current = null;
            activeCaseIdRef.current = matched.id;
            setActiveCaseId(matched.id);
            showToast(`已定位申论真题：${matched.title}`);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Gracefully keep SHENLUN_CASES fallback with zero flicker
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCases(false);
        }
      }
    }

    void loadCases();
    return () => {
      controller.abort();
    };
  }, [showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // 5-min countdown timer for Tab 4
  useEffect(() => {
    if (!outlineRunning) return;
    const timer = window.setInterval(() => {
      setOutlineSeconds((prev) => {
        if (prev <= 1) {
          setOutlineRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [outlineRunning]);

  // Keyboard shortcuts 1~5 to switch active highlighter pen color
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const idx = ["1", "2", "3", "4", "5"].indexOf(event.key);
      if (idx !== -1) {
        const nextPen = PEN_ORDER[idx];
        setActivePen(nextPen);
        showToast(`已切换批注笔：${ANNOTATION_META[nextPen].label}（快捷键 ${idx + 1}）`);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showToast]);

  // Load submission history whenever case changes (guarded against stale async overwrite)
  const fetchHistory = useCallback(async (caseId: string) => {
    if (!caseId) return;
    const reqSeq = ++historyReqSeqRef.current;
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/shenlun/grade?caseId=${encodeURIComponent(caseId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { submissions?: SubmissionRecord[] };
      if (activeCaseIdRef.current !== caseId || historyReqSeqRef.current !== reqSeq) {
        return;
      }
      if (Array.isArray(data.submissions)) {
        setHistory(data.submissions);
      }
    } catch {
      // Quietly ignore network blip
    } finally {
      if (historyReqSeqRef.current === reqSeq) {
        setLoadingHistory(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentCase) return;
    fetchHistory(currentCase.id);
  }, [currentCase, fetchHistory]);

  // Sequential paragraph display code map (P1, P2, ...)
  const paragraphCodeMap = useMemo(() => {
    const map: Record<string, string> = {};
    if (!currentCase) return map;
    let seq = 1;
    for (const block of currentCase.materials) {
      for (const para of block.paragraphs) {
        map[para.id] = /^P\d+$/i.test(para.id) ? para.id.toUpperCase() : `P${seq}`;
        seq += 1;
      }
    }
    return map;
  }, [currentCase]);

  const totalKeySnippetCount = useMemo(() => {
    if (!currentCase) return 0;
    return currentCase.materials.reduce(
      (sum, block) =>
        sum +
        block.paragraphs.reduce(
          (pSum, para) => pSum + (para.keySnippets?.length ?? 0),
          0
        ),
      0
    );
  }, [currentCase]);

  const currentDraft = currentCase ? draftsByCase[currentCase.id] ?? "" : "";
  const currentAnnotations = currentCase
    ? annotationsByCase[currentCase.id] ?? []
    : [];

  const updateCurrentDraft = useCallback(
    (updater: string | ((prev: string) => string)) => {
      if (!currentCase) return;
      setDraftsByCase((prev) => {
        const existing = prev[currentCase.id] ?? "";
        const nextVal = typeof updater === "function" ? updater(existing) : updater;
        return { ...prev, [currentCase.id]: nextVal };
      });
    },
    [currentCase]
  );

  const charCount = useMemo(() => countGridChars(currentDraft), [currentDraft]);
  const gridModel = useMemo(
    () =>
      currentCase
        ? buildGridCells(currentDraft, currentCase.wordLimit, expandFullGrid)
        : { cells: [], occupiedBoxes: 0, totalRows: 0, maxPossibleRows: 0 },
    [currentDraft, currentCase, expandFullGrid]
  );

  const translationCategories = useMemo(() => {
    if (!currentCase) return ["全部"];
    const cats = Array.from(
      new Set(currentCase.translationPairs.map((p) => p.category))
    );
    return ["全部", ...cats];
  }, [currentCase]);

  const filteredTranslationPairs = useMemo(() => {
    if (!currentCase) return [];
    if (selectedCategory === "全部") return currentCase.translationPairs;
    return currentCase.translationPairs.filter(
      (p) => p.category === selectedCategory
    );
  }, [currentCase, selectedCategory]);

  const essayCase = useMemo(
    () =>
      cases.find((c) => c.questionType === "zuowen" || Boolean(c.essayOutlineGuide)),
    [cases]
  );

  function handleSelectCase(caseId: string) {
    if (mobile) {
      setCasePicker(false);
      if (currentCase?.id === caseId) return;
      sectionScroll.current = { materials: 0, answer: 0, review: 0 };
      setSection("materials");
      setActiveTab("editor");
      setShowKeySnippets(false);
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    }
    gradeAbortRef.current?.abort();
    gradeAbortRef.current = null;
    gradeReqSeqRef.current += 1;
    activeCaseIdRef.current = caseId;
    setIsGrading(false);
    setActiveCaseId(caseId);
    setHistory([]);
    setLocatedTarget(null);
    setPendingSelection(null);
    setGradeResult(null);
    setActiveSubmissionId(undefined);
    setGradeError(null);
    setOcrMeta({});
    setOcrImageDataUrl(null);
    setOcrFileName("");
    setSelectedCategory("全部");
    setOutlineDiagnosis(null);
    setOutlineTitle("");
    setOutlineCore("");
    setOutlineSubs(["", "", ""]);
    setExpandFullGrid(false);
  }

  // Core feature: Locate paragraph from Grade Report
  const handleLocateParagraph = useCallback(
    (paragraphId: string, sourceQuote: string) => {
      if (mobile) {
        sectionScroll.current[section] = window.scrollY;
        setSection("materials");
      }
      setLocatedTarget({
        paragraphId,
        quote: sourceQuote,
        nonce: Date.now(),
      });
    },
    [mobile, section]
  );

  useEffect(() => {
    if (!locatedTarget) return;
    const target = paragraphRefs.current[locatedTarget.paragraphId];
    if (!target) {
      showToast("这条采分点暂未关联到原文段落");
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: mobile ? "start" : "center" });
    const code = paragraphCodeMap[locatedTarget.paragraphId] ?? locatedTarget.paragraphId;
    showToast(`已定位至材料 ${code}`);
  }, [locatedTarget, mobile, paragraphCodeMap, showToast]);

  useEffect(() => {
    if (mobile && gradeError) showToast(gradeError);
  }, [mobile, gradeError, showToast]);

  function addAnnotation(
    paragraph: ShenlunParagraph,
    rawText: string,
    penType: AnnotationType,
    explicitNormTerm?: string
  ) {
    if (!currentCase) return;
    const text = rawText.trim();
    if (!text) return;

    const normTerm =
      explicitNormTerm ?? matchNormTerm(text, paragraph, currentCase);
    const code = paragraphCodeMap[paragraph.id] ?? paragraph.id;

    setAnnotationsByCase((prev) => {
      const list = prev[currentCase.id] ?? [];
      const exists = list.some(
        (item) =>
          item.paragraphId === paragraph.id &&
          item.text === text &&
          item.type === penType
      );
      if (exists) return prev;
      const nextItem: UserAnnotation = {
        id: uid("ann"),
        paragraphId: paragraph.id,
        paragraphCode: code,
        type: penType,
        text,
        normTerm,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, [currentCase.id]: [...list, nextItem] };
    });

    setClipboardExpanded(true);
    showToast(`已用「${ANNOTATION_META[penType].label}」标画并收入要点剪贴板`);
  }

  function handleParagraphMouseUp(paragraph: ShenlunParagraph) {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const selectedText = selection.toString().trim();
    if (selectedText.length < 2) return;
    if (!paragraph.text.includes(selectedText)) return;

    setPendingSelection({
      paragraphId: paragraph.id,
      paragraphCode: paragraphCodeMap[paragraph.id] ?? paragraph.id,
      text: selectedText,
    });
  }

  function handleQuickMarkParagraph(paragraph: ShenlunParagraph) {
    // Prefer a keySnippet matching activePen, else first snippet, else first sentence
    const snippetMatch =
      paragraph.keySnippets?.find((ks) => ks.type === activePen) ??
      paragraph.keySnippets?.[0];
    if (snippetMatch) {
      addAnnotation(
        paragraph,
        snippetMatch.text,
        activePen,
        snippetMatch.normTerm
      );
      return;
    }
    const firstSentence =
      paragraph.text.split(/[。！？]/).find((s) => s.trim().length >= 8)?.trim() ??
      paragraph.text.slice(0, 46);
    addAnnotation(paragraph, firstSentence, activePen);
  }

  function handleRemoveAnnotation(id: string) {
    if (!currentCase) return;
    setAnnotationsByCase((prev) => ({
      ...prev,
      [currentCase.id]: (prev[currentCase.id] ?? []).filter((a) => a.id !== id),
    }));
  }

  function handleClearAnnotations() {
    if (!currentCase) return;
    setAnnotationsByCase((prev) => ({ ...prev, [currentCase.id]: [] }));
    showToast("已清空本案标画剪贴板");
  }

  function appendToDraft(snippet: string, notice?: string) {
    const clean = snippet.trim();
    if (!clean) return;
    updateCurrentDraft((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return clean;
      return `${trimmed}\n${clean}`;
    });
    setActiveTab("editor");
    switchSection("answer");
    showToast(notice ?? "已插入作答区");
  }

  function handleConvertClipboardToDraft() {
    if (!currentCase || currentAnnotations.length === 0) return;
    const drafted = synthesizeDraftFromAnnotations(currentAnnotations, currentCase);
    appendToDraft(
      drafted,
      `已将 ${currentAnnotations.length} 条标画转为规范词草稿并插入作答区`
    );
  }

  function handleLoadDemoDraft() {
    if (!currentCase) return;
    if (!currentCase.demoDraft.trim()) {
      showToast("本套真题暂无预置参考练习稿，可直接在左侧标画要点一键生成或手写作答");
      return;
    }
    updateCurrentDraft(currentCase.demoDraft);
    setActiveTab("editor");
    showToast("已导入参考范文练习稿，点击「提交阅卷组四维精批」查看逐句升格批注");
  }

  async function submitGrade(payload: {
    mode: "text" | "ocr_image";
    draft?: string;
    imageBase64?: string;
  }) {
    if (!currentCase) return;
    setGradeError(null);

    if (payload.mode === "text" && (payload.draft ?? "").trim().length < 10) {
      setGradeError("作答内容过短，请至少输入 10 个字（或点击「导入参考范文练习」）后再提交精批。");
      return;
    }
    if (payload.mode === "ocr_image" && !payload.imageBase64) {
      setGradeError("请先上传手写方格答题卡图片，或点击「加载标准方格样卷」快速体验拍照批改。");
      return;
    }

    const targetCaseId = currentCase.id;
    const reqSeq = ++gradeReqSeqRef.current;
    gradeAbortRef.current?.abort();
    const controller = new AbortController();
    gradeAbortRef.current = controller;

    setIsGrading(true);
    try {
      const res = await fetch("/api/shenlun/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          caseId: targetCaseId,
          mode: payload.mode,
          draft: payload.draft,
          imageBase64: payload.imageBase64,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        submissionId?: string;
        grade?: ShenlunGradeResult;
        recognizedText?: string;
        ocrNotice?: string;
        ocrUsedAi?: boolean;
      };

      // Ignore stale responses if the user switched cases or triggered a newer request
      if (activeCaseIdRef.current !== targetCaseId || gradeReqSeqRef.current !== reqSeq) {
        return;
      }

      if (!res.ok || !data.ok || !data.grade) {
        setGradeError(data.error ?? "申论阅卷精批服务返回异常，请稍后重试。");
        return;
      }

      if (mobile) {
        sectionScroll.current.answer = window.scrollY;
        setSection("review");
      }
      setGradeResult(data.grade);
      setActiveSubmissionId(data.submissionId);
      setOcrMeta({
        recognizedText: data.recognizedText,
        ocrNotice: data.ocrNotice,
        ocrUsedAi: data.ocrUsedAi,
      });

      if (data.recognizedText) {
        setDraftsByCase((prev) => ({
          ...prev,
          [targetCaseId]: data.recognizedText!,
        }));
      }

      await fetchHistory(targetCaseId);
      if (activeCaseIdRef.current !== targetCaseId || gradeReqSeqRef.current !== reqSeq) {
        return;
      }
      showToast(
        `四维精批完成：${data.grade.totalScore.toFixed(1)} / ${data.grade.maxScore} 分`
      );

      window.requestAnimationFrame(() => {
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (activeCaseIdRef.current === targetCaseId && gradeReqSeqRef.current === reqSeq) {
        setGradeError("网络请求失败，请检查本地服务是否正常运行。");
      }
    } finally {
      if (gradeReqSeqRef.current === reqSeq) {
        setIsGrading(false);
        gradeAbortRef.current = null;
      }
    }
  }

  function handleOcrFile(file: File | null | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setGradeError("请上传 PNG / JPG / WEBP 格式的答题卡图片文件。");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setGradeError("图片大小不能超过 10MB，请压缩后重新上传。");
      return;
    }

    setGradeError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setOcrImageDataUrl(reader.result);
        setOcrFileName(file.name);
        setOcrFileSizeLabel(`${Math.max(1, Math.round(file.size / 1024))} KB`);
        showToast("手写答题卡图片已就绪，点击「视觉 OCR 识别并阅卷精批」开始批改");
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleOcrFile(e.target.files?.[0]);
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingFile(false);
    handleOcrFile(e.dataTransfer.files?.[0]);
  }

  function handleGenerateSampleOcrImage() {
    if (!currentCase) return;
    const dataUrl = generateMockHandwrittenSheetDataUrl(currentCase);
    if (!dataUrl) return;
    setOcrImageDataUrl(dataUrl);
    setOcrFileName(`手写方格样卷_${currentCase.id}.png`);
    setOcrFileSizeLabel("标准样卷");
    setGradeError(null);
    showToast("已加载标准手写方格样卷，可直接提交 OCR 精批");
  }

  function handleRunOutlineDiagnosis() {
    if (!currentCase) return;
    if (!outlineCore.trim() && outlineSubs.every((s) => !s.trim())) {
      showToast("请先输入核心总论点与分论点，再运行防跑题诊断");
      return;
    }
    const diag = diagnoseEssayOutline(
      currentCase,
      outlineTitle,
      outlineCore,
      outlineSubs
    );
    setOutlineDiagnosis(diag);
  }

  function buildOutlineDraftText(): string {
    const parts: string[] = [];
    if (outlineTitle.trim()) parts.push(`【标题】${outlineTitle.trim()}`);
    if (outlineCore.trim()) parts.push(`总论点：${outlineCore.trim()}`);
    outlineSubs.forEach((sub, idx) => {
      if (sub.trim()) {
        parts.push(`${idx + 1}. 分论点${idx + 1}：${sub.trim()}`);
      }
    });
    return parts.join("\n");
  }

  function handleInspectHistory(rec: SubmissionRecord) {
    setGradeResult(rec.grade);
    setActiveSubmissionId(rec.id);
    setOcrMeta({});
    showToast(`已切换查看历史精批（${rec.grade.totalScore.toFixed(1)} 分）`);
    window.requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (!currentCase) {
    return (
      <Card>
        <EmptyState
          title="暂未载入申论真题案例"
          description="请确认 src/data/shenlun-cases.ts 数据模块已就绪。"
        />
      </Card>
    );
  }

  const demoScoreApprox = Math.round(currentCase.maxScore * 0.6);
  const demoButtonLabel =
    currentCase.maxScore === 20
      ? "导入参考范文练习（12/20 升格）"
      : `导入参考范文练习（${demoScoreApprox}/${currentCase.maxScore} 升格）`;

  const isOverLimit = charCount > currentCase.wordLimit;
  const wordPct = Math.min(100, Math.round((charCount / Math.max(1, currentCase.wordLimit)) * 100));

  const masteredCount = currentCase.translationPairs.filter(
    (p, idx) => masteredPairs[`${currentCase.id}-${idx}-${p.colloquial}`]
  ).length;

  const caseLibrary = (
        <div ref={pickerTop} className="space-y-3.5">
          {/* 第一行：库容徽章 + 题型筛选 + 搜索框 + 翻题/展开控制 */}
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden md:flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <Database className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>申论真题库</span>
              </div>
              <Badge tone="primary" className="font-mono">
                共 {cases.length} 套真题
              </Badge>
              {casesImportedCount > 0 && (
                <Badge tone="success" className="font-mono">
                  含开源真题 +{casesImportedCount}
                </Badge>
              )}
              {loadingCases && (
                <span className="text-[11px] text-[var(--text-muted)]">正在同步开源真题库…</span>
              )}

              <div
                className="flex flex-wrap items-center gap-1.5 sm:ml-1"
                role="tablist"
                aria-label="申论题型筛选"
              >
                {CASE_TYPE_FILTERS.map((tab) => {
                  const active = caseTypeFilter === tab.key;
                  const count = caseTypeCounts[tab.key] ?? 0;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCaseTypeFilter(tab.key)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[10px] opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={caseSearch}
                  onChange={(e) => setCaseSearch(e.target.value)}
                  placeholder="搜索年份、省份或真题主题..."
                  aria-label="搜索申论真题"
                  className="h-11 md:h-8 w-full rounded-lg pr-7 pl-8 text-xs sm:w-56"
                />
                {caseSearch && (
                  <button
                    type="button"
                    onClick={() => setCaseSearch("")}
                    aria-label="清空搜索"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {!mobile && filteredCases.length > 1 && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1 py-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        currentFilteredIndex <= 0
                          ? filteredCases.length - 1
                          : currentFilteredIndex - 1;
                      handleSelectCase(filteredCases[prevIdx].id);
                    }}
                    aria-label="上一套申论真题"
                    title="上一套真题"
                    className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <span className="px-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {currentFilteredIndex >= 0 ? currentFilteredIndex + 1 : 1}/{filteredCases.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx =
                        currentFilteredIndex < 0 ||
                        currentFilteredIndex + 1 >= filteredCases.length
                          ? 0
                          : currentFilteredIndex + 1;
                      handleSelectCase(filteredCases[nextIdx].id);
                    }}
                    aria-label="下一套申论真题"
                    title="下一套真题"
                    className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              )}

              {!mobile && filteredCases.length > 3 && !caseSearch.trim() && (
                <Button
                  size="sm"
                  variant={caseGridExpanded ? "primary" : "secondary"}
                  onClick={() => setCaseGridExpanded((v) => !v)}
                  className="md:!min-h-[32px] !px-2.5 !text-xs"
                >
                  {caseGridExpanded ? (
                    <>
                      <ChevronUp className="size-3.5" />
                      收起题库列表
                    </>
                  ) : (
                    <>
                      <ChevronDown className="size-3.5" />
                      展开全部 ({filteredCases.length})
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* 精选折叠 / 展开滚动网格选择器 */}
          {filteredCases.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-3 text-xs text-[var(--text-muted)]">
              <span>未找到匹配「{caseSearch || CASE_TYPE_FILTERS.find((t) => t.key === caseTypeFilter)?.label}」的申论真题。</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCaseTypeFilter("all");
                  setCaseSearch("");
                }}
                className="md:!min-h-[28px] !text-xs"
              >
                重置真题筛选
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "grid grid-cols-1 gap-2.5 md:grid-cols-3",
                !mobile && (caseGridExpanded || caseSearch.trim().length > 0) &&
                  filteredCases.length > 6 &&
                  "max-h-[380px] overflow-y-auto pr-1"
              )}
              role="listbox"
              aria-label="申论真题案例列表"
            >
              {displayedCases.map((item) => {
                const selected = item.id === currentCase.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      handleSelectCase(item.id);
                      if (caseGridExpanded) {
                        setCaseGridExpanded(false);
                      }
                      if (item.id !== currentCase.id) {
                        showToast(`已切换真题：${item.title}`);
                      }
                    }}
                    className={cn(
                      "group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/45 shadow-xs ring-1 ring-[var(--accent-primary)]/25"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/65 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
                    )}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <Badge tone={questionTypeTone(item.questionType)}>
                          {item.questionTypeLabel}
                        </Badge>
                        <div className="flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                          <span>限 {item.wordLimit} 字</span>
                          <span>·</span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {item.maxScore} 分
                          </span>
                        </div>
                      </div>
                      <h2 className="mt-2 line-clamp-1 text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                        {item.source}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-secondary)]">
                      <span>{item.rubricPoints.length} 个采分锚点</span>
                      <span>
                        {selected ? (
                          <strong className="text-[var(--accent-primary)]">当前练习中</strong>
                        ) : (
                          `${item.translationPairs.length} 组规范词`
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!mobile && !caseGridExpanded && !caseSearch.trim() && filteredCases.length > 3 && (
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
              <span>
                当前仅展示精选 3 套（筛选结果共 {filteredCases.length} 套），支持按题型或年份关键词检索
              </span>
              <button
                type="button"
                onClick={() => setCaseGridExpanded(true)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                展开查看其余 {filteredCases.length - 3} 套真题
                <ChevronDown className="size-3.5" />
              </button>
            </div>
          )}
        </div>
  );

  const reference = (
    <details key={currentCase.id} className="space-y-4 p-4">
      <summary className="cursor-pointer font-bold">防剧透 · 展开本题深度解析与参考答案</summary>
      <h3>审题破题与材料拆解</h3>
      <p className="whitespace-pre-wrap leading-7">{currentCase.officialAnalysis || "本题解析尚未收录"}</p>
      <h3>规范参考答案（{(currentCase.referenceAnswer || "").replace(/\s/g, "").length} 字）</h3>
      <button type="button" onClick={() => { void navigator.clipboard.writeText(currentCase.referenceAnswer || "").catch(() => alert("复制失败，请手动选择答案复制")); }}>复制答案</button>
      <p className="whitespace-pre-wrap leading-7">{currentCase.referenceAnswer || "本题参考答案尚未收录"}</p>
      <h3>采分点与材料溯源</h3>
      {currentCase.rubricPoints.map(point => (
        <button key={point.id} type="button" className="block w-full rounded-xl border p-3 text-left"
          onClick={() => handleLocateParagraph(point.sourceParagraphId, point.sourceQuote)}>
          <strong>{point.title}：{point.normPhrase}</strong><p>{point.sourceQuote}</p>
        </button>
      ))}
    </details>
  );

  return (
    <div className="mobile-touch space-y-3 md:space-y-6">
      {mobile ? (
        <>
          <Card className="flex items-center gap-2 !p-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Badge tone={questionTypeTone(currentCase.questionType)}>{currentCase.questionTypeLabel}</Badge>
                {currentCase.wordLimit} 字 · {currentCase.maxScore} 分
              </div>
              <h2 className="mt-1 line-clamp-2 text-sm font-semibold">{currentCase.title}</h2>
            </div>
            <Button variant="secondary" size="sm" className="shrink-0" aria-haspopup="dialog"
              onClick={() => { setCasePage(Math.max(0, Math.floor(currentFilteredIndex / CASE_PAGE_SIZE))); setCasePicker(true); }}>
              换题 ({cases.length})
            </Button>
          </Card>
          {casePicker && (
            <MobileSheet title="申论题库" onClose={() => setCasePicker(false)}
              footer={<div className="flex items-center justify-between gap-2">
                <Button size="sm" variant="secondary" disabled={pickerPage === 0} onClick={() => setCasePage(pickerPage - 1)}>上一页</Button>
                <span className="text-xs tabular-nums">{pickerPage + 1} / {casePages} 页</span>
                <Button size="sm" variant="secondary" disabled={pickerPage + 1 >= casePages} onClick={() => setCasePage(pickerPage + 1)}>下一页</Button>
              </div>}>
              {caseLibrary}
              <Button className="mt-3 w-full" variant="secondary" onClick={() => { setShowWebSearch(v => !v); setCasePicker(false); }}>
                <Globe size={15} />{showWebSearch ? "收起联网搜申论" : "联网搜申论真题"}
              </Button>
            </MobileSheet>
          )}
        </>
      ) : (
      <SectionTitle className="hidden md:flex"
        eyebrow="04 / SHENLUN ANATOMY IDE"
        title="申论材料解剖台 · Git-Diff 微创升格"
        description="左侧五色笔解剖给定资料、原文锚点双向溯源；右侧 25 列红格方格纸实战、手写 OCR 识图、规范词转译与阅卷组红删绿增微创精批。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showWebSearch ? "primary" : "secondary"}
              size="sm"
              onClick={() => setShowWebSearch((v) => !v)}
            >
              <Globe className="size-3.5" aria-hidden="true" />
              {showWebSearch ? "收起联网搜申论" : "联网搜申论真题"}
            </Button>
            <Badge tone="neutral" className="font-mono">
              <Database className="size-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              真题库 {cases.length} 套
            </Badge>
            <Badge tone="primary" className="hidden md:inline-flex">
              <Highlighter className="size-3.5" aria-hidden="true" />
              快捷键 <Kbd className="ml-1 !h-4 !min-w-4 !text-[9px]">1</Kbd>–
              <Kbd className="!h-4 !min-w-4 !text-[9px]">5</Kbd> 切笔色
            </Badge>
            {history.length > 0 && (
              <Badge tone="success">
                <History className="size-3.5" aria-hidden="true" />
                本案已精批 {history.length} 次
              </Badge>
            )}
          </div>
        }
      />
      )}
      {showWebSearch && <LiveWebSearchPanel defaultMode="shenlun" compact />}

      {/* 浮动提示条 */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-3 bottom-[calc(var(--mobile-bottom)+76px)] md:left-auto md:right-6 md:bottom-6 z-50 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--accent-primary)_35%,transparent)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-float)]"
        >
          <Sparkles className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
      {!mobile && <Card className="hidden p-4 sm:p-5 md:block">{caseLibrary}</Card>}
      {mobile && (
        <div className="sticky top-[var(--mobile-top)] z-10 bg-[var(--bg-canvas)] py-1">
          <div role="group" aria-label="申论工作台" className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1">
            {mobileSections.map(({ id, icon: Icon, label }) => (
              <button key={id} aria-pressed={id === section} onClick={() => switchSection(id)}
                className="flex items-center justify-center gap-1 rounded-xl text-xs font-medium text-[var(--text-secondary)] aria-pressed:bg-[var(--bg-surface)] aria-pressed:font-bold aria-pressed:text-[var(--accent-primary)] aria-pressed:shadow-sm">
                <Icon size={14} />{label}
              </button>
            ))}
          </div>
        </div>
      )}
      {(!mobile || section === "answer") && <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="hidden md:flex flex-wrap items-center gap-2">
              <Badge tone={questionTypeTone(currentCase.questionType)}>
                {currentCase.questionTypeLabel}
              </Badge>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {currentCase.source}
              </span>
              <Badge tone="neutral">上限 {currentCase.wordLimit} 字</Badge>
              <Badge tone="primary">满分 {currentCase.maxScore} 分</Badge>
            </div>
            <p className="font-display text-[15px] font-medium leading-7 text-[var(--text-primary)]">
              {currentCase.prompt}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                作答要求：
              </span>
              {currentCase.requirements.map((req, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                >
                  {req}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>}

      {/* 核心桌面/平板双栏 IDE 工作台（左 6 栏材料解剖 + 右 6 栏实战作答/精批） */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* ================= 左 6 栏：给定资料 5 色批注解剖台 ================= */}
        {(!mobile || section === "materials") && <section
          aria-label="给定资料五色批注解剖台"
          className="flex flex-col min-w-0 md:overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] lg:sticky lg:top-[82px] lg:col-span-6 lg:max-h-[calc(100dvh-104px)]"
        >
          {/* 顶部 5 色批注工具栏 */}
          <div className="max-md:sticky max-md:top-[calc(var(--mobile-top)+54px)] max-md:z-[5] max-md:rounded-t-2xl max-md:backdrop-blur-xl shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-2 py-2 md:px-4 md:py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="hidden md:flex items-center gap-2">
                <BookOpen className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  给定资料五色解剖台
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  划词或点段落标画
                </span>
              </div>
              <span className="pl-1 text-xs text-[var(--text-secondary)] md:hidden">长按划词标注</span>
              <Button
                size="sm"
                variant={showKeySnippets ? "primary" : "secondary"}
                onClick={() => setShowKeySnippets((v) => !v)}
                className="md:!min-h-[30px] !px-2.5 !text-xs"
              >
                {showKeySnippets ? (
                  <>
                    <EyeOff className="size-3.5" aria-hidden="true" />
                    隐藏参考锚点
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" aria-hidden="true" />
                    {mobile ? "显示采分提示" : `透视参考采分锚点 (${totalKeySnippetCount})`}
                  </>
                )}
              </Button>
            </div>

            {/* 5 色荧光笔按钮 */}
            <div className="mt-1 grid grid-cols-5 md:mt-2.5 md:flex flex-wrap items-center gap-1.5">
              {PEN_ORDER.map((penKey) => {
                const meta = ANNOTATION_META[penKey];
                const isActive = activePen === penKey;
                return (
                  <button
                    key={penKey}
                    type="button"
                    onClick={() => setActivePen(penKey)}
                    aria-pressed={isActive}
                    className={cn(
                      "inline-flex items-center max-md:min-h-10 max-md:justify-center gap-1 md:gap-1.5 rounded-lg border md:px-2.5 py-1.5 text-xs font-medium transition-all",
                      isActive
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    )}
                    style={{
                      borderColor: isActive ? meta.border : undefined,
                      boxShadow: isActive ? `0 0 0 2px ${meta.bg}` : undefined,
                    }}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.border }}
                    />
                    <span>{mobile ? meta.label.slice(0, 2) : meta.label}</span>
                    <Kbd className="!h-4 !min-w-4 !px-1 !text-[9px]">{meta.hotkey}</Kbd>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 给定资料段落滚动区 */}
          <div className="min-h-0 flex-1 space-y-5 md:overflow-y-auto p-2 sm:p-4 sm:p-5">
            <div className="mb-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 max-md:text-xs">
              <p className="text-[var(--text-secondary)]">引用范围：{currentCase.citedMaterials || "未标注，请核对题目要求"}</p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">已收录 {currentCase.materials.length} 则材料 · {currentCase.materials.reduce((n, b) => n + b.paragraphs.length, 0)} 段</p>
              <nav className="mt-2 flex flex-wrap gap-1.5" aria-label="给定资料目录">
                <a
                  href="#material-start"
                  className="inline-flex min-h-9 items-center rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]"
                >
                  {mobile ? "全部" : "全部材料"}
                </a>
                {currentCase.materials.map((b, idx) => (
                  <a
                    key={b.id}
                    href={`#material-${b.id}`}
                    aria-label={b.label}
                    className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    {mobile ? `材料${idx + 1}` : b.label}
                  </a>
                ))}
              </nav>
            </div>
            <div id="material-start" className="max-md:scroll-mt-56" />
{currentCase.materials.map((block) => (
              <div id={`material-${block.id}`} key={block.id} className="space-y-3 max-md:scroll-mt-56">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-[var(--accent-primary)]" />
                  <h3 className="text-xs font-bold tracking-wider text-[var(--accent-primary)] uppercase">
                    {block.label}
                  </h3>
                </div>

                <div className="space-y-3">
                  {block.paragraphs.map((para) => {
                    const code = paragraphCodeMap[para.id] ?? para.id;
                    const isLocated = locatedTarget?.paragraphId === para.id;
                    const paraAnnotations = currentAnnotations.filter(
                      (a) => a.paragraphId === para.id
                    );
                    const hasPending = pendingSelection?.paragraphId === para.id;

                    // Assemble non-overlapping highlight spans
                    const spans: TextSpan[] = [];
                    if (showKeySnippets && para.keySnippets) {
                      for (const ks of para.keySnippets) {
                        const idx = para.text.indexOf(ks.text);
                        if (idx !== -1) {
                          spans.push({
                            start: idx,
                            end: idx + ks.text.length,
                            kind: "snippet",
                            priority: 1,
                            annotationType: ks.type,
                            normTerm: ks.normTerm,
                          });
                        }
                      }
                    }
                    for (const ann of paraAnnotations) {
                      const idx = para.text.indexOf(ann.text);
                      if (idx !== -1) {
                        spans.push({
                          start: idx,
                          end: idx + ann.text.length,
                          kind: "user",
                          priority: 2,
                          annotationType: ann.type,
                          normTerm: ann.normTerm,
                        });
                      }
                    }
                    if (isLocated && locatedTarget?.quote) {
                      const quoteRanges = findQuoteRanges(
                        para.text,
                        locatedTarget.quote
                      );
                      for (const r of quoteRanges) {
                        spans.push({
                          start: r.start,
                          end: r.end,
                          kind: "located",
                          priority: 3,
                        });
                      }
                    }

                    const primaryMarkColor =
                      paraAnnotations.length > 0
                        ? ANNOTATION_META[paraAnnotations[paraAnnotations.length - 1].type]
                            .border
                        : undefined;

                    return (
                      <div
                        key={isLocated ? `${para.id}-${locatedTarget.nonce}` : para.id}
                        ref={(el) => {
                          paragraphRefs.current[para.id] = el;
                        }}
                        data-paragraph-id={para.id}
                        className={cn(
                          "group max-md:scroll-mt-[calc(var(--mobile-top)+170px)] rounded-xl border bg-[var(--bg-canvas)]/45 p-3.5 transition-all",
                          isLocated
                            ? "pulse-highlight border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_8%,var(--bg-surface))] ring-2 ring-[var(--warning)]/45"
                            : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                        )}
                        style={{
                          borderLeftWidth: primaryMarkColor ? "3.5px" : undefined,
                          borderLeftColor: isLocated
                            ? "var(--warning)"
                            : primaryMarkColor,
                        }}
                      >
                        {/* 溯源命中提示条 */}
                        {isLocated && (
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[color-mix(in_srgb,var(--warning)_14%,var(--bg-surface))] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--warning)]">
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="size-3.5" aria-hidden="true" />
                              采分点原文溯源命中 · 已定位高亮原句
                            </span>
                            <button
                              type="button"
                              onClick={() => setLocatedTarget(null)}
                              className="inline-flex items-center gap-0.5 rounded px-1 hover:bg-[var(--bg-surface)]/70"
                              aria-label="关闭溯源高亮"
                            >
                              <X className="size-3" />
                              清除
                            </button>
                          </div>
                        )}

                        {/* 段落头部：编号徽章 + 快捷操作 */}
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold",
                                isLocated
                                  ? "bg-[var(--warning)] text-[var(--bg-surface)]"
                                  : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                              )}
                              title={`段落 ID: ${para.id}`}
                            >
                              {code}
                            </span>
                            {paraAnnotations.length > 0 && (
                              <span className="text-[10px] text-[var(--text-muted)]">
                                已标画 {paraAnnotations.length} 处
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 opacity-85 transition-opacity group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => handleQuickMarkParagraph(para)}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                              title={`使用当前笔色「${ANNOTATION_META[activePen].label}」标记该段核心句`}
                            >
                              <span
                                className="size-2 rounded-full"
                                style={{ backgroundColor: ANNOTATION_META[activePen].border }}
                              />
                              标画要点
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const best =
                                  para.keySnippets?.[0]?.normTerm ??
                                  para.text.slice(0, 42);
                                appendToDraft(
                                  best,
                                  `已提取 ${code} 句段到作答区`
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                              title="提取本段核心表达插入作答区"
                            >
                              {mobile ? "插入作答" : "提取到右侧"}
                              <ArrowRight className="size-3" />
                            </button>
                          </div>
                        </div>

                        {/* 段落正文（支持鼠标划词） */}
                        <p
                          onMouseUp={() => handleParagraphMouseUp(para)}
                          onTouchEnd={event => {
                            const paragraph = event.currentTarget;
                            window.requestAnimationFrame(() => {
                              if (paragraph.contains(window.getSelection()?.anchorNode ?? null)) handleParagraphMouseUp(para);
                            });
                          }}
                          className="font-display max-md:text-base select-text text-[14.5px] leading-[1.95] text-[var(--text-primary)]"
                        >
                          {renderAnnotatedParagraph(para.text, spans)}
                        </p>

                        {/* 鼠标划词浮现操作条 */}
                        {hasPending && pendingSelection && (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[color-mix(in_srgb,var(--accent-primary)_32%,transparent)] bg-[var(--accent-soft)] px-3 py-2 text-xs">
                            <span className="line-clamp-1 max-w-[220px] font-medium text-[var(--text-primary)]">
                              已划选：“{pendingSelection.text}”
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => {
                                  addAnnotation(
                                    para,
                                    pendingSelection.text,
                                    activePen
                                  );
                                  setPendingSelection(null);
                                  window.getSelection()?.removeAllRanges();
                                }}
                                className="md:!min-h-[26px] !px-2 !py-0.5 !text-[11px]"
                              >
                                用「{ANNOTATION_META[activePen].label.split("/")[0]}」色标画
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  appendToDraft(
                                    pendingSelection.text,
                                    "已将划选句段插入右侧作答区"
                                  );
                                  setPendingSelection(null);
                                  window.getSelection()?.removeAllRanges();
                                }}
                                className="md:!min-h-[26px] !px-2 !py-0.5 !text-[11px]"
                              >
                                直接插入右侧
                              </Button>
                              <button
                                type="button"
                                onClick={() => setPendingSelection(null)}
                                className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                aria-label="取消划词"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* 透视参考采分锚点卡片（开关开启时显示） */}
                        {showKeySnippets &&
                          para.keySnippets &&
                          para.keySnippets.length > 0 && (
                            <div className="mt-3 space-y-1.5 border-t border-dashed border-[var(--border-subtle)] pt-2.5">
                              <div className="text-[10px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                                本段透视采分锚点（点击收入剪贴板 / 插入规范词）
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {para.keySnippets.map((ks, idx) => {
                                  const meta = ANNOTATION_META[ks.type];
                                  return (
                                    <div
                                      key={idx}
                                      className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px]"
                                      style={{
                                        borderColor: meta.border,
                                        backgroundColor: meta.bg,
                                      }}
                                    >
                                      <span className="font-semibold text-[var(--text-primary)]">
                                        [{meta.label.split("/")[0]}] {ks.normTerm}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          addAnnotation(
                                            para,
                                            ks.text,
                                            ks.type,
                                            ks.normTerm
                                          )
                                        }
                                        className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                                      >
                                        + 剪贴板
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          appendToDraft(
                                            ks.normTerm,
                                            `已插入规范词「${ks.normTerm}」`
                                          )
                                        }
                                        className="rounded bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-contrast)]"
                                      >
                                        插入作答
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 底部：已标画要点剪贴板 */}
          <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setClipboardExpanded((v) => !v)}
                className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <ClipboardList
                  className="size-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>已标画要点剪贴板</span>
                <Badge tone={currentAnnotations.length > 0 ? "primary" : "neutral"}>
                  {currentAnnotations.length} 条
                </Badge>
                {clipboardExpanded ? (
                  <ChevronDown className="size-3.5 text-[var(--text-muted)]" />
                ) : (
                  <ChevronUp className="size-3.5 text-[var(--text-muted)]" />
                )}
              </button>

              <div className="flex items-center gap-1.5">
                {currentAnnotations.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleClearAnnotations}
                      className="rounded px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--danger)]"
                    >
                      清空
                    </button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={handleConvertClipboardToDraft}
                      className="md:!min-h-[28px] !px-2.5 !text-[11px]"
                    >
                      <Wand2 className="size-3.5" aria-hidden="true" />
                      {mobile ? "生成草稿" : "转为规范词草稿插入右侧"}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {clipboardExpanded && (
              <div className="max-h-44 space-y-1.5 overflow-y-auto border-t border-[var(--border-subtle)] px-4 py-2.5">
                {currentAnnotations.length === 0 ? (
                  <p className="py-1.5 text-center text-[11px] text-[var(--text-muted)]">
                    在上方材料中<strong>划选文字</strong>或点击段落右上角<strong>「标画要点」</strong>，即可实时汇总要点并一键生成规范词草稿。
                  </p>
                ) : (
                  currentAnnotations.map((item) => {
                    const meta = ANNOTATION_META[item.type];
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: meta.bg,
                                color: meta.border,
                              }}
                            >
                              {meta.label.split("/")[0]}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--text-muted)]">
                              {item.paragraphCode}
                            </span>
                            <span className="truncate text-[11px] text-[var(--text-secondary)]">
                              {item.text}
                            </span>
                          </div>
                          {item.normTerm && (
                            <div className="text-[11px] font-medium text-[var(--accent-primary)]">
                              → 推荐规范词：{item.normTerm}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              appendToDraft(
                                item.normTerm ?? item.text,
                                "已将该条要点插入右侧作答区"
                              )
                            }
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
                            title="插入右侧作答区"
                          >
                            <Plus className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAnnotation(item.id)}
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--danger)]"
                            title="移除标画"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </section>}

        {/* ================= 右 6 栏：四大实战模式 Tab + 精批报告 + 进步曲线 ================= */}
        {(!mobile || section !== "materials") && <section
          aria-label="申论实战作答与四维精批区"
          className="min-w-0 space-y-5 lg:col-span-6"
        >
          {/* 四大实战模式 Tab 卡片 */}
          {(!mobile || section === "answer") && <Card className="p-4 sm:p-5">
            <div
              className="grid grid-cols-4 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              role="tablist"
              aria-label="实战练习模式"
            >
              {[
                { id: "editor" as const, label: mobile ? "作答" : "方格纸实战", icon: PenTool },
                { id: "ocr" as const, label: mobile ? "拍照" : "手写 OCR 精批", icon: Camera },
                { id: "translate" as const, label: mobile ? "转译" : "规范词转译", icon: ScanText },
                { id: "reference" as const, label: "📖 深度解析与参考答案", icon: ScanText },
                { id: "outline" as const, label: mobile ? "立意" : "5分钟立意沙盘", icon: Compass },
              ].filter(tab => !mobile || tab.id !== "reference").map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg px-0.5 md:gap-1.5 md:px-2.5 py-2 text-xs font-semibold transition-all",
                      active
                        ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 全局错误条 */}
            {gradeError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,var(--bg-surface))] px-3.5 py-2.5 text-xs text-[var(--danger)]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{gradeError}</span>
                <button
                  type="button"
                  onClick={() => setGradeError(null)}
                  aria-label="关闭提示"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* ---------------- TAB 1: 方格纸实战编辑器 ---------------- */}
            {activeTab === "reference" && reference}
            {activeTab === "editor" && (
              <div className="mt-3 flex flex-col gap-3 pb-14 md:mt-4 md:block md:space-y-4 md:pb-0">
                {/* Keep writing tools available below the mobile answer field. */}
                <div className="order-last flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleLoadDemoDraft}
                      className="!border-[color-mix(in_srgb,var(--accent-primary)_35%,transparent)] !text-[var(--accent-primary)]"
                    >
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      {mobile ? "导入练习稿" : demoButtonLabel}
                    </Button>
                    {currentDraft.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => { if (!mobile || window.confirm("清空本题作答内容？")) updateCurrentDraft(""); }}
                      >
                        <Eraser className="size-3.5" aria-hidden="true" />
                        清空
                      </Button>
                    )}
                  </div>

                  {/* 视图切换器 */}
                  <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                    {[
                      { id: "split" as const, label: "红格联动" },
                      { id: "text" as const, label: "清爽文本" },
                      { id: "grid" as const, label: "纯红格纸" },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => mobile ? setPhoneView(mode.id) : setEditorViewMode(mode.id)}
                        aria-pressed={viewMode === mode.id}
                        className={cn(
                          "rounded-md px-2 py-1 font-medium transition-colors",
                          viewMode === mode.id
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 精准字数/格数指示条 */}
                <div className="hidden space-y-1.5 md:block">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--text-secondary)]">实计格数</span>
                      <span
                        className={cn(
                          "font-mono text-sm font-bold tabular-nums",
                          isOverLimit ? "text-[var(--danger)]" : "text-[var(--text-primary)]"
                        )}
                      >
                        {charCount}
                        <span className="font-normal text-[var(--text-muted)]">
                          {" "}
                          / {currentCase.wordLimit} 格
                        </span>
                      </span>
                      {gridModel.occupiedBoxes !== charCount && (
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          （含分段占 {gridModel.occupiedBoxes} 格）
                        </span>
                      )}
                    </div>

                    {isOverLimit ? (
                      <Badge tone="danger">
                        超格 +{charCount - currentCase.wordLimit} 字 · 考场直接截断！
                      </Badge>
                    ) : (
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        剩余 {Math.max(0, currentCase.wordLimit - charCount)} 格
                      </span>
                    )}
                  </div>
                  <ProgressBar
                    value={charCount}
                    max={currentCase.wordLimit}
                    tone={
                      isOverLimit
                        ? "danger"
                        : wordPct >= 80
                        ? "success"
                        : "primary"
                    }
                    label="申论作答字数进度"
                  />
                </div>

                {/* 清爽文本域 */}
                {viewMode !== "grid" && (
                  <div className="space-y-1.5">
                    <textarea
                      value={currentDraft}
                      onChange={(e) => updateCurrentDraft(e.target.value)}
                      onFocus={() => setIsWriting(true)}
                      onBlur={() => setIsWriting(false)}
                      rows={mobile ? (isWriting ? 6 : 9) : viewMode === "split" ? 7 : 12}
                      placeholder={mobile ? `在此作答，上限 ${currentCase.wordLimit} 字…` : `请按「1. 前置总括词：具体提炼要点。」结构在此作答（上限 ${currentCase.wordLimit} 字）...\n也可点击上方「${demoButtonLabel}」，对照演练四维阅卷与逐句升格。`}
                      aria-label="申论作答"
                      className="max-md:!text-[17px] max-md:scroll-mb-40 md:font-display w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-3.5 text-[15px] leading-8 text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                    />
                  </div>
                )}

                {/* 真实 25 列申论红格方格纸预览视图 */}
                {viewMode !== "text" && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                        <LayoutGrid
                          className="size-3.5 text-[var(--danger)]"
                          aria-hidden="true"
                        />
                        <span>国考/省考 25 列仿真红格方格纸</span>
                        <span className="font-mono text-[10px] font-normal text-[var(--text-muted)]">
                          25 字/行 × {gridModel.totalRows} 行
                        </span>
                      </div>
                      {currentCase.wordLimit > 450 && (
                        <button
                          type="button"
                          onClick={() => setExpandFullGrid((v) => !v)}
                          className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          {expandFullGrid
                            ? "收起多余空行"
                            : `展开完整 ${currentCase.wordLimit} 格`}
                        </button>
                      )}
                    </div>

                    <div className="max-h-[360px] overflow-auto rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,var(--border-subtle))] bg-[var(--bg-surface)] p-2.5 sm:p-3">
                      <div
                        className="shenlun-grid grid min-w-[460px]"
                        style={{
                          gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
                        }}
                        aria-label="25列申论方格纸预览"
                      >
                        {gridModel.cells.map((cell) => (
                          <div
                            key={cell.boxIndex}
                            className={cn(
                              "shenlun-grid-cell relative aspect-square !h-auto !w-full !text-[12px] !leading-none sm:!text-[13px]",
                              cell.isOverflow &&
                                "font-bold text-[var(--danger)]"
                            )}
                            style={
                              cell.isOverflow
                                ? {
                                    background:
                                      "color-mix(in srgb, var(--danger) 15%, var(--bg-surface))",
                                  }
                                : cell.boxIndex > currentCase.wordLimit
                                ? {
                                    background:
                                      "color-mix(in srgb, var(--danger) 4%, var(--bg-surface))",
                                  }
                                : undefined
                            }
                          >
                            <span>{cell.char}</span>
                            {cell.milestone && (
                              <span
                                className="pointer-events-none absolute right-0.5 bottom-0 font-mono text-[7px] leading-none font-semibold"
                                style={{
                                  color:
                                    cell.boxIndex === currentCase.wordLimit
                                      ? "var(--danger)"
                                      : "color-mix(in srgb, var(--danger) 65%, transparent)",
                                }}
                              >
                                {cell.milestone}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {isOverLimit && (
                      <div className="flex items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--danger)_9%,var(--bg-surface))] px-3 py-2 text-xs font-medium text-[var(--danger)]">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>
                          朱砂红警戒：当前已超出上限 {charCount - currentCase.wordLimit}{" "}
                          格！超出红格的文字在阅卷扫描时会被直接裁切，建议立即精简口语修饰词。
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* 主提交按钮 */}
                {mobile ? (
                  <div className="mobile-dock">
                    <span aria-live="polite" className={cn("text-sm font-semibold tabular-nums", isOverLimit ? "text-[var(--danger)]" : "text-[var(--text-secondary)]")}>
                      {charCount} / {currentCase.wordLimit} 字{isOverLimit && " · 超限"}
                    </span>
                    <Button loading={isGrading} onClick={() => { if (currentDraft.trim().length < 10) showToast("请至少输入 10 个字再提交批改"); else void submitGrade({ mode: "text", draft: currentDraft }); }}>
                      <Sparkles size={16} />一键批改
                    </Button>
                  </div>
                ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    提交后将从「要点命中 / 逻辑结构 / 公文规范 / 字数控制」四维精批并输出 Git-Diff
                  </span>
                  <Button
                    size="lg"
                    variant="primary"
                    loading={isGrading}
                    onClick={() => submitGrade({ mode: "text", draft: currentDraft })}
                  >
                    <Send className="size-4" aria-hidden="true" />
                    提交阅卷组四维精批
                  </Button>
                </div>
                )}
              </div>
            )}

            {/* ---------------- TAB 2: 手写答题卡拍照 OCR 精批 ---------------- */}
            {activeTab === "ocr" && (
              <div className="mt-4 space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all",
                    isDraggingFile
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent-primary)] hover:bg-[var(--bg-canvas)]"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                    <Upload className="size-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    拖拽或点击上传纸质手写方格答题卡照片
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    支持 PNG / JPG / WEBP（≤10MB）。系统自动转写文字、回填方格纸并直出四维精批与红笔 Git-Diff。
                  </p>
                </div>

                {/* 无照片快捷体验 */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    手边暂时没有纸质手写稿？可加载标准手写方格样卷体验拍照阅卷流程：
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleGenerateSampleOcrImage}
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    加载标准方格样卷
                  </Button>
                </div>

                {/* 图片预览区 */}
                {ocrImageDataUrl && (
                  <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2 text-xs">
                      <div className="flex items-center gap-2 truncate font-medium text-[var(--text-primary)]">
                        <FileText className="size-3.5 text-[var(--accent-primary)]" />
                        <span className="truncate">{ocrFileName}</span>
                        {ocrFileSizeLabel && (
                          <Badge tone="neutral">{ocrFileSizeLabel}</Badge>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOcrImageDataUrl(null);
                          setOcrFileName("");
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--danger)]"
                      >
                        <X className="size-3.5" />
                        移除重选
                      </button>
                    </div>
                    <div className="flex max-h-72 justify-center overflow-auto bg-[var(--bg-surface)] p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ocrImageDataUrl}
                        alt="上传的手写申论答题卡预览"
                        className="max-h-64 rounded-lg border border-[var(--border-subtle)] object-contain"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    未配置多模态 AI Key 时将自动启用本地智能识别引擎，确保离线可用
                  </span>
                  <Button
                    size="lg"
                    variant="primary"
                    loading={isGrading}
                    disabled={!ocrImageDataUrl}
                    onClick={() =>
                      submitGrade({
                        mode: "ocr_image",
                        imageBase64: ocrImageDataUrl ?? undefined,
                        draft: currentDraft || undefined,
                      })
                    }
                  >
                    <Camera className="size-4" aria-hidden="true" />
                    视觉 OCR 识别并阅卷精批
                  </Button>
                </div>
              </div>
            )}

            {/* ---------------- TAB 3: 白话 → 体制内规范词转译道场 ---------------- */}
            {activeTab === "translate" && (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {translationCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                          selectedCategory === cat
                            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge tone="success">
                      已通关 {masteredCount} / {currentCase.translationPairs.length}
                    </Badge>
                    <Button
                      size="sm"
                      variant={quizMaskMode ? "primary" : "secondary"}
                      onClick={() => {
                        setQuizMaskMode((prev) => !prev);
                        setRevealedPairs({});
                      }}
                      className="md:!min-h-[30px] !text-xs"
                    >
                      {quizMaskMode ? (
                        <>
                          <EyeOff className="size-3.5" />
                          自测遮罩中
                        </>
                      ) : (
                        <>
                          <Eye className="size-3.5" />
                          全部展开对照
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredTranslationPairs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                      本套真题当前分类下暂无预置规范词转译卡片，可切换其他真题或在左侧解剖台使用五色笔标画采分句。
                    </div>
                  ) : (
                    filteredTranslationPairs.map((pair, idx) => {
                    const pairKey = `${currentCase.id}-${idx}-${pair.colloquial}`;
                    const isRevealed = !quizMaskMode || Boolean(revealedPairs[pairKey]);
                    const isMastered = Boolean(masteredPairs[pairKey]);

                    return (
                      <div
                        key={pairKey}
                        className={cn(
                          "rounded-xl border p-3.5 transition-all",
                          isMastered
                            ? "border-[color-mix(in_srgb,var(--success)_38%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--success)_5%,var(--bg-surface))]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge tone="neutral">{pair.category}</Badge>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {pair.context}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setMasteredPairs((prev) => ({
                                ...prev,
                                [pairKey]: !prev[pairKey],
                              }))
                            }
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                              isMastered
                                ? "bg-[color-mix(in_srgb,var(--success)_14%,var(--bg-surface))] text-[var(--success)]"
                                : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            )}
                          >
                            <Check className="size-3" />
                            {isMastered ? "已掌握" : "标记掌握"}
                          </button>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 items-stretch gap-2.5 sm:grid-cols-2">
                          {/* 白话原句 */}
                          <div className="rounded-lg border border-[color-mix(in_srgb,var(--danger)_22%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--danger)_6%,var(--bg-surface))] px-3 py-2.5">
                            <div className="text-[10px] font-semibold text-[var(--danger)]">
                              考场白话 / 失分表达
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                              “{pair.colloquial}”
                            </p>
                          </div>

                          {/* 规范词翻转面 */}
                          <div
                            onClick={() =>
                              quizMaskMode &&
                              setRevealedPairs((prev) => ({
                                ...prev,
                                [pairKey]: !prev[pairKey],
                              }))
                            }
                            className={cn(
                              "relative rounded-lg border px-3 py-2.5 transition-all",
                              quizMaskMode && "cursor-pointer",
                              isRevealed
                                ? "border-[color-mix(in_srgb,var(--success)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--success)_8%,var(--bg-surface))]"
                                : "border-dashed border-[var(--accent-primary)]/45 bg-[var(--bg-surface)] hover:bg-[var(--accent-soft)]/50"
                            )}
                          >
                            <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--success)]">
                              <span>体制内采分规范词</span>
                              {quizMaskMode && (
                                <span className="text-[var(--accent-primary)]">
                                  {isRevealed ? "点击再遮罩" : "点击翻转揭晓"}
                                </span>
                              )}
                            </div>
                            {isRevealed ? (
                              <p className="font-display mt-1 text-[13px] font-semibold leading-relaxed text-[var(--text-primary)]">
                                {pair.formal}
                              </p>
                            ) : (
                              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                                先在心中口述规范表述，再点击此处验真…
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(pair.formal);
                                setCopiedPairKey(pairKey);
                                window.setTimeout(() => setCopiedPairKey(null), 1500);
                              } catch {
                                // Ignore clipboard failure
                              }
                            }}
                            className="md:!min-h-[26px] !px-2 !text-[11px]"
                          >
                            {copiedPairKey === pairKey ? (
                              <>
                                <Check className="size-3 text-[var(--success)]" />
                                已复制
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                复制规范词
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              appendToDraft(
                                pair.formal,
                                `已将规范词「${pair.formal}」插入作答区`
                              )
                            }
                            className="md:!min-h-[26px] !px-2.5 !text-[11px]"
                          >
                            <Plus className="size-3" />
                            插入作答区
                          </Button>
                        </div>
                      </div>
                    );
                  }))}
                </div>
              </div>
            )}

            {/* ---------------- TAB 4: 大作文 5 分钟立意防跑题沙盘 ---------------- */}
            {activeTab === "outline" && (
              <div className="mt-4 space-y-4">
                {/* 5分钟考场倒计时条 */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Clock
                      className={cn(
                        "size-4",
                        outlineSeconds <= 60
                          ? "text-[var(--danger)]"
                          : "text-[var(--accent-primary)]"
                      )}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        5 分钟考场极限审题立意计时
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        考场先用 5 分钟锁死「总论点 + 3 分论点」，彻底杜绝写到 600 字跑偏
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-mono text-lg font-bold tabular-nums",
                        outlineSeconds <= 60
                          ? "text-[var(--danger)]"
                          : "text-[var(--accent-primary)]"
                      )}
                    >
                      {formatSeconds(outlineSeconds)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setOutlineRunning((r) => !r)}
                      className="md:!min-h-[28px] !px-2"
                    >
                      {outlineRunning ? (
                        <>
                          <Pause className="size-3.5" />
                          暂停
                        </>
                      ) : (
                        <>
                          <Play className="size-3.5" />
                          开始
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setOutlineRunning(false);
                        setOutlineSeconds(300);
                      }}
                      className="md:!min-h-[28px] !px-2"
                      aria-label="重置5分钟计时"
                    >
                      <RotateCcw className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {/* 若当前不是大作文案例，提供一键切换入口同时兼容当前题 */}
                {!currentCase.essayOutlineGuide && essayCase && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--accent-primary)_25%,transparent)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs">
                    <span className="text-[var(--text-primary)]">
                      当前为「{currentCase.questionTypeLabel}」题，可直接练提纲骨架，或一键切换至大作文真题使用专属防跑题标尺：
                    </span>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleSelectCase(essayCase.id)}
                      className="md:!min-h-[28px] !text-[11px]"
                    >
                      切至大作文真题
                      <ArrowRight className="size-3" />
                    </Button>
                  </div>
                )}

                {/* 立意输入框 */}
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                      拟定标题（选填，建议对仗破题）
                    </label>
                    <input
                      type="text"
                      value={outlineTitle}
                      onChange={(e) => setOutlineTitle(e.target.value)}
                      placeholder="例如：向“新”而行、因地制宜，以高质量发展铸就时代新篇"
                      className="w-full text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                      核心总论点（一句话锚定全篇最高立意）
                    </label>
                    <textarea
                      value={outlineCore}
                      onChange={(e) => setOutlineCore(e.target.value)}
                      rows={2}
                      placeholder="请紧扣题干核心句与给定资料主旨，写出你的中心论点..."
                      className="w-full text-xs leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {([0, 1, 2] as const).map((idx) => (
                      <div key={idx}>
                        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                          分论点 {idx + 1}
                        </label>
                        <input
                          type="text"
                          value={outlineSubs[idx]}
                          onChange={(e) => {
                            const next: [string, string, string] = [...outlineSubs];
                            next[idx] = e.target.value;
                            setOutlineSubs(next);
                          }}
                          placeholder={
                            idx === 0
                              ? "分论点一：如聚焦科技创新/核心动能维度..."
                              : idx === 1
                              ? "分论点二：如聚焦产业升级/因地制宜维度..."
                              : "分论点三：如聚焦制度保障/人才民生落脚点..."
                          }
                          className="w-full text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={handleRunOutlineDiagnosis}
                    >
                      <ShieldAlert className="size-3.5" aria-hidden="true" />
                      防跑题结构诊断
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!outlineCore.trim() && outlineSubs.every((s) => !s.trim())}
                      onClick={() => {
                        const txt = buildOutlineDraftText();
                        appendToDraft(txt, "已将立意提纲带入方格纸编辑器，可继续扩写正文");
                      }}
                    >
                      带入方格纸扩写
                    </Button>
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    loading={isGrading}
                    disabled={buildOutlineDraftText().length < 10}
                    onClick={() =>
                      submitGrade({
                        mode: "text",
                        draft: buildOutlineDraftText(),
                      })
                    }
                  >
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    提交阅卷组评分
                  </Button>
                </div>

                {/* 诊断结果面板 */}
                {outlineDiagnosis && (
                  <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={outlineDiagnosis.overallTone}>
                        <Lightbulb className="size-3.5" />
                        {outlineDiagnosis.overallVerdict}
                      </Badge>
                      <div className="flex items-center gap-3 font-mono text-xs">
                        <span>
                          立意贴合 <strong>{outlineDiagnosis.coreScore}</strong>
                        </span>
                        <span>
                          架构完整 <strong>{outlineDiagnosis.structureScore}</strong>
                        </span>
                      </div>
                    </div>

                    {/* 建议 */}
                    <ul className="space-y-1 text-xs leading-6 text-[var(--text-secondary)]">
                      {outlineDiagnosis.suggestions.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="font-mono text-[var(--accent-primary)]">•</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>

                    {/* 防跑题红线核查 */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--danger)]">
                        防跑题陷阱雷达扫描
                      </div>
                      {outlineDiagnosis.trapAlerts.map((item, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-xs",
                            item.warning
                              ? "border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--danger)_8%,var(--bg-surface))]"
                              : "border-[color-mix(in_srgb,var(--success)_28%,transparent)] bg-[color-mix(in_srgb,var(--success)_6%,var(--bg-surface))]"
                          )}
                        >
                          <div className="font-semibold text-[var(--text-primary)]">
                            {item.warning ? "⚠ 雷区预警：" : "✓ 已规避："}
                            {item.trap}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {item.reason}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 参考立意骨架对照 */}
                    {currentCase.essayOutlineGuide && (
                      <div className="rounded-lg border border-[color-mix(in_srgb,var(--accent-primary)_25%,transparent)] bg-[var(--bg-surface)] p-3 text-xs">
                        <div className="font-semibold text-[var(--accent-primary)]">
                          阅卷组参考立意骨架对照
                        </div>
                        <p className="mt-1.5 font-medium text-[var(--text-primary)]">
                          参考总论点：{currentCase.essayOutlineGuide.coreThesis}
                        </p>
                        <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[var(--text-secondary)]">
                          {currentCase.essayOutlineGuide.subTheses.map((sub, i) => (
                            <li key={i}>{sub}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>}

          {(!mobile || section === "review") && <>
          {mobile && <Card className="!p-0">
            {!gradeResult && <p className="px-4 pt-4 text-sm text-[var(--text-secondary)]">完成作答并提交批改后，可在这里查看得分和修改建议。</p>}
            {reference}
          </Card>}

          {/* ================= 四维精批报告 + Git-Diff ================= */}
          {gradeResult && (
            <div ref={reportRef} className="max-md:scroll-mt-[calc(var(--mobile-top)+64px)]">
              <ShenlunGradeReport
                result={gradeResult}
                onLocateParagraph={handleLocateParagraph}
                onAdoptUpgraded={(upgraded) => {
                  updateCurrentDraft(upgraded);
                  setActiveTab("editor");
                  switchSection("answer");
                  showToast("已将升格定稿回填至方格纸，可继续精修后再评！");
                }}
                recognizedText={ocrMeta.recognizedText}
                ocrNotice={ocrMeta.ocrNotice}
                ocrUsedAi={ocrMeta.ocrUsedAi}
                submissionLabel={
                  activeSubmissionId ? `记录 ${activeSubmissionId.slice(-6)}` : undefined
                }
              />
            </div>
          )}

          {/* ================= 历史批改记录与进步曲线 ================= */}
          <Card className="p-5">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <History className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  历史精批档案与进步曲线
                </span>
              }
              description="每次提交自动落库本地 SQLite，随时回溯往期红笔 Diff 并追踪提分斜率"
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  loading={loadingHistory}
                  onClick={() => fetchHistory(currentCase.id)}
                >
                  <RotateCcw className="size-3.5" />
                  刷新
                </Button>
              }
            />

            {history.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                本案暂无历史精批记录。可在上方输入作答（或点击「{demoButtonLabel}」）完成首次四维阅卷精批！
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <ProgressCurveChart
                  submissions={history}
                  maxScore={currentCase.maxScore}
                  activeId={activeSubmissionId}
                  onSelect={handleInspectHistory}
                />

                <div className="space-y-2">
                  {history.slice(0, 6).map((rec, idx) => {
                    const isCurrent = rec.id === activeSubmissionId;
                    const pct =
                      rec.grade.maxScore > 0
                        ? rec.grade.totalScore / rec.grade.maxScore
                        : 0;
                    const tone: Tone =
                      pct >= 0.8
                        ? "success"
                        : pct >= 0.65
                        ? "primary"
                        : pct >= 0.5
                        ? "warning"
                        : "danger";

                    return (
                      <div
                        key={rec.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition-all",
                          isCurrent
                            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/50"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--border-strong)]"
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            #{history.length - idx}
                          </span>
                          <span className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                            {rec.grade.totalScore.toFixed(1)}
                            <span className="text-xs font-normal text-[var(--text-muted)]">
                              /{rec.grade.maxScore}
                            </span>
                          </span>
                          <Badge tone={tone}>
                            {rec.grade.gradeTier.split("·")[0].trim()}
                          </Badge>
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            {rec.grade.wordCount}字 ·{" "}
                            {rec.grade.usedAi ? "AI" : "规则"} ·{" "}
                            {new Date(rec.createdAt).toLocaleString("zh-CN", {
                              month: "2-digit",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant={isCurrent ? "primary" : "secondary"}
                            onClick={() => handleInspectHistory(rec)}
                            className="md:!min-h-[26px] !px-2 !text-[11px]"
                          >
                            {isCurrent ? "当前查看" : "看报告/Diff"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              updateCurrentDraft(rec.draft);
                              setActiveTab("editor");
                              switchSection("answer");
                              showToast("已恢复该历史作答稿到方格纸编辑器");
                            }}
                            className="md:!min-h-[26px] !px-2 !text-[11px]"
                          >
                            恢复此稿
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
          </>}
        </section>}
      </div>
    </div>
  );
}

export default ShenlunWorkbench;
