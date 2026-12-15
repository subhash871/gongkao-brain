"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  FastForward,
  GitCompareArrows,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ProgressBar,
  SectionTitle,
  StatTile,
  type Tone,
} from "@/components/ui/primitives";
import type {
  AnalyticsSummary,
  RoiQuadrant,
  SubTypeRoiPoint,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type AttemptRecord,
  type XingceModule,
} from "@/types/domain";

const QUADRANT_META: Record<
  RoiQuadrant,
  {
    label: string;
    short: string;
    subtitle: string;
    color: string;
    tone: Tone;
    actionHref: string;
    actionLabel: string;
  }
> = {
  gold: {
    label: "黄金基本盘",
    short: "黄金盘",
    subtitle: "高真正确率 · 低耗时",
    color: "var(--success)",
    tone: "success",
    actionHref: "/xingce",
    actionLabel: "低频保温",
  },
  speedup: {
    label: "提速提效区",
    short: "提速区",
    subtitle: "会做但超时 · 提分最快",
    color: "var(--warning)",
    tone: "warning",
    actionHref: "/drills",
    actionLabel: "去速算道场提速",
  },
  stoploss: {
    label: "战略止损区",
    short: "止损区",
    subtitle: "超时且易错 · 10秒弃题",
    color: "var(--danger)",
    tone: "danger",
    actionHref: "/pacing",
    actionLabel: "调优止损阈值",
  },
  blindspot: {
    label: "伪掌握盲区",
    short: "盲区",
    subtitle: "落坑或蒙对 · 立刻消灭",
    color: "var(--accent-primary)",
    tone: "primary",
    actionHref: "/fsrs",
    actionLabel: "进 FSRS 消灭",
  },
};

const QUADRANT_ORDER: RoiQuadrant[] = [
  "stoploss",
  "blindspot",
  "speedup",
  "gold",
];

interface RoiScatterTooltipProps {
  active?: boolean;
  payload?: readonly {
    payload?: SubTypeRoiPoint;
  }[];
}

function RoiScatterTooltip({ active, payload }: RoiScatterTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const qMeta = QUADRANT_META[point.quadrant];

  return (
    <div className="w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 text-xs shadow-[var(--shadow-float)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {point.moduleLabel}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
            {point.subType}
          </p>
        </div>
        <Badge tone={qMeta.tone}>{qMeta.label}</Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-2.5 font-mono tabular-nums">
        <div>
          <span className="block text-[10px] text-[var(--text-muted)]">
            真实正确率
          </span>
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {point.trueAccuracy}%
          </span>
          {point.accuracy !== point.trueAccuracy && (
            <span className="ml-1 text-[10px] text-[var(--warning)]">
              (表观 {point.accuracy}%)
            </span>
          )}
        </div>
        <div>
          <span className="block text-[10px] text-[var(--text-muted)]">
            耗时比 ({point.attempts} 题)
          </span>
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {point.avgTimeRatio.toFixed(2)}×
          </span>
        </div>
        <div className="col-span-2 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] text-[var(--text-secondary)]">
          平均耗时 <strong className="text-[var(--text-primary)]">{point.avgTimeSec}s</strong>{" "}
          vs 基准 <strong className="text-[var(--text-primary)]">{point.standardTimeSec}s</strong>
        </div>
      </div>

      <p className="mt-2.5 leading-5 text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">
          作战处方：
        </span>
        {point.advice}
      </p>
    </div>
  );
}

export function RoiDashboard() {
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quadrantFilter, setQuadrantFilter] = useState<RoiQuadrant | "all">(
    "all"
  );
  const [sortByRoi, setSortByRoi] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/attempts?limit=1000", {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`加载诊断数据失败（HTTP ${res.status}）`);
      }
      const data = (await res.json()) as {
        attempts?: AttemptRecord[];
        analytics?: AnalyticsSummary;
      };
      setAttempts(Array.isArray(data.attempts) ? data.attempts : []);
      setAnalytics(data.analytics ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取 ROI 诊断数据失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredPoints = useMemo(() => {
    if (!analytics) return [];
    if (quadrantFilter === "all") return analytics.quadrantPoints;
    return analytics.quadrantPoints.filter((p) => p.quadrant === quadrantFilter);
  }, [analytics, quadrantFilter]);

  const quadrantCounts = useMemo(() => {
    const counts: Record<RoiQuadrant, number> = {
      gold: 0,
      speedup: 0,
      stoploss: 0,
      blindspot: 0,
    };
    if (!analytics) return counts;
    for (const p of analytics.quadrantPoints) {
      counts[p.quadrant] += 1;
    }
    return counts;
  }, [analytics]);

  const xDomainMax = useMemo(() => {
    if (!analytics || analytics.quadrantPoints.length === 0) return 2.2;
    const maxVal = Math.max(
      ...analytics.quadrantPoints.map((p) => p.avgTimeRatio)
    );
    return Number(Math.max(2.2, Math.ceil((maxVal + 0.25) * 4) / 4).toFixed(2));
  }, [analytics]);

  const sortedModuleStats = useMemo(() => {
    if (!analytics) return [];
    const list = [...analytics.moduleStats];
    if (sortByRoi) {
      list.sort((a, b) => b.scorePerMin - a.scorePerMin);
    }
    return list;
  }, [analytics, sortByRoi]);

  const maxScorePerMin = useMemo(() => {
    if (sortedModuleStats.length === 0) return 1;
    return Math.max(0.4, ...sortedModuleStats.map((m) => m.scorePerMin));
  }, [sortedModuleStats]);

  const recentFlippedAttempts = useMemo(() => {
    return attempts.filter((a) => a.flipCount > 0).slice(0, 5);
  }, [attempts]);

  const rootCauseMaxCount = useMemo(() => {
    if (!analytics || analytics.rootCauseLeaderboard.length === 0) return 1;
    return Math.max(1, analytics.rootCauseLeaderboard[0].count);
  }, [analytics]);

  const totalTaggedRootCauses = useMemo(() => {
    if (!analytics) return 0;
    return analytics.rootCauseLeaderboard.reduce((s, r) => s + r.count, 0);
  }, [analytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="TIME ECONOMICS & ROI DIAGNOSTICS"
          title="ROI 诊断中心"
          description="正在聚合你的真实作答轨迹、耗时比矩阵与改选损益账..."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <Card key={n} className="h-36 animate-pulse bg-[var(--bg-elevated)]/60" />
          ))}
        </div>
        <Card className="h-96 animate-pulse bg-[var(--bg-elevated)]/60" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="TIME ECONOMICS & ROI DIAGNOSTICS"
          title="ROI 诊断中心"
        />
        <Card>
          <EmptyState
            title="暂时无法加载 ROI 诊断数据"
            description={error ?? "请稍后重试或先去刷题积累诊断样本。"}
            icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
            action={
              <Button onClick={() => void loadData()}>
                <RefreshCw className="size-4" />
                重新加载
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const { flipFlop } = analytics;
  const flipTone: Tone =
    flipFlop.netQuestionDelta < 0
      ? "danger"
      : flipFlop.netQuestionDelta > 0
      ? "success"
      : "neutral";

  const flipHeadline =
    flipFlop.totalFlips === 0
      ? "0 题 / 0.0 分"
      : flipFlop.netQuestionDelta < 0
      ? `净亏 ${flipFlop.netQuestionDelta} 题`
      : flipFlop.netQuestionDelta > 0
      ? `净赚 +${flipFlop.netQuestionDelta} 题`
      : "盈亏持平";

  const flipTrendText =
    flipFlop.totalFlips === 0
      ? "暂无改选样本"
      : `${flipFlop.estimatedScoreDelta >= 0 ? "+" : ""}${flipFlop.estimatedScoreDelta.toFixed(1)} 分`;

  const falseMasteryGap = analytics.overallAccuracy - analytics.trueAccuracy;

  const flipTotalMeaningful = Math.max(
    1,
    flipFlop.rightToWrong + flipFlop.wrongToRight + flipFlop.wrongToWrong
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="TIME ECONOMICS · 考场时间经济学"
        title="ROI 诊断中心"
        description="拒绝用“表观正确率”自我安慰：用耗时比 × 真实正确率四象限矩阵、改选损益账与微颗粒错因排行，把每一分钟复习都投向提分最快的刀刃。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void loadData()}>
              <RefreshCw className="size-3.5" />
              刷新诊断
            </Button>
            <Link
              href="/xingce"
              className="ui-button"
              data-variant="primary"
              data-size="sm"
            >
              继续刷题采样本
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        }
      />

      {/* Top 4 StatTiles */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="当前行测估分"
          value={`${analytics.estimatedXingceScore.toFixed(1)}`}
          tone="primary"
          trend={`样本 ${analytics.totalAttempts} 题`}
          hint="按 6 大模块国省考分值权重实时加权折算（满分 100）"
          icon={<Target />}
        />

        <StatTile
          label="真实掌握率"
          value={`${analytics.trueAccuracy}%`}
          tone={analytics.luckyGuessCount > 0 ? "warning" : "success"}
          trend={
            analytics.luckyGuessCount > 0
              ? `戳破 ${analytics.luckyGuessCount} 道蒙对伪掌握！`
              : "零蒙对水分"
          }
          hint={
            falseMasteryGap > 0
              ? `表观正确率 ${analytics.overallAccuracy}%，挤掉 ${falseMasteryGap}% 虚假水分`
              : `表观正确率 ${analytics.overallAccuracy}%，真实稳健`
          }
          icon={<ShieldAlert />}
        />

        <StatTile
          label="改选损益账"
          value={flipHeadline}
          tone={flipTone}
          trend={flipTrendText}
          hint={`共改选 ${flipFlop.totalFlips} 次 · 对→错 ${flipFlop.rightToWrong} 次 · 错→对 ${flipFlop.wrongToRight} 次`}
          icon={
            flipFlop.netQuestionDelta < 0 ? (
              <TrendingDown />
            ) : flipFlop.netQuestionDelta > 0 ? (
              <TrendingUp />
            ) : (
              <GitCompareArrows />
            )
          }
        />

        <StatTile
          label="战略跳过次数"
          value={`${analytics.skipCount} 次`}
          tone="neutral"
          trend="10 秒止损纪律"
          hint="在行测考场，果断跳过难题比硬磨 3 分钟多抢 2~3 分"
          icon={<FastForward />}
        />
      </div>

      {/* Hero Killer Chart: Four-Quadrant ROI Matrix */}
      <Card className="space-y-5">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Compass className="size-4 text-[var(--accent-primary)]" />
              「耗时比 × 真实正确率」四象限 ROI 诊断矩阵
            </span>
          }
          description="横轴为实际耗时 / 基准耗时（虚线 1.15× 为超时红线），纵轴为剔除纯蒙后的真实正确率，气泡大小代表作答样本量。悬停气泡查看精准作战处方。"
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQuadrantFilter("all")}
                className={cn(
                  "inline-flex min-h-[38px] items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  quadrantFilter === "all"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                )}
              >
                全部 ({analytics.quadrantPoints.length})
              </button>
              {QUADRANT_ORDER.map((q) => {
                const meta = QUADRANT_META[q];
                const active = quadrantFilter === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuadrantFilter(q)}
                    className={cn(
                      "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    )}
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ background: meta.color }}
                    />
                    <span>{meta.short}</span>
                    <span className="font-mono text-[11px] opacity-75">
                      {quadrantCounts[q]}
                    </span>
                  </button>
                );
              })}
            </div>
          }
        />

        {analytics.quadrantPoints.length === 0 ? (
          <EmptyState
            title="暂无四象限诊断散点"
            description="去「行测思维链刷题」完成几道不同模块的题目后，这里会自动生成你的个人时间经济学矩阵。"
            action={
              <Link href="/xingce" className="ui-button" data-variant="primary">
                立即去刷题
              </Link>
            }
          />
        ) : (
          <>
            {/* Interactive Scatter Chart with Quadrant Corner Guides */}
            <div className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-3 sm:p-5">
              {/* Four-quadrant corner badges (non-interactive overlay) */}
              <div className="pointer-events-none mb-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2.5 py-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: "var(--success)" }}
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)]">
                      左上 · 黄金基本盘
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">
                      耗时 ≤1.15× 且 真正确率 ≥72%
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2.5 py-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: "var(--warning)" }}
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)]">
                      右上 · 提速提效区
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">
                      耗时 &gt;1.15× 且 真正确率 ≥65%
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2.5 py-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: "var(--danger)" }}
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)]">
                      右下 · 战略止损区
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">
                      耗时 &gt;1.15× 且 真正确率 &lt;65%
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-2.5 py-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: "var(--accent-primary)" }}
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)]">
                      左下 · 伪掌握盲区
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-muted)]">
                      耗时 ≤1.15× 且 落坑/蒙对
                    </span>
                  </div>
                </div>
              </div>

              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart
                    margin={{ top: 18, right: 24, bottom: 24, left: 6 }}
                  >
                    <CartesianGrid
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      dataKey="avgTimeRatio"
                      name="耗时比"
                      domain={[0.4, xDomainMax]}
                      tickFormatter={(val: number) => `${val.toFixed(1)}×`}
                      tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                      stroke="var(--border-strong)"
                      label={{
                        value: "耗时比（实际耗时 / 标准耗时）→ 越右越超时",
                        position: "insideBottom",
                        offset: -12,
                        fill: "var(--text-secondary)",
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      type="number"
                      dataKey="trueAccuracy"
                      name="真实正确率"
                      domain={[0, 108]}
                      tickFormatter={(val: number) => `${val}%`}
                      tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                      stroke="var(--border-strong)"
                      label={{
                        value: "真实正确率 (%)",
                        angle: -90,
                        position: "insideLeft",
                        offset: 10,
                        fill: "var(--text-secondary)",
                        fontSize: 11,
                      }}
                    />
                    <ZAxis
                      type="number"
                      dataKey="attempts"
                      range={[120, 420]}
                      name="作答样本"
                    />
                    <ReferenceLine
                      x={1.15}
                      stroke="var(--warning)"
                      strokeDasharray="5 4"
                      strokeWidth={1.5}
                      label={{
                        value: "超时红线 1.15×",
                        position: "top",
                        fill: "var(--warning)",
                        fontSize: 11,
                      }}
                    />
                    <ReferenceLine
                      y={68}
                      stroke="var(--border-strong)"
                      strokeDasharray="5 4"
                      strokeWidth={1.5}
                      label={{
                        value: "掌握基线 ~70%",
                        position: "insideTopRight",
                        fill: "var(--text-muted)",
                        fontSize: 11,
                      }}
                    />
                    <Tooltip
                      cursor={{
                        stroke: "var(--border-strong)",
                        strokeDasharray: "3 3",
                      }}
                      content={(props) => (
                        <RoiScatterTooltip
                          active={props.active}
                          payload={
                            props.payload as readonly {
                              payload?: SubTypeRoiPoint;
                            }[]
                          }
                        />
                      )}
                    />
                    <Scatter
                      name="细分题型 ROI"
                      data={filteredPoints}
                      fill="var(--accent-primary)"
                    >
                      {filteredPoints.map((point) => (
                        <Cell
                          key={point.key}
                          fill={QUADRANT_META[point.quadrant].color}
                          fillOpacity={0.86}
                          stroke="var(--bg-surface)"
                          strokeWidth={2}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Actionable Subtype Prescription Cards */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[...filteredPoints]
                .sort(
                  (a, b) =>
                    QUADRANT_ORDER.indexOf(a.quadrant) -
                    QUADRANT_ORDER.indexOf(b.quadrant)
                )
                .map((point) => {
                  const qMeta = QUADRANT_META[point.quadrant];
                  return (
                    <div
                      key={point.key}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {point.moduleLabel} · {point.attempts} 题
                          </span>
                          <h3 className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                            {point.subType}
                          </h3>
                        </div>
                        <Badge tone={qMeta.tone}>{qMeta.short}</Badge>
                      </div>

                      <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                        <span className="text-[var(--text-secondary)]">
                          真正确{" "}
                          <strong className="text-[var(--text-primary)]">
                            {point.trueAccuracy}%
                          </strong>
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          耗时{" "}
                          <strong
                            style={{
                              color:
                                point.avgTimeRatio > 1.15
                                  ? "var(--warning)"
                                  : "var(--text-primary)",
                            }}
                          >
                            {point.avgTimeSec}s / {point.standardTimeSec}s (
                            {point.avgTimeRatio}×)
                          </strong>
                        </span>
                      </div>

                      <p className="text-xs leading-5 text-[var(--text-secondary)]">
                        {point.advice}
                      </p>

                      <div className="pt-1">
                        <Link
                          href={
                            point.quadrant === "gold"
                              ? `/xingce?module=${point.module}`
                              : qMeta.actionHref
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          {qMeta.actionLabel}
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
            </div>
          </>
        )}
      </Card>

      {/* Middle 2-Column Diagnostics: Flip-Flop Audit + Personal Pitfall Blacklist */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Flip-Flop Audit Panel */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <GitCompareArrows className="size-4 text-[var(--accent-primary)]" />
                  改选轨迹审计面板（Flip-Flop Audit）
                </span>
              }
              description="用真实数据终结“二选一要不要改答案”的心理内耗。"
              action={<Badge tone={flipTone}>{flipHeadline}</Badge>}
            />

            {/* 3 Outcome Counters */}
            <div className="grid grid-cols-3 gap-3">
              <div
                className="rounded-xl border p-3.5"
                style={{
                  borderColor:
                    "color-mix(in srgb, var(--danger) 28%, transparent)",
                  background:
                    "color-mix(in srgb, var(--danger) 6%, var(--bg-surface))",
                }}
              >
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  从对改错
                </span>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-[var(--danger)] tabular-nums">
                  {flipFlop.rightToWrong}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  痛失约 {(flipFlop.rightToWrong * 0.8).toFixed(1)} 分
                </span>
              </div>

              <div
                className="rounded-xl border p-3.5"
                style={{
                  borderColor:
                    "color-mix(in srgb, var(--success) 28%, transparent)",
                  background:
                    "color-mix(in srgb, var(--success) 6%, var(--bg-surface))",
                }}
              >
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  从错改对
                </span>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-[var(--success)] tabular-nums">
                  {flipFlop.wrongToRight}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  挽回约 +{(flipFlop.wrongToRight * 0.8).toFixed(1)} 分
                </span>
              </div>

              <div
                className="rounded-xl border p-3.5"
                style={{
                  borderColor:
                    "color-mix(in srgb, var(--warning) 28%, transparent)",
                  background:
                    "color-mix(in srgb, var(--warning) 6%, var(--bg-surface))",
                }}
              >
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  从错改错
                </span>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-[var(--warning)] tabular-nums">
                  {flipFlop.wrongToWrong}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  纯耗时内耗
                </span>
              </div>
            </div>

            {/* Visual Stacked Ratio Bar */}
            {flipFlop.totalFlips > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>改选结构分布</span>
                  <span className="font-mono tabular-nums">
                    净分数损益：{flipFlop.estimatedScoreDelta >= 0 ? "+" : ""}
                    {flipFlop.estimatedScoreDelta.toFixed(1)} 分
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  {flipFlop.wrongToRight > 0 && (
                    <div
                      style={{
                        width: `${(flipFlop.wrongToRight / flipTotalMeaningful) * 100}%`,
                        background: "var(--success)",
                      }}
                      title={`从错改对：${flipFlop.wrongToRight} 次`}
                    />
                  )}
                  {flipFlop.wrongToWrong > 0 && (
                    <div
                      style={{
                        width: `${(flipFlop.wrongToWrong / flipTotalMeaningful) * 100}%`,
                        background: "var(--warning)",
                      }}
                      title={`从错改错：${flipFlop.wrongToWrong} 次`}
                    />
                  )}
                  {flipFlop.rightToWrong > 0 && (
                    <div
                      style={{
                        width: `${(flipFlop.rightToWrong / flipTotalMeaningful) * 100}%`,
                        background: "var(--danger)",
                      }}
                      title={`从对改错：${flipFlop.rightToWrong} 次`}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Direct Tactical Verdict */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--accent-primary)]" />
                <div className="space-y-1 text-xs leading-6">
                  <p className="font-semibold text-[var(--text-primary)]">
                    考场直白决策建议
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {flipFlop.verdict}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Flip Trace Log */}
            {recentFlippedAttempts.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  近期改选追踪轨迹
                </p>
                <div className="space-y-1.5">
                  {recentFlippedAttempts.map((item) => {
                    const outcomeTone: Tone =
                      item.flipOutcome === "right_to_wrong"
                        ? "danger"
                        : item.flipOutcome === "wrong_to_right"
                        ? "success"
                        : "warning";
                    const outcomeText =
                      item.flipOutcome === "right_to_wrong"
                        ? "对→错"
                        : item.flipOutcome === "wrong_to_right"
                        ? "错→对"
                        : item.flipOutcome === "wrong_to_wrong"
                        ? "错→错"
                        : "改回初选";
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-[var(--text-primary)]">
                            {XINGCE_MODULE_META[item.module].shortLabel} ·{" "}
                            {item.subType}
                          </span>
                          <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
                            {item.firstSelected ?? "?"} → {item.selected}（改{" "}
                            {item.flipCount} 次）
                          </span>
                        </div>
                        <Badge tone={outcomeTone}>{outcomeText}</Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Personal High-Frequency Pitfall Blacklist */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <AlertTriangle className="size-4 text-[var(--danger)]" />
                  个人高频踩坑黑榜
                </span>
              }
              description="按微颗粒错因归因频次排序，每条错因直附一条考场防踩坑肌肉口诀。"
              action={
                <Link
                  href="/fsrs"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--accent-soft)]/70 px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  去 FSRS 消灭
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />

            {analytics.rootCauseLeaderboard.length === 0 ? (
              <EmptyState
                title="暂无错因归因记录"
                description="在「行测思维链刷题」答错或蒙对后点击微颗粒错因芯片，系统会自动生成你的专属踩坑黑榜。"
                icon={<CheckCircle2 className="size-5 text-[var(--success)]" />}
              />
            ) : (
              <div className="space-y-4">
                {analytics.rootCauseLeaderboard.map((item, idx) => {
                  const share =
                    totalTaggedRootCauses > 0
                      ? Math.round((item.count / totalTaggedRootCauses) * 100)
                      : 0;
                  const barTone: Tone =
                    idx === 0 ? "danger" : idx === 1 ? "warning" : "primary";

                  return (
                    <div
                      key={item.tag}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-[var(--bg-elevated)] font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                            {idx + 1}
                          </span>
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ background: item.color }}
                          />
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)] sm:text-[13px]">
                            {item.label}
                          </span>
                        </div>
                        <div className="shrink-0 font-mono text-xs tabular-nums">
                          <strong className="text-[var(--text-primary)]">
                            {item.count} 次
                          </strong>
                          <span className="ml-1.5 text-[var(--text-muted)]">
                            ({share}%)
                          </span>
                        </div>
                      </div>

                      <ProgressBar
                        value={item.count}
                        max={rootCauseMaxCount}
                        tone={barTone}
                        label={`${item.short} 频次`}
                        className="mt-2.5"
                      />

                      <p className="mt-2 text-[11px] leading-5 text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--accent-primary)]">
                          防坑口诀：
                        </span>
                        {item.tip}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Full-Width: 6-Module Score/Min Horizontal Comparison Table */}
      <Card className="space-y-5">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <BarChart3 className="size-4 text-[var(--accent-primary)]" />
              6 大模块每分钟得分率（Score / Min）横条对比表
            </span>
          }
          description="衡量考场单位时间产出的终极指标：每分钟得分率越高的模块，越应该在精力充沛期优先拿下。"
          action={
            <div className="flex items-center gap-2">
              <Button
                variant={sortByRoi ? "primary" : "secondary"}
                size="sm"
                onClick={() => setSortByRoi((v) => !v)}
              >
                {sortByRoi ? "按得分率降序" : "按试卷默认顺序"}
              </Button>
              <Link
                href="/pacing"
                className="ui-button"
                data-variant="secondary"
                data-size="sm"
              >
                去配速沙盘排兵布阵
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs sm:text-[13px]">
            <thead>
              <tr className="bg-[var(--bg-elevated)]/45">
                <th className="w-44">行测模块</th>
                <th className="w-64">每分钟得分率 (Score / Min)</th>
                <th className="text-right">真实 / 表观正确率</th>
                <th className="text-right">平均 / 基准耗时</th>
                <th className="text-right">蒙对 / 跳过</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {sortedModuleStats.map((mod, idx) => {
                const meta = XINGCE_MODULE_META[mod.module as XingceModule];
                const pct = Math.min(
                  100,
                  Math.round((mod.scorePerMin / maxScorePerMin) * 100)
                );
                const overtime = mod.avgTimeSec > mod.standardTimeSec * 1.15;
                const barTone: Tone =
                  idx === 0 && sortByRoi
                    ? "success"
                    : mod.scorePerMin >= 0.7
                    ? "primary"
                    : mod.scorePerMin >= 0.45
                    ? "warning"
                    : "danger";

                return (
                  <tr
                    key={mod.module}
                    className="transition-colors hover:bg-[var(--bg-elevated)]/35"
                  >
                    <td>
                      <div className="flex items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ background: meta.color }}
                        />
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {mod.label}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {mod.attempts > 0
                              ? `已练 ${mod.attempts} 题 · ${meta.scorePerQuestion} 分/题`
                              : `基线推演 · ${meta.scorePerQuestion} 分/题`}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <ProgressBar
                            value={pct}
                            max={100}
                            tone={barTone}
                            label={`${mod.label} 每分钟得分率`}
                            className="!h-2"
                          />
                        </div>
                        <span className="w-20 shrink-0 text-right font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {mod.scorePerMin.toFixed(2)} 分/分
                        </span>
                      </div>
                    </td>

                    <td className="text-right font-mono tabular-nums">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {mod.trueAccuracy}%
                      </span>
                      <span className="ml-1 text-[var(--text-muted)]">
                        / {mod.accuracy}%
                      </span>
                    </td>

                    <td className="text-right font-mono tabular-nums">
                      <span
                        style={{
                          color: overtime
                            ? "var(--warning)"
                            : "var(--text-primary)",
                        }}
                        className="font-semibold"
                      >
                        {mod.avgTimeSec}s
                      </span>
                      <span className="ml-1 text-[var(--text-muted)]">
                        / {mod.standardTimeSec}s
                      </span>
                    </td>

                    <td className="text-right font-mono tabular-nums">
                      <span
                        className={
                          mod.luckyGuesses > 0
                            ? "font-semibold text-[var(--warning)]"
                            : "text-[var(--text-muted)]"
                        }
                      >
                        {mod.luckyGuesses} 蒙
                      </span>
                      <span className="mx-1 text-[var(--border-strong)]">/</span>
                      <span className="text-[var(--text-secondary)]">
                        {mod.skips} 跳
                      </span>
                    </td>

                    <td className="text-right">
                      <Link
                        href={`/xingce?module=${mod.module}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        刷此模块
                        <ArrowRight className="size-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default RoiDashboard;
