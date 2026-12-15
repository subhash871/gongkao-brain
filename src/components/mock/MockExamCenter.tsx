"use client";
import { ExamImages, OfficialAnalysis } from "@/components/ui/ExamContent";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Crosshair,
  FastForward,
  FileCheck2,
  Flag,
  Flame,
  Globe2,
  Keyboard,
  Layers,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  Undo2,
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
  StatTile,
} from "@/components/ui/primitives";
import { KnowledgeStarChips } from "@/components/ui/KnowledgeStarChips";
import type { ExamPaperSummary, QuestionBankFacets } from "@/lib/question-bank";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { cn, formatSeconds } from "@/lib/utils";
import {
  XINGCE_MODULE_META,
  type AttemptRecord,
  type ConfidenceLevel,
  type OptionKey,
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

const CONFIDENCE_OPTIONS: {
  value: Exclude<ConfidenceLevel, "skip">;
  label: string;
  hotkey: string;
  tone: "success" | "warning" | "danger";
}[] = [
  { value: "sure", label: "稳拿", hotkey: "Q", tone: "success" },
  { value: "hesitant", label: "纠结", hotkey: "W", tone: "warning" },
  { value: "guess", label: "纯蒙", hotkey: "E", tone: "danger" },
];

const CUSTOM_PRESETS: {
  label: string;
  duration: number;
  distribution: Record<XingceModule, number>;
}[] = [
  {
    label: "国考副省级 135 题",
    duration: 120,
    distribution: { zhengzhi: 20, changshi: 15, yanyu: 30, shuliang: 15, panduan: 35, ziliao: 20 },
  },
  {
    label: "省考联考 120 题",
    duration: 120,
    distribution: { zhengzhi: 15, changshi: 15, yanyu: 30, shuliang: 10, panduan: 30, ziliao: 20 },
  },
  {
    label: "60 分钟半程冲刺 65 题",
    duration: 60,
    distribution: { zhengzhi: 10, changshi: 5, yanyu: 15, shuliang: 5, panduan: 15, ziliao: 15 },
  },
  {
    label: "言语+判断+资料 三巨头 75 题",
    duration: 75,
    distribution: { zhengzhi: 0, changshi: 0, yanyu: 25, shuliang: 0, panduan: 30, ziliao: 20 },
  },
];

type ViewMode = "lobby" | "exam" | "report";
type LobbyTab = "mock" | "real" | "custom";
type ReportFilter = "issues" | "wrong" | "pseudo" | "all";

interface AnswerState {
  selected: OptionKey | null;
  firstSelected: OptionKey | null;
  flipCount: number;
  confidence: Exclude<ConfidenceLevel, "skip">;
  isSkipped: boolean;
  flagged: boolean;
  timeSpentSec: number;
}

interface GradedItem {
  index: number;
  question: XingceQuestion;
  answer: AnswerState;
  isAnswered: boolean;
  isCorrect: boolean;
  isTrueMastery: boolean;
  isPseudoMastery: boolean;
  flipOutcome: AttemptRecord["flipOutcome"];
}

interface ModuleReportRow {
  module: XingceModule;
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  skipped: number;
  unanswered: number;
  trueMastery: number;
  accuracyPct: number;
  trueMasteryPct: number;
  earnedScore: number;
  maxScore: number;
  totalTimeSec: number;
  avgTimeSec: number;
  stdTimeAvgSec: number;
}

interface ExamReport {
  paper: ExamPaperSummary;
  totalQuestions: number;
  answeredCount: number;
  skippedCount: number;
  unansweredCount: number;
  correctCount: number;
  wrongCount: number;
  trueMasteryCount: number;
  guessCorrectCount: number;
  hesitantCorrectCount: number;
  flipRightToWrong: number;
  flipWrongToRight: number;
  rawScore: number;
  maxRawScore: number;
  normalizedScore: number;
  accuracyPct: number;
  answeredAccuracyPct: number;
  trueMasteryPct: number;
  totalTimeSec: number;
  durationSec: number;
  avgTimeSec: number;
  overtimeCount: number;
  moduleBreakdown: ModuleReportRow[];
  items: GradedItem[];
}

interface SyncStatus {
  syncing: boolean;
  done: number;
  total: number;
  fsrsEnrolled: number;
  failed: number;
}

function createEmptyAnswer(): AnswerState {
  return {
    selected: null,
    firstSelected: null,
    flipCount: 0,
    confidence: "sure",
    isSkipped: false,
    flagged: false,
    timeSpentSec: 0,
  };
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function computeFlipOutcome(
  ans: AnswerState,
  correctAnswer: OptionKey
): AttemptRecord["flipOutcome"] {
  if (ans.isSkipped || ans.flipCount <= 0 || !ans.firstSelected || !ans.selected) {
    return "none";
  }
  if (ans.firstSelected === ans.selected) return "none";
  const firstRight = ans.firstSelected === correctAnswer;
  const finalRight = ans.selected === correctAnswer;
  if (firstRight && !finalRight) return "right_to_wrong";
  if (!firstRight && finalRight) return "wrong_to_right";
  return "wrong_to_wrong";
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

function gradeTierMeta(score: number): { label: string; tone: "success" | "primary" | "warning" | "danger" } {
  if (score >= 76) return { label: "上岸领跑梯队", tone: "success" };
  if (score >= 68) return { label: "进面核心竞争区", tone: "primary" };
  if (score >= 58) return { label: "冲刺拉分攻坚期", tone: "warning" };
  return { label: "基础提速夯实期", tone: "danger" };
}

export function MockExamCenter() {
  const [view, setView] = useState<ViewMode>("lobby");
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>("real");

  // Lobby data
  const [onlyComplete, setOnlyComplete] = useState(true);
  const [papers, setPapers] = useState<ExamPaperSummary[]>([]);
  const [facets, setFacets] = useState<QuestionBankFacets | null>(null);
  const [loadingLobby, setLoadingLobby] = useState(true);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [startingPaperId, setStartingPaperId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Real paper lobby filters
  const [realProvince, setRealProvince] = useState("all");
  const [realYear, setRealYear] = useState("all");
  const [realSearch, setRealSearch] = useState("");
  const [realVisibleLimit, setRealVisibleLimit] = useState(24);

  // Custom smart paper builder state
  const [customName, setCustomName] = useState("");
  const [customProvince, setCustomProvince] = useState("全国通用");
  const [customDuration, setCustomDuration] = useState(120);
  const [customDist, setCustomDist] = useState<Record<XingceModule, number>>({
    zhengzhi: 20,
    changshi: 15,
    yanyu: 30,
    shuliang: 15,
    panduan: 35,
    ziliao: 20,
  });
  const [creatingCustom, setCreatingCustom] = useState(false);

  // Active exam state
  const [activePaper, setActivePaper] = useState<ExamPaperSummary | null>(null);
  const [examQuestions, setExamQuestions] = useState<XingceQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [examElapsedSec, setExamElapsedSec] = useState(0);
  const [currentQElapsedSec, setCurrentQElapsedSec] = useState(0);
  const [confirmHandoverOpen, setConfirmHandoverOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  // Report state
  const [report, setReport] = useState<ExamReport | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [reportFilter, setReportFilter] = useState<ReportFilter>("issues");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Refs for accurate timing and race-free auto-submit
  const questionEnteredAtRef = useRef<number>(Date.now());
  const answersRef = useRef<Record<string, AnswerState>>({});
  const examElapsedRef = useRef<number>(0);
  const handedOverRef = useRef<boolean>(false);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    examElapsedRef.current = examElapsedSec;
  }, [examElapsedSec]);

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const examStartRef = useRef(0);
  const examDeadlineRef = useRef(0);
  const currentIdxRef = useRef(0);

  useEffect(() => {
    currentIdxRef.current = currentIdx;
  }, [currentIdx]);

  // Auto-hide global mobile bottom nav during active exam focus session
  useEffect(() => {
    if (view === "exam") {
      document.body.dataset.mobileFocus = "true";
    } else {
      delete document.body.dataset.mobileFocus;
      setMobileSheetOpen(false);
    }
    return () => {
      delete document.body.dataset.mobileFocus;
    };
  }, [view]);

  // Lock background scroll while any mobile sheet or modal is open
  useEffect(() => {
    if (!(mobileSheetOpen || confirmHandoverOpen || confirmExitOpen)) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileSheetOpen, confirmHandoverOpen, confirmExitOpen]);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3400);
  }, []);

  // Load lobby papers + facets
  const loadLobby = useCallback(async () => {
    setLoadingLobby(true);
    setLobbyError(null);
    try {
      const res = await fetch("/api/papers", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`加载试卷大厅失败（HTTP ${res.status}）`);
      }
      const data = (await res.json()) as {
        ok?: boolean;
        papers?: ExamPaperSummary[];
        facets?: QuestionBankFacets;
        error?: string;
      };
      if (!data.ok) {
        throw new Error(data.error ?? "加载试卷目录失败");
      }
      setPapers(Array.isArray(data.papers) ? data.papers : []);
      setFacets(data.facets ?? null);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : "加载全真模考大厅异常");
    } finally {
      setLoadingLobby(false);
    }
  }, []);

  useEffect(() => {
    void loadLobby();
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, [loadLobby]);

  // Derived lobby paper buckets
  const mockPapers = useMemo(
    () => papers.filter((p) => p.isMock),
    [papers, onlyComplete]
  );

  const realPapers = useMemo(
    () => papers.filter((p) => !p.isMock && (!onlyComplete || p.isComplete)),
    [papers, onlyComplete]
  );

  const realPaperProvinces = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of realPapers) {
      map.set(p.province, (map.get(p.province) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [realPapers]);

  const realPaperYears = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of realPapers) {
      if (p.year > 2000) {
        map.set(p.year, (map.get(p.year) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year);
  }, [realPapers]);

  const filteredRealPapers = useMemo(() => {
    const q = realSearch.trim().toLowerCase();
    return realPapers.filter((p) => {
      if (realProvince !== "all" && p.province !== realProvince && !p.name.includes(realProvince)) {
        return false;
      }
      if (realYear !== "all" && String(p.year) !== realYear) {
        return false;
      }
      if (q && !`${p.name} ${p.province} ${p.year} ${p.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [realPapers, realProvince, realYear, realSearch]);

  useEffect(() => {
    setRealVisibleLimit(24);
  }, [realProvince, realYear, realSearch]);

  // Custom builder telemetry
  const customTotalQuestions = useMemo(
    () => MODULE_ORDER.reduce((sum, m) => sum + (customDist[m] ?? 0), 0),
    [customDist]
  );

  const customEstimatedFullScore = useMemo(
    () =>
      MODULE_ORDER.reduce(
        (sum, m) => sum + (customDist[m] ?? 0) * XINGCE_MODULE_META[m].scorePerQuestion,
        0
      ),
    [customDist]
  );

  // Initialize an exam session
  const launchExamSession = useCallback(
    (paper: ExamPaperSummary, questions: XingceQuestion[]) => {
      const initialAnswers: Record<string, AnswerState> = {};
      for (const q of questions) {
        initialAnswers[q.id] = createEmptyAnswer();
      }
      handedOverRef.current = false;
      setActivePaper(paper);
      setExamQuestions(questions);
      setAnswers(initialAnswers);
      answersRef.current = initialAnswers;
      setCurrentIdx(0);
      currentIdxRef.current = 0;
      const now = Date.now();
      examStartRef.current = now;
      examDeadlineRef.current = now + paper.durationMinutes * 60_000;
      setRemainingSec(paper.durationMinutes * 60);
      setExamElapsedSec(0);
      examElapsedRef.current = 0;
      setCurrentQElapsedSec(0);
      questionEnteredAtRef.current = now;
      setConfirmHandoverOpen(false);
      setConfirmExitOpen(false);
      setReport(null);
      setSyncStatus(null);
      setView("exam");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    []
  );

  const handleStartPaper = useCallback(
    async (paperId: string) => {
      if (startingPaperId) return;
      setStartingPaperId(paperId);
      try {
        const res = await fetch(
          `/api/papers?paperId=${encodeURIComponent(paperId)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          ok?: boolean;
          paper?: ExamPaperSummary;
          questions?: XingceQuestion[];
          error?: string;
        };
        if (!res.ok || !data.ok || !data.paper || !Array.isArray(data.questions) || data.questions.length === 0) {
          throw new Error(data.error ?? "未能组装该套试卷，请稍后重试");
        }
        launchExamSession(data.paper, data.questions);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : "启动模考失败");
      } finally {
        setStartingPaperId(null);
      }
    },
    [startingPaperId, launchExamSession, showNotice]
  );

  const handleStartCustomPaper = useCallback(async () => {
    if (creatingCustom) return;
    if (customTotalQuestions <= 0) {
      showNotice("请至少为一个模块分配题目数量");
      return;
    }
    setCreatingCustom(true);
    try {
      const res = await fetch("/api/papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customName.trim() || undefined,
          province: customProvince,
          durationMinutes: customDuration,
          distribution: customDist,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        paper?: ExamPaperSummary;
        questions?: XingceQuestion[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.paper || !Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error(data.error ?? "智能组卷失败，请调整题量配置");
      }
      launchExamSession(data.paper, data.questions);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "自定义智能组卷异常");
    } finally {
      setCreatingCustom(false);
    }
  }, [
    creatingCustom,
    customTotalQuestions,
    customName,
    customProvince,
    customDuration,
    customDist,
    launchExamSession,
    showNotice,
  ]);

  // Flush elapsed seconds on current question into answers state
  const flushCurrentQuestionTime = useCallback(
    (snapshot?: Record<string, AnswerState>): Record<string, AnswerState> => {
      const base = snapshot ?? answersRef.current;
      const curQ = examQuestions[currentIdx];
      if (!curQ) return base;
      const deltaSec = Math.max(0, (Date.now() - questionEnteredAtRef.current) / 1000);
      questionEnteredAtRef.current = Date.now();
      const prev = base[curQ.id] ?? createEmptyAnswer();
      const updated: Record<string, AnswerState> = {
        ...base,
        [curQ.id]: {
          ...prev,
          timeSpentSec: Number((prev.timeSpentSec + deltaSec).toFixed(1)),
        },
      };
      answersRef.current = updated;
      return updated;
    },
    [examQuestions, currentIdx]
  );

  // Switch question cleanly while saving time
  const jumpToQuestion = useCallback(
    (nextIdx: number) => {
      if (examQuestions.length === 0) return;
      const clamped = Math.max(0, Math.min(examQuestions.length - 1, nextIdx));
      if (clamped === currentIdx) return;
      const flushed = flushCurrentQuestionTime();
      setAnswers(flushed);
      setCurrentIdx(clamped);
      const targetQ = examQuestions[clamped];
      setCurrentQElapsedSec(Math.floor(flushed[targetQ.id]?.timeSpentSec ?? 0));
      questionEnteredAtRef.current = Date.now();
    },
    [examQuestions, currentIdx, flushCurrentQuestionTime]
  );

  // Handover: compute full exam report + parallel batch sync to POST /api/attempts
  const executeHandover = useCallback(
    async (reason: "manual" | "timeout") => {
      if (handedOverRef.current || !activePaper || examQuestions.length === 0) return;
      handedOverRef.current = true;
      setConfirmHandoverOpen(false);

      const finalAnswers = flushCurrentQuestionTime();
      setAnswers(finalAnswers);

      const items: GradedItem[] = examQuestions.map((q, index) => {
        const ans = finalAnswers[q.id] ?? createEmptyAnswer();
        const isAnswered = !ans.isSkipped && ans.selected !== null;
        const isCorrect = isAnswered && ans.selected === q.answer;
        const isTrueMastery = isCorrect && ans.confidence === "sure";
        const isPseudoMastery = isCorrect && ans.confidence !== "sure";
        const flipOutcome = computeFlipOutcome(ans, q.answer);
        return {
          index,
          question: q,
          answer: ans,
          isAnswered,
          isCorrect,
          isTrueMastery,
          isPseudoMastery,
          flipOutcome,
        };
      });

      const totalQuestions = items.length;
      const answeredCount = items.filter((i) => i.isAnswered).length;
      const skippedCount = items.filter((i) => i.answer.isSkipped).length;
      const unansweredCount = totalQuestions - answeredCount - skippedCount;
      const correctCount = items.filter((i) => i.isCorrect).length;
      const wrongCount = answeredCount - correctCount;
      const trueMasteryCount = items.filter((i) => i.isTrueMastery).length;
      const guessCorrectCount = items.filter(
        (i) => i.isCorrect && i.answer.confidence === "guess"
      ).length;
      const hesitantCorrectCount = items.filter(
        (i) => i.isCorrect && i.answer.confidence === "hesitant"
      ).length;
      const flipRightToWrong = items.filter(
        (i) => i.flipOutcome === "right_to_wrong"
      ).length;
      const flipWrongToRight = items.filter(
        (i) => i.flipOutcome === "wrong_to_right"
      ).length;
      const overtimeCount = items.filter(
        (i) => i.answer.timeSpentSec > i.question.standardTimeSec * 1.25
      ).length;

      let rawScore = 0;
      let maxRawScore = 0;
      const modMap = new Map<XingceModule, GradedItem[]>();
      for (const item of items) {
        const w = XINGCE_MODULE_META[item.question.module].scorePerQuestion;
        maxRawScore += w;
        if (item.isCorrect) rawScore += w;
        const list = modMap.get(item.question.module) ?? [];
        list.push(item);
        modMap.set(item.question.module, list);
      }

      const normalizedScore =
        maxRawScore > 0 ? Number(((rawScore / maxRawScore) * 100).toFixed(1)) : 0;

      const moduleBreakdown: ModuleReportRow[] = MODULE_ORDER.filter((m) =>
        modMap.has(m)
      ).map((mod) => {
        const list = modMap.get(mod) ?? [];
        const total = list.length;
        const answered = list.filter((i) => i.isAnswered).length;
        const correct = list.filter((i) => i.isCorrect).length;
        const wrong = answered - correct;
        const skipped = list.filter((i) => i.answer.isSkipped).length;
        const unanswered = total - answered - skipped;
        const trueMastery = list.filter((i) => i.isTrueMastery).length;
        const w = XINGCE_MODULE_META[mod].scorePerQuestion;
        const totalTimeSec = list.reduce((s, i) => s + i.answer.timeSpentSec, 0);
        const stdSum = list.reduce((s, i) => s + i.question.standardTimeSec, 0);
        return {
          module: mod,
          total,
          answered,
          correct,
          wrong,
          skipped,
          unanswered,
          trueMastery,
          accuracyPct: total > 0 ? Math.round((correct / total) * 100) : 0,
          trueMasteryPct: total > 0 ? Math.round((trueMastery / total) * 100) : 0,
          earnedScore: Number((correct * w).toFixed(1)),
          maxScore: Number((total * w).toFixed(1)),
          totalTimeSec: Number(totalTimeSec.toFixed(1)),
          avgTimeSec: total > 0 ? Number((totalTimeSec / total).toFixed(1)) : 0,
          stdTimeAvgSec: total > 0 ? Math.round(stdSum / total) : 60,
        };
      });

      const totalTimeSec = Math.max(1, examElapsedRef.current);
      const builtReport: ExamReport = {
        paper: activePaper,
        totalQuestions,
        answeredCount,
        skippedCount,
        unansweredCount,
        correctCount,
        wrongCount,
        trueMasteryCount,
        guessCorrectCount,
        hesitantCorrectCount,
        flipRightToWrong,
        flipWrongToRight,
        rawScore: Number(rawScore.toFixed(1)),
        maxRawScore: Number(maxRawScore.toFixed(1)),
        normalizedScore,
        accuracyPct:
          totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0,
        answeredAccuracyPct:
          answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0,
        trueMasteryPct:
          totalQuestions > 0
            ? Math.round((trueMasteryCount / totalQuestions) * 100)
            : 0,
        totalTimeSec,
        durationSec: activePaper.durationMinutes * 60,
        avgTimeSec:
          answeredCount + skippedCount > 0
            ? Number((totalTimeSec / (answeredCount + skippedCount)).toFixed(1))
            : 0,
        overtimeCount,
        moduleBreakdown,
        items,
      };

      // Pre-expand first 3 wrong / issue questions in the report
      const initialExpanded: Record<string, boolean> = {};
      const issueItems = items.filter((i) => !i.isTrueMastery);
      for (const item of issueItems.slice(0, 3)) {
        initialExpanded[item.question.id] = true;
      }

      setReport(builtReport);
      setExpandedIds(initialExpanded);
      setReportFilter(issueItems.length > 0 ? "issues" : "all");
      setView("report");
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (reason === "timeout") {
        showNotice("⏰ 考试时间到！系统已自动收卷并生成全真模考体检报告");
      }

      // Parallel batch submit touched questions (answered + explicitly skipped) to POST /api/attempts
      const toSync = items.filter((i) => i.isAnswered || i.answer.isSkipped);
      if (toSync.length === 0) {
        setSyncStatus({
          syncing: false,
          done: 0,
          total: 0,
          fsrsEnrolled: 0,
          failed: 0,
        });
        return;
      }

      setSyncStatus({
        syncing: true,
        done: 0,
        total: toSync.length,
        fsrsEnrolled: 0,
        failed: 0,
      });

      const CONCURRENCY = 6;
      let done = 0;
      let fsrsEnrolled = 0;
      let failed = 0;

      for (let i = 0; i < toSync.length; i += CONCURRENCY) {
        const batch = toSync.slice(i, i + CONCURRENCY);
        await Promise.all(
          batch.map(async (item) => {
            try {
              const res = await fetch("/api/attempts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  questionId: item.question.id,
                  module: item.question.module,
                  subType: item.question.subType,
                  selected: item.answer.isSkipped
                    ? "SKIP"
                    : item.answer.selected ?? "SKIP",
                  firstSelected: item.answer.firstSelected ?? undefined,
                  flipCount: item.answer.flipCount,
                  flipOutcome: item.flipOutcome,
                  isCorrect: item.isCorrect,
                  isSkipped: item.answer.isSkipped,
                  confidence: item.answer.isSkipped
                    ? "skip"
                    : item.answer.confidence,
                  timeSpentSec: Math.max(0.5, item.answer.timeSpentSec),
                  standardTimeSec: item.question.standardTimeSec,
                }),
              });
              if (res.ok) {
                const payload = (await res.json()) as { fsrsEnrolled?: boolean };
                if (payload.fsrsEnrolled) fsrsEnrolled += 1;
              } else {
                failed += 1;
              }
            } catch {
              failed += 1;
            } finally {
              done += 1;
            }
          })
        );
        setSyncStatus({
          syncing: done < toSync.length,
          done,
          total: toSync.length,
          fsrsEnrolled,
          failed,
        });
      }

      window.dispatchEvent(new CustomEvent("gongkao-attempt-updated"));
    },
    [activePaper, examQuestions, flushCurrentQuestionTime, showNotice]
  );

  // Wall-clock exam countdown & per-question stopwatch (immune to rapid question switching & background sleep)
  useEffect(() => {
    if (view !== "exam" || !activePaper) return;
    const totalSec = activePaper.durationMinutes * 60;
    const tick = () => {
      const now = Date.now();
      const elapsed = Math.min(totalSec, Math.max(0, Math.floor((now - examStartRef.current) / 1000)));
      const remaining = Math.max(0, Math.ceil((examDeadlineRef.current - now) / 1000));
      examElapsedRef.current = elapsed;
      setExamElapsedSec(elapsed);
      setRemainingSec(remaining);
      if (remaining === 0 && !handedOverRef.current) {
        void executeHandover("timeout");
      }
      const curQ = examQuestions[currentIdxRef.current];
      if (curQ) {
        const stored = answersRef.current[curQ.id]?.timeSpentSec ?? 0;
        const delta = Math.max(0, (Math.min(now, examDeadlineRef.current) - questionEnteredAtRef.current) / 1000);
        setCurrentQElapsedSec(Math.floor(stored + delta));
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [view, activePaper, examQuestions, executeHandover]);

  // Answer interactions in exam room
  const currentQuestion = view === "exam" ? examQuestions[currentIdx] ?? null : null;
  const currentAnswer: AnswerState = currentQuestion
    ? answers[currentQuestion.id] ?? createEmptyAnswer()
    : createEmptyAnswer();

  const handleSelectOption = useCallback(
    (key: OptionKey) => {
      if (!currentQuestion) return;
      setAnswers((prev) => {
        const old = prev[currentQuestion.id] ?? createEmptyAnswer();
        const nextFirst = old.firstSelected ?? key;
        const nextFlip =
          old.selected !== null && old.selected !== key
            ? old.flipCount + 1
            : old.flipCount;
        const updated = {
          ...prev,
          [currentQuestion.id]: {
            ...old,
            selected: key,
            firstSelected: nextFirst,
            flipCount: nextFlip,
            isSkipped: false,
          },
        };
        answersRef.current = updated;
        return updated;
      });
    },
    [currentQuestion]
  );

  const handleSetConfidence = useCallback(
    (conf: Exclude<ConfidenceLevel, "skip">) => {
      if (!currentQuestion) return;
      setAnswers((prev) => {
        const old = prev[currentQuestion.id] ?? createEmptyAnswer();
        const updated = {
          ...prev,
          [currentQuestion.id]: {
            ...old,
            confidence: conf,
          },
        };
        answersRef.current = updated;
        return updated;
      });
    },
    [currentQuestion]
  );

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const old = prev[currentQuestion.id] ?? createEmptyAnswer();
      const updated = {
        ...prev,
        [currentQuestion.id]: {
          ...old,
          flagged: !old.flagged,
        },
      };
      answersRef.current = updated;
      return updated;
    });
  }, [currentQuestion]);

  const handleStrategicSkip = useCallback(() => {
    if (!currentQuestion) return;
    const flushed = flushCurrentQuestionTime();
    const old = flushed[currentQuestion.id] ?? createEmptyAnswer();
    const updated: Record<string, AnswerState> = {
      ...flushed,
      [currentQuestion.id]: {
        ...old,
        selected: null,
        isSkipped: true,
      },
    };
    answersRef.current = updated;
    setAnswers(updated);
    if (currentIdx + 1 < examQuestions.length) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setCurrentQElapsedSec(
        Math.floor(updated[examQuestions[nextIdx].id]?.timeSpentSec ?? 0)
      );
      questionEnteredAtRef.current = Date.now();
    } else {
      showNotice("已战略跳过最后一题，可检查答题卡或点击右上角交卷评分");
    }
  }, [currentQuestion, flushCurrentQuestionTime, currentIdx, examQuestions, showNotice]);

  // Full keyboard support in exam room
  useEffect(() => {
    if (view !== "exam") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target)) return;
      if (document.querySelector("dialog[open]")) return;

      if (event.key === "Escape") {
        if (mobileSheetOpen) {
          event.preventDefault();
          setMobileSheetOpen(false);
        } else if (confirmHandoverOpen) {
          event.preventDefault();
          setConfirmHandoverOpen(false);
        } else if (confirmExitOpen) {
          event.preventDefault();
          setConfirmExitOpen(false);
        }
        return;
      }

      if (mobileSheetOpen || confirmHandoverOpen || confirmExitOpen) return;
      if (!currentQuestion) return;

      const key = event.key.toLowerCase();
      if (key === "1" || key === "a") {
        event.preventDefault();
        handleSelectOption("A");
      } else if (key === "2" || key === "b") {
        event.preventDefault();
        handleSelectOption("B");
      } else if (key === "3" || key === "c") {
        event.preventDefault();
        handleSelectOption("C");
      } else if (key === "4" || key === "d") {
        event.preventDefault();
        handleSelectOption("D");
      } else if (key === "q") {
        event.preventDefault();
        handleSetConfidence("sure");
      } else if (key === "w") {
        event.preventDefault();
        handleSetConfidence("hesitant");
      } else if (key === "e") {
        event.preventDefault();
        handleSetConfidence("guess");
      } else if (key === "s") {
        event.preventDefault();
        handleStrategicSkip();
      } else if (key === "m") {
        event.preventDefault();
        handleToggleFlag();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (currentIdx > 0) jumpToQuestion(currentIdx - 1);
      } else if (event.key === "ArrowRight" || event.key === "Enter") {
        event.preventDefault();
        if (currentIdx + 1 < examQuestions.length) {
          jumpToQuestion(currentIdx + 1);
        } else {
          setConfirmHandoverOpen(true);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    view,
    mobileSheetOpen,
    confirmHandoverOpen,
    confirmExitOpen,
    currentQuestion,
    currentIdx,
    examQuestions.length,
    handleSelectOption,
    handleSetConfidence,
    handleStrategicSkip,
    handleToggleFlag,
    jumpToQuestion,
  ]);

  // Exam progress & grouped answer sheet matrix
  const examStats = useMemo(() => {
    let answered = 0;
    let skipped = 0;
    let flagged = 0;
    for (const q of examQuestions) {
      const a = answers[q.id];
      if (!a) continue;
      if (a.isSkipped) skipped += 1;
      else if (a.selected) answered += 1;
      if (a.flagged) flagged += 1;
    }
    const done = answered + skipped;
    const unanswered = Math.max(0, examQuestions.length - done);
    return { answered, skipped, flagged, done, unanswered };
  }, [examQuestions, answers]);

  const answerSheetGroups = useMemo(() => {
    const groups: {
      module: XingceModule;
      items: { globalIdx: number; question: XingceQuestion }[];
    }[] = [];
    const byMod = new Map<XingceModule, { globalIdx: number; question: XingceQuestion }[]>();
    examQuestions.forEach((question, globalIdx) => {
      const arr = byMod.get(question.module) ?? [];
      arr.push({ globalIdx, question });
      byMod.set(question.module, arr);
    });
    for (const mod of MODULE_ORDER) {
      const items = byMod.get(mod);
      if (items && items.length > 0) {
        groups.push({ module: mod, items });
      }
    }
    return groups;
  }, [examQuestions]);

  // Filtered report items
  const reportItems = useMemo(() => {
    if (!report) return [];
    if (reportFilter === "wrong") {
      return report.items.filter((i) => !i.isCorrect);
    }
    if (reportFilter === "pseudo") {
      return report.items.filter((i) => i.isPseudoMastery);
    }
    if (reportFilter === "issues") {
      return report.items.filter((i) => !i.isTrueMastery);
    }
    return report.items;
  }, [report, reportFilter]);

  const jumpToNextUnanswered = useCallback(() => {
    for (let offset = 1; offset <= examQuestions.length; offset++) {
      const idx = (currentIdx + offset) % examQuestions.length;
      const a = answers[examQuestions[idx].id];
      if (!a || (!a.selected && !a.isSkipped)) {
        jumpToQuestion(idx);
        return;
      }
    }
    showNotice("全部题目均已作答或战略跳过，随时可以交卷评分！");
  }, [examQuestions, currentIdx, answers, jumpToQuestion, showNotice]);

  const jumpToNextFlagged = useCallback(() => {
    for (let offset = 1; offset <= examQuestions.length; offset++) {
      const idx = (currentIdx + offset) % examQuestions.length;
      const a = answers[examQuestions[idx].id];
      if (a?.flagged) {
        jumpToQuestion(idx);
        return;
      }
    }
    showNotice("当前没有标记待复查的题目");
  }, [examQuestions, currentIdx, answers, jumpToQuestion, showNotice]);

  // ============================================================================
  // RENDER: VIEW 2 — LIVE EXAM ROOM (沉浸式全真计时模考视图)
  // ============================================================================
  if (view === "exam" && activePaper && currentQuestion) {
    const isRedAlert = remainingSec < 900; // < 15 minutes
    const stdTime = currentQuestion.standardTimeSec || 60;
    const qTimerDanger = currentQElapsedSec > stdTime * 1.35;
    const qTimerWarn = !qTimerDanger && currentQElapsedSec > stdTime;
    const hasSvgOptions = currentQuestion.options.some((o) => Boolean(o.svg));
    const safeStemSvg = currentQuestion.svgGraphic
      ? sanitizeSvg(currentQuestion.svgGraphic)
      : undefined;

    return (
      <div className="space-y-5 pb-24 lg:pb-0">
        {/* Sticky Top Exam Bar */}
        <Card
          className={cn(
            "sticky top-16 z-20 !p-3.5 sm:!p-4 transition-colors",
            isRedAlert && "!border-[var(--danger)]"
          )}
          style={
            isRedAlert
              ? {
                  background:
                    "color-mix(in srgb, var(--danger) 7%, var(--bg-surface))",
                }
              : undefined
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Exit + Paper Info */}
            <div className="flex min-w-0 items-center gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 whitespace-nowrap"
                onClick={() => {
                  if (examStats.done > 0) setConfirmExitOpen(true);
                  else setView("lobby");
                }}
              >
                <ArrowLeft className="size-4 shrink-0" />
                退出
              </Button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={activePaper.isMock ? "primary" : "warning"}>
                    {activePaper.isMock ? "全真模拟" : "历年原卷"}
                  </Badge>
                  <Badge tone="neutral">{activePaper.province}</Badge>
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {activePaper.name}
                  </h2>
                </div>
              </div>
            </div>

            {/* Right: Precision Countdown + Submit Button */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 font-mono tabular-nums"
                style={{
                  borderColor: isRedAlert
                    ? "var(--danger)"
                    : "var(--border-strong)",
                  background: isRedAlert
                    ? "color-mix(in srgb, var(--danger) 14%, var(--bg-surface))"
                    : "var(--bg-elevated)",
                  color: isRedAlert ? "var(--danger)" : "var(--text-primary)",
                }}
              >
                {isRedAlert ? (
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-[var(--danger)] motion-safe:animate-pulse"
                  />
                ) : (
                  <Timer className="size-4" />
                )}
                <span className="text-base font-bold tracking-tight">
                  {formatClock(remainingSec)}
                </span>
                {isRedAlert ? (
                  <span className="rounded bg-[var(--danger)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--bg-surface)]">
                    不足15分预警
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    / {activePaper.durationMinutes}m
                  </span>
                )}
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setConfirmHandoverOpen(true)}
              >
                <Send className="size-3.5" />
                一键交卷评分
              </Button>
            </div>
          </div>

          {/* Progress Rail */}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ProgressBar
              value={examStats.done}
              max={examQuestions.length}
              tone={isRedAlert ? "danger" : "primary"}
              className="min-w-[160px] flex-1"
              label="模考答题进度"
            />
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              <span>
                已答 <strong className="text-[var(--accent-primary)]">{examStats.answered}</strong>
              </span>
              <span>
                跳过 <strong>{examStats.skipped}</strong>
              </span>
              <span>
                标记 <strong className="text-[var(--warning)]">{examStats.flagged}</strong>
              </span>
              <span>
                未答 <strong className="text-[var(--danger)]">{examStats.unanswered}</strong>
              </span>
              <span className="text-[var(--text-muted)]">
                ({Math.round((examStats.done / Math.max(1, examQuestions.length)) * 100)}%)
              </span>
            </div>
          </div>
        </Card>

        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium shadow-[var(--shadow-float)]"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="size-3.5 text-[var(--accent-primary)]" />
              {notice}
            </span>
            <button type="button" onClick={() => setNotice(null)} aria-label="关闭通知">
              <X className="size-3.5 text-[var(--text-muted)]" />
            </button>
          </div>
        )}

        {/* Main 2-Column Exam Room Layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left: Question Paper Canvas (supports horizontal swipe on mobile, ignores tables/inputs) */}
          <Card
            className="relative overflow-hidden !p-0"
            onTouchStart={(e) => {
              swipeStartRef.current = null;
              if (
                !window.matchMedia("(max-width: 1023px)").matches ||
                e.touches.length !== 1 ||
                mobileSheetOpen ||
                confirmHandoverOpen ||
                confirmExitOpen
              ) {
                return;
              }
              const target = e.target as Element | null;
              if (
                target?.closest(
                  "table, .overflow-x-auto, [data-no-swipe], input, textarea, select, a, summary"
                )
              ) {
                return;
              }
              const t = e.touches[0];
              if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchCancel={() => {
              swipeStartRef.current = null;
            }}
            onTouchEnd={(e) => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (
                !start ||
                e.touches.length > 0 ||
                window.getSelection()?.toString() ||
                mobileSheetOpen ||
                confirmHandoverOpen ||
                confirmExitOpen
              ) {
                return;
              }
              const t = e.changedTouches[0];
              if (!t) return;
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.65) {
                if (dx < 0 && currentIdx + 1 < examQuestions.length) {
                  jumpToQuestion(currentIdx + 1);
                } else if (dx > 0 && currentIdx > 0) {
                  jumpToQuestion(currentIdx - 1);
                }
              }
            }}
          >
            {/* Per-question standard time rail */}
            <div className="h-1 w-full bg-[var(--bg-elevated)]">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (currentQElapsedSec / Math.max(1, stdTime)) * 100)}%`,
                  background: qTimerDanger
                    ? "var(--danger)"
                    : qTimerWarn
                    ? "var(--warning)"
                    : "var(--accent-primary)",
                }}
              />
            </div>

            <div className="p-5 sm:p-7">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 items-center rounded-lg bg-[var(--accent-primary)] px-2.5 font-mono text-xs font-bold text-[var(--accent-contrast)] tabular-nums">
                    第 {String(currentIdx + 1).padStart(2, "0")} / {examQuestions.length} 题
                  </span>
                  <Badge tone="primary">
                    {XINGCE_MODULE_META[currentQuestion.module].label}
                  </Badge>
                  <Badge tone="neutral">{currentQuestion.subType}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">
                    {currentQuestion.source}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentAnswer.flipCount > 0 && (
                    <Badge tone="warning">
                      改选 {currentAnswer.flipCount} 次
                    </Badge>
                  )}
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums"
                    style={{
                      borderColor: qTimerDanger
                        ? "var(--danger)"
                        : qTimerWarn
                        ? "var(--warning)"
                        : "var(--border-subtle)",
                      color: qTimerDanger
                        ? "var(--danger)"
                        : qTimerWarn
                        ? "var(--warning)"
                        : "var(--text-secondary)",
                      background: "var(--bg-elevated)",
                    }}
                  >
                    <Clock className="size-3.5" />
                    {formatSeconds(currentQElapsedSec)} / {stdTime}s
                  </span>

                  <Button
                    variant={currentAnswer.flagged ? "primary" : "secondary"}
                    size="sm"
                    onClick={handleToggleFlag}
                    title="标记待复查（快捷键 M）"
                    className="!min-h-[30px]"
                  >
                    <Flag className="size-3.5" />
                    {currentAnswer.flagged ? "已标记" : "标记待查"}
                    <Kbd className={currentAnswer.flagged ? "border-white/25 bg-black/15 text-current" : undefined}>
                      M
                    </Kbd>
                  </Button>
                </div>
              </div>

              {/* Material Text */}
              <ExamImages paths={currentQuestion.materialImages} label="试题图片" />
<ExamImages paths={currentQuestion.stemImages} label="试题图片" />
{currentQuestion.material && (
                <div className="mt-5 rounded-xl border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--bg-elevated)]/55 p-4 sm:p-5">
                  <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    给定资料
                  </div>
                  <p className="text-sm leading-7 whitespace-pre-line text-[var(--text-primary)]">
                    {currentQuestion.material}
                  </p>
                </div>
              )}

              {/* Material Table */}
              {currentQuestion.materialTable && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-2.5">
                    <span className="text-xs font-semibold">
                      {currentQuestion.materialTable.title}
                    </span>
                    {currentQuestion.materialTable.unit && (
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        单位：{currentQuestion.materialTable.unit}
                      </span>
                    )}
                  </div>
                  <div data-no-swipe className="overflow-x-auto overscroll-x-contain">
                    <table className="w-full text-xs sm:text-[13px]">
                      <thead>
                        <tr className="bg-[var(--bg-elevated)]/30">
                          {currentQuestion.materialTable.headers.map((h, i) => (
                            <th
                              key={`${h}-${i}`}
                              className={cn(
                                "!py-2.5 !px-4 font-semibold whitespace-nowrap",
                                i > 0 && "text-right"
                              )}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {currentQuestion.materialTable.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={cn(
                                  "!py-2.5 !px-4",
                                  cIdx > 0 && "text-right font-mono tabular-nums"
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

              {/* Stem */}
              <div className="mt-5">
                <p className="font-display text-[16px] leading-8 font-medium whitespace-pre-line text-[var(--text-primary)] sm:text-[17px]">
                  {currentQuestion.stem}
                </p>
              </div>

              {/* SVG Graphic */}
              {safeStemSvg && (
                <div className="mt-5 flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-5">
                  <div
                    className="flex w-full items-center justify-center text-[var(--text-primary)] [&_svg]:h-auto [&_svg]:max-w-full"
                    dangerouslySetInnerHTML={{ __html: safeStemSvg }}
                  />
                </div>
              )}

              {/* Options */}
              <div
                className={cn(
                  "mt-6 grid gap-3",
                  hasSvgOptions ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                )}
              >
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen =
                    !currentAnswer.isSkipped && currentAnswer.selected === opt.key;
                  const safeOptSvg = opt.svg ? sanitizeSvg(opt.svg) : undefined;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        try { navigator.vibrate?.(10); } catch { /* ignore */ }
                        handleSelectOption(opt.key);
                      }}
                      style={{
                        borderColor: isChosen
                          ? "var(--accent-primary)"
                          : "var(--border-subtle)",
                        background: isChosen
                          ? "var(--accent-soft)"
                          : "var(--bg-surface)",
                      }}
                      className="group flex min-h-[54px] w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/45 active:scale-[0.99]"
                    >
                      <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors",
                            isChosen
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                          )}
                        >
                          {opt.key}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {idx + 1}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        {safeOptSvg && (
                          <div
                            className="mb-2 flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5"
                            dangerouslySetInnerHTML={{ __html: safeOptSvg }}
                          />
                        )}
                        <span className="text-sm leading-6 text-[var(--text-primary)]">
                          {opt.text}<ExamImages paths={opt.image ? [opt.image] : []} label="试题图片" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Confidence + Strategic Skip + Prev/Next Dock */}
              <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      置信度：
                    </span>
                    {CONFIDENCE_OPTIONS.map((item) => {
                      const active = currentAnswer.confidence === item.value;
                      const color =
                        item.tone === "success"
                          ? "var(--success)"
                          : item.tone === "warning"
                          ? "var(--warning)"
                          : "var(--danger)";
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => handleSetConfidence(item.value)}
                          style={
                            active
                              ? {
                                  borderColor: color,
                                  background: `color-mix(in srgb, ${color} 10%, var(--bg-surface))`,
                                  color,
                                }
                              : undefined
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                            active
                              ? "font-semibold"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                          )}
                        >
                          <Kbd>{item.hotkey}</Kbd>
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                    {currentAnswer.isSkipped && (
                      <Badge tone="warning">本题已标战略跳过</Badge>
                    )}
                  </div>

                  <div className="hidden flex-wrap items-center gap-2 lg:flex">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentIdx <= 0}
                      onClick={() => jumpToQuestion(currentIdx - 1)}
                    >
                      <ChevronLeft className="size-4" />
                      上一题
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleStrategicSkip}
                      title="战略跳过并进入下一题（快捷键 S）"
                    >
                      <FastForward className="size-3.5" />
                      战略跳过
                      <Kbd>S</Kbd>
                    </Button>
                    {currentIdx + 1 < examQuestions.length ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => jumpToQuestion(currentIdx + 1)}
                      >
                        下一题
                        <ChevronRight className="size-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setConfirmHandoverOpen(true)}
                      >
                        <Send className="size-3.5" />
                        完成并交卷
                      </Button>
                    )}
                  </div>
                </div>

                {/* Keyboard Legend (desktop only) */}
                <div className="hidden flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-muted)] md:flex">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                    <Keyboard className="size-3.5" />
                    全键盘考场热键
                  </span>
                  <span>
                    <Kbd>1</Kbd>~<Kbd>4</Kbd>/<Kbd>A</Kbd>~<Kbd>D</Kbd> 选答
                  </span>
                  <span>
                    <Kbd>Q</Kbd>
                    <Kbd>W</Kbd>
                    <Kbd>E</Kbd> 置信度
                  </span>
                  <span>
                    <Kbd>S</Kbd> 战略跳过
                  </span>
                  <span>
                    <Kbd>M</Kbd> 标记待查
                  </span>
                  <span>
                    <Kbd>←</Kbd>
                    <Kbd>→</Kbd> 切题
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Right: Sticky Answer Sheet Matrix (desktop inline; mobile uses native bottom sheet) */}
          <Card className="hidden h-fit !p-4 lg:sticky lg:top-[176px] lg:block">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="size-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold">考场答题卡导航矩阵</h3>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {examStats.done}/{examQuestions.length}
              </span>
            </div>

            {/* Matrix Legend */}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-xs bg-[var(--accent-primary)]" />
                已答
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-xs border border-dashed border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_14%,transparent)]" />
                跳过
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)]" />
                未答
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-[var(--warning)]" />
                标记待查
              </span>
            </div>

            {/* Quick Jump Utilities */}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={jumpToNextUnanswered}
                className="!min-h-[28px] !px-2 !text-[11px]"
              >
                下一道未答 ({examStats.unanswered})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={jumpToNextFlagged}
                className="!min-h-[28px] !px-2 !text-[11px]"
              >
                下一道标记 ({examStats.flagged})
              </Button>
            </div>

            {/* Grouped by 6 Modules */}
            <div className="mt-4 max-h-[55vh] space-y-4 overflow-y-auto pr-1">
              {answerSheetGroups.map((group) => {
                const meta = XINGCE_MODULE_META[group.module];
                const groupDone = group.items.filter(({ question }) => {
                  const a = answers[question.id];
                  return Boolean(a && (a.selected || a.isSkipped));
                }).length;

                return (
                  <div key={group.module} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                        <span
                          className="size-2 rounded-full"
                          style={{ background: meta.color }}
                        />
                        {meta.label}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {groupDone}/{group.items.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
                      {group.items.map(({ globalIdx, question }) => {
                        const a = answers[question.id] ?? createEmptyAnswer();
                        const isCurrent = globalIdx === currentIdx;
                        const isAnswered = !a.isSkipped && a.selected !== null;

                        return (
                          <button
                            key={question.id}
                            type="button"
                            onClick={() => jumpToQuestion(globalIdx)}
                            title={`第 ${globalIdx + 1} 题 · ${meta.shortLabel} · ${
                              isAnswered
                                ? `已选 ${a.selected}`
                                : a.isSkipped
                                ? "已战略跳过"
                                : "未作答"
                            }${a.flagged ? " · 已标记" : ""}`}
                            className={cn(
                              "relative flex h-8 items-center justify-center rounded-md border font-mono text-[11px] tabular-nums transition-all",
                              isCurrent &&
                                "ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-surface)] font-bold",
                              isAnswered
                                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                                : a.isSkipped
                                ? "border-dashed border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_12%,var(--bg-surface))] text-[var(--warning)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                            )}
                          >
                            {globalIdx + 1}
                            {a.flagged && (
                              <span className="absolute -top-1 -right-1 size-2 rounded-full border border-[var(--bg-surface)] bg-[var(--warning)]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Mobile Sticky Thumb-Zone Exam Dock */}
        <div
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[color-mix(in_srgb,var(--bg-surface)_94%,transparent)] px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden"
          role="region"
          aria-label="移动端考场操作栏"
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMobileSheetOpen(true)}
            className="min-h-[42px] px-3"
          >
            <FileCheck2 className="size-4 text-[var(--accent-primary)]" />
            <span className="font-mono text-xs">{examStats.done}/{examQuestions.length}</span>
          </Button>
          <div className="flex flex-1 items-center justify-end gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentIdx <= 0}
              onClick={() => jumpToQuestion(currentIdx - 1)}
              className="min-h-[42px] px-3"
              aria-label="上一题"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleStrategicSkip}
              className="min-h-[42px] px-3"
            >
              跳过
            </Button>
            {currentIdx + 1 < examQuestions.length ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => jumpToQuestion(currentIdx + 1)}
                className="min-h-[42px] flex-1 max-w-[140px]"
              >
                下一题
                <ChevronRight className="size-4" />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setConfirmHandoverOpen(true)}
                className="min-h-[42px] flex-1 max-w-[140px]"
              >
                <Send className="size-3.5" />
                交卷评分
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Answer Sheet Bottom Sheet */}
        {mobileSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label="考场答题卡">
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setMobileSheetOpen(false)}
            />
            <div className="relative z-10 flex max-h-[82dvh] w-full flex-col rounded-t-3xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] shadow-[var(--shadow-float)]">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="size-4 text-[var(--accent-primary)]" />
                  <h3 className="text-sm font-semibold">考场答题卡 ({examStats.done}/{examQuestions.length})</h3>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setMobileSheetOpen(false)} aria-label="关闭答题卡">
                  <X className="size-4" />
                </Button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => { jumpToNextUnanswered(); setMobileSheetOpen(false); }}
                >
                  下一道未答 ({examStats.unanswered})
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => { jumpToNextFlagged(); setMobileSheetOpen(false); }}
                >
                  下一道标记 ({examStats.flagged})
                </Button>
              </div>
              <div className="mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1">
                {answerSheetGroups.map((group) => {
                  const meta = XINGCE_MODULE_META[group.module];
                  return (
                    <div key={group.module} className="space-y-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{meta.label}</div>
                      <div className="grid grid-cols-6 gap-2">
                        {group.items.map(({ globalIdx, question }) => {
                          const a = answers[question.id] ?? createEmptyAnswer();
                          const isCurrent = globalIdx === currentIdx;
                          const isAnswered = !a.isSkipped && a.selected !== null;
                          return (
                            <button
                              key={question.id}
                              type="button"
                              onClick={() => {
                                jumpToQuestion(globalIdx);
                                setMobileSheetOpen(false);
                              }}
                              className={cn(
                                "relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs tabular-nums transition-all",
                                isCurrent && "ring-2 ring-[var(--accent-primary)] font-bold",
                                isAnswered
                                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                                  : a.isSkipped
                                  ? "border-dashed border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_12%,var(--bg-surface))] text-[var(--warning)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                              )}
                            >
                              {globalIdx + 1}
                              {a.flagged && (
                                <span className="absolute -top-1 -right-1 size-2 rounded-full bg-[var(--warning)]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Confirm Handover Modal */}
        {confirmHandoverOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="确认交卷评分"
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setConfirmHandoverOpen(false)}
            />
            <Card className="relative z-10 max-h-[calc(100dvh-32px)] w-full max-w-md space-y-5 overflow-y-auto shadow-[var(--shadow-float)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">确认现在交卷评分？</h3>
                  <p className="mt-1 text-xs leading-6 text-[var(--text-secondary)]">
                    交卷后系统将立即评分、自动把所有作答轨迹同步至数据库与 FSRS 错题队列，并生成《全真模考体检报告》。
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setConfirmHandoverOpen(false)}
                  aria-label="取消交卷"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center font-mono">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-xl font-bold text-[var(--accent-primary)]">
                    {examStats.answered}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    已作答
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-xl font-bold text-[var(--danger)]">
                    {examStats.unanswered}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    未作答（记 0 分）
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-xl font-bold text-[var(--warning)]">
                    {examStats.flagged}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    标记待复查
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-xl font-bold text-[var(--text-primary)]">
                    {formatClock(remainingSec)}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    剩余时间
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmHandoverOpen(false)}
                >
                  继续检查答卷
                </Button>
                <Button
                  variant="primary"
                  onClick={() => void executeHandover("manual")}
                >
                  <FileCheck2 className="size-4" />
                  立即交卷出分
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Confirm Exit Modal */}
        {confirmExitOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="确认退出考场"
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setConfirmExitOpen(false)}
            />
            <Card className="relative z-10 max-h-[calc(100dvh-32px)] w-full max-w-md space-y-4 overflow-y-auto shadow-[var(--shadow-float)]">
              <h3 className="text-base font-semibold">放弃本次全真模考并返回大厅？</h3>
              <p className="text-xs leading-6 text-[var(--text-secondary)]">
                你已经作答了 <strong>{examStats.done}</strong> 道题。直接退出将不会保存成绩；如果你想保留这批练习记录，建议点击「直接交卷评分」。
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button variant="ghost" onClick={() => setConfirmExitOpen(false)}>
                  继续考试
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setConfirmExitOpen(false);
                    void executeHandover("manual");
                  }}
                >
                  直接交卷评分
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setConfirmExitOpen(false);
                    setView("lobby");
                  }}
                >
                  放弃并返回大厅
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // RENDER: VIEW 3 — EXAM HEALTH REPORT (《全真模考体检报告》)
  // ============================================================================
  if (view === "report" && report) {
    const tier = gradeTierMeta(report.normalizedScore);
    const weakestMod = [...report.moduleBreakdown].sort(
      (a, b) => a.trueMasteryPct - b.trueMasteryPct
    )[0];
    const slowestMod = [...report.moduleBreakdown].sort(
      (a, b) => b.avgTimeSec / Math.max(1, b.stdTimeAvgSec) - a.avgTimeSec / Math.max(1, a.stdTimeAvgSec)
    )[0];

    const allExpanded =
      reportItems.length > 0 &&
      reportItems.every((i) => expandedIds[i.question.id]);

    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="MOCK EXAM DIAGNOSTIC REPORT · 全真模考体检报告"
          title={report.paper.name}
          description={`完成时间：${formatClock(report.totalTimeSec)} / 限时 ${report.paper.durationMinutes} 分钟 · 试卷类型：${report.paper.isMock ? "2027 全真高仿真模拟卷" : "历年真实开源原卷"}（${report.paper.province}）`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setView("lobby")}>
                <ArrowLeft className="size-3.5" />
                返回选卷大厅
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => launchExamSession(report.paper, examQuestions)}
              >
                <RotateCcw className="size-3.5" />
                再刷一次本卷
              </Button>
              <Link href="/fsrs" className="ui-button" data-variant="primary" data-size="sm">
                <Undo2 className="size-3.5" />
                前往 FSRS 错题消灭
              </Link>
            </div>
          }
        />

        {/* Batch Sync Telemetry Banner */}
        {syncStatus && (
          <Card className="!py-3.5 !px-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                {syncStatus.syncing ? (
                  <Sparkles className="size-4 animate-spin text-[var(--accent-primary)]" />
                ) : (
                  <CheckCircle2 className="size-4 text-[var(--success)]" />
                )}
                <span className="font-medium text-[var(--text-primary)]">
                  {syncStatus.syncing
                    ? `正在并行同步做题轨迹至本地数据库与 FSRS 队列（${syncStatus.done} / ${syncStatus.total}）...`
                    : syncStatus.total === 0
                    ? "本次交卷暂无已作答记录需要写入数据库。"
                    : `已同步 ${syncStatus.done - syncStatus.failed} / ${syncStatus.total} 条实战作答轨迹 · 自动入队 FSRS 错题/伪掌握 ${syncStatus.fsrsEnrolled} 题 · ROI 四象限画像已实时刷新`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {syncStatus.syncing && (
                  <ProgressBar
                    value={syncStatus.done}
                    max={Math.max(1, syncStatus.total)}
                    className="w-28"
                  />
                )}
                <Link
                  href="/roi"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  查看 ROI 诊断
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </Card>
        )}

        {/* Top 4 Core Score Tiles */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label="折合百分制估分"
            value={`${report.normalizedScore}`}
            trend={tier.label}
            tone={tier.tone}
            icon={<Award />}
            hint={`加权原始分 ${report.rawScore} / ${report.maxRawScore}（按行测各模块实战分值加权）`}
          />
          <StatTile
            label="卷面正确率"
            value={`${report.accuracyPct}%`}
            trend={`答对 ${report.correctCount}/${report.totalQuestions}`}
            tone={report.accuracyPct >= 70 ? "success" : report.accuracyPct >= 55 ? "warning" : "danger"}
            icon={<Target />}
            hint={`已作答 ${report.answeredCount} 题（作答正确率 ${report.answeredAccuracyPct}%）· 跳过 ${report.skippedCount} · 未答 ${report.unansweredCount}`}
          />
          <StatTile
            label="真实掌握率（戳破伪掌握）"
            value={`${report.trueMasteryPct}%`}
            trend={
              report.guessCorrectCount + report.hesitantCorrectCount > 0
                ? `含 ${report.guessCorrectCount + report.hesitantCorrectCount} 道伪掌握`
                : "零水分命中"
            }
            tone={report.trueMasteryPct >= 65 ? "success" : "warning"}
            icon={<ShieldAlert />}
            hint={`稳拿答对 ${report.trueMasteryCount} 题 · 纯蒙答对 ${report.guessCorrectCount} 题 · 纠结答对 ${report.hesitantCorrectCount} 题`}
          />
          <StatTile
            label="考场耗时与改选审计"
            value={formatClock(report.totalTimeSec)}
            trend={`均速 ${report.avgTimeSec}s/题`}
            tone={report.overtimeCount > 5 ? "warning" : "primary"}
            icon={<Clock />}
            hint={`严重超时 ${report.overtimeCount} 题 · 从对改错 ${report.flipRightToWrong} 题 / 从错改对 ${report.flipWrongToRight} 题`}
          />
        </div>

        {/* 6-Module Breakdown Score Bars */}
        <Card className="space-y-5">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <BarChart3 className="size-4 text-[var(--accent-primary)]" />
                六大模块分项得分与提分诊断
              </span>
            }
            description="同时对比「卷面正确率」与「真实掌握率」，一眼锁定最拉垮的失分黑洞与超时模块。"
            action={
              weakestMod && slowestMod ? (
                <div className="flex flex-wrap gap-2">
                  <Badge tone="danger">
                    最弱模块：{XINGCE_MODULE_META[weakestMod.module].label}（真掌握 {weakestMod.trueMasteryPct}%）
                  </Badge>
                  <Badge tone="warning">
                    耗时警戒：{XINGCE_MODULE_META[slowestMod.module].label}（均 {slowestMod.avgTimeSec}s）
                  </Badge>
                </div>
              ) : undefined
            }
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {report.moduleBreakdown.map((row) => {
              const meta = XINGCE_MODULE_META[row.module];
              const tone =
                row.accuracyPct >= 75
                  ? "success"
                  : row.accuracyPct >= 55
                  ? "primary"
                  : row.accuracyPct >= 40
                  ? "warning"
                  : "danger";
              return (
                <div
                  key={row.module}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ background: meta.color }}
                      />
                      <span className="text-sm font-semibold">{meta.label}</span>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {row.total} 题
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <Badge tone={tone}>
                        正确率 {row.accuracyPct}%
                      </Badge>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {row.earnedScore} / {row.maxScore} 分
                      </span>
                    </div>
                  </div>

                  <ProgressBar
                    value={row.accuracyPct}
                    max={100}
                    tone={tone}
                    className="mt-3"
                  />

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                    <span className="font-mono tabular-nums">
                      对 {row.correct} · 错 {row.wrong} · 跳过 {row.skipped} · 未答 {row.unanswered}
                    </span>
                    <span className="font-mono tabular-nums">
                      真掌握 {row.trueMasteryPct}% · 均耗时 {row.avgTimeSec}s（基准 {row.stdTimeAvgSec}s）
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Detailed Question-by-Question 3-Layer Analysis */}
        <Card className="space-y-4">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Layers className="size-4 text-[var(--accent-primary)]" />
                逐题三层反马后炮解析复盘
              </span>
            }
            description="点击任意题目即可展开 5 秒起手式、极简破题路径与命题人 A/B/C/D 干扰项排雷。"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (allExpanded) {
                    setExpandedIds({});
                  } else {
                    const next: Record<string, boolean> = {};
                    for (const item of reportItems) {
                      next[item.question.id] = true;
                    }
                    setExpandedIds(next);
                  }
                }}
              >
                {allExpanded ? "全部收起" : "全部展开"}
              </Button>
            }
          />

          {/* Report Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-3">
            {(
              [
                {
                  key: "issues" as const,
                  label: `全部错题与未拿稳 (${report.items.filter((i) => !i.isTrueMastery).length})`,
                },
                {
                  key: "wrong" as const,
                  label: `仅失分题 (${report.items.filter((i) => !i.isCorrect).length})`,
                },
                {
                  key: "pseudo" as const,
                  label: `蒙对/纠结伪掌握 (${report.items.filter((i) => i.isPseudoMastery).length})`,
                },
                {
                  key: "all" as const,
                  label: `整套试卷 (${report.items.length})`,
                },
              ]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setReportFilter(tab.key)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  reportFilter === tab.key
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {reportItems.length === 0 ? (
            <EmptyState
              title="该分组下暂无题目"
              description="太强了！当前筛选条件下没有失分或伪掌握题目，可切换到「整套试卷」浏览全部解析。"
              icon={<CheckCircle2 className="size-5 text-[var(--success)]" />}
            />
          ) : (
            <div className="space-y-3">
              {reportItems.map((item) => {
                const { question: q, answer: ans } = item;
                const open = Boolean(expandedIds[q.id]);
                const safeStemSvg = q.svgGraphic ? sanitizeSvg(q.svgGraphic) : undefined;

                return (
                  <div
                    key={q.id}
                    className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  >
                    <div className="flex w-full flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-[var(--bg-elevated)]/45">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() =>
                          setExpandedIds((prev) => ({
                            ...prev,
                            [q.id]: !prev[q.id],
                          }))
                        }
                        className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className="flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
                            style={{
                              background: item.isTrueMastery
                                ? "color-mix(in srgb, var(--success) 15%, var(--bg-surface))"
                                : item.isPseudoMastery
                                ? "color-mix(in srgb, var(--warning) 16%, var(--bg-surface))"
                                : "color-mix(in srgb, var(--danger) 15%, var(--bg-surface))",
                              color: item.isTrueMastery
                                ? "var(--success)"
                                : item.isPseudoMastery
                                ? "var(--warning)"
                                : "var(--danger)",
                            }}
                          >
                            {item.index + 1}
                          </span>
                          <Badge tone="neutral">
                            {XINGCE_MODULE_META[q.module].shortLabel}
                          </Badge>
                          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {q.stem.slice(0, 72)}
                            {q.stem.length > 72 ? "…" : ""}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {item.isTrueMastery ? (
                            <Badge tone="success">稳拿正确</Badge>
                          ) : item.isPseudoMastery ? (
                            <Badge tone="warning">
                              {ans.confidence === "guess" ? "纯蒙伪掌握" : "纠结答对"}
                            </Badge>
                          ) : ans.isSkipped ? (
                            <Badge tone="neutral">战略跳过 · 正解 {q.answer}</Badge>
                          ) : !item.isAnswered ? (
                            <Badge tone="danger">未作答 · 正解 {q.answer}</Badge>
                          ) : (
                            <Badge tone="danger">
                              错选 {ans.selected} · 正解 {q.answer}
                            </Badge>
                          )}
                          {item.flipOutcome === "right_to_wrong" && (
                            <Badge tone="danger">从对改错</Badge>
                          )}
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            {ans.timeSpentSec}s / {q.standardTimeSec}s
                          </span>
                          {open ? (
                            <ChevronUp className="size-4 text-[var(--text-muted)]" />
                          ) : (
                            <ChevronDown className="size-4 text-[var(--text-muted)]" />
                          )}
                        </div>
                      </button>

                      <div className="pl-9">
                        <KnowledgeStarChips
                          question={item.question}
                          variant={item.isCorrect ? "correct" : "wrong"}
                          compact
                          from="mock"
                          maxStars={2}
                        />
                      </div>
                    </div>

                    {open && (
                      <div className="space-y-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                          <span>
                            {q.subType} · {q.source}
                          </span>
                          <Link
                            href={`/xingce?questionId=${encodeURIComponent(q.id)}`}
                            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            去行测思维链深度复盘
                            <ArrowRight className="size-3" />
                          </Link>
                        </div>

                        <ExamImages paths={q.materialImages} label="试题图片" /><ExamImages paths={q.stemImages} label="试题图片" />
{q.material && (
                          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs leading-6 whitespace-pre-line text-[var(--text-secondary)]">
                            {q.material}
                          </p>
                        )}

                        {q.materialTable && (
                          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="bg-[var(--bg-elevated)]/50">
                                  {q.materialTable.headers.map((h, i) => (
                                    <th key={i} className="!py-2 !px-3 font-semibold">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {q.materialTable.rows.map((row, ri) => (
                                  <tr key={ri}>
                                    {row.map((cell, ci) => (
                                      <td key={ci} className="!py-2 !px-3 font-mono">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <p className="font-display text-sm leading-7 font-medium whitespace-pre-line text-[var(--text-primary)]">
                          {q.stem}
                        </p>

                        {safeStemSvg && (
                          <div
                            className="flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 [&_svg]:h-auto [&_svg]:max-w-full"
                            dangerouslySetInnerHTML={{ __html: safeStemSvg }}
                          />
                        )}

                        {/* Options Highlight */}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {q.options.map((opt) => {
                            const isRight = opt.key === q.answer;
                            const isWrongPick =
                              item.isAnswered && ans.selected === opt.key && !isRight;
                            return (
                              <div
                                key={opt.key}
                                className="flex items-start gap-2.5 rounded-lg border p-3 text-xs"
                                style={{
                                  borderColor: isRight
                                    ? "var(--success)"
                                    : isWrongPick
                                    ? "var(--danger)"
                                    : "var(--border-subtle)",
                                  background: isRight
                                    ? "color-mix(in srgb, var(--success) 8%, var(--bg-surface))"
                                    : isWrongPick
                                    ? "color-mix(in srgb, var(--danger) 8%, var(--bg-surface))"
                                    : "var(--bg-surface)",
                                }}
                              >
                                <span className="font-mono font-bold">{opt.key}.</span>
                                <span className="flex-1 leading-6">{opt.text}<ExamImages paths={opt.image ? [opt.image] : []} label="试题图片" /></span>
                                {isRight && <CheckCircle2 className="size-4 shrink-0 text-[var(--success)]" />}
                                {isWrongPick && <XCircle className="size-4 shrink-0 text-[var(--danger)]" />}
                              </div>
                            );
                          })}
                        </div>

                        <KnowledgeStarChips
                          question={item.question}
                          variant={item.isCorrect ? "correct" : "wrong"}
                          from="mock"
                        />

                        <OfficialAnalysis question={q} />
{/* Three-layer anti-hindsight analysis */}
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                              <Zap className="size-3.5" />
                              Layer 1 · 5 秒起手式
                            </div>
                            {q.analysis.triggerKeywords.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {q.analysis.triggerKeywords.map((kw) => (
                                  <span
                                    key={kw}
                                    className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="mt-2 text-xs leading-6 text-[var(--text-primary)]">
                              {q.analysis.trigger5s}
                            </p>
                          </div>

                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
                              <Flame className="size-3.5" />
                              Layer 2 · 极简破题路径
                            </div>
                            <p className="mt-2 text-xs leading-6 whitespace-pre-line text-[var(--text-primary)]">
                              {q.analysis.fastSolve}
                            </p>
                            {q.analysis.fastFormula && (
                              <div className="mt-2 rounded bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-[11px]">
                                {q.analysis.fastFormula}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--warning)]">
                            <Crosshair className="size-3.5" />
                            Layer 3 · 命题人干扰项逐项排雷
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {OPTION_KEYS.map((k) => (
                              <div
                                key={k}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 p-2.5 text-xs leading-5"
                              >
                                <span
                                  className={cn(
                                    "mr-1.5 font-mono font-bold",
                                    k === q.answer
                                      ? "text-[var(--success)]"
                                      : ans.selected === k
                                      ? "text-[var(--danger)]"
                                      : "text-[var(--text-secondary)]"
                                  )}
                                >
                                  {k} 项
                                  {k === q.answer
                                    ? "（正解）"
                                    : ans.selected === k
                                    ? "（错选）"
                                    : ""}
                                </span>
                                <span className="text-[var(--text-secondary)]">
                                  {q.analysis.traps[k]}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    );
  }

  // ============================================================================
  // RENDER: VIEW 1 — PAPER LOBBY (全真模拟套卷选卷大厅)
  // ============================================================================
  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="FULL-LENGTH CBT MOCK CENTER · 全真模考引擎"
        title="全真模拟套卷考场"
        description="直连本地大规模历年真题库：2027 高仿真预测卷、全国各省历年原卷按省检索，以及一键自定义配比智能组卷，全真倒计时考场与交卷 FSRS 自动入库。"
        action={
          <Link href="/xingce" className="ui-button" data-variant="secondary" data-size="sm">
            <Zap className="size-3.5" />
            返回行测单题思维链
          </Link>
        }
      />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium shadow-[var(--shadow-float)]"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-[var(--accent-primary)]" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label="关闭通知">
            <X className="size-3.5 text-[var(--text-muted)]" />
          </button>
        </div>
      )}

      {/* Top Asset Overview Tiles */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="全库行测真题资产"
          value={facets ? facets.total.toLocaleString("zh-CN") : "—"}
          trend="索引秒查"
          tone="primary"
          icon={<BookOpen />}
          hint={
            facets
              ? `精编母题 ${facets.builtinCount} 道 + SQLite 真题库 ${facets.customCount.toLocaleString("zh-CN")} 道`
              : "正在统计全库题量..."
          }
        />
        <StatTile
          label="历年国省考原卷"
          value={facets ? `${facets.realPaperCount}` : "—"}
          trend={`${realPapers.length} 套可整卷开考`}
          tone="success"
          icon={<ScrollText />}
          hint="真实历年行测开源原卷，还原完整题序与模块配比"
        />
        <StatTile
          label="2027 精选全真模拟卷"
          value={loadingLobby ? "—" : `${mockPapers.length}`}
          trend="含新政治理论"
          tone="warning"
          icon={<Flame />}
          hint="国考副省/地市/执法、多省联考与高频冲刺全真配比"
        />
        <StatTile
          label="覆盖全国考区/省份"
          value={facets ? `${facets.provinces.length}` : "—"}
          trend="全国联考+自主命题"
          tone="neutral"
          icon={<Globe2 />}
          hint={
            facets && facets.provinces.length > 0
              ? `热门：${facets.provinces
                  .slice(0, 5)
                  .map((p) => p.name)
                  .join(" / ")}`
              : "覆盖国考与各省自主命题"
          }
        />
      </div>

      {/* 3-Tab Mode Switcher */}
      <Card className="!p-2 sm:!p-3">
        <div
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
          role="tablist"
          aria-label="模拟套卷模式"
        >
          {(
            [
              {
                key: "mock" as const,
                icon: Flame,
                shortTitle: `预测卷(${loadingLobby ? "…" : mockPapers.length})`,
                title: `🔥 2027 全真预测模拟卷（${loadingLobby ? "…" : mockPapers.length} 套）`,
                desc: "对标国省考最新题量与政治理论独立模块",
              },
              {
                key: "real" as const,
                icon: ScrollText,
                shortTitle: `历年原卷(${realPapers.length})`,
                title: `📜 历年国考 & 各省原卷（${realPapers.length} 套）`,
                desc: "按省份 / 年份 / 关键词毫秒筛选整卷实战",
              },
              {
                key: "custom" as const,
                icon: SlidersHorizontal,
                shortTitle: "智能组卷",
                title: "⚡ 一键自定义智能组卷",
                desc: "自选省份倾向、总时长与六大模块题量滑块",
              },
            ]
          ).map((t) => {
            const active = lobbyTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLobbyTab(t.key)}
                className={cn(
                  "flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all sm:items-start sm:px-4 sm:py-3 sm:text-left",
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-transparent bg-[var(--bg-elevated)]/40 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <span className="text-xs font-semibold sm:hidden">{t.shortTitle}</span>
                <span className="hidden text-sm font-semibold sm:inline">{t.title}</span>
                <span className="mt-1 hidden text-[11px] opacity-80 sm:inline">{t.desc}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Lobby Loading / Error */}
      {loadingLobby ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="space-y-3">
              <div className="h-4 w-24 animate-pulse rounded bg-[var(--bg-elevated)]" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
              <div className="h-12 w-full animate-pulse rounded bg-[var(--bg-elevated)]" />
              <div className="h-9 w-full animate-pulse rounded bg-[var(--bg-elevated)]" />
            </Card>
          ))}
        </div>
      ) : lobbyError ? (
        <Card>
          <EmptyState
            title="试卷大厅加载失败"
            description={lobbyError}
            icon={<AlertTriangle className="size-5 text-[var(--danger)]" />}
            action={
              <Button onClick={() => void loadLobby()}>
                <RotateCcw className="size-4" />
                重新加载
              </Button>
            }
          />
        </Card>
      ) : lobbyTab === "mock" ? (
        /* TAB 1: 12 PRESET 2027 MOCK PAPERS */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mockPapers.map((paper) => {
            const isStarting = startingPaperId === paper.id;
            return (
              <Card
                key={paper.id}
                className="flex flex-col justify-between gap-4 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="primary">{paper.province}</Badge>
                      <Badge tone="warning">{paper.year} 全真预测</Badge>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                      {paper.questionCount} 题 · {paper.durationMinutes} 分钟
                    </span>
                  </div>

                  <h3 className="font-display text-base leading-snug font-semibold text-[var(--text-primary)]">
                    {paper.name}
                    <span className="mt-1 block font-sans text-xs font-normal text-[var(--text-secondary)]">
                      {paper.isComplete ? `✅ 100% 完整原卷 · 全 ${paper.actualQuestions} 题${paper.hasImages ? " · 含图推图表" : ""}` : "纯文本精编卷 / 完整性未核验"}
                    </span>
                  </h3>

                  <p className="text-xs leading-6 text-[var(--text-secondary)]">
                    {paper.description}
                  </p>

                  {/* 6-module composition pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {MODULE_ORDER.map((mod) => {
                      const cnt = paper.modules[mod] ?? 0;
                      if (cnt <= 0) return null;
                      const meta = XINGCE_MODULE_META[mod];
                      return (
                        <span
                          key={mod}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                        >
                          <span
                            className="size-1.5 rounded-full"
                            style={{ background: meta.color }}
                          />
                          {meta.shortLabel}
                          <strong className="font-mono text-[var(--text-primary)]">
                            {cnt}
                          </strong>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <Button
                  variant="primary"
                  className="w-full"
                  loading={isStarting}
                  disabled={Boolean(startingPaperId) && !isStarting}
                  onClick={() => void handleStartPaper(paper.id)}
                >
                  <Play className="size-3.5" />
                  进入全真限时考场
                </Button>
              </Card>
            );
          })}
        </div>
      ) : lobbyTab === "real" ? (
        /* TAB 2: HISTORICAL REAL EXAM PAPERS */
        <div className="space-y-4">
          <Card className="!p-4">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <label
                className={cn(
                  "inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  onlyComplete
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                )}
              >
                <input
                  type="checkbox"
                  checked={onlyComplete}
                  onChange={(e) => setOnlyComplete(e.target.checked)}
                  className="size-4"
                />
                <span>仅看 100% 完整原卷</span>
              </label>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-[var(--text-muted)]">
                  考区/省份
                </label>
                <select
                  aria-label="按省份筛选历年原卷"
                  value={realProvince}
                  onChange={(e) => setRealProvince(e.target.value)}
                  className="!h-9 !py-1 text-xs"
                >
                  <option value="all">全部省份（{realPapers.length} 套）</option>
                  {realPaperProvinces.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}（{p.count} 套）
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-[var(--text-muted)]">
                  考试年份
                </label>
                <select
                  aria-label="按年份筛选历年原卷"
                  value={realYear}
                  onChange={(e) => setRealYear(e.target.value)}
                  className="!h-9 !py-1 text-xs"
                >
                  <option value="all">全部年份</option>
                  {realPaperYears.map((y) => (
                    <option key={y.year} value={String(y.year)}>
                      {y.year} 年（{y.count} 套）
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={realSearch}
                  onChange={(e) => setRealSearch(e.target.value)}
                  placeholder="搜索原卷名称，例如：国考、江苏、浙江、广东、联考..."
                  aria-label="搜索历年原卷"
                  className="!h-9 w-full !py-1 !pr-8 !pl-9 text-xs"
                />
                {realSearch && (
                  <button
                    type="button"
                    onClick={() => setRealSearch("")}
                    aria-label="清空搜索"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {(realProvince !== "all" || realYear !== "all" || realSearch) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRealProvince("all");
                    setRealYear("all");
                    setRealSearch("");
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  重置
                </Button>
              )}

              <Badge tone="primary" className="ml-auto font-mono">
                命中 {filteredRealPapers.length} 套原卷
              </Badge>
            </div>
          </Card>

          {filteredRealPapers.length === 0 ? (
            <Card>
              <EmptyState
                title="暂无匹配的历年原卷"
                description="当前筛选条件下未找到收录 ≥ 10 题的完整原卷，试试放宽省份/年份条件，或切换到「2027 全真预测模拟卷」/「自定义智能组卷」。"
                icon={<ScrollText className="size-5" />}
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setRealProvince("all");
                      setRealYear("all");
                      setRealSearch("");
                    }}
                  >
                    显示全部历年原卷
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                
                {filteredRealPapers.slice(0, realVisibleLimit).map((paper) => {
                  const isStarting = startingPaperId === paper.id;
                  return (
                    <Card
                      key={paper.id}
                      className="flex flex-col justify-between gap-4 transition-colors hover:border-[var(--border-strong)]"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge tone="success">{paper.province}</Badge>
                            <Badge tone="neutral">{paper.year} 年</Badge>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                            {paper.questionCount} 题 · {paper.durationMinutes}m
                          </span>
                        </div>

                        <h3 className="font-display text-sm leading-6 font-semibold text-[var(--text-primary)]">
                          {paper.name}
                          <span className="mt-1 block font-sans text-xs font-normal text-[var(--text-secondary)]">
                            {paper.isComplete ? `✅ 100% 完整原卷 · 全 ${paper.actualQuestions} 题${paper.hasImages ? " · 含图推图表" : ""}` : "纯文本精编卷 / 完整性未核验"}
                          </span>
                        </h3>

                        <div className="flex flex-wrap gap-1.5">
                          {MODULE_ORDER.map((mod) => {
                            const cnt = paper.modules[mod] ?? 0;
                            if (cnt <= 0) return null;
                            return (
                              <span
                                key={mod}
                                className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                              >
                                {XINGCE_MODULE_META[mod].shortLabel} {cnt}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <Button
                        variant="secondary"
                        className="w-full"
                        loading={isStarting}
                        disabled={Boolean(startingPaperId) && !isStarting}
                        onClick={() => void handleStartPaper(paper.id)}
                      >
                        <Play className="size-3.5" />
                        开始原卷全真模考
                      </Button>
                    </Card>
                  );
                })}
              </div>

              {filteredRealPapers.length > realVisibleLimit && (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="secondary"
                    onClick={() => setRealVisibleLimit((n) => n + 24)}
                  >
                    加载更多历年原卷（已显示 {realVisibleLimit} / {filteredRealPapers.length} 套）
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* TAB 3: CUSTOM SMART PAPER BUILDER */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="space-y-6">
            <CardHeader
              title="⚡ 一键自定义智能组卷配置"
              description="按你的备考考区与短板模块自由调配 6 大模块题量，后端从 20,000+ 真题库毫秒随机抽题并按考场标准顺序排版。"
            />

            {/* Quick Templates */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                一键套用经典配比：
              </div>
              <div className="flex flex-wrap gap-2">
                {CUSTOM_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCustomDuration(preset.duration);
                      setCustomDist({ ...preset.distribution });
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Paper Name, Province Preference & Duration */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  自定义试卷名称（选填）
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="例如：我的数资提速突击卷"
                  className="w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  命题省份倾向
                </label>
                <select
                  aria-label="选择命题省份倾向"
                  value={customProvince}
                  onChange={(e) => setCustomProvince(e.target.value)}
                  className="w-full text-xs"
                >
                  <option value="全国通用">全国通用（全库均衡抽取）</option>
                  {(facets?.provinces ?? []).map((p) => (
                    <option key={p.name} value={p.name}>
                      优先 {p.name} 真题（库容 {p.count.toLocaleString("zh-CN")} 题）
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    考场限时
                  </span>
                  <span className="font-mono font-semibold text-[var(--accent-primary)]">
                    {customDuration} 分钟
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={150}
                  step={5}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Number(e.target.value))}
                  className="mt-2 w-full"
                />
                <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>15m</span>
                  <span>60m</span>
                  <span>90m</span>
                  <span>120m</span>
                  <span>150m</span>
                </div>
              </div>
            </div>

            {/* 6 Module Sliders */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">六大模块题量滑块（0 ~ 50 题）</h3>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  总计 {customTotalQuestions} 题
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {MODULE_ORDER.map((mod) => {
                  const meta = XINGCE_MODULE_META[mod];
                  const val = customDist[mod] ?? 0;
                  const bankCount = facets?.moduleCounts[mod] ?? 0;
                  return (
                    <div
                      key={mod}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-semibold">
                          <span
                            className="size-2.5 rounded-full"
                            style={{ background: meta.color }}
                          />
                          {meta.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--accent-primary)] tabular-nums">
                          {val} 题
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        step={1}
                        aria-label={`${meta.label}题量`}
                        value={val}
                        onChange={(e) =>
                          setCustomDist((prev) => ({
                            ...prev,
                            [mod]: Number(e.target.value),
                          }))
                        }
                        className="mt-2.5 w-full"
                      />
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>单题权重 {meta.scorePerQuestion} 分</span>
                        <span className="font-mono">
                          库容 {bankCount.toLocaleString("zh-CN")} 题
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Right: Live Paper Blueprint Summary Card */}
          <Card className="flex h-fit flex-col justify-between gap-5 lg:sticky lg:top-24">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[var(--accent-primary)]" />
                <h3 className="text-sm font-semibold">组卷蓝图实时预览</h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-2xl font-bold text-[var(--accent-primary)]">
                    {customTotalQuestions}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    总题数
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-2xl font-bold text-[var(--text-primary)]">
                    {customDuration}m
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    总时长
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-lg font-bold text-[var(--text-primary)]">
                    {customTotalQuestions > 0
                      ? `${Math.round((customDuration * 60) / customTotalQuestions)}s`
                      : "—"}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    平均每题配速
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3">
                  <div className="text-lg font-bold text-[var(--success)]">
                    {customEstimatedFullScore.toFixed(1)}
                  </div>
                  <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)]">
                    原始满分值
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  模块占比分布
                </div>
                {MODULE_ORDER.map((mod) => {
                  const cnt = customDist[mod] ?? 0;
                  if (cnt <= 0) return null;
                  const pct =
                    customTotalQuestions > 0
                      ? Math.round((cnt / customTotalQuestions) * 100)
                      : 0;
                  return (
                    <div key={mod} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>{XINGCE_MODULE_META[mod].label}</span>
                        <span className="font-mono text-[var(--text-muted)]">
                          {cnt} 题 ({pct}%)
                        </span>
                      </div>
                      <ProgressBar value={pct} max={100} tone="primary" />
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              loading={creatingCustom}
              disabled={customTotalQuestions <= 0}
              onClick={() => void handleStartCustomPaper()}
            >
              <Zap className="size-4" />
              立即智能组卷并开考
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

export default MockExamCenter;
