"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Moon,
  PlugZap,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  SectionTitle,
} from "@/components/ui/primitives";
import type { AnalyticsSummary } from "@/lib/analytics";
import { cn, daysUntil } from "@/lib/utils";
import type { AiConfig, UserProfile } from "@/types/domain";

interface ProfilePayload {
  profile: UserProfile;
  hasApiKey?: boolean;
  maskedApiKey?: string;
  analytics?: AnalyticsSummary;
  dueFsrsCount?: number;
  totalQuestions?: number;
}

interface TestAiResult {
  ok: boolean;
  status: string;
  latencyMs: number;
  model: string;
  reply?: string;
  error?: string;
}

const AI_PRESETS: {
  id: string;
  label: string;
  badge: string;
  baseUrl: string;
  model: string;
  placeholderKey?: string;
  note: string;
}[] = [
  {
    id: "deepseek",
    label: "DeepSeek",
    badge: "高性价比推荐",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    note: "深度中文语境与公文规范词润色表现极佳",
  },
  {
    id: "openai",
    label: "OpenAI",
    badge: "支持多模态 OCR",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    note: "支持申论手写方格纸拍照 OCR 与深度点评",
  },
  {
    id: "ollama",
    label: "本地 Ollama",
    badge: "100% 离线私有",
    baseUrl: "http://localhost:11434/v1",
    model: "qwen2.5:14b",
    placeholderKey: "ollama",
    note: "本地推理零外网流量，Key 填任意占位符如 ollama 即可",
  },
];

function syncTopbarMission(profile: Partial<UserProfile>) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("gongkao-profile-updated", { detail: profile }));
}

export function SettingsView() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [nickname, setNickname] = useState("");
  // Campaign profile fields
  const [targetExamName, setTargetExamName] = useState("2027省考联考 · 综合管理岗");
  const [examDate, setExamDate] = useState("2027-03-15");
  const [dailyHours, setDailyHours] = useState(3.5);
  const [targetScore, setTargetScore] = useState(76.0);
  const [targetPostName, setTargetPostName] = useState<string | undefined>(undefined);

  // Theme
  const [theme, setTheme] = useState<"paper" | "dark">("paper");
  const [savingTheme, setSavingTheme] = useState(false);

  // AI BYOK config
  const [aiConfig, setAiConfig] = useState<AiConfig>({
    baseUrl: "https://api.openai.com/v1",
    apiKey: "",
    model: "gpt-4o-mini",
    enabled: false,
  });
  const [hasApiKey, setHasApiKey] = useState(false);
  const [maskedApiKey, setMaskedApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  // Local DB stats
  const [dbStats, setDbStats] = useState({
    totalAttempts: 0,
    dueFsrsCount: 0,
    totalQuestions: 0,
  });

  // Action states
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [savingAi, setSavingAi] = useState(false);
  const [aiMsg, setAiMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [testingAi, setTestingAi] = useState(false);
  const [testResult, setTestResult] = useState<TestAiResult | null>(null);

  // Reset confirmation
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmResetAck, setConfirmResetAck] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const hydratePayload = useCallback((payload: ProfilePayload) => {
    const p = payload.profile;
    if (p) {
      setNickname(p.nickname || "");
      setTargetExamName(p.targetExamName);
      setExamDate(p.examDate);
      setDailyHours(p.dailyHours);
      setTargetScore(p.targetScore);
      setTargetPostName(p.targetPostName);
      setAiConfig({
        baseUrl: p.aiConfig.baseUrl ?? "https://api.openai.com/v1",
        apiKey: "",
        model: p.aiConfig.model ?? "gpt-4o-mini",
        enabled: Boolean(p.aiConfig.enabled),
      });

      const domTheme =
        typeof document !== "undefined" && document.documentElement.dataset.theme === "dark"
          ? "dark"
          : typeof document !== "undefined" && document.documentElement.dataset.theme === "paper"
          ? "paper"
          : p.theme;
      setTheme(domTheme === "dark" ? "dark" : "paper");
    }

    setHasApiKey(Boolean(payload.hasApiKey || p?.aiConfig?.apiKey?.trim()));
    setMaskedApiKey(payload.maskedApiKey ?? "");
    setDbStats({
      totalAttempts: payload.analytics?.totalAttempts ?? 0,
      dueFsrsCount: payload.dueFsrsCount ?? 0,
      totalQuestions: payload.totalQuestions ?? 0,
    });
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `读取设置失败 (${res.status})`);
      }
      const data = (await res.json()) as ProfilePayload;
      hydratePayload(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "读取作战与 AI 配置失败");
    } finally {
      setLoading(false);
    }
  }, [hydratePayload]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  // Keep local theme selector synced if user toggles theme via AppShell topbar button
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const current = document.documentElement.dataset.theme === "dark" ? "dark" : "paper";
      setTheme(current);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) { setProfileMsg({ type: "error", text: "请输入个人称呼" }); return; }
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: nickname.trim(),
          targetExamName: targetExamName.trim(),
          examDate,
          dailyHours,
          targetScore,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | ({ ok?: boolean; error?: string } & Partial<ProfilePayload>)
        | null;

      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error ?? "保存作战档案失败");
      }

      if (json?.profile) {
        hydratePayload(json as ProfilePayload);
        syncTopbarMission(json.profile);
      } else {
        syncTopbarMission({ nickname: nickname.trim(), targetExamName, examDate, targetScore });
      }

      router.refresh();
      setProfileMsg({
        type: "success",
        text: "备考作战档案已保存至本地 SQLite，并已同步至顶部任务栏与主作战舱。",
      });
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: err instanceof Error ? err.message : "保存失败，请检查输入格式",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const updateProfileAction = async (patch: { clearTargetPost?: boolean; action?: "reset_onboarding" }) => {
    setSavingProfile(true); setProfileMsg(null);
    try {
      const response = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await response.json();
      if (!response.ok || !data.profile) throw new Error(data.error || "更新失败，请重试");
      hydratePayload(data);
      syncTopbarMission({ ...data.profile, targetPostId: data.profile.targetPostId, targetPostName: data.profile.targetPostName });
      setProfileMsg({ type: "success", text: "个人档案已更新" });
      router.refresh();
    } catch (err) { setProfileMsg({ type: "error", text: err instanceof Error ? err.message : "更新失败" }); }
    finally { setSavingProfile(false); }
  };

  const handleSelectTheme = async (nextTheme: "paper" | "dark") => {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem("gongkao-theme", nextTheme);
    } catch {
      // Storage unavailable in restricted browser context.
    }

    setSavingTheme(true);
    try {
      await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextTheme }),
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const applyAiPreset = (preset: (typeof AI_PRESETS)[number]) => {
    setAiConfig((prev) => ({
      ...prev,
      baseUrl: preset.baseUrl,
      model: preset.model,
      apiKey: prev.apiKey.trim() ? prev.apiKey : preset.placeholderKey ?? "",
      enabled: true,
    }));
    setTestResult(null);
    setAiMsg(null);
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setTestResult(null);
    setAiMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_ai",
          aiConfig,
        }),
      });
      const json = (await res.json().catch(() => null)) as TestAiResult | null;
      if (!json) {
        throw new Error(`接口返回异常 (${res.status})`);
      }
      setTestResult(json);
    } catch (err) {
      setTestResult({
        ok: false,
        status: "network_error",
        latencyMs: 0,
        model: aiConfig.model,
        error: err instanceof Error ? err.message : "无法连接到本地后端探针",
      });
    } finally {
      setTestingAi(false);
    }
  };

  const handleSaveAiConfig = async (clearApiKey = false) => {
    setSavingAi(true);
    setAiMsg(null);
    try {
      const payloadAi: Record<string, unknown> = {
        baseUrl: aiConfig.baseUrl.trim(),
        model: aiConfig.model.trim() || "gpt-4o-mini",
        enabled: clearApiKey ? false : aiConfig.enabled,
      };
      if (clearApiKey) {
        payloadAi.clearApiKey = true;
      } else if (aiConfig.apiKey.trim()) {
        payloadAi.apiKey = aiConfig.apiKey.trim();
      }

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiConfig: payloadAi }),
      });
      const json = (await res.json().catch(() => null)) as
        | ({ ok?: boolean; error?: string } & Partial<ProfilePayload>)
        | null;

      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error ?? "保存 AI 配置失败");
      }

      if (json?.profile) {
        hydratePayload(json as ProfilePayload);
      }

      setAiMsg({
        type: "success",
        text: clearApiKey
          ? "已清除服务端保存的 API Key，并已切换为纯离线确定性引擎模式。"
          : aiConfig.enabled
          ? `BYOK 模型配置已保存（${aiConfig.model}），全站 AI 增强能力已生效。`
          : "AI 配置已保存，当前保持纯离线确定性引擎模式。",
      });
    } catch (err) {
      setAiMsg({
        type: "error",
        text: err instanceof Error ? err.message : "保存 AI 配置失败",
      });
    } finally {
      setSavingAi(false);
    }
  };

  const handleResetData = async () => {
    if (!confirmResetAck) return;
    setResetting(true);
    setResetMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_data" }),
      });
      const json = (await res.json().catch(() => null)) as
        | ({ ok?: boolean; message?: string; error?: string } & Partial<ProfilePayload>)
        | null;

      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error ?? "清空记录失败");
      }

      if (json?.profile) {
        hydratePayload(json as ProfilePayload);
      } else {
        setDbStats((prev) => ({ ...prev, totalAttempts: 0, dueFsrsCount: 0 }));
      }

      setConfirmResetOpen(false);
      setConfirmResetAck(false);
      router.refresh();
      setResetMsg({
        type: "success",
        text:
          json?.message ??
          "已清空全部练习记录、FSRS 复习队列、申论批改历史与微道场记录，你的空白作战档案已就绪。",
      });
    } catch (err) {
      setResetMsg({
        type: "error",
        text: err instanceof Error ? err.message : "重置数据失败，请稍后重试",
      });
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="ui-card h-56 animate-pulse" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="ui-card h-64 animate-pulse" />
          <div className="ui-card h-64 animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <EmptyState
          title="作战与 AI 设置加载失败"
          description={loadError}
          icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
          action={
            <Button onClick={() => void loadSettings()}>
              <RefreshCw className="size-4" />
              重新加载
            </Button>
          }
        />
      </Card>
    );
  }

  const countdownDays = examDate && Number.isFinite(Date.parse(examDate)) ? daysUntil(examDate) : null;

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="COMMAND SETTINGS · 作战档案 · 视觉美学 · BYOK 自由引擎"
        title="作战与 AI 设置中心"
        description="校准你的上岸考试档案、切换护眼视觉主题、可选挂载 OpenAI 兼容大模型，并完全掌控你的本地 SQLite 数据主权。"
      />

      {/* SECTION 1 & 2: CAMPAIGN PROFILE + VISUAL THEME */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 1. Exam Campaign Profile */}
        <Card className="xl:col-span-7">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <Target className="size-4 text-[var(--accent-primary)]" />
                备考作战档案设置
              </span>
            }
            description="修改目标考试、开考日期、每日时长与进面分后，主作战总控舱与顶部倒计时栏将即时联动。"
            action={
              countdownDays !== null && (
                <Badge tone="primary" className="font-mono">
                  <Calendar className="size-3" />
                  距开考 {countdownDays} 天
                </Badge>
              )
            }
          />

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <label className="onboarding-label" htmlFor="profile-nickname">个人称呼（Nickname）<input id="profile-nickname" required maxLength={20} autoComplete="nickname" value={nickname} onChange={e => setNickname(e.target.value)} placeholder="你的专属昵称" /></label>
            <Button type="button" variant="secondary" className="w-full whitespace-normal text-center leading-snug sm:w-auto" disabled={savingProfile} onClick={() => void updateProfileAction({ action: "reset_onboarding" })}>重新打开首次引导（改名 / 换考试 / 重选岗位）</Button>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="targetExamName"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  目标考试名称
                </label>
                <input
                  id="targetExamName"
                  type="text"
                  required
                  maxLength={80}
                  value={targetExamName}
                  onChange={(e) => setTargetExamName(e.target.value)}
                  placeholder="例如：2027省考联考 · 综合管理岗"
                  className="w-full text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="examDate"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  预计开考日期
                </label>
                <input
                  id="examDate"
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full font-mono text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="targetScore"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  目标分数（行测 / 双科，40 ~ 200 分）
                </label>
                <div className="relative">
                  <input
                    id="targetScore"
                    type="number"
                    min={40}
                    max={200}
                    step={0.5}
                    required
                    value={targetScore}
                    onChange={(e) => setTargetScore(Number(e.target.value))}
                    className="w-full pr-10 font-mono text-sm"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[var(--text-muted)]">
                    分
                  </span>
                </div>
              </div>
            </div>

            {/* Daily available hours */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="dailyHours"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <Clock className="size-3.5 text-[var(--accent-primary)]" />
                  每日可用作战时长
                </label>
                <span className="font-mono text-base font-bold text-[var(--accent-primary)] tabular-nums">
                  {dailyHours.toFixed(1)} 小时 / 天
                </span>
              </div>
              <input
                id="dailyHours"
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>0.5h (在职碎片)</span>
                <span>3.5h (在职主力)</span>
                <span>7.0h (全职稳推)</span>
                <span>12.0h (冲刺闭关)</span>
              </div>
            </div>

            {/* Locked post hint */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 px-3.5 py-2.5 text-xs">
              <span className="text-[var(--text-secondary)]">
                当前锁定目标岗位：
                <strong className="ml-1 text-[var(--text-primary)]">
                  {targetPostName || "未锁定具体岗位"}
                </strong>
              </span>
              {targetPostName && <Button type="button" size="sm" variant="secondary" disabled={savingProfile} onClick={() => void updateProfileAction({ clearTargetPost: true })}>清除已选岗位</Button>}
              <Link
                href="/posts"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--accent-soft)]/70 px-3 py-1.5 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                前往选岗罗盘换岗
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            {profileMsg && (
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
                  profileMsg.type === "success"
                    ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                    : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
                )}
              >
                {profileMsg.type === "success" ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : (
                  <AlertTriangle className="size-4 shrink-0" />
                )}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                <Save className="size-4" />
                保存作战档案
              </Button>
            </div>
          </form>
        </Card>

        {/* 2. Visual Theme Switcher */}
        <Card className="flex flex-col justify-between xl:col-span-5">
          <div>
            <CardHeader
              title={
                <span className="inline-flex items-center gap-2">
                  {theme === "dark" ? (
                    <Moon className="size-4 text-[var(--accent-primary)]" />
                  ) : (
                    <Sun className="size-4 text-[var(--accent-primary)]" />
                  )}
                  视觉主题美学切换
                </span>
              }
              description="即时生效并与侧栏/顶栏无缝同步，兼顾日间护眼刷题与深夜沉浸配速。"
              action={
                savingTheme ? (
                  <Badge tone="neutral">同步中...</Badge>
                ) : (
                  <Badge tone="primary">{theme === "paper" ? "护眼宣纸" : "深夜曜石"}</Badge>
                )
              }
            />

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-1">
              {/* Paper theme card */}
              <button
                type="button"
                onClick={() => void handleSelectTheme("paper")}
                aria-pressed={theme === "paper"}
                className={cn(
                  "group w-full rounded-xl border p-4 text-left transition-all",
                  theme === "paper"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/55 ring-1 ring-[var(--accent-primary)]/30"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-lg border border-[#e6e1d8] bg-[#f7f5f0] text-[#0f5c5c]">
                      <Sun className="size-4" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        护眼宣纸浅色 (`paper`)
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        温润纸卷底色 + 墨青主色 + 朱砂批注
                      </div>
                    </div>
                  </div>
                  {theme === "paper" && (
                    <Badge tone="primary">
                      <Check className="size-3" />
                      当前生效
                    </Badge>
                  )}
                </div>

                {/* Color palette preview */}
                <div className="mt-3.5 flex items-center gap-2">
                  <span className="h-5 flex-1 rounded border border-[#e6e1d8] bg-[#f7f5f0]" />
                  <span className="h-5 flex-1 rounded border border-[#e6e1d8] bg-[#ffffff]" />
                  <span className="h-5 w-10 rounded bg-[#0f5c5c]" />
                  <span className="h-5 w-8 rounded bg-[#b54335]" />
                </div>
              </button>

              {/* Dark theme card */}
              <button
                type="button"
                onClick={() => void handleSelectTheme("dark")}
                aria-pressed={theme === "dark"}
                className={cn(
                  "group w-full rounded-xl border p-4 text-left transition-all",
                  theme === "dark"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/55 ring-1 ring-[var(--accent-primary)]/30"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-lg border border-[#262d38] bg-[#0e1116] text-[#79bdb0]">
                      <Moon className="size-4" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        深夜曜石暗黑 (`dark`)
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        低蓝光深空底色 + 碧玉高亮 + 柔和对比
                      </div>
                    </div>
                  </div>
                  {theme === "dark" && (
                    <Badge tone="primary">
                      <Check className="size-3" />
                      当前生效
                    </Badge>
                  )}
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                  <span className="h-5 flex-1 rounded border border-[#262d38] bg-[#0e1116]" />
                  <span className="h-5 flex-1 rounded border border-[#262d38] bg-[#161b22]" />
                  <span className="h-5 w-10 rounded bg-[#79bdb0]" />
                  <span className="h-5 w-8 rounded bg-[#eb9287]" />
                </div>
              </button>
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-[var(--text-muted)]">
            主题偏好会同时写入浏览器 localStorage 与本地 SQLite 档案，刷新页面无闪烁保持一致。
          </p>
        </Card>
      </div>

      {/* SECTION 3: BYOK FREE LLM INTEGRATION */}
      <Card>
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Cpu className="size-4 text-[var(--accent-primary)]" />
              BYOK 自由大模型接入面板（OpenAI 兼容协议）
            </span>
          }
          description="自带任意 OpenAI 兼容接口（DeepSeek / OpenAI / 硅基流动 / 本地 Ollama 等），密钥仅保存在你的本机 SQLite 数据库。"
          action={
            <button
              type="button"
              role="switch"
              aria-checked={aiConfig.enabled}
              onClick={() =>
                setAiConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
              className={cn(
                "inline-flex min-h-[38px] items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                aiConfig.enabled
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
              )}
            >
              <span
                className={cn(
                  "relative inline-flex h-4 w-7 items-center rounded-full transition-colors",
                  aiConfig.enabled ? "bg-[var(--accent-primary)]" : "bg-[var(--border-strong)]"
                )}
              >
                <span
                  className={cn(
                    "inline-block size-3 transform rounded-full bg-[var(--bg-surface)] transition-transform",
                    aiConfig.enabled ? "translate-x-3.5" : "translate-x-0.5"
                  )}
                />
              </span>
              {aiConfig.enabled ? "AI 增强已开启" : "当前关闭（纯离线）"}
            </button>
          }
        />

        {/* Offline guarantee callout */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--success)]/30 bg-[var(--accent-soft)]/55 p-4 text-xs leading-relaxed">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--success)]" />
          <div className="space-y-1">
            <div className="font-semibold text-[var(--text-primary)]">
              不填写 API Key 也能 100% 离线畅用所有核心功能！
            </div>
            <p className="m-0 text-[var(--text-secondary)]">
              零 Key 状态下，系统全自动运行确定性本地引擎：完整支持
              <strong className="mx-1 text-[var(--text-primary)]">确定性速算验算</strong>、
              <strong className="mx-1 text-[var(--text-primary)]">
                规则版申论四维批改与 Git-Diff 规范词升格
              </strong>
              、
              <strong className="mx-1 text-[var(--text-primary)]">
                离线同源变式题验算与教研私教
              </strong>
              。填入你自己的 Key 仅用于进一步增强深度申论点评与多模态手写答题卡 OCR。
            </p>
          </div>
        </div>

        {/* One-click Presets */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
            一键填入常用服务商预设：
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {AI_PRESETS.map((preset) => {
              const selected =
                aiConfig.baseUrl.replace(/\/+$/, "") === preset.baseUrl.replace(/\/+$/, "");
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyAiPreset(preset)}
                  className={cn(
                    "rounded-xl border p-3.5 text-left transition-all",
                    selected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/50"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <Server className="size-3.5 text-[var(--accent-primary)]" />
                      {preset.label}
                    </span>
                    <Badge tone={selected ? "primary" : "neutral"}>{preset.badge}</Badge>
                  </div>
                  <div className="mt-1.5 truncate font-mono text-[11px] text-[var(--text-muted)]">
                    {preset.baseUrl}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)]">{preset.note}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form inputs */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="aiBaseUrl"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Base URL（需以 http:// 或 https:// 开头）
            </label>
            <input
              id="aiBaseUrl"
              type="url"
              value={aiConfig.baseUrl}
              onChange={(e) => {
                setAiConfig((prev) => ({ ...prev, baseUrl: e.target.value }));
                setTestResult(null);
              }}
              placeholder="https://api.deepseek.com/v1"
              className="w-full font-mono text-xs"
            />
          </div>

          <div className="md:col-span-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="aiApiKey"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]"
              >
                <KeyRound className="size-3" />
                API Key
              </label>
              {hasApiKey && maskedApiKey && (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    已存：{maskedApiKey}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSaveAiConfig(true)}
                    disabled={savingAi}
                    className="text-[10px] font-medium text-[var(--danger)] hover:underline"
                  >
                    清除密钥
                  </button>
                </div>
              )}
            </div>
            <div className="relative">
              <input
                id="aiApiKey"
                type={showKey ? "text" : "password"}
                value={aiConfig.apiKey}
                onChange={(e) => {
                  setAiConfig((prev) => ({ ...prev, apiKey: e.target.value }));
                  setTestResult(null);
                }}
                placeholder={
                  hasApiKey
                    ? "留空保持服务端已存密钥，输入新 Key 可覆盖"
                    : "sk-...（本地 Ollama 可填 ollama）"
                }
                autoComplete="off"
                className="w-full pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="aiModel"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Model 模型名称
            </label>
            <input
              id="aiModel"
              type="text"
              value={aiConfig.model}
              onChange={(e) => {
                setAiConfig((prev) => ({ ...prev, model: e.target.value }));
                setTestResult(null);
              }}
              placeholder="deepseek-chat / gpt-4o-mini"
              className="w-full font-mono text-xs"
            />
          </div>
        </div>

        {/* Action row */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            loading={testingAi}
            onClick={() => void handleTestAi()}
          >
            <PlugZap className="size-4" />
            测试接口连通性
          </Button>

          <Button loading={savingAi} onClick={() => void handleSaveAiConfig()}>
            <Save className="size-4" />
            保存 AI 配置
          </Button>
        </div>

        {/* Connectivity Probe Result */}
        {testResult && (
          <div
            className={cn(
              "mt-4 rounded-xl border p-4 text-xs",
              testResult.ok
                ? "border-[var(--success)]/40 bg-[var(--accent-soft)]/55"
                : "border-[var(--danger)]/40 bg-[var(--bg-canvas)]"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                {testResult.ok ? (
                  <>
                    <Wifi className="size-4 text-[var(--success)]" />
                    <span className="text-[var(--success)]">接口连通测试成功</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="size-4 text-[var(--danger)]" />
                    <span className="text-[var(--danger)]">接口连通测试未通过</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <Badge tone={testResult.ok ? "success" : "danger"}>{testResult.status}</Badge>
                {testResult.latencyMs > 0 && (
                  <Badge tone="neutral">延迟 {testResult.latencyMs} ms</Badge>
                )}
                {testResult.model && <Badge tone="neutral">{testResult.model}</Badge>}
              </div>
            </div>

            {testResult.ok ? (
              <p className="mt-2 mb-0 text-[var(--text-secondary)]">
                探针响应：<code className="font-mono text-[var(--text-primary)]">{testResult.reply || "OK"}</code>
                。请点击右侧「保存 AI 配置」持久化生效。
              </p>
            ) : (
              <p className="mt-2 mb-0 leading-relaxed text-[var(--danger)]">
                诊断详情：{testResult.error || "请求超时或鉴权失败，请检查 Base URL、模型名称与 API Key。"}
              </p>
            )}
          </div>
        )}

        {aiMsg && (
          <div
            className={cn(
              "mt-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
              aiMsg.type === "success"
                ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
            )}
          >
            {aiMsg.type === "success" ? (
              <Sparkles className="size-4 shrink-0" />
            ) : (
              <AlertTriangle className="size-4 shrink-0" />
            )}
            <span>{aiMsg.text}</span>
          </div>
        )}
      </Card>

      {/* SECTION 4: DATA SOVEREIGNTY & RESET */}
      <Card>
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Database className="size-4 text-[var(--accent-primary)]" />
              数据主权与本地存储管理
            </span>
          }
          description="你的刷题轨迹、记忆曲线、申论稿件与选岗记录 100% 留在你自己的硬盘里，零云端同步、零商业追踪。"
          action={
            <Badge tone="success">
              <HardDrive className="size-3" />
              本地 SQLite 引擎
            </Badge>
          }
        />

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">本地数据库路径：</span>
              <code className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                data/gongkao-brain.db
              </code>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
                <div className="text-[11px] text-[var(--text-muted)]">累计做题记录</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {dbStats.totalAttempts}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
                <div className="text-[11px] text-[var(--text-muted)]">到期 FSRS 漏洞</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {dbStats.dueFsrsCount}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
                <div className="text-[11px] text-[var(--text-muted)]">题库武装总量</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                  {dbStats.totalQuestions}
                </div>
              </div>
            </div>

            <p className="m-0 text-[11px] leading-relaxed text-[var(--text-muted)]">
              直接复制备份 <code className="font-mono">data/gongkao-brain.db</code>{" "}
              即可完整迁移你的全周期备考数据，无需绑定任何第三方账号。
            </p>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/import" className="ui-button w-full sm:w-auto" data-variant="primary">
                <Database className="size-3.5" />
                一键配置满血题库与岗位库
              </Link>
              <a
                href="/api/data-sync/backup"
                download
                className="ui-button w-full sm:w-auto"
                data-variant="secondary"
              >
                <HardDrive className="size-3.5" />
                导出离线备份包
              </a>
            </div>
          </div>

          {/* Danger Zone: Two-step Reset */}
          <div className="flex flex-col justify-between rounded-xl border border-[var(--danger)]/35 bg-[var(--bg-canvas)]/55 p-4 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--danger)]">
                <Trash2 className="size-4" />
                开启空白作战档案（高危操作）
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                清空全部历史做题记录、FSRS 复习队列、申论批改历史、微道场战绩与收藏金句（保留目标考试档案与 AI 设置）。
              </p>
            </div>

            {!confirmResetOpen ? (
              <div className="mt-4">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setConfirmResetOpen(true);
                    setConfirmResetAck(false);
                    setResetMsg(null);
                  }}
                >
                  <Trash2 className="size-3.5" />
                  清空练习记录为空白档案
                </Button>
              </div>
            ) : (
              <div className="mt-4 space-y-3 rounded-lg border border-[var(--danger)]/45 bg-[var(--bg-surface)] p-3">
                <div className="text-xs font-semibold text-[var(--danger)]">
                  二次确认：此操作将永久清除所有练习历史，无法撤销！
                </div>
                <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={confirmResetAck}
                    onChange={(e) => setConfirmResetAck(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>我确认清空全部练习与复习数据，重新开始空白档案。</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={!confirmResetAck}
                    loading={resetting}
                    onClick={() => void handleResetData()}
                  >
                    确认永久清空
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={resetting}
                    onClick={() => {
                      setConfirmResetOpen(false);
                      setConfirmResetAck(false);
                    }}
                  >
                    取消
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {resetMsg && (
          <div
            className={cn(
              "mt-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
              resetMsg.type === "success"
                ? "border-[var(--success)]/35 bg-[var(--accent-soft)] text-[var(--success)]"
                : "border-[var(--danger)]/35 bg-[var(--bg-canvas)] text-[var(--danger)]"
            )}
          >
            {resetMsg.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertTriangle className="size-4 shrink-0" />
            )}
            <span>{resetMsg.text}</span>
          </div>
        )}
      </Card>
    </div>
  );
}

export default SettingsView;
