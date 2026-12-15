"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CloudDownload,
  Database,
  Download,
  FileSpreadsheet,
  FolderUp,
  Globe,
  HardDrive,
  Layers,
  Loader2,
  PackageCheck,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  StopCircle,
  Upload,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ProgressBar,
} from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { PostItem } from "@/types/domain";

interface DataSyncTaskSnapshot {
  state: "idle" | "running" | "done" | "error";
  mode: "starter" | "mega_posts" | "mega_xingce" | "all" | null;
  progress: number;
  stage: string;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  logs: string[];
}

interface DataHubStatus {
  isStandaloneMobile?: boolean;
  counts: {
    xingceQuestions: number;
    completePapers: number;
    fullCompletePapers: number;
    shenlunCases: number;
    posts: number;
    examAssets: number;
    attempts: number;
  };
  tiers: {
    xingce: "empty" | "starter" | "full";
    papers: "empty" | "full";
    shenlun: "empty" | "full";
    posts: "empty" | "starter" | "full";
  };
  dbPath: string;
  dbSizeMb: number;
  bundledStarterAvailable: boolean;
  canRunXingceScripts: boolean;
  task: DataSyncTaskSnapshot;
}

interface PostPreviewResult {
  sheetName?: string;
  headers: string[];
  detectedColumns: Record<string, string | undefined>;
  totalRows: number;
  validCount: number;
  skippedRows: number;
  warnings: string[];
  samplePosts: PostItem[];
}

const MIRROR_PRESETS = [
  {
    id: "cn_ghproxy",
    label: "国内加速推荐（gh-proxy + 阿里云镜像）",
    githubMirror: "https://gh-proxy.org",
    npmRegistry: "https://registry.npmmirror.com",
    hint: "国内网络免翻墙直连优先，岗位库秒下，题库自动加速",
  },
  {
    id: "direct",
    label: "直连 GitHub 官方源",
    githubMirror: "",
    npmRegistry: "https://registry.npmmirror.com",
    hint: "适合已有海外/代理网络环境，直接拉取原始仓库",
  },
  {
    id: "custom",
    label: "自定义 GitHub 镜像前缀",
    githubMirror: "",
    npmRegistry: "https://registry.npmmirror.com",
    hint: "填写你自己的代理前缀，如 https://ghfast.top",
  },
] as const;

const FIELD_CN_LABEL: Record<string, string> = {
  department: "招录部门",
  bureau: "用人司局",
  positionName: "职位名称",
  code: "职位代码",
  city: "工作地市",
  province: "省份",
  quota: "招考人数",
  education: "学历",
  majors: "专业要求",
  politicalStatus: "政治面貌",
  freshGrad: "应届要求",
  minExpYears: "基层年限",
  applicants: "报名人数",
  competitionRatio: "报录比",
  cutoff2026: "最新进面分",
  cutoff2025: "2025进面分",
  cutoff2024: "2024进面分",
  notes: "备注",
};

const PROVINCE_CHOICES = [
  "", "国家公务员", "北京", "上海", "天津", "重庆", "江苏", "浙江", "广东",
  "山东", "河南", "四川", "湖北", "湖南", "安徽", "江西", "福建", "河北",
  "山西", "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州", "广西",
  "海南", "内蒙古", "新疆", "宁夏", "青海", "西藏",
];

function tierBadge(tier: "empty" | "starter" | "full") {
  if (tier === "full") return <Badge tone="success">满血已武装</Badge>;
  if (tier === "starter") return <Badge tone="warning">基础体验版</Badge>;
  return <Badge tone="danger">待配置</Badge>;
}

export function DataSetupCenter({ onDataChanged }: { onDataChanged?: () => void }) {
  const [status, setStatus] = useState<DataHubStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [mirrorPreset, setMirrorPreset] = useState<"cn_ghproxy" | "direct" | "custom">("cn_ghproxy");
  const [customMirror, setCustomMirror] = useState("https://ghfast.top");
  const [xingceScope, setXingceScope] = useState<"recent" | "full" | "all">("full");
  const [actionError, setActionError] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);

  // Official Excel/CSV Post Table Uploader state
  const [postFile, setPostFile] = useState<File | null>(null);
  const [postExamName, setPostExamName] = useState("");
  const [postProvince, setPostProvince] = useState("");
  const [postPreview, setPostPreview] = useState<PostPreviewResult | null>(null);
  const [postBusy, setPostBusy] = useState(false);
  const [postMsg, setPostMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const postFileInputRef = useRef<HTMLInputElement>(null);

  // DB Backup / Restore state
  const [dbMergeMode, setDbMergeMode] = useState<"bank_only" | "full_replace">("bank_only");
  const [dbBusy, setDbBusy] = useState(false);
  const [dbMsg, setDbMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const dbFileInputRef = useRef<HTMLInputElement>(null);

  const prevTaskStateRef = useRef<string>("idle");

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/data-sync", { cache: "no-store" });
      const data = (await res.json()) as DataHubStatus & { ok?: boolean };
      if (res.ok && data.counts) {
        setStatus(data);
        if (prevTaskStateRef.current === "running" && data.task.state === "done") {
          onDataChanged?.();
        }
        prevTaskStateRef.current = data.task.state;
        if (data.task.state === "running") {
          setShowLogs(true);
        }
      }
    } catch {
      // ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, [onDataChanged]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (status?.task.state !== "running") return;
    const timer = window.setInterval(() => {
      void fetchStatus();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [status?.task.state, fetchStatus]);

  const activeMirror =
    mirrorPreset === "cn_ghproxy"
      ? "https://gh-proxy.org"
      : mirrorPreset === "custom"
      ? customMirror.trim()
      : "";

  const startSync = async (mode: "starter" | "mega_posts" | "mega_xingce" | "all") => {
    setActionError(null);
    setShowLogs(true);
    try {
      const res = await fetch("/api/data-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          mode,
          githubMirror: activeMirror,
          npmRegistry: "https://registry.npmmirror.com",
          xingceScope,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "启动同步失败");
      }
      await fetchStatus();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "启动配置失败");
    }
  };

  const cancelSync = async () => {
    try {
      await fetch("/api/data-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      await fetchStatus();
    } catch {
      // ignore
    }
  };

  const handleSelectPostFile = async (file: File | null) => {
    setPostFile(file);
    setPostPreview(null);
    setPostMsg(null);
    if (!file) return;

    setPostBusy(true);
    try {
      const fd = new FormData();
      fd.append("kind", "posts_table");
      fd.append("file", file);
      fd.append("previewOnly", "1");
      if (postExamName.trim()) fd.append("examName", postExamName.trim());
      if (postProvince) fd.append("province", postProvince);

      const res = await fetch("/api/data-sync", { method: "POST", body: fd });
      const data = (await res.json()) as PostPreviewResult & { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "表格预览解析失败");
      }
      setPostPreview(data);
    } catch (err) {
      setPostMsg({ type: "err", text: err instanceof Error ? err.message : "解析失败" });
    } finally {
      setPostBusy(false);
    }
  };

  const handleConfirmImportPosts = async () => {
    if (!postFile) return;
    setPostBusy(true);
    setPostMsg(null);
    try {
      const fd = new FormData();
      fd.append("kind", "posts_table");
      fd.append("file", postFile);
      fd.append("previewOnly", "0");
      if (postExamName.trim()) fd.append("examName", postExamName.trim());
      if (postProvince) fd.append("province", postProvince);

      const res = await fetch("/api/data-sync", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        importedCount?: number;
        error?: string;
        status?: DataHubStatus;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "职位表导入失败");
      }
      if (data.status) setStatus(data.status);
      setPostMsg({
        type: "ok",
        text: `🎉 成功导入 ${(data.importedCount ?? 0).toLocaleString()} 个官方职位至「选岗罗盘」！现在即可按专业/学历/进面分筛选。`,
      });
      setPostPreview(null);
      setPostFile(null);
      if (postFileInputRef.current) postFileInputRef.current.value = "";
      onDataChanged?.();
    } catch (err) {
      setPostMsg({ type: "err", text: err instanceof Error ? err.message : "导入失败" });
    } finally {
      setPostBusy(false);
    }
  };

  const handleRestoreDb = async (file: File | null) => {
    if (!file) return;
    setDbBusy(true);
    setDbMsg(null);
    try {
      const fd = new FormData();
      fd.append("kind", "db_restore");
      fd.append("mergeMode", dbMergeMode);
      fd.append("file", file);

      const res = await fetch("/api/data-sync", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        status?: DataHubStatus;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "数据库导入失败");
      }
      if (data.status) setStatus(data.status);
      setDbMsg({ type: "ok", text: data.message || "离线数据库包已导入完成！" });
      onDataChanged?.();
    } catch (err) {
      setDbMsg({ type: "err", text: err instanceof Error ? err.message : "数据库导入失败" });
    } finally {
      setDbBusy(false);
      if (dbFileInputRef.current) dbFileInputRef.current.value = "";
    }
  };

  const handleDownloadBackup = async () => {
    if (!status?.isStandaloneMobile) {
      window.location.href = "/api/data-sync/backup";
      return;
    }
    try {
      const res = await fetch("/api/data-sync/backup");
      if (!res.ok) throw new Error("导出失败");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gongkao-mobile-backup-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDbMsg({ type: "ok", text: "已导出手机端完整离线备份（.json）" });
    } catch (err) {
      setDbMsg({ type: "err", text: err instanceof Error ? err.message : "导出备份失败" });
    }
  };

  const isRunning = status?.task.state === "running";
  const allFull =
    status &&
    status.tiers.xingce === "full" &&
    status.tiers.papers === "full" &&
    status.tiers.shenlun === "full" &&
    status.tiers.posts === "full";

  return (
    <div className="space-y-5">
      {/* HERO ONE-CLICK FOOLPROOF SETUP CARD */}
      <Card className="border-[var(--accent-primary)]/35">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2 text-base">
              <Rocket className="size-4 text-[var(--accent-primary)]" />
              傻瓜式一键配置中心 · 题库 / 原卷 / 申论 / 岗位库
            </span>
          }
          description="零命令行、零 Git、零 Python！点一下即可自动拉取全国 3.7 万+ 行测真题、236 套高清原卷、260 篇申论与 15 万+ 真实岗位，也支持拖拽官方 Excel/CSV 职位表或 .db 离线包。"
          action={
            <div className="flex items-center gap-2">
              {allFull ? (
                <Badge tone="success">
                  <Sparkles className="size-3" />
                  四大题岗库已满血武装
                </Badge>
              ) : (
                <Badge tone="primary">开箱引导 · 1 键满血</Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void fetchStatus()}
                title="刷新库容状态"
                aria-label="刷新库容状态"
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </Button>
            </div>
          }
        />

        {/* 4 Arsenal Status Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">行测真题库</span>
              {status ? tierBadge(status.tiers.xingce) : <Badge>检测中</Badge>}
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {status ? status.counts.xingceQuestions.toLocaleString() : "—"}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">道</span>
            </div>
            <div className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
              满血目标：37,500+ 国省真题
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">完整高清原卷</span>
              {status ? tierBadge(status.tiers.papers) : <Badge>检测中</Badge>}
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {status ? status.counts.completePapers.toLocaleString() : "—"}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">套</span>
            </div>
            <div className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
              已缓存高清图 {status ? status.counts.examAssets.toLocaleString() : "0"} 张
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">申论全材料库</span>
              {status ? tierBadge(status.tiers.shenlun) : <Badge>检测中</Badge>}
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {status ? status.counts.shenlunCases.toLocaleString() : "—"}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">篇</span>
            </div>
            <div className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
              满血目标：263 篇全材料
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">全国招考岗位</span>
              {status ? tierBadge(status.tiers.posts) : <Badge>检测中</Badge>}
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {status ? status.counts.posts.toLocaleString() : "—"}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">岗</span>
            </div>
            <div className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
              满血目标：15 万+ 实录线
            </div>
          </div>
        </div>

        {/* Network Route Selector (Foolproof China Mirror Switch) */}
        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Globe className="size-3.5 text-[var(--accent-primary)]" />
              第一步：选择下载网络线路（国内默认已启用加速镜像）
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              当前数据库：{status?.dbSizeMb ?? 0} MB
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-3">
            {MIRROR_PRESETS.map((preset) => {
              const active = mirrorPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setMirrorPreset(preset.id)}
                  className={cn(
                    "rounded-lg border px-3 py-2.5 text-left transition-all",
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/60"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {preset.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{preset.hint}</div>
                </button>
              );
            })}
          </div>

          {mirrorPreset === "custom" && (
            <div className="mt-2.5">
              <input
                type="url"
                value={customMirror}
                onChange={(e) => setCustomMirror(e.target.value)}
                disabled={isRunning}
                placeholder="例如：https://ghfast.top 或 https://gh-proxy.org"
                className="w-full font-mono text-xs"
              />
            </div>
          )}

          {status?.isStandaloneMobile && (
            <div className="mt-3">
              <div className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                第二步：选择手机本机离线行测大题库同步档位（同步后永久离线可刷）
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    {
                      id: "recent" as const,
                      title: "极速三年（2024–2026）",
                      sub: "115 套原卷 · ~1.3 万真题 · 约 15 秒",
                    },
                    {
                      id: "full" as const,
                      title: "满血七年（2020–2026 · 推荐）",
                      sub: "296 套原卷 · ~3 万真题 · 约 35 秒",
                    },
                    {
                      id: "all" as const,
                      title: "终极九年（2018–2026 全量）",
                      sub: "406 套原卷 · ~4 万真题 · 约 50 秒",
                    },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setXingceScope(opt.id)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-left transition-all",
                      xingceScope === opt.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/60"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{opt.title}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* One-Click Big Buttons */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              size="lg"
              disabled={isRunning}
              onClick={() => void startSync("all")}
              className="w-full whitespace-normal text-center leading-snug font-semibold sm:w-auto sm:whitespace-nowrap"
            >
              {isRunning ? (
                <Loader2 className="size-4 shrink-0 animate-spin" />
              ) : (
                <CloudDownload className="size-4 shrink-0" />
              )}
              {allFull ? "一键全量更新 / 校验满血题岗库" : "一键满血配置（题库 + 原卷 + 15 万岗位）"}
            </Button>

            {status?.bundledStarterAvailable && (
              <Button
                variant="secondary"
                disabled={isRunning}
                onClick={() => void startSync("starter")}
                className="w-full sm:w-auto"
              >
                <Zap className="size-4" />
                2 秒离线秒装基础库（免联网）
              </Button>
            )}

            <Button
              variant="secondary"
              disabled={isRunning}
              onClick={() => void startSync("mega_posts")}
              className="w-full sm:w-auto"
            >
              <Database className="size-4" />
              仅同步 15 万+ 全国岗位库
            </Button>

            {status?.canRunXingceScripts && (
              <Button
                variant="secondary"
                disabled={isRunning}
                onClick={() => void startSync("mega_xingce")}
              >
                <Layers className="size-4" />
                仅同步 3.7 万行测 + 236 原卷
              </Button>
            )}

            {isRunning && (
              <Button variant="danger" onClick={() => void cancelSync()}>
                <StopCircle className="size-4" />
                中止同步
              </Button>
            )}
          </div>

          {actionError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--danger)]/35 bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--danger)]">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Live Progress Bar & Streaming Chinese Logs */}
          {status && (status.task.state !== "idle" || showLogs) && status.task.logs.length > 0 && (
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  {status.task.state === "running" && (
                    <Loader2 className="size-3.5 animate-spin text-[var(--accent-primary)]" />
                  )}
                  {status.task.state === "done" && (
                    <CheckCircle2 className="size-3.5 text-[var(--success)]" />
                  )}
                  {status.task.state === "error" && (
                    <AlertTriangle className="size-3.5 text-[var(--danger)]" />
                  )}
                  {status.task.stage}
                </span>
                <button
                  type="button"
                  onClick={() => setShowLogs((v) => !v)}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  {showLogs ? "收起详细日志" : `展开日志 (${status.task.logs.length} 条)`}
                </button>
              </div>

              <div className="mt-2.5">
                <ProgressBar
                  value={status.task.progress}
                  max={100}
                  tone={
                    status.task.state === "error"
                      ? "danger"
                      : status.task.state === "done"
                      ? "success"
                      : "primary"
                  }
                />
              </div>

              {status.task.error && (
                <div className="mt-2.5 text-xs text-[var(--danger)]">{status.task.error}</div>
              )}

              {showLogs && (
                <pre className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {status.task.logs.slice(-40).join("\n")}
                </pre>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* SECOND ROW: OFFICIAL EXCEL/CSV POST TABLE IMPORTER + OFFLINE .DB PACK BACKUP/RESTORE */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Card B: Foolproof Official Excel/CSV Position Table Importer */}
        <Card className="xl:col-span-7">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-[var(--accent-primary)]" />
                官方职位表（Excel / CSV）傻瓜式拖拽导入
              </span>
            }
            description="国家公务员局或各省人事考试网刚发布新职位表？直接把 .xlsx 或 .csv 拖进来，自动识别「部门 / 职位 / 专业 / 学历 / 招录人数 / 进面分」全部中文列，一键入库选岗罗盘！"
            action={
              <Link
                href="/posts"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--accent-soft)]/70 px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                打开选岗罗盘
                <ArrowUpRight className="size-3.5" />
              </Link>
            }
          />

          <div className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  考季名称（可选，留空自动用文件名）
                </label>
                <input
                  type="text"
                  value={postExamName}
                  onChange={(e) => setPostExamName(e.target.value)}
                  placeholder="例如：2027山东省考官方职位表"
                  className="w-full text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  默认归属考区 / 省份（可选）
                </label>
                <select
                  value={postProvince}
                  onChange={(e) => setPostProvince(e.target.value)}
                  className="w-full text-xs"
                >
                  <option value="">自动根据表格内容识别</option>
                  {PROVINCE_CHOICES.filter(Boolean).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0] ?? null;
                if (dropped) void handleSelectPostFile(dropped);
              }}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 p-5 text-center transition-colors hover:border-[var(--accent-primary)]"
            >
              <FolderUp className="size-7 text-[var(--accent-primary)]" />
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {postFile
                  ? `已选择：${postFile.name}（${(postFile.size / 1024).toFixed(1)} KB）`
                  : "拖拽官方 .xlsx / .csv 职位表到这里，或点击选择文件"}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                自动兼容 Excel UTF-8 与中文 Windows GBK 编码，自动跳过顶部合并标题行
              </div>
              <input
                ref={postFileInputRef}
                type="file"
                accept=".xlsx,.csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f) void handleSelectPostFile(f);
                }}
              />
              <Button
                type="button"
                variant="secondary"
                loading={postBusy}
                onClick={() => postFileInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                选择 .xlsx / .csv 职位表
              </Button>
            </div>

            {postPreview && (
              <div className="space-y-3 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)]/35 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    <PackageCheck className="mr-1 inline size-4 text-[var(--accent-primary)]" />
                    智能识别成功：共 {postPreview.validCount.toLocaleString()} 个有效岗位
                    {postPreview.sheetName ? `（工作表：${postPreview.sheetName}）` : ""}
                  </span>
                  <Button
                    size="sm"
                    loading={postBusy}
                    onClick={() => void handleConfirmImportPosts()}
                  >
                    确认一键导入 {postPreview.validCount.toLocaleString()} 个岗位
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(postPreview.detectedColumns)
                    .filter(([, col]) => Boolean(col))
                    .map(([field, col]) => (
                      <Badge key={field} tone="neutral">
                        {FIELD_CN_LABEL[field] || field} ← {col}
                      </Badge>
                    ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[var(--text-muted)]">前 3 条解析预览：</div>
                  {postPreview.samplePosts.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]"
                    >
                      <div className="font-semibold text-[var(--text-primary)]">
                        {p.department} · {p.positionName}
                      </div>
                      <div className="mt-0.5 text-[var(--text-secondary)]">
                        {p.city} · 招录 {p.quota} 人 · {p.education} · 专业：{p.majors.slice(0, 4).join("、")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {postMsg && (
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                  postMsg.type === "ok"
                    ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                    : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
                )}
              >
                {postMsg.type === "ok" ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : (
                  <AlertTriangle className="size-4 shrink-0" />
                )}
                <span>{postMsg.text}</span>
              </div>
            )}
          </div>
        </Card>

        {/* Card C: Offline .db Backup & One-Click Restore/Merge */}
        <Card className="flex flex-col justify-between xl:col-span-5">
          <div>
            <CardHeader
              title={
                <span className="inline-flex items-center gap-2">
                  <HardDrive className="size-4 text-[var(--accent-primary)]" />
                  离线数据包（.db）一键备份与还原
                </span>
              }
              description="适合零网络环境、换电脑迁移，或直接接收研友配置好的满血 gongkao-brain.db 离线包秒速满血！"
            />

            <div className="mt-4 space-y-3.5 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
                <div className="font-semibold text-[var(--text-primary)]">
                  1. 导出当前完整数据库备份
                </div>
                <p className="mt-1 mb-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  包含你本机已同步的全部行测真题、完整原卷、申论库、岗位库与个人错题档案（当前大小{" "}
                  {status?.dbSizeMb ?? 0} MB）。
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full sm:w-auto"
                  onClick={() => void handleDownloadBackup()}
                >
                  <Download className="size-3.5" />
                  {status?.isStandaloneMobile ? "导出手机离线备份 (.json)" : "下载本地 .db 完整备份"}
                </Button>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
                <div className="font-semibold text-[var(--text-primary)]">
                  2. 导入已有 .db 数据包（断网也能秒变满血）
                </div>
                <div className="mt-2 space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="radio"
                      name="dbMergeMode"
                      checked={dbMergeMode === "bank_only"}
                      onChange={() => setDbMergeMode("bank_only")}
                    />
                    <span>
                      <strong className="text-[var(--text-primary)]">仅合并题库与岗位库（推荐）</strong>
                      — 完好保留我的昵称、目标与刷题记录
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="radio"
                      name="dbMergeMode"
                      checked={dbMergeMode === "full_replace"}
                      onChange={() => setDbMergeMode("full_replace")}
                    />
                    <span>完整还原整库（换电脑迁移时用，覆盖当前所有记录）</span>
                  </label>
                </div>

                <input
                  ref={dbFileInputRef}
                  type="file"
                  accept={status?.isStandaloneMobile ? ".json" : ".db,.sqlite"}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f) void handleRestoreDb(f);
                  }}
                />
                <div className="mt-3">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full sm:w-auto"
                    loading={dbBusy}
                    onClick={() => dbFileInputRef.current?.click()}
                  >
                    <Upload className="size-3.5" />
                    {status?.isStandaloneMobile ? "选择 .json 备份包一键导入" : "选择 .db 数据包一键导入"}
                  </Button>
                </div>
              </div>

              {dbMsg && (
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                    dbMsg.type === "ok"
                      ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                      : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
                  )}
                >
                  {dbMsg.type === "ok" ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="size-4 shrink-0" />
                  )}
                  <span>{dbMsg.text}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="size-3.5 shrink-0 text-[var(--success)]" />
            <span>所有数据 100% 存储于你的本机 SQLite，无需注册账号，永不上传隐私。</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
