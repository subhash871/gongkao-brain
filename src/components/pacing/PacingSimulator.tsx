"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Battery,
  BatteryLow,
  BatteryMedium,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  SectionTitle,
  StatTile,
  type Tone,
} from "@/components/ui/primitives";
import {
  simulatePacingScore,
  type AnalyticsSummary,
  type ModulePerformance,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type PacingModuleConfig,
  type UserProfile,
  type XingceModule,
} from "@/types/domain";

const EXAM_LIMIT_MIN = 120;
const FATIGUE_CLIFF_MIN = 80;

// High-scorer recommended order: 政治 → 言语 → 资料 → 判断 → 常识 → 数量 (115 min + 5 min bubbling buffer)
const MASTER_RECOMMENDED_PLAN: PacingModuleConfig[] = [
  { module: "zhengzhi", order: 1, minutes: 12, questionCount: 20, skipThresholdSec: 45 },
  { module: "yanyu", order: 2, minutes: 27, questionCount: 30, skipThresholdSec: 60 },
  { module: "ziliao", order: 3, minutes: 24, questionCount: 20, skipThresholdSec: 85 },
  { module: "panduan", order: 4, minutes: 33, questionCount: 35, skipThresholdSec: 65 },
  { module: "changshi", order: 5, minutes: 8, questionCount: 15, skipThresholdSec: 35 },
  { module: "shuliang", order: 6, minutes: 11, questionCount: 15, skipThresholdSec: 55 },
];

// Classic exam trap order: 资料分析放在最后，直观暴露 0.86× 疲劳崩盘
const ANTI_PATTERN_PLAN: PacingModuleConfig[] = [
  { module: "changshi", order: 1, minutes: 10, questionCount: 15, skipThresholdSec: 45 },
  { module: "zhengzhi", order: 2, minutes: 14, questionCount: 20, skipThresholdSec: 50 },
  { module: "yanyu", order: 3, minutes: 30, questionCount: 30, skipThresholdSec: 70 },
  { module: "shuliang", order: 4, minutes: 18, questionCount: 15, skipThresholdSec: 90 },
  { module: "panduan", order: 5, minutes: 26, questionCount: 35, skipThresholdSec: 70 },
  { module: "ziliao", order: 6, minutes: 22, questionCount: 20, skipThresholdSec: 90 },
];

interface PacingChartDatum {
  module: XingceModule;
  label: string;
  shortLabel: string;
  order: number;
  minutes: number;
  fatigueFactor: number;
  idealPoints: number;
  expectedPoints: number;
  fatigueLoss: number;
  attemptedQuestions: number;
  skippedGuessed: number;
}

interface PacingBarTooltipProps {
  active?: boolean;
  payload?: readonly {
    payload?: PacingChartDatum;
  }[];
}

function PacingBarTooltip({ active, payload }: PacingBarTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const fatigueTone: Tone =
    row.fatigueFactor < 0.9
      ? "danger"
      : row.fatigueFactor < 0.98
      ? "warning"
      : "success";

  return (
    <div className="w-64 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 text-xs shadow-[var(--shadow-float)]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[var(--text-primary)]">
          第 {row.order} 站 · {row.label}
        </span>
        <Badge tone={fatigueTone}>精力 {row.fatigueFactor.toFixed(2)}×</Badge>
      </div>

      <div className="mt-2.5 space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-2.5 font-mono tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-secondary)]">无疲劳理想得分</span>
          <strong className="text-[var(--text-primary)]">
            {row.idealPoints.toFixed(2)} 分
          </strong>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-secondary)]">当前顺位预期得分</span>
          <strong className="text-[var(--accent-primary)]">
            {row.expectedPoints.toFixed(2)} 分
          </strong>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-1.5">
          <span className="text-[var(--text-secondary)]">疲劳折损</span>
          <strong
            style={{
              color:
                row.fatigueLoss > 0 ? "var(--danger)" : "var(--success)",
            }}
          >
            {row.fatigueLoss > 0 ? `-${row.fatigueLoss.toFixed(2)} 分` : "0.00 分"}
          </strong>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-[var(--text-muted)]">
        分配 {row.minutes} 分钟 · 完整作答 {row.attemptedQuestions} 题 · 战略蒙{" "}
        {row.skippedGuessed} 题
      </p>
    </div>
  );
}

function normalizePlanOrder(plan: PacingModuleConfig[]): PacingModuleConfig[] {
  return [...plan]
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({
      ...item,
      order: idx + 1,
    }));
}

function plansEqual(
  a: PacingModuleConfig[],
  b: PacingModuleConfig[]
): boolean {
  if (a.length !== b.length) return false;
  const sa = normalizePlanOrder(a);
  const sb = normalizePlanOrder(b);
  return sa.every(
    (item, idx) =>
      item.module === sb[idx].module &&
      item.order === sb[idx].order &&
      item.minutes === sb[idx].minutes &&
      item.questionCount === sb[idx].questionCount &&
      item.skipThresholdSec === sb[idx].skipThresholdSec
  );
}

export function PacingSimulator() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedPlan, setSavedPlan] = useState<PacingModuleConfig[]>([]);
  const [plan, setPlan] = useState<PacingModuleConfig[]>([]);
  const [moduleStats, setModuleStats] = useState<ModulePerformance[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    tone: Tone;
    text: string;
  } | null>(null);

  const loadProfileData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`加载配速档案失败（HTTP ${res.status}）`);
      }
      const data = (await res.json()) as {
        profile?: UserProfile;
        analytics?: AnalyticsSummary;
      };
      if (!data.profile) {
        throw new Error("未返回有效的个人档案配置");
      }
      const normalized = normalizePlanOrder(data.profile.pacingPlan);
      setProfile(data.profile);
      setSavedPlan(normalized);
      setPlan(normalized);
      setModuleStats(data.analytics?.moduleStats ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取配速仿真数据失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfileData();
  }, [loadProfileData]);

  // Real-time pacing simulation via @/lib/analytics
  const simulation = useMemo(() => {
    if (plan.length === 0) return null;
    return simulatePacingScore(plan, moduleStats);
  }, [plan, moduleStats]);

  const savedSimulation = useMemo(() => {
    if (savedPlan.length === 0) return null;
    return simulatePacingScore(savedPlan, moduleStats);
  }, [savedPlan, moduleStats]);

  // Cumulative timeline intervals + ideal vs actual BarChart data
  const { timelineSegments, chartData, totalFatigueLoss, worstFatigueItem } =
    useMemo(() => {
      if (!simulation) {
        return {
          timelineSegments: [] as {
            module: XingceModule;
            startMin: number;
            endMin: number;
            minutes: number;
            fatigueFactor: number;
          }[],
          chartData: [] as PacingChartDatum[],
          totalFatigueLoss: 0,
          worstFatigueItem: null as {
            label: string;
            fatigueFactor: number;
          } | null,
        };
      }

      let cursor = 0;
      const segments = simulation.moduleBreakdown.map((item) => {
        const startMin = cursor;
        cursor += item.minutes;
        return {
          module: item.module,
          startMin,
          endMin: cursor,
          minutes: item.minutes,
          fatigueFactor: item.fatigueFactor,
        };
      });

      let lossSum = 0;
      let worst: { label: string; fatigueFactor: number } | null = null;

      const rows: PacingChartDatum[] = simulation.moduleBreakdown.map((item) => {
        const meta = XINGCE_MODULE_META[item.module];
        const stat = moduleStats.find((s) => s.module === item.module);
        const baseAcc = (stat?.accuracy ?? 65) / 100;
        const idealRight =
          item.attemptedQuestions * baseAcc + item.skippedGuessed * 0.25;
        const idealPoints = Number(
          (idealRight * meta.scorePerQuestion).toFixed(2)
        );
        const fatigueLoss = Number(
          Math.max(0, idealPoints - item.expectedPoints).toFixed(2)
        );
        lossSum += fatigueLoss;

        if (!worst || item.fatigueFactor < worst.fatigueFactor) {
          worst = { label: item.label, fatigueFactor: item.fatigueFactor };
        }

        return {
          module: item.module,
          label: item.label,
          shortLabel: `${item.order}.${meta.shortLabel}`,
          order: item.order,
          minutes: item.minutes,
          fatigueFactor: item.fatigueFactor,
          idealPoints,
          expectedPoints: item.expectedPoints,
          fatigueLoss,
          attemptedQuestions: item.attemptedQuestions,
          skippedGuessed: item.skippedGuessed,
        };
      });

      return {
        timelineSegments: segments,
        chartData: rows,
        totalFatigueLoss: Number(lossSum.toFixed(2)),
        worstFatigueItem: worst,
      };
    }, [simulation, moduleStats]);

  const isDirty = useMemo(
    () => !plansEqual(plan, savedPlan),
    [plan, savedPlan]
  );

  // Reorder module up or down
  const handleMove = useCallback((index: number, delta: -1 | 1) => {
    setSaveMessage(null);
    setPlan((prev) => {
      const sorted = normalizePlanOrder(prev);
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= sorted.length) return sorted;
      const next = [...sorted];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((item, i) => ({ ...item, order: i + 1 }));
    });
  }, []);

  const handleUpdateField = useCallback(
    (
      mod: XingceModule,
      field: "minutes" | "skipThresholdSec",
      value: number
    ) => {
      setSaveMessage(null);
      setPlan((prev) =>
        prev.map((item) =>
          item.module === mod ? { ...item, [field]: value } : item
        )
      );
    },
    []
  );

  const applyMasterPreset = useCallback(() => {
    setPlan(normalizePlanOrder(MASTER_RECOMMENDED_PLAN));
    setSaveMessage({
      tone: "primary",
      text: "已套用「高分高手推荐顺序（政治→言语→资料→判断→常识→数量）」，记得点击右侧保存。",
    });
  }, []);

  const applyAntiPatternDemo = useCallback(() => {
    setPlan(normalizePlanOrder(ANTI_PATTERN_PLAN));
    setSaveMessage({
      tone: "warning",
      text: "已切换反面教材演示：观察把资料分析排在第 6 站时，疲劳系数如何跌破 0.88×！",
    });
  }, []);

  const handleResetToSaved = useCallback(() => {
    setPlan(normalizePlanOrder(savedPlan));
    setSaveMessage(null);
  }, [savedPlan]);

  const handleSavePlan = useCallback(async () => {
    if (saving || plan.length !== 6) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const normalized = normalizePlanOrder(plan);
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pacingPlan: normalized,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        profile?: UserProfile;
        analytics?: AnalyticsSummary;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "保存考场配速方案失败");
      }
      const persisted = normalizePlanOrder(
        data.profile?.pacingPlan ?? normalized
      );
      setSavedPlan(persisted);
      setPlan(persisted);
      if (data.profile) setProfile(data.profile);
      if (data.analytics?.moduleStats) {
        setModuleStats(data.analytics.moduleStats);
      }
      setSaveMessage({
        tone: "success",
        text: "考场配速方案已持久化至本地 SQLite 档案！",
      });
    } catch (err) {
      setSaveMessage({
        tone: "danger",
        text: err instanceof Error ? err.message : "保存失败，请重试",
      });
    } finally {
      setSaving(false);
    }
  }, [saving, plan]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="EXAM PACING SIMULATOR"
          title="配速仿真沙盘"
          description="正在载入你的 6 大模块历史速度与个人配速方案..."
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

  if (error || !simulation) {
    return (
      <div className="space-y-6">
        <SectionTitle eyebrow="EXAM PACING SIMULATOR" title="配速仿真沙盘" />
        <Card>
          <EmptyState
            title="加载配速沙盘失败"
            description={error ?? "未能获取个人配速配置，请重试。"}
            icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
            action={
              <Button onClick={() => void loadProfileData()}>
                <RotateCcw className="size-4" />
                重新加载
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const bufferMin = EXAM_LIMIT_MIN - simulation.totalMinutes;
  const overBudget = bufferMin < 0;
  const timeTone: Tone = overBudget
    ? "danger"
    : bufferMin < 5
    ? "warning"
    : "success";

  const scoreDeltaVsSaved = savedSimulation
    ? Number((simulation.expectedScore - savedSimulation.expectedScore).toFixed(1))
    : 0;

  const timelineScaleMax = Math.max(EXAM_LIMIT_MIN, simulation.totalMinutes);
  const fatigueLinePct = (FATIGUE_CLIFF_MIN / timelineScaleMax) * 100;
  const examRedlinePct = (EXAM_LIMIT_MIN / timelineScaleMax) * 100;

  const sortedPlan = normalizePlanOrder(plan);

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="EXAM PACING SIMULATOR · 考场时间沙盘"
        title="配速仿真沙盘"
        description="实时模拟行测 120 分钟内的做题顺位、精力疲劳衰减曲线与单题硬性止损阈值。把高含金量模块放进精力峰值区，杜绝“最后 20 分钟算不动资料分析”的考场惨案。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={applyAntiPatternDemo}
              title="演示把资料分析排在最后时的疲劳折损后果"
            >
              <BatteryLow className="size-3.5" />
              反面教材：资料放最后
            </Button>
            <Button variant="secondary" size="sm" onClick={applyMasterPreset}>
              <Sparkles className="size-3.5" />
              套用高分高手推荐顺序
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              onClick={() => void handleSavePlan()}
            >
              <Save className="size-3.5" />
              保存为我的考场配速方案
              {isDirty && (
                <span className="ml-0.5 size-1.5 rounded-full bg-current" />
              )}
            </Button>
          </div>
        }
      />

      {/* Save / Preset Status Banner */}
      {saveMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium"
          style={{
            borderColor:
              saveMessage.tone === "success"
                ? "color-mix(in srgb, var(--success) 35%, transparent)"
                : saveMessage.tone === "danger"
                ? "color-mix(in srgb, var(--danger) 35%, transparent)"
                : saveMessage.tone === "warning"
                ? "color-mix(in srgb, var(--warning) 35%, transparent)"
                : "color-mix(in srgb, var(--accent-primary) 35%, transparent)",
            background:
              saveMessage.tone === "success"
                ? "color-mix(in srgb, var(--success) 7%, var(--bg-surface))"
                : saveMessage.tone === "danger"
                ? "color-mix(in srgb, var(--danger) 7%, var(--bg-surface))"
                : saveMessage.tone === "warning"
                ? "color-mix(in srgb, var(--warning) 7%, var(--bg-surface))"
                : "color-mix(in srgb, var(--accent-primary) 7%, var(--bg-surface))",
            color: "var(--text-primary)",
          }}
        >
          <span className="flex items-center gap-2">
            {saveMessage.tone === "success" ? (
              <CheckCircle2 className="size-4 text-[var(--success)]" />
            ) : saveMessage.tone === "warning" ? (
              <AlertTriangle className="size-4 text-[var(--warning)]" />
            ) : (
              <Info className="size-4 text-[var(--accent-primary)]" />
            )}
            {saveMessage.text}
          </span>
          {isDirty && (
            <button
              type="button"
              onClick={handleResetToSaved}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              还原已保存方案
            </button>
          )}
        </div>
      )}

      {/* Top 4 Telemetry StatTiles */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="实时预期行测总分"
          value={`${simulation.expectedScore.toFixed(1)}`}
          tone={
            scoreDeltaVsSaved > 0
              ? "success"
              : scoreDeltaVsSaved < 0
              ? "danger"
              : "primary"
          }
          trend={
            scoreDeltaVsSaved !== 0
              ? `${scoreDeltaVsSaved > 0 ? "+" : ""}${scoreDeltaVsSaved.toFixed(1)} vs 已存`
              : profile
              ? `目标 ${profile.targetScore} 分`
              : "实时推演"
          }
          hint="综合你的各模块真实正确率、耗时速率、止损阈值与后段疲劳折损"
          icon={<Target />}
        />

        <StatTile
          label="总时间预算 / 红线"
          value={`${simulation.totalMinutes} / ${EXAM_LIMIT_MIN}m`}
          tone={timeTone}
          trend={
            overBudget
              ? `超支 +${Math.abs(bufferMin)} 分钟`
              : `预留 ${bufferMin}m 涂卡机动`
          }
          hint={
            overBudget
              ? "已跌破 120 分钟交卷红线，请压缩耗时黑洞模块"
              : "国省考标准时长 120 分钟，建议保留 ≥5 分钟涂卡与兜底缓冲"
          }
          icon={<Timer />}
        />

        <StatTile
          label="最低精力衰减系数"
          value={`${(worstFatigueItem?.fatigueFactor ?? 1).toFixed(2)}×`}
          tone={
            (worstFatigueItem?.fatigueFactor ?? 1) < 0.9
              ? "danger"
              : (worstFatigueItem?.fatigueFactor ?? 1) < 0.98
              ? "warning"
              : "success"
          }
          trend={
            worstFatigueItem
              ? worstFatigueItem.fatigueFactor < 1
                ? `${worstFatigueItem.label} 受创`
                : "全段精力满格"
              : "稳定"
          }
          hint="80 分钟后进入脑力疲劳陡坡，重计算/重逻辑模块失误率急升"
          icon={
            (worstFatigueItem?.fatigueFactor ?? 1) < 0.9 ? (
              <BatteryLow />
            ) : (worstFatigueItem?.fatigueFactor ?? 1) < 0.98 ? (
              <BatteryMedium />
            ) : (
              <Battery />
            )
          }
        />

        <StatTile
          label="疲劳导致总折损"
          value={totalFatigueLoss > 0 ? `-${totalFatigueLoss.toFixed(2)}` : "0.00"}
          tone={totalFatigueLoss >= 1.2 ? "danger" : totalFatigueLoss > 0 ? "warning" : "success"}
          trend={totalFatigueLoss > 0 ? "纯顺位白丢分" : "零疲劳损耗"}
          hint="仅调整做题顺序、把资料/判断前移即可白捡回的考场分数"
          icon={<Flame />}
        />
      </div>

      {/* 120-Minute Visual Exam Timeline Strip */}
      <Card className="space-y-4 !p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Clock className="size-4 text-[var(--accent-primary)]" />
            <span>120 分钟考场时间轴与疲劳临界带</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-0.5"
                style={{ background: "var(--warning)" }}
              />
              80 分钟高疲劳警戒线
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-0.5"
                style={{ background: "var(--danger)" }}
              />
              120 分钟交卷红线
            </span>
          </div>
        </div>

        <div className="relative pt-5 pb-2">
          {/* Fatigue Cliff Marker (80 min) */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-10 border-l border-dashed"
            style={{
              left: `${fatigueLinePct}%`,
              borderColor: "var(--warning)",
            }}
          >
            <span
              className="absolute -top-0.5 -translate-x-1/2 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap"
              style={{
                background:
                  "color-mix(in srgb, var(--warning) 14%, var(--bg-surface))",
                color: "var(--warning)",
              }}
            >
              80m 疲劳坡
            </span>
          </div>

          {/* 120-min Exam Redline Marker */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-10 border-l-2"
            style={{
              left: `${examRedlinePct}%`,
              borderColor: "var(--danger)",
            }}
          >
            <span
              className="absolute -top-0.5 right-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap"
              style={{
                background:
                  "color-mix(in srgb, var(--danger) 14%, var(--bg-surface))",
                color: "var(--danger)",
              }}
            >
              120m
            </span>
          </div>

          {/* Segmented Module Track */}
          <div className="flex h-11 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            {timelineSegments.map((seg) => {
              const meta = XINGCE_MODULE_META[seg.module];
              const widthPct = (seg.minutes / timelineScaleMax) * 100;
              const isFatigued = seg.fatigueFactor < 0.95;
              return (
                <div
                  key={seg.module}
                  style={{
                    width: `${widthPct}%`,
                    background: `color-mix(in srgb, ${meta.color} ${
                      isFatigued ? "22%" : "16%"
                    }, var(--bg-surface))`,
                    borderRight: "1px solid var(--border-subtle)",
                  }}
                  title={`${meta.label}：第 ${seg.startMin}~${seg.endMin} 分钟（${seg.minutes}m，精力 ${seg.fatigueFactor}×）`}
                  className="flex min-w-0 flex-col items-center justify-center overflow-hidden px-1 text-center transition-all"
                >
                  <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                    {meta.shortLabel}
                  </span>
                  <span
                    className="truncate font-mono text-[10px] tabular-nums"
                    style={{
                      color:
                        seg.fatigueFactor < 0.9
                          ? "var(--danger)"
                          : seg.fatigueFactor < 0.98
                          ? "var(--warning)"
                          : "var(--text-muted)",
                    }}
                  >
                    {seg.minutes}m
                    {seg.fatigueFactor < 1 ? ` · ${seg.fatigueFactor}×` : ""}
                  </span>
                </div>
              );
            })}

            {bufferMin > 0 && (
              <div
                style={{
                  width: `${(bufferMin / timelineScaleMax) * 100}%`,
                }}
                className="flex min-w-0 flex-col items-center justify-center bg-[var(--accent-soft)]/55 px-1 text-center"
                title={`预留涂卡与应急缓冲 ${bufferMin} 分钟`}
              >
                <span className="truncate font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                  涂卡+{bufferMin}m
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Main Split Workspace: Left Controls (Order & Sliders) + Right Chart & Dynamic Warnings */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 7 cols: Interactive 6-Module Order + Budget + Stop-Loss Controls */}
        <Card className="space-y-4 xl:col-span-7">
          <CardHeader
            title="考场做题顺位与单题止损编排"
            description="点击上移 / 下移调整开考执行顺序；拖动滑块微调每个模块的时间预算与单题硬性弃题阈值。"
            action={
              isDirty ? (
                <Badge tone="warning">有未保存调整</Badge>
              ) : (
                <Badge tone="success">已同步档案</Badge>
              )
            }
          />

          <div className="space-y-3">
            {sortedPlan.map((cfg, idx) => {
              const meta = XINGCE_MODULE_META[cfg.module];
              const breakdown = simulation.moduleBreakdown.find(
                (b) => b.module === cfg.module
              );
              const seg = timelineSegments.find((s) => s.module === cfg.module);
              const fatigue = breakdown?.fatigueFactor ?? 1;
              const fatigueTone: Tone =
                fatigue < 0.9
                  ? "danger"
                  : fatigue < 0.98
                  ? "warning"
                  : "success";
              const avgSecBudget = Math.round(
                (cfg.minutes * 60) / Math.max(1, cfg.questionCount)
              );

              return (
                <div
                  key={cfg.module}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
                  style={
                    fatigue < 0.9
                      ? {
                          borderColor:
                            "color-mix(in srgb, var(--danger) 38%, transparent)",
                          background:
                            "color-mix(in srgb, var(--danger) 4%, var(--bg-surface))",
                        }
                      : undefined
                  }
                >
                  {/* Row Header: Order Buttons + Title + Time Window + Fatigue Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex flex-row gap-1.5 sm:flex-col sm:gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={`上移${meta.label}`}
                          className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-30 sm:size-7"
                        >
                          <ArrowUp className="size-4 sm:size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedPlan.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={`下移${meta.label}`}
                          className="flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-30 sm:size-7"
                        >
                          <ArrowDown className="size-4 sm:size-3.5" />
                        </button>
                      </div>

                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-mono text-xs font-semibold text-[var(--text-primary)]">
                        0{idx + 1}
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{ background: meta.color }}
                          />
                          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                            {meta.label}
                          </h3>
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            {cfg.questionCount} 题 · {meta.scorePerQuestion} 分/题
                          </span>
                        </div>
                        {seg && (
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            考场时段 {String(seg.startMin).padStart(2, "0")}~
                            {String(seg.endMin).padStart(2, "0")} min · 均摊{" "}
                            {avgSecBudget}s/题
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={fatigueTone}>
                        {fatigue < 0.9
                          ? `重度疲劳 ${fatigue.toFixed(2)}×`
                          : fatigue < 0.98
                          ? `轻度衰减 ${fatigue.toFixed(2)}×`
                          : `精力满格 ${fatigue.toFixed(2)}×`}
                      </Badge>
                      {breakdown && (
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                          预期 {breakdown.expectedPoints.toFixed(1)} 分
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sliders Grid */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Minutes Budget Slider */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor={`min-${cfg.module}`}
                          className="text-[var(--text-secondary)]"
                        >
                          时间预算（分钟）
                        </label>
                        <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {cfg.minutes} 分钟
                        </span>
                      </div>
                      <input
                        id={`min-${cfg.module}`}
                        type="range"
                        min={4}
                        max={45}
                        step={1}
                        value={cfg.minutes}
                        onChange={(e) =>
                          handleUpdateField(
                            cfg.module,
                            "minutes",
                            Number(e.target.value)
                          )
                        }
                        className="w-full cursor-pointer"
                      />
                    </div>

                    {/* Hard Stop-Loss Threshold Slider */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor={`skip-${cfg.module}`}
                          className="text-[var(--text-secondary)]"
                        >
                          单题硬性止损阈值（秒）
                        </label>
                        <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {cfg.skipThresholdSec} 秒弃题
                        </span>
                      </div>
                      <input
                        id={`skip-${cfg.module}`}
                        type="range"
                        min={20}
                        max={150}
                        step={5}
                        value={cfg.skipThresholdSec}
                        onChange={(e) =>
                          handleUpdateField(
                            cfg.module,
                            "skipThresholdSec",
                            Number(e.target.value)
                          )
                        }
                        className="w-full cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Row Micro Telemetry */}
                  {breakdown && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                      <span>
                        预计完整作答{" "}
                        <strong className="font-mono text-[var(--text-primary)]">
                          {breakdown.attemptedQuestions} / {cfg.questionCount}
                        </strong>{" "}
                        题
                        {breakdown.skippedGuessed > 0
                          ? `（剩余 ${breakdown.skippedGuessed} 题战略蒙同选项）`
                          : "（全题覆盖）"}
                      </span>
                      <span className="truncate">{meta.desc}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right 5 cols: BarChart (Expected Score vs Ideal) + Dynamic Strategy Tips */}
        <div className="space-y-6 xl:col-span-5">
          {/* Recharts BarChart */}
          <Card className="space-y-4">
            <CardHeader
              title="各模块预期得分与疲劳影响对比"
              description="对比“无疲劳理想得分”与“当前顺位实际预期得分”，一眼看穿把重计算模块放最后的失分黑洞。"
            />

            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 12, right: 12, bottom: 8, left: -12 }}
                  barGap={4}
                >
                  <CartesianGrid
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    stroke="var(--border-strong)"
                  />
                  <YAxis
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    stroke="var(--border-strong)"
                    unit="分"
                  />
                  <Tooltip
                    cursor={{
                      fill: "var(--bg-elevated)",
                      fillOpacity: 0.5,
                    }}
                    content={(props) => (
                      <PacingBarTooltip
                        active={props.active}
                        payload={
                          props.payload as readonly {
                            payload?: PacingChartDatum;
                          }[]
                        }
                      />
                    )}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: "11px",
                      paddingTop: "8px",
                    }}
                  />
                  <Bar
                    dataKey="idealPoints"
                    name="无疲劳理想得分"
                    fill="var(--border-strong)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                  />
                  <Bar
                    dataKey="expectedPoints"
                    name="当前顺位预期得分"
                    fill="var(--accent-primary)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Compact Fatigue Breakdown Summary */}
            <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3.5 text-center">
              {chartData.map((row) => (
                <div
                  key={row.module}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 px-2 py-2"
                >
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {row.shortLabel}
                  </div>
                  <div
                    className="mt-0.5 font-mono text-xs font-semibold tabular-nums"
                    style={{
                      color:
                        row.fatigueFactor < 0.9
                          ? "var(--danger)"
                          : row.fatigueFactor < 0.98
                          ? "var(--warning)"
                          : "var(--success)",
                    }}
                  >
                    {row.fatigueFactor.toFixed(2)}×
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {row.fatigueLoss > 0
                      ? `损 -${row.fatigueLoss.toFixed(1)}`
                      : `${row.expectedPoints.toFixed(1)}分`}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Dynamic Strategy Warnings Card */}
          <Card className="space-y-4">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-[var(--accent-primary)]" />
                  动态策略预警与考场处方
                </span>
              }
              description="根据你当前的排兵布阵与 120 分钟时间预算实时生成。"
            />

            <div className="space-y-2.5">
              {simulation.strategyTips.map((tip, idx) => {
                const isDanger = tip.includes("🚨") || tip.includes("⚠️");
                const isSuccess = tip.includes("✅");
                return (
                  <div
                    key={`${idx}-${tip.slice(0, 12)}`}
                    className="rounded-xl border px-3.5 py-3 text-xs leading-6"
                    style={{
                      borderColor: isDanger
                        ? "color-mix(in srgb, var(--danger) 32%, transparent)"
                        : isSuccess
                        ? "color-mix(in srgb, var(--success) 32%, transparent)"
                        : "color-mix(in srgb, var(--warning) 32%, transparent)",
                      background: isDanger
                        ? "color-mix(in srgb, var(--danger) 6%, var(--bg-surface))"
                        : isSuccess
                        ? "color-mix(in srgb, var(--success) 6%, var(--bg-surface))"
                        : "color-mix(in srgb, var(--warning) 6%, var(--bg-surface))",
                      color: "var(--text-primary)",
                    }}
                  >
                    {tip}
                  </div>
                );
              })}

              {totalFatigueLoss >= 0.5 && worstFatigueItem && (
                <div
                  className="rounded-xl border px-3.5 py-3 text-xs leading-6"
                  style={{
                    borderColor:
                      "color-mix(in srgb, var(--warning) 35%, transparent)",
                    background:
                      "color-mix(in srgb, var(--warning) 6%, var(--bg-surface))",
                    color: "var(--text-primary)",
                  }}
                >
                  📉 疲劳量化审计：当前顺位因脑力衰减白白折损{" "}
                  <strong className="font-mono text-[var(--danger)]">
                    -{totalFatigueLoss.toFixed(2)} 分
                  </strong>
                  （重灾区：{worstFatigueItem.label}，精力系数跌至{" "}
                  <strong className="font-mono">
                    {worstFatigueItem.fatigueFactor.toFixed(2)}×
                  </strong>
                  ）。把重计算模块前移至开考前 70 分钟内可立即止损！
                </div>
              )}

              {simulation.strategyTips.length === 0 && totalFatigueLoss < 0.5 && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-3.5 py-3 text-xs leading-6 text-[var(--text-secondary)]">
                  ✅ 当前做题顺位与时间预算分布均衡，无明显疲劳或超支风险。
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <span className="text-[11px] text-[var(--text-muted)]">
                推荐铁律：政治/言语热身 → 资料吃满分 → 判断稳中求快 → 常识/数量收尾
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={applyMasterPreset}
                className={cn(
                  plansEqual(plan, MASTER_RECOMMENDED_PLAN) && "opacity-60"
                )}
              >
                <Sparkles className="size-3.5" />
                一键最佳顺序
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default PacingSimulator;
