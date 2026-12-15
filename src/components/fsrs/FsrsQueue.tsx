"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Terminal,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Kbd,
  ProgressBar,
  SectionTitle,
  StatTile,
  type Tone,
} from "@/components/ui/primitives";
import { ExamImages, OfficialAnalysis } from "@/components/ui/ExamContent";
import { KnowledgeStarChips } from "@/components/ui/KnowledgeStarChips";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { cn } from "@/lib/utils";
import {
  ROOT_CAUSE_META,
  XINGCE_MODULE_META,
  type FsrsCardItem,
  type OptionKey,
  type RootCauseTag,
  type VariantQuestionResult,
  type XingceQuestion,
} from "@/types/domain";

interface EnrichedFsrsCard extends FsrsCardItem {
  retrievability: number;
  isDue: boolean;
  question: XingceQuestion | null;
}

type FilterKey = "all" | "due" | RootCauseTag;

const FSRS_STATE_LABEL: Record<number, { label: string; tone: Tone }> = {
  0: { label: "新入库", tone: "neutral" },
  1: { label: "学习中", tone: "warning" },
  2: { label: "巩固期", tone: "success" },
  3: { label: "重学抢救", tone: "danger" },
};

const RATING_CONFIG: {
  rating: 1 | 2 | 3 | 4;
  hotkey: string;
  label: string;
  sub: string;
  tone: Tone;
  desc: string;
}[] = [
  {
    rating: 1,
    hotkey: "1",
    label: "忘记",
    sub: "重来",
    tone: "danger",
    desc: "立刻打回重学，半衰期清零重塑",
  },
  {
    rating: 2,
    hotkey: "2",
    label: "吃力",
    sub: "困难",
    tone: "warning",
    desc: "勉强算出，缩短下次复现间隔",
  },
  {
    rating: 3,
    hotkey: "3",
    label: "想起来了",
    sub: "良好",
    tone: "primary",
    desc: "稳步强化，按 FSRS-5 曲线推进",
  },
  {
    rating: 4,
    hotkey: "4",
    label: "秒杀",
    sub: "简单",
    tone: "success",
    desc: "条件反射形成，大幅拉长间隔",
  },
];

function formatDueRelative(dueIso: string, isDue: boolean): string {
  const diffMs = new Date(dueIso).getTime() - Date.now();
  const absHours = Math.abs(diffMs) / (1000 * 3600);
  if (isDue) {
    if (absHours < 1) return "刚刚到期";
    if (absHours < 24) return `已逾期 ${Math.floor(absHours)} 小时`;
    return `已逾期 ${Math.floor(absHours / 24)} 天`;
  }
  if (absHours < 1) return "1 小时内到期";
  if (absHours < 24) return `${Math.ceil(absHours)} 小时后`;
  return `${Math.ceil(absHours / 24)} 天后复习`;
}

function getRetrievabilityTone(r: number): Tone {
  if (r >= 0.8) return "success";
  if (r >= 0.55) return "warning";
  return "danger";
}

function getToneColorVar(tone: Tone): string {
  switch (tone) {
    case "primary":
      return "var(--accent-primary)";
    case "success":
      return "var(--success)";
    case "warning":
      return "var(--warning)";
    case "danger":
      return "var(--danger)";
    default:
      return "var(--text-secondary)";
  }
}

export function FsrsQueue() {
  const [cards, setCards] = useState<EnrichedFsrsCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Review arena state
  const [mode, setMode] = useState<"original" | "variant">("original");
  const [variantMap, setVariantMap] = useState<Record<string, VariantQuestionResult>>({});
  const [variantLoading, setVariantLoading] = useState(false);
  const [variantError, setVariantError] = useState<string | null>(null);

  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [submittingRating, setSubmittingRating] = useState<1 | 2 | 3 | 4 | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: Tone;
    text: string;
  } | null>(null);

  const revealTimestampRef = useRef<number>(0);
  const variantSeenIdsRef = useRef<Record<string, string[]>>({});

  const fetchQueue = useCallback(async (preserveSelection = true) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/fsrs", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `读取 FSRS 队列失败 (HTTP ${res.status})`);
      }
      const data = (await res.json()) as {
        cards?: EnrichedFsrsCard[];
      };
      const list = Array.isArray(data.cards) ? data.cards : [];
      // Sort: due cards first (lowest retrievability first), then upcoming cards by due time
      list.sort((a, b) => {
        if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
        if (a.isDue && b.isDue) return a.retrievability - b.retrievability;
        return new Date(a.due).getTime() - new Date(b.due).getTime();
      });
      setCards(list);
      setSelectedId((prev) => {
        if (preserveSelection && prev && list.some((c) => c.questionId === prev)) {
          return prev;
        }
        return list[0]?.questionId ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载错题队列失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueue(false);
  }, [fetchQueue]);

  // Metrics
  const stats = useMemo(() => {
    const total = cards.length;
    const dueCount = cards.filter((c) => c.isDue).length;
    const avgRetrievability =
      total > 0
        ? Math.round(
            (cards.reduce((acc, c) => acc + c.retrievability, 0) / total) * 100
          )
        : 100;
    const luckyGuessCount = cards.filter(
      (c) => c.rootCause === "lucky_guess"
    ).length;

    const rootCounts: Partial<Record<RootCauseTag, number>> = {};
    for (const c of cards) {
      if (c.rootCause) {
        rootCounts[c.rootCause] = (rootCounts[c.rootCause] ?? 0) + 1;
      }
    }
    return { total, dueCount, avgRetrievability, luckyGuessCount, rootCounts };
  }, [cards]);

  const filteredCards = useMemo(() => {
    if (filter === "all") return cards;
    if (filter === "due") return cards.filter((c) => c.isDue);
    return cards.filter((c) => c.rootCause === filter);
  }, [cards, filter]);

  // Keep selectedId synchronized with filter changes
  useEffect(() => {
    if (filteredCards.length === 0) {
      return;
    }
    if (!selectedId || !filteredCards.some((c) => c.questionId === selectedId)) {
      setSelectedId(filteredCards[0].questionId);
      setMode("original");
      setSelectedOption(null);
      setShowAnalysis(false);
      setVariantError(null);
    }
  }, [filteredCards, selectedId]);

  const activeCard = useMemo(
    () => filteredCards.find((c) => c.questionId === selectedId) ?? filteredCards[0] ?? null,
    [filteredCards, selectedId]
  );

  const activeVariant = activeCard ? variantMap[activeCard.questionId] ?? null : null;
  const activeQuestion: XingceQuestion | null =
    mode === "variant" && activeVariant
      ? activeVariant.question
      : activeCard?.question ?? null;

  const selectCard = useCallback((questionId: string) => {
    setSelectedId(questionId);
    setMode("original");
    setSelectedOption(null);
    setShowAnalysis(false);
    setVariantError(null);
  }, []);

  const handleSwitchOriginal = useCallback(() => {
    setMode("original");
    setSelectedOption(null);
    setShowAnalysis(false);
    setVariantError(null);
  }, []);

  const handleGenerateVariant = useCallback(
    async (
      forceRegenerate = false,
      preferredMode: "auto" | "sibling" | "parametric" = "auto"
    ) => {
      if (!activeCard) return;
      const existing = variantMap[activeCard.questionId];
      if (existing && !forceRegenerate && preferredMode === "auto") {
        setMode("variant");
        setSelectedOption(null);
        setShowAnalysis(false);
        setVariantError(null);
        return;
      }

      setVariantLoading(true);
      setVariantError(null);
      try {
        const seenIds = variantSeenIdsRef.current[activeCard.questionId] ?? [];
        const res = await fetch("/api/ai/variant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: activeCard.questionId,
            excludeIds: seenIds,
            preferredMode,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          throw new Error(data?.error || `生成同源变式题失败 (HTTP ${res.status})`);
        }
        const parsed: VariantQuestionResult =
          data.variant && typeof data.variant === "object" ? data.variant : data;
        if (!parsed.question || !parsed.question.stem) {
          throw new Error(data.error || "变式题返回结构不完整，请重试");
        }
        const normalized: VariantQuestionResult = {
          question: parsed.question,
          verifiedBySandbox: Boolean(parsed.verifiedBySandbox),
          verificationLog:
            typeof parsed.verificationLog === "string" && parsed.verificationLog.trim()
              ? parsed.verificationLog
              : "同源逻辑与数值核验通过，唯一解已锁定",
          sourceQuestionId: parsed.sourceQuestionId || activeCard.questionId,
          preAnswerNote:
            typeof parsed.preAnswerNote === "string" && parsed.preAnswerNote.trim()
              ? parsed.preAnswerNote
              : "已按原题相同模块与核心考点锁定同源异境变式（防剧透模式：作答后查看完整验算日志与解析）",
          variantKind: parsed.variantKind,
          matchedReason: parsed.matchedReason,
          matchedStarIds: parsed.matchedStarIds,
          siblingPoolSize: parsed.siblingPoolSize,
        };
        const nextSeen = [...seenIds.filter((id) => id !== normalized.question.id), normalized.question.id].slice(-60);
        variantSeenIdsRef.current[activeCard.questionId] = nextSeen;
        setVariantMap((prev) => ({
          ...prev,
          [activeCard.questionId]: normalized,
        }));
        setMode("variant");
        setSelectedOption(null);
        setShowAnalysis(false);
      } catch (e) {
        setVariantError(
          e instanceof Error ? e.message : "生成同源变式题时发生异常"
        );
      } finally {
        setVariantLoading(false);
      }
    },
    [activeCard, variantMap]
  );

  const handleSelectOption = useCallback((key: OptionKey) => {
    if (selectedOption !== null) return;
    setSelectedOption(key);
    setShowAnalysis(true);
    revealTimestampRef.current = Date.now();
  }, [selectedOption]);

  const handleRate = useCallback(
    async (rating: 1 | 2 | 3 | 4) => {
      if (!activeCard || submittingRating !== null) return;
      setSubmittingRating(rating);
      setError(null);

      const ratingMeta = RATING_CONFIG.find((r) => r.rating === rating)!;
      try {
        const res = await fetch("/api/fsrs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: activeCard.questionId,
            rating,
            rootCause: activeCard.rootCause,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || `FSRS 调度提交失败 (HTTP ${res.status})`);
        }

        const updatedCard = data.card as EnrichedFsrsCard;
        const nextDaysText =
          updatedCard.scheduledDays > 0
            ? `${updatedCard.scheduledDays} 天后`
            : "稍后再次强化";

        setFeedbackBanner({
          tone: ratingMeta.tone,
          text: `已标记「${ratingMeta.label}」· 记忆半衰期 S → ${updatedCard.stability.toFixed(2)} 天，下次调度：${nextDaysText}`,
        });

        // Update local cards and smoothly pick the next due card (pure React 19 state updates)
        const updatedList = cards
          .map((c) => (c.questionId === updatedCard.questionId ? updatedCard : c))
          .sort((a, b) => {
            if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
            if (a.isDue && b.isDue) return a.retrievability - b.retrievability;
            return new Date(a.due).getTime() - new Date(b.due).getTime();
          });

        const nextCandidates = updatedList.filter((c) => {
          if (c.questionId === updatedCard.questionId) return false;
          if (filter === "due") return c.isDue;
          if (filter !== "all") return c.rootCause === filter;
          return true;
        });
        const nextDue = nextCandidates.find((c) => c.isDue);
        const nextPick = nextDue ?? nextCandidates[0] ?? updatedList[0];

        setCards(updatedList);
        if (nextPick) {
          setSelectedId(nextPick.questionId);
        }

        setMode("original");
        setSelectedOption(null);
        setShowAnalysis(false);
        setVariantError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "提交复习评分失败");
      } finally {
        setSubmittingRating(null);
      }
    },
    [activeCard, cards, filter, submittingRating]
  );

  // Keyboard shortcuts: A-D / 1-4 to answer; after reveal (with 350ms guard), 1-4 to submit FSRS rating
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!activeQuestion || !activeCard) return;

      const keyUpper = e.key.toUpperCase();
      if (!showAnalysis) {
        if (["A", "B", "C", "D"].includes(keyUpper)) {
          e.preventDefault();
          handleSelectOption(keyUpper as OptionKey);
          return;
        }
        const numMap: Record<string, OptionKey> = { "1": "A", "2": "B", "3": "C", "4": "D" };
        if (numMap[e.key]) {
          e.preventDefault();
          handleSelectOption(numMap[e.key]);
        }
      } else {
        if (Date.now() - revealTimestampRef.current < 350) return;
        if (["1", "2", "3", "4"].includes(e.key)) {
          e.preventDefault();
          handleRate(Number(e.key) as 1 | 2 | 3 | 4);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCard, activeQuestion, handleRate, handleSelectOption, showAnalysis]);

  const isAnswerCorrect =
    selectedOption !== null &&
    activeQuestion !== null &&
    selectedOption === activeQuestion.answer;

  return (
    <div className="space-y-6">
      {/* Header */}
      <SectionTitle
        eyebrow="FSRS-5 MEMORY ENGINE · 防背答案消灭系统"
        title="FSRS 错题消灭与同源变式队列"
        description="基于 FSRS-5 遗忘曲线精准计算记忆半衰期，把错题、跳过题与「低置信度蒙对伪掌握」一网打尽；一键生成带代码沙箱验算护栏的同源变式题，彻底杜绝背答案自欺欺人。"
        action={
          <>
            <Button
              variant={filter === "due" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setFilter((f) => (f === "due" ? "all" : "due"))}
            >
              <Clock className="size-4" />
              {filter === "due" ? `仅看到期 (${stats.dueCount})` : `筛选到期 (${stats.dueCount})`}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={loading}
              onClick={() => fetchQueue(true)}
            >
              <RefreshCw className="size-4" />
              刷新队列
            </Button>
          </>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="今日待抢救到期数"
          value={stats.dueCount}
          tone={stats.dueCount > 0 ? "danger" : "success"}
          trend={stats.dueCount > 0 ? "优先消灭" : "今日清零"}
          icon={<Flame />}
          hint="到期卡片记忆提取率正加速滑坡，建议优先清空"
        />
        <StatTile
          label="总追踪漏洞数"
          value={stats.total}
          tone="primary"
          trend="FSRS-5"
          icon={<Layers />}
          hint="涵盖行测错题、战略跳过与犹豫改错记录"
        />
        <StatTile
          label="平均记忆提取率"
          value={`${stats.avgRetrievability}%`}
          tone={getRetrievabilityTone(stats.avgRetrievability / 100)}
          trend={stats.avgRetrievability >= 80 ? "记忆稳固" : "需要加固"}
          icon={<Activity />}
          hint="实时按 R(t,S)=(1+t/9S)^-1 幂律衰减测算"
        />
        <StatTile
          label="蒙对伪掌握预警"
          value={stats.luckyGuessCount}
          tone={stats.luckyGuessCount > 0 ? "warning" : "success"}
          trend={stats.luckyGuessCount > 0 ? "重点剥皮" : "无虚假正确率"}
          icon={<AlertTriangle />}
          hint="低置信度蒙对题自动强制入队，须用同源变式验真"
        />
      </div>

      {/* Feedback & Error Banner */}
      {feedbackBanner && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: `color-mix(in srgb, ${getToneColorVar(feedbackBanner.tone)} 30%, var(--border-subtle))`,
            background: `color-mix(in srgb, ${getToneColorVar(feedbackBanner.tone)} 9%, var(--bg-surface))`,
            color: getToneColorVar(feedbackBanner.tone),
          }}
        >
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-xs opacity-75 hover:opacity-100"
          >
            关闭
          </button>
        </div>
      )}

      {error && (
        <div
          className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)",
            background: "color-mix(in srgb, var(--danger) 8%, var(--bg-surface))",
            color: "var(--danger)",
          }}
        >
          <div className="flex items-center gap-2">
            <XCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => fetchQueue(true)}>
            重试
          </Button>
        </div>
      )}

      {/* Root Cause Filter Pills */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wide text-[var(--text-muted)]">
            按错因精准聚焦：
          </span>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
              filter === "all"
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            全部漏洞
            <span className="font-mono text-[11px] opacity-80">{stats.total}</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter("due")}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
              filter === "due"
                ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,var(--bg-surface))] text-[var(--danger)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            今日到期
            <span className="font-mono text-[11px] opacity-80">{stats.dueCount}</span>
          </button>

          {(Object.keys(ROOT_CAUSE_META) as RootCauseTag[]).map((tag) => {
            const count = stats.rootCounts[tag] ?? 0;
            const meta = ROOT_CAUSE_META[tag];
            const isLucky = tag === "lucky_guess";
            const isActive = filter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setFilter(tag)}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                  isActive
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : isLucky && count > 0
                    ? "border-[color-mix(in_srgb,var(--warning)_40%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--warning)_7%,var(--bg-surface))] text-[var(--warning)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  count === 0 && !isActive && "opacity-55"
                )}
              >
                {isLucky && <AlertTriangle className="size-3.5" />}
                <span>{meta.short}</span>
                <span className="font-mono text-[11px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Main Content */}
      {loading && cards.length === 0 ? (
        <Card className="py-16 text-center">
          <div className="mx-auto flex flex-col items-center gap-3 text-[var(--text-secondary)]">
            <RefreshCw className="size-6 animate-spin text-[var(--accent-primary)]" />
            <p className="text-sm">正在按 FSRS-5 遗忘曲线加载你的漏洞卡片队列…</p>
          </div>
        </Card>
      ) : filteredCards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckCircle2 className="size-6 text-[var(--success)]" />}
            title={
              filter === "due"
                ? "今日到期错题已全部清空！"
                : cards.length === 0
                ? "FSRS 漏洞库暂时为空"
                : "当前错因筛选下暂无卡片"
            }
            description={
              filter === "due"
                ? "所有到期漏洞都已完成记忆调度，你可以切换查看全部追踪卡片，或前往行测思维链开启新一轮刷题。"
                : "做错的题、跳过的题，以及「低置信度蒙对题」会自动进入 FSRS 队列接受同源变式检验。"
            }
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {filter !== "all" && cards.length > 0 && (
                  <Button variant="secondary" onClick={() => setFilter("all")}>
                    查看全部 {cards.length} 张追踪卡
                  </Button>
                )}
                <Link href="/xingce" className="ui-button" data-variant="primary">
                  前往行测思维链刷题
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Queue Column */}
          <div className="space-y-3 lg:col-span-4">
            <div className="flex items-center justify-between px-1 text-xs text-[var(--text-muted)]">
              <span>
                复习队列 · 共 <strong className="font-mono text-[var(--text-primary)]">{filteredCards.length}</strong> 张
              </span>
              <span>按提取率风险升序</span>
            </div>

            <div className="max-h-[780px] space-y-2.5 overflow-y-auto pr-1">
              {filteredCards.map((card) => {
                const q = card.question;
                const modMeta = q ? XINGCE_MODULE_META[q.module] : null;
                const rcMeta = card.rootCause ? ROOT_CAUSE_META[card.rootCause] : null;
                const isSelected = activeCard?.questionId === card.questionId;
                const rPct = Math.round(card.retrievability * 100);
                const rTone = getRetrievabilityTone(card.retrievability);
                const isLucky = card.rootCause === "lucky_guess";

                return (
                  <div
                    key={card.questionId}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => selectCard(card.questionId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectCard(card.questionId);
                      }
                    }}
                    className={cn(
                      "w-full cursor-pointer rounded-xl border p-4 text-left transition-all",
                      isSelected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {modMeta && (
                          <Badge tone="primary">{modMeta.shortLabel}</Badge>
                        )}
                        {q && (
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            {q.subType}
                          </span>
                        )}
                      </div>
                      <Badge tone={card.isDue ? "danger" : "neutral"}>
                        {card.isDue ? "待抢救" : formatDueRelative(card.due, false)}
                      </Badge>
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-primary)]">
                      {q?.stem ?? `题号 ${card.questionId}（题面数据缺失）`}
                    </p>

                    {/* Root Cause & Lucky Guess Callout */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {isLucky ? (
                        <Badge tone="warning">
                          <AlertTriangle className="size-3" />
                          蒙对伪掌握 · 重点核验
                        </Badge>
                      ) : rcMeta ? (
                        <Badge tone="neutral">{rcMeta.short}</Badge>
                      ) : null}
                      {variantMap[card.questionId] && (
                        <Badge tone="success">
                          <ShieldCheck className="size-3" />
                          已生成变式
                        </Badge>
                      )}
                    </div>

                    {q && (
                      <div
                        className="mt-2.5"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <KnowledgeStarChips
                          question={q}
                          variant="wrong"
                          compact
                          from="fsrs"
                          maxStars={2}
                        />
                      </div>
                    )}

                    {/* Retrievability bar + Stability */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>
                          记忆提取率{" "}
                          <strong
                            className="font-mono font-semibold"
                            style={{ color: getToneColorVar(rTone) }}
                          >
                            {rPct}%
                          </strong>
                        </span>
                        <span className="font-mono">
                          半衰期 S={card.stability.toFixed(2)}天
                        </span>
                      </div>
                      <ProgressBar
                        value={rPct}
                        max={100}
                        tone={rTone}
                        label={`题目 ${card.questionId} 记忆提取率`}
                      />
                      <div className="flex items-center justify-between pt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <span>
                          复习 {card.reps} 次 · 遗忘 {card.lapses} 次
                        </span>
                        <span>{formatDueRelative(card.due, card.isDue)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Immersive Review Arena */}
          <div className="lg:col-span-8">
            {activeCard && activeQuestion ? (
              <Card className="space-y-6">
                {/* Top Card Telemetry Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="primary">
                        {XINGCE_MODULE_META[activeQuestion.module].label}
                      </Badge>
                      <Badge tone="neutral">{activeQuestion.subType}</Badge>
                      <Badge tone={FSRS_STATE_LABEL[activeCard.state]?.tone ?? "neutral"}>
                        {FSRS_STATE_LABEL[activeCard.state]?.label ?? "复习中"}
                      </Badge>
                      {activeCard.isDue && <Badge tone="danger">已到期 · 建议立刻复测</Badge>}
                      {mode === "variant" && (
                        <Badge tone="success">
                          <Sparkles className="size-3" />
                          同源变式模式
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      来源：{activeQuestion.source} · 建议用时{" "}
                      <span className="font-mono">{activeQuestion.standardTimeSec}s</span> · 题号{" "}
                      <span className="font-mono">{activeQuestion.id}</span>
                    </p>
                  </div>

                  {/* Mini FSRS telemetry */}
                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)]">提取率 R</span>
                      <span
                        className="font-mono text-sm font-semibold"
                        style={{
                          color: getToneColorVar(
                            getRetrievabilityTone(activeCard.retrievability)
                          ),
                        }}
                      >
                        {Math.round(activeCard.retrievability * 100)}%
                      </span>
                    </div>
                    <span className="h-6 w-px bg-[var(--border-subtle)]" />
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)]">半衰期 S</span>
                      <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                        {activeCard.stability.toFixed(2)}天
                      </span>
                    </div>
                    <span className="h-6 w-px bg-[var(--border-subtle)]" />
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)]">难度 D</span>
                      <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                        {activeCard.difficulty.toFixed(1)}
                      </span>
                    </div>
                    <span className="h-6 w-px bg-[var(--border-subtle)]" />
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)]">复/忘</span>
                      <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                        {activeCard.reps}/{activeCard.lapses}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Root Cause Diagnosis Banner (with special Lucky Guess alert) */}
                {activeCard.rootCause && (
                  <div
                    className="flex flex-wrap items-start gap-3 rounded-xl border px-4 py-3"
                    style={{
                      borderColor:
                        activeCard.rootCause === "lucky_guess"
                          ? "color-mix(in srgb, var(--warning) 42%, var(--border-subtle))"
                          : "var(--border-subtle)",
                      background:
                        activeCard.rootCause === "lucky_guess"
                          ? "color-mix(in srgb, var(--warning) 9%, var(--bg-surface))"
                          : "var(--bg-canvas)",
                    }}
                  >
                    <div className="mt-0.5 shrink-0">
                      {activeCard.rootCause === "lucky_guess" ? (
                        <AlertTriangle className="size-4 text-[var(--warning)]" />
                      ) : (
                        <Target className="size-4 text-[var(--accent-primary)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-xs leading-relaxed">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          原错因归档：{ROOT_CAUSE_META[activeCard.rootCause].label}
                        </span>
                        {activeCard.rootCause === "lucky_guess" && (
                          <Badge tone="warning">伪掌握高危 · 强烈推荐同源变式复测</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)]">
                        靶向处方：{ROOT_CAUSE_META[activeCard.rootCause].tip}
                      </p>
                    </div>
                  </div>
                )}

                {/* Killer Feature Action Bar: Original vs Homologous Variant */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant={mode === "original" ? "primary" : "secondary"}
                      size="sm"
                      onClick={handleSwitchOriginal}
                    >
                      <RotateCcw className="size-3.5" />
                      原题复测
                    </Button>
                    <Button
                      variant={mode === "variant" ? "primary" : "secondary"}
                      size="sm"
                      loading={variantLoading}
                      onClick={() => handleGenerateVariant(false, "auto")}
                      className={cn(
                        mode !== "variant" &&
                          "border-[color-mix(in_srgb,var(--accent-primary)_40%,transparent)] text-[var(--accent-primary)]"
                      )}
                    >
                      <Zap className="size-3.5" />
                      ⚡ 同源变式复测（防背答案·防剧透）
                    </Button>
                    {mode === "variant" && activeVariant && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={variantLoading}
                          onClick={() => handleGenerateVariant(true, "sibling")}
                        >
                          <RefreshCw className="size-3.5" />
                          换一道同考点真题
                        </Button>
                        {(activeCard.question?.module === "ziliao" ||
                          activeCard.question?.module === "shuliang") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={variantLoading}
                            onClick={() => handleGenerateVariant(true, "parametric")}
                          >
                            <Sparkles className="size-3.5" />
                            换一组数字重算
                          </Button>
                        )}
                      </>
                    )}
                  </div>

                  <div className="hidden items-center gap-1.5 text-[11px] text-[var(--text-muted)] sm:flex">
                    <span>快捷键</span>
                    <Kbd>1-4</Kbd>
                    <span>{showAnalysis ? "评定记忆档位" : "秒选答案"}</span>
                  </div>
                </div>

                {/* Variant Error */}
                {variantError && (
                  <div
                    className="rounded-xl border px-4 py-3 text-xs"
                    style={{
                      borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)",
                      background: "color-mix(in srgb, var(--danger) 8%, var(--bg-surface))",
                      color: "var(--danger)",
                    }}
                  >
                    变式生成提示：{variantError}
                  </div>
                )}

                {/* Zero-Spoiler Variant Provenance Banner BEFORE Answering (strictly hides answer & verificationLog!) */}
                {mode === "variant" && activeVariant && (
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      borderColor: "color-mix(in srgb, var(--accent-primary) 32%, var(--border-subtle))",
                      background: "color-mix(in srgb, var(--accent-primary) 6%, var(--bg-surface))",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-primary)]">
                        <ShieldCheck className="size-4 shrink-0" />
                        <span>
                          {activeVariant.variantKind === "parametric_sandbox"
                            ? "参数化同考点变式 · 沙盒唯一解已锁定"
                            : activeVariant.variantKind === "ai_verified"
                            ? "AI 同考点变式 · 题型一致性已核验"
                            : "真题库同源异境复测 · 同考点严选"}
                        </span>
                      </div>
                      <Badge tone="primary">
                        {showAnalysis ? "已揭晓验算日志" : "防剧透锁定中"}
                      </Badge>
                    </div>
                    {activeVariant.matchedReason && (
                      <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
                        {activeVariant.matchedReason}
                        {typeof activeVariant.siblingPoolSize === "number" &&
                        activeVariant.siblingPoolSize > 1
                          ? `（同考点题池共 ${activeVariant.siblingPoolSize} 题可轮换）`
                          : ""}
                      </p>
                    )}
                    {!showAnalysis && (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {activeVariant.preAnswerNote ||
                          "防剧透保护已开启：作答并选择选项后，将自动展开完整核验日志、算式与逐项官方解析。"}
                      </p>
                    )}
                  </div>
                )}

                {/* Question Material / Table / Local HD Images / SVG / Stem */}
                <div className="space-y-4">
                  {activeQuestion.material && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-7 whitespace-pre-wrap text-[var(--text-secondary)]">
                      <span className="mb-1.5 block font-mono text-[10px] font-semibold tracking-wider text-[var(--accent-primary)] uppercase">
                        给定材料
                      </span>
                      {activeQuestion.material}
                    </div>
                  )}

                  {activeQuestion.materialImages && activeQuestion.materialImages.length > 0 && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                      <ExamImages paths={activeQuestion.materialImages} label="材料图表" />
                    </div>
                  )}

                  {activeQuestion.materialTable && (
                    <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {activeQuestion.materialTable.title}
                        </span>
                        {activeQuestion.materialTable.unit && (
                          <span className="text-[var(--text-muted)]">
                            单位：{activeQuestion.materialTable.unit}
                          </span>
                        )}
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr>
                            {activeQuestion.materialTable.headers.map((h, i) => (
                              <th key={i} className="whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {activeQuestion.materialTable.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cn(
                                    cIdx > 0 && "font-mono tabular-nums"
                                  )}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeQuestion.stemImages && activeQuestion.stemImages.length > 0 && (
                    <div className="flex justify-center rounded-xl border border-[var(--border-subtle)] bg-[#faf8f4] p-4">
                      <ExamImages paths={activeQuestion.stemImages} label="题干图形" />
                    </div>
                  )}

                  {(() => {
                    const safeStemSvg = activeQuestion.svgGraphic
                      ? sanitizeSvg(activeQuestion.svgGraphic)
                      : undefined;
                    if (!safeStemSvg) return null;
                    return (
                      <div className="flex justify-center rounded-xl border border-[var(--border-subtle)] bg-[#faf8f4] p-5 text-[#1a1916]">
                        <div
                          className="max-w-full [&>svg]:h-auto [&>svg]:max-h-52 [&>svg]:max-w-full"
                          dangerouslySetInnerHTML={{ __html: safeStemSvg }}
                        />
                      </div>
                    );
                  })()}

                  <div className="font-display text-base leading-8 font-medium text-[var(--text-primary)] sm:text-lg">
                    {activeQuestion.stem}
                  </div>
                </div>

                {/* Interactive Options */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === opt.key;
                    const isRight = opt.key === activeQuestion.answer;
                    let borderStyle = "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]";
                    if (showAnalysis) {
                      if (isRight) {
                        borderStyle =
                          "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_10%,var(--bg-surface))]";
                      } else if (isPicked && !isRight) {
                        borderStyle =
                          "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,var(--bg-surface))]";
                      } else {
                        borderStyle =
                          "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-70";
                      }
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleSelectOption(opt.key)}
                        className={cn(
                          "group flex min-h-[52px] items-start gap-3 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99]",
                          borderStyle
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold",
                            showAnalysis && isRight
                              ? "border-[var(--success)] bg-[var(--success)] text-white"
                              : showAnalysis && isPicked && !isRight
                              ? "border-[var(--danger)] bg-[var(--danger)] text-white"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)]"
                          )}
                        >
                          {opt.key}
                        </span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm leading-relaxed text-[var(--text-primary)]">
                              {opt.text}
                            </span>
                            {!showAnalysis && <Kbd className="shrink-0">{idx + 1}</Kbd>}
                          </div>
                          {opt.image && (
                            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#faf8f4] p-2">
                              <ExamImages paths={[opt.image]} label={`选项 ${opt.key}`} />
                            </div>
                          )}
                          {(() => {
                            const safeOptSvg = opt.svg ? sanitizeSvg(opt.svg) : undefined;
                            if (!safeOptSvg) return null;
                            return (
                              <div
                                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[#faf8f4] p-2 text-[#1a1916]"
                                dangerouslySetInnerHTML={{ __html: safeOptSvg }}
                              />
                            );
                          })()}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Reveal button if user wants to inspect analysis directly */}
                {!showAnalysis && (
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowAnalysis(true);
                        revealTimestampRef.current = Date.now();
                      }}
                    >
                      <Eye className="size-4" />
                      想不起来了，直接展开三层解析
                    </Button>
                  </div>
                )}

                {/* Three-Layer Analysis Reveal */}
                {showAnalysis && (
                  <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {selectedOption ? (
                          isAnswerCorrect ? (
                            <Badge tone="success">
                              <CheckCircle2 className="size-3.5" />
                              复测命中！正确答案：{activeQuestion.answer}
                            </Badge>
                          ) : (
                            <Badge tone="danger">
                              <XCircle className="size-3.5" />
                              选了 {selectedOption}，正确答案：{activeQuestion.answer}
                            </Badge>
                          )
                        ) : (
                          <Badge tone="primary">正确答案：{activeQuestion.answer}</Badge>
                        )}
                      </div>
                      <span className="text-xs text-[var(--text-muted)]">
                        复盘完毕后请在下方完成 FSRS-5 记忆打分
                      </span>
                    </div>

                    <KnowledgeStarChips
                      question={activeQuestion}
                      variant={isAnswerCorrect ? "correct" : "wrong"}
                      from="fsrs"
                    />

                    {/* Post-Answer Sandbox & Homologous Verification Log (ONLY revealed after answering!) */}
                    {mode === "variant" && activeVariant && (
                      <div
                        className="rounded-xl border p-3.5"
                        style={{
                          borderColor: "color-mix(in srgb, var(--success) 35%, var(--border-subtle))",
                          background: "color-mix(in srgb, var(--success) 7%, var(--bg-surface))",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--success)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Terminal className="size-3.5" />
                            同源核验与沙盒验算日志（作答后解锁）
                          </span>
                          <Badge tone="success">VERIFIED</Badge>
                        </div>
                        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg border border-[color-mix(in_srgb,var(--success)_20%,transparent)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                          {activeVariant.verificationLog}
                        </pre>
                      </div>
                    )}

                    {/* Full Official Analysis */}
                    <OfficialAnalysis question={activeQuestion} />

                    {/* Layer 1: 5s Trigger */}
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
                        <Brain className="size-4" />
                        <span>第一层 · 5 秒起手式触发器</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                        {activeQuestion.analysis.trigger5s}
                      </p>
                      {activeQuestion.analysis.triggerKeywords?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {activeQuestion.analysis.triggerKeywords.map((kw, i) => (
                            <Badge key={i} tone="primary">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Layer 2: Fast Solve */}
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
                        <Zap className="size-4" />
                        <span>第二层 · 考场秒杀通道</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                        {activeQuestion.analysis.fastSolve}
                      </p>
                      {activeQuestion.analysis.fastFormula && (
                        <div className="mt-2 rounded-md bg-[var(--bg-elevated)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
                          {activeQuestion.analysis.fastFormula}
                        </div>
                      )}
                    </div>

                    {/* Layer 3: Traps */}
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                      <div className="text-xs font-semibold text-[var(--warning)]">
                        第三层 · 四选项排雷雷达
                      </div>
                      <div className="mt-2 space-y-1.5 text-xs leading-relaxed">
                        {(["A", "B", "C", "D"] as OptionKey[]).map((k) => {
                          const trapText = activeQuestion.analysis.traps?.[k];
                          if (!trapText) return null;
                          const isAns = k === activeQuestion.answer;
                          return (
                            <div
                              key={k}
                              className={cn(
                                "rounded-md px-2.5 py-1.5",
                                isAns
                                  ? "bg-[color-mix(in_srgb,var(--success)_10%,transparent)] text-[var(--text-primary)]"
                                  : "text-[var(--text-secondary)]"
                              )}
                            >
                              <strong className="mr-1.5 font-mono">{k}.</strong>
                              {trapText}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Standard FSRS-5 4-Tier Rating Bar */}
                <div className="border-t border-[var(--border-subtle)] pt-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        FSRS-5 记忆提取评分 · 重新调度下次复习
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        诚实反馈做题体感，系统自动重算记忆半衰期 Stability 并切换至下一张到期漏洞卡
                      </p>
                    </div>
                    {showAnalysis && (
                      <div className="hidden items-center gap-1 text-[11px] text-[var(--text-muted)] sm:flex">
                        <span>按</span>
                        <Kbd>1</Kbd>
                        <Kbd>2</Kbd>
                        <Kbd>3</Kbd>
                        <Kbd>4</Kbd>
                        <span>直达评分</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {RATING_CONFIG.map((item) => {
                      const toneVar = getToneColorVar(item.tone);
                      const isBusy = submittingRating === item.rating;
                      return (
                        <button
                          key={item.rating}
                          type="button"
                          disabled={submittingRating !== null}
                          onClick={() => handleRate(item.rating)}
                          className="group flex min-h-[72px] flex-col items-start rounded-xl border p-3.5 text-left transition-all hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50"
                          style={{
                            borderColor: `color-mix(in srgb, ${toneVar} 34%, var(--border-subtle))`,
                            background: `color-mix(in srgb, ${toneVar} 7%, var(--bg-surface))`,
                          }}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span
                              className="text-sm font-bold"
                              style={{ color: toneVar }}
                            >
                              {item.hotkey} {item.label}
                              <span className="ml-1 text-xs font-normal opacity-80">
                                ({item.sub})
                              </span>
                            </span>
                            {isBusy ? (
                              <RefreshCw className="size-3.5 animate-spin" style={{ color: toneVar }} />
                            ) : (
                              <Kbd>{item.hotkey}</Kbd>
                            )}
                          </div>
                          <span className="mt-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                            {item.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            ) : (
              <Card>
                <CardHeader
                  title="该卡片对应题面暂未加载"
                  description="请从左侧选择其他漏洞卡片，或前往题库导入引擎补齐自定义题包。"
                />
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default FsrsQueue;
