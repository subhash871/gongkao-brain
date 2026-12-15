"use client";
import { ExamImages, OfficialAnalysis } from "@/components/ui/ExamContent";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Crosshair,
  Dices,
  FastForward,
  Flame,
  Globe,
  HelpCircle,
  Keyboard,
  Layers,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Send,
  ShieldAlert,
  Sparkles,
  Tag,
  Target,
  X,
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
  MobileSheet,
  useMobileLayout,
} from "@/components/ui/primitives";
import { LiveWebSearchPanel } from "@/components/search/LiveWebSearchPanel";
import { KnowledgeStarChips } from "@/components/ui/KnowledgeStarChips";
import type {
  QuestionBankFacets,
  QuestionQueueMeta,
} from "@/lib/question-bank";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { cn, formatSeconds } from "@/lib/utils";
import {
  ROOT_CAUSE_META,
  XINGCE_MODULE_META,
  type AttemptRecord,
  type ConfidenceLevel,
  type OptionKey,
  type RootCauseTag,
  type XingceModule,
  type XingceQuestion,
} from "@/types/domain";

const MODULE_ORDER: XingceModule[] = [
  "zhengzhi",
  "changshi",
  "yanyu",
  "shuliang",
  "panduan",
  "ziliao",
];

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

const ROOT_CAUSE_KEYS = Object.keys(ROOT_CAUSE_META) as RootCauseTag[];

type SourceFilter = "all" | "2026" | "2025" | "github" | "builtin" | "mock";

const SOURCE_FILTER_OPTIONS: { key: SourceFilter; label: string }[] = [
  { key: "all", label: "全部题源" },
  { key: "2026", label: "2026真题" },
  { key: "2025", label: "2025真题" },
  { key: "github", label: "GitHub开源" },
  { key: "builtin", label: "精编母题" },
  { key: "mock", label: "模拟预测" },
];

const SERVER_PAGE_SIZE = 40;
const SPRINT_PAPER_SIZE = 15;

function sanitizeQuestion(raw: unknown): XingceQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<XingceQuestion>;
  if (typeof obj.id !== "string" || !obj.id.trim()) return null;
  if (!obj.module || !MODULE_ORDER.includes(obj.module)) return null;
  if (typeof obj.stem !== "string" || !obj.stem.trim()) return null;

  const rawOptions = Array.isArray(obj.options) ? obj.options : [];
  if (rawOptions.length === 0) return null;

  const answer: OptionKey =
    obj.answer === "A" || obj.answer === "B" || obj.answer === "C" || obj.answer === "D"
      ? obj.answer
      : "A";

  const rawAnalysis = (obj.analysis && typeof obj.analysis === "object"
    ? obj.analysis
    : {}) as Partial<XingceQuestion["analysis"]>;
  const rawTraps =
    rawAnalysis.traps && typeof rawAnalysis.traps === "object"
      ? rawAnalysis.traps
      : ({} as Partial<Record<OptionKey, string>>);

  const traps: Record<OptionKey, string> = {
    A: typeof rawTraps.A === "string" ? rawTraps.A : "暂无该项解析",
    B: typeof rawTraps.B === "string" ? rawTraps.B : "暂无该项解析",
    C: typeof rawTraps.C === "string" ? rawTraps.C : "暂无该项解析",
    D: typeof rawTraps.D === "string" ? rawTraps.D : "暂无该项解析",
  };

  const diffNum = Number(obj.difficulty);
  const difficulty: 1 | 2 | 3 | 4 | 5 =
    diffNum >= 1 && diffNum <= 5 ? (Math.round(diffNum) as 1 | 2 | 3 | 4 | 5) : 3;
  const stdTimeNum = Number(obj.standardTimeSec);

  return {
    id: obj.id.trim(),
    module: obj.module,
    subType: typeof obj.subType === "string" && obj.subType.trim() ? obj.subType.trim() : "综合题型",
    source: typeof obj.source === "string" && obj.source.trim() ? obj.source.trim() : "行测真题库",
    difficulty,
    standardTimeSec: Number.isFinite(stdTimeNum) && stdTimeNum > 0 ? Math.round(stdTimeNum) : 60,
    material: typeof obj.material === "string" ? obj.material : undefined,
    materialTable: obj.materialTable,
    materialImages: obj.materialImages,
    stemImages: obj.stemImages,
    officialAnalysis: obj.officialAnalysis,
    questionNo: obj.questionNo,
    stem: obj.stem,
    svgGraphic: typeof obj.svgGraphic === "string" ? obj.svgGraphic : undefined,
    options: rawOptions,
    answer,
    analysis: {
      trigger5s:
        typeof rawAnalysis.trigger5s === "string" && rawAnalysis.trigger5s.trim()
          ? rawAnalysis.trigger5s
          : "先锁定题干设问词与核心特征，排除明显越界干扰项。",
      triggerKeywords: Array.isArray(rawAnalysis.triggerKeywords)
        ? rawAnalysis.triggerKeywords.map(String).filter(Boolean)
        : [],
      fastSolve:
        typeof rawAnalysis.fastSolve === "string" && rawAnalysis.fastSolve.trim()
          ? rawAnalysis.fastSolve
          : `结合题干逻辑直接锁定唯一正解 ${answer}。`,
      fastFormula:
        typeof rawAnalysis.fastFormula === "string" ? rawAnalysis.fastFormula : undefined,
      traps,
    },
    isCustom: Boolean(obj.isCustom),
  };
}

const CONFIDENCE_OPTIONS: {
  value: Exclude<ConfidenceLevel, "skip">;
  label: string;
  desc: string;
  hotkey: string;
  tone: "success" | "warning" | "danger";
}[] = [
  {
    value: "sure",
    label: "稳拿",
    desc: "路径清晰确信",
    hotkey: "Q",
    tone: "success",
  },
  {
    value: "hesitant",
    label: "二选一纠结",
    desc: "入队 FSRS 巩固",
    hotkey: "W",
    tone: "warning",
  },
  {
    value: "guess",
    label: "纯蒙",
    desc: "戳破伪掌握",
    hotkey: "E",
    tone: "danger",
  },
];

type CoachMode = "socratic" | "direct";

interface CoachMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: CoachMode;
  usedAi?: boolean;
  suggestedFollowUps?: string[];
}

interface SubmittedResult {
  attempt: AttemptRecord;
  fsrsEnrolled: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedText(
  text: string,
  keywords: string[],
  highlightActive: boolean
) {
  if (!highlightActive || keywords.length === 0) {
    return text;
  }
  const cleanKeywords = Array.from(
    new Set(keywords.map((k) => k.trim()).filter((k) => k.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (cleanKeywords.length === 0) return text;

  const pattern = new RegExp(`(${cleanKeywords.map(escapeRegExp).join("|")})`, "g");
  const parts = text.split(pattern);
  const keywordSet = new Set(cleanKeywords);

  return parts.map((part, idx) =>
    keywordSet.has(part) ? (
      <mark
        key={`${part}-${idx}`}
        className="rounded px-1 py-0.5 font-semibold"
        style={{
          background: "var(--accent-soft)",
          color: "var(--accent-primary)",
        }}
      >
        {part}
      </mark>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

function computeFlipOutcome(
  flipCount: number,
  firstSelected: OptionKey | null,
  selected: OptionKey | "SKIP",
  answer: OptionKey,
  isSkipped: boolean
): AttemptRecord["flipOutcome"] {
  if (isSkipped || flipCount <= 0 || !firstSelected || selected === "SKIP") {
    return "none";
  }
  if (firstSelected === selected) return "none";
  const firstRight = firstSelected === answer;
  const finalRight = selected === answer;
  if (firstRight && !finalRight) return "right_to_wrong";
  if (!firstRight && finalRight) return "wrong_to_right";
  return "wrong_to_wrong";
}

function buildLocalCoachFallback(
  question: XingceQuestion,
  mode: CoachMode,
  selected: OptionKey | "SKIP" | null,
  userPrompt: string
): string {
  const kwText = question.analysis.triggerKeywords.slice(0, 3).join("、");
  const selectedTrap =
    selected && selected !== "SKIP"
      ? question.analysis.traps[selected]
      : undefined;

  if (mode === "socratic") {
    return [
      `先别急着背答案，我们顺着你的问题「${userPrompt}」倒推 3 个考场锚点：`,
      `1. **起手信号定位**：回看题干里的关键词「${kwText || question.subType}」，你在前 5 秒有没有立刻触发对应特征？`,
      selected && selected !== "SKIP" && selected !== question.answer
        ? `2. **干扰项排雷**：你选择了 ${selected}，试着用一句话反驳它——它是不是踩中了「${selectedTrap?.slice(0, 32) ?? "偷换概念或边界错误"}」？`
        : `2. **边界核验**：把最像的两个备选项并排比较，先划掉范围扩大、主体偷换或时态错位的干扰项，最决定生死的那个限定词在哪里？`,
      `3. **下一步追问**：把你卡住的那一步直接发给我，我们一起把考场条件反射压进 5 秒内。`,
    ].join("\n\n");
  }

  return [
    `【3 步极简直给结论 · ${XINGCE_MODULE_META[question.module].label} / ${question.subType}】`,
    `1. **5 秒起手**：${question.analysis.trigger5s}`,
    `2. **极简破题**：${question.analysis.fastSolve}${
      question.analysis.fastFormula ? `\n   速算式：${question.analysis.fastFormula}` : ""
    }`,
    `3. **排雷锁答**：唯一正解为 **${question.answer}**。${
      selected && selected !== "SKIP" && selected !== question.answer && selectedTrap
        ? `你选的 ${selected} 属于典型陷阱：${selectedTrap}`
        : question.analysis.traps[question.answer]
    }`,
  ].join("\n\n");
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

export function XingceArena() {
  const mobile = useMobileLayout();
  const [sheet, setSheet] = useState<"filters" | "answers" | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { if (!mobile) setSheet(null); }, [mobile]);
  const [showWebSearch, setShowWebSearch] = useState(false);
  const [questions, setQuestions] = useState<XingceQuestion[]>([]);
  const [facets, setFacets] = useState<QuestionBankFacets | null>(null);
  const [totalMatched, setTotalMatched] = useState(0);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Server-side filters & pagination
  const [moduleFilter, setModuleFilter] = useState<XingceModule | "all">("all");
  const [provinceFilter, setProvinceFilter] = useState<string>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [urlInitialized, setUrlInitialized] = useState(false);

  // Smart Thinking-Chain Queue (mastered pushed to back, wrong+new interleaved, 10/20-question topic block rotation)
  const [queueMode, setQueueMode] = useState<"smart" | "default">("smart");
  const [blockSize, setBlockSize] = useState<10 | 20>(10);
  const [queueMeta, setQueueMeta] = useState<QuestionQueueMeta | null>(null);

  // Client UX toggles & server-random 15-question sprint
  const [onlyUnattempted, setOnlyUnattempted] = useState(false);
  const [quickSkipAdvance, setQuickSkipAdvance] = useState(false);
  const [sprintQuestions, setSprintQuestions] = useState<XingceQuestion[] | null>(null);
  const [sprintLabel, setSprintLabel] = useState("");
  const [sprintLoading, setSprintLoading] = useState(false);
  const [pinnedQuestion, setPinnedQuestion] = useState<XingceQuestion | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [jumpIndexInput, setJumpIndexInput] = useState("");

  // Per-question interactive state
  const [selected, setSelected] = useState<OptionKey | null>(null);
  const [firstSelected, setFirstSelected] = useState<OptionKey | null>(null);
  const [flipCount, setFlipCount] = useState(0);
  const [confidence, setConfidence] =
    useState<Exclude<ConfidenceLevel, "skip">>("sure");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedResult | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Root-cause tagging state
  const [rootCauseSaving, setRootCauseSaving] = useState(false);
  const [selectedRootCause, setSelectedRootCause] =
    useState<RootCauseTag | null>(null);
  const [rootCauseSavedTip, setRootCauseSavedTip] = useState<string | null>(null);
  const [showRootCauseOnCorrect, setShowRootCauseOnCorrect] = useState(false);

  // Socratic AI Coach drawer state
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachMode, setCoachMode] = useState<CoachMode>("socratic");
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachInput, setCoachInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);

  // Session counters
  const [sessionDone, setSessionDone] = useState(0);
  const [sessionTrueHits, setSessionTrueHits] = useState(0);
  const [sessionFlips, setSessionFlips] = useState(0);

  const startedAtRef = useRef<number>(0);
  const accumulatedMsRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const coachEndRef = useRef<HTMLDivElement | null>(null);
  const analysisRef = useRef<HTMLDivElement | null>(null);
  const pendingSelectIndexRef = useRef<"first" | "last" | number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastNotice(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastNotice(null);
    }, 2800);
  }, []);

  // Debounce search input before triggering server-side query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchKeyword.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchKeyword]);

  // Initial URL params + attempts bootstrap (supports /xingce?module=...&questionId=...&province=...&year=...)
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const params =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams();
      const mod = params.get("module")?.trim() || null;
      const prov = params.get("province")?.trim() || null;
      const yr = params.get("year")?.trim() || null;
      const qId = params.get("questionId")?.trim() || null;

      if (mod && MODULE_ORDER.includes(mod as XingceModule)) {
        setModuleFilter(mod as XingceModule);
      }
      if (prov) {
        setProvinceFilter(prov);
      }
      if (yr && /^\d{4}$/.test(yr)) {
        setYearFilter(yr);
      }

      const fetches: Promise<void>[] = [
        fetch("/api/attempts?limit=2000", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((aJson: { attempts?: AttemptRecord[] } | null) => {
            if (active && aJson && Array.isArray(aJson.attempts)) {
              setAttempts(aJson.attempts);
            }
          })
          .catch(() => {}),
      ];

      if (qId) {
        fetches.push(
          fetch(`/api/questions?id=${encodeURIComponent(qId)}`, {
            cache: "no-store",
          })
            .then((r) => (r.ok ? r.json() : null))
            .then(
              (
                qJson: {
                  questions?: unknown[];
                  facets?: QuestionBankFacets;
                } | null
              ) => {
                if (!active || !qJson) return;
                if (qJson.facets) setFacets(qJson.facets);
                const pinned = Array.isArray(qJson.questions)
                  ? sanitizeQuestion(qJson.questions[0])
                  : null;
                if (pinned) {
                  setPinnedQuestion(pinned);
                  setCurrentId(pinned.id);
                  if (!mod) {
                    setModuleFilter(pinned.module);
                  }
                }
              }
            )
            .catch(() => {})
        );
      }

      await Promise.all(fetches);
      if (active) setUrlInitialized(true);
    }

    void bootstrap();
    return () => {
      active = false;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Server-side indexed paginated query (never downloads 20,000+ rows to browser!)
  useEffect(() => {
    if (!urlInitialized) return;
    if (sprintQuestions !== null) return;

    const controller = new AbortController();
    async function loadPage() {
      setLoading(true);
      setLoadError(null);
      try {
        const sp = new URLSearchParams();
        if (moduleFilter !== "all") sp.set("module", moduleFilter);
        if (provinceFilter !== "all") sp.set("province", provinceFilter);
        if (yearFilter !== "all") sp.set("year", yearFilter);
        if (sourceFilter !== "all") sp.set("sourceFilter", sourceFilter);
        if (debouncedSearch) sp.set("q", debouncedSearch);
        sp.set("page", String(page));
        sp.set("pageSize", String(SERVER_PAGE_SIZE));
        sp.set("sortMode", queueMode);
        if (queueMode === "smart") {
          sp.set("blockSize", String(blockSize));
        }

        const res = await fetch(`/api/questions?${sp.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`加载题库失败（HTTP ${res.status}）`);
        }
        const qJson = (await res.json()) as {
          questions?: unknown[];
          totalMatched?: number;
          facets?: QuestionBankFacets;
          queueMeta?: QuestionQueueMeta;
        };
        if (controller.signal.aborted) return;

        const loadedQuestions = Array.isArray(qJson.questions)
          ? qJson.questions
              .map((item) => sanitizeQuestion(item))
              .filter((item): item is XingceQuestion => item !== null)
          : [];

        setQuestions(loadedQuestions);
        setTotalMatched(Number(qJson.totalMatched ?? loadedQuestions.length));
        setQueueMeta(qJson.queueMeta ?? null);
        if (qJson.facets) setFacets(qJson.facets);

        // Resolve selection position after server page load
        const pending = pendingSelectIndexRef.current;
        pendingSelectIndexRef.current = null;
        if (loadedQuestions.length > 0) {
          if (pending === "last") {
            setCurrentId(loadedQuestions[loadedQuestions.length - 1].id);
          } else if (typeof pending === "number") {
            const clamped = Math.max(
              0,
              Math.min(loadedQuestions.length - 1, pending)
            );
            setCurrentId(loadedQuestions[clamped].id);
          } else if (pending === "first") {
            setCurrentId(loadedQuestions[0].id);
          } else {
            setCurrentId((prev) => {
              if (pinnedQuestion && prev === pinnedQuestion.id) return prev;
              if (prev && loadedQuestions.some((q) => q.id === prev)) return prev;
              return loadedQuestions[0].id;
            });
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : "加载行测题库异常");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadPage();
    return () => controller.abort();
  }, [
    urlInitialized,
    sprintQuestions,
    moduleFilter,
    provinceFilter,
    yearFilter,
    sourceFilter,
    debouncedSearch,
    page,
    reloadNonce,
    pinnedQuestion,
    queueMode,
    blockSize,
  ]);

  // Latest attempt status per questionId
  const latestAttemptByQuestion = useMemo(() => {
    const map = new Map<string, AttemptRecord>();
    for (const a of attempts) {
      if (!map.has(a.questionId)) {
        map.set(a.questionId, a);
      }
    }
    return map;
  }, [attempts]);

  const moduleCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: facets?.total ?? totalMatched,
    };
    for (const mod of MODULE_ORDER) {
      counts[mod] = facets?.moduleCounts[mod] ?? 0;
    }
    return counts;
  }, [facets, totalMatched]);

  const activePageQuestions = useMemo(() => {
    if (sprintQuestions && sprintQuestions.length > 0) {
      return sprintQuestions;
    }
    if (
      pinnedQuestion &&
      page === 1 &&
      !questions.some((q) => q.id === pinnedQuestion.id)
    ) {
      return [pinnedQuestion, ...questions];
    }
    return questions;
  }, [sprintQuestions, pinnedQuestion, page, questions]);

  const unattemptedInCurrentPage = useMemo(
    () =>
      activePageQuestions.filter((q) => !latestAttemptByQuestion.has(q.id))
        .length,
    [activePageQuestions, latestAttemptByQuestion]
  );

  const filteredQuestions = useMemo(() => {
    if (!onlyUnattempted) return activePageQuestions;
    return activePageQuestions.filter((q) => {
      if (latestAttemptByQuestion.has(q.id)) {
        if (submitted && q.id === currentId) return true;
        return false;
      }
      return true;
    });
  }, [
    activePageQuestions,
    onlyUnattempted,
    latestAttemptByQuestion,
    submitted,
    currentId,
  ]);

  const sprintDoneCount = useMemo(() => {
    if (!sprintQuestions || sprintQuestions.length === 0) return 0;
    return sprintQuestions.filter((q) => latestAttemptByQuestion.has(q.id)).length;
  }, [sprintQuestions, latestAttemptByQuestion]);

  const currentIndex = useMemo(() => {
    if (filteredQuestions.length === 0) return -1;
    const idx = filteredQuestions.findIndex((q) => q.id === currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuestions, currentId]);

  const currentQuestion =
    currentIndex >= 0 ? filteredQuestions[currentIndex] : null;

  // Keep currentId synced when filter changes
  useEffect(() => {
    if (filteredQuestions.length === 0) {
      return;
    }
    if (!currentId || !filteredQuestions.some((q) => q.id === currentId)) {
      setCurrentId(filteredQuestions[0].id);
    }
  }, [filteredQuestions, currentId]);

  // Server pagination metrics
  const isSprintMode = Boolean(sprintQuestions && sprintQuestions.length > 0);
  const totalServerPages = isSprintMode
    ? 1
    : Math.max(1, Math.ceil(Math.max(1, totalMatched) / SERVER_PAGE_SIZE));
  const pageGlobalStart = isSprintMode ? 0 : (page - 1) * SERVER_PAGE_SIZE;
  const pageGlobalEnd = isSprintMode
    ? filteredQuestions.length
    : Math.min(totalMatched, pageGlobalStart + questions.length);

  // Server-side random 15-question sprint (?random=15)
  const handleStartRandomSprint = useCallback(async () => {
    if (sprintLoading) return;
    setSprintLoading(true);
    setPinnedQuestion(null);
    try {
      const sp = new URLSearchParams();
      sp.set("random", String(SPRINT_PAPER_SIZE));
      if (moduleFilter !== "all") sp.set("module", moduleFilter);
      if (provinceFilter !== "all") sp.set("province", provinceFilter);
      if (yearFilter !== "all") sp.set("year", yearFilter);
      if (sourceFilter !== "all") sp.set("sourceFilter", sourceFilter);
      if (debouncedSearch) sp.set("q", debouncedSearch);

      const res = await fetch(`/api/questions?${sp.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`随机抽题失败（HTTP ${res.status}）`);
      }
      const data = (await res.json()) as {
        questions?: unknown[];
        facets?: QuestionBankFacets;
      };
      if (data.facets) setFacets(data.facets);
      const picked = Array.isArray(data.questions)
        ? data.questions
            .map((item) => sanitizeQuestion(item))
            .filter((item): item is XingceQuestion => item !== null)
        : [];
      if (picked.length === 0) {
        showToast("当前筛选条件下暂无可随机抽取的题目，请放宽条件重试");
        return;
      }

      const parts = [
        moduleFilter === "all"
          ? "全模块"
          : XINGCE_MODULE_META[moduleFilter].label,
        provinceFilter !== "all" ? provinceFilter : null,
        yearFilter !== "all" ? `${yearFilter}年` : null,
        sourceFilter !== "all"
          ? SOURCE_FILTER_OPTIONS.find((s) => s.key === sourceFilter)?.label
          : null,
      ].filter(Boolean);

      setSprintQuestions(picked);
      setSprintLabel(parts.join(" · ") || "全量真题库");
      setCurrentId(picked[0].id);
      showToast(
        `🎲 已从服务端全库随机抽取 ${picked.length} 题速刷套卷，全键盘 1-4 / A-D 开刷！`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "随机抽题失败");
    } finally {
      setSprintLoading(false);
    }
  }, [
    sprintLoading,
    moduleFilter,
    provinceFilter,
    yearFilter,
    sourceFilter,
    debouncedSearch,
    showToast,
  ]);

  const handleExitSprint = useCallback(() => {
    setSprintQuestions(null);
    setSprintLabel("");
    pendingSelectIndexRef.current = "first";
    showToast("已退出速刷套卷，返回服务端分页题库");
  }, [showToast]);

  const resetAllFilters = useCallback(() => {
    setPinnedQuestion(null);
    setSprintQuestions(null);
    setSprintLabel("");
    setModuleFilter("all");
    setProvinceFilter("all");
    setYearFilter("all");
    setSourceFilter("all");
    setSearchKeyword("");
    setDebouncedSearch("");
    setOnlyUnattempted(false);
    setPage(1);
    pendingSelectIndexRef.current = "first";
  }, []);

  const activeQuestionIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    activeQuestionIdRef.current = currentQuestion?.id;
  }, [currentQuestion?.id]);

  // Reset per-question interaction state whenever question changes (Timer ALWAYS waits for user click!)
  const resetQuestionState = useCallback(() => {
    setSelected(null);
    setFirstSelected(null);
    setFlipCount(0);
    setConfidence("sure");
    setElapsedSec(0);
    setTimerRunning(false);
    setSubmitted(null);
    setSelectedRootCause(null);
    setRootCauseSavedTip(null);
    setShowRootCauseOnCorrect(false);
    setCoachMessages([]);
    setCoachInput("");
    accumulatedMsRef.current = 0;
    startedAtRef.current = 0;
  }, []);

  useEffect(() => {
    resetQuestionState();
  }, [currentQuestion?.id, resetQuestionState]);

  useEffect(() => {
    if (mobile && currentQuestion?.id) window.scrollTo({ top: 0, behavior: "instant" });
  }, [mobile, currentQuestion?.id]);

  const pauseTimer = useCallback(() => {
    if (startedAtRef.current > 0) {
      accumulatedMsRef.current += Date.now() - startedAtRef.current;
      startedAtRef.current = 0;
      setElapsedSec(Math.floor(accumulatedMsRef.current / 1000));
    }
    setTimerRunning(false);
  }, []);

  // Pause manual timer when auxiliary sheets, AI coach, or loading states open
  useEffect(() => {
    if (sheet || coachOpen || loading || sprintLoading) {
      pauseTimer();
    }
  }, [sheet, coachOpen, loading, sprintLoading, pauseTimer]);

  // Lock background scroll while AI coach drawer is open
  useEffect(() => {
    if (!coachOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [coachOpen]);

  const handleToggleTimer = useCallback(() => {
    if (!currentQuestion || submitted) return;
    if (!timerRunning) {
      startedAtRef.current = Date.now();
      setTimerRunning(true);
    } else {
      pauseTimer();
    }
  }, [currentQuestion, submitted, timerRunning, pauseTimer]);

  // Manual click-to-start precision timer (NEVER ticks automatically on page open or question switch!)
  useEffect(() => {
    if (!currentQuestion || submitted || !timerRunning) return;
    if (startedAtRef.current <= 0) {
      startedAtRef.current = Date.now();
    }
    const id = window.setInterval(() => {
      const totalMs =
        accumulatedMsRef.current +
        (startedAtRef.current > 0 ? Date.now() - startedAtRef.current : 0);
      setElapsedSec(Math.floor(totalMs / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [currentQuestion?.id, submitted, timerRunning]);

  // Auto-scroll coach thread
  useEffect(() => {
    if (coachOpen) {
      coachEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [coachMessages, coachOpen, coachLoading]);

  const handleSelectOption = useCallback(
    (key: OptionKey) => {
      if (!currentQuestion || submitted || submitting) return;
      setSelected((prev) => {
        if (prev === null) {
          setFirstSelected(key);
          return key;
        }
        if (prev !== key) {
          setFlipCount((c) => c + 1);
          return key;
        }
        return prev;
      });
    },
    [currentQuestion, submitted, submitting]
  );

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (filteredQuestions.length === 0) return;
      const safeIdx =
        ((targetIdx % filteredQuestions.length) + filteredQuestions.length) %
        filteredQuestions.length;
      setCurrentId(filteredQuestions[safeIdx].id);
    },
    [filteredQuestions]
  );

  const handlePrevQuestion = useCallback(() => {
    if (filteredQuestions.length === 0) return;
    if (currentIndex > 0) {
      goToIndex(currentIndex - 1);
    } else if (!isSprintMode && page > 1) {
      pendingSelectIndexRef.current = "last";
      setPinnedQuestion(null);
      setPage((p) => Math.max(1, p - 1));
    } else {
      goToIndex(filteredQuestions.length - 1);
    }
  }, [filteredQuestions.length, currentIndex, goToIndex, isSprintMode, page]);

  const handleNextQuestion = useCallback(() => {
    if (filteredQuestions.length === 0) return;
    if (onlyUnattempted && currentQuestion) {
      const nextUnattempted = filteredQuestions.find(
        (q) => q.id !== currentQuestion.id && !latestAttemptByQuestion.has(q.id)
      );
      if (nextUnattempted) {
        setCurrentId(nextUnattempted.id);
        return;
      }
    }
    if (currentIndex + 1 < filteredQuestions.length) {
      goToIndex(currentIndex + 1);
    } else if (!isSprintMode && page < totalServerPages) {
      pendingSelectIndexRef.current = "first";
      setPinnedQuestion(null);
      setPage((p) => Math.min(totalServerPages, p + 1));
      showToast(`已自动翻至第 ${page + 1} / ${totalServerPages} 页`);
    } else {
      goToIndex(0);
      showToast("已到达当前列表末尾，回到第 1 题");
    }
  }, [
    filteredQuestions,
    onlyUnattempted,
    currentQuestion,
    latestAttemptByQuestion,
    currentIndex,
    goToIndex,
    isSprintMode,
    page,
    totalServerPages,
    showToast,
  ]);

  const submitAttempt = useCallback(
    async (mode: "answer" | "skip") => {
      if (!currentQuestion || submitted || submitting) return;
      const isSkipped = mode === "skip";
      if (!isSkipped && !selected) {
        showToast("请先选择答案，或跳过本题");
        return;
      }

      const finalSelected: OptionKey | "SKIP" = isSkipped
        ? "SKIP"
        : (selected as OptionKey);
      const finalConfidence: ConfidenceLevel = isSkipped ? "skip" : confidence;
      const isCorrect = !isSkipped && finalSelected === currentQuestion.answer;
      const totalElapsedMs =
        accumulatedMsRef.current +
        (timerRunning && startedAtRef.current > 0
          ? Date.now() - startedAtRef.current
          : 0);
      accumulatedMsRef.current = totalElapsedMs;
      startedAtRef.current = 0;
      setTimerRunning(false);
      const preciseTimeSec = Number(
        Math.max(1, totalElapsedMs / 1000).toFixed(1)
      );
      const flipOutcome = computeFlipOutcome(
        flipCount,
        firstSelected,
        finalSelected,
        currentQuestion.answer,
        isSkipped
      );

      const submittedQuestionId = currentQuestion.id;
      setSubmitting(true);
      try {
        const res = await fetch("/api/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: currentQuestion.id,
            module: currentQuestion.module,
            subType: currentQuestion.subType,
            selected: finalSelected,
            firstSelected: firstSelected ?? undefined,
            flipCount,
            flipOutcome,
            isCorrect,
            isSkipped,
            confidence: finalConfidence,
            timeSpentSec: preciseTimeSec,
            standardTimeSec: currentQuestion.standardTimeSec,
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          attempt?: AttemptRecord;
          fsrsEnrolled?: boolean;
          error?: string;
        };

        if (!res.ok || !data.attempt) {
          throw new Error(data.error ?? "提交做题记录失败");
        }

        const savedAttempt = data.attempt;
        setAttempts((prev) => [savedAttempt, ...prev]);
        setSessionDone((c) => c + 1);
        if (savedAttempt.isCorrect && savedAttempt.confidence !== "guess") {
          setSessionTrueHits((c) => c + 1);
        }
        if (savedAttempt.flipCount > 0) {
          setSessionFlips((c) => c + 1);
        }

        if (isSkipped && quickSkipAdvance) {
          showToast(
            `已战略跳过「${currentQuestion.subType}」（耗时 ${Math.round(preciseTimeSec)}s），保住考场时间预算`
          );
          // Move straight to next question
          const nextCandidate =
            filteredQuestions[currentIndex + 1] ?? filteredQuestions[0];
          if (nextCandidate && nextCandidate.id !== currentQuestion.id) {
            setCurrentId(nextCandidate.id);
          } else {
            setElapsedSec(Math.round(preciseTimeSec));
            setSubmitted({
              attempt: savedAttempt,
              fsrsEnrolled: Boolean(data.fsrsEnrolled),
            });
          }
          return;
        }

        // Guard against stale async completion overwriting a newly navigated question
        if (activeQuestionIdRef.current !== submittedQuestionId) {
          return;
        }
        setElapsedSec(Math.round(preciseTimeSec));
        setSubmitted({
          attempt: savedAttempt,
          fsrsEnrolled: Boolean(data.fsrsEnrolled),
        });
        if (savedAttempt.rootCause) {
          setSelectedRootCause(savedAttempt.rootCause);
          setRootCauseSavedTip(
            `系统已自动标记「${ROOT_CAUSE_META[savedAttempt.rootCause].short}」，可随时点击下方芯片微调`
          );
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : "提交失败，请重试");
      } finally {
        setSubmitting(false);
      }
    },
    [
      currentQuestion,
      submitted,
      submitting,
      selected,
      confidence,
      flipCount,
      firstSelected,
      quickSkipAdvance,
      filteredQuestions,
      currentIndex,
      timerRunning,
      showToast,
    ]
  );

  const handleTagRootCause = useCallback(
    async (tag: RootCauseTag) => {
      if (!submitted || rootCauseSaving) return;
      setRootCauseSaving(true);
      setSelectedRootCause(tag);
      try {
        const res = await fetch("/api/attempts", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: submitted.attempt.id,
            rootCause: tag,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          fsrsSynced?: boolean;
          error?: string;
        };
        if (!res.ok || data.ok === false) {
          throw new Error(data.error ?? "错因更新失败");
        }
        setAttempts((prev) =>
          prev.map((a) =>
            a.id === submitted.attempt.id ? { ...a, rootCause: tag } : a
          )
        );
        setSubmitted((prev) =>
          prev
            ? {
                ...prev,
                attempt: { ...prev.attempt, rootCause: tag },
              }
            : null
        );
        setRootCauseSavedTip(
          data.fsrsSynced
            ? `已归因「${ROOT_CAUSE_META[tag].short}」并同步 FSRS 错题队列`
            : `已保存错因归因「${ROOT_CAUSE_META[tag].short}」`
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "错因归因保存失败");
      } finally {
        setRootCauseSaving(false);
      }
    },
    [submitted, rootCauseSaving, showToast]
  );

  // Full keyboard speed-drilling listener
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      if (event.key === "Escape" && coachOpen) {
        event.preventDefault();
        setCoachOpen(false);
        return;
      }

      // Pause arena shortcuts while AI Coach drawer or async submission is active
      if (coachOpen || submitting || loading || sprintLoading) return;
      if (!currentQuestion) return;

      const key = event.key.toLowerCase();

      if (!submitted) {
        if (event.code === "Space") {
          event.preventDefault();
          handleToggleTimer();
          return;
        }
        if (key === "1" || key === "a") {
          event.preventDefault();
          handleSelectOption("A");
          return;
        }
        if (key === "2" || key === "b") {
          event.preventDefault();
          handleSelectOption("B");
          return;
        }
        if (key === "3" || key === "c") {
          event.preventDefault();
          handleSelectOption("C");
          return;
        }
        if (key === "4" || key === "d") {
          event.preventDefault();
          handleSelectOption("D");
          return;
        }
        if (key === "q") {
          event.preventDefault();
          setConfidence("sure");
          return;
        }
        if (key === "w") {
          event.preventDefault();
          setConfidence("hesitant");
          return;
        }
        if (key === "e") {
          event.preventDefault();
          setConfidence("guess");
          return;
        }
        if (key === "s") {
          event.preventDefault();
          void submitAttempt("skip");
          return;
        }
      }

      if (event.key === "Enter") {
        event.preventDefault();
        if (!submitted) {
          void submitAttempt("answer");
        } else {
          handleNextQuestion();
        }
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNextQuestion();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevQuestion();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    coachOpen,
    submitting,
    loading,
    sprintLoading,
    currentQuestion,
    submitted,
    handleSelectOption,
    submitAttempt,
    handleNextQuestion,
    handlePrevQuestion,
    handleToggleTimer,
  ]);

  // Socratic AI Coach request
  const sendCoachPrompt = useCallback(
    async (promptText: string, overrideMode?: CoachMode) => {
      if (!currentQuestion || coachLoading) return;
      const trimmed = promptText.trim();
      if (!trimmed) return;

      const activeMode = overrideMode ?? coachMode;
      const userMsg: CoachMessage = {
        id: `u_${Date.now()}`,
        role: "user",
        content: trimmed,
        mode: activeMode,
      };
      const nextHistory = [...coachMessages, userMsg];
      setCoachMessages(nextHistory);
      setCoachInput("");
      setCoachLoading(true);

      const userChoice = submitted
        ? submitted.attempt.selected
        : selected ?? undefined;

      const priorHistory = coachMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const attemptContext = submitted
        ? {
            selected: submitted.attempt.selected,
            isCorrect: submitted.attempt.isCorrect,
            isSkipped: submitted.attempt.isSkipped,
            timeSpentSec: submitted.attempt.timeSpentSec,
            confidence: submitted.attempt.confidence,
            flipCount: submitted.attempt.flipCount,
            flipOutcome: submitted.attempt.flipOutcome,
            rootCause: selectedRootCause ?? submitted.attempt.rootCause,
            history: priorHistory,
          }
        : {
            selected: userChoice,
            timeSpentSec: elapsedSec,
            confidence,
            flipCount,
            history: priorHistory,
          };

      try {
        const res = await fetch("/api/ai/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: currentQuestion.id,
            mode: activeMode,
            userMessage: trimmed,
            history: priorHistory,
            attemptContext,
          }),
        });

        let replyText = "";
        let usedAi = false;
        let suggestedFollowUps: string[] = [];

        if (res.ok) {
          const data = (await res.json()) as {
            reply?: string;
            answer?: string;
            content?: string;
            message?: string;
            usedAi?: boolean;
            suggestedFollowUps?: string[];
          };
          replyText = (
            data.reply ??
            data.answer ??
            data.content ??
            data.message ??
            ""
          ).trim();
          usedAi = Boolean(data.usedAi);
          if (Array.isArray(data.suggestedFollowUps)) {
            suggestedFollowUps = data.suggestedFollowUps.filter(
              (s): s is string => typeof s === "string" && s.trim().length > 0
            );
          }
        }

        if (!replyText) {
          replyText = buildLocalCoachFallback(
            currentQuestion,
            activeMode,
            submitted ? submitted.attempt.selected : selected,
            trimmed
          );
          usedAi = false;
        }

        setCoachMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: "assistant",
            content: replyText,
            mode: activeMode,
            usedAi,
            suggestedFollowUps,
          },
        ]);
      } catch {
        setCoachMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: "assistant",
            content: buildLocalCoachFallback(
              currentQuestion,
              activeMode,
              submitted ? submitted.attempt.selected : selected,
              trimmed
            ),
            mode: activeMode,
            usedAi: false,
          },
        ]);
      } finally {
        setCoachLoading(false);
      }
    },
    [
      currentQuestion,
      coachLoading,
      coachMode,
      coachMessages,
      submitted,
      selected,
      selectedRootCause,
      elapsedSec,
      confidence,
      flipCount,
    ]
  );

  // Derived timer visuals
  const stdTime = currentQuestion?.standardTimeSec ?? 60;
  const timerState: "normal" | "warning" | "danger" =
    elapsedSec > stdTime * 1.35
      ? "danger"
      : elapsedSec > stdTime
      ? "warning"
      : "normal";

  const hasSvgOptions = Boolean(currentQuestion?.options.some((o) => o.svg));

  const showRootCausePanel = Boolean(
    submitted &&
      (!submitted.attempt.isCorrect ||
        submitted.attempt.isSkipped ||
        submitted.attempt.confidence === "guess" ||
        submitted.attempt.confidence === "hesitant" ||
        showRootCauseOnCorrect)
  );

  const coachStarterPrompts = useMemo(() => {
    if (!currentQuestion) return [];
    const choice = submitted?.attempt.selected ?? selected;
    const prompts = [
      `这题考场前 5 秒应该怎么一眼触发起手式？`,
      choice && choice !== "SKIP" && choice !== currentQuestion.answer
        ? `我为什么会被 ${choice} 选项骗到？命题人挖了什么坑？`
        : `帮我拆解这道「${currentQuestion.subType}」最容易混淆的干扰项`,
      `给我一句考场防踩坑口诀，确保下次 30 秒稳拿`,
    ];
    return prompts;
  }, [currentQuestion, submitted, selected]);

  const filters = (
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="行测模块筛选"
            >
              <button
                type="button"
                role="tab"
                aria-selected={moduleFilter === "all"}
                onClick={() => {
                  setPinnedQuestion(null);
                  setSprintQuestions(null);
                  setModuleFilter("all");
                  setPage(1);
                  pendingSelectIndexRef.current = "first";
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  moduleFilter === "all"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>全部题库</span>
                <span className="font-mono text-[11px] opacity-75">
                  {(moduleCounts.all ?? 0).toLocaleString("zh-CN")}
                </span>
              </button>

              {MODULE_ORDER.map((mod) => {
                const meta = XINGCE_MODULE_META[mod];
                const active = moduleFilter === mod;
                return (
                  <button
                    key={mod}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setPinnedQuestion(null);
                      setSprintQuestions(null);
                      setModuleFilter(mod);
                      setPage(1);
                      pendingSelectIndexRef.current = "first";
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <span>{meta.label}</span>
                    <span className="font-mono text-[11px] opacity-75">
                      {(moduleCounts[mod] ?? 0).toLocaleString("zh-CN")}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="neutral" className="font-mono">
                全库 {(facets?.total ?? totalMatched).toLocaleString("zh-CN")} 题 · 当前命中{" "}
                {(isSprintMode ? filteredQuestions.length : totalMatched).toLocaleString("zh-CN")} 题
              </Badge>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1.5 text-xs text-[var(--text-secondary)] select-none hover:text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={onlyUnattempted}
                  onChange={(e) => setOnlyUnattempted(e.target.checked)}
                  className="size-3.5 rounded"
                />
                <span>仅看本页未做</span>
                <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                  ({unattemptedInCurrentPage})
                </span>
              </label>

              {sessionDone > 0 && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Badge tone="primary">本次 {sessionDone} 题</Badge>
                  <span className="font-mono tabular-nums">
                    真掌握{" "}
                    {Math.round((sessionTrueHits / Math.max(1, sessionDone)) * 100)}%
                  </span>
                  {sessionFlips > 0 && (
                    <span className="font-mono text-[var(--warning)] tabular-nums">
                      改选 {sessionFlips} 题
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Province Dropdown + Year Dropdown + Source Filter + Search Box */}
          <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="按省份或考区筛选"
                value={provinceFilter}
                onChange={(e) => {
                  setPinnedQuestion(null);
                  setSprintQuestions(null);
                  setProvinceFilter(e.target.value);
                  setPage(1);
                  pendingSelectIndexRef.current = "first";
                }}
                className="h-10 md:!h-8 !py-1 !px-2.5 text-xs"
              >
                <option value="all">
                  全部省份/考区（{facets?.provinces.length ?? 0}）
                </option>
                {(facets?.provinces ?? []).map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}（{p.count.toLocaleString("zh-CN")}）
                  </option>
                ))}
              </select>

              <select
                aria-label="按年份筛选"
                value={yearFilter}
                onChange={(e) => {
                  setPinnedQuestion(null);
                  setSprintQuestions(null);
                  setYearFilter(e.target.value);
                  setPage(1);
                  pendingSelectIndexRef.current = "first";
                }}
                className="h-10 md:!h-8 !py-1 !px-2.5 text-xs"
              >
                <option value="all">全部年份</option>
                {(facets?.years ?? []).map((y) => (
                  <option key={y.year} value={String(y.year)}>
                    {y.year} 年（{y.count.toLocaleString("zh-CN")}）
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1">
                {SOURCE_FILTER_OPTIONS.map((opt) => {
                  const active = !isSprintMode && sourceFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setPinnedQuestion(null);
                        setSprintQuestions(null);
                        setSourceFilter(opt.key);
                        setPage(1);
                        pendingSelectIndexRef.current = "first";
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[210px] flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => {
                    if (isSprintMode) setSprintQuestions(null);
                    setPinnedQuestion(null);
                    setSearchKeyword(e.target.value);
                    setPage(1);
                    pendingSelectIndexRef.current = "first";
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="全库检索题干、考点、省份或题型..."
                  aria-label="搜索行测题目"
                  className="h-10 md:!h-8 w-full rounded-lg !py-1 !pr-7 !pl-8 text-xs sm:w-64"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchKeyword("");
                      setDebouncedSearch("");
                      setPage(1);
                    }}
                    aria-label="清空搜索关键词"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {(searchKeyword ||
                sourceFilter !== "all" ||
                moduleFilter !== "all" ||
                provinceFilter !== "all" ||
                yearFilter !== "all" ||
                onlyUnattempted ||
                isSprintMode) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetAllFilters}
                  className="md:!min-h-[32px] !px-2 !text-xs"
                >
                  <RotateCcw className="size-3.5" />
                  重置
                </Button>
              )}
            </div>
          </div>

          {/* Active Random 15-Question Sprint Banner */}
          {isSprintMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--accent-primary)_35%,transparent)] bg-[var(--accent-soft)]/55 px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary">🎲 服务端随机速刷套卷</Badge>
                <span className="font-medium text-[var(--text-primary)]">
                  本卷共 {filteredQuestions.length} 题（已作答 {sprintDoneCount} / {filteredQuestions.length}）
                </span>
                {sprintLabel && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    抽题池：{sprintLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={sprintLoading}
                  onClick={() => void handleStartRandomSprint()}
                  className="md:!min-h-[26px] !px-2.5 !text-[11px]"
                >
                  <Dices className="size-3" />
                  换一批 15 题
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleExitSprint}
                  className="md:!min-h-[26px] !px-2 !text-[11px]"
                >
                  退出套卷
                </Button>
              </div>
            </div>
          )}

          {/* Smart Thinking-Chain Queue Bar (Wrong+New Interleaved, Same Knowledge Point in 10/20 Blocks, Mastered Pushed Back) */}
          {!isSprintMode && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (queueMode !== "smart") {
                        setQueueMode("smart");
                        setPage(1);
                        pendingSelectIndexRef.current = "first";
                      }
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                      queueMode === "smart"
                        ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Sparkles className="size-3" />
                    智能穿插<span className="hidden md:inline">队列（错新前置·已对后置）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (queueMode !== "default") {
                        setQueueMode("default");
                        setPage(1);
                        pendingSelectIndexRef.current = "first";
                      }
                    }}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                      queueMode === "default"
                        ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    题库默认顺序
                  </button>
                </div>

                {queueMode === "smart" && (
                  <div
                    className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
                    aria-label="知识点轮换题数"
                  >
                    {([10, 20] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          if (blockSize !== sz) {
                            setBlockSize(sz);
                            setPage(1);
                            pendingSelectIndexRef.current = "first";
                          }
                        }}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                          blockSize === sz
                            ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        每 {sz} 题换知识点
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {queueMode === "smart" && queueMeta && (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={queueMeta.wrongCount > 0 ? "danger" : "neutral"}>
                    错题前置 {queueMeta.wrongCount}
                  </Badge>
                  <Badge tone="primary">
                    新题穿插 {queueMeta.newCount.toLocaleString("zh-CN")}
                  </Badge>
                  <Badge tone="success">
                    已做对后置 {queueMeta.masteredCount}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPinnedQuestion(null);
                      pendingSelectIndexRef.current = "first";
                      setPage(1);
                      setReloadNonce((n) => n + 1);
                      showToast("已按最新做题记录重排队列：已做对题目已自动移至后部");
                    }}
                    className="md:!min-h-[26px] !px-2 !text-[11px]"
                    title="按最新作答结果立即重排，把刚做对的题移至队列后部"
                  >
                    <RefreshCw className="size-3" />
                    重排队列
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
  );

  const navigatorStrip = filteredQuestions.length > 0 && (
            <div className="space-y-3 md:border-t md:border-[var(--border-subtle)] md:pt-3">
              {!isSprintMode && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                    <Badge tone="neutral" className="font-mono">
                      命中 {totalMatched.toLocaleString("zh-CN")} 题
                    </Badge>
                    <span>
                      第{" "}
                      <strong className="text-[var(--text-primary)]">
                        {page} / {totalServerPages}
                      </strong>{" "}
                      页（第 {(pageGlobalStart + 1).toLocaleString("zh-CN")}–
                      {Math.max(pageGlobalStart + 1, pageGlobalEnd).toLocaleString("zh-CN")} 题）
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || loading}
                      onClick={() => {
                        setPinnedQuestion(null);
                        pendingSelectIndexRef.current = "first";
                        setPage((p) => Math.max(1, p - 1));
                      }}
                      className="md:!min-h-[26px] !px-2 !text-[11px]"
                    >
                      <ChevronsLeft className="size-3.5" />
                      上一页
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalServerPages || loading}
                      onClick={() => {
                        setPinnedQuestion(null);
                        pendingSelectIndexRef.current = "first";
                        setPage((p) => Math.min(totalServerPages, p + 1));
                      }}
                      className="md:!min-h-[26px] !px-2 !text-[11px]"
                    >
                      下一页
                      <ChevronsRight className="size-3.5" />
                    </Button>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const num = Number.parseInt(jumpIndexInput, 10);
                        if (Number.isFinite(num) && num >= 1 && num <= totalMatched) {
                          const targetPage = Math.ceil(num / SERVER_PAGE_SIZE);
                          const localIdx = (num - 1) % SERVER_PAGE_SIZE;
                          setPinnedQuestion(null);
                          if (targetPage === page && localIdx < filteredQuestions.length) {
                            goToIndex(localIdx);
                          } else {
                            pendingSelectIndexRef.current = localIdx;
                            setPage(targetPage);
                          }
                          setJumpIndexInput("");
                          setSheet(null);
                        } else {
                          showToast(`请输入 1 ~ ${totalMatched.toLocaleString("zh-CN")} 之间的题号`);
                        }
                      }}
                      className="inline-flex items-center gap-1"
                    >
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, totalMatched)}
                        value={jumpIndexInput}
                        onChange={(e) => setJumpIndexInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="跳题号"
                        aria-label="跳转指定题号"
                        className="h-10 md:!h-[26px] w-20 rounded-md !px-1.5 !py-0 text-center font-mono text-[11px]"
                      />
                    {mobile && <Button size="sm" type="submit">跳转</Button>}
                    </form>
                  </div>
                </div>
              )}

              {mobile ? <>
                <div className="flex justify-between text-xs">
                  <Badge tone="success">已对</Badge><Badge tone="danger">已错</Badge>
                  <Badge tone="warning">跳过</Badge><Badge>未做</Badge>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {filteredQuestions.map((q, i) => {
                    const hist = latestAttemptByQuestion.get(q.id);
                    const tone = !hist ? "neutral" : hist.isSkipped ? "warning" : hist.isCorrect ? "success" : "danger";
                    const status = !hist ? "未做" : hist.isSkipped ? "跳过" : hist.isCorrect ? "已对" : "已错";
                    return (
                      <button key={q.id} data-tone={tone} aria-current={i === currentIndex ? "step" : undefined}
                        aria-label={`第${pageGlobalStart + i + 1}题，${status}`}
                        className="min-h-11 rounded-xl bg-[color-mix(in_srgb,var(--tone-color)_12%,var(--bg-surface))] font-mono font-semibold text-[var(--tone-color)] aria-current:ring-2 aria-current:ring-[var(--accent-primary)]"
                        onClick={() => { goToIndex(i); setSheet(null); window.scrollTo({ top: 0, behavior: "instant" }); }}>
                        {pageGlobalStart + i + 1}
                      </button>
                    );
                  })}
                </div>
              </> : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handlePrevQuestion}
                  aria-label="上一题"
                >
                  <ChevronLeft className="size-4" />
                </Button>

                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
                  {filteredQuestions.map((q, localIdx) => {
                    const globalIdx = pageGlobalStart + localIdx;
                    const isCurrent = q.id === currentQuestion?.id;
                    const prevQ = localIdx > 0 ? filteredQuestions[localIdx - 1] : null;
                    const topicChanged =
                      queueMode === "smart" &&
                      !isSprintMode &&
                      prevQ &&
                      (prevQ.module !== q.module || prevQ.subType !== q.subType);
                    const hist = latestAttemptByQuestion.get(q.id);
                    const dotColor = !hist
                      ? undefined
                      : hist.isSkipped
                      ? "var(--text-muted)"
                      : hist.isCorrect && hist.confidence !== "guess"
                      ? "var(--success)"
                      : hist.isCorrect && hist.confidence === "guess"
                      ? "var(--warning)"
                      : "var(--danger)";

                    return (
                      <Fragment key={q.id}>
                        {topicChanged && (
                          <span
                            className="mx-1 inline-flex shrink-0 items-center rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-primary)]"
                            title={`切换至下一个知识点组：${XINGCE_MODULE_META[q.module].shortLabel} · ${q.subType}`}
                          >
                            {q.subType}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setCurrentId(q.id)}
                          title={`#${globalIdx + 1} · ${XINGCE_MODULE_META[q.module].shortLabel} · ${q.subType} · ${
                            !hist
                              ? "全新真题"
                              : hist.isCorrect && !hist.isSkipped
                              ? "已做对（后置）"
                              : "错题/待攻克"
                          } · ${q.source}`}
                          className={cn(
                            "relative flex h-7 min-w-8 shrink-0 items-center justify-center rounded-md border px-2 font-mono text-[11px] tabular-nums transition-colors",
                            isCurrent
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {String(globalIdx + 1).padStart(2, "0")}
                          {dotColor && !isCurrent && (
                            <span
                              className="absolute top-0.5 right-0.5 size-1.5 rounded-full"
                              style={{ background: dotColor }}
                            />
                          )}
                        </button>
                      </Fragment>
                    );
                  })}
                </div>

                <span className="shrink-0 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {pageGlobalStart + currentIndex + 1} /{" "}
                  {(isSprintMode ? filteredQuestions.length : totalMatched).toLocaleString("zh-CN")}
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNextQuestion}
                  aria-label="下一题"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
              )}
            </div>
  );

  const summary = [
    moduleFilter === "all" ? "全部题库" : XINGCE_MODULE_META[moduleFilter].label,
    provinceFilter !== "all" && provinceFilter,
    yearFilter !== "all" && yearFilter,
    sourceFilter !== "all" && SOURCE_FILTER_OPTIONS.find(option => option.key === sourceFilter)?.label,
    searchKeyword.trim(),
    onlyUnattempted && "未做",
    isSprintMode ? "速刷" : queueMode === "smart" ? "智能穿插" : "顺序练习",
  ].filter(Boolean).join(" · ");

  return (
    <div className="mobile-touch space-y-2 pb-16 md:space-y-6 md:pb-0">
      {mobile ? (
        <div className="flex items-center gap-1.5">
          <button className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-primary)]"
            aria-haspopup="dialog" aria-label={`筛选条件，${summary}`} disabled={submitting} onClick={() => setSheet("filters")}>
            <SlidersHorizontal size={15} /><span className="truncate">{summary}</span>
          </button>
          <Button size="sm" variant="secondary" loading={sprintLoading} disabled={submitting || loading} onClick={() => void handleStartRandomSprint()}>
            {isSprintMode ? "换一批" : "速刷15题"}
          </Button>
          <Button size="sm" variant="secondary" disabled={submitting || loading || !currentQuestion} onClick={() => setSheet("answers")}>答题卡</Button>
          {sheet === "filters" && <MobileSheet title="筛选条件" onClose={() => setSheet(null)}
            footer={<Button className="w-full" onClick={() => setSheet(null)}>查看题目 · {isSprintMode || onlyUnattempted ? filteredQuestions.length : totalMatched}</Button>}>
            {filters}
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={quickSkipAdvance} onChange={e => setQuickSkipAdvance(e.target.checked)} />跳过后直接进入下一题
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => { setSheet(null); setShowWebSearch(v => !v); }}><Globe size={16} />{showWebSearch ? "收起联网搜题" : "联网搜题"}</Button>
              <Button variant="secondary" disabled={!currentQuestion} onClick={() => { setSheet(null); setCoachOpen(true); }}><Bot size={16} />AI 教练</Button>
            </div>
          </MobileSheet>}
          {sheet === "answers" && <MobileSheet title="答题卡" onClose={() => setSheet(null)}>
            {navigatorStrip || <p>本页暂无可答题目，请调整筛选条件。</p>}
          </MobileSheet>}
        </div>
      ) : (
      <SectionTitle className="hidden md:flex"
        eyebrow="CHAIN-OF-THOUGHT ARENA · 反马后炮思维链"
        title="行测思维链实战刷题"
        description="全键盘疾速刷题流：标定真实置信度、追踪二选一改选轨迹、训练 10 秒战略弃题，提交即展开三层反马后炮解析。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isSprintMode ? "primary" : "secondary"}
              size="sm"
              loading={sprintLoading}
              onClick={() => void handleStartRandomSprint()}
              disabled={loading && !facets}
              title="从服务端全库按当前筛选条件随机抽取 15 题组成速刷套卷"
            >
              <Dices className="size-3.5" />
              🎲 随机抽 15 题速刷套卷
            </Button>
            <Button
              variant={quickSkipAdvance ? "primary" : "secondary"}
              size="sm"
              onClick={() => setQuickSkipAdvance((v) => !v)}
              title="开启后按 S 跳过会直接切到下一题，模拟真实考场10秒弃题节奏"
            >
              <FastForward className="size-3.5" />
              {quickSkipAdvance ? "S 跳过直达下题：开" : "S 跳过先看起手式"}
            </Button>
            <Button
              variant={showWebSearch ? "primary" : "secondary"}
              size="sm"
              onClick={() => setShowWebSearch((v) => !v)}
              title="实时联网搜索最新行测真题与解析，支持一键提取导入本地库"
            >
              <Globe className="size-3.5" />
              {showWebSearch ? "收起联网搜题" : "联网搜题"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCoachOpen(true)}
              disabled={!currentQuestion}
            >
              <Bot className="size-3.5" />
              苏格拉底 AI 教练
            </Button>
          </div>
        }
      />
      )}

      {showWebSearch && <LiveWebSearchPanel defaultMode="question" compact />}
      {!mobile && <Card className="hidden !p-4 md:block sm:!p-5"><div className="flex flex-col gap-4">{filters}{navigatorStrip}</div></Card>}

      {/* Subtle Floating Toast */}
      {toastNotice && (
        <div
          role="status"
          className="max-md:fixed max-md:inset-x-3 max-md:bottom-[calc(var(--mobile-bottom)+72px)] max-md:z-40 flex items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-float)]"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-[var(--accent-primary)]" />
            {toastNotice}
          </span>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            aria-label="关闭提示"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        <Card className="space-y-4">
          <div className="h-5 w-48 animate-pulse rounded bg-[var(--bg-elevated)]" />
          <div className="h-24 w-full animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-14 w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]"
              />
            ))}
          </div>
        </Card>
      ) : loadError ? (
        <Card>
          <EmptyState
            title="题库加载失败"
            description={loadError}
            icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
            action={
              <Button onClick={() => setReloadNonce((n) => n + 1)}>
                <RotateCcw className="size-4" />
                重新加载
              </Button>
            }
          />
        </Card>
      ) : !currentQuestion ? (
        <Card>
          <EmptyState
            title={
              searchKeyword.trim() ||
              sourceFilter !== "all" ||
              provinceFilter !== "all" ||
              yearFilter !== "all"
                ? "当前筛选条件下暂无匹配题目"
                : onlyUnattempted
                ? "本页未做题已全部清空！"
                : "该模块暂无可用题目"
            }
            description={
              searchKeyword.trim() ||
              sourceFilter !== "all" ||
              provinceFilter !== "all" ||
              yearFilter !== "all"
                ? "试试更换省份、年份、搜索关键词或题源筛选，或一键重置恢复全库检索。"
                : onlyUnattempted
                ? "太棒了！你可以翻到下一页继续刷未做题，或关闭「本页未做」进行二刷复测。"
                : "切换其他模块或通过题库导入引擎补充题目。"
            }
            icon={<CheckCircle2 className="size-5 text-[var(--success)]" />}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {onlyUnattempted && !isSprintMode && page < totalServerPages && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      pendingSelectIndexRef.current = "first";
                      setPage((p) => p + 1);
                    }}
                  >
                    翻至下一页继续刷题
                    <ArrowRight className="size-4" />
                  </Button>
                )}
                {(searchKeyword.trim() ||
                  sourceFilter !== "all" ||
                  provinceFilter !== "all" ||
                  yearFilter !== "all" ||
                  onlyUnattempted ||
                  moduleFilter !== "all") && (
                  <Button variant="secondary" onClick={resetAllFilters}>
                    重置全部筛选
                  </Button>
                )}
                <Link href="/roi" className="ui-button" data-variant="primary">
                  查看 ROI 四象限诊断
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Active Question Card */}
          <Card className="relative overflow-hidden !p-0"
            onTouchStart={event => {
              const target = event.target as Element;
              const point = event.touches[0];
              swipe.current = mobile && event.touches.length === 1 && !target.closest("table, .overflow-x-auto, input, textarea, a, summary")
                ? { x: point.clientX, y: point.clientY } : null;
            }}
            onTouchCancel={() => { swipe.current = null; }}
            onTouchEnd={event => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || submitting || sprintLoading || event.touches.length || window.getSelection()?.toString()) return;
              const dx = event.changedTouches[0].clientX - start.x;
              const dy = event.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.65) {
                if (dx < 0) handleNextQuestion();
                else handlePrevQuestion();
              }
            }}>
            {/* Top Standard-Time Progress Rail */}
            <div className="h-1 w-full bg-[var(--bg-elevated)]">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (elapsedSec / Math.max(1, stdTime)) * 100)}%`,
                  background:
                    timerState === "danger"
                      ? "var(--danger)"
                      : timerState === "warning"
                      ? "var(--warning)"
                      : "var(--accent-primary)",
                }}
              />
            </div>

            <div className="px-3.5 pt-2 pb-4 md:p-7">
              {mobile ? (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-[var(--accent-primary)]">
                    {currentIndex + 1}. {XINGCE_MODULE_META[currentQuestion.module].shortLabel} · {currentQuestion.subType}
                  </span>
                  <button className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 font-medium tabular-nums text-[var(--accent-primary)]"
                    disabled={!!submitted || submitting} onClick={handleToggleTimer}>
                    {submitted ? <Clock size={14} /> : timerRunning ? <Pause size={14} /> : <Play size={14} />}
                    {(submitted || timerRunning || elapsedSec > 0) && formatSeconds(elapsedSec)}
                    {!submitted && (timerRunning ? "暂停" : elapsedSec ? "继续" : "点击开始计时")}
                  </button>
                </div>
              ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">
                    {XINGCE_MODULE_META[currentQuestion.module].label}
                  </Badge>
                  <Badge tone="neutral">{currentQuestion.subType}</Badge>
                  {(() => {
                    const hist = latestAttemptByQuestion.get(currentQuestion.id);
                    if (!hist) {
                      return <Badge tone="primary">全新真题</Badge>;
                    }
                    if (hist.isCorrect && !hist.isSkipped) {
                      return <Badge tone="success">已做对 · 后置复测</Badge>;
                    }
                    return <Badge tone="danger">错题回炉</Badge>;
                  })()}
                  {currentQuestion.isCustom && (
                    <Badge tone="warning">自定义导入</Badge>
                  )}
                  <span className="text-xs text-[var(--text-muted)]">
                    {currentQuestion.source}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 text-[11px] text-[var(--warning)]"
                    title={`难度 ${currentQuestion.difficulty} / 5`}
                    aria-label={`难度 ${currentQuestion.difficulty} 星`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={
                          i < currentQuestion.difficulty
                            ? "opacity-100"
                            : "opacity-25"
                        }
                      >
                        ★
                      </span>
                    ))}
                  </span>
                </div>

                {/* Right Corner: Low-distraction Flip-Flop Warning + Live Timer */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {flipCount > 0 && (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                      style={{
                        borderColor:
                          "color-mix(in srgb, var(--warning) 35%, transparent)",
                        background:
                          "color-mix(in srgb, var(--warning) 10%, var(--bg-surface))",
                        color: "var(--warning)",
                      }}
                      title="系统正在审计你的二选一改选轨迹，防止从对改错"
                    >
                      <AlertTriangle className="size-3" />
                      <span>已改选 {flipCount} 次</span>
                      {firstSelected && selected && firstSelected !== selected && (
                        <span className="font-mono opacity-85">
                          ({firstSelected}→{selected})
                        </span>
                      )}
                    </span>
                  )}

                  {/* Click-to-Start Precision Timer (NEVER auto-ticks on page load!) */}
                  <div
                    className="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors"
                    style={{
                      borderColor:
                        !timerRunning && !submitted
                          ? "color-mix(in srgb, var(--accent-primary) 38%, var(--border-subtle))"
                          : timerState === "danger"
                          ? "color-mix(in srgb, var(--danger) 42%, transparent)"
                          : timerState === "warning"
                          ? "color-mix(in srgb, var(--warning) 42%, transparent)"
                          : "var(--border-subtle)",
                      background:
                        !timerRunning && !submitted
                          ? "var(--accent-soft)"
                          : timerState === "danger"
                          ? "color-mix(in srgb, var(--danger) 9%, var(--bg-surface))"
                          : timerState === "warning"
                          ? "color-mix(in srgb, var(--warning) 9%, var(--bg-surface))"
                          : "var(--bg-elevated)",
                      color:
                        timerState === "danger"
                          ? "var(--danger)"
                          : timerState === "warning"
                          ? "var(--warning)"
                          : "var(--text-primary)",
                    }}
                  >
                    <Clock className="size-3.5" />
                    <span className="text-sm font-semibold">
                      {formatSeconds(elapsedSec)}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      / 基准 {stdTime}s
                    </span>
                    {!submitted && (
                      <button
                        type="button"
                        onClick={handleToggleTimer}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-sans text-[11px] font-semibold transition-colors",
                          timerRunning
                            ? "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            : "bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:opacity-90"
                        )}
                        title="点击开始或暂停本题计时（快捷键 Space）"
                      >
                        {timerRunning ? (
                          <>
                            <Pause className="size-3" />
                            <span>暂停</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3" />
                            <span>{elapsedSec > 0 ? "继续计时" : "开始计时"}</span>
                          </>
                        )}
                      </button>
                    )}
                    {!submitted && timerRunning && timerState === "warning" && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold">
                        超时预警
                      </span>
                    )}
                    {!submitted && timerRunning && timerState === "danger" && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold">
                        建议按 S 止损
                      </span>
                    )}
                  </div>
                </div>
              </div>
              )}

              {(currentQuestion.material || currentQuestion.materialTable || !!currentQuestion.materialImages?.length) && (
                <details key={currentQuestion.id} open={!mobile} className="group">
                  <summary className="mt-1 min-h-10 cursor-pointer rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-sm font-semibold text-[var(--accent-primary)] md:hidden">
                    <span className="group-open:hidden">展开</span><span className="hidden group-open:inline">收起</span>给定资料
                  </summary>
                  <ExamImages paths={currentQuestion.materialImages} label="试题图片" />
              {currentQuestion.material && (
                <div className="mt-5 rounded-xl border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--bg-elevated)]/55 p-4 sm:p-5">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    <span>给定资料</span>
                    {submitted && (
                      <span className="text-[var(--accent-primary)]">
                        已自动高亮 5 秒触发关键词
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-7 whitespace-pre-line text-[var(--text-primary)]">
                    {renderHighlightedText(
                      currentQuestion.material,
                      currentQuestion.analysis.triggerKeywords,
                      Boolean(submitted)
                    )}
                  </p>
                </div>
              )}

              {/* Structured Material Table */}
              {currentQuestion.materialTable && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-2.5">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {currentQuestion.materialTable.title}
                    </span>
                    {currentQuestion.materialTable.unit && (
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        单位：{currentQuestion.materialTable.unit}
                      </span>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-[13px]">
                      <thead>
                        <tr className="bg-[var(--bg-elevated)]/30">
                          {currentQuestion.materialTable.headers.map(
                            (header, hIdx) => (
                              <th
                                key={`${header}-${hIdx}`}
                                className={cn(
                                  "!py-2.5 !px-4 font-semibold whitespace-nowrap",
                                  hIdx > 0 && "text-right"
                                )}
                              >
                                {header}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {currentQuestion.materialTable.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="transition-colors hover:bg-[var(--bg-elevated)]/45"
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={cn(
                                  "!py-2.5 !px-4",
                                  rIdx ===
                                    currentQuestion.materialTable!.rows.length - 1 &&
                                    "border-b-0",
                                  cIdx === 0
                                    ? "font-medium text-[var(--text-primary)]"
                                    : "text-right font-mono tabular-nums text-[var(--text-primary)]"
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
                </div>
              )}
                </details>
              )}
              <ExamImages paths={currentQuestion.stemImages} label="试题图片" />
              {/* Question Stem */}
              <div className="mt-1 md:mt-5">
                <p className="text-[16px] leading-7 font-medium whitespace-pre-line text-[var(--text-primary)] md:font-display md:text-[17px] md:leading-8">
                  {renderHighlightedText(
                    currentQuestion.stem,
                    currentQuestion.analysis.triggerKeywords,
                    Boolean(submitted)
                  )}
                </p>
              </div>

              {/* Built-in Graphical Reasoning SVG Showcase (sanitized) */}
              {(() => {
                const safeStemSvg = currentQuestion.svgGraphic
                  ? sanitizeSvg(currentQuestion.svgGraphic)
                  : undefined;
                if (!safeStemSvg) return null;
                return (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-5 sm:p-6">
                    <div
                      className="flex w-full items-center justify-center text-[var(--text-primary)] [&_svg]:h-auto [&_svg]:max-w-full"
                      dangerouslySetInnerHTML={{
                        __html: safeStemSvg,
                      }}
                    />
                  </div>
                );
              })()}

              {/* Options List / Grid */}
              <div
                className={cn(
                  "mt-3 grid gap-2 md:mt-6 md:gap-3",
                  hasSvgOptions ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                )}
              >
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = submitted
                    ? submitted.attempt.selected === opt.key
                    : selected === opt.key;
                  const isCorrectOpt = opt.key === currentQuestion.answer;
                  const isFirstOnly =
                    firstSelected === opt.key &&
                    ((submitted && submitted.attempt.selected !== opt.key) ||
                      (!submitted && selected !== opt.key));

                  let borderStyle = "var(--border-subtle)";
                  let bgStyle = "var(--bg-surface)";

                  if (submitted) {
                    if (isCorrectOpt) {
                      borderStyle = "var(--success)";
                      bgStyle =
                        "color-mix(in srgb, var(--success) 8%, var(--bg-surface))";
                    } else if (isChosen && !isCorrectOpt) {
                      borderStyle = "var(--danger)";
                      bgStyle =
                        "color-mix(in srgb, var(--danger) 8%, var(--bg-surface))";
                    }
                  } else if (isChosen) {
                    borderStyle = "var(--accent-primary)";
                    bgStyle = "var(--accent-soft)";
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={Boolean(submitted) || submitting}
                      aria-pressed={isChosen}
                      onClick={() => {
                        if (mobile) {
                          try { navigator.vibrate?.(10); } catch { /* Optional WebView feedback. */ }
                        }
                        handleSelectOption(opt.key);
                      }}
                      style={{
                        borderColor: borderStyle,
                        background: bgStyle,
                      }}
                      className={cn(
                        "group relative flex max-md:min-h-[52px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all md:items-start md:gap-3.5 md:p-4",
                        !submitted &&
                          "hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/45"
                      )}
                    >
                      <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors",
                            submitted && isCorrectOpt
                              ? "border-[var(--success)] bg-[var(--success)] text-[var(--bg-surface)]"
                              : submitted && isChosen && !isCorrectOpt
                              ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--bg-surface)]"
                              : isChosen
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] group-hover:border-[var(--border-strong)]"
                          )}
                        >
                          {opt.key}
                        </span>
                        {!mobile && !submitted && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {idx + 1}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {(() => {
                          const safeOptSvg = opt.svg ? sanitizeSvg(opt.svg) : undefined;
                          if (!safeOptSvg) return null;
                          return (
                            <div
                              className="mb-2.5 flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 text-[var(--text-primary)]"
                              dangerouslySetInnerHTML={{ __html: safeOptSvg }}
                            />
                          );
                        })()}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm leading-6 text-[var(--text-primary)]">
                            {opt.text}<ExamImages paths={opt.image ? [opt.image] : []} label="试题图片" />
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isFirstOnly && (
                              <Badge tone="warning">初选</Badge>
                            )}
                            {submitted && isCorrectOpt && (
                              <Badge tone="success">
                                <CheckCircle2 className="size-3" />
                                正确答案
                              </Badge>
                            )}
                            {submitted && isChosen && !isCorrectOpt && (
                              <Badge tone="danger">
                                <XCircle className="size-3" />
                                你的选择
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Pre-Submit Action Dock: Confidence Selector + Submit / Strategic Skip */}
              {mobile && (
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span className="min-w-0">{currentQuestion.source} · 基准 {stdTime}s {flipCount > 0 && `· 已改选 ${flipCount} 次`}</span>
                  {selected && !submitted && <Button size="sm" variant="ghost" className="shrink-0" disabled={submitting} onClick={() => void submitAttempt("skip")}>跳过</Button>}
                  <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setCoachOpen(true)}><Bot size={15} />AI 教练</Button>
                </div>
              )}
              {!mobile && !submitted && (
                <div className="mt-6 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Confidence Calibration (Q/W/E) */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-1 text-xs font-medium text-[var(--text-secondary)]">
                        置信度标定：
                      </span>
                      {CONFIDENCE_OPTIONS.map((item) => {
                        const active = confidence === item.value;
                        const activeColor =
                          item.tone === "success"
                            ? "var(--success)"
                            : item.tone === "warning"
                            ? "var(--warning)"
                            : "var(--danger)";
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => setConfidence(item.value)}
                            style={
                              active
                                ? {
                                    borderColor: activeColor,
                                    background: `color-mix(in srgb, ${activeColor} 10%, var(--bg-surface))`,
                                    color: activeColor,
                                  }
                                : undefined
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                              active
                                ? "font-semibold"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            )}
                          >
                            <Kbd>{item.hotkey}</Kbd>
                            <span>{item.label}</span>
                            <span className="hidden text-[11px] opacity-75 sm:inline">
                              · {item.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Submit & Strategic Skip Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        variant="secondary"
                        onClick={() => void submitAttempt("skip")}
                        disabled={submitting}
                        title="训练考场 10 秒果断弃题，不陷入时间黑洞"
                      >
                        <FastForward className="size-4" />
                        战略跳过
                        <Kbd>S</Kbd>
                      </Button>

                      <Button
                        variant="primary"
                        onClick={() => void submitAttempt("answer")}
                        disabled={!selected}
                        loading={submitting}
                      >
                        提交核验
                        <Kbd className="border-white/25 bg-black/15 text-current">
                          Enter
                        </Kbd>
                      </Button>
                    </div>
                  </div>

                  {/* Compact Keyboard Legend */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                      <Keyboard className="size-3.5" />
                      全键盘疾速流
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Kbd>A</Kbd>~<Kbd>D</Kbd> 或 <Kbd>1</Kbd>~<Kbd>4</Kbd>{" "}
                      选答案
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Kbd>Q</Kbd>
                      <Kbd>W</Kbd>
                      <Kbd>E</Kbd> 设置信度
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Kbd>S</Kbd> 战略跳过
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Kbd>Enter</Kbd> 提交 / 下一题
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {mobile && !coachOpen && (
            <div className="mobile-dock">
              <button className="flex min-w-14 flex-col items-center text-xs font-semibold" disabled={submitting} onClick={() => setSheet("answers")}>
                答题卡<span className="font-mono text-[11px] text-[var(--text-secondary)]">{currentIndex + 1}/{filteredQuestions.length}</span>
              </button>
              {submitted ? (
                <Button variant="secondary" size="sm" onClick={() => analysisRef.current?.scrollIntoView({ block: "start" })}>查看解析</Button>
              ) : (
                <div role="group" aria-label="置信度" className="grid min-w-0 flex-1 grid-cols-3 rounded-xl bg-[var(--bg-elevated)] p-0.5">
                  {CONFIDENCE_OPTIONS.map(({ value, label }) => (
                    <button key={value} aria-pressed={confidence === value} disabled={submitting}
                      className="rounded-[10px] text-xs font-medium text-[var(--text-secondary)] aria-pressed:bg-[var(--bg-surface)] aria-pressed:font-semibold aria-pressed:text-[var(--accent-primary)] aria-pressed:shadow-sm"
                      onClick={() => setConfidence(value)}>{value === "hesitant" ? "纠结" : label}</button>
                  ))}
                </div>
              )}
              <Button className="min-h-11 min-w-[86px] !px-2" loading={submitting} disabled={sprintLoading}
                onClick={() => submitted ? handleNextQuestion() : void submitAttempt(selected ? "answer" : "skip")}>
                {submitted ? "下一题" : selected ? "提交答案" : "跳过"}
              </Button>
            </div>
          )}

          {/* Post-Submit Verdict + Root Cause Attribution + 3-Layer Anti-Hindsight Analysis */}
          {submitted && (
            <div ref={analysisRef} className="scroll-mt-20 space-y-5">
              {/* Verdict Banner */}
              <Card
                className="!p-5"
                style={{
                  borderColor: submitted.attempt.isSkipped
                    ? "color-mix(in srgb, var(--accent-primary) 35%, transparent)"
                    : submitted.attempt.isCorrect &&
                      submitted.attempt.confidence === "sure"
                    ? "color-mix(in srgb, var(--success) 38%, transparent)"
                    : submitted.attempt.isCorrect
                    ? "color-mix(in srgb, var(--warning) 42%, transparent)"
                    : "color-mix(in srgb, var(--danger) 38%, transparent)",
                  background: submitted.attempt.isSkipped
                    ? "color-mix(in srgb, var(--accent-primary) 5%, var(--bg-surface))"
                    : submitted.attempt.isCorrect &&
                      submitted.attempt.confidence === "sure"
                    ? "color-mix(in srgb, var(--success) 5%, var(--bg-surface))"
                    : submitted.attempt.isCorrect
                    ? "color-mix(in srgb, var(--warning) 6%, var(--bg-surface))"
                    : "color-mix(in srgb, var(--danger) 5%, var(--bg-surface))",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {submitted.attempt.isSkipped ? (
                        <FastForward className="size-5 text-[var(--accent-primary)]" />
                      ) : submitted.attempt.isCorrect &&
                        submitted.attempt.confidence === "sure" ? (
                        <CheckCircle2 className="size-5 text-[var(--success)]" />
                      ) : submitted.attempt.isCorrect ? (
                        <ShieldAlert className="size-5 text-[var(--warning)]" />
                      ) : (
                        <XCircle className="size-5 text-[var(--danger)]" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">
                          {submitted.attempt.isSkipped
                            ? "战略跳过已记录 · 保住考场时间预算"
                            : submitted.attempt.isCorrect &&
                              submitted.attempt.confidence === "sure"
                            ? "稳健命中 · 真实掌握"
                            : submitted.attempt.isCorrect &&
                              submitted.attempt.confidence === "guess"
                            ? "蒙对伪掌握已被戳破！"
                            : submitted.attempt.isCorrect
                            ? "纠结命中 · 稳定性待加固"
                            : `本题失分 · 正确答案 ${currentQuestion.answer}`}
                        </h3>
                        {submitted.fsrsEnrolled && (
                          <Badge
                            tone={
                              submitted.attempt.isCorrect ? "warning" : "danger"
                            }
                          >
                            已自动入队 FSRS
                          </Badge>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span className="font-mono tabular-nums">
                          用时 {submitted.attempt.timeSpentSec}s / 基准{" "}
                          {submitted.attempt.standardTimeSec}s（
                          {submitted.attempt.timeSpentSec <=
                          submitted.attempt.standardTimeSec
                            ? `节省 ${(
                                submitted.attempt.standardTimeSec -
                                submitted.attempt.timeSpentSec
                              ).toFixed(1)}s`
                            : `超时 +${(
                                submitted.attempt.timeSpentSec -
                                submitted.attempt.standardTimeSec
                              ).toFixed(1)}s`}
                          ）
                        </span>

                        {submitted.attempt.flipCount > 0 && (
                          <span
                            className="font-medium"
                            style={{
                              color:
                                submitted.attempt.flipOutcome === "right_to_wrong"
                                  ? "var(--danger)"
                                  : submitted.attempt.flipOutcome ===
                                    "wrong_to_right"
                                  ? "var(--success)"
                                  : "var(--warning)",
                            }}
                          >
                            改选审计：{submitted.attempt.firstSelected} →{" "}
                            {submitted.attempt.selected}（
                            {submitted.attempt.flipOutcome === "right_to_wrong"
                              ? "从对改错，痛失分数！"
                              : submitted.attempt.flipOutcome === "wrong_to_right"
                              ? "从错改对，复核立功"
                              : submitted.attempt.flipOutcome === "wrong_to_wrong"
                              ? "从错改错，无效纠结"
                              : "改回初选"}
                            ）
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!showRootCausePanel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRootCauseOnCorrect(true)}
                      >
                        <Tag className="size-3.5" />
                        补充错因标签
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setCoachOpen(true)}
                    >
                      <MessageSquare className="size-3.5" />
                      AI 教练追问
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleNextQuestion}>
                      下一题
                      <Kbd className="border-white/25 bg-black/15 text-current">
                        Enter
                      </Kbd>
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Precision Knowledge Star Mapping -> 3D Galaxy Deep-Link */}
              <KnowledgeStarChips
                question={currentQuestion}
                variant={submitted.attempt.isCorrect ? "correct" : "wrong"}
                from="xingce"
                prefix={
                  submitted.attempt.isSkipped
                    ? "跳过题对应知识点 · 点开直达云图"
                    : undefined
                }
              />

              <OfficialAnalysis question={currentQuestion} />

              {/* Micro-Granular Root Cause Attribution Chips */}
              {showRootCausePanel && (
                <Card className="!p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Tag className="size-4 text-[var(--accent-primary)]" />
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        微颗粒错因归因（点击即同步 FSRS 队列）
                      </h3>
                    </div>
                    {rootCauseSavedTip && (
                      <Badge tone="success">{rootCauseSavedTip}</Badge>
                    )}
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {ROOT_CAUSE_KEYS.map((tag) => {
                      const meta = ROOT_CAUSE_META[tag];
                      const active = selectedRootCause === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={rootCauseSaving}
                          onClick={() => void handleTagRootCause(tag)}
                          style={
                            active
                              ? {
                                  borderColor: meta.color,
                                  background: `color-mix(in srgb, ${meta.color} 13%, var(--bg-surface))`,
                                  color: "var(--text-primary)",
                                }
                              : undefined
                          }
                          className={cn(
                            "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-all",
                            active
                              ? "font-semibold shadow-xs"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          <span
                            className="size-2 rounded-full"
                            style={{ background: meta.color }}
                          />
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedRootCause && (
                    <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                      <Target className="mt-0.5 size-3.5 shrink-0 text-[var(--accent-primary)]" />
                      <span>
                        <strong className="text-[var(--text-primary)]">
                          考场防踩坑处方：
                        </strong>
                        {ROOT_CAUSE_META[selectedRootCause].tip}
                      </span>
                    </div>
                  )}
                </Card>
              )}

              {/* Three-Layer Anti-Hindsight Analysis Card */}
              <Card className="space-y-6 !p-5 sm:!p-6">
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <Layers className="size-4 text-[var(--accent-primary)]" />
                      三层反马后炮思维链解析
                    </span>
                  }
                  description="拒绝冗长书本废话，只保留考场前 5 秒条件反射、极简破题路径与命题人干扰项解剖。"
                />

                {/* Layer 1: ⚡ 考场 5 秒起手式 */}
                <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--accent-primary)] uppercase">
                      <Zap className="size-4" />
                      <span>Layer 1 · ⚡ 考场 5 秒起手式</span>
                    </div>
                    <Badge tone="primary">条件反射触发器</Badge>
                  </div>

                  {currentQuestion.analysis.triggerKeywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-[var(--text-muted)]">
                        核心触发词：
                      </span>
                      {currentQuestion.analysis.triggerKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border px-2 py-0.5 text-xs font-semibold"
                          style={{
                            borderColor:
                              "color-mix(in srgb, var(--accent-primary) 26%, transparent)",
                            background: "var(--accent-soft)",
                            color: "var(--accent-primary)",
                          }}
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="mt-3 text-sm leading-7 text-[var(--text-primary)]">
                    {currentQuestion.analysis.trigger5s}
                  </p>
                </section>

                {/* Layer 2: 🚀 实战极简破题路径 */}
                <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--success)] uppercase">
                    <Flame className="size-4" />
                    <span>Layer 2 · 🚀 实战极简破题路径</span>
                  </div>

                  <p className="mt-3 text-sm leading-7 whitespace-pre-line text-[var(--text-primary)]">
                    {currentQuestion.analysis.fastSolve}
                  </p>

                  {currentQuestion.analysis.fastFormula && (
                    <div className="mt-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-xs leading-6 text-[var(--text-primary)]">
                      <span className="mr-2 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                        FAST FORMULA
                      </span>
                      <span>{currentQuestion.analysis.fastFormula}</span>
                    </div>
                  )}
                </section>

                {/* Layer 3: 🎯 命题人干扰项解剖 */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--warning)] uppercase">
                    <Crosshair className="size-4" />
                    <span>Layer 3 · 🎯 命题人干扰项解剖</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {OPTION_KEYS.map((key) => {
                      const trapText = currentQuestion.analysis.traps[key];
                      const isAnswer = key === currentQuestion.answer;
                      const isUserWrong =
                        submitted.attempt.selected === key && !isAnswer;
                      return (
                        <div
                          key={key}
                          className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
                          style={{
                            borderColor: isAnswer
                              ? "color-mix(in srgb, var(--success) 35%, transparent)"
                              : isUserWrong
                              ? "color-mix(in srgb, var(--danger) 35%, transparent)"
                              : "var(--border-subtle)",
                            background: isAnswer
                              ? "color-mix(in srgb, var(--success) 5%, var(--bg-surface))"
                              : isUserWrong
                              ? "color-mix(in srgb, var(--danger) 5%, var(--bg-surface))"
                              : "var(--bg-surface)",
                          }}
                        >
                          <span
                            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold"
                            style={{
                              background: isAnswer
                                ? "var(--success)"
                                : isUserWrong
                                ? "var(--danger)"
                                : "var(--bg-elevated)",
                              color:
                                isAnswer || isUserWrong
                                  ? "var(--bg-surface)"
                                  : "var(--text-secondary)",
                            }}
                          >
                            {key}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {isAnswer && <Badge tone="success">正解</Badge>}
                              {isUserWrong && (
                                <Badge tone="danger">你踩的坑</Badge>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-6 text-[var(--text-primary)] sm:text-[13px]">
                              {trapText}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Embedded Socratic AI Coach Slide-Over Drawer */}
      {coachOpen && currentQuestion && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="苏格拉底式 AI 教练"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
            onClick={() => setCoachOpen(false)}
          />

          {/* Drawer Sheet */}
          <aside className="relative z-10 flex h-full max-md:pt-[env(safe-area-inset-top)] max-md:pb-[env(safe-area-inset-bottom)] w-full max-w-lg flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bot className="size-4 text-[var(--accent-primary)]" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    苏格拉底式 AI 考公教练
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  当前题目：{XINGCE_MODULE_META[currentQuestion.module].shortLabel}{" "}
                  · {currentQuestion.subType}
                  {submitted
                    ? `（已选 ${submitted.attempt.selected} / 正解 ${currentQuestion.answer}）`
                    : selected
                    ? `（预选 ${selected}）`
                    : "（未作答）"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCoachOpen(false)}
                aria-label="关闭 AI 教练"
              >
                <X className="size-4" />
              </Button>
            </div>

            {/* Mode Switcher */}
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-5 py-3">
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                <button
                  type="button"
                  onClick={() => setCoachMode("socratic")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    coachMode === "socratic"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <HelpCircle className="size-3.5" />
                  苏格拉底反问引导
                </button>
                <button
                  type="button"
                  onClick={() => setCoachMode("direct")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    coachMode === "direct"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <Zap className="size-3.5" />
                  极简直给 3 步结论
                </button>
              </div>
            </div>

            {/* Chat Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {coachMessages.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4 text-xs leading-6 text-[var(--text-secondary)]">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {coachMode === "socratic"
                        ? "当前处于「苏格拉底反问引导」模式"
                        : "当前处于「极简直给 3 步结论」模式"}
                    </p>
                    <p className="mt-1">
                      {coachMode === "socratic"
                        ? "我不会直接剧透套话，而是用精准追问帮你暴露思维盲区，让你自己推导出 5 秒起手式。"
                        : "直接压缩为 3 步考场可执行结论：起手特征、极简破题、命题陷阱排雷。"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      一键快速追问：
                    </p>
                    {coachStarterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendCoachPrompt(prompt)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/50"
                      >
                        <span>{prompt}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                coachMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col gap-1",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-6 whitespace-pre-wrap",
                        msg.role === "user"
                          ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--text-primary)]"
                      )}
                    >
                      {msg.content}
                    </div>
                    {msg.role === "assistant" && (
                      <>
                        <span className="px-1 text-[10px] text-[var(--text-muted)]">
                          {msg.mode === "socratic"
                            ? "苏格拉底引导"
                            : "极简 3 步结论"}{" "}
                          · {msg.usedAi ? "云端大模型" : "本地教研教练引擎"}
                        </span>
                        {msg.suggestedFollowUps &&
                          msg.suggestedFollowUps.length > 0 && (
                            <div className="mt-1.5 flex max-w-[92%] flex-wrap gap-1.5">
                              {msg.suggestedFollowUps.map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  disabled={coachLoading}
                                  onClick={() => {
                                    const switchDirect =
                                      chip.includes("直给");
                                    if (switchDirect) {
                                      setCoachMode("direct");
                                    }
                                    void sendCoachPrompt(
                                      chip,
                                      switchDirect ? "direct" : undefined
                                    );
                                  }}
                                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-left text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                                >
                                  {chip}
                                </button>
                              ))}
                            </div>
                          )}
                      </>
                    )}
                  </div>
                ))
              )}

              {coachLoading && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <ProgressBar value={65} className="w-24" />
                  <span>正在拆解命题逻辑...</span>
                </div>
              )}
              <div ref={coachEndRef} />
            </div>

            {/* Drawer Input Dock */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendCoachPrompt(coachInput);
              }}
              className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !mobile && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void sendCoachPrompt(coachInput);
                    }
                  }}
                  placeholder={mobile ? "输入你的卡壳点或纠结选项…" : "输入你的卡壳点或纠结选项（Enter 发送，Shift+Enter 换行）..."}
                  className="flex-1 text-xs leading-relaxed"
                />
                <Button
                  type="submit"
                  size="icon"
                  loading={coachLoading}
                  disabled={!coachInput.trim()}
                  aria-label="发送给 AI 教练"
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}

export default XingceArena;
