"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileCode2,
  FileText,
  FolderUp,
  Layers,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  SectionTitle,
  StatTile,
} from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";
import { DataSetupCenter } from "@/components/import/DataSetupCenter";

type ImporterTab = "json" | "text" | "export";

interface ImportApiResponse {
  ok: boolean;
  importedCount?: number;
  skippedCount?: number;
  warnings?: string[];
  usedAiEnrichment?: boolean;
  questions?: XingceQuestion[];
  error?: string;
}

const SAMPLE_JSON_PACK = JSON.stringify(
  {
    packName: "考公智脑 · 开放题包标准示例",
    schemaVersion: "1.0",
    questions: [
      {
        id: "byo-demo-zl-01",
        module: "ziliao",
        subType: "增长量百化分秒杀",
        source: "开放题包示例 · 2026模拟卷",
        difficulty: 3,
        standardTimeSec: 55,
        material:
          "2025年，某省高端装备制造业实现营业收入 7200 亿元，同比增长 12.5%，增速较上年同期加快 1.8 个百分点。",
        stem: "2025年，该省高端装备制造业营业收入同比约增加多少亿元？",
        options: [
          { key: "A", text: "720 亿元" },
          { key: "B", text: "800 亿元" },
          { key: "C", text: "900 亿元" },
          { key: "D", text: "1028 亿元" },
        ],
        answer: "B",
        analysis: {
          trigger5s:
            "看到「同比约增加 + 具体金额」且增速 12.5% = 1/8 → 秒用百化分 现期 ÷ (n + 1)！",
          triggerKeywords: ["同比约增加", "12.5%", "1/8"],
          fastSolve: "12.5% = 1/8（n=8），增长量 = 7200 ÷ (8 + 1) = 7200 ÷ 9 = 800 亿元，5 秒秒杀 B。",
          fastFormula: "7200 ÷ (8 + 1) = 800",
          traps: {
            A: "误按 10% 估算或分母误取 10 导致偏小。",
            B: "唯一正确！12.5% = 1/8，7200 ÷ 9 = 800 亿元。",
            C: "经典「忘除 1+r」陷阱！直接算 7200 × 12.5% = 900。",
            D: "误用减少量公式 7200 ÷ (8 - 1) ≈ 1028.6。",
          },
        },
      },
      {
        id: "byo-demo-yy-01",
        module: "yanyu",
        subType: "实词微语境辨析",
        source: "开放题包示例 · 2026模拟卷",
        difficulty: 3,
        standardTimeSec: 45,
        stem: "数字政务建设不是简单把纸质流程搬到线上，而要以群众办事体验为标尺，真正打通部门间的数据壁垒，________业务流程再造，让“数据多跑路、群众少跑腿”成为常态。填入画横线部分最恰当的一项是：",
        options: [
          { key: "A", text: "倒逼" },
          { key: "B", text: "迫使" },
          { key: "C", text: "催促" },
          { key: "D", text: "勉强" },
        ],
        answer: "A",
        analysis: {
          trigger5s: "政务改革高频固定搭配「以体验/需求为标尺 + ____业务流程再造」，秒抓政务书面动词！",
          triggerKeywords: ["以……为标尺", "打通壁垒", "流程再造"],
          fastSolve:
            "“倒逼改革/流程再造”是公文与政务语境高频固定搭配，体现自下而上、以结果反推机制革新的积极张力，直接锁定 A。",
          traps: {
            A: "唯一正确！“倒逼流程再造”精准契合政务改革语境与固定搭配。",
            B: "偏消极被动，多用于外力压迫主体，不契合政务改革正面导向。",
            C: "语义过轻，仅指口头督促加快进度，无法体现制度层面的反向推动。",
            D: "语义与搭配均不合，不能与“流程再造”构成动宾搭配。",
          },
        },
      },
    ],
  },
  null,
  2
);

const SAMPLE_RAW_TEXT = `1. [政治理论] 党的二十届三中全会明确指出，进一步全面深化改革的总目标是继续完善和发展中国特色社会主义制度，推进国家治理体系和治理能力现代化。到（  ）年，全面建成高水平社会主义市场经济体制。
A. 2027
B. 2029
C. 2035
D. 2050
答案：C
解析：注意区分两个核心时间节点：到2029年中华人民共和国成立80周年时，完成《决定》提出的改革任务；到2035年，全面建成高水平社会主义市场经济体制。

2. [判断推理] 某市在主干道试点“绿波带”信号灯智能联动后，早高峰平均通行时间缩短了 18%。交通部门据此得出结论：在全市所有次干道与支路全面推广“绿波带”同样能将通行时间缩短约两成。以下哪项如果为真，最能削弱上述结论？
A. 部分市民更习惯乘坐地铁通勤，早高峰地面车流有所回落
B. 主干道信号灯间距均匀且单向车流稳定，而次干道与支路路口密集、行人过街干扰频繁，难以形成连续绿波
C. 安装“绿波带”智能信号控制系统需要一定的财政预算投入
D. 邻市在主干道应用类似系统后通行效率提升了 15%
答案：B
解析：典型“类比推理/以偏概全”削弱，B 项精准指出主干道与次干道/支路在“适用条件”上的本质差异，直接拆断推广前提。`;

const MODULE_OPTIONS: { value: "" | XingceModule; label: string }[] = [
  { value: "", label: "自动智能识别模块（推荐）" },
  ...(Object.keys(XINGCE_MODULE_META) as XingceModule[]).map((mod) => ({
    value: mod,
    label: XINGCE_MODULE_META[mod].label,
  })),
];

export function PaperImporter() {
  const [activeTab, setActiveTab] = useState<ImporterTab>("json");

  // Shared metadata options
  const [sourceLabel, setSourceLabel] = useState("");
  const [defaultModule, setDefaultModule] = useState<"" | XingceModule>("");

  // Tab 1: JSON input
  const [jsonInput, setJsonInput] = useState("");
  // Tab 2: Free text / Markdown input
  const [textInput, setTextInput] = useState("");

  // Import submission state
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportApiResponse | null>(null);

  // Question bank stats & export state
  const [allQuestions, setAllQuestions] = useState<XingceQuestion[]>([]);
  const [builtinCount, setBuiltinCount] = useState(0);
  const [customCount, setCustomCount] = useState(0);
  const [loadingBank, setLoadingBank] = useState(true);
  const [exportScope, setExportScope] = useState<"custom" | "all">("custom");
  const [copiedExport, setCopiedExport] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBankStats = useCallback(async () => {
    setLoadingBank(true);
    try {
      const res = await fetch("/api/questions", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        questions?: XingceQuestion[];
        builtinCount?: number;
        customCount?: number;
      };
      const list = Array.isArray(data.questions) ? data.questions : [];
      setAllQuestions(list);
      setBuiltinCount(Number(data.builtinCount ?? 0));
      const cCount = Number(
        data.customCount ?? list.filter((q) => q.isCustom).length
      );
      setCustomCount(cCount);
      if (cCount === 0) {
        setExportScope("all");
      }
    } catch {
      // Quiet fallback
    } finally {
      setLoadingBank(false);
    }
  }, []);

  useEffect(() => {
    fetchBankStats();
  }, [fetchBankStats]);

  // Client-side JSON validation preview
  const jsonPreviewInfo = useMemo(() => {
    const trimmed = jsonInput.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(parsed)
        ? parsed
        : parsed &&
          typeof parsed === "object" &&
          Array.isArray((parsed as Record<string, unknown>).questions)
        ? ((parsed as Record<string, unknown>).questions as unknown[])
        : [parsed];
      return { valid: true as const, count: arr.length };
    } catch (e) {
      return {
        valid: false as const,
        message: e instanceof Error ? e.message : "JSON 语法有误",
      };
    }
  }, [jsonInput]);

  // Handle file upload for JSON or Text tabs
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (activeTab === "json") {
        setJsonInput(text);
      } else if (activeTab === "text") {
        setTextInput(text);
      }
      if (!sourceLabel) {
        setSourceLabel(file.name.replace(/\.(json|txt|md)$/i, "").slice(0, 50));
      }
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  };

  // Submit to POST /api/import
  const handleImport = async (format: "json" | "raw_text") => {
    const content = format === "json" ? jsonInput.trim() : textInput.trim();
    if (!content) {
      setImportError(
        format === "json"
          ? "请先粘贴 JSON 开放题包，或点击「填入标准示例题包」快速体验。"
          : "请先粘贴真题文本或 Markdown，或点击「填入示例真题文本」快速体验。"
      );
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportResult(null);

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          content,
          ...(defaultModule ? { defaultModule } : {}),
          ...(sourceLabel.trim() ? { sourceLabel: sourceLabel.trim() } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as ImportApiResponse | null;
      if (!res.ok || !data?.ok) {
        setImportError(
          data?.error || `导入失败 (HTTP ${res.status})，请检查题干、选项与答案格式。`
        );
        if (data?.warnings?.length) {
          setImportResult(data);
        }
        return;
      }

      setImportResult(data);
      await fetchBankStats();
      setExportScope("custom");
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "题库导入请求异常");
    } finally {
      setImporting(false);
    }
  };

  // Export helpers
  const customQuestions = useMemo(
    () => allQuestions.filter((q) => q.isCustom),
    [allQuestions]
  );

  const exportList = exportScope === "custom" ? customQuestions : allQuestions;

  const exportPayloadText = useMemo(() => {
    const payload = {
      schemaVersion: "1.0",
      app: "考公智脑 Gongkao Brain",
      scope: exportScope === "custom" ? "custom_only" : "full_bank",
      exportedAt: new Date().toISOString(),
      count: exportList.length,
      questions: exportList,
    };
    return JSON.stringify(payload, null, 2);
  }, [exportList, exportScope]);

  const handleDownloadExport = () => {
    if (exportList.length === 0) return;
    const blob = new Blob([exportPayloadText], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `gongkao-brain-${exportScope === "custom" ? "custom" : "full"}-pack-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyExport = () => {
    if (exportList.length === 0) return;
    navigator.clipboard
      ?.writeText(exportPayloadText)
      .then(() => {
        setCopiedExport(true);
        window.setTimeout(() => setCopiedExport(false), 1800);
      })
      .catch(() => {});
  };

  const customModuleCounts = useMemo(() => {
    const counts: Partial<Record<XingceModule, number>> = {};
    for (const q of customQuestions) {
      counts[q.module] = (counts[q.module] ?? 0) + 1;
    }
    return counts;
  }, [customQuestions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <SectionTitle
        eyebrow="ONE-CLICK ARSENAL · 傻瓜式题库与岗位库一键配置中心"
        title="题库与岗位配置中心"
        description="零命令行一键装配 3.7 万+ 行测真题、236 套完整高清原卷、260 篇申论与 15 万+ 真实岗位；也支持直接拖拽官方 Excel/CSV 职位表、.db 离线包或自备真题文本导入。"
        action={
          <Link href="/xingce" className="ui-button" data-variant="secondary">
            前往行测思维链刷题
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      {/* Foolproof 1-Click Data Setup, Official Excel/CSV Post Importer & .db Backup/Restore */}
      <DataSetupCenter onDataChanged={() => void fetchBankStats()} />

      {/* Bank Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label="本地题库总题量"
          value={loadingBank ? "—" : allQuestions.length}
          tone="primary"
          trend="可立即开刷"
          icon={<Database />}
          hint="内置母题与自备导入真题无缝融合"
        />
        <StatTile
          label="我的自定义导入题"
          value={loadingBank ? "—" : customCount}
          tone={customCount > 0 ? "success" : "neutral"}
          trend={customCount > 0 ? "BYO-Paper" : "待导入"}
          icon={<PackageCheck />}
          hint="支持 JSON 开放题包随时导出备份与跨设备迁移"
        />
        <StatTile
          label="内置教研母题库"
          value={loadingBank ? "—" : builtinCount}
          tone="neutral"
          trend="六大模块全覆盖"
          icon={<Layers />}
          hint="全部配备 5 秒起手式 + 速解通道 + 选项排雷"
        />
      </div>

      {/* Philosophy Banner */}
      <Card
        className="p-4"
        style={{
          background: "var(--accent-soft)",
          borderColor:
            "color-mix(in srgb, var(--accent-primary) 24%, var(--border-subtle))",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[var(--accent-primary)]" />
            <div className="space-y-1 text-xs leading-relaxed sm:text-sm">
              <p className="font-semibold text-[var(--text-primary)]">
                为什么设计 BYO-Paper 引擎？
              </p>
              <p className="text-[var(--text-secondary)]">
                你可以把任何个人合法获取的纸质卷扫描文本、粉笔/华图错题导出文本或开源 JSON 题包粘贴进来。系统在本地完成结构拆解、自动识别行测六大模块（配置 AI 后还可自动补齐三层起手式解析），导入后即可直接进入行测思维链刷题、记录犹豫改选并纳入 FSRS 同源变式队列。
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Mode Switcher Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(
          [
            {
              id: "json" as const,
              title: "标准 JSON 开放题包导入",
              desc: "支持完整三层解析结构，内置一键示例题包",
              icon: FileCode2,
            },
            {
              id: "text" as const,
              title: "自由文本 / Markdown 智能拆题",
              desc: "粘贴普通真题文本，自动拆解题干/选项/答案",
              icon: FileText,
            },
            {
              id: "export" as const,
              title: "导出我的开放题包",
              desc: "将当前自定义题库一键导出 JSON 下载备份",
              icon: Download,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setImportError(null);
              }}
              className={cn(
                "flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all",
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                  active
                    ? "border-[color-mix(in_srgb,var(--accent-primary)_30%,transparent)] bg-[var(--bg-surface)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                )}
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {tab.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {tab.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Hidden File Input for Local Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept={activeTab === "json" ? ".json,application/json" : ".txt,.md,text/plain,text/markdown"}
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ==================== TAB 1 & TAB 2: IMPORTER PANELS ==================== */}
      {(activeTab === "json" || activeTab === "text") && (
        <Card className="space-y-5">
          <CardHeader
            title={
              activeTab === "json"
                ? "标准 JSON 开放题包导入"
                : "自由文本 / Markdown 真题智能拆题"
            }
            description={
              activeTab === "json"
                ? "支持单个题目对象、题目数组，或 { questions: [...] } 标准开放题包结构。"
                : "直接粘贴真题文本（如 1. 题干... A. ... B. ... C. ... D. ... 答案：B 解析：...），支持 [资料分析] 模块标签与 --- 分隔符。"
            }
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setImportError(null);
                    if (activeTab === "json") {
                      setJsonInput(SAMPLE_JSON_PACK);
                      setSourceLabel("开放题包示例 · 2026模拟卷");
                    } else {
                      setTextInput(SAMPLE_RAW_TEXT);
                      setSourceLabel("真题文本智能拆题示例");
                    }
                  }}
                >
                  <Sparkles className="size-3.5 text-[var(--accent-primary)]" />
                  {activeTab === "json" ? "填入标准示例题包" : "填入示例真题文本"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FolderUp className="size-3.5" />
                  从本地文件读取
                </Button>
                {(activeTab === "json" ? jsonInput : textInput) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (activeTab === "json") setJsonInput("");
                      else setTextInput("");
                      setImportError(null);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                    清空
                  </Button>
                )}
              </div>
            }
          />

          {/* Metadata Controls */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                来源标签（可选，便于按试卷溯源）
              </span>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="例如：2026省考联考真题卷 / 粉笔模考第12季"
                className="w-full text-sm"
              />
            </label>
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                默认归属模块（题目未标注时生效）
              </span>
              <select
                value={defaultModule}
                onChange={(e) => setDefaultModule(e.target.value as "" | XingceModule)}
                className="w-full text-sm"
              >
                {MODULE_OPTIONS.map((opt) => (
                  <option key={opt.value || "auto"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Textarea Editor */}
          {activeTab === "json" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  粘贴标准开放题包 JSON：
                </span>
                {jsonPreviewInfo &&
                  (jsonPreviewInfo.valid ? (
                    <Badge tone="success">
                      <CheckCircle2 className="size-3" />
                      JSON 语法合法 · 检测到 {jsonPreviewInfo.count} 道候选题目
                    </Badge>
                  ) : (
                    <Badge tone="danger">
                      <AlertCircle className="size-3" />
                      语法提示：{jsonPreviewInfo.message}
                    </Badge>
                  ))}
              </div>
              <textarea
                rows={14}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder={`在此粘贴 JSON 开放题包，例如：\n{\n  "questions": [\n    {\n      "module": "ziliao",\n      "stem": "题干内容...",\n      "options": [{"key":"A","text":"..."}, ...],\n      "answer": "B"\n    }\n  ]\n}\n\n或者直接点击右上角「填入标准示例题包」一键测试！`}
                className="w-full font-mono text-xs leading-6"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  粘贴自由文本 / Markdown 真题（支持多题批量粘贴）：
                </span>
                <span className="text-[var(--text-muted)]">
                  支持格式：<code className="font-mono">1. 题干... A. ... B. ... C. ... D. ... 答案：B 解析：...</code>
                </span>
              </div>
              <textarea
                rows={14}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`1. [言语理解] 在此粘贴题干内容...\nA. 选项一\nB. 选项二\nC. 选项三\nD. 选项四\n答案：B\n解析：可选解析内容（若已在设置中启用 AI，系统将自动补全 5 秒起手式与四选项排雷）\n\n---\n\n2. 下一道题...`}
                className="w-full text-sm leading-7"
              />
            </div>
          )}

          {/* Error Notice */}
          {importError && (
            <div
              className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
              style={{
                borderColor: "color-mix(in srgb, var(--danger) 35%, transparent)",
                background: "color-mix(in srgb, var(--danger) 8%, var(--bg-surface))",
                color: "var(--danger)",
              }}
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="text-xs text-[var(--text-muted)]">
              导入后题目立即写入本地数据库并自动开放三层解析与 FSRS 错题调度。
            </p>
            <Button
              size="lg"
              loading={importing}
              onClick={() => handleImport(activeTab === "json" ? "json" : "raw_text")}
            >
              <Upload className="size-4" />
              {activeTab === "json"
                ? "解析并导入 JSON 题包"
                : "一键智能拆题并入库"}
            </Button>
          </div>
        </Card>
      )}

      {/* ==================== TAB 3: EXPORT OPEN PACK ==================== */}
      {activeTab === "export" && (
        <Card className="space-y-5">
          <CardHeader
            title="导出我的开放题包（JSON 备份）"
            description="你的自建题库完全属于你自己：一键导出标准开放 JSON 文件，方便本地归档、分享给研友或跨设备零损耗重导。"
            action={
              <Button
                variant="secondary"
                size="sm"
                loading={loadingBank}
                onClick={fetchBankStats}
              >
                <RefreshCw className="size-3.5" />
                同步题库状态
              </Button>
            }
          />

          {/* Scope Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExportScope("custom")}
                className={cn(
                  "rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors",
                  exportScope === "custom"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                )}
              >
                仅导出我的自定义导入题 ({customCount} 题)
              </button>
              <button
                type="button"
                onClick={() => setExportScope("all")}
                className={cn(
                  "rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors",
                  exportScope === "all"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                )}
              >
                导出完整开放题包（含内置母题共 {allQuestions.length} 题）
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={exportList.length === 0}
                onClick={handleCopyExport}
              >
                {copiedExport ? (
                  <>
                    <Check className="size-3.5 text-[var(--success)]" />
                    已复制 JSON
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    复制 JSON
                  </>
                )}
              </Button>
              <Button
                size="sm"
                disabled={exportList.length === 0}
                onClick={handleDownloadExport}
              >
                <Download className="size-3.5" />
                下载 .json 备份文件
              </Button>
            </div>
          </div>

          {exportList.length === 0 ? (
            <EmptyState
              icon={<FileCode2 className="size-5" />}
              title="你还没有导入自定义题目"
              description="先切换到「标准 JSON 开放题包导入」或「自由文本智能拆题」导入几道题，也可以点击上方切换到导出完整开放题包。"
              action={
                <Button onClick={() => setActiveTab("json")}>
                  去导入我的第一批题
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {exportScope === "custom" && customQuestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[var(--text-muted)]">自定义题库分布：</span>
                  {(Object.keys(customModuleCounts) as XingceModule[]).map((mod) => (
                    <Badge key={mod} tone="primary">
                      {XINGCE_MODULE_META[mod].label} · {customModuleCounts[mod]} 题
                    </Badge>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>JSON 题包预览（共 {exportList.length} 题）</span>
                  <span className="font-mono">
                    {(new Blob([exportPayloadText]).size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <pre className="max-h-80 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                  {exportPayloadText.slice(0, 6000)}
                  {exportPayloadText.length > 6000
                    ? `\n...（预览已截断，点击上方「下载 .json 备份文件」获取完整 ${exportList.length} 道题目）`
                    : ""}
                </pre>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ==================== IMPORT RESULT & PREVIEW CARDS ==================== */}
      {importResult && (
        <Card className="space-y-5">
          {importResult.ok ? (
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
              style={{
                borderColor: "color-mix(in srgb, var(--success) 38%, var(--border-subtle))",
                background: "color-mix(in srgb, var(--success) 8%, var(--bg-surface))",
              }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="size-5 text-[var(--success)]" />
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    成功导入{" "}
                    <span className="font-mono text-lg text-[var(--success)]">
                      {importResult.importedCount ?? importResult.questions?.length ?? 0}
                    </span>{" "}
                    道新题到本地题库！
                  </h3>
                  {importResult.usedAiEnrichment && (
                    <Badge tone="primary">
                      <Sparkles className="size-3" />
                      AI 已自动补全三层解析
                    </Badge>
                  )}
                  {(importResult.skippedCount ?? 0) > 0 && (
                    <Badge tone="warning">
                      跳过 {importResult.skippedCount} 条不完整片段
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  所有新题已自动挂载三层起手式解析与 FSRS 错题追踪管道，现在即可直接开刷。
                </p>
              </div>

              <Link
                href="/xingce"
                className="ui-button"
                data-variant="primary"
                data-size="lg"
              >
                <Zap className="size-4" />
                立刻跳转 /xingce 开刷导入新题
                <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : null}

          {/* Warnings if any */}
          {importResult.warnings && importResult.warnings.length > 0 && (
            <div
              className="rounded-xl border p-3.5 text-xs"
              style={{
                borderColor: "color-mix(in srgb, var(--warning) 35%, var(--border-subtle))",
                background: "color-mix(in srgb, var(--warning) 8%, var(--bg-surface))",
                color: "var(--warning)",
              }}
            >
              <div className="font-semibold">解析提醒（共 {importResult.warnings.length} 条）：</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {importResult.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Imported Question Preview Cards */}
          {importResult.questions && importResult.questions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  本次入库题目预览（{importResult.questions.length} 题）
                </span>
                <span>已自动标记 isCustom = true</span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {importResult.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="primary">
                            {XINGCE_MODULE_META[q.module].label}
                          </Badge>
                          <Badge tone="neutral">{q.subType}</Badge>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          #{idx + 1} · {q.source}
                        </span>
                      </div>

                      {q.material && (
                        <p className="line-clamp-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                          【材料】{q.material}
                        </p>
                      )}

                      <p className="font-display text-sm leading-relaxed font-medium text-[var(--text-primary)]">
                        {q.stem}
                      </p>

                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isAns = opt.key === q.answer;
                          return (
                            <div
                              key={opt.key}
                              className={cn(
                                "rounded-lg border px-2.5 py-1.5 text-xs",
                                isAns
                                  ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_10%,var(--bg-surface))] font-semibold text-[var(--success)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                              )}
                            >
                              <span className="mr-1.5 font-mono">{opt.key}.</span>
                              {opt.text}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        5 秒起手式：
                      </span>
                      {q.analysis.trigger5s}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default PaperImporter;
