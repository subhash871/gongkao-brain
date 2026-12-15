"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookMarked,
  BookOpenText,
  BookmarkCheck,
  BookmarkPlus,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Database,
  Flame,
  HeartHandshake,
  History,
  Infinity as InfinityIcon,
  Keyboard,
  Layers,
  Link2,
  LoaderCircle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Shapes,
  ShieldAlert,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { ExamImages, OfficialAnalysis } from "@/components/ui/ExamContent";
import { KnowledgeStarChips } from "@/components/ui/KnowledgeStarChips";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Kbd,
  ProgressBar,
  SectionTitle,
  type Tone,
} from "@/components/ui/primitives";
import {
  FIGURE_FLASH_ITEMS,
  POLITICS_TRAP_ITEMS,
  WORD_PAIR_ITEMS,
} from "@/data/drills-data";
import {
  generateDeterministicSpeedCalc,
  type SpeedCalcItem,
} from "@/lib/math-verifier";
import {
  findStarsForDrillItem,
  findStarsForQuestion,
  type MatchedStarSummary,
} from "@/lib/star-matcher";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { cn } from "@/lib/utils";
import type {
  DrillRecord,
  FigureFlashItem,
  OptionKey,
  PoliticsTrapItem,
  WordPairItem,
  XingceModule,
  XingceQuestion,
} from "@/types/domain";

type DrillType = DrillRecord["drillType"];
type SourceMode = "bank" | "classic";
type SpeedCalcFilter = "mixed" | SpeedCalcItem["category"];
type WordPairFilter = "mixed" | "chengyu";
type PoliticsFilter = "mixed" | "policy" | "mazhe";
type FigureLimitMs = 5000 | 15000 | null;
type ReviewFilterTab = "auto" | "wrong" | "all";

interface DrillBankQuestion extends XingceQuestion {
  matchedStars: MatchedStarSummary[];
}

interface DrillPoolResponse {
  ok: boolean;
  dojo: DrillType;
  subFilter: string;
  poolTotal: number;
  cycled: boolean;
  questions: DrillBankQuestion[];
  error?: string;
}

interface SavedMaterialItem {
  id: string;
  topic: string;
  quote: string;
  usage: string;
  createdAt: string;
}

interface DrillReviewLogEntry {
  id: string;
  questionId: string;
  dojo: DrillType;
  dojoLabel: string;
  sourceMode: SourceMode;
  summary: string;
  yourChoice: string;
  correctChoice: string;
  isCorrect: boolean;
  timedOut: boolean;
  elapsedMs: number;
  matchedStars: MatchedStarSummary[];
  createdAt: string;
  bankMeta?: {
    module: XingceModule;
    subType: string;
    selected: OptionKey | "SKIP";
    standardTimeSec: number;
  };
}

const REVIEW_LOG_STORAGE_KEY = "gk_drills_review_log_v2";
const REVIEW_LOG_MAX_ENTRIES = 80;
const PRELOAD_THRESHOLD = 4;
const BANK_BATCH_SIZE = 12;
const CLASSIC_SPEED_BATCH_SIZE = 12;
const MAX_SEEN_IDS = 400;
const MILESTONE_STEP = 10;

const DOJO_META: {
  id: DrillType;
  title: string;
  shortTitle: string;
  subtitle: string;
  tag: string;
  icon: typeof Calculator;
}[] = [
  {
    id: "speed_calc",
    title: "资料分析速算道场",
    shortTitle: "速算道场",
    subtitle: "真题材料无限抽 + 百化分/截位/比重差无限心算",
    tag: "∞ 真题+微卡",
    icon: Calculator,
  },
  {
    id: "figure_flash",
    title: "图推识图闪击道场",
    shortTitle: "图推闪击",
    subtitle: "高清原图 15s 实战 / 5s 特征树极限压迫无限流",
    tag: "∞ 极速闪击",
    icon: Shapes,
  },
  {
    id: "word_pair",
    title: "言语易混词 & 逻辑填空剧场",
    shortTitle: "词义剧场",
    subtitle: "国省考逻辑填空真题 + 高频词四维辨析矩阵",
    tag: "∞ 逻辑填空",
    icon: BookOpenText,
  },
  {
    id: "politics_trap",
    title: "政治理论 & 时政排雷场",
    shortTitle: "政治排雷",
    subtitle: "新大纲政治真题 + 定语排雷 + 申论素材弹药库",
    tag: "∞ 申论联动",
    icon: ShieldAlert,
  },
];

const DOJO_LABEL_MAP: Record<DrillType, string> = {
  speed_calc: "速算道场",
  figure_flash: "图推闪击",
  word_pair: "词义剧场",
  politics_trap: "政治排雷",
};

const SPEED_CALC_FILTERS: { id: SpeedCalcFilter; label: string }[] = [
  { id: "mixed", label: "综合混练" },
  { id: "baihuafen", label: "百化分" },
  { id: "zengzhangliang", label: "增长量" },
  { id: "jiewei", label: "截位直除" },
  { id: "bizhongcha", label: "两期比重差" },
];

const WORD_PAIR_FILTERS: { id: WordPairFilter; label: string }[] = [
  { id: "mixed", label: "全部逻辑填空" },
  { id: "chengyu", label: "高频成语专项" },
];

const POLITICS_FILTERS: { id: PoliticsFilter; label: string }[] = [
  { id: "mixed", label: "全部政治理论" },
  { id: "policy", label: "政策与经济" },
  { id: "mazhe", label: "马哲原理" },
];

const FIGURE_LIMIT_OPTIONS: {
  value: FigureLimitMs;
  label: string;
  hint: string;
}[] = [
  { value: 5000, label: "5s 极限", hint: "第一顺位条件反射" },
  { value: 15000, label: "15s 实战", hint: "真题高清原图四选一" },
  { value: null, label: "不限时", hint: "深度推演规律" },
];

const BAIHUAFEN_REFERENCE: {
  n: number;
  frac: string;
  pct: string;
  plusOne: string;
  minusOne: string;
  tip?: string;
}[] = [
  { n: 2, frac: "1/2", pct: "50.0%", plusOne: "÷ 3", minusOne: "÷ 1", tip: "基石" },
  { n: 3, frac: "1/3", pct: "33.3%", plusOne: "÷ 4", minusOne: "÷ 2", tip: "极高频" },
  { n: 4, frac: "1/4", pct: "25.0%", plusOne: "÷ 5", minusOne: "÷ 3", tip: "极高频" },
  { n: 5, frac: "1/5", pct: "20.0%", plusOne: "÷ 6", minusOne: "÷ 4", tip: "极高频" },
  { n: 6, frac: "1/6", pct: "16.7%", plusOne: "÷ 7", minusOne: "÷ 5", tip: "记 16.7" },
  { n: 7, frac: "1/7", pct: "14.3%", plusOne: "÷ 8", minusOne: "÷ 6", tip: "7 ↔ 14.3 互换" },
  { n: 8, frac: "1/8", pct: "12.5%", plusOne: "÷ 9", minusOne: "÷ 7", tip: "8 ↔ 12.5 必背" },
  { n: 9, frac: "1/9", pct: "11.1%", plusOne: "÷ 10", minusOne: "÷ 8", tip: "9 ↔ 11.1 互换" },
  { n: 10, frac: "1/10", pct: "10.0%", plusOne: "÷ 11", minusOne: "÷ 9", tip: "十进基准" },
  { n: 11, frac: "1/11", pct: "9.1%", plusOne: "÷ 12", minusOne: "÷ 10", tip: "11 ↔ 9.1 互换" },
  { n: 12, frac: "1/12", pct: "8.3%", plusOne: "÷ 13", minusOne: "÷ 11", tip: "12 ↔ 8.3 互换" },
  { n: 13, frac: "1/13", pct: "7.7%", plusOne: "÷ 14", minusOne: "÷ 12", tip: "13 ↔ 7.7 互换" },
  { n: 14, frac: "1/14", pct: "7.1%", plusOne: "÷ 15", minusOne: "÷ 13", tip: "14 ↔ 7.1 互换" },
  { n: 15, frac: "1/15", pct: "6.7%", plusOne: "÷ 16", minusOne: "÷ 14", tip: "记 6.7%" },
  { n: 16, frac: "1/16", pct: "6.25%", plusOne: "÷ 17", minusOne: "÷ 15", tip: "1/8 的一半" },
  { n: 17, frac: "1/17", pct: "5.9%", plusOne: "÷ 18", minusOne: "÷ 16", tip: "17 ↔ 5.9" },
  { n: 18, frac: "1/18", pct: "5.6%", plusOne: "÷ 19", minusOne: "÷ 17", tip: "18 ↔ 5.6" },
  { n: 19, frac: "1/19", pct: "5.3%", plusOne: "÷ 20", minusOne: "÷ 18", tip: "19 ↔ 5.3" },
  { n: 20, frac: "1/20", pct: "5.0%", plusOne: "÷ 21", minusOne: "÷ 19", tip: "收尾整数" },
];

function shuffleWithBoundaryGuard<T extends { id: string }>(
  items: readonly T[],
  avoidFirstId?: string
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirstId && copy.length > 1 && copy[0].id === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (copy.length - 1));
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }
  return copy;
}

function createSpeedCalcBatch(
  filter: SpeedCalcFilter,
  size = CLASSIC_SPEED_BATCH_SIZE
): SpeedCalcItem[] {
  const list: SpeedCalcItem[] = [];
  for (let i = 0; i < size; i++) {
    list.push(generateDeterministicSpeedCalc(filter));
  }
  return list;
}

function formatMs(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(2)}s`;
}

function summarizeText(raw: string, maxLen = 76): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen)}…`;
}

function buildCleanPoliticalQuote(item: PoliticsTrapItem): string {
  const rightOpt = item.options.find((o) => o.key === item.answer);
  if (!rightOpt) return item.statement;
  const blankRegex = /_{2,}|（\s*）|\(\s*\)/;
  if (blankRegex.test(item.statement)) {
    return item.statement.replace(blankRegex, `【${rightOpt.text}】`);
  }
  return `${item.statement}（核心定位：${rightOpt.text}）`;
}

function extractBankPoliticsMaterial(q: DrillBankQuestion): {
  topic: string;
  quote: string;
  usage: string;
} {
  const rightOpt = q.options.find((o) => o.key === q.answer);
  const cleanStem = q.stem.replace(/\s+/g, " ").trim();
  const shortStem =
    cleanStem.length > 26 ? `${cleanStem.slice(0, 26)}…` : cleanStem;
  const topic = `${q.subType || "政治理论"} · ${shortStem}`;
  const rightText = rightOpt?.text?.trim() ?? "";

  const blankRegex = /_{2,}|（\s*）|\(\s*\)/;
  let quote: string;
  if (rightText && blankRegex.test(cleanStem)) {
    quote = cleanStem.replace(blankRegex, `【${rightText}】`);
  } else if (rightText) {
    quote = `${cleanStem} —— 核心正选（${q.answer}）：${rightText}`;
  } else {
    quote = cleanStem;
  }

  const candidates = [
    q.analysis?.fastSolve?.trim(),
    q.analysis?.trigger5s?.trim(),
    q.officialAnalysis?.trim(),
  ].filter((s): s is string => Boolean(s && s.length >= 12));

  const usage =
    candidates[0]?.replace(/\s+/g, " ").slice(0, 280) ??
    `围绕「${q.subType || "政治理论"}」核心要点，可直接转化为申论大作文论据或对策段落规范化表述。`;

  return {
    topic: topic.slice(0, 110),
    quote: quote.slice(0, 900),
    usage: usage.slice(0, 560),
  };
}

/**
 * Highlights blank slots (____ or （ ）) and inserts revealed answer words when answered.
 * Supports multi-blank logic fill-in-the-blank stems cleanly without replacing trailing question parentheses.
 */
function renderSentenceWithBlank(sentence: string, revealedText?: string) {
  const hasUnderscore = /_{2,}/.test(sentence);
  const splitRegex = hasUnderscore ? /(_{2,})/g : /(（\s*）|\(\s*\))/g;
  const testRegex = hasUnderscore ? /^_{2,}$/ : /^(?:（\s*）|\(\s*\))$/;

  const parts = sentence.split(splitRegex);
  if (parts.length === 1) return sentence;

  const blankCount = parts.filter((p) => testRegex.test(p)).length;
  const revealedTokens = revealedText
    ? revealedText
        .trim()
        .split(/[\s\u3000、，,/]+/)
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  let blankIdx = 0;
  return parts.map((part, idx) => {
    if (testRegex.test(part)) {
      const currentBlank = blankIdx++;
      let displayWord: string | undefined;
      if (revealedText) {
        if (blankCount > 1 && revealedTokens.length === blankCount) {
          displayWord = revealedTokens[currentBlank];
        } else if (blankCount > 1 && revealedTokens[currentBlank]) {
          displayWord = revealedTokens[currentBlank];
        } else {
          displayWord = revealedText;
        }
      }
      return (
        <span
          key={idx}
          className={cn(
            "mx-1 inline-flex min-w-[4.25rem] items-center justify-center rounded-md border-b-2 px-2.5 py-0.5 font-sans text-base font-bold align-baseline",
            displayWord
              ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_12%,var(--bg-surface))] text-[var(--success)]"
              : "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
          )}
        >
          {displayWord ?? ` 空${blankCount > 1 ? currentBlank + 1 : ""} `}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function loadReviewLogFromStorage(): DrillReviewLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REVIEW_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DrillReviewLogEntry =>
          Boolean(item && typeof item === "object" && typeof item.id === "string")
      )
      .slice(0, REVIEW_LOG_MAX_ENTRIES);
  } catch {
    return [];
  }
}

function saveReviewLogToStorage(entries: DrillReviewLogEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      REVIEW_LOG_STORAGE_KEY,
      JSON.stringify(entries.slice(0, REVIEW_LOG_MAX_ENTRIES))
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function MicroDrillsGym() {
  // Active dojo, source mode (default = real SQLite question bank infinite stream), & subFilters
  const [activeDojo, setActiveDojo] = useState<DrillType>("speed_calc");
  const [sourceMode, setSourceMode] = useState<SourceMode>("bank");

  const [speedCategory, setSpeedCategory] = useState<SpeedCalcFilter>("mixed");
  const [wordFilter, setWordFilter] = useState<WordPairFilter>("mixed");
  const [politicsFilter, setPoliticsFilter] = useState<PoliticsFilter>("mixed");
  const [figureLimitMs, setFigureLimitMs] = useState<FigureLimitMs>(15000);
  const [showBaihuafen, setShowBaihuafen] = useState(false);

  // Real SQLite infinite pool state
  const [bankQueue, setBankQueue] = useState<DrillBankQuestion[]>([]);
  const [bankPoolTotal, setBankPoolTotal] = useState<number>(0);
  const [bankLoading, setBankLoading] = useState<boolean>(true);
  const [bankPreloading, setBankPreloading] = useState<boolean>(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [bankCycledNotice, setBankCycledNotice] = useState<boolean>(false);

  // Classic infinite micro-card queues (client-side initialized to avoid hydration mismatch)
  const [classicSpeedQueue, setClassicSpeedQueue] = useState<SpeedCalcItem[]>([]);
  const [classicFigureQueue, setClassicFigureQueue] = useState<FigureFlashItem[]>([]);
  const [classicWordQueue, setClassicWordQueue] = useState<WordPairItem[]>([]);
  const [classicPoliticsQueue, setClassicPoliticsQueue] = useState<PoliticsTrapItem[]>([]);

  // Persisted history & materials from /api/drills
  const [records, setRecords] = useState<DrillRecord[]>([]);
  const [savedMaterials, setSavedMaterials] = useState<SavedMaterialItem[]>([]);
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordSavedNote, setRecordSavedNote] = useState<string | null>(null);
  const [savingMaterialId, setSavingMaterialId] = useState<string | null>(null);
  const [savedItemIds, setSavedItemIds] = useState<Record<string, boolean>>({});
  const [copiedMatId, setCopiedMatId] = useState<string | null>(null);

  // FSRS sync state for wrong bank questions
  const [syncingFsrsId, setSyncingFsrsId] = useState<string | null>(null);
  const [fsrsSyncedIds, setFsrsSyncedIds] = useState<Record<string, boolean>>({});
  const [fsrsSyncFeedback, setFsrsSyncFeedback] = useState<{
    questionId: string;
    text: string;
  } | null>(null);

  // Persistent review log (gk_drills_review_log_v2, max 80 entries)
  const [reviewLog, setReviewLog] = useState<DrillReviewLogEntry[]>([]);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilterTab>("auto");

  // Active endless session state
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [responseTimes, setResponseTimes] = useState<number[]>([]);

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [lastAnswerMs, setLastAnswerMs] = useState<number | null>(null);
  const [showSettlement, setShowSettlement] = useState(false);
  const [paused, setPaused] = useState(false);

  // Live timer & async guards
  const [elapsedMs, setElapsedMs] = useState(0);
  const startTimeRef = useRef<number>(0);
  const pausedAccRef = useRef<number>(0);
  const answeredRef = useRef<boolean>(false);
  const lastSettledCountRef = useRef<number>(0);

  const seenIdsRef = useRef<string[]>([]);
  const fetchSeqRef = useRef<number>(0);
  const preloadingRef = useRef<boolean>(false);

  // Derive active subFilter for current dojo
  const getSubFilterForDojo = useCallback(
    (
      dojo: DrillType,
      overrides?: {
        speed?: SpeedCalcFilter;
        word?: WordPairFilter;
        politics?: PoliticsFilter;
      }
    ): string => {
      if (dojo === "speed_calc") return overrides?.speed ?? speedCategory;
      if (dojo === "word_pair") return overrides?.word ?? wordFilter;
      if (dojo === "politics_trap") return overrides?.politics ?? politicsFilter;
      return "mixed";
    },
    [politicsFilter, speedCategory, wordFilter]
  );

  const activeSubFilter = useMemo(
    () => getSubFilterForDojo(activeDojo),
    [activeDojo, getSubFilterForDojo]
  );

  // Load persisted drill records & Shenlun materials
  const loadDrillsData = useCallback(async () => {
    try {
      const res = await fetch("/api/drills", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        records?: DrillRecord[];
        savedMaterials?: SavedMaterialItem[];
      };
      if (Array.isArray(data.records)) setRecords(data.records);
      if (Array.isArray(data.savedMaterials)) setSavedMaterials(data.savedMaterials);
    } catch {
      // Quiet fallback if offline
    }
  }, []);

  // Fetch a batch of 12 real questions from SQLite pool
  const fetchBankBatch = useCallback(
    async (
      dojo: DrillType,
      subFilter: string,
      mode: "replace" | "append",
      seq: number
    ) => {
      if (mode === "append") {
        if (preloadingRef.current) return;
        preloadingRef.current = true;
        setBankPreloading(true);
      } else {
        preloadingRef.current = false;
        setBankPreloading(false);
        setBankLoading(true);
        setBankError(null);
        setBankCycledNotice(false);
      }

      try {
        const excludeList =
          mode === "replace" ? [] : seenIdsRef.current.slice(-MAX_SEEN_IDS);
        const params = new URLSearchParams({
          dojo,
          subFilter,
          limit: String(BANK_BATCH_SIZE),
        });
        if (excludeList.length > 0) {
          params.set("excludeIds", excludeList.join(","));
        }

        const res = await fetch(`/api/drills/pool?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as DrillPoolResponse | null;
        if (fetchSeqRef.current !== seq) return;

        if (!res.ok || !data?.ok || !Array.isArray(data.questions)) {
          if (mode === "replace") {
            setBankError(
              data?.error ?? "加载真题池失败，请重试或一键切换「特训微卡无限流」"
            );
            setBankQueue([]);
          }
          return;
        }

        const enriched: DrillBankQuestion[] = data.questions.map((q) => ({
          ...q,
          matchedStars:
            Array.isArray(q.matchedStars) && q.matchedStars.length > 0
              ? q.matchedStars
              : findStarsForQuestion(q, 3),
        }));

        setBankPoolTotal(
          typeof data.poolTotal === "number" ? data.poolTotal : enriched.length
        );

        if (data.cycled) {
          // Full pool cycled -> clear seenIdsRef and begin a fresh shuffled cycle
          seenIdsRef.current = enriched.map((q) => q.id).slice(-MAX_SEEN_IDS);
          if (mode === "append") {
            setBankCycledNotice(true);
          }
        } else {
          const combined =
            mode === "replace"
              ? enriched.map((q) => q.id)
              : [...seenIdsRef.current, ...enriched.map((q) => q.id)];
          const dedupedReversed: string[] = [];
          const seenSet = new Set<string>();
          for (let i = combined.length - 1; i >= 0; i--) {
            const id = combined[i];
            if (!seenSet.has(id)) {
              seenSet.add(id);
              dedupedReversed.push(id);
            }
          }
          seenIdsRef.current = dedupedReversed.reverse().slice(-MAX_SEEN_IDS);
        }

        if (mode === "replace") {
          setBankQueue(enriched);
        } else if (enriched.length > 0) {
          setBankQueue((prev) => {
            const recentTail = new Set(prev.slice(-10).map((q) => q.id));
            const uniqueNext = enriched.filter((q) => !recentTail.has(q.id));
            const toAppend = [
              ...(uniqueNext.length > 0 ? uniqueNext : enriched),
            ];
            const lastPrevId = prev[prev.length - 1]?.id;
            if (
              lastPrevId &&
              toAppend.length > 1 &&
              toAppend[0].id === lastPrevId
            ) {
              [toAppend[0], toAppend[1]] = [toAppend[1], toAppend[0]];
            }
            return [...prev, ...toAppend];
          });
        }
      } catch {
        if (fetchSeqRef.current !== seq) return;
        if (mode === "replace") {
          setBankError("无法连接本地题库接口，请稍后重试或切换特训微卡模式");
          setBankQueue([]);
        }
      } finally {
        if (fetchSeqRef.current === seq) {
          if (mode === "append") {
            preloadingRef.current = false;
            setBankPreloading(false);
          } else {
            setBankLoading(false);
          }
        }
      }
    },
    []
  );

  // Initialize classic queues + load persisted data + initial bank fetch on mount
  useEffect(() => {
    loadDrillsData();
    setReviewLog(loadReviewLogFromStorage());
    setClassicSpeedQueue(createSpeedCalcBatch("mixed"));
    setClassicFigureQueue(shuffleWithBoundaryGuard(FIGURE_FLASH_ITEMS));
    setClassicWordQueue(shuffleWithBoundaryGuard(WORD_PAIR_ITEMS));
    setClassicPoliticsQueue(shuffleWithBoundaryGuard(POLITICS_TRAP_ITEMS));

    const seq = ++fetchSeqRef.current;
    seenIdsRef.current = [];
    fetchBankBatch("speed_calc", "mixed", "replace", seq);
    startTimeRef.current = performance.now();
  }, [fetchBankBatch, loadDrillsData]);

  // Reset & start a fresh endless stream for a dojo + mode + subFilter
  const resetSession = useCallback(
    (
      nextDojo: DrillType,
      nextMode: SourceMode,
      filterOverrides?: {
        speed?: SpeedCalcFilter;
        word?: WordPairFilter;
        politics?: PoliticsFilter;
      }
    ) => {
      const sub = getSubFilterForDojo(nextDojo, filterOverrides);
      const speedCat = filterOverrides?.speed ?? speedCategory;

      setIndex(0);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setResponseTimes([]);
      setSelectedChoice(null);
      setIsCorrect(null);
      setTimedOut(false);
      setLastAnswerMs(null);
      setShowSettlement(false);
      setPaused(false);
      setElapsedMs(0);
      setRecordSavedNote(null);
      setFsrsSyncFeedback(null);
      pausedAccRef.current = 0;
      answeredRef.current = false;
      lastSettledCountRef.current = 0;
      startTimeRef.current = performance.now();

      if (nextMode === "bank") {
        const seq = ++fetchSeqRef.current;
        seenIdsRef.current = [];
        setBankQueue([]);
        fetchBankBatch(nextDojo, sub, "replace", seq);
      } else {
        // Invalidate any in-flight bank request
        fetchSeqRef.current += 1;
        preloadingRef.current = false;
        setBankPreloading(false);
        setBankLoading(false);

        if (nextDojo === "speed_calc") {
          setClassicSpeedQueue(createSpeedCalcBatch(speedCat));
        } else if (nextDojo === "figure_flash") {
          setClassicFigureQueue(shuffleWithBoundaryGuard(FIGURE_FLASH_ITEMS));
        } else if (nextDojo === "word_pair") {
          setClassicWordQueue(shuffleWithBoundaryGuard(WORD_PAIR_ITEMS));
        } else if (nextDojo === "politics_trap") {
          setClassicPoliticsQueue(shuffleWithBoundaryGuard(POLITICS_TRAP_ITEMS));
        }
      }
    },
    [fetchBankBatch, getSubFilterForDojo, speedCategory]
  );

  const handleSwitchDojo = useCallback(
    (dojo: DrillType) => {
      setActiveDojo(dojo);
      if (dojo === "figure_flash") {
        setFigureLimitMs(sourceMode === "bank" ? 15000 : 5000);
      }
      resetSession(dojo, sourceMode);
    },
    [resetSession, sourceMode]
  );

  const handleSwitchSourceMode = useCallback(
    (nextMode: SourceMode) => {
      if (nextMode === sourceMode) return;
      setSourceMode(nextMode);
      if (activeDojo === "figure_flash") {
        setFigureLimitMs(nextMode === "bank" ? 15000 : 5000);
      }
      resetSession(activeDojo, nextMode);
    },
    [activeDojo, resetSession, sourceMode]
  );

  const handleSwitchSpeedCategory = useCallback(
    (cat: SpeedCalcFilter) => {
      setSpeedCategory(cat);
      resetSession("speed_calc", sourceMode, { speed: cat });
    },
    [resetSession, sourceMode]
  );

  const handleSwitchWordFilter = useCallback(
    (filter: WordPairFilter) => {
      setWordFilter(filter);
      resetSession("word_pair", sourceMode, { word: filter });
    },
    [resetSession, sourceMode]
  );

  const handleSwitchPoliticsFilter = useCallback(
    (filter: PoliticsFilter) => {
      setPoliticsFilter(filter);
      resetSession("politics_trap", sourceMode, { politics: filter });
    },
    [resetSession, sourceMode]
  );

  const handleSwitchFigureLimit = useCallback((limit: FigureLimitMs) => {
    setFigureLimitMs(limit);
    // Reset current question stopwatch if not yet answered so the new tier feels fair immediately
    if (!answeredRef.current) {
      pausedAccRef.current = 0;
      startTimeRef.current = performance.now();
      setElapsedMs(0);
    }
  }, []);

  // Active item selectors
  const currentBankQuestion: DrillBankQuestion | null =
    sourceMode === "bank" ? bankQueue[index] ?? null : null;

  const currentSpeedItem: SpeedCalcItem | null =
    sourceMode === "classic" && activeDojo === "speed_calc"
      ? classicSpeedQueue[index] ?? null
      : null;

  const currentFigureItem: FigureFlashItem | null =
    sourceMode === "classic" && activeDojo === "figure_flash"
      ? classicFigureQueue[index] ?? null
      : null;

  const currentWordItem: WordPairItem | null =
    sourceMode === "classic" && activeDojo === "word_pair"
      ? classicWordQueue[index] ?? null
      : null;

  const currentPoliticsItem: PoliticsTrapItem | null =
    sourceMode === "classic" && activeDojo === "politics_trap"
      ? classicPoliticsQueue[index] ?? null
      : null;

  const hasCurrentItem = Boolean(
    currentBankQuestion ||
      currentSpeedItem ||
      currentFigureItem ||
      currentWordItem ||
      currentPoliticsItem
  );

  // Silent endless background preloading for BANK mode when remaining <= 4
  useEffect(() => {
    if (sourceMode !== "bank") return;
    if (bankLoading || bankError || bankQueue.length === 0) return;
    if (bankQueue.length - index <= PRELOAD_THRESHOLD) {
      fetchBankBatch(activeDojo, activeSubFilter, "append", fetchSeqRef.current);
    }
  }, [
    activeDojo,
    activeSubFilter,
    bankError,
    bankLoading,
    bankQueue.length,
    fetchBankBatch,
    index,
    sourceMode,
  ]);

  // Silent endless refill for CLASSIC mode when remaining <= 4
  useEffect(() => {
    if (sourceMode !== "classic") return;

    if (
      activeDojo === "speed_calc" &&
      classicSpeedQueue.length > 0 &&
      classicSpeedQueue.length - index <= PRELOAD_THRESHOLD
    ) {
      setClassicSpeedQueue((prev) => [
        ...prev,
        ...createSpeedCalcBatch(speedCategory),
      ]);
    } else if (
      activeDojo === "figure_flash" &&
      classicFigureQueue.length > 0 &&
      classicFigureQueue.length - index <= PRELOAD_THRESHOLD
    ) {
      setClassicFigureQueue((prev) => [
        ...prev,
        ...shuffleWithBoundaryGuard(
          FIGURE_FLASH_ITEMS,
          prev[prev.length - 1]?.id
        ),
      ]);
    } else if (
      activeDojo === "word_pair" &&
      classicWordQueue.length > 0 &&
      classicWordQueue.length - index <= PRELOAD_THRESHOLD
    ) {
      setClassicWordQueue((prev) => [
        ...prev,
        ...shuffleWithBoundaryGuard(WORD_PAIR_ITEMS, prev[prev.length - 1]?.id),
      ]);
    } else if (
      activeDojo === "politics_trap" &&
      classicPoliticsQueue.length > 0 &&
      classicPoliticsQueue.length - index <= PRELOAD_THRESHOLD
    ) {
      setClassicPoliticsQueue((prev) => [
        ...prev,
        ...shuffleWithBoundaryGuard(
          POLITICS_TRAP_ITEMS,
          prev[prev.length - 1]?.id
        ),
      ]);
    }
  }, [
    activeDojo,
    classicFigureQueue.length,
    classicPoliticsQueue.length,
    classicSpeedQueue.length,
    classicWordQueue.length,
    index,
    sourceMode,
    speedCategory,
  ]);

  // Matched Knowledge Stars for the current question (both right AND wrong answers display immediately)
  const currentMatchedStars: MatchedStarSummary[] = useMemo(() => {
    if (sourceMode === "bank" && currentBankQuestion) {
      if (
        Array.isArray(currentBankQuestion.matchedStars) &&
        currentBankQuestion.matchedStars.length > 0
      ) {
        return currentBankQuestion.matchedStars;
      }
      return findStarsForQuestion(currentBankQuestion, 3);
    }
    if (currentSpeedItem) {
      return findStarsForDrillItem("speed_calc", {
        category: currentSpeedItem.category,
        title: currentSpeedItem.categoryLabel,
        text: `${currentSpeedItem.prompt} ${currentSpeedItem.trickExplain}`,
      });
    }
    if (currentFigureItem) {
      return findStarsForDrillItem("figure_flash", {
        title: currentFigureItem.title,
        text: `${currentFigureItem.correctTrigger} ${currentFigureItem.chainExplanation}`,
      });
    }
    if (currentWordItem) {
      return findStarsForDrillItem("word_pair", {
        title: `${currentWordItem.wordA} vs ${currentWordItem.wordB}`,
        text: `${currentWordItem.explanation} ${currentWordItem.diffDimensions.emotion} ${currentWordItem.diffDimensions.collocation}`,
      });
    }
    if (currentPoliticsItem) {
      return findStarsForDrillItem("politics_trap", {
        topic: currentPoliticsItem.topic,
        title: currentPoliticsItem.topic,
        text: `${currentPoliticsItem.statement} ${currentPoliticsItem.pitfallAnalysis}`,
      });
    }
    return [];
  }, [
    currentBankQuestion,
    currentFigureItem,
    currentPoliticsItem,
    currentSpeedItem,
    currentWordItem,
    sourceMode,
  ]);

  const isAnswered = selectedChoice !== null || timedOut;

  // Persist current session record to POST /api/drills (can be triggered anytime when answeredCount > 0)
  const persistSessionRecord = useCallback(
    async (
      dojo: DrillType,
      finalScore: number,
      total: number,
      avgMsVal: number,
      bestCombo: number
    ) => {
      if (total <= 0) return;
      if (lastSettledCountRef.current === total) {
        setRecordSavedNote("当前战绩已存档，无需重复写入");
        return;
      }
      setSavingRecord(true);
      try {
        const res = await fetch("/api/drills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "record",
            drillType: dojo,
            score: finalScore,
            total,
            avgMs: Math.round(avgMsVal),
            maxCombo: bestCombo,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          lastSettledCountRef.current = total;
          if (Array.isArray(data.records)) {
            setRecords(data.records);
          }
          setRecordSavedNote("本场无限战绩已成功写入本地训练档案");
        } else {
          setRecordSavedNote("战绩已结算（本地同步暂缓）");
        }
      } catch {
        setRecordSavedNote("战绩已结算（网络离线）");
      } finally {
        setSavingRecord(false);
      }
    },
    []
  );

  // Build review log snapshot for current question on commit
  const buildCurrentLogEntry = useCallback(
    (
      choice: string | null,
      right: boolean,
      isTimeout: boolean,
      measuredMs: number
    ): DrillReviewLogEntry | null => {
      const entryId = `log_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const createdAt = new Date().toISOString();

      if (sourceMode === "bank" && currentBankQuestion) {
        const pickedOpt = choice
          ? currentBankQuestion.options.find((o) => o.key === choice)
          : undefined;
        const rightOpt = currentBankQuestion.options.find(
          (o) => o.key === currentBankQuestion.answer
        );
        const pickedLabel = isTimeout
          ? "超时未作答"
          : pickedOpt?.text?.trim()
          ? `${pickedOpt.key} · ${summarizeText(pickedOpt.text, 24)}`
          : choice ?? "未作答";
        const rightLabel = rightOpt?.text?.trim()
          ? `${rightOpt.key} · ${summarizeText(rightOpt.text, 24)}`
          : currentBankQuestion.answer;

        return {
          id: entryId,
          questionId: currentBankQuestion.id,
          dojo: activeDojo,
          dojoLabel: DOJO_LABEL_MAP[activeDojo],
          sourceMode: "bank",
          summary: summarizeText(
            currentBankQuestion.stem ||
              `${currentBankQuestion.subType}（${currentBankQuestion.source}）`,
            84
          ),
          yourChoice: pickedLabel,
          correctChoice: rightLabel,
          isCorrect: right,
          timedOut: isTimeout,
          elapsedMs: measuredMs,
          matchedStars: currentMatchedStars,
          createdAt,
          bankMeta: {
            module: currentBankQuestion.module,
            subType: currentBankQuestion.subType,
            selected: isTimeout
              ? "SKIP"
              : ((choice as OptionKey | null) ?? "SKIP"),
            standardTimeSec: currentBankQuestion.standardTimeSec,
          },
        };
      }

      if (currentSpeedItem) {
        const pickedOpt = currentSpeedItem.options.find((o) => o.key === choice);
        const rightOpt = currentSpeedItem.options.find(
          (o) => o.key === currentSpeedItem.answer
        );
        return {
          id: entryId,
          questionId: currentSpeedItem.id,
          dojo: "speed_calc",
          dojoLabel: DOJO_LABEL_MAP.speed_calc,
          sourceMode: "classic",
          summary: `${currentSpeedItem.categoryLabel}：${summarizeText(
            currentSpeedItem.prompt,
            64
          )}`,
          yourChoice: pickedOpt ? `${pickedOpt.key} · ${pickedOpt.text}` : "未作答",
          correctChoice: rightOpt
            ? `${rightOpt.key} · ${rightOpt.text}`
            : currentSpeedItem.answer,
          isCorrect: right,
          timedOut: isTimeout,
          elapsedMs: measuredMs,
          matchedStars: currentMatchedStars,
          createdAt,
        };
      }

      if (currentFigureItem) {
        return {
          id: entryId,
          questionId: currentFigureItem.id,
          dojo: "figure_flash",
          dojoLabel: DOJO_LABEL_MAP.figure_flash,
          sourceMode: "classic",
          summary: `特征树 · ${currentFigureItem.title}`,
          yourChoice: isTimeout ? "超时未锁定" : choice ?? "未作答",
          correctChoice: currentFigureItem.correctTrigger,
          isCorrect: right,
          timedOut: isTimeout,
          elapsedMs: measuredMs,
          matchedStars: currentMatchedStars,
          createdAt,
        };
      }

      if (currentWordItem) {
        const yourWord =
          choice === "A"
            ? `A · ${currentWordItem.wordA}`
            : choice === "B"
            ? `B · ${currentWordItem.wordB}`
            : "未作答";
        const rightWord =
          currentWordItem.answer === "A"
            ? `A · ${currentWordItem.wordA}`
            : `B · ${currentWordItem.wordB}`;
        return {
          id: entryId,
          questionId: currentWordItem.id,
          dojo: "word_pair",
          dojoLabel: DOJO_LABEL_MAP.word_pair,
          sourceMode: "classic",
          summary: `${currentWordItem.wordA} vs ${currentWordItem.wordB} · ${summarizeText(
            currentWordItem.sentence,
            56
          )}`,
          yourChoice: yourWord,
          correctChoice: rightWord,
          isCorrect: right,
          timedOut: isTimeout,
          elapsedMs: measuredMs,
          matchedStars: currentMatchedStars,
          createdAt,
        };
      }

      if (currentPoliticsItem) {
        const pickedOpt = currentPoliticsItem.options.find(
          (o) => o.key === choice
        );
        const rightOpt = currentPoliticsItem.options.find(
          (o) => o.key === currentPoliticsItem.answer
        );
        return {
          id: entryId,
          questionId: currentPoliticsItem.id,
          dojo: "politics_trap",
          dojoLabel: DOJO_LABEL_MAP.politics_trap,
          sourceMode: "classic",
          summary: `${currentPoliticsItem.topic}：${summarizeText(
            currentPoliticsItem.statement,
            60
          )}`,
          yourChoice: pickedOpt ? `${pickedOpt.key} · ${pickedOpt.text}` : "未作答",
          correctChoice: rightOpt
            ? `${rightOpt.key} · ${rightOpt.text}`
            : currentPoliticsItem.answer,
          isCorrect: right,
          timedOut: isTimeout,
          elapsedMs: measuredMs,
          matchedStars: currentMatchedStars,
          createdAt,
        };
      }

      return null;
    },
    [
      activeDojo,
      currentBankQuestion,
      currentFigureItem,
      currentMatchedStars,
      currentPoliticsItem,
      currentSpeedItem,
      currentWordItem,
      sourceMode,
    ]
  );

  // Core answer commit function
  const commitAnswer = useCallback(
    (choice: string | null, right: boolean, isTimeout = false) => {
      if (answeredRef.current || showSettlement) return;
      answeredRef.current = true;

      const measured =
        isTimeout && figureLimitMs !== null
          ? figureLimitMs
          : Math.max(
              80,
              Math.round(
                performance.now() - startTimeRef.current + pausedAccRef.current
              )
            );

      setSelectedChoice(choice);
      setIsCorrect(right);
      setTimedOut(isTimeout);
      setLastAnswerMs(measured);
      setElapsedMs(measured);
      setFsrsSyncFeedback(null);

      setResponseTimes((prev) => [...prev, measured]);
      if (right) {
        setScore((s) => s + 1);
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
      } else {
        setCombo(0);
      }

      // Append to persistent review log (right AND wrong/timeout all recorded!)
      const entry = buildCurrentLogEntry(choice, right, isTimeout, measured);
      if (entry) {
        setReviewLog((prev) => {
          const next = [entry, ...prev].slice(0, REVIEW_LOG_MAX_ENTRIES);
          saveReviewLogToStorage(next);
          return next;
        });
      }
    },
    [buildCurrentLogEntry, figureLimitMs, showSettlement]
  );

  // Live stopwatch & Figure Flash configurable countdown (5s / 15s / unlimited)
  useEffect(() => {
    if (showSettlement || isAnswered || paused || !hasCurrentItem) return;
    startTimeRef.current = performance.now();

    const interval = window.setInterval(() => {
      const current =
        performance.now() - startTimeRef.current + pausedAccRef.current;
      if (
        activeDojo === "figure_flash" &&
        figureLimitMs !== null &&
        current >= figureLimitMs
      ) {
        window.clearInterval(interval);
        commitAnswer(null, false, true);
        return;
      }
      setElapsedMs(current);
    }, 35);

    return () => {
      window.clearInterval(interval);
    };
  }, [
    activeDojo,
    commitAnswer,
    figureLimitMs,
    hasCurrentItem,
    index,
    isAnswered,
    paused,
    showSettlement,
  ]);

  const handleTogglePause = useCallback(() => {
    if (isAnswered || showSettlement || !hasCurrentItem) return;
    if (!paused) {
      pausedAccRef.current += performance.now() - startTimeRef.current;
      setPaused(true);
    } else {
      startTimeRef.current = performance.now();
      setPaused(false);
    }
  }, [hasCurrentItem, isAnswered, paused, showSettlement]);

  // Endless advance to next question (NEVER stops at a fixed round wall!)
  const handleNext = useCallback(() => {
    if (!isAnswered || showSettlement) return;
    setIndex((i) => i + 1);
    setSelectedChoice(null);
    setIsCorrect(null);
    setTimedOut(false);
    setLastAnswerMs(null);
    setElapsedMs(0);
    setPaused(false);
    setFsrsSyncFeedback(null);
    pausedAccRef.current = 0;
    answeredRef.current = false;
    startTimeRef.current = performance.now();
  }, [isAnswered, showSettlement]);

  // Anytime "Settle & Archive" button handler
  const handleOpenSettlement = useCallback(() => {
    const total = responseTimes.length;
    if (total === 0) return;
    if (!paused && !isAnswered) {
      pausedAccRef.current += performance.now() - startTimeRef.current;
    }
    setShowSettlement(true);
    const avg =
      responseTimes.reduce((acc, v) => acc + v, 0) / Math.max(1, total);
    persistSessionRecord(activeDojo, score, total, avg, maxCombo);
  }, [
    activeDojo,
    isAnswered,
    maxCombo,
    paused,
    persistSessionRecord,
    responseTimes,
    score,
  ]);

  // Seamless resume from settlement card ("继续无限刷")
  const handleContinueEndless = useCallback(() => {
    setShowSettlement(false);
    setPaused(false);
    if (isAnswered) {
      setIndex((i) => i + 1);
      setSelectedChoice(null);
      setIsCorrect(null);
      setTimedOut(false);
      setLastAnswerMs(null);
      setElapsedMs(0);
      setFsrsSyncFeedback(null);
      pausedAccRef.current = 0;
      answeredRef.current = false;
    }
    startTimeRef.current = performance.now();
  }, [isAnswered]);

  // Choice handlers
  const pickBankOption = useCallback(
    (key: OptionKey) => {
      if (!currentBankQuestion || isAnswered) return;
      if (!currentBankQuestion.options.some((o) => o.key === key)) return;
      commitAnswer(key, key === currentBankQuestion.answer);
    },
    [commitAnswer, currentBankQuestion, isAnswered]
  );

  const pickSpeedCalc = useCallback(
    (key: OptionKey) => {
      if (!currentSpeedItem || isAnswered) return;
      commitAnswer(key, key === currentSpeedItem.answer);
    },
    [commitAnswer, currentSpeedItem, isAnswered]
  );

  const pickFigureFlash = useCallback(
    (choice: string) => {
      if (!currentFigureItem || isAnswered) return;
      commitAnswer(choice, choice === currentFigureItem.correctTrigger);
    },
    [commitAnswer, currentFigureItem, isAnswered]
  );

  const pickWordPair = useCallback(
    (choice: "A" | "B") => {
      if (!currentWordItem || isAnswered) return;
      commitAnswer(choice, choice === currentWordItem.answer);
    },
    [commitAnswer, currentWordItem, isAnswered]
  );

  const pickPoliticsTrap = useCallback(
    (key: OptionKey) => {
      if (!currentPoliticsItem || isAnswered) return;
      commitAnswer(key, key === currentPoliticsItem.answer);
    },
    [commitAnswer, currentPoliticsItem, isAnswered]
  );

  // Sync a wrong bank question into FSRS review queue via POST /api/attempts
  const handleSyncFsrs = useCallback(
    async (payload: {
      questionId: string;
      module: XingceModule;
      subType: string;
      selected: OptionKey | "SKIP";
      isSkipped: boolean;
      timeSpentSec: number;
      standardTimeSec: number;
    }) => {
      if (syncingFsrsId || fsrsSyncedIds[payload.questionId]) return;
      setSyncingFsrsId(payload.questionId);
      setFsrsSyncFeedback(null);
      try {
        const res = await fetch("/api/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: payload.questionId,
            module: payload.module,
            subType: payload.subType,
            selected: payload.selected,
            isCorrect: false,
            isSkipped: payload.isSkipped,
            confidence: payload.isSkipped ? "skip" : "sure",
            timeSpentSec: payload.timeSpentSec,
            standardTimeSec: payload.standardTimeSec,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          setFsrsSyncedIds((prev) => ({ ...prev, [payload.questionId]: true }));
          setFsrsSyncFeedback({
            questionId: payload.questionId,
            text: "已同步加入 FSRS 艾宾浩斯错题复习队列",
          });
        } else {
          setFsrsSyncFeedback({
            questionId: payload.questionId,
            text: data?.error ?? "同步 FSRS 失败，请稍后重试",
          });
        }
      } catch {
        setFsrsSyncFeedback({
          questionId: payload.questionId,
          text: "网络离线，暂无法同步至 FSRS",
        });
      } finally {
        setSyncingFsrsId(null);
      }
    },
    [fsrsSyncedIds, syncingFsrsId]
  );

  // Save political golden quote into Shenlun material arsenal (supports BOTH classic & bank modes!)
  const handleSaveMaterialPayload = useCallback(
    async (itemId: string, topic: string, quote: string, usage: string) => {
      if (savingMaterialId || savedItemIds[itemId]) return;
      setSavingMaterialId(itemId);
      try {
        const res = await fetch("/api/drills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "save_material",
            topic,
            quote,
            usage,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          if (Array.isArray(data.savedMaterials)) {
            setSavedMaterials(data.savedMaterials);
          } else {
            await loadDrillsData();
          }
          setSavedItemIds((prev) => ({ ...prev, [itemId]: true }));
        }
      } catch {
        // Quiet fallback
      } finally {
        setSavingMaterialId(null);
      }
    },
    [loadDrillsData, savedItemIds, savingMaterialId]
  );

  const handleSaveClassicPoliticsMaterial = useCallback(
    (item: PoliticsTrapItem) => {
      handleSaveMaterialPayload(
        item.id,
        item.topic,
        buildCleanPoliticalQuote(item),
        item.shenlunUsage
      );
    },
    [handleSaveMaterialPayload]
  );

  const handleSaveBankPoliticsMaterial = useCallback(
    (q: DrillBankQuestion) => {
      const extracted = extractBankPoliticsMaterial(q);
      handleSaveMaterialPayload(
        q.id,
        extracted.topic,
        extracted.quote,
        extracted.usage
      );
    },
    [handleSaveMaterialPayload]
  );

  const handleCopyQuote = useCallback((mat: SavedMaterialItem) => {
    const text = `【${mat.topic}】${mat.quote}\n申论转化：${mat.usage}`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedMatId(mat.id);
        window.setTimeout(() => setCopiedMatId(null), 1800);
      })
      .catch(() => {});
  }, []);

  const handleClearReviewLog = useCallback(() => {
    setReviewLog([]);
    setReviewFilter("auto");
    saveReviewLogToStorage([]);
  }, []);

  // Global keyboard shortcuts (1-4 / A-D instant answer, Enter next; never hijacks form inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        targetEl?.isContentEditable
      ) {
        return;
      }
      if (showSettlement || paused) return;

      if (isAnswered) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      const keyUpper = e.key.toUpperCase();
      const optionKeyMap: Record<string, OptionKey> = {
        "1": "A",
        "2": "B",
        "3": "C",
        "4": "D",
        A: "A",
        B: "B",
        C: "C",
        D: "D",
      };

      if (sourceMode === "bank" && currentBankQuestion) {
        const targetKey = optionKeyMap[keyUpper];
        if (
          targetKey &&
          currentBankQuestion.options.some((o) => o.key === targetKey)
        ) {
          e.preventDefault();
          pickBankOption(targetKey);
        }
        return;
      }

      // Classic mode shortcuts
      if (activeDojo === "speed_calc" && currentSpeedItem) {
        const target = optionKeyMap[keyUpper];
        if (target) {
          e.preventDefault();
          pickSpeedCalc(target);
        }
      } else if (activeDojo === "figure_flash" && currentFigureItem) {
        const idxMap: Record<string, number> = {
          "1": 0,
          "2": 1,
          "3": 2,
          "4": 3,
          A: 0,
          B: 1,
          C: 2,
          D: 3,
        };
        const idx = idxMap[keyUpper];
        if (idx !== undefined && currentFigureItem.triggerChoices[idx]) {
          e.preventDefault();
          pickFigureFlash(currentFigureItem.triggerChoices[idx]);
        }
      } else if (activeDojo === "word_pair" && currentWordItem) {
        if (e.key === "1" || keyUpper === "A") {
          e.preventDefault();
          pickWordPair("A");
        } else if (e.key === "2" || keyUpper === "B") {
          e.preventDefault();
          pickWordPair("B");
        }
      } else if (activeDojo === "politics_trap" && currentPoliticsItem) {
        const target = optionKeyMap[keyUpper];
        if (target) {
          e.preventDefault();
          pickPoliticsTrap(target);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeDojo,
    currentBankQuestion,
    currentFigureItem,
    currentPoliticsItem,
    currentSpeedItem,
    currentWordItem,
    handleNext,
    isAnswered,
    paused,
    pickBankOption,
    pickFigureFlash,
    pickPoliticsTrap,
    pickSpeedCalc,
    pickWordPair,
    showSettlement,
    sourceMode,
  ]);

  // Historical best stats per dojo from GET /api/drills
  const bestByDojo = useMemo(() => {
    const map: Record<
      DrillType,
      {
        sessions: number;
        bestAccuracy: number;
        bestScoreLabel: string;
        bestCombo: number;
        fastestMs: number;
      } | null
    > = {
      speed_calc: null,
      figure_flash: null,
      word_pair: null,
      politics_trap: null,
    };

    for (const type of Object.keys(map) as DrillType[]) {
      const list = records.filter((r) => r.drillType === type);
      if (list.length === 0) continue;
      let bestAcc = -1;
      let bestScoreLabel = "";
      let bestCombo = 0;
      let fastestMs = Number.POSITIVE_INFINITY;

      for (const rec of list) {
        const acc =
          rec.total > 0 ? Math.round((rec.score / rec.total) * 100) : 0;
        if (acc > bestAcc) {
          bestAcc = acc;
          bestScoreLabel = `${rec.score}/${rec.total}`;
        }
        if (rec.maxCombo > bestCombo) bestCombo = rec.maxCombo;
        if (rec.avgMs > 0 && rec.avgMs < fastestMs) fastestMs = rec.avgMs;
      }

      map[type] = {
        sessions: list.length,
        bestAccuracy: Math.max(0, bestAcc),
        bestScoreLabel,
        bestCombo,
        fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      };
    }

    return map;
  }, [records]);

  const answeredCount = responseTimes.length;
  const liveAccuracy =
    answeredCount > 0 ? Math.round((score / answeredCount) * 100) : 100;
  const avgMs =
    answeredCount > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / answeredCount)
      : 0;

  // Endless milestone cycle progress (every 10 questions completes a milestone lap)
  const milestoneStage = Math.floor(answeredCount / MILESTONE_STEP) + 1;
  const milestoneProgress =
    answeredCount > 0 && answeredCount % MILESTONE_STEP === 0
      ? MILESTONE_STEP
      : answeredCount % MILESTONE_STEP;

  // Figure Flash countdown telemetry
  const figureRemainingMs =
    figureLimitMs !== null ? Math.max(0, figureLimitMs - elapsedMs) : 0;
  const figureRatio =
    figureLimitMs !== null && figureLimitMs > 0
      ? figureRemainingMs / figureLimitMs
      : 1;
  const figureTone: Tone =
    figureLimitMs === null
      ? "primary"
      : figureRatio > 0.5
      ? "primary"
      : figureRatio > 0.24
      ? "warning"
      : "danger";
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset =
    figureLimitMs === null ? 0 : ringCircumference * (1 - figureRatio);

  const currentDojoHistory = useMemo(
    () => records.filter((r) => r.drillType === activeDojo).slice(0, 5),
    [activeDojo, records]
  );

  // Review log derived counts & effective filter tab (auto-prioritizes wrong log when mistakes exist)
  const wrongReviewLogs = useMemo(
    () => reviewLog.filter((item) => !item.isCorrect),
    [reviewLog]
  );
  const effectiveReviewTab: "wrong" | "all" =
    reviewFilter === "auto"
      ? wrongReviewLogs.length > 0
        ? "wrong"
        : "all"
      : reviewFilter;
  const visibleReviewLogs =
    effectiveReviewTab === "wrong" ? wrongReviewLogs : reviewLog;

  // Pre-compute extracted Shenlun material for bank politics_trap question
  const currentBankPoliticsMat = useMemo(() => {
    if (
      sourceMode !== "bank" ||
      activeDojo !== "politics_trap" ||
      !currentBankQuestion
    ) {
      return null;
    }
    return extractBankPoliticsMaterial(currentBankQuestion);
  }, [activeDojo, currentBankQuestion, sourceMode]);

  const isBankPoliticsMatSaved = Boolean(
    currentBankQuestion &&
      currentBankPoliticsMat &&
      (savedItemIds[currentBankQuestion.id] ||
        savedMaterials.some((m) => m.quote === currentBankPoliticsMat.quote))
  );

  // Sanitized SVG for bank / classic items
  const safeBankSvg = useMemo(
    () =>
      currentBankQuestion?.svgGraphic
        ? sanitizeSvg(currentBankQuestion.svgGraphic)
        : undefined,
    [currentBankQuestion]
  );

  const safeClassicFigureSvg = useMemo(
    () =>
      currentFigureItem?.svg
        ? sanitizeSvg(currentFigureItem.svg) ?? currentFigureItem.svg
        : undefined,
    [currentFigureItem]
  );

  const bankHasGraphicOptions = Boolean(
    currentBankQuestion?.options.some((o) => Boolean(o.image) || Boolean(o.svg))
  );

  // Reusable Figure Flash Countdown Strip (used by BOTH bank & classic modes in figure_flash)
  const renderFigureFlashHeader = (titleLabel: string, tipText: string) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={figureTone}>
              <Clock className="size-3" />
              {figureLimitMs === null
                ? "不限时深度推演"
                : `${figureLimitMs / 1000} 秒识图压迫`}
            </Badge>
            <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {titleLabel}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{tipText}</p>
        </div>

        {/* Circular Countdown Ring */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="relative flex size-14 items-center justify-center">
            <svg className="-rotate-90 size-14" viewBox="0 0 52 52">
              <circle
                cx="26"
                cy="26"
                r="22"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="4"
              />
              <circle
                cx="26"
                cy="26"
                r="22"
                fill="none"
                stroke={
                  figureTone === "danger"
                    ? "var(--danger)"
                    : figureTone === "warning"
                    ? "var(--warning)"
                    : "var(--accent-primary)"
                }
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: "stroke-dashoffset 40ms linear" }}
              />
            </svg>
            <span
              className="absolute font-mono text-xs font-bold tabular-nums"
              style={{
                color:
                  figureTone === "danger"
                    ? "var(--danger)"
                    : figureTone === "warning"
                    ? "var(--warning)"
                    : "var(--text-primary)",
              }}
            >
              {figureLimitMs === null
                ? "∞"
                : `${(figureRemainingMs / 1000).toFixed(1)}s`}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal Pressure Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.max(0, Math.min(100, figureRatio * 100))}%`,
            background:
              figureTone === "danger"
                ? "var(--danger)"
                : figureTone === "warning"
                ? "var(--warning)"
                : "var(--accent-primary)",
            transition: "width 40ms linear",
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <SectionTitle
        eyebrow="INFINITE MUSCLE MEMORY DOJO · 无限续航条件反射微道场"
        title="四大肌肉记忆无限微道场"
        description="默认直连真实国省考 SQLite 题库无限抽题，无缝预加载永不中断；亦可一键切换程序化/经典特训微卡无限循环。每一题作答后即时标注可跃迁的 3D 知识星辰，并沉淀至本场答题足迹。"
        action={
          <div className="hidden items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)] md:flex">
            <Keyboard className="size-4 text-[var(--accent-primary)]" />
            <span>
              <Kbd>1</Kbd>–<Kbd>4</Kbd> / <Kbd>A</Kbd>–<Kbd>D</Kbd> 秒答 ·{" "}
              <Kbd>Enter</Kbd> 无缝下一题
            </span>
          </div>
        }
      />

      {/* Top 4 Dojo Switcher Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        {DOJO_META.map((dojo) => {
          const Icon = dojo.icon;
          const active = activeDojo === dojo.id;
          const best = bestByDojo[dojo.id];
          return (
            <button
              key={dojo.id}
              type="button"
              onClick={() => handleSwitchDojo(dojo.id)}
              className={cn(
                "group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] sm:p-5",
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-xl border sm:size-10",
                      active
                        ? "border-[color-mix(in_srgb,var(--accent-primary)_30%,transparent)] bg-[var(--bg-surface)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)]"
                    )}
                  >
                    <Icon className="size-4 sm:size-5" />
                  </span>
                  <Badge tone={active ? "primary" : "neutral"} className="text-[10px] sm:text-[11px]">{dojo.tag}</Badge>
                </div>

                <h2 className="mt-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:mt-3.5 sm:text-base">
                  {dojo.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)] sm:text-xs">
                  {dojo.subtitle}
                </p>
              </div>

              <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2 sm:mt-4 sm:pt-3">
                {best ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[var(--text-primary)]">
                      最佳{" "}
                      <strong className="text-[var(--accent-primary)]">
                        {best.bestAccuracy}%
                      </strong>{" "}
                      ({best.bestScoreLabel})
                    </span>
                    <span className="text-[var(--text-muted)]">
                      🔥{best.bestCombo}x ·{" "}
                      {best.fastestMs > 0 ? formatMs(best.fastestMs) : "—"}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>暂无存档纪录</span>
                    <span className="font-medium text-[var(--accent-primary)]">
                      立即开刷 ∞ →
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Arena Grid (Politics Dojo splits 8/4 to show Shenlun Material Arsenal in BOTH modes) */}
      <div
        className={cn(
          "grid grid-cols-1 gap-6",
          activeDojo === "politics_trap" && "lg:grid-cols-12"
        )}
      >
        <div
          className={cn(
            activeDojo === "politics_trap" ? "lg:col-span-8" : "w-full",
            "space-y-5"
          )}
        >
          {/* Unified Source Switcher + Dojo-Specific Filter & Tools Bar */}
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Two-way Infinite Source Switcher */}
              <div
                className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                role="tablist"
                aria-label="切换无限刷题来源"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === "bank"}
                  onClick={() => handleSwitchSourceMode("bank")}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                    sourceMode === "bank"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <Database className="size-3.5" />
                  <span>题库真题无限流</span>
                  {sourceMode === "bank" && bankPoolTotal > 0 && (
                    <span className="rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
                      {bankPoolTotal.toLocaleString("zh-CN")}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === "classic"}
                  onClick={() => handleSwitchSourceMode("classic")}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                    sourceMode === "classic"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <Layers className="size-3.5" />
                  <span>特训微卡无限流</span>
                </button>
              </div>

              {/* Right-side dojo quick action / countdown tier */}
              <div className="flex flex-wrap items-center gap-2">
                {activeDojo === "speed_calc" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowBaihuafen((v) => !v)}
                  >
                    <BookMarked className="size-3.5" />
                    百化分速查表 (1/2 ~ 1/20)
                    {showBaihuafen ? (
                      <ChevronUp className="size-3.5" />
                    ) : (
                      <ChevronDown className="size-3.5" />
                    )}
                  </Button>
                )}

                {activeDojo === "figure_flash" && (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                    {FIGURE_LIMIT_OPTIONS.map((opt) => {
                      const active = figureLimitMs === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleSwitchFigureLimit(opt.value)}
                          title={opt.hint}
                          className={cn(
                            "min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                            active
                              ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* SubFilter Pills per Dojo */}
            {activeDojo === "speed_calc" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  速算题型：
                </span>
                {SPEED_CALC_FILTERS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSwitchSpeedCategory(cat.id)}
                    className={cn(
                      "min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      speedCategory === cat.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            {activeDojo === "word_pair" && sourceMode === "bank" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  题库细分：
                </span>
                {WORD_PAIR_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleSwitchWordFilter(f.id)}
                    className={cn(
                      "min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      wordFilter === f.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {activeDojo === "politics_trap" && sourceMode === "bank" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  政治专项：
                </span>
                {POLITICS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleSwitchPoliticsFilter(f.id)}
                    className={cn(
                      "min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      politicsFilter === f.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {/* Expandable Baihuafen Reference Panel (Speed Calc Dojo) */}
            {activeDojo === "speed_calc" && showBaihuafen && (
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    考场高频百化分条件反射速查表（增长量 ≈ 现期 ÷ (n+1)，减少量 ≈ 现期 ÷ (n-1)）
                  </span>
                  <Badge tone="primary">
                    背熟互换对：7↔14.3 / 8↔12.5 / 9↔11.1 / 12↔8.3
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {BAIHUAFEN_REFERENCE.map((row) => (
                    <div
                      key={row.n}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-sm font-bold text-[var(--accent-primary)]">
                          {row.frac}
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                          {row.pct}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                        <span>增 {row.plusOne}</span>
                        <span>减 {row.minusOne}</span>
                      </div>
                      {row.tip && (
                        <div className="mt-0.5 truncate text-[10px] text-[var(--text-secondary)]">
                          {row.tip}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Active Gameplay Card */}
          <Card className="space-y-6">
            {/* Endless Telemetry Strip */}
            <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">
                    {DOJO_LABEL_MAP[activeDojo]}
                  </Badge>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[color-mix(in_srgb,var(--accent-primary)_30%,var(--border-subtle))] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    已刷 {answeredCount} 题 · <InfinityIcon className="size-3.5" /> 无限模式
                  </span>
                  {sourceMode === "bank" ? (
                    <Badge tone="neutral">
                      题库池{" "}
                      <strong className="font-mono">
                        {bankPoolTotal.toLocaleString("zh-CN")}
                      </strong>{" "}
                      题
                    </Badge>
                  ) : (
                    <Badge tone="neutral">特训微卡 · ∞ 循环</Badge>
                  )}
                  <span className="text-xs text-[var(--text-muted)]">
                    正确率{" "}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {liveAccuracy}%
                    </strong>
                  </span>
                  {sourceMode === "bank" && bankPreloading && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <LoaderCircle className="size-3 animate-spin" />
                      后台续杯中
                    </span>
                  )}
                  {sourceMode === "bank" && bankCycledNotice && (
                    <Badge tone="success">全池已洗牌开启新一轮循环</Badge>
                  )}
                </div>

                {/* Live Timer + Combo Flame + Controls + Anytime Settle */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Combo Flame Badge */}
                  <div
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-all",
                      combo >= 3
                        ? "pulse-highlight border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_14%,var(--bg-surface))] text-[var(--warning)]"
                        : combo >= 1
                        ? "border-[color-mix(in_srgb,var(--accent-primary)_30%,transparent)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                    )}
                  >
                    <Flame className="size-3.5" />
                    <span>{combo} 连击</span>
                    {maxCombo > 0 && (
                      <span className="text-[10px] opacity-75">
                        (最高 {maxCombo})
                      </span>
                    )}
                  </div>

                  {/* Millisecond Stopwatch */}
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    <Timer className="size-3.5 text-[var(--accent-primary)]" />
                    <span>{formatMs(lastAnswerMs ?? elapsedMs)}</span>
                  </div>

                  {!showSettlement && !isAnswered && hasCurrentItem && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleTogglePause}
                      title={paused ? "继续计时" : "暂停计时"}
                    >
                      {paused ? (
                        <Play className="size-3.5" />
                      ) : (
                        <Pause className="size-3.5" />
                      )}
                      {paused ? "继续" : "暂停"}
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => resetSession(activeDojo, sourceMode)}
                    title="归零重新开刷"
                  >
                    <RotateCcw className="size-3.5" />
                    重开
                  </Button>

                  <Button
                    variant={answeredCount > 0 ? "primary" : "secondary"}
                    size="sm"
                    disabled={answeredCount === 0 || savingRecord}
                    loading={savingRecord}
                    onClick={handleOpenSettlement}
                    title="随时结算并存档本场无限刷题战绩"
                  >
                    <Save className="size-3.5" />
                    结算并存档战绩
                  </Button>
                </div>
              </div>

              {/* Endless Milestone Progress Bar (never blocks progress) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>
                    当前第{" "}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {index + 1}
                    </strong>{" "}
                    题 · 第 {milestoneStage} 阶连刷里程碑（每 {MILESTONE_STEP}{" "}
                    题一阶，永不中断）
                  </span>
                  <span className="font-mono">
                    {milestoneProgress} / {MILESTONE_STEP}
                  </span>
                </div>
                <ProgressBar
                  value={milestoneProgress}
                  max={MILESTONE_STEP}
                  tone={combo >= 3 ? "success" : "primary"}
                  label="无限连刷阶段进度"
                />
              </div>
            </div>

            {/* ==================== SETTLEMENT ARCHIVE CARD ==================== */}
            {showSettlement ? (
              <div className="space-y-6 py-4">
                <div className="flex flex-col items-center text-center">
                  <div className="flex size-16 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--accent-primary)_25%,transparent)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Trophy className="size-8" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-semibold text-[var(--text-primary)]">
                    无限微道场 · 战绩已结算存档
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {DOJO_META.find((d) => d.id === activeDojo)?.title}（
                    {sourceMode === "bank" ? "题库真题无限流" : "特训微卡无限流"}
                    ）·{" "}
                    {liveAccuracy >= 90
                      ? "条件反射极其锋利，保持手感继续连刷！"
                      : liveAccuracy >= 70
                      ? "节奏稳健，可点下方错题知识星辰直达云图补强。"
                      : "已精准暴露薄弱星辰，先点云图巩固再继续无限刷！"}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge tone={savingRecord ? "neutral" : "success"}>
                      <CheckCircle2 className="size-3.5" />
                      {savingRecord
                        ? "正在将战绩写入档案…"
                        : recordSavedNote ?? "战绩已同步入库"}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center">
                    <span className="text-xs text-[var(--text-muted)]">
                      累计命中 / 已刷
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
                      {score} / {answeredCount}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center">
                    <span className="text-xs text-[var(--text-muted)]">
                      实时正确率
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[var(--accent-primary)]">
                      {liveAccuracy}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center">
                    <span className="text-xs text-[var(--text-muted)]">
                      题均反应
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
                      {formatMs(avgMs)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center">
                    <span className="text-xs text-[var(--text-muted)]">
                      最高连击
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[var(--warning)]">
                      🔥 {maxCombo}x
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button size="lg" onClick={handleContinueEndless}>
                    <Zap className="size-4" />
                    继续无限刷（保留连击）
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => resetSession(activeDojo, sourceMode)}
                  >
                    <RotateCcw className="size-4" />
                    归零重开
                  </Button>
                  <Button
                    variant="ghost"
                    size="lg"
                    onClick={() => {
                      const order: DrillType[] = [
                        "speed_calc",
                        "figure_flash",
                        "word_pair",
                        "politics_trap",
                      ];
                      const next =
                        order[(order.indexOf(activeDojo) + 1) % order.length];
                      handleSwitchDojo(next);
                    }}
                  >
                    切换下一个微道场
                    <ArrowRight className="size-4" />
                  </Button>
                </div>

                {currentDojoHistory.length > 0 && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                      <Award className="size-4 text-[var(--accent-primary)]" />
                      <span>本道场近期存档战绩</span>
                    </div>
                    <div className="space-y-1.5">
                      {currentDojoHistory.map((rec) => (
                        <div
                          key={rec.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs"
                        >
                          <span className="text-[var(--text-primary)]">
                            得分 {rec.score}/{rec.total}（
                            {Math.round(
                              (rec.score / Math.max(1, rec.total)) * 100
                            )}
                            %）
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            均速 {formatMs(rec.avgMs)} · 最高连击 {rec.maxCombo}x
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {new Date(rec.createdAt).toLocaleString("zh-CN", {
                              month: "2-digit",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : paused ? (
              <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
                  <Pause className="size-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">无限训练已暂停</h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    毫秒计时器已冻结，恢复后无缝接续当前连击。
                  </p>
                </div>
                <Button onClick={handleTogglePause}>
                  <Play className="size-4" />
                  恢复训练
                </Button>
              </div>
            ) : sourceMode === "bank" ? (
              /* ==================== BANK MODE: REAL SQLITE INFINITE STREAM ==================== */
              bankLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                  <LoaderCircle className="size-8 animate-spin text-[var(--accent-primary)]" />
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    正在从本地真实 SQLite 题库抽取无限真题流…
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    自动匹配 3D 知识星河节点与逐项官方解析
                  </p>
                </div>
              ) : bankError ? (
                <EmptyState
                  icon={<AlertCircle className="size-5 text-[var(--danger)]" />}
                  title="真题流加载受阻"
                  description={bankError}
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <Button
                        onClick={() => resetSession(activeDojo, "bank")}
                      >
                        <RefreshCw className="size-4" />
                        重试加载真题
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleSwitchSourceMode("classic")}
                      >
                        <Layers className="size-4" />
                        切换特训微卡无限流
                      </Button>
                    </div>
                  }
                />
              ) : !currentBankQuestion ? (
                <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                  {bankPreloading ? (
                    <>
                      <LoaderCircle className="size-7 animate-spin text-[var(--accent-primary)]" />
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        正在无缝续杯下一批 {BANK_BATCH_SIZE} 道真题…
                      </p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="size-7 text-[var(--warning)]" />
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        队列续杯暂缓，请手动拉取下一批真题
                      </p>
                    </>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const seq = ++fetchSeqRef.current;
                      fetchBankBatch(activeDojo, activeSubFilter, "append", seq);
                    }}
                  >
                    <RefreshCw className="size-3.5" />
                    拉取下一批真题
                  </Button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Figure Flash Countdown Header in Bank Mode */}
                  {activeDojo === "figure_flash" &&
                    renderFigureFlashHeader(
                      `${currentBankQuestion.subType} · ${currentBankQuestion.source}`,
                      "真题高清原图四选一：先扫第一顺位特征（对称/一笔画/面/黑块/位置），极速锁定唯一项！"
                    )}

                  {/* Question Source & Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="primary">{currentBankQuestion.subType}</Badge>
                      <Badge tone="neutral">{currentBankQuestion.source}</Badge>
                      {currentBankQuestion.difficulty && (
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          难度 {"★".repeat(currentBankQuestion.difficulty)}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      参考用时 {currentBankQuestion.standardTimeSec}s · ID{" "}
                      {currentBankQuestion.id}
                    </span>
                  </div>

                  {/* Material Images (for Data Analysis charts/tables as images) */}
                  {currentBankQuestion.materialImages &&
                    currentBankQuestion.materialImages.length > 0 && (
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
                        <div className="mb-2 text-[11px] font-semibold text-neutral-500">
                          给定资料图表
                        </div>
                        <ExamImages
                          paths={currentBankQuestion.materialImages}
                          label="资料图表"
                        />
                      </div>
                    )}

                  {/* Text Material Block */}
                  {currentBankQuestion.material && (
                    <div className="rounded-xl border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--bg-canvas)] p-4 sm:p-5">
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                        <span>给定资料</span>
                        <span>
                          {currentBankQuestion.material.length} 字
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--text-primary)]">
                        {currentBankQuestion.material}
                      </p>
                    </div>
                  )}

                  {/* Structured Material Table */}
                  {currentBankQuestion.materialTable && (
                    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-2.5">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {currentBankQuestion.materialTable.title}
                        </span>
                        {currentBankQuestion.materialTable.unit && (
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            单位：{currentBankQuestion.materialTable.unit}
                          </span>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs sm:text-[13px]">
                          <thead>
                            <tr className="bg-[var(--bg-elevated)]/30">
                              {currentBankQuestion.materialTable.headers.map(
                                (header, hIdx) => (
                                  <th
                                    key={`${header}-${hIdx}`}
                                    className={cn(
                                      "border-b border-[var(--border-subtle)] px-4 py-2.5 text-left font-semibold whitespace-nowrap text-[var(--text-secondary)]",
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
                            {currentBankQuestion.materialTable.rows.map(
                              (row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className="border-b border-[var(--border-subtle)] last:border-b-0 transition-colors hover:bg-[var(--bg-elevated)]/45"
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={cn(
                                        "px-4 py-2.5",
                                        cIdx === 0
                                          ? "font-medium text-[var(--text-primary)]"
                                          : "text-right font-mono tabular-nums text-[var(--text-primary)]"
                                      )}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Question Stem */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6">
                    <p className="font-display text-base leading-8 font-medium text-[var(--text-primary)] sm:text-lg sm:leading-9 whitespace-pre-wrap">
                      {activeDojo === "word_pair" ||
                      activeDojo === "politics_trap"
                        ? renderSentenceWithBlank(
                            currentBankQuestion.stem,
                            isAnswered
                              ? currentBankQuestion.options.find(
                                  (o) => o.key === currentBankQuestion.answer
                                )?.text
                              : undefined
                          )
                        : currentBankQuestion.stem}
                    </p>
                  </div>

                  {/* Stem Images (High-contrast white surface for HD figure reasoning & charts) */}
                  {currentBankQuestion.stemImages &&
                    currentBankQuestion.stemImages.length > 0 && (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
                        <ExamImages
                          paths={currentBankQuestion.stemImages}
                          label="题干原图"
                        />
                      </div>
                    )}

                  {/* Sanitized Inline SVG Graphic */}
                  {safeBankSvg && (
                    <div className="paper-grid flex min-h-[180px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#faf8f4] p-5 text-[#1a1916]">
                      <div
                        className="flex max-w-full items-center justify-center [&>svg]:h-auto [&>svg]:max-h-60 [&>svg]:max-w-full"
                        dangerouslySetInnerHTML={{ __html: safeBankSvg }}
                      />
                    </div>
                  )}

                  {/* Options Grid (A–D, supporting text, HD option images & sanitized option SVGs) */}
                  <div
                    className={cn(
                      "grid grid-cols-1 gap-3",
                      bankHasGraphicOptions ||
                        currentBankQuestion.options.every(
                          (o) => (o.text?.length ?? 0) <= 28
                        )
                        ? "sm:grid-cols-2"
                        : "grid-cols-1"
                    )}
                  >
                    {currentBankQuestion.options.map((opt, optIdx) => {
                      const isPicked = selectedChoice === opt.key;
                      const isRight = opt.key === currentBankQuestion.answer;
                      const safeOptSvg = opt.svg
                        ? sanitizeSvg(opt.svg)
                        : undefined;
                      const trimmedText = opt.text?.trim() ?? "";

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => pickBankOption(opt.key)}
                          className={cn(
                            "group flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                            !isAnswered
                              ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                              : isRight
                              ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))]"
                              : isPicked
                              ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_11%,var(--bg-surface))]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-60"
                          )}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              className={cn(
                                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold",
                                isAnswered && isRight
                                  ? "border-[var(--success)] bg-[var(--success)] text-[var(--bg-surface)]"
                                  : isAnswered && isPicked
                                  ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--bg-surface)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                              )}
                            >
                              {opt.key}
                            </span>

                            <div className="min-w-0 flex-1 space-y-2">
                              {safeOptSvg && (
                                <div
                                  className="flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#faf8f4] p-2.5 text-[#1a1916] [&>svg]:h-auto [&>svg]:max-h-36 [&>svg]:max-w-full"
                                  dangerouslySetInnerHTML={{
                                    __html: safeOptSvg,
                                  }}
                                />
                              )}
                              {opt.image && (
                                <div className="inline-block rounded-lg border border-[var(--border-subtle)] bg-white p-2">
                                  <ExamImages
                                    paths={[opt.image]}
                                    label={`选项 ${opt.key}`}
                                  />
                                </div>
                              )}
                              {trimmedText && (
                                <span className="block text-sm leading-6 font-medium text-[var(--text-primary)]">
                                  {trimmedText}
                                </span>
                              )}
                            </div>
                          </div>

                          <Kbd className="mt-1 shrink-0">{optIdx + 1}</Kbd>
                        </button>
                      );
                    })}
                  </div>

                  {/* Post-Answer Bank Feedback Panel */}
                  {isAnswered && (
                    <div
                      className="space-y-4 rounded-2xl border p-5"
                      style={{
                        borderColor: isCorrect
                          ? "color-mix(in srgb, var(--success) 35%, var(--border-subtle))"
                          : "color-mix(in srgb, var(--danger) 35%, var(--border-subtle))",
                        background: isCorrect
                          ? "color-mix(in srgb, var(--success) 6%, var(--bg-surface))"
                          : "color-mix(in srgb, var(--danger) 6%, var(--bg-surface))",
                      }}
                    >
                      {/* Top Verdict Row + Lightweight FSRS Sync Button (for wrong/timeout bank questions) */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {timedOut ? (
                            <Badge tone="danger">
                              <Clock className="size-3.5" />
                              限时已到！正确答案为 {currentBankQuestion.answer}
                            </Badge>
                          ) : isCorrect ? (
                            <Badge tone="success">
                              <CheckCircle2 className="size-3.5" />
                              真题秒杀命中！耗时 {formatMs(lastAnswerMs ?? 0)}
                            </Badge>
                          ) : (
                            <Badge tone="danger">
                              <XCircle className="size-3.5" />
                              回答偏差 · 正确答案为 {currentBankQuestion.answer}（耗时{" "}
                              {formatMs(lastAnswerMs ?? 0)}）
                            </Badge>
                          )}
                        </div>

                        {!isCorrect && (
                          <Button
                            variant={
                              fsrsSyncedIds[currentBankQuestion.id]
                                ? "secondary"
                                : "outline"
                            }
                            size="sm"
                            loading={syncingFsrsId === currentBankQuestion.id}
                            disabled={Boolean(
                              fsrsSyncedIds[currentBankQuestion.id]
                            )}
                            onClick={() =>
                              handleSyncFsrs({
                                questionId: currentBankQuestion.id,
                                module: currentBankQuestion.module,
                                subType: currentBankQuestion.subType,
                                selected: timedOut
                                  ? "SKIP"
                                  : ((selectedChoice as OptionKey | null) ??
                                    "SKIP"),
                                isSkipped: timedOut,
                                timeSpentSec: Number(
                                  (
                                    (lastAnswerMs ?? elapsedMs) / 1000
                                  ).toFixed(1)
                                ),
                                standardTimeSec:
                                  currentBankQuestion.standardTimeSec,
                              })
                            }
                          >
                            {fsrsSyncedIds[currentBankQuestion.id] ? (
                              <>
                                <CheckCircle2 className="size-3.5 text-[var(--success)]" />
                                已加入 FSRS 复习队列
                              </>
                            ) : (
                              <>
                                <Brain className="size-3.5 text-[var(--accent-primary)]" />
                                同步进 FSRS 错题队列
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      {fsrsSyncFeedback?.questionId ===
                        currentBankQuestion.id && (
                        <p className="text-xs font-medium text-[var(--accent-primary)]">
                          {fsrsSyncFeedback.text}
                        </p>
                      )}

                      {/* Immediate Clickable 3D Knowledge Star Chips (BOTH correct AND wrong!) */}
                      <KnowledgeStarChips
                        stars={currentMatchedStars}
                        variant={isCorrect ? "correct" : "wrong"}
                        from="drills"
                      />

                      {/* 5s Trigger & Fast Solve Insights */}
                      {(currentBankQuestion.analysis?.trigger5s?.trim() ||
                        currentBankQuestion.analysis?.fastSolve?.trim() ||
                        currentBankQuestion.analysis?.fastFormula?.trim()) && (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {currentBankQuestion.analysis?.trigger5s?.trim() && (
                            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                                <Zap className="size-3.5" />
                                5 秒起手式触发
                              </div>
                              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                                {currentBankQuestion.analysis.trigger5s}
                              </p>
                            </div>
                          )}
                          {(currentBankQuestion.analysis?.fastSolve?.trim() ||
                            currentBankQuestion.analysis?.fastFormula?.trim()) && (
                            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
                                <Sparkles className="size-3.5" />
                                极速秒杀路径
                              </div>
                              {currentBankQuestion.analysis?.fastFormula?.trim() && (
                                <div className="mt-1.5 rounded-md bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                                  {currentBankQuestion.analysis.fastFormula}
                                </div>
                              )}
                              {currentBankQuestion.analysis?.fastSolve?.trim() && (
                                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                                  {currentBankQuestion.analysis.fastSolve}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Full Official Analysis */}
                      <div className="rounded-xl bg-[var(--bg-surface)] px-1">
                        <OfficialAnalysis question={currentBankQuestion} />
                      </div>

                      {/* Option-by-option Traps Breakdown (when curated traps exist) */}
                      {(() => {
                        const traps = currentBankQuestion.analysis?.traps;
                        if (!traps) return null;
                        const entries = (["A", "B", "C", "D"] as OptionKey[])
                          .map((k) => ({ key: k, text: traps[k]?.trim() ?? "" }))
                          .filter((item) => item.text.length >= 6);
                        if (entries.length < 2) return null;
                        return (
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
                            <div className="text-xs font-semibold text-[var(--text-secondary)]">
                              逐项排雷要点
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {entries.map((item) => {
                                const isAns =
                                  item.key === currentBankQuestion.answer;
                                return (
                                  <div
                                    key={item.key}
                                    className={cn(
                                      "rounded-lg border px-3 py-2 text-xs leading-relaxed",
                                      isAns
                                        ? "border-[color-mix(in_srgb,var(--success)_35%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--success)_6%,var(--bg-canvas))]"
                                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "mr-1.5 inline-flex font-mono font-bold",
                                        isAns
                                          ? "text-[var(--success)]"
                                          : "text-[var(--text-secondary)]"
                                      )}
                                    >
                                      {item.key}.
                                    </span>
                                    <span className="text-[var(--text-primary)]">
                                      {item.text}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Bank Politics Dojo: Auto-extracted Shenlun Material One-Click Collect */}
                      {activeDojo === "politics_trap" &&
                        currentBankPoliticsMat && (
                          <div
                            className="rounded-xl border p-4"
                            style={{
                              borderColor:
                                "color-mix(in srgb, var(--accent-primary) 30%, var(--border-subtle))",
                              background: "var(--accent-soft)",
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                                <Sparkles className="size-4" />
                                <span>一材多用 · 真题申论素材提炼</span>
                              </div>
                              <Button
                                variant={
                                  isBankPoliticsMatSaved
                                    ? "secondary"
                                    : "primary"
                                }
                                size="sm"
                                loading={
                                  savingMaterialId === currentBankQuestion.id
                                }
                                disabled={isBankPoliticsMatSaved}
                                onClick={() =>
                                  handleSaveBankPoliticsMaterial(
                                    currentBankQuestion
                                  )
                                }
                              >
                                {isBankPoliticsMatSaved ? (
                                  <>
                                    <BookmarkCheck className="size-3.5 text-[var(--success)]" />
                                    已收藏进申论弹药库
                                  </>
                                ) : (
                                  <>
                                    <BookmarkPlus className="size-3.5" />
                                    一键收藏进申论素材弹药库
                                  </>
                                )}
                              </Button>
                            </div>
                            <p className="mt-2 font-display text-sm leading-7 text-[var(--text-primary)]">
                              {currentBankPoliticsMat.quote}
                            </p>
                            <p className="mt-1.5 border-l-2 border-[var(--accent-primary)] pl-3 text-xs leading-6 text-[var(--text-secondary)]">
                              <strong className="text-[var(--accent-primary)]">
                                解析提炼要点：
                              </strong>
                              {currentBankPoliticsMat.usage}
                            </p>
                          </div>
                        )}

                      {/* Endless Next Button */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-[var(--text-muted)]">
                          队列已备妥后续真题 · 按 <Kbd>Enter</Kbd> 秒切下一题
                        </span>
                        <Button onClick={handleNext}>
                          下一道真题
                          <ArrowRight className="size-4" />
                          <Kbd className="ml-1 bg-transparent text-current opacity-80">
                            Enter
                          </Kbd>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : !hasCurrentItem ? (
              <EmptyState
                title="正在初始化特训微卡流…"
                description="请稍候，微道场正在洗牌准备无限微卡。"
              />
            ) : (
              /* ==================== CLASSIC MODE: INFINITE MICRO-CARD LOOP ==================== */
              <>
                {/* ==================== CLASSIC DOJO 1: SPEED CALC ==================== */}
                {activeDojo === "speed_calc" && currentSpeedItem && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="primary">
                        {currentSpeedItem.categoryLabel}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">
                        提示：{currentSpeedItem.formulaHint}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center">
                      <p className="font-display text-xl leading-relaxed font-semibold text-[var(--text-primary)] sm:text-2xl">
                        {currentSpeedItem.prompt}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {currentSpeedItem.options.map((opt, optIdx) => {
                        const isPicked = selectedChoice === opt.key;
                        const isRight = opt.key === currentSpeedItem.answer;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => pickSpeedCalc(opt.key)}
                            className={cn(
                              "group flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                              !isAnswered
                                ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                                : isRight
                                ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))]"
                                : isPicked
                                ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_11%,var(--bg-surface))]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-60"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  "flex size-8 items-center justify-center rounded-lg border font-mono text-sm font-bold",
                                  isAnswered && isRight
                                    ? "border-[var(--success)] bg-[var(--success)] text-[var(--bg-surface)]"
                                    : isAnswered && isPicked
                                    ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--bg-surface)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                                )}
                              >
                                {opt.key}
                              </span>
                              <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                                {opt.text}
                              </span>
                            </div>
                            <Kbd>{optIdx + 1}</Kbd>
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className="space-y-3.5 rounded-xl border p-4"
                        style={{
                          borderColor: isCorrect
                            ? "color-mix(in srgb, var(--success) 35%, var(--border-subtle))"
                            : "color-mix(in srgb, var(--danger) 35%, var(--border-subtle))",
                          background: isCorrect
                            ? "color-mix(in srgb, var(--success) 7%, var(--bg-surface))"
                            : "color-mix(in srgb, var(--danger) 7%, var(--bg-surface))",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold">
                            {isCorrect ? (
                              <span className="inline-flex items-center gap-1.5 text-[var(--success)]">
                                <CheckCircle2 className="size-4" />
                                秒杀命中！耗时 {formatMs(lastAnswerMs ?? 0)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[var(--danger)]">
                                <XCircle className="size-4" />
                                差之毫厘，正选为 {currentSpeedItem.answer}
                              </span>
                            )}
                          </div>
                          <Badge tone="primary">
                            精确值：{currentSpeedItem.exactValue}
                          </Badge>
                        </div>

                        <KnowledgeStarChips
                          stars={currentMatchedStars}
                          variant={isCorrect ? "correct" : "wrong"}
                          from="drills"
                        />

                        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                          <strong className="text-[var(--accent-primary)]">
                            考场秒杀口诀：
                          </strong>
                          {currentSpeedItem.trickExplain}
                        </p>
                        <div className="flex justify-end">
                          <Button onClick={handleNext}>
                            下一道速算微卡
                            <Kbd className="ml-1 bg-transparent text-current opacity-80">
                              Enter
                            </Kbd>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== CLASSIC DOJO 2: FIGURE FLASH ==================== */}
                {activeDojo === "figure_flash" && currentFigureItem && (
                  <div className="space-y-5">
                    {renderFigureFlashHeader(
                      currentFigureItem.title,
                      "核心心法：不求最终答案，逼迫大脑在倒计时内瞬间锁定「第一顺位排查规律」！"
                    )}

                    {/* Centered High-Contrast Sanitized SVG Canvas */}
                    {safeClassicFigureSvg && (
                      <div className="paper-grid flex min-h-[210px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#faf8f4] p-6 text-[#1a1916]">
                        <div
                          className="flex max-w-full items-center justify-center [&>svg]:h-auto [&>svg]:max-h-48 [&>svg]:max-w-full"
                          dangerouslySetInnerHTML={{
                            __html: safeClassicFigureSvg,
                          }}
                        />
                      </div>
                    )}

                    {/* First-Priority Trigger Choices */}
                    <div>
                      <p className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                        第一眼看到这组图形，你的「第一顺位排查规律」应该立刻指向：
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {currentFigureItem.triggerChoices.map(
                          (choice, choiceIdx) => {
                            const isPicked = selectedChoice === choice;
                            const isRight =
                              choice === currentFigureItem.correctTrigger;
                            return (
                              <button
                                key={choice}
                                type="button"
                                disabled={isAnswered}
                                onClick={() => pickFigureFlash(choice)}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                                  !isAnswered
                                    ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                                    : isRight
                                    ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))]"
                                    : isPicked
                                    ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_11%,var(--bg-surface))]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-60"
                                )}
                              >
                                <span className="text-sm font-semibold text-[var(--text-primary)]">
                                  {choice}
                                </span>
                                <Kbd>{choiceIdx + 1}</Kbd>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* Feature Tree Reveal */}
                    {isAnswered && (
                      <div className="space-y-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {timedOut ? (
                            <Badge tone="danger">
                              <Clock className="size-3.5" />
                              超时未锁定！第一顺位应直击：
                              {currentFigureItem.correctTrigger}
                            </Badge>
                          ) : isCorrect ? (
                            <Badge tone="success">
                              <CheckCircle2 className="size-3.5" />
                              条件反射命中！用时 {formatMs(lastAnswerMs ?? 0)}
                            </Badge>
                          ) : (
                            <Badge tone="danger">
                              <XCircle className="size-3.5" />
                              排查顺位偏了 · 第一顺位应为：
                              {currentFigureItem.correctTrigger}
                            </Badge>
                          )}
                        </div>

                        <KnowledgeStarChips
                          stars={currentMatchedStars}
                          variant={isCorrect ? "correct" : "wrong"}
                          from="drills"
                        />

                        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                          <div className="text-xs font-semibold text-[var(--accent-primary)]">
                            完整特征排查链
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                            {currentFigureItem.chainExplanation}
                          </p>
                        </div>

                        {currentFigureItem.secondaryChecks?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--text-secondary)]">
                              次级兜底排查路径：
                            </span>
                            {currentFigureItem.secondaryChecks.map(
                              (step, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="inline-flex items-center gap-1.5"
                                >
                                  <Badge tone="neutral">
                                    <span className="font-mono">
                                      {sIdx + 1}.
                                    </span>{" "}
                                    {step}
                                  </Badge>
                                  {sIdx <
                                    currentFigureItem.secondaryChecks.length -
                                      1 && (
                                    <ArrowRight className="size-3 text-[var(--text-muted)]" />
                                  )}
                                </div>
                              )
                            )}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <Button onClick={handleNext}>
                            下一组特征图
                            <Kbd className="ml-1 bg-transparent text-current opacity-80">
                              Enter
                            </Kbd>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== CLASSIC DOJO 3: WORD PAIR THEATER ==================== */}
                {activeDojo === "word_pair" && currentWordItem && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="primary">高频易混词微语境实战 · 四维矩阵</Badge>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {currentWordItem.wordA} vs {currentWordItem.wordB}
                      </span>
                    </div>

                    {/* Editorial Micro-Context Sentence */}
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
                      <p className="font-display text-lg leading-9 text-[var(--text-primary)] sm:text-xl">
                        {renderSentenceWithBlank(
                          currentWordItem.sentence,
                          isAnswered
                            ? currentWordItem.answer === "A"
                              ? currentWordItem.wordA
                              : currentWordItem.wordB
                            : undefined
                        )}
                      </p>
                    </div>

                    {/* Two-Choice Duel Buttons */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(
                        [
                          {
                            key: "A" as const,
                            word: currentWordItem.wordA,
                            hotkey: "1",
                          },
                          {
                            key: "B" as const,
                            word: currentWordItem.wordB,
                            hotkey: "2",
                          },
                        ] as const
                      ).map((opt) => {
                        const isPicked = selectedChoice === opt.key;
                        const isRight = opt.key === currentWordItem.answer;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => pickWordPair(opt.key)}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-2xl border p-5 text-left transition-all",
                              !isAnswered
                                ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                                : isRight
                                ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))]"
                                : isPicked
                                ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_11%,var(--bg-surface))]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-60"
                            )}
                          >
                            <div className="flex items-center gap-3.5">
                              <span
                                className={cn(
                                  "flex size-9 items-center justify-center rounded-xl border font-mono text-sm font-bold",
                                  isAnswered && isRight
                                    ? "border-[var(--success)] bg-[var(--success)] text-[var(--bg-surface)]"
                                    : isAnswered && isPicked
                                    ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--bg-surface)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                                )}
                              >
                                {opt.key}
                              </span>
                              <span className="font-display text-xl font-semibold text-[var(--text-primary)]">
                                {opt.word}
                              </span>
                            </div>
                            <Kbd>{opt.hotkey}</Kbd>
                          </button>
                        );
                      })}
                    </div>

                    {/* 4-Dimension Differentiation Matrix Reveal */}
                    {isAnswered && (
                      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {isCorrect ? (
                            <Badge tone="success">
                              <CheckCircle2 className="size-3.5" />
                              语境精准拿捏！用时 {formatMs(lastAnswerMs ?? 0)}
                            </Badge>
                          ) : (
                            <Badge tone="danger">
                              <XCircle className="size-3.5" />
                              语境错位 · 最佳搭配应为「
                              {currentWordItem.answer === "A"
                                ? currentWordItem.wordA
                                : currentWordItem.wordB}
                              」
                            </Badge>
                          )}
                          <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                            四维辨析矩阵 · {currentWordItem.wordA} vs{" "}
                            {currentWordItem.wordB}
                          </span>
                        </div>

                        <KnowledgeStarChips
                          stars={currentMatchedStars}
                          variant={isCorrect ? "correct" : "wrong"}
                          from="drills"
                        />

                        <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
                          <strong className="text-[var(--accent-primary)]">
                            语境破题：
                          </strong>
                          {currentWordItem.explanation}
                        </p>

                        {/* 4-Dimension Matrix */}
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {[
                            {
                              label: "语意轻重",
                              icon: Scale,
                              value: currentWordItem.diffDimensions.severity,
                              tone: "primary" as Tone,
                            },
                            {
                              label: "感情色彩",
                              icon: HeartHandshake,
                              value: currentWordItem.diffDimensions.emotion,
                              tone: "warning" as Tone,
                            },
                            {
                              label: "搭配对象",
                              icon: Link2,
                              value: currentWordItem.diffDimensions.collocation,
                              tone: "success" as Tone,
                            },
                            {
                              label: "适用语境",
                              icon: Compass,
                              value: currentWordItem.diffDimensions.context,
                              tone: "neutral" as Tone,
                            },
                          ].map((dim) => {
                            const DimIcon = dim.icon;
                            return (
                              <div
                                key={dim.label}
                                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                              >
                                <div className="flex items-center gap-2">
                                  <Badge tone={dim.tone}>
                                    <DimIcon className="size-3" />
                                    {dim.label}
                                  </Badge>
                                </div>
                                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
                                  {dim.value}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-end">
                          <Button onClick={handleNext}>
                            下一组易混词
                            <Kbd className="ml-1 bg-transparent text-current opacity-80">
                              Enter
                            </Kbd>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== CLASSIC DOJO 4: POLITICS TRAP ==================== */}
                {activeDojo === "politics_trap" && currentPoliticsItem && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="danger">新大纲高频定语排雷</Badge>
                        <Badge tone="primary">
                          {currentPoliticsItem.topic}
                        </Badge>
                      </div>
                      {isAnswered && (
                        <Badge tone="warning">
                          挖坑靶点：{currentPoliticsItem.trapTarget}
                        </Badge>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
                      <p className="font-display text-lg leading-9 text-[var(--text-primary)]">
                        {renderSentenceWithBlank(
                          currentPoliticsItem.statement,
                          isAnswered
                            ? currentPoliticsItem.options.find(
                                (o) => o.key === currentPoliticsItem.answer
                              )?.text
                            : undefined
                        )}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {currentPoliticsItem.options.map((opt, optIdx) => {
                        const isPicked = selectedChoice === opt.key;
                        const isRight = opt.key === currentPoliticsItem.answer;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => pickPoliticsTrap(opt.key)}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                              !isAnswered
                                ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                                : isRight
                                ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_11%,var(--bg-surface))]"
                                : isPicked
                                ? "border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_11%,var(--bg-surface))]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-60"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  "flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold",
                                  isAnswered && isRight
                                    ? "border-[var(--success)] bg-[var(--success)] text-[var(--bg-surface)]"
                                    : isAnswered && isPicked
                                    ? "border-[var(--danger)] bg-[var(--danger)] text-[var(--bg-surface)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                                )}
                              >
                                {opt.key}
                              </span>
                              <span className="text-sm font-semibold text-[var(--text-primary)]">
                                {opt.text}
                              </span>
                            </div>
                            <Kbd>{optIdx + 1}</Kbd>
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {isCorrect ? (
                            <Badge tone="success">
                              <CheckCircle2 className="size-3.5" />
                              成功排雷！定语精准命中（
                              {formatMs(lastAnswerMs ?? 0)}）
                            </Badge>
                          ) : (
                            <Badge tone="danger">
                              <XCircle className="size-3.5" />
                              踩中定语坑！准确表述为{" "}
                              {currentPoliticsItem.answer}
                            </Badge>
                          )}
                          <Badge tone="warning">
                            高频挖坑点：{currentPoliticsItem.trapTarget}
                          </Badge>
                        </div>

                        <KnowledgeStarChips
                          stars={currentMatchedStars}
                          variant={isCorrect ? "correct" : "wrong"}
                          from="drills"
                        />

                        {/* Pitfall Analysis */}
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                          <div className="text-xs font-semibold text-[var(--danger)]">
                            排雷拆解 · 命题人怎么挖坑？
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                            {currentPoliticsItem.pitfallAnalysis}
                          </p>
                        </div>

                        {/* Shenlun Golden Quote Conversion + One-Click Collect */}
                        <div
                          className="rounded-xl border p-4"
                          style={{
                            borderColor:
                              "color-mix(in srgb, var(--accent-primary) 30%, var(--border-subtle))",
                            background: "var(--accent-soft)",
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                              <Sparkles className="size-4" />
                              <span>一材多用 · 申论转化金句</span>
                            </div>
                            <Button
                              variant={
                                savedItemIds[currentPoliticsItem.id] ||
                                savedMaterials.some(
                                  (m) =>
                                    m.topic === currentPoliticsItem.topic &&
                                    m.usage === currentPoliticsItem.shenlunUsage
                                )
                                  ? "secondary"
                                  : "primary"
                              }
                              size="sm"
                              loading={
                                savingMaterialId === currentPoliticsItem.id
                              }
                              disabled={
                                Boolean(savedItemIds[currentPoliticsItem.id]) ||
                                savedMaterials.some(
                                  (m) =>
                                    m.topic === currentPoliticsItem.topic &&
                                    m.usage === currentPoliticsItem.shenlunUsage
                                )
                              }
                              onClick={() =>
                                handleSaveClassicPoliticsMaterial(
                                  currentPoliticsItem
                                )
                              }
                            >
                              {savedItemIds[currentPoliticsItem.id] ||
                              savedMaterials.some(
                                (m) =>
                                  m.topic === currentPoliticsItem.topic &&
                                  m.usage === currentPoliticsItem.shenlunUsage
                              ) ? (
                                <>
                                  <BookmarkCheck className="size-3.5 text-[var(--success)]" />
                                  已收藏进申论弹药库
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="size-3.5" />
                                  一键收藏进申论素材弹药库
                                </>
                              )}
                            </Button>
                          </div>
                          <p className="mt-2.5 border-l-2 border-[var(--accent-primary)] pl-3 font-display text-sm leading-7 text-[var(--text-primary)]">
                            {currentPoliticsItem.shenlunUsage}
                          </p>
                        </div>

                        <div className="flex justify-end">
                          <Button onClick={handleNext}>
                            下一道排雷微卡
                            <Kbd className="ml-1 bg-transparent text-current opacity-80">
                              Enter
                            </Kbd>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </Card>
        </div>

        {/* Right Column for Politics Dojo (visible in BOTH bank & classic modes): Saved Shenlun Material Arsenal */}
        {activeDojo === "politics_trap" && (
          <div className="lg:col-span-4">
            <Card className="sticky top-24 space-y-4">
              <CardHeader
                title={
                  <span className="inline-flex items-center gap-2">
                    <BookMarked className="size-4 text-[var(--accent-primary)]" />
                    申论素材弹药库
                  </span>
                }
                description="真题模式与微卡模式均可一键提取权威表述收藏，实现行测政治与申论大作文双向反哺。"
                action={<Badge tone="primary">{savedMaterials.length} 条</Badge>}
              />

              {savedMaterials.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-8 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                  答完左侧政治排雷题后，点击「一键收藏进申论素材弹药库」，核心表述与解析提炼将永久沉淀于此。
                </div>
              ) : (
                <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
                  {savedMaterials.map((mat) => (
                    <div
                      key={mat.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="primary" className="max-w-[200px] truncate">
                          {mat.topic}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleCopyQuote(mat)}
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                        >
                          {copiedMatId === mat.id ? (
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
                      <p className="mt-2 font-display leading-relaxed text-[var(--text-primary)]">
                        {mat.quote}
                      </p>
                      <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 leading-relaxed text-[var(--text-secondary)]">
                        <strong className="text-[var(--accent-primary)]">
                          申论转化：
                        </strong>
                        {mat.usage}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* ==================== PERSISTENT REVIEW FOOTPRINT & 3D STAR JUMP PANEL ==================== */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--text-primary)]">
              <History className="size-4 text-[var(--accent-primary)]" />
              本场答题足迹 &amp; 错题知识点直达
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              本地持久化保存最近 {REVIEW_LOG_MAX_ENTRIES} 条作答记录（答错、超时与答对全量留痕）。点击任意知识星辰即刻跃迁至 3D 云图定位复盘，返回后记录依然完好。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
              <button
                type="button"
                onClick={() => setReviewFilter("wrong")}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  effectiveReviewTab === "wrong"
                    ? "bg-[var(--danger)] text-[var(--bg-surface)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>错题本</span>
                <span className="font-mono">({wrongReviewLogs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter("all")}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  effectiveReviewTab === "all"
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>全部已答</span>
                <span className="font-mono">({reviewLog.length})</span>
              </button>
            </div>

            {reviewLog.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearReviewLog}
                title="清空本地答题足迹"
              >
                <Trash2 className="size-3.5" />
                清空记录
              </Button>
            )}
          </div>
        </div>

        {visibleReviewLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
            {reviewLog.length === 0
              ? "开始作答任意一道题后，这里会自动沉淀每道题的对错、耗时及可直达 3D 知识星河的对应考点芯片。"
              : "太棒了！当前暂无错题记录，可切换「全部已答」回顾已掌握的知识点星辰。"}
          </div>
        ) : (
          <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
            {visibleReviewLogs.map((entry) => (
              <div
                key={entry.id}
                className={cn(
                  "rounded-xl border p-3.5 transition-colors",
                  entry.isCorrect
                    ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    : "border-[color-mix(in_srgb,var(--danger)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--danger)_4%,var(--bg-surface))]"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.timedOut ? (
                        <Badge tone="danger">
                          <Clock className="size-3" />
                          超时
                        </Badge>
                      ) : entry.isCorrect ? (
                        <Badge tone="success">
                          <CheckCircle2 className="size-3" />
                          答对
                        </Badge>
                      ) : (
                        <Badge tone="danger">
                          <XCircle className="size-3" />
                          答错
                        </Badge>
                      )}
                      <Badge tone="primary">{entry.dojoLabel}</Badge>
                      <Badge tone="neutral">
                        {entry.sourceMode === "bank" ? "真题" : "微卡"}
                      </Badge>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {formatMs(entry.elapsedMs)}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        ·{" "}
                        {new Date(entry.createdAt).toLocaleTimeString("zh-CN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed font-medium text-[var(--text-primary)]">
                      {entry.summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="text-[var(--text-secondary)]">
                        你的选择：
                        <strong
                          className={cn(
                            entry.isCorrect
                              ? "text-[var(--success)]"
                              : "text-[var(--danger)]"
                          )}
                        >
                          {entry.yourChoice}
                        </strong>
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        正确答案：
                        <strong className="text-[var(--success)]">
                          {entry.correctChoice}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Quick FSRS sync right from the review log for wrong bank questions */}
                  {!entry.isCorrect &&
                    entry.sourceMode === "bank" &&
                    entry.bankMeta && (
                      <Button
                        variant={
                          fsrsSyncedIds[entry.questionId]
                            ? "secondary"
                            : "outline"
                        }
                        size="sm"
                        loading={syncingFsrsId === entry.questionId}
                        disabled={Boolean(fsrsSyncedIds[entry.questionId])}
                        onClick={() =>
                          handleSyncFsrs({
                            questionId: entry.questionId,
                            module: entry.bankMeta!.module,
                            subType: entry.bankMeta!.subType,
                            selected: entry.bankMeta!.selected,
                            isSkipped: entry.timedOut,
                            timeSpentSec: Number(
                              (entry.elapsedMs / 1000).toFixed(1)
                            ),
                            standardTimeSec: entry.bankMeta!.standardTimeSec,
                          })
                        }
                      >
                        {fsrsSyncedIds[entry.questionId] ? (
                          <>
                            <CheckCircle2 className="size-3 text-[var(--success)]" />
                            已入 FSRS
                          </>
                        ) : (
                          <>
                            <Brain className="size-3" />
                            入 FSRS
                          </>
                        )}
                      </Button>
                    )}
                </div>

                {/* Direct 3D Knowledge Star Jump Chips */}
                {entry.matchedStars && entry.matchedStars.length > 0 && (
                  <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5">
                    <KnowledgeStarChips
                      stars={entry.matchedStars}
                      variant={entry.isCorrect ? "correct" : "wrong"}
                      compact
                      from="drills"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default MicroDrillsGym;
