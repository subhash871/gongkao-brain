"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Flame,
  FileCheck2,
  RefreshCw,
  ScanText,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Timer,
  TrendingUp,
  Undo2,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ProgressBar,
  StatTile,
  type Tone,
} from "@/components/ui/primitives";
import type { AnalyticsSummary, ModulePerformance } from "@/lib/analytics";
import { cn, daysUntil } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type DrillRecord,
  type UserProfile,
  type XingceModule,
} from "@/types/domain";

interface ProfileApiPayload {
  profile: UserProfile;
  hasApiKey?: boolean;
  maskedApiKey?: string;
  analytics: AnalyticsSummary;
  dueFsrsCount: number;
  totalQuestions: number;
}

type CatalogLoadStatus = "loading" | "ready" | "error";

interface CatalogCountsState {
  shenlunCount: number | null;
  shenlunStatus: CatalogLoadStatus;
  postsCount: number | null;
  postsStatus: CatalogLoadStatus;
}

const GALAXY_PREVIEW_ARMS = [
  { id: "zhengzhi", label: "政治", color: "#f87171", angle: 0 },
  { id: "yanyu", label: "言语", color: "#60a5fa", angle: (Math.PI * 2 * 1) / 7 },
  { id: "ziliao", label: "资料", color: "#34d399", angle: (Math.PI * 2 * 2) / 7 },
  { id: "panduan", label: "判断", color: "#2dd4bf", angle: (Math.PI * 2 * 3) / 7 },
  { id: "shuliang", label: "数量", color: "#c084fc", angle: (Math.PI * 2 * 4) / 7 },
  { id: "changshi", label: "常识", color: "#fbbf24", angle: (Math.PI * 2 * 5) / 7 },
  { id: "shenlun", label: "申论", color: "#fb923c", angle: (Math.PI * 2 * 6) / 7 },
] as const;

function extractShenlunCount(data: unknown): number | null {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.totalAll === "number" && Number.isFinite(obj.totalAll)) {
      return obj.totalAll;
    }
    if (typeof obj.total === "number" && Number.isFinite(obj.total)) {
      return obj.total;
    }
    if (Array.isArray(obj.cases)) return obj.cases.length;
  }
  return null;
}

function extractPostsCount(data: unknown): number | null {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.total === "number" && Number.isFinite(obj.total)) {
      return obj.total;
    }
    if (Array.isArray(obj.posts)) return obj.posts.length;
  }
  return null;
}

function GalaxyPreviewOrb() {
  const cx = 100;
  const cy = 58;
  const tilt = 0.52;
  const starRadii = [21, 39, 58, 76];
  const starSizes = [3.1, 2.3, 1.75, 1.25];

  return (
    <svg
      viewBox="0 0 200 116"
      className="h-[92px] w-[164px] shrink-0 select-none overflow-visible transition-transform duration-500 group-hover:scale-105 sm:h-[104px] sm:w-[184px]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cockpit-galaxy-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Galactic core halo */}
      <ellipse cx={cx} cy={cy} rx={42} ry={24} fill="url(#cockpit-galaxy-core)" />

      {/* Concentric importance orbits (inner = higher exam weight) */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={24}
        ry={12.5}
        fill="none"
        stroke="rgba(94, 234, 212, 0.36)"
        strokeWidth="0.9"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={50}
        ry={26}
        fill="none"
        stroke="rgba(125, 211, 252, 0.22)"
        strokeWidth="0.8"
        strokeDasharray="3 3"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={78}
        ry={40.5}
        fill="none"
        stroke="rgba(148, 163, 184, 0.16)"
        strokeWidth="0.8"
        strokeDasharray="2 4"
      />

      {/* 7 logarithmic-spiral knowledge arms */}
      {GALAXY_PREVIEW_ARMS.map((arm) => {
        const samples = [13, 28, 45, 62, 80].map((r) => {
          const theta = arm.angle + (r / 80) * 1.12;
          return {
            x: cx + r * Math.cos(theta),
            y: cy + r * tilt * Math.sin(theta),
          };
        });
        const pathD = samples
          .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
          .join(" ");

        return (
          <g key={arm.id}>
            <path
              d={pathD}
              fill="none"
              stroke={arm.color}
              strokeOpacity="0.34"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            {starRadii.map((r, idx) => {
              const theta = arm.angle + (r / 80) * 1.12;
              const x = cx + r * Math.cos(theta);
              const y = cy + r * tilt * Math.sin(theta);
              return (
                <circle
                  key={`${arm.id}-${idx}`}
                  cx={x.toFixed(1)}
                  cy={y.toFixed(1)}
                  r={starSizes[idx]}
                  fill={arm.color}
                  fillOpacity={idx === 0 ? 0.96 : idx === 1 ? 0.85 : 0.72}
                />
              );
            })}
          </g>
        );
      })}

      {/* Central core beacon */}
      <circle cx={cx} cy={cy} r={5.2} fill="#ccfbf1" fillOpacity="0.95" />
      <circle cx={cx} cy={cy} r={2.3} fill="#ffffff" />
    </svg>
  );
}

function extractDrillRecords(data: unknown): DrillRecord[] {
  if (Array.isArray(data)) return data as DrillRecord[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.records)) return obj.records as DrillRecord[];
    if (Array.isArray(obj.drills)) return obj.drills as DrillRecord[];
    if (Array.isArray(obj.history)) return obj.history as DrillRecord[];
  }
  return [];
}

function priorityTone(priority: "P0" | "P1" | "P2"): Tone {
  if (priority === "P0") return "danger";
  if (priority === "P1") return "warning";
  return "primary";
}

function buildScorePathSummary(
  analytics: AnalyticsSummary,
  dueFsrsCount: number,
  gap: number
): string {
  const actions: string[] = [];

  if (dueFsrsCount > 0) {
    actions.push(`清空 ${dueFsrsCount} 道到期 FSRS 记忆漏洞`);
  }

  const speedup = analytics.quadrantPoints.find((p) => p.quadrant === "speedup");
  const blindspot = analytics.quadrantPoints.find((p) => p.quadrant === "blindspot");
  if (speedup) {
    actions.push(
      `压缩「${speedup.subType}」耗时（${speedup.avgTimeSec}s→${speedup.standardTimeSec}s）`
    );
  } else if (blindspot) {
    actions.push(`定点清剿「${blindspot.subType}」命题陷阱`);
  }

  if (analytics.flipFlop.netQuestionDelta < 0) {
    actions.push(
      `止血二选一改错（已净亏 ${Math.abs(analytics.flipFlop.netQuestionDelta)} 题）`
    );
  } else if (analytics.luckyGuessCount > 0) {
    actions.push(`夯实 ${analytics.luckyGuessCount} 道蒙对伪掌握题`);
  }

  if (gap <= 0) {
    return actions.length > 0
      ? `当前估分已站稳目标进面线以上，建议继续${actions.slice(0, 2).join("、")}，锁定申论提分扩大领先优势。`
      : "当前估分已突破目标进面线，保持每日肌肉记忆保温与整卷配速节奏即可稳步上岸。";
  }

  const corePlan =
    actions.length > 0
      ? actions.slice(0, 3).join(" + ")
      : "优先拿下资料分析/言语高频得分盘，同步推进申论材料采分训练";

  return `AI 提分路径：${corePlan}，按今日高 ROI 作战清单推进，预计可快速收窄 ${Math.min(
    gap,
    4.5
  ).toFixed(1)} ~ ${Math.min(gap + 1.2, 6.8).toFixed(1)} 分上岸缺口。`;
}

function ModuleRadarChart({
  moduleStats,
  activeModule,
  onHover,
}: {
  moduleStats: ModulePerformance[];
  activeModule: XingceModule | null;
  onHover: (mod: XingceModule | null) => void;
}) {
  const size = 252;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 84;
  const levels = [25, 50, 75, 100];

  const getPoint = (index: number, pct: number) => {
    const angle = (-90 + index * 60) * (Math.PI / 180);
    const r = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const toPolygon = (values: number[]) =>
    values
      .map((val, idx) => {
        const p = getPoint(idx, val);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

  const surfacePolygon = toPolygon(moduleStats.map((m) => m.accuracy));
  const truePolygon = toPolygon(moduleStats.map((m) => m.trueAccuracy));

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[260px] select-none overflow-visible"
        role="img"
        aria-label="行测六大模块表面正确率与真实掌握率雷达图"
      >
        {levels.map((lv) => (
          <polygon
            key={lv}
            points={toPolygon(moduleStats.map(() => lv))}
            fill={lv === 100 ? "color-mix(in srgb, var(--bg-elevated) 55%, transparent)" : "none"}
            stroke="var(--border-subtle)"
            strokeWidth={lv === 100 ? 1.2 : 0.8}
            strokeDasharray={lv === 50 || lv === 75 ? "3 3" : undefined}
          />
        ))}

        {moduleStats.map((m, idx) => {
          const outer = getPoint(idx, 100);
          const labelPt = getPoint(idx, 124);
          const isActive = activeModule === m.module;
          return (
            <g
              key={m.module}
              onMouseEnter={() => onHover(m.module)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer"
            >
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={isActive ? "var(--accent-primary)" : "var(--border-subtle)"}
                strokeWidth={isActive ? 1.4 : 0.9}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fontWeight={isActive ? "700" : "600"}
                fill={isActive ? "var(--accent-primary)" : "var(--text-secondary)"}
              >
                {XINGCE_MODULE_META[m.module].shortLabel}
              </text>
            </g>
          );
        })}

        {/* Surface accuracy polygon */}
        <polygon
          points={surfacePolygon}
          fill="color-mix(in srgb, var(--warning) 14%, transparent)"
          stroke="var(--warning)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* True mastery polygon */}
        <polygon
          points={truePolygon}
          fill="color-mix(in srgb, var(--accent-primary) 22%, transparent)"
          stroke="var(--accent-primary)"
          strokeWidth="2"
        />

        {/* Nodes */}
        {moduleStats.map((m, idx) => {
          const pt = getPoint(idx, m.trueAccuracy);
          const isActive = activeModule === m.module;
          return (
            <circle
              key={`dot-${m.module}`}
              cx={pt.x}
              cy={pt.y}
              r={isActive ? 5 : 3.5}
              fill="var(--bg-surface)"
              stroke="var(--accent-primary)"
              strokeWidth={isActive ? 2.5 : 2}
              onMouseEnter={() => onHover(m.module)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer transition-all"
            />
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3.5 rounded-xs bg-[var(--accent-primary)]/40 ring-1 ring-[var(--accent-primary)]" />
          真实掌握率
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3.5 rounded-xs border border-dashed border-[var(--warning)] bg-[var(--warning)]/15" />
          表面正确率（含蒙对）
        </span>
      </div>
    </div>
  );
}

export function CommandCockpit() {
  const [data, setData] = useState<ProfileApiPayload | null>(null);
  const [drills, setDrills] = useState<DrillRecord[]>([]);
  const [catalogCounts, setCatalogCounts] = useState<CatalogCountsState>({
    shenlunCount: null,
    shenlunStatus: "loading",
    postsCount: null,
    postsStatus: "loading",
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredModule, setHoveredModule] = useState<XingceModule | null>(null);
  const catalogReqIdRef = useRef(0);

  const loadCatalogCounts = useCallback(() => {
    const reqId = ++catalogReqIdRef.current;

    void fetch("/api/shenlun/cases", { cache: "no-store" })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((json) => {
        if (catalogReqIdRef.current !== reqId) return;
        const count = extractShenlunCount(json);
        if (count !== null) {
          setCatalogCounts((prev) => ({
            ...prev,
            shenlunCount: count,
            shenlunStatus: "ready",
          }));
        } else {
          setCatalogCounts((prev) => ({
            ...prev,
            shenlunStatus: prev.shenlunCount !== null ? "ready" : "error",
          }));
        }
      })
      .catch(() => {
        if (catalogReqIdRef.current !== reqId) return;
        setCatalogCounts((prev) => ({
          ...prev,
          shenlunStatus: prev.shenlunCount !== null ? "ready" : "error",
        }));
      });

    void fetch("/api/posts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((json) => {
        if (catalogReqIdRef.current !== reqId) return;
        const count = extractPostsCount(json);
        if (count !== null) {
          setCatalogCounts((prev) => ({
            ...prev,
            postsCount: count,
            postsStatus: "ready",
          }));
        } else {
          setCatalogCounts((prev) => ({
            ...prev,
            postsStatus: prev.postsCount !== null ? "ready" : "error",
          }));
        }
      })
      .catch(() => {
        if (catalogReqIdRef.current !== reqId) return;
        setCatalogCounts((prev) => ({
          ...prev,
          postsStatus: prev.postsCount !== null ? "ready" : "error",
        }));
      });
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      // Kick off lightweight non-blocking catalog count fetches in parallel
      loadCatalogCounts();

      try {
        const [profileRes, drillsRes] = await Promise.all([
          fetch("/api/profile", { cache: "no-store" }),
          fetch("/api/drills", { cache: "no-store" }).catch(() => null),
        ]);

        if (!profileRes.ok) {
          const errJson = (await profileRes.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(errJson?.error ?? `作战舱数据加载失败 (${profileRes.status})`);
        }

        const profilePayload = (await profileRes.json()) as ProfileApiPayload;
        setData(profilePayload);

        if (drillsRes && drillsRes.ok) {
          const drillJson = await drillsRes.json().catch(() => null);
          setDrills(extractDrillRecords(drillJson));
        } else {
          setDrills([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载作战数据失败");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loadCatalogCounts]
  );

  useEffect(() => {
    void loadData(false);
    const update = () => { void loadData(true); };
    window.addEventListener("gongkao-profile-updated", update);
    return () => {
      window.removeEventListener("gongkao-profile-updated", update);
      catalogReqIdRef.current += 1;
    };
  }, [loadData]);

  const computed = useMemo(() => {
    if (!data) return null;
    const { profile, analytics, dueFsrsCount, totalQuestions } = data;
    const daysLeft = profile.examDate ? daysUntil(profile.examDate) : 0;
    const currentScore = analytics.estimatedXingceScore;
    const targetScore = profile.targetScore;
    const scoreGap = Number((targetScore - currentScore).toFixed(1));
    const waterGap = Math.max(0, analytics.overallAccuracy - analytics.trueAccuracy);
    const totalMissionMinutes = analytics.dailyMissions.reduce(
      (sum, m) => sum + m.estMinutes,
      0
    );
    const pacingMinutes = profile.pacingPlan.reduce((sum, p) => sum + p.minutes, 0);
    const aiReady = Boolean(
      profile.aiConfig.enabled &&
        (data.hasApiKey || profile.aiConfig.apiKey?.trim()) &&
        profile.aiConfig.baseUrl?.trim()
    );
    const topRootCause = analytics.rootCauseLeaderboard[0];
    const maxCombo = drills.reduce((mx, d) => Math.max(mx, d.maxCombo), 0);

    return {
      daysLeft,
      currentScore,
      targetScore,
      scoreGap,
      waterGap,
      totalMissionMinutes,
      pacingMinutes,
      aiReady,
      topRootCause,
      maxCombo,
      totalQuestions,
      dueFsrsCount,
      pathSummary: buildScorePathSummary(analytics, dueFsrsCount, scoreGap),
    };
  }, [data, drills]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="ui-card h-56 animate-pulse bg-[var(--bg-surface)]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ui-card h-36 animate-pulse bg-[var(--bg-surface)]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="ui-card h-80 animate-pulse xl:col-span-7" />
          <div className="ui-card h-80 animate-pulse xl:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !data || !computed) {
    return (
      <Card>
        <EmptyState
          title="作战总控舱数据暂未就绪"
          description={error ?? "无法连接到本地作战数据库，请检查本地服务状态后重试。"}
          icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
          action={
            <Button onClick={() => void loadData(false)}>
              <RefreshCw className="size-4" />
              重新加载作战舱
            </Button>
          }
        />
      </Card>
    );
  }

  const { profile, analytics, dueFsrsCount, totalQuestions } = data;
  const {
    daysLeft,
    currentScore,
    targetScore,
    scoreGap,
    waterGap,
    totalMissionMinutes,
    pacingMinutes,
    aiReady,
    topRootCause,
    maxCombo,
    pathSummary,
  } = computed;

  const progressRatio = Math.min(100, Math.max(0, (currentScore / Math.max(1, targetScore)) * 100));
  const flipDelta = analytics.flipFlop.netQuestionDelta;
  const flipScoreDelta = analytics.flipFlop.estimatedScoreDelta;
  const flipTone: Tone = flipDelta < 0 ? "danger" : flipDelta > 0 ? "success" : "neutral";

  const { shenlunCount, shenlunStatus, postsCount, postsStatus } = catalogCounts;

  const shenlunLiveLabel =
    shenlunCount !== null
      ? `${shenlunCount} 套`
      : shenlunStatus === "error"
      ? "真题库"
      : "同步中";
  const postsLiveLabel =
    postsCount !== null
      ? `${postsCount} 岗`
      : postsStatus === "error"
      ? "真实库"
      : "同步中";

  const nuclearEngines = [
    {
      href: "/xingce",
      title: "行测思维链",
      subtitle: "5秒起手式 · 全键盘极速刷题",
      description: "标定真实置信度，自动捕捉二选一改选轨迹与命题干扰陷阱。",
      metric: `${totalQuestions} 题开源库`,
      tone: "primary" as Tone,
      icon: Zap,
    },
    {
      href: "/shenlun",
      title: "申论材料解剖台",
      subtitle: "五色批注 · 四维阅卷 · Git-Diff 升格",
      description: "逐句映射采分点与材料出处，把口语草稿微创升格为机关规范词。",
      metric:
        shenlunCount !== null
          ? `${shenlunCount} 套历年真题`
          : shenlunStatus === "error"
          ? "历年申论真题库"
          : "真题库同步中",
      tone: "success" as Tone,
      icon: ScanText,
    },
    {
      href: "/drills",
      title: "肌肉记忆道场",
      subtitle: "百化分 · 图推5秒闪击 · 政治排雷",
      description: "高密度条件反射微操，拉满起手速度差，杜绝考场临场卡壳。",
      metric: drills.length > 0 ? `${drills.length} 场 · 最高 ${maxCombo} 连击` : "4 大闪击模式",
      tone: "warning" as Tone,
      icon: Swords,
    },
    {
      href: "/roi",
      title: "ROI 四象限诊断",
      subtitle: "剥离蒙对水分 · 改选损益账",
      description: "锁定黄金基本盘、提速区与止损弃题区，让每一小时换取最大提分。",
      metric: `${analytics.quadrantPoints.length} 题型坐标`,
      tone: "danger" as Tone,
      icon: BarChart3,
    },
    {
      href: "/pacing",
      title: "配速仿真沙盘",
      subtitle: "120 分钟顺序推演 · 疲劳衰减模型",
      description: "模拟做题顺序对后段计算失误率的影响，设定 10 秒战略止损阈值。",
      metric: `当前方案 ${pacingMinutes} min`,
      tone: "primary" as Tone,
      icon: Timer,
    },
    {
      href: "/posts",
      title: "智能选岗罗盘",
      subtitle: "三年进面趋势 · 冲稳保三维定级",
      description: "基于你的当前估分筛选岗位并预警高危红海，一键锁定目标进面线。",
      metric:
        postsCount !== null
          ? profile.targetPostName
            ? `${postsCount} 岗 · 已锁目标`
            : `${postsCount} 岗真实库`
          : profile.targetPostName
          ? "已锁定目标岗"
          : "真实选岗库",
      tone: "success" as Tone,
      icon: Target,
    },
  ];

  if (analytics.totalAttempts === 0) return <div className="space-y-6">
    <section className="first-session-hero">
      <Badge tone="primary"><Sparkles size={14} />新的起点 · 为你而设</Badge>
      <h1>{profile.nickname || "备考伙伴"}，开启今日冲刺</h1>
      <p>你的备考记录从这里开始。不必一次走完所有路，今天，先迈出第一步。</p>
      <div className="first-session-plan"><span>{profile.targetExamName}</span><span>每天 {profile.dailyHours} 小时</span><Link href="/posts" className="min-h-[38px] rounded-lg bg-[var(--accent-soft)]/70 px-3 py-1.5 font-medium">{profile.targetPostName || "未定岗位 · 点击选岗"}<ArrowUpRight size={14} /></Link></div>
    </section>
    {(totalQuestions < 5000 || (postsCount !== null && postsCount < 5000)) && (
      <Card className="border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/35 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Database className="size-4 shrink-0 text-[var(--accent-primary)]" />
              当前为基础体验库（行测 {totalQuestions.toLocaleString()} 题 · 岗位 {postsCount !== null ? postsCount.toLocaleString() : "—"} 岗）
            </div>
            <p className="m-0 text-xs leading-relaxed text-[var(--text-secondary)]">
              无需敲命令，点一下即可 1 键傻瓜式同步 3.7 万+ 历年真题、236 套完整原卷与 15 万+ 全国岗位库，或直接导入官方 Excel 职位表。
            </p>
          </div>
          <Link href="/import" className="ui-button w-full shrink-0 sm:w-auto" data-variant="primary">
            一键配置满血题库与岗位库
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>
    )}
    <div className="first-session-actions">
      {[{ href: "/xingce", icon: Zap, title: "开始第一道行测题", note: "从一道真题出发，认识自己的优势。", number: "01" }, { href: "/galaxy", icon: Sparkles, title: "探索 3D 知识星河", note: "看见知识之间的联系，找到学习方向。", number: "02" }, { href: "/mock", icon: FileCheck2, title: "挑战 2026 国考完整原卷", note: "进入全真套卷中心，选择原卷开始挑战。", number: "03" }].map(({ href, icon: Icon, title, note, number }) => <Link className="first-session-action" key={href} href={href}><span className="first-session-number">{number}</span><Icon size={28} /><h2>{title}</h2><p>{note}</p><span className="inline-flex items-center gap-2">即刻出发 <ArrowRight size={16} /></span></Link>)}
    </div>
    <p className="text-center text-sm text-[var(--text-muted)]">完成练习后，你的掌握度、学习轨迹与复习计划将在这里逐步呈现。</p>
  </div>;

  return (
    <div className="space-y-6">
      {(totalQuestions < 5000 || (postsCount !== null && postsCount < 5000)) && (
        <Card className="border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Database className="size-4 text-[var(--accent-primary)]" />
                检测到当前为基础体验库（行测 {totalQuestions.toLocaleString()} 题 · 岗位 {postsCount !== null ? postsCount.toLocaleString() : "—"} 岗）
              </div>
              <p className="m-0 text-xs text-[var(--text-secondary)]">
                前往「题库与岗位配置」点一下即可自动武装 3.7 万+ 历年真题、236 套完整原卷与 15 万+ 全国岗位，零命令行、内置国内镜像。
              </p>
            </div>
            <Link href="/import" className="ui-button w-full shrink-0 sm:w-auto" data-variant="primary">
              前往一键满血配置
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </Card>
      )}
      {/* HERO TACTICAL OVERVIEW */}
      <section className="ui-card relative overflow-hidden p-0">
        <div
          aria-hidden="true"
          className="paper-grid pointer-events-none absolute inset-0 opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full blur-3xl"
          style={{
            background: "color-mix(in srgb, var(--accent-primary) 13%, transparent)",
          }}
        />

        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            {/* Left identity & locked target */}
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary">
                  <BrainCircuit className="size-3.5" />
                  上岸作战总控舱
                </Badge>
                <Badge tone="success">
                  <span className="inline-block size-1.5 rounded-full bg-[var(--success)]" />
                  零广告 · 纯提分模式
                </Badge>
                <Badge tone={aiReady ? "primary" : "neutral"}>
                  <Cpu className="size-3.5" />
                  {aiReady ? `BYOK AI · ${profile.aiConfig.model}` : "离线确定性引擎"}
                </Badge>
              </div>

              <div>
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  欢迎回来，{profile.nickname || "备考伙伴"}
                </h1>
                <p className="mt-2 text-[var(--text-secondary)]">{profile.targetExamName}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-1.5 text-[var(--text-primary)]">
                    <Target className="size-4 text-[var(--accent-primary)]" />
                    <span className="text-xs text-[var(--text-muted)]">锁定岗位</span>
                    <strong className="font-medium">
                      {profile.targetPostName || "暂未锁定目标岗位"}
                    </strong>
                  </span>
                  <Link
                    href="/posts"
                    className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--accent-soft)]"
                  >
                    {postsCount !== null ? `切换选岗 (${postsCount}岗)` : "切换选岗"}
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void loadData(true)}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    title="刷新实时战况"
                  >
                    <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
                    刷新战况
                  </button>
                </div>
              </div>
            </div>

            {/* Right monumental countdown */}
            <div className="flex shrink-0 items-center gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-5 py-4 backdrop-blur-sm">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--text-muted)] uppercase">
                  COUNTDOWN · 距开考
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-bold tracking-tighter text-[var(--accent-primary)] tabular-nums sm:text-5xl">
                    {daysLeft}
                  </span>
                  <span className="text-sm font-semibold text-[var(--text-secondary)]">天</span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                  目标日 {profile.examDate || "未设置"}
                </p>
              </div>
              <div className="h-14 w-px bg-[var(--border-subtle)]" />
              <div className="space-y-1.5 text-xs">
                <div className="text-[var(--text-muted)]">今日作战配额</div>
                <div className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                  {profile.dailyHours.toFixed(1)}{" "}
                  <span className="text-xs font-normal text-[var(--text-secondary)]">小时</span>
                </div>
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline"
                >
                  调整档案
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* SCORE GAP BATTLE BAR */}
          <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <div>
                  <span className="text-xs text-[var(--text-muted)]">当前行测加权估分</span>
                  <div className="mt-0.5 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                      {currentScore.toFixed(1)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">/ 100</span>
                  </div>
                </div>

                <div className="flex items-center text-[var(--text-muted)]">
                  <ArrowRight className="size-4" />
                </div>

                <div>
                  <span className="text-xs text-[var(--text-muted)]">目标岗位进面线</span>
                  <div className="mt-0.5 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold tracking-tight text-[var(--accent-primary)] tabular-nums">
                      {targetScore.toFixed(1)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">分</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {scoreGap > 0 ? (
                  <Badge tone={scoreGap >= 8 ? "danger" : "warning"} className="px-3 py-1 text-xs">
                    <Flame className="size-3.5" />
                    还差 <span className="font-mono font-bold">{scoreGap.toFixed(1)}</span> 分上岸
                  </Badge>
                ) : (
                  <Badge tone="success" className="px-3 py-1 text-xs">
                    <CheckCircle2 className="size-3.5" />
                    已领先目标线{" "}
                    <span className="font-mono font-bold">+{Math.abs(scoreGap).toFixed(1)}</span> 分
                  </Badge>
                )}
                <Badge tone="neutral" className="font-mono">
                  达成度 {Math.round(progressRatio)}%
                </Badge>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="relative">
                <ProgressBar
                  value={currentScore}
                  max={targetScore}
                  label="当前估分相对目标进面线进度"
                  tone={scoreGap <= 0 ? "success" : scoreGap <= 5 ? "primary" : "warning"}
                  className="h-2.5"
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>0</span>
                <span>基准线 60.0</span>
                <span>当前 {currentScore.toFixed(1)}</span>
                <span className="font-semibold text-[var(--accent-primary)]">
                  目标进面 {targetScore.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--accent-primary)]" />
              <p className="m-0">{pathSummary}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 CORE TACTICAL STAT TILES */}
      <section aria-label="核心战术指标" className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="当前真实掌握率（剥离蒙对）"
          value={`${analytics.trueAccuracy}%`}
          tone={waterGap >= 8 ? "warning" : analytics.trueAccuracy >= 70 ? "success" : "primary"}
          trend={
            waterGap > 0
              ? `表面 ${analytics.overallAccuracy}% · 水分 ${waterGap}%`
              : `表面 ${analytics.overallAccuracy}%`
          }
          icon={<ShieldCheck />}
          hint={
            analytics.luckyGuessCount > 0
              ? `累计 ${analytics.totalAttempts} 题，撕掉 ${analytics.luckyGuessCount} 道蒙对伪掌握水分`
              : `累计实战 ${analytics.totalAttempts} 题，暂无低置信度蒙对水分`
          }
        />

        <Link href="/fsrs" className="group block rounded-[14px] focus-visible:outline-offset-4">
          <StatTile
            label="今日待抢救 FSRS 记忆漏洞"
            value={
              <span>
                {dueFsrsCount}
                <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">道</span>
              </span>
            }
            tone={dueFsrsCount > 0 ? "danger" : "success"}
            trend={dueFsrsCount > 0 ? "一键抢救 →" : "已清空"}
            icon={<Undo2 />}
            hint={
              dueFsrsCount > 0
                ? "遗忘曲线临界点：直达同源变式题验算，防止复错清零"
                : "今日到期记忆卡片已全部巩固，保持节奏！"
            }
            className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[var(--border-strong)]"
          />
        </Link>

        <Link href="/roi" className="group block rounded-[14px] focus-visible:outline-offset-4">
          <StatTile
            label="改选损益账单（二选一审计）"
            value={`${flipDelta > 0 ? "+" : ""}${flipDelta} 题`}
            tone={flipTone}
            trend={`估分 ${flipScoreDelta > 0 ? "+" : ""}${flipScoreDelta.toFixed(1)}`}
            icon={<BarChart3 />}
            hint={
              analytics.flipFlop.totalFlips > 0
                ? `对改错 ${analytics.flipFlop.rightToWrong} 次 · 错改对 ${analytics.flipFlop.wrongToRight} 次 · 查看 ROI 诊断 →`
                : "尚无改选记录 · 刷题改选后自动统计直觉胜率 →"
            }
            className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[var(--border-strong)]"
          />
        </Link>

        <Link href="/xingce" className="group block rounded-[14px] focus-visible:outline-offset-4">
          <StatTile
            label="开源题库与选岗库武装"
            value={
              <span>
                {totalQuestions}
                <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">题</span>
              </span>
            }
            tone="primary"
            trend="开源三库"
            icon={<Database />}
            hint={
              <span>
                行测开源库{" "}
                <strong className="font-mono text-[var(--text-primary)]">{totalQuestions}</strong>{" "}
                题 · 申论真题{" "}
                <strong className="font-mono text-[var(--text-primary)]">
                  {shenlunLiveLabel}
                </strong>{" "}
                · 选岗库{" "}
                <strong className="font-mono text-[var(--text-primary)]">
                  {postsLiveLabel}
                </strong>
              </span>
            }
            className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[var(--border-strong)]"
          />
        </Link>
      </section>

      {/* FLAGSHIP 133-STAR 3D KNOWLEDGE GALAXY SPOTLIGHT */}
      <section aria-label="133 星三维考公知识星河云图">
        <Link
          href="/galaxy"
          className="group relative block overflow-hidden rounded-[16px] border border-[#1d3d4f] p-5 text-slate-100 shadow-[0_14px_36px_-18px_rgba(7,17,27,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300/60 hover:shadow-[0_18px_42px_-16px_rgba(15,92,92,0.45)] focus-visible:outline-offset-4 sm:p-6"
          style={{
            background:
              "radial-gradient(ellipse at 82% 20%, #153c50 0%, #0d1e2d 50%, #07111b 100%)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 size-64 rounded-full blur-3xl transition-opacity duration-300 group-hover:opacity-90"
            style={{
              background:
                "radial-gradient(circle, rgba(45, 212, 191, 0.24) 0%, rgba(56, 189, 248, 0.08) 55%, transparent 100%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/4 size-56 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(251, 191, 36, 0.12) 0%, transparent 70%)",
            }}
          />

          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-300/35 bg-teal-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">
                  <Sparkles className="size-3" />
                  FLAGSHIP · 旗舰三维星图
                </span>
                <span className="inline-flex items-center rounded-md border border-amber-300/30 bg-amber-300/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
                  7 大旋臂 × 133 星
                </span>
                <span className="inline-flex items-center rounded-md border border-sky-300/25 bg-sky-300/10 px-2 py-0.5 text-[11px] font-medium text-sky-200">
                  3D 交互漫游 · 双题库直连
                </span>
              </div>

              <div>
                <h2 className="font-display text-xl font-semibold tracking-tight text-white transition-colors group-hover:text-teal-200 sm:text-2xl">
                  🌌 133 星三维考公知识星河云图
                </h2>
                <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  7大旋臂 × 133 颗精细化知识星辰 · 越靠中心越重要 · 点开即看 SVG 图文详解、B 站公开课与关联双题库
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200">
                  <span className="inline-block size-1.5 rounded-full bg-teal-300" />
                  行测开源库
                  <strong className="font-mono font-semibold text-teal-200 tabular-nums">
                    {totalQuestions} 题
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200">
                  <span className="inline-block size-1.5 rounded-full bg-amber-300" />
                  历年申论真题
                  <strong className="font-mono font-semibold text-amber-200 tabular-nums">
                    {shenlunLiveLabel}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200">
                  <span className="inline-block size-1.5 rounded-full bg-emerald-300" />
                  真实选岗库
                  <strong className="font-mono font-semibold text-emerald-200 tabular-nums">
                    {postsLiveLabel}
                  </strong>
                </span>
                <span className="hidden items-center gap-1 pl-1 text-[10px] text-slate-400 sm:inline-flex">
                  {GALAXY_PREVIEW_ARMS.map((arm) => (
                    <span
                      key={arm.id}
                      title={`${arm.label}星臂`}
                      className="inline-block size-1.5 rounded-full"
                      style={{ backgroundColor: arm.color }}
                    />
                  ))}
                  <span className="ml-1">政·言·资·判·数·常·申</span>
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/10 pt-4 lg:flex-col lg:items-end lg:justify-center lg:border-t-0 lg:pt-0">
              <GalaxyPreviewOrb />
              <span className="inline-flex items-center gap-2 rounded-lg border border-teal-300/40 bg-teal-400/15 px-4 py-2 text-xs font-semibold text-teal-100 backdrop-blur-sm transition-all group-hover:border-teal-200/75 group-hover:bg-teal-400/25 group-hover:text-white">
                进入三维知识星河
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </div>
        </Link>
      </section>

      {/* DAILY ROI MISSIONS + 6-MODULE RADAR & STATUS */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Daily Highest ROI Missions */}
        <Card className="xl:col-span-7">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <Flame className="size-4 text-[var(--danger)]" />
                今日最高 ROI 动态作战清单
              </span>
            }
            description="系统按记忆半衰期、耗时黑洞与提分弹性实时排序，每一分钟都打在涨分七寸上。"
            action={
              <Badge tone="primary" className="font-mono">
                <Clock className="size-3" />共 {analytics.dailyMissions.length} 项 · 约{" "}
                {totalMissionMinutes} 分钟
              </Badge>
            }
          />

          <div className="mt-5 space-y-3">
            {analytics.dailyMissions.map((mission, index) => (
              <Link
                key={mission.id}
                href={mission.href}
                className="group block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={priorityTone(mission.priority)} className="font-mono">
                        {mission.priority}
                      </Badge>
                      <Badge tone="neutral">{mission.badge}</Badge>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                        <Clock className="size-3" />
                        {mission.estMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--success)]">
                        <TrendingUp className="size-3" />
                        预期 {mission.expectedGain}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)] sm:text-[15px]">
                      <span className="mr-1.5 font-mono text-xs text-[var(--text-muted)]">
                        0{index + 1}.
                      </span>
                      {mission.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      诊断依据：{mission.reason}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <span className="ui-button pointer-events-none" data-variant={mission.priority === "P0" ? "primary" : "secondary"} data-size="sm">
                      立即开战
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {topRootCause && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <AlertTriangle className="size-4 shrink-0 text-[var(--warning)]" />
                <span>
                  头号失分病灶：
                  <strong className="mx-1 text-[var(--text-primary)]">
                    {topRootCause.label}
                  </strong>
                  （触发 {topRootCause.count} 次）— {topRootCause.tip}
                </span>
              </div>
              <Link
                href="/roi"
                className="shrink-0 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                全量归因 →
              </Link>
            </div>
          )}
        </Card>

        {/* Right: 6-Module Combat Radar & Status Bars */}
        <Card className="xl:col-span-5">
          <CardHeader
            title="六大模块战力雷达"
            description="真实掌握率 vs 表面正确率，直观定位时间黑洞与伪掌握模块。"
            action={
              <Link
                href="/xingce"
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                定向刷题 →
              </Link>
            }
          />

          <div className="mt-4">
            <ModuleRadarChart
              moduleStats={analytics.moduleStats}
              activeModule={hoveredModule}
              onHover={setHoveredModule}
            />
          </div>

          <div className="mt-5 space-y-2.5">
            {analytics.moduleStats.map((mod) => {
              const meta = XINGCE_MODULE_META[mod.module];
              const isOvertime = mod.avgTimeSec > mod.standardTimeSec * 1.15;
              const isHighlighted = hoveredModule === mod.module;
              const tone: Tone =
                mod.trueAccuracy >= 72
                  ? "success"
                  : mod.trueAccuracy >= 58
                  ? "primary"
                  : "danger";

              return (
                <Link
                  key={mod.module}
                  href={`/xingce?module=${mod.module}`}
                  onMouseEnter={() => setHoveredModule(mod.module)}
                  onMouseLeave={() => setHoveredModule(null)}
                  className={cn(
                    "block rounded-lg border px-3 py-2.5 transition-colors",
                    isHighlighted
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/50"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 hover:border-[var(--border-strong)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{mod.label}</span>
                      {mod.luckyGuesses > 0 && (
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--warning)]">
                          蒙对 {mod.luckyGuesses}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                      <span
                        className={cn(
                          isOvertime ? "text-[var(--danger)]" : "text-[var(--text-muted)]"
                        )}
                      >
                        {mod.avgTimeSec}s/{mod.standardTimeSec}s
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {mod.scorePerMin} 分/m
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        真 {mod.trueAccuracy}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5">
                    <ProgressBar
                      value={mod.trueAccuracy}
                      max={100}
                      tone={tone}
                      label={`${mod.label}真实掌握率`}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </section>

      {/* 6 NUCLEAR ENGINES QUICK MATRIX */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[var(--accent-primary)] uppercase">
              TACTICAL MODULES · 六大核弹提分引擎
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
              一键切入实战工位
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/galaxy"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              <Sparkles className="size-3.5" />
              133 星三维知识星河
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/import"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
            >
              需要扩充历年真题？前往题库导入引擎
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {nuclearEngines.map((engine) => {
            const Icon = engine.icon;
            return (
              <Link
                key={engine.href}
                href={engine.href}
                className="group ui-card flex flex-col justify-between p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent-primary)] transition-colors group-hover:bg-[var(--accent-soft)]"
                    >
                      <Icon className="size-5" strokeWidth={1.75} />
                    </span>
                    <Badge tone={engine.tone}>{engine.metric}</Badge>
                  </div>

                  <h3 className="mt-4 text-base font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                    {engine.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
                    {engine.subtitle}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {engine.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs font-semibold text-[var(--accent-primary)]">
                  <span>进入实战工位</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ANTI-TRADITION SYSTEM MANIFESTO MICRO-CARD */}
      <section aria-label="反传统纯净系统宣言">
        <Card className="bg-[var(--bg-elevated)]/55 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <ShieldCheck className="size-4" />
              </span>
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  考公智脑 · 反焦虑纯净作战宣言
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  拒绝卖课弹窗、拒绝伪正确率自嗨、拒绝云端数据收割。所有分数诊断均基于真实作答与确定性算力护栏。
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success">零卖课广告</Badge>
              <Badge tone="primary">
                <Database className="size-3" />
                本地 SQLite 隐私库
              </Badge>
              <Badge tone="neutral">确定性防幻觉护栏</Badge>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {aiReady ? "AI 接口已联通" : "纯离线畅用中 · 可选配 BYOK"}
                <ArrowUpRight className="size-3" />
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}

export default CommandCockpit;
