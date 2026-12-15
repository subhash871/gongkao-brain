"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileCheck2,
  GitCompareArrows,
  LocateFixed,
  MessageSquareQuote,
  Sparkles,
  Wand2,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card, CardHeader, ProgressBar, type Tone } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { DiffSegment, ShenlunGradeResult, ShenlunPointGrade } from "@/types/domain";

export interface ShenlunGradeReportProps {
  result: ShenlunGradeResult;
  onLocateParagraph: (paragraphId: string, sourceQuote: string) => void;
  onAdoptUpgraded?: (upgradedText: string) => void;
  recognizedText?: string;
  ocrNotice?: string;
  ocrUsedAi?: boolean;
  submissionLabel?: string;
}

interface AnnotatedDiffUnit {
  id: string;
  segment: DiffSegment;
  noteIndex?: number;
  sharedNote?: string;
  showInlineBubble?: boolean;
}

interface DiffNoteItem {
  index: number;
  note: string;
  delText?: string;
  addText?: string;
  kind: "replace" | "add" | "del";
}

function getScoreTone(score: number, maxScore: number): Tone {
  const pct = maxScore > 0 ? score / maxScore : 0;
  if (pct >= 0.8) return "success";
  if (pct >= 0.65) return "primary";
  if (pct >= 0.5) return "warning";
  return "danger";
}

function getDimensionTone(value: number): Tone {
  if (value >= 82) return "success";
  if (value >= 68) return "primary";
  if (value >= 55) return "warning";
  return "danger";
}

function formatGradeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function countGridChars(text: string): number {
  return text.replace(/\r?\n/g, "").length;
}

function buildAnnotatedDiff(segments: DiffSegment[]): {
  units: AnnotatedDiffUnit[];
  notes: DiffNoteItem[];
  delCount: number;
  addCount: number;
} {
  const units: AnnotatedDiffUnit[] = [];
  const notes: DiffNoteItem[] = [];
  let delCount = 0;
  let addCount = 0;

  let i = 0;
  while (i < segments.length) {
    const seg = segments[i];
    if (seg.type === "keep") {
      units.push({ id: `seg-${i}`, segment: seg });
      i += 1;
      continue;
    }

    const next = segments[i + 1];
    // Pair adjacent del + add that share the same note (micro-replacement pair)
    if (
      seg.type === "del" &&
      next &&
      next.type === "add" &&
      seg.note &&
      next.note === seg.note
    ) {
      delCount += 1;
      addCount += 1;
      const noteIndex = notes.length + 1;
      notes.push({
        index: noteIndex,
        note: seg.note,
        delText: seg.text.trim(),
        addText: next.text.trim(),
        kind: "replace",
      });
      units.push({
        id: `seg-${i}`,
        segment: seg,
        noteIndex,
        sharedNote: seg.note,
        showInlineBubble: false,
      });
      units.push({
        id: `seg-${i + 1}`,
        segment: next,
        noteIndex,
        sharedNote: seg.note,
        showInlineBubble: true,
      });
      i += 2;
      continue;
    }

    if (seg.type === "del") delCount += 1;
    if (seg.type === "add") addCount += 1;

    if (seg.note) {
      const noteIndex = notes.length + 1;
      notes.push({
        index: noteIndex,
        note: seg.note,
        delText: seg.type === "del" ? seg.text.trim() : undefined,
        addText: seg.type === "add" ? seg.text.trim() : undefined,
        kind: seg.type === "del" ? "del" : "add",
      });
      units.push({
        id: `seg-${i}`,
        segment: seg,
        noteIndex,
        sharedNote: seg.note,
        showInlineBubble: true,
      });
    } else {
      units.push({ id: `seg-${i}`, segment: seg });
    }
    i += 1;
  }

  return { units, notes, delCount, addCount };
}

export function ShenlunGradeReport({
  result,
  onLocateParagraph,
  onAdoptUpgraded,
  recognizedText,
  ocrNotice,
  ocrUsedAi,
  submissionLabel,
}: ShenlunGradeReportProps) {
  const [diffMode, setDiffMode] = useState<"diff" | "upgraded">("diff");
  const [showInlineNotes, setShowInlineNotes] = useState(true);
  const [pointFilter, setPointFilter] = useState<"all" | "gaps">("all");
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [copiedUpgraded, setCopiedUpgraded] = useState(false);
  const [copiedPointId, setCopiedPointId] = useState<string | null>(null);
  const [activeLocatedId, setActiveLocatedId] = useState<string | null>(null);

  const scoreTone = getScoreTone(result.totalScore, result.maxScore);
  const scorePct =
    result.maxScore > 0 ? Math.round((result.totalScore / result.maxScore) * 100) : 0;
  const isOverLimit = result.wordCount > result.wordLimit;
  const upgradedWordCount = useMemo(
    () => countGridChars(result.upgradedText),
    [result.upgradedText]
  );

  const pointStats = useMemo(() => {
    let hit = 0;
    let partial = 0;
    let missed = 0;
    for (const pt of result.pointBreakdown) {
      if (pt.status === "hit") hit += 1;
      else if (pt.status === "partial") partial += 1;
      else missed += 1;
    }
    return { hit, partial, missed, gaps: partial + missed };
  }, [result.pointBreakdown]);

  const filteredPoints = useMemo(() => {
    if (pointFilter === "gaps") {
      return result.pointBreakdown.filter((pt) => pt.status !== "hit");
    }
    return result.pointBreakdown;
  }, [pointFilter, result.pointBreakdown]);

  const { units, notes, delCount, addCount } = useMemo(
    () => buildAnnotatedDiff(result.diffSegments),
    [result.diffSegments]
  );

  const dimensionCards = [
    {
      key: "pointsHit",
      label: "要点命中",
      weightHint: "权重 60%",
      value: result.dimensions.pointsHit,
    },
    {
      key: "structure",
      label: "逻辑结构",
      weightHint: "权重 16%",
      value: result.dimensions.structure,
    },
    {
      key: "govStyle",
      label: "公文规范",
      weightHint: "权重 14%",
      value: result.dimensions.govStyle,
    },
    {
      key: "wordControl",
      label: "字数控制",
      weightHint: "权重 10%",
      value: result.dimensions.wordControl,
    },
  ];

  async function handleCopyUpgraded() {
    try {
      await navigator.clipboard.writeText(result.upgradedText);
      setCopiedUpgraded(true);
      window.setTimeout(() => setCopiedUpgraded(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  async function handleCopyPhrase(point: ShenlunPointGrade) {
    try {
      await navigator.clipboard.writeText(point.normPhrase);
      setCopiedPointId(point.rubricId);
      window.setTimeout(() => setCopiedPointId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  }

  function handleTriggerLocate(point: ShenlunPointGrade) {
    setActiveLocatedId(point.rubricId);
    onLocateParagraph(point.sourceParagraphId, point.sourceQuote);
  }

  return (
    <div className="space-y-5" aria-label="申论四维阅卷精批报告">
      {/* 1. 四维阅卷成绩单 */}
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1"
          style={{
            background:
              scoreTone === "success"
                ? "var(--success)"
                : scoreTone === "primary"
                ? "var(--accent-primary)"
                : scoreTone === "warning"
                ? "var(--warning)"
                : "var(--danger)",
          }}
        />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={result.usedAi ? "primary" : "neutral"}>
                {result.usedAi ? (
                  <>
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    AI 阅卷组精批引擎
                  </>
                ) : (
                  <>
                    <Cpu className="size-3.5" aria-hidden="true" />
                    本地规则精批引擎
                  </>
                )}
              </Badge>
              <Badge tone={isOverLimit ? "danger" : "neutral"}>
                {result.wordCount} / {result.wordLimit} 格
                {isOverLimit ? "（超格扣分）" : ""}
              </Badge>
              {submissionLabel && <Badge tone="neutral">{submissionLabel}</Badge>}
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {formatGradeTime(result.createdAt)}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-4xl font-bold tracking-tighter tabular-nums text-[var(--text-primary)] sm:text-5xl">
                {result.totalScore.toFixed(1)}
              </span>
              <span className="font-mono text-lg font-medium text-[var(--text-muted)] tabular-nums">
                / {result.maxScore} 分
              </span>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                （得分率 {scorePct}%）
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Badge tone={scoreTone} className="px-2.5 py-1 text-xs">
                <Award className="size-3.5" aria-hidden="true" />
                {result.gradeTier}
              </Badge>
            </div>
          </div>

          {/* 右上角命中概览印章 */}
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[var(--success)] tabular-nums">
                {pointStats.hit}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">精准命中</div>
            </div>
            <span className="h-6 w-px bg-[var(--border-subtle)]" />
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[var(--warning)] tabular-nums">
                {pointStats.partial}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">部分残缺</div>
            </div>
            <span className="h-6 w-px bg-[var(--border-subtle)]" />
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[var(--danger)] tabular-nums">
                {pointStats.missed}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">材料遗漏</div>
            </div>
          </div>
        </div>

        {/* OCR 识别提示条 */}
        {(ocrNotice || recognizedText) && (
          <div className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--accent-primary)_22%,transparent)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
            <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--accent-primary)]">
              <FileCheck2 className="size-3.5" aria-hidden="true" />
              <span>
                {ocrUsedAi
                  ? "多模态视觉 OCR 转写成功，已自动回填编辑器并完成四维精批"
                  : "手写答题卡识别完成（已自动回填至方格纸编辑器）"}
              </span>
            </div>
            {ocrNotice && (
              <p className="mt-1 text-[var(--text-secondary)]">{ocrNotice}</p>
            )}
          </div>
        )}

        {/* 四维进度条 */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {dimensionCards.map((dim) => {
            const dimTone = getDimensionTone(dim.value);
            return (
              <div
                key={dim.key}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {dim.label}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {dim.weightHint}
                    </span>
                  </div>
                  <span
                    className="font-mono text-sm font-semibold tabular-nums"
                    data-tone={dimTone}
                    style={{ color: "var(--tone-color)" }}
                  >
                    {Math.round(dim.value)}
                    <span className="text-[10px] font-normal text-[var(--text-muted)]">
                      /100
                    </span>
                  </span>
                </div>
                <ProgressBar
                  className="mt-2"
                  value={dim.value}
                  max={100}
                  tone={dimTone}
                  label={`${dim.label}得分`}
                />
              </div>
            );
          })}
        </div>

        {/* 阅卷组总评建议 */}
        {result.summaryAdvice.length > 0 && (
          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <MessageSquareQuote
                className="size-3.5 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              阅卷组核心提分指令
            </div>
            <ul className="space-y-1.5 text-xs leading-6 text-[var(--text-secondary)]">
              {result.summaryAdvice.map((advice, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                    {idx + 1}
                  </span>
                  <span>{advice}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* 2. 可溯源采分点诊断清单 */}
      <Card className="p-5 sm:p-6">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <LocateFixed className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
              可溯源采分点诊断清单
            </span>
          }
          description="点击「定位材料原文 ↗」将自动滚动左侧给定资料，脉动高亮对应漏点原句"
          action={
            <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPointFilter("all")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  pointFilter === "all"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                全部 ({result.pointBreakdown.length})
              </button>
              <button
                type="button"
                onClick={() => setPointFilter("gaps")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  pointFilter === "gaps"
                    ? "bg-[var(--bg-surface)] text-[var(--danger)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                漏点/残缺 ({pointStats.gaps})
              </button>
            </div>
          }
        />

        <div className="mt-4 space-y-3">
          {filteredPoints.length === 0 ? (
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_28%,transparent)] bg-[color-mix(in_srgb,var(--success)_8%,var(--bg-surface))] px-4 py-5 text-center text-xs font-medium text-[var(--success)]">
              全部核心采分点已精准命中！可切回「全部」逐条复核原文锚点。
            </div>
          ) : (
            filteredPoints.map((pt) => {
              const statusMeta =
                pt.status === "hit"
                  ? {
                      tone: "success" as Tone,
                      label: "命中",
                      icon: CheckCircle2,
                      borderColor: "color-mix(in srgb, var(--success) 26%, var(--border-subtle))",
                    }
                  : pt.status === "partial"
                  ? {
                      tone: "warning" as Tone,
                      label: "部分命中",
                      icon: AlertTriangle,
                      borderColor: "color-mix(in srgb, var(--warning) 34%, var(--border-subtle))",
                    }
                  : {
                      tone: "danger" as Tone,
                      label: "遗漏失分",
                      icon: XCircle,
                      borderColor: "color-mix(in srgb, var(--danger) 36%, var(--border-subtle))",
                    };
              const StatusIcon = statusMeta.icon;
              const isSelected = activeLocatedId === pt.rubricId;

              return (
                <div
                  key={pt.rubricId}
                  className={cn(
                    "rounded-xl border bg-[var(--bg-canvas)]/55 p-4 transition-all",
                    isSelected && "ring-2 ring-[var(--accent-primary)]/40"
                  )}
                  style={{ borderColor: statusMeta.borderColor }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={statusMeta.tone}>
                        <StatusIcon className="size-3.5" aria-hidden="true" />
                        {statusMeta.label}
                      </Badge>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {pt.title}
                      </h3>
                      <span
                        className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]"
                        title={`原文段落 ${pt.sourceParagraphId}`}
                      >
                        {pt.sourceParagraphId.replace(/^c\d+-/i, "").toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono text-sm font-semibold tabular-nums"
                        data-tone={statusMeta.tone}
                        style={{ color: "var(--tone-color)" }}
                      >
                        +{pt.earned.toFixed(1)}
                        <span className="text-xs font-normal text-[var(--text-muted)]">
                          {" "}
                          / {pt.weight} 分
                        </span>
                      </span>
                      <Button
                        size="sm"
                        variant={pt.status === "hit" ? "secondary" : "primary"}
                        onClick={() => handleTriggerLocate(pt)}
                        className="!min-h-[30px] !px-2.5 !py-1 !text-xs"
                      >
                        定位材料原文
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {/* 参考规范表述 */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <span className="mr-1.5 font-semibold text-[var(--accent-primary)]">
                        标准采分规范词：
                      </span>
                      <span className="font-display text-[13px] font-medium text-[var(--text-primary)]">
                        {pt.normPhrase}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyPhrase(pt)}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      title="复制规范词"
                    >
                      {copiedPointId === pt.rubricId ? (
                        <>
                          <Check className="size-3 text-[var(--success)]" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          复制
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {pt.feedback}
                  </p>

                  {pt.sourceQuote && (
                    <button
                      type="button"
                      onClick={() => handleTriggerLocate(pt)}
                      className="mt-2 flex w-full items-start gap-2 rounded-lg border border-dashed border-[var(--border-strong)]/70 bg-[var(--bg-surface)]/60 px-2.5 py-1.5 text-left text-[11px] leading-relaxed text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                    >
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                        原文锚点
                      </span>
                      <span className="line-clamp-2">“{pt.sourceQuote}”</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* 3. 核心王炸视图：Git-Diff 红删绿增微创升格对比 */}
      <Card className="p-5 sm:p-6">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              <GitCompareArrows
                className="size-4 text-[var(--danger)]"
                aria-hidden="true"
              />
              Git-Diff 红删绿增微创升格
              <Badge tone="danger">-{delCount} 删改</Badge>
              <Badge tone="success">+{addCount} 升格/补点</Badge>
            </span>
          }
          description="拒绝推翻重写的模板范文，保留你的答题骨架，逐句施行体制内规范词微创手术"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDiffMode("diff")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-semibold transition-colors",
                    diffMode === "diff"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  Diff 红笔批改视图
                </button>
                <button
                  type="button"
                  onClick={() => setDiffMode("upgraded")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-semibold transition-colors",
                    diffMode === "upgraded"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  升格后定稿视图
                </button>
              </div>
            </div>
          }
        />

        {diffMode === "diff" ? (
          <div className="mt-4 space-y-4">
            {/* 图例与批注开关 */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)]" />
                  保留原句
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-xs border"
                    style={{
                      background: "color-mix(in srgb, var(--danger) 18%, var(--bg-surface))",
                      borderColor: "color-mix(in srgb, var(--danger) 50%, transparent)",
                    }}
                  />
                  朱砂红删（口语/冗杂）
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-xs border"
                    style={{
                      background: "color-mix(in srgb, var(--success) 18%, var(--bg-surface))",
                      borderColor: "color-mix(in srgb, var(--success) 50%, transparent)",
                    }}
                  />
                  翡翠绿增（规范词/漏点补齐）
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowInlineNotes((v) => !v)}
                className="font-medium text-[var(--accent-primary)] hover:underline"
              >
                {showInlineNotes ? "收起行内红笔气泡" : "展开行内红笔气泡"}
              </button>
            </div>

            {/* 宣纸红边阅卷 Diff 正文区 */}
            <div
              className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 pl-5 sm:p-5 sm:pl-6"
              style={{
                borderLeftWidth: "3px",
                borderLeftColor: "color-mix(in srgb, var(--danger) 65%, transparent)",
              }}
            >
              <div className="font-display whitespace-pre-wrap text-[15px] leading-[2.15] text-[var(--text-primary)]">
                {units.map((unit) => {
                  const { segment, noteIndex, sharedNote, showInlineBubble } = unit;
                  const isHighlighted =
                    noteIndex !== undefined && activeNoteIndex === noteIndex;

                  if (segment.type === "keep") {
                    return <span key={unit.id}>{segment.text}</span>;
                  }

                  if (segment.type === "del") {
                    return (
                      <span
                        key={unit.id}
                        onMouseEnter={() =>
                          noteIndex !== undefined && setActiveNoteIndex(noteIndex)
                        }
                        onMouseLeave={() => setActiveNoteIndex(null)}
                        onClick={() =>
                          noteIndex !== undefined &&
                          setActiveNoteIndex((prev) =>
                            prev === noteIndex ? null : noteIndex
                          )
                        }
                        className={cn(
                          "mx-0.5 inline rounded px-1.5 py-0.5 line-through decoration-[var(--danger)] decoration-[1.5px] transition-all",
                          noteIndex !== undefined && "cursor-pointer",
                          isHighlighted && "ring-2 ring-[var(--danger)]/55"
                        )}
                        style={{
                          background:
                            "color-mix(in srgb, var(--danger) 14%, var(--bg-surface))",
                          color: "var(--danger)",
                          border:
                            "1px solid color-mix(in srgb, var(--danger) 28%, transparent)",
                        }}
                        title={sharedNote}
                      >
                        {segment.text}
                        {showInlineBubble && sharedNote && showInlineNotes && (
                          <span
                            className="ml-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold not-italic no-underline align-middle"
                            style={{
                              background:
                                "color-mix(in srgb, var(--danger) 14%, var(--bg-surface))",
                              color: "var(--danger)",
                              border:
                                "1px solid color-mix(in srgb, var(--danger) 35%, transparent)",
                            }}
                          >
                            红笔#{noteIndex} · {sharedNote}
                          </span>
                        )}
                      </span>
                    );
                  }

                  // segment.type === "add"
                  return (
                    <span
                      key={unit.id}
                      onMouseEnter={() =>
                        noteIndex !== undefined && setActiveNoteIndex(noteIndex)
                      }
                      onMouseLeave={() => setActiveNoteIndex(null)}
                      onClick={() =>
                        noteIndex !== undefined &&
                        setActiveNoteIndex((prev) =>
                          prev === noteIndex ? null : noteIndex
                        )
                      }
                      className={cn(
                        "mx-0.5 inline rounded px-1.5 py-0.5 font-semibold transition-all",
                        noteIndex !== undefined && "cursor-pointer",
                        isHighlighted && "ring-2 ring-[var(--success)]/55"
                      )}
                      style={{
                        background:
                          "color-mix(in srgb, var(--success) 15%, var(--bg-surface))",
                        color: "var(--success)",
                        border:
                          "1px solid color-mix(in srgb, var(--success) 32%, transparent)",
                      }}
                      title={sharedNote}
                    >
                      {segment.text}
                      {noteIndex !== undefined && !showInlineNotes && (
                        <sup className="ml-0.5 font-mono text-[10px] font-bold text-[var(--danger)]">
                          [{noteIndex}]
                        </sup>
                      )}
                      {showInlineBubble && sharedNote && showInlineNotes && (
                        <span
                          className="ml-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold align-middle"
                          style={{
                            background:
                              "color-mix(in srgb, var(--danger) 11%, var(--bg-surface))",
                            color: "var(--danger)",
                            border:
                              "1px solid color-mix(in srgb, var(--danger) 34%, transparent)",
                          }}
                        >
                          红笔#{noteIndex} · {sharedNote}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 红笔微创批注索引表 */}
            {notes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                  <span>红笔微创批注逐条拆解（共 {notes.length} 处）</span>
                  <span className="text-[11px] font-normal text-[var(--text-muted)]">
                    悬停或点击可联动高亮上方 Diff 句段
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {notes.map((item) => {
                    const active = activeNoteIndex === item.index;
                    return (
                      <button
                        key={item.index}
                        type="button"
                        onMouseEnter={() => setActiveNoteIndex(item.index)}
                        onMouseLeave={() => setActiveNoteIndex(null)}
                        onClick={() =>
                          setActiveNoteIndex((prev) =>
                            prev === item.index ? null : item.index
                          )
                        }
                        className={cn(
                          "w-full rounded-xl border p-3 text-left transition-all",
                          active
                            ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_7%,var(--bg-surface))]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold"
                            style={{
                              background:
                                "color-mix(in srgb, var(--danger) 14%, var(--bg-surface))",
                              color: "var(--danger)",
                            }}
                          >
                            {item.index}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {item.note}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] leading-relaxed">
                              {item.delText && (
                                <span className="rounded bg-[color-mix(in_srgb,var(--danger)_10%,var(--bg-surface))] px-1.5 py-0.5 text-[var(--danger)] line-through">
                                  {item.delText.slice(0, 48)}
                                  {item.delText.length > 48 ? "…" : ""}
                                </span>
                              )}
                              {item.delText && item.addText && (
                                <span className="font-mono text-[var(--text-muted)]">
                                  →
                                </span>
                              )}
                              {item.addText && (
                                <span className="rounded bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))] px-1.5 py-0.5 font-medium text-[var(--success)]">
                                  {item.addText.slice(0, 72)}
                                  {item.addText.length > 72 ? "…" : ""}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* 升格后定稿视图 */
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span>原稿 {result.wordCount} 格</span>
                <span className="font-mono text-[var(--text-muted)]">→</span>
                <span
                  className={cn(
                    "font-mono font-semibold",
                    upgradedWordCount > result.wordLimit
                      ? "text-[var(--warning)]"
                      : "text-[var(--success)]"
                  )}
                >
                  升格定稿 {upgradedWordCount} / {result.wordLimit} 格
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={handleCopyUpgraded}>
                  {copiedUpgraded ? (
                    <>
                      <Check className="size-3.5 text-[var(--success)]" />
                      已复制升格定稿
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      一键复制升格定稿
                    </>
                  )}
                </Button>
                {onAdoptUpgraded && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => onAdoptUpgraded(result.upgradedText)}
                  >
                    <Wand2 className="size-3.5" />
                    回填方格纸继续精修
                  </Button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,var(--border-subtle))] bg-[var(--bg-canvas)]/70 p-4 sm:p-5">
              <div className="font-display whitespace-pre-wrap text-[15px] leading-[2] text-[var(--text-primary)]">
                {result.upgradedText}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default ShenlunGradeReport;
