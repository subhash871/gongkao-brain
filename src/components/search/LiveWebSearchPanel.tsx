"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LoaderCircle,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Wand2,
  X,
  AlertTriangle,
} from "lucide-react";
import { Badge, Button, Card, EmptyState, Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type OptionKey,
  type PostItem,
  type ShenlunCase,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";

export type SearchMode = "question" | "shenlun" | "post";

export interface WebSearchResultItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  engine: "so360" | "bing_cn" | "duckduckgo" | "github_open";
  engineLabel: string;
  isOfficial: boolean;
  relevanceScore: number;
  publishedHint?: string;
}

export interface EngineStatusItem {
  engine: "so360" | "bing_cn" | "duckduckgo" | "github_open" | "local_sqlite";
  label: string;
  status: "ok" | "limited" | "timeout" | "error" | "empty";
  count: number;
  durationMs: number;
  message?: string;
}

export interface OfficialPortalLink {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  tag: string;
  highlighted?: boolean;
}

export interface LocalQuestionHit {
  kind: "question";
  id: string;
  module: XingceModule;
  moduleLabel: string;
  subType: string;
  source: string;
  stem: string;
  options: { key: OptionKey; text: string }[];
  answer: OptionKey;
  difficulty: number;
  trigger5s: string;
  score: number;
}

export interface LocalPostHit {
  kind: "post";
  id: string;
  examName: string;
  department: string;
  positionName: string;
  code: string;
  city: string;
  regionLevel: PostItem["regionLevel"];
  quota: number;
  education: PostItem["education"];
  majors: string[];
  freshGradOnly: boolean;
  politicalStatus: PostItem["politicalStatus"];
  minExpYears: number;
  competitionRatio: number;
  interviewCutoff2025: number;
  interviewCutoff2024: number;
  interviewCutoff2023: number;
  notes: string;
  score: number;
}

export interface LocalShenlunHit {
  kind: "shenlun";
  id: string;
  title: string;
  source: string;
  questionType: ShenlunCase["questionType"];
  questionTypeLabel: string;
  wordLimit: number;
  maxScore: number;
  prompt: string;
  requirements: string[];
  rubricCount: number;
  score: number;
}

export type LocalMatchItem = LocalQuestionHit | LocalPostHit | LocalShenlunHit;

export interface AiExtractionPayload {
  attempted: boolean;
  usedAi: boolean;
  message: string;
  questions?: XingceQuestion[];
  posts?: PostItem[];
  shenlunDrafts?: Partial<ShenlunCase>[];
}

export interface LiveWebSearchPanelProps {
  defaultMode?: SearchMode;
  compact?: boolean;
  initialQuery?: string;
}

interface SearchApiResponse {
  ok: boolean;
  degraded?: boolean;
  error?: string;
  query: string;
  enhancedQuery?: string;
  mode: SearchMode;
  tokens?: string[];
  totalDurationMs?: number;
  webResults: WebSearchResultItem[];
  localMatches: LocalMatchItem[];
  localTotalMatched?: number;
  localBankTotal?: number;
  officialPortals: OfficialPortalLink[];
  engineStatus: EngineStatusItem[];
  aiConfigured?: boolean;
  aiExtraction?: AiExtractionPayload;
  searchedAt?: string;
}

const MODE_META: Record<
  SearchMode,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    placeholder: string;
    importBtnLabel: string;
    localLinkHref: string;
    localLinkLabel: string;
    enhanceHint: string;
  }
> = {
  question: {
    label: "🔍 联网搜行测真题",
    shortLabel: "行测真题",
    emoji: "🔍",
    placeholder: "搜行测真题、模块考点或题干片段，如：2026江苏省考 行测 资料分析 真题",
    importBtnLabel: "提取文本一键导入题库",
    localLinkHref: "/xingce",
    localLinkLabel: "前往行测思维链",
    enhanceHint: "自动增强：公务员 行测 真题 解析 答案",
  },
  shenlun: {
    label: "📝 联网搜申论真题",
    shortLabel: "申论真题",
    emoji: "📝",
    placeholder: "搜申论原卷、给定资料与范文，如：2026国考 行政执法 申论真题",
    importBtnLabel: "提取文本一键导入申论库",
    localLinkHref: "/shenlun",
    localLinkLabel: "前往申论解剖台",
    enhanceHint: "自动增强：公务员 申论 真题 给定资料 参考答案",
  },
  post: {
    label: "🎯 联网查岗位与进面分",
    shortLabel: "查岗与进面分",
    emoji: "🎯",
    placeholder: "搜职位表、进面分数线或报录比，如：2026国考 税务局 进面分数线",
    importBtnLabel: "提取文本一键导入职位库",
    localLinkHref: "/posts",
    localLinkLabel: "前往智能选岗罗盘",
    enhanceHint: "自动增强：职位表 进面分数线 报录比",
  },
};

const HOT_CHIPS: { label: string; mode: SearchMode }[] = [
  { label: "2026国考 税务局 进面分数线", mode: "post" },
  { label: "2026江苏省考 行测 资料分析 真题", mode: "question" },
  { label: "2026国考 行政执法 申论真题", mode: "shenlun" },
  { label: "2025广东省考 计算机 职位表", mode: "post" },
  { label: "2026国考 政治理论 真题解析", mode: "question" },
  { label: "2026浙江省考 申论 基层治理 真题", mode: "shenlun" },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightText({ text, tokens }: { text: string; tokens: string[] }) {
  const parts = useMemo(() => {
    const cleanTokens = Array.from(
      new Set(tokens.map((t) => t.trim()).filter((t) => t.length >= 2))
    ).slice(0, 8);
    if (!text || cleanTokens.length === 0) return [text];
    try {
      const pattern = new RegExp(`(${cleanTokens.map(escapeRegExp).join("|")})`, "gi");
      return text.split(pattern);
    } catch {
      return [text];
    }
  }, [text, tokens]);

  const tokenSet = useMemo(
    () => new Set(tokens.map((t) => t.trim().toLowerCase()).filter((t) => t.length >= 2)),
    [tokens]
  );

  return (
    <>
      {parts.map((part, idx) =>
        tokenSet.has(part.toLowerCase()) ? (
          <mark
            key={idx}
            className="rounded px-0.5 font-medium"
            style={{
              background: "var(--accent-soft)",
              color: "var(--accent-primary)",
            }}
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

function engineBadgeTone(status: EngineStatusItem["status"]): "success" | "warning" | "danger" | "neutral" {
  if (status === "ok") return "success";
  if (status === "limited" || status === "timeout") return "warning";
  if (status === "error") return "danger";
  return "neutral";
}

function buildPostDraftFromWebItem(item: WebSearchResultItem, query: string): PostItem {
  const hay = `${item.title} ${item.snippet} ${query}`;
  const year = hay.match(/(202[3-7])/)?.[1] || "2026";
  const isGuokao = /国考|国家公务员|税务总局|海关/.test(hay);
  const provMatch = hay.match(/(北京|上海|天津|重庆|江苏|浙江|广东|深圳|山东|河南|四川|湖北|湖南|安徽|江西|福建|河北|山西|辽宁|吉林|黑龙江|陕西|甘肃|云南|贵州|广西|海南|内蒙古|新疆|宁夏|青海|西藏)/);
  const deptMatch = hay.match(
    /(国家税务总局[^\s，,。；;、()（）]{2,16}|[^\s，,。；;、()（）]{2,10}(?:税务局|财政局|发改委|公安局|法院|检察院|人社局|海关|市场监管局|统计局))/
  );
  const cutoffMatch = hay.match(/(?:进面分(?:数线)?|最低(?:面试)?分数?)[^\d]{0,8}(\d{2,3}(?:\.\d)?)/);
  const ratioMatch = hay.match(/(?:报录比|竞争比)[^\d]{0,6}(\d{1,4}(?:\.\d)?)/);
  const codeMatch = hay.match(/\b(\d{8,14})\b/);
  const cutoff25 = cutoffMatch ? Math.min(180, Math.max(85, Number(cutoffMatch[1]))) : 132.5;
  const ratio = ratioMatch ? Math.max(1, Number(ratioMatch[1])) : 48.0;

  return {
    id: `web_post_${Date.now().toString(36)}`,
    examName: isGuokao ? `${year}国家公务员考试` : provMatch ? `${year}${provMatch[1]}省考` : `${year}公务员招录`,
    department: deptMatch?.[1] || item.title.replace(/[_|｜\-].*$/, "").slice(0, 24) || "联网检索招录机关",
    positionName: /一级(?:主任)?科员|行政执法员|综合管理/.exec(hay)?.[0] || "一级科员/综合管理岗",
    code: codeMatch?.[1] || `WEB${Date.now().toString().slice(-6)}`,
    city: provMatch?.[1] || "待补充城市",
    regionLevel: /中央|部委|国家税务总局/.test(hay)
      ? "中央/部委"
      : /省直|省厅/.test(hay)
      ? "省直"
      : /县|乡|镇|基层/.test(hay)
      ? "基层/县乡"
      : "市直",
    quota: 1,
    education: /硕士|研究生/.test(hay) ? "硕士及以上" : /大专|专科/.test(hay) ? "大专及以上" : "本科及以上",
    majors: /计算机|软件/.test(hay)
      ? ["计算机类", "软件工程"]
      : /法学|法律/.test(hay)
      ? ["法学类"]
      : /经济|财政|税务|会计|金融/.test(hay)
      ? ["经济学类", "财政学类", "会计学"]
      : ["不限专业（请以官方职位表为准）"],
    freshGradOnly: /仅限应届|限应届/.test(hay),
    politicalStatus: /中共党员/.test(hay) ? "中共党员" : "不限",
    minExpYears: /两年基层|2年基层/.test(hay) ? 2 : 0,
    applicantCount2025: Math.round(ratio),
    competitionRatio: ratio,
    interviewCutoff2025: cutoff25,
    interviewCutoff2024: Number((cutoff25 - 1.2).toFixed(1)),
    interviewCutoff2023: Number((cutoff25 - 2.0).toFixed(1)),
    notes: `[联网来源 ${item.domain}] ${item.snippet.slice(0, 110)} | ${item.url}`,
  };
}

export function LiveWebSearchPanel({
  defaultMode = "question",
  compact = false,
  initialQuery = "",
}: LiveWebSearchPanelProps) {
  const [mode, setMode] = useState<SearchMode>(defaultMode);
  const [query, setQuery] = useState(initialQuery);
  const [autoExtract, setAutoExtract] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchApiResponse | null>(null);
  const [showAllCompactWeb, setShowAllCompactWeb] = useState(false);
  const [expandedLocalId, setExpandedLocalId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importedBadges, setImportedBadges] = useState<Record<string, string>>({});
  const [importingPreviewId, setImportingPreviewId] = useState<string | null>(null);

  // Import Extraction Modal State
  const [importTarget, setImportTarget] = useState<WebSearchResultItem | null>(null);
  const [importMode, setImportMode] = useState<SearchMode>(defaultMode);
  const [extractingPage, setExtractingPage] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Modal Editable Form States — Question
  const [qImportTab, setQImportTab] = useState<"raw" | "form">("raw");
  const [qRawText, setQRawText] = useState("");
  const [qModule, setQModule] = useState<XingceModule>("ziliao");
  const [qSource, setQSource] = useState("");
  const [qStem, setQStem] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qAnswer, setQAnswer] = useState<OptionKey>("A");
  const [qExplanation, setQExplanation] = useState("");

  // Modal Editable Form States — Post
  const [postDraft, setPostDraft] = useState<PostItem | null>(null);
  const [postMajorsText, setPostMajorsText] = useState("");

  // Modal Editable Form States — Shenlun
  const [slTitle, setSlTitle] = useState("");
  const [slSource, setSlSource] = useState("");
  const [slType, setSlType] = useState<ShenlunCase["questionType"]>("gaikuo");
  const [slWordLimit, setSlWordLimit] = useState(300);
  const [slMaxScore, setSlMaxScore] = useState(20);
  const [slPrompt, setSlPrompt] = useState("");
  const [slMaterialText, setSlMaterialText] = useState("");
  const [slDemoDraft, setSlDemoDraft] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const autoRanRef = useRef(false);

  const runSearch = useCallback(
    async (nextQuery: string, nextMode: SearchMode, nextAutoExtract: boolean) => {
      const trimmed = nextQuery.trim();
      if (!trimmed) {
        setErrorMsg("请输入关键词后再发起实时联网检索");
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      setShowAllCompactWeb(false);

      try {
        const res = await fetch("/api/web-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: trimmed,
            mode: nextMode,
            autoExtract: nextAutoExtract,
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as SearchApiResponse;
        setResult(data);
        if (!data.ok && data.error) {
          setErrorMsg(data.error);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setErrorMsg(err instanceof Error ? err.message : "实时联网检索请求失败，请检查网络连接后重试");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialQuery.trim() && !autoRanRef.current) {
      autoRanRef.current = true;
      void runSearch(initialQuery, defaultMode, false);
    }
  }, [initialQuery, defaultMode, runSearch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && importTarget) {
        setImportTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [importTarget]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query, mode, autoExtract);
  };

  const handleHotChipClick = (chip: { label: string; mode: SearchMode }) => {
    setMode(chip.mode);
    setQuery(chip.label);
    void runSearch(chip.label, chip.mode, autoExtract);
  };

  const handleCopySnippet = async (item: WebSearchResultItem) => {
    const text = `${item.title}\n${item.snippet}\n来源：${item.url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      // Clipboard fallback ignored quietly
    }
  };

  // Open Structured Import Drawer pre-populated from a web search card
  const openImportDrawer = (item: WebSearchResultItem) => {
    const activeMode = result?.mode ?? mode;
    setImportTarget(item);
    setImportMode(activeMode);
    setExtractNotice(null);
    setImportSuccess(null);
    setImportError(null);

    if (activeMode === "post") {
      const draft = buildPostDraftFromWebItem(item, result?.query || query);
      setPostDraft(draft);
      setPostMajorsText(draft.majors.join("、"));
    } else if (activeMode === "shenlun") {
      const hay = `${item.title} ${item.snippet}`;
      const inferredType: ShenlunCase["questionType"] = /作文|论述/.test(hay)
        ? "zuowen"
        : /对策|建议/.test(hay)
        ? "duice"
        : /公文|倡议|讲话|通知|应用/.test(hay)
        ? "yingyong"
        : "gaikuo";
      setSlTitle(item.title.slice(0, 68));
      setSlSource(`${item.domain} · 联网检索真题`);
      setSlType(inferredType);
      setSlWordLimit(inferredType === "zuowen" ? 1000 : 300);
      setSlMaxScore(inferredType === "zuowen" ? 40 : 20);
      setSlPrompt(`结合给定资料，围绕「${item.title.slice(0, 36)}」完成作答。`);
      setSlMaterialText(`${item.snippet}\n\n（建议点击上方“抓取原文并智能提炼”或打开原网页复制完整给定资料粘贴至此处）`);
      setSlDemoDraft("");
    } else {
      // Question mode
      setQImportTab("raw");
      const hay = `${item.title} ${item.snippet} ${query}`;
      const inferredMod: XingceModule = /资料|比重|同比|增长率/.test(hay)
        ? "ziliao"
        : /政治|新质生产力|二十届/.test(hay)
        ? "zhengzhi"
        : /判断|图推|逻辑|削弱|类比/.test(hay)
        ? "panduan"
        : /数量|工程|行程|概率/.test(hay)
        ? "shuliang"
        : /常识|法律|行政法|科技/.test(hay)
        ? "changshi"
        : "yanyu";
      setQModule(inferredMod);
      setQSource(`${item.title.slice(0, 36)} (${item.domain})`);
      setQStem(item.snippet);
      setQOptA("");
      setQOptB("");
      setQOptC("");
      setQOptD("");
      setQAnswer("A");
      setQExplanation(`原文链接：${item.url}`);
      setQRawText(
        `【来源】${item.title}\n` +
          `1. ${item.snippet}\n` +
          `A. （请打开原文补充或点击上方“抓取原文并智能提炼”）\n` +
          `B. \n` +
          `C. \n` +
          `D. \n` +
          `答案：A\n` +
          `解析：来源 ${item.url}`
      );
    }
  };

  // Deep-fetch target page & extract structured draft inside modal
  const handleDeepExtractItem = async () => {
    if (!importTarget) return;
    setExtractingPage(true);
    setExtractNotice(null);
    setImportError(null);
    try {
      const res = await fetch("/api/web-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "extract_item",
          mode: importMode,
          query: result?.query || query,
          item: importTarget,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        pageFetched?: boolean;
        pageExcerpt?: string;
        extraction?: AiExtractionPayload;
      };

      const ext = data.extraction;
      if (importMode === "post" && ext?.posts?.[0]) {
        setPostDraft(ext.posts[0]);
        setPostMajorsText(ext.posts[0].majors.join("、"));
      } else if (importMode === "question") {
        if (ext?.questions?.[0]) {
          const q = ext.questions[0];
          setQImportTab("form");
          setQModule(q.module);
          setQSource(q.source);
          setQStem(q.stem);
          setQOptA(q.options[0]?.text || "");
          setQOptB(q.options[1]?.text || "");
          setQOptC(q.options[2]?.text || "");
          setQOptD(q.options[3]?.text || "");
          setQAnswer(q.answer);
          setQExplanation(q.analysis.fastSolve);
        } else if (data.pageExcerpt) {
          setQImportTab("raw");
          setQRawText(data.pageExcerpt);
        }
      } else if (importMode === "shenlun") {
        if (ext?.shenlunDrafts?.[0]) {
          const d = ext.shenlunDrafts[0];
          if (d.title) setSlTitle(d.title);
          if (d.source) setSlSource(d.source);
          if (d.questionType) setSlType(d.questionType);
          if (d.wordLimit) setSlWordLimit(d.wordLimit);
          if (d.maxScore) setSlMaxScore(d.maxScore);
          if (d.prompt) setSlPrompt(d.prompt);
          if (d.demoDraft) setSlDemoDraft(d.demoDraft);
        }
        if (data.pageExcerpt) {
          setSlMaterialText(data.pageExcerpt);
        }
      }

      setExtractNotice(
        `${data.pageFetched ? "已抓取原文正文 · " : ""}${ext?.message || "提取完成，请核对后点击下方确认入库。"}`
      );
    } catch {
      setExtractNotice("目标页面暂不支持直抓（可能需登录或动态渲染），你可以点击「打开原文」直接复制全文粘贴导入。");
    } finally {
      setExtractingPage(false);
    }
  };

  // Submit from modal directly into local SQLite via /api/import, /api/posts, or /api/web-search(import_shenlun)
  const handleConfirmModalImport = async () => {
    setImportBusy(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      if (importMode === "post") {
        if (!postDraft) {
          setImportError("职位信息未初始化");
          return;
        }
        const majors = postMajorsText
          .split(/[、，,;；/|]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const finalPost: PostItem = {
          ...postDraft,
          majors: majors.length > 0 ? majors : ["不限专业"],
        };
        const res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ posts: [finalPost] }),
        });
        const data = (await res.json()) as { ok?: boolean; importedCount?: number; error?: string };
        if (!res.ok || !data.ok) {
          setImportError(data.error || "导入本地职位库失败");
          return;
        }
        setImportSuccess(`已成功写入本地 SQLite 职位库（新增 ${data.importedCount ?? 1} 岗），现在可在「智能选岗罗盘」实时对标！`);
        if (importTarget) {
          setImportedBadges((prev) => ({ ...prev, [importTarget.id]: "已导入职位库" }));
        }
      } else if (importMode === "question") {
        let payload: Record<string, unknown>;
        if (qImportTab === "raw") {
          if (!qRawText.trim()) {
            setImportError("请先粘贴包含题干与 A/B/C/D 选项的题目文本");
            return;
          }
          payload = {
            format: "raw_text",
            content: qRawText.trim(),
            defaultModule: qModule,
            sourceLabel: qSource.trim() || "联网真题导入",
          };
        } else {
          if (!qStem.trim() || !qOptA.trim() || !qOptB.trim() || !qOptC.trim() || !qOptD.trim()) {
            setImportError("请完整填写题干与 A/B/C/D 四个选项");
            return;
          }
          payload = {
            format: "json",
            defaultModule: qModule,
            sourceLabel: qSource.trim() || "联网真题导入",
            content: JSON.stringify([
              {
                module: qModule,
                source: qSource.trim() || "联网真题导入",
                stem: qStem.trim(),
                options: [
                  { key: "A", text: qOptA.trim() },
                  { key: "B", text: qOptB.trim() },
                  { key: "C", text: qOptC.trim() },
                  { key: "D", text: qOptD.trim() },
                ],
                answer: qAnswer,
                explanation: qExplanation.trim() || undefined,
              },
            ]),
          };
        }

        const res = await fetch("/api/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          importedCount?: number;
          error?: string;
          warnings?: string[];
        };
        if (!res.ok || !data.ok) {
          setImportError(data.error || "导入本地题库失败，请检查是否包含完整 A/B/C/D 选项。");
          return;
        }
        setImportSuccess(
          `已成功导入 ${data.importedCount ?? 1} 道真题至本地 SQLite 题库！${
            data.warnings?.[0] ? `（提示：${data.warnings[0]}）` : ""
          }`
        );
        if (importTarget) {
          setImportedBadges((prev) => ({ ...prev, [importTarget.id]: "已导入题库" }));
        }
      } else {
        // Shenlun direct import
        if (!slTitle.trim() || !slPrompt.trim()) {
          setImportError("请填写申论真题标题与作答题干");
          return;
        }
        const res = await fetch("/api/web-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "import_shenlun",
            shenlunCase: {
              title: slTitle.trim(),
              source: slSource.trim() || "联网导入申论真题",
              questionType: slType,
              wordLimit: slWordLimit,
              maxScore: slMaxScore,
              prompt: slPrompt.trim(),
              materialText: slMaterialText.trim(),
              demoDraft: slDemoDraft.trim(),
            },
          }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setImportError(data.error || "导入本地申论库失败");
          return;
        }
        setImportSuccess("已成功保存至本地 SQLite 申论真题库，现在可前往「申论解剖台」开始精练与批改！");
        if (importTarget) {
          setImportedBadges((prev) => ({ ...prev, [importTarget.id]: "已导入申论库" }));
        }
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "入库请求异常，请重试");
    } finally {
      setImportBusy(false);
    }
  };

  // One-click import for AI auto-extracted structured preview items
  const handleQuickImportAiPost = async (post: PostItem) => {
    setImportingPreviewId(post.id);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ posts: [post] }),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (res.ok && data.ok) {
        setImportedBadges((prev) => ({ ...prev, [post.id]: "已入库" }));
      }
    } finally {
      setImportingPreviewId(null);
    }
  };

  const handleQuickImportAiQuestion = async (q: XingceQuestion) => {
    setImportingPreviewId(q.id);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: "json",
          content: JSON.stringify([q]),
          defaultModule: q.module,
          sourceLabel: q.source,
        }),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (res.ok && data.ok) {
        setImportedBadges((prev) => ({ ...prev, [q.id]: "已入库" }));
      }
    } finally {
      setImportingPreviewId(null);
    }
  };

  const activeMeta = MODE_META[mode];
  const visibleWebResults = useMemo(() => {
    if (!result?.webResults) return [];
    if (compact && !showAllCompactWeb) return result.webResults.slice(0, 5);
    return result.webResults;
  }, [result, compact, showAllCompactWeb]);

  const visibleLocalMatches = useMemo(() => {
    if (!result?.localMatches) return [];
    return compact ? result.localMatches.slice(0, 4) : result.localMatches;
  }, [result, compact]);

  const highlightTokens = result?.tokens ?? [];

  return (
    <div className={cn("space-y-5", compact && "space-y-4")}>
      {/* ==================== Search Command Card ==================== */}
      <Card className={cn(compact ? "p-4 sm:p-5" : "p-5 sm:p-6")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher Capsules */}
          <div
            className="grid w-full grid-cols-3 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 sm:inline-flex sm:w-auto sm:gap-1.5"
            role="tablist"
            aria-label="联网检索模式"
          >
            {(["question", "shenlun", "post"] as SearchMode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m)}
                  className={cn(
                    "min-h-[38px] flex-1 rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-all sm:flex-none sm:px-3.5 sm:text-[13px]",
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {MODE_META[m].label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* AI Auto-Extract Toggle */}
            <label
              className={cn(
                "inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                autoExtract
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              )}
              title="开启后将自动把联网检索结果提炼为标准题目/岗位预览卡片，支持一键入库"
            >
              <input
                type="checkbox"
                checked={autoExtract}
                onChange={(e) => setAutoExtract(e.target.checked)}
                className="size-3.5"
              />
              <Sparkles className="size-3.5" />
              <span>AI 结构化提炼</span>
            </label>

            {compact && (
              <Link
                href={`/search?mode=${mode}${query.trim() ? `&q=${encodeURIComponent(query.trim())}` : ""}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                全屏搜索台
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Search Input Bar */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={activeMeta.placeholder}
              aria-label="实时联网搜题与查岗关键词"
              className="w-full py-2.5 pr-16 pl-10 text-sm"
            />
            <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="清空输入"
                  className="flex size-9 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <X className="size-4" />
                </button>
              )}
              <Kbd className="hidden sm:inline-flex">Enter</Kbd>
            </div>
          </div>

          <Button
            type="submit"
            loading={loading}
            size={compact ? "md" : "lg"}
            className="shrink-0 sm:min-w-[144px]"
          >
            {!loading && <Globe className="size-4" />}
            {loading ? "多源并发检索中…" : "全网实时检索"}
          </Button>
        </form>

        {/* Hot Shortcut Chips & Query Enhancement Hint */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">热门速查：</span>
          {HOT_CHIPS.slice(0, compact ? 4 : 6).map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleHotChipClick(chip)}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]",
                query === chip.label &&
                  "border-[var(--accent-primary)] bg-[var(--accent-soft)] font-medium text-[var(--accent-primary)]"
              )}
            >
              <span>{MODE_META[chip.mode].emoji}</span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Radio className="size-3 text-[var(--success)]" />
            零 API Key 直连公网多源（360实时 + Bing CN + DuckDuckGo + GitHub开源）× 本地 SQLite 双擎同步
          </span>
          <span>{activeMeta.enhanceHint}</span>
        </div>

        {/* Live Engine Status Bar */}
        {result && (
          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="primary">
                  <Clock className="size-3" />
                  总耗时 {result.totalDurationMs ?? 0}ms
                </Badge>
                <Badge tone="success">
                  <Globe className="size-3" />
                  全网实时 {result.webResults.length} 条
                </Badge>
                <Badge tone="neutral">
                  <Database className="size-3" />
                  本地秒查 {result.localTotalMatched ?? result.localMatches.length} 条
                  {typeof result.localBankTotal === "number" && result.localBankTotal > 0
                    ? ` / 库容 ${result.localBankTotal.toLocaleString()}`
                    : ""}
                </Badge>
              </div>
              {result.enhancedQuery && (
                <span className="truncate text-[11px] text-[var(--text-muted)]" title={result.enhancedQuery}>
                  增强检索词：<code className="font-mono text-[var(--text-secondary)]">{result.enhancedQuery}</code>
                </span>
              )}
            </div>

            {result.engineStatus.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                {result.engineStatus.map((eng) => (
                  <span
                    key={eng.engine}
                    title={eng.message || eng.label}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
                  >
                    <Badge tone={engineBadgeTone(eng.status)} className="px-1.5 py-0 text-[10px]">
                      {eng.status === "ok"
                        ? "正常"
                        : eng.status === "limited"
                        ? "限流降级"
                        : eng.status === "timeout"
                        ? "超时跳过"
                        : eng.status === "empty"
                        ? "0命中"
                        : "异常降级"}
                    </Badge>
                    <span className="font-medium text-[var(--text-primary)]">{eng.label}</span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {eng.count}条 · {eng.durationMs}ms
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--warning)]">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </Card>

      {/* ==================== AI / Rule Structured Preview Cards ==================== */}
      {result?.aiExtraction?.attempted && (
        <Card className="border-[var(--accent-primary)]/30 bg-[var(--accent-soft)]/35 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wand2 className="size-4 text-[var(--accent-primary)]" />
              <h3 className="text-sm font-semibold">
                {result.aiExtraction.usedAi ? "AI 智能结构化提炼预览" : "本地规则预提炼预览"}
              </h3>
              <Badge tone={result.aiExtraction.usedAi ? "primary" : "neutral"}>
                {result.aiExtraction.usedAi ? "BYOK AI 驱动" : "零Key本地规则"}
              </Badge>
            </div>
            {!result.aiConfigured && (
              <Link
                href="/settings"
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                配置 BYOK AI Key 解锁深度结构化 →
              </Link>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{result.aiExtraction.message}</p>

          {/* Extracted Posts Preview */}
          {result.aiExtraction.posts && result.aiExtraction.posts.length > 0 && (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {result.aiExtraction.posts.map((post) => {
                const imported = importedBadges[post.id];
                return (
                  <div
                    key={post.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="primary">{post.examName}</Badge>
                          <Badge tone="neutral">{post.city}</Badge>
                          <Badge tone="neutral">{post.regionLevel}</Badge>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold">
                          {post.department} · {post.positionName}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-base font-bold text-[var(--accent-primary)]">
                          {post.interviewCutoff2025}分
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          竞争比 {post.competitionRatio}:1
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">{post.notes}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {post.education} · 专业：{post.majors.slice(0, 2).join("/")}
                      </span>
                      {imported ? (
                        <Badge tone="success">
                          <CheckCircle2 className="size-3" />
                          {imported}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          loading={importingPreviewId === post.id}
                          onClick={() => void handleQuickImportAiPost(post)}
                        >
                          <Download className="size-3.5" />
                          一键导入职位库
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Extracted Questions Preview */}
          {result.aiExtraction.questions && result.aiExtraction.questions.length > 0 && (
            <div className="mt-3 space-y-3">
              {result.aiExtraction.questions.map((q) => {
                const imported = importedBadges[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="primary">{XINGCE_MODULE_META[q.module].label}</Badge>
                        <Badge tone="neutral">{q.subType}</Badge>
                        <Badge tone="success">参考答案：{q.answer}</Badge>
                      </div>
                      {imported ? (
                        <Badge tone="success">
                          <CheckCircle2 className="size-3" />
                          {imported}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          loading={importingPreviewId === q.id}
                          onClick={() => void handleQuickImportAiQuestion(q)}
                        >
                          <Download className="size-3.5" />
                          一键导入题库
                        </Button>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">{q.stem}</p>
                    <div className="mt-2 grid gap-1.5 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
                      {q.options.map((opt) => (
                        <div
                          key={opt.key}
                          className={cn(
                            "rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5",
                            opt.key === q.answer && "border-[var(--success)]/40 bg-[var(--success)]/10 font-medium"
                          )}
                        >
                          <span className="mr-1.5 font-mono font-semibold">{opt.key}.</span>
                          {opt.text}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* ==================== Initial Idle Welcome (Non-Compact) ==================== */}
      {!result && !loading && !compact && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[var(--accent-primary)]">
              <Globe className="size-5" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">零 Key 实时全网联网</h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
              并发直连 360 中文实时引擎、Bing CN、DuckDuckGo 与 GitHub 开源考公仓库，自动构造高命中考公检索词，无需任何第三方搜索 API Key。
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[var(--accent-primary)]">
              <Database className="size-5" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">本地 SQLite 双擎对照</h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
              同步毫秒级检索本地 SQLite 超大题库、职位表与申论真题库，与实时全网结果同屏对照，已入库内容直接开刷、缺失内容实时外延。
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[var(--accent-primary)]">
              <Download className="size-5" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">一键提取入本地 SQLite</h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
              任意全网搜索结果卡片均支持「提取文本一键导入」，自动联动题库导入引擎与智能选岗罗盘，搜到即入库、入库即刷题/对标。
            </p>
          </Card>
        </div>
      )}

      {/* ==================== Loading Skeleton ==================== */}
      {loading && !result && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--accent-primary)]">
              <LoaderCircle className="size-4 animate-spin" />
              正在并行抓取 360 实时 / Bing CN / DuckDuckGo / GitHub 开源仓与本地 SQLite…
            </div>
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="animate-pulse space-y-2 rounded-xl border border-[var(--border-subtle)] p-4"
              >
                <div className="h-4 w-2/3 rounded bg-[var(--bg-elevated)]" />
                <div className="h-3 w-full rounded bg-[var(--bg-elevated)]" />
                <div className="h-3 w-4/5 rounded bg-[var(--bg-elevated)]" />
              </div>
            ))}
          </Card>
          <Card className="space-y-3 lg:col-span-5">
            <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--bg-elevated)]" />
            <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
            <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
          </Card>
        </div>
      )}

      {/* ==================== Dual-Engine Main Results Grid ==================== */}
      {result && (
        <div className={cn("grid gap-5", compact ? "lg:grid-cols-12" : "lg:grid-cols-12")}>
          {/* LEFT: Live Web Search Results */}
          <div className={cn("space-y-3.5", compact ? "lg:col-span-7" : "lg:col-span-7 xl:col-span-8")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="size-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold tracking-tight">
                  全网实时联网命中
                </h3>
                <Badge tone="primary">{result.webResults.length} 条</Badge>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                按权威度与考公相关度实时去重排序
              </span>
            </div>

            {visibleWebResults.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Globe className="size-5" />}
                  title="公网引擎本次返回条目较少"
                  description="可能是当前网络环境或上游搜索引擎限流所致。你可直接使用右侧「权威官方直达通道」精确检索，或稍后精简关键词重试。"
                />
              </Card>
            ) : (
              <div className="space-y-3">
                {visibleWebResults.map((item) => {
                  const importedTag = importedBadges[item.id];
                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "transition-colors hover:border-[var(--border-strong)]",
                        compact ? "p-4" : "p-4 sm:p-5"
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {item.isOfficial && (
                          <Badge tone="success">
                            <ShieldCheck className="size-3" />
                            权威/开源源
                          </Badge>
                        )}
                        <Badge tone="neutral" className="font-mono">
                          {item.domain}
                        </Badge>
                        <Badge tone="primary">{item.engineLabel}</Badge>
                        {item.publishedHint && (
                          <span className="text-[var(--text-muted)]">{item.publishedHint}</span>
                        )}
                        {importedTag && (
                          <Badge tone="success" className="ml-auto">
                            <CheckCircle2 className="size-3" />
                            {importedTag}
                          </Badge>
                        )}
                      </div>

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group mt-2 inline-flex items-start gap-1.5 text-[15px] font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <span>
                          <HighlightText text={item.title} tokens={highlightTokens} />
                        </span>
                        <ExternalLink className="mt-1 size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                      </a>

                      <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)] sm:text-[13px]">
                        <HighlightText text={item.snippet} tokens={highlightTokens} />
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => openImportDrawer(item)}
                        >
                          <Download className="size-3.5" />
                          📋 {MODE_META[result.mode].importBtnLabel}
                        </Button>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ui-button"
                          data-variant="secondary"
                          data-size="sm"
                        >
                          <ExternalLink className="size-3.5" />
                          打开原文
                        </a>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleCopySnippet(item)}
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="size-3.5 text-[var(--success)]" />
                              已复制
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="size-3.5" />
                              复制摘要
                            </>
                          )}
                        </Button>
                      </div>
                    </Card>
                  );
                })}

                {compact && result.webResults.length > 5 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => setShowAllCompactWeb((v) => !v)}
                  >
                    {showAllCompactWeb ? (
                      <>
                        <ChevronUp className="size-4" />
                        收起部分联网结果
                      </>
                    ) : (
                      <>
                        <ChevronDown className="size-4" />
                        展开全部 {result.webResults.length} 条全网实时结果
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Local SQLite Instant Hits + Official Portals */}
          <div className={cn("space-y-4", compact ? "lg:col-span-5" : "lg:col-span-5 xl:col-span-4")}>
            {/* Local SQLite Mega-Bank Panel */}
            <Card className={cn(compact ? "p-4" : "p-4 sm:p-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="size-4 text-[var(--accent-primary)]" />
                  <h3 className="text-sm font-semibold">本地秒查命中</h3>
                  <Badge tone="success">
                    {result.localTotalMatched ?? result.localMatches.length} 条
                  </Badge>
                </div>
                <Link
                  href={MODE_META[result.mode].localLinkHref}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  {MODE_META[result.mode].localLinkLabel}
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>

              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                本地 SQLite 库容{" "}
                <strong className="font-mono text-[var(--text-secondary)]">
                  {(result.localBankTotal ?? 0).toLocaleString()}
                </strong>{" "}
                条，已入库记录零延迟即时召回。
              </p>

              {visibleLocalMatches.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-center">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    本地 SQLite 暂未收录该精确关键词
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    可直接从左侧实时联网结果中一键提取并导入本地库！
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {visibleLocalMatches.map((m) => {
                    const isExpanded = expandedLocalId === m.id;
                    if (m.kind === "question") {
                      return (
                        <LocalQuestionCard
                          key={m.id}
                          item={m}
                          tokens={highlightTokens}
                          expanded={isExpanded}
                          onToggle={() => setExpandedLocalId(isExpanded ? null : m.id)}
                        />
                      );
                    }
                    if (m.kind === "post") {
                      return (
                        <LocalPostCard
                          key={m.id}
                          item={m}
                          tokens={highlightTokens}
                        />
                      );
                    }
                    return (
                      <LocalShenlunCard
                        key={m.id}
                        item={m}
                        tokens={highlightTokens}
                      />
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Official Portals & Open-Source Direct Links */}
            <Card className={cn(compact ? "p-4" : "p-4 sm:p-5")}>
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold">权威官网与开源真题直达</h3>
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                根据关键词自动匹配对应省份人事考试网、国家公务员局与 GitHub 开源仓。
              </p>

              <div className="mt-3 space-y-2">
                {result.officialPortals.map((portal) => (
                  <a
                    key={portal.id}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "group block rounded-xl border p-3 transition-colors",
                      portal.highlighted
                        ? "border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/55 hover:border-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                        {portal.title}
                      </span>
                      <Badge tone={portal.highlighted ? "primary" : "neutral"} className="shrink-0">
                        {portal.tag}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {portal.subtitle}
                    </p>
                  </a>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== Extract & One-Click SQLite Import Modal ==================== */}
      {importTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="提取联网结果并导入本地 SQLite"
          onClick={(e) => {
            if (e.target === e.currentTarget) setImportTarget(null);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">{MODE_META[importMode].shortLabel} · 入库工作台</Badge>
                  <Badge tone="neutral" className="font-mono">
                    {importTarget.domain}
                  </Badge>
                </div>
                <h3 className="mt-1.5 truncate text-base font-semibold">{importTarget.title}</h3>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="关闭弹窗"
                onClick={() => setImportTarget(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Quick Toolbar: Open Original + Deep Fetch Extract */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs text-[var(--text-secondary)]">
                  支持直抓原文正文或打开原网页复制粘贴，确认后直接写入本地 SQLite。
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={extractingPage}
                    onClick={() => void handleDeepExtractItem()}
                  >
                    <Wand2 className="size-3.5" />
                    抓取原文并智能提炼
                  </Button>
                  <a
                    href={importTarget.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ui-button"
                    data-variant="ghost"
                    data-size="sm"
                  >
                    <ExternalLink className="size-3.5" />
                    新窗口看原文
                  </a>
                </div>
              </div>

              {extractNotice && (
                <div className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent-primary)]">
                  {extractNotice}
                </div>
              )}

              {/* Mode-Specific Editable Form */}
              {importMode === "question" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setQImportTab("raw")}
                        className={cn(
                          "rounded-md px-3 py-1 font-medium",
                          qImportTab === "raw"
                            ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                            : "text-[var(--text-secondary)]"
                        )}
                      >
                        自由文本/批量粘贴（推荐）
                      </button>
                      <button
                        type="button"
                        onClick={() => setQImportTab("form")}
                        className={cn(
                          "rounded-md px-3 py-1 font-medium",
                          qImportTab === "form"
                            ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                            : "text-[var(--text-secondary)]"
                        )}
                      >
                        单题结构化表单
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[var(--text-muted)]">所属模块：</span>
                      <select
                        value={qModule}
                        onChange={(e) => setQModule(e.target.value as XingceModule)}
                        className="py-1.5 text-xs"
                      >
                        {(Object.keys(XINGCE_MODULE_META) as XingceModule[]).map((m) => (
                          <option key={m} value={m}>
                            {XINGCE_MODULE_META[m].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      真题来源标注
                    </label>
                    <input
                      type="text"
                      value={qSource}
                      onChange={(e) => setQSource(e.target.value)}
                      className="w-full text-xs"
                      placeholder="如：2026江苏省考行测真题"
                    />
                  </div>

                  {qImportTab === "raw" ? (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        粘贴完整题目文本（支持单题或多题，含 A/B/C/D 选项与“答案：X”，直连 `/api/import` 智能拆题）
                      </label>
                      <textarea
                        rows={9}
                        value={qRawText}
                        onChange={(e) => setQRawText(e.target.value)}
                        className="w-full font-mono text-xs leading-relaxed"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                          题干
                        </label>
                        <textarea
                          rows={3}
                          value={qStem}
                          onChange={(e) => setQStem(e.target.value)}
                          className="w-full text-xs"
                        />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {[
                          ["A", qOptA, setQOptA],
                          ["B", qOptB, setQOptB],
                          ["C", qOptC, setQOptC],
                          ["D", qOptD, setQOptD],
                        ].map(([k, val, setter]) => (
                          <div key={k as string}>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                              选项 {k as string}
                            </label>
                            <input
                              type="text"
                              value={val as string}
                              onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                              className="w-full text-xs"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            正确答案
                          </label>
                          <select
                            value={qAnswer}
                            onChange={(e) => setQAnswer(e.target.value as OptionKey)}
                            className="w-full text-xs"
                          >
                            {(["A", "B", "C", "D"] as OptionKey[]).map((k) => (
                              <option key={k} value={k}>
                                选项 {k}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            参考解析（可选）
                          </label>
                          <input
                            type="text"
                            value={qExplanation}
                            onChange={(e) => setQExplanation(e.target.value)}
                            className="w-full text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {importMode === "post" && postDraft && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      考试名称
                    </label>
                    <input
                      type="text"
                      value={postDraft.examName}
                      onChange={(e) => setPostDraft({ ...postDraft, examName: e.target.value })}
                      className="w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      职位代码
                    </label>
                    <input
                      type="text"
                      value={postDraft.code}
                      onChange={(e) => setPostDraft({ ...postDraft, code: e.target.value })}
                      className="w-full font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      招录机关
                    </label>
                    <input
                      type="text"
                      value={postDraft.department}
                      onChange={(e) => setPostDraft({ ...postDraft, department: e.target.value })}
                      className="w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      职位名称
                    </label>
                    <input
                      type="text"
                      value={postDraft.positionName}
                      onChange={(e) => setPostDraft({ ...postDraft, positionName: e.target.value })}
                      className="w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      工作地点 / 城市
                    </label>
                    <input
                      type="text"
                      value={postDraft.city}
                      onChange={(e) => setPostDraft({ ...postDraft, city: e.target.value })}
                      className="w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      机构层级 & 学历
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={postDraft.regionLevel}
                        onChange={(e) =>
                          setPostDraft({
                            ...postDraft,
                            regionLevel: e.target.value as PostItem["regionLevel"],
                          })
                        }
                        className="w-full text-xs"
                      >
                        <option value="中央/部委">中央/部委</option>
                        <option value="省直">省直</option>
                        <option value="市直">市直</option>
                        <option value="基层/县乡">基层/县乡</option>
                      </select>
                      <select
                        value={postDraft.education}
                        onChange={(e) =>
                          setPostDraft({
                            ...postDraft,
                            education: e.target.value as PostItem["education"],
                          })
                        }
                        className="w-full text-xs"
                      >
                        <option value="本科及以上">本科及以上</option>
                        <option value="硕士及以上">硕士及以上</option>
                        <option value="大专及以上">大专及以上</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      2025/最新进面分（双科总分）
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={postDraft.interviewCutoff2025}
                      onChange={(e) =>
                        setPostDraft({
                          ...postDraft,
                          interviewCutoff2025: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        招录人数
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={postDraft.quota}
                        onChange={(e) =>
                          setPostDraft({
                            ...postDraft,
                            quota: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        报录比 (:1)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={postDraft.competitionRatio}
                        onChange={(e) =>
                          setPostDraft({
                            ...postDraft,
                            competitionRatio: Number(e.target.value) || 1,
                          })
                        }
                        className="w-full font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      专业要求（顿号/逗号分隔）
                    </label>
                    <input
                      type="text"
                      value={postMajorsText}
                      onChange={(e) => setPostMajorsText(e.target.value)}
                      className="w-full text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      备注与原文溯源
                    </label>
                    <textarea
                      rows={2}
                      value={postDraft.notes}
                      onChange={(e) => setPostDraft({ ...postDraft, notes: e.target.value })}
                      className="w-full text-xs"
                    />
                  </div>
                </div>
              )}

              {importMode === "shenlun" && (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        申论真题标题
                      </label>
                      <input
                        type="text"
                        value={slTitle}
                        onChange={(e) => setSlTitle(e.target.value)}
                        className="w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        试卷来源
                      </label>
                      <input
                        type="text"
                        value={slSource}
                        onChange={(e) => setSlSource(e.target.value)}
                        className="w-full text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        题型分类
                      </label>
                      <select
                        value={slType}
                        onChange={(e) => setSlType(e.target.value as ShenlunCase["questionType"])}
                        className="w-full text-xs"
                      >
                        <option value="gaikuo">归纳概括</option>
                        <option value="duice">提出对策</option>
                        <option value="yingyong">贯彻执行</option>
                        <option value="zuowen">申发论述</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        字数上限
                      </label>
                      <input
                        type="number"
                        value={slWordLimit}
                        onChange={(e) => setSlWordLimit(Number(e.target.value) || 300)}
                        className="w-full font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        题目满分
                      </label>
                      <input
                        type="number"
                        value={slMaxScore}
                        onChange={(e) => setSlMaxScore(Number(e.target.value) || 20)}
                        className="w-full font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      作答题干
                    </label>
                    <textarea
                      rows={2}
                      value={slPrompt}
                      onChange={(e) => setSlPrompt(e.target.value)}
                      className="w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      给定资料正文（每段换行）
                    </label>
                    <textarea
                      rows={5}
                      value={slMaterialText}
                      onChange={(e) => setSlMaterialText(e.target.value)}
                      className="w-full text-xs leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {importError && (
                <div className="flex items-center gap-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--success)]/35 bg-[var(--success)]/10 px-3.5 py-2.5 text-xs text-[var(--success)]">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <CheckCircle2 className="size-4 shrink-0" />
                    {importSuccess}
                  </span>
                  <Link
                    href={MODE_META[importMode].localLinkHref}
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    {MODE_META[importMode].localLinkLabel}
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3.5">
              <span className="text-[11px] text-[var(--text-muted)]">
                入库通道：
                <code className="font-mono">
                  {importMode === "post"
                    ? "POST /api/posts"
                    : importMode === "question"
                    ? "POST /api/import"
                    : "SQLite custom_shenlun_cases"}
                </code>
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => setImportTarget(null)}>
                  关闭
                </Button>
                <Button size="sm" loading={importBusy} onClick={() => void handleConfirmModalImport()}>
                  <Download className="size-3.5" />
                  确认导入本地 SQLite
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Sub-Cards for Local SQLite Instant Matches
// ============================================================================
function LocalQuestionCard({
  item,
  tokens,
  expanded,
  onToggle,
}: {
  item: LocalQuestionHit;
  tokens: string[];
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="primary">{item.moduleLabel}</Badge>
          <Badge tone="neutral">{item.subType}</Badge>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">难度 {item.difficulty}/5</span>
      </div>

      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--text-primary)]">
        <HighlightText text={item.stem} tokens={tokens} />
      </p>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="truncate">{item.source}</span>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
        >
          {expanded ? "收起选项" : "展开答案与起手式"}
          {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
          <div className="space-y-1">
            {item.options.map((opt) => (
              <div
                key={opt.key}
                className={cn(
                  "rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1",
                  opt.key === item.answer && "border-[var(--success)]/50 bg-[var(--success)]/10 font-medium"
                )}
              >
                <span className="mr-1.5 font-mono font-semibold">{opt.key}.</span>
                {opt.text}
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-[var(--accent-soft)]/60 p-2 text-[11px] text-[var(--text-primary)]">
            <strong className="text-[var(--accent-primary)]">答案 {item.answer} · 5秒起手式：</strong>
            {item.trigger5s || "点击进入行测思维链查看三层完整解析"}
          </div>
          <Link
            href={`/xingce?questionId=${encodeURIComponent(item.id)}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
          >
            <BookOpenCheck className="size-3.5" />
            去行测思维链实战刷题
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      )}
    </div>
  );
}

function LocalPostCard({ item, tokens }: { item: LocalPostHit; tokens: string[] }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1">
            <Badge tone="primary">{item.examName}</Badge>
            <Badge tone="neutral">{item.regionLevel}</Badge>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <HighlightText text={`${item.department} · ${item.positionName}`} tokens={tokens} />
          </p>
        </div>
        <div className="shrink-0 text-right font-mono">
          <div className="text-sm font-bold text-[var(--accent-primary)]">
            {item.interviewCutoff2025}分
          </div>
          <div className="text-[10px] text-[var(--text-muted)]">
            {item.competitionRatio}:1
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3 text-[var(--text-muted)]" />
          {item.city}
        </span>
        <span>招 {item.quota} 人</span>
        <span>{item.education}</span>
        {item.freshGradOnly && <Badge tone="warning">限应届</Badge>}
      </div>

      <p className="mt-1.5 truncate text-[11px] text-[var(--text-muted)]">
        专业：{item.majors.join(" / ")} · 代码 {item.code}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px]">
        <span className="font-mono text-[var(--text-muted)]">
          近3年：{item.interviewCutoff2023} → {item.interviewCutoff2024} → {item.interviewCutoff2025}
        </span>
        <Link
          href="/posts"
          className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
        >
          <Target className="size-3" />
          选岗对标
        </Link>
      </div>
    </div>
  );
}

function LocalShenlunCard({ item, tokens }: { item: LocalShenlunHit; tokens: string[] }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <Badge tone="primary">{item.questionTypeLabel}</Badge>
          <Badge tone="neutral">{item.wordLimit}字</Badge>
          <Badge tone="neutral">{item.maxScore}分</Badge>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">{item.rubricCount} 个踩分点</span>
      </div>
      <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
        <HighlightText text={item.title} tokens={tokens} />
      </p>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
        <HighlightText text={item.prompt} tokens={tokens} />
      </p>
      <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px]">
        <span className="truncate text-[var(--text-muted)]">{item.source}</span>
        <Link
          href={`/shenlun?caseId=${encodeURIComponent(item.id)}`}
          className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
        >
          <FileText className="size-3" />
          去解剖精练
        </Link>
      </div>
    </div>
  );
}

export default LiveWebSearchPanel;
