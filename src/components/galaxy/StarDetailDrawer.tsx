"use client";
import { ExamImages, OfficialAnalysis } from "@/components/ui/ExamContent";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronRight, GitBranch, LoaderCircle, Play, RefreshCw, X, Zap } from "lucide-react";
import { KnowledgeStarChips } from "@/components/ui/KnowledgeStarChips";
import { useMobileLayout } from "@/components/ui/primitives";
import { sanitizeSvg } from "@/lib/svg-sanitizer";
import { GALAXY_ARMS, type KnowledgeEdge, type KnowledgeStar } from "@/types/galaxy";
import type { AttemptRecord, ConfidenceLevel, FsrsCardItem, OptionKey, ShenlunCase, XingceQuestion } from "@/types/domain";
import type { Mastery } from "./GalaxyCanvas3D";

interface Props {
  star: KnowledgeStar;
  stars: KnowledgeStar[];
  edges: KnowledgeEdge[];
  questions?: XingceQuestion[];
  shenlunCases: ShenlunCase[];
  mastery: Mastery;
  onClose: () => void;
  onSelectStar: (id: string) => void;
  onAttempt: (attempt: AttemptRecord, card: FsrsCardItem | null) => void;
}

const STAR_PAGE_SIZE = 20;
const relations = { prerequisite: "前置基础", contrast: "易混对比", synergy: "跨模块联动", advanced: "进阶跃迁" };
const statusNames = { mastered: "已掌握", weak: "需抢救", unexplored: "未探索" };
const box = "rounded-2xl border border-white/10 bg-white/[.035] p-5";

function SafeDiagram({
  svg,
  variant = "paper",
}: {
  svg: string;
  variant?: "paper" | "galaxy";
}) {
  return (
    <div
      className={
        variant === "galaxy"
          ? "overflow-x-auto rounded-xl border border-white/10 bg-[#0b1120] p-1.5 text-slate-100 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
          : "overflow-x-auto rounded-xl bg-slate-50 p-3 text-slate-900 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      }
      dangerouslySetInnerHTML={{ __html: sanitizeSvg(svg) ?? "" }}
    />
  );
}

function PracticeQuestion({
  question: q,
  onAttempt,
  onSelectStar,
}: {
  question: XingceQuestion;
  onAttempt: Props["onAttempt"];
  onSelectStar: Props["onSelectStar"];
}) {
  const [answer, setAnswer] = useState<OptionKey | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel>("sure");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AttemptRecord | null>(null);
  const [error, setError] = useState("");
  const started = useRef(0);
  const locked = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    started.current = performance.now();
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit() {
    if (!answer || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: q.id,
          module: q.module,
          subType: q.subType,
          selected: answer,
          firstSelected: answer,
          confidence,
          isCorrect: answer === q.answer,
          timeSpentSec: Math.max(1, (performance.now() - started.current) / 1000),
          standardTimeSec: q.standardTimeSec,
          flipCount: 0,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        attempt?: AttemptRecord;
        fsrsCard?: FsrsCardItem | null;
      };
      if (!response.ok || !data.ok || !data.attempt) {
        throw new Error(data.error || "提交失败，请重试");
      }
      onAttempt(data.attempt, data.fsrsCard ?? null);
      if (mounted.current) setResult(data.attempt);
    } catch (err) {
      locked.current = false;
      if (mounted.current) setError(err instanceof Error ? err.message : "网络异常，请重试");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <article className={box}>
      <div className="mb-4 flex items-start justify-between gap-3 text-[11px] text-slate-400">
        <span>{q.source || "内置母题"}</span>
        <span className="shrink-0">
          {q.standardTimeSec}s · 难度 {q.difficulty}
        </span>
      </div>
      <ExamImages paths={q.materialImages} label="试题图片" />
<ExamImages paths={q.stemImages} label="试题图片" />
{q.starMatch && <p className="text-emerald-400">{q.starMatch.label} · {q.starMatch.score} 分</p>}
{q.material && (
        <p className="mb-4 whitespace-pre-wrap border-l-2 border-sky-400/40 pl-3 text-sm leading-7 text-slate-300">
          {q.material}
        </p>
      )}
      {q.materialTable && (
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-xs">
            <caption className="mb-2 text-left text-slate-300">
              {q.materialTable.title} {q.materialTable.unit}
            </caption>
            <thead>
              <tr>
                {q.materialTable.headers.map((h, i) => (
                  <th key={i} className="border border-white/10 p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.materialTable.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j} className="border border-white/10 p-2">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mb-4 whitespace-pre-wrap text-sm font-medium leading-7 text-slate-100">
        {q.stem}
      </p>
      {q.svgGraphic && <SafeDiagram svg={q.svgGraphic} />}
      <div className="mt-4 grid gap-2" role="group" aria-label="选择答案">
        {q.options.map((option) => (
          <button
            key={option.key}
            disabled={busy || !!result}
            aria-pressed={answer === option.key}
            onClick={() => setAnswer(option.key)}
            className={`rounded-xl border p-3 text-left text-sm transition-colors disabled:cursor-default ${
              result && option.key === q.answer
                ? "border-emerald-400/60 bg-emerald-400/10"
                : answer === option.key
                ? "border-sky-400/70 bg-sky-400/10"
                : "border-white/10 hover:border-white/30"
            }`}
          >
            <span className="mr-3 font-mono text-sky-300">{option.key}</span>
            {option.text}<ExamImages paths={option.image ? [option.image] : []} label="试题图片" />
            {option.svg && <SafeDiagram svg={option.svg} />}
          </button>
        ))}
      </div>
      {!result && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="text-xs text-slate-400">
            把握程度
            <select
              value={confidence}
              onChange={(e) => setConfidence(e.target.value as ConfidenceLevel)}
              disabled={busy}
              className="ml-2 rounded-lg border border-white/15 bg-[#111e33] p-2 text-slate-100"
            >
              <option value="sure">确定</option>
              <option value="hesitant">犹豫</option>
              <option value="guess">猜测</option>
            </select>
          </label>
          <button
            disabled={!answer || busy}
            onClick={submit}
            className="ml-auto rounded-xl bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40"
          >
            {busy ? "正在记录…" : "提交作答"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-300">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-5 space-y-4 text-sm leading-7" aria-live="polite">
          <p className={result.isCorrect ? "text-emerald-300" : "text-rose-300"}>
            {result.isCorrect ? "回答正确" : `本题正确答案：${q.answer}`} · 已保存学习记录
            {(!result.isCorrect || result.confidence !== "sure") && "，已加入 FSRS 复习"}
          </p>
          <div
            style={
              {
                "--bg-surface": "#101c33",
                "--bg-canvas": "#0d1629",
                "--border-subtle": "rgba(255,255,255,0.14)",
                "--text-primary": "#f1f5f9",
                "--text-secondary": "#cbd5e1",
                "--accent-primary": "#7dd3fc",
                "--accent-soft": "rgba(125,211,252,0.14)",
                "--danger": "#fda4af",
              } as CSSProperties
            }
          >
            <KnowledgeStarChips
              question={q}
              variant={result.isCorrect ? "correct" : "wrong"}
              onSelectStarId={onSelectStar}
              prefix={
                result.isCorrect
                  ? "本题关联星辰 · 点击跃迁"
                  : "错题关联星辰 · 点击跃迁"
              }
            />
          </div>
          <div>
            <h4 className="text-sky-300">01 / 5 秒起手式</h4>
            <OfficialAnalysis question={q} /><p className="text-slate-300">{q.analysis.trigger5s}</p>
          </div>
          <div>
            <h4 className="text-sky-300">02 / 最短解题路径</h4>
            <p className="whitespace-pre-wrap text-slate-300">{q.analysis.fastSolve}</p>
            {q.analysis.fastFormula && (
              <p className="mt-2 rounded-lg bg-white/5 p-3 font-mono text-amber-200">
                {q.analysis.fastFormula}
              </p>
            )}
          </div>
          <div>
            <h4 className="text-sky-300">03 / 命题陷阱拆解</h4>
            {Object.entries(q.analysis.traps).map(([key, value]) => (
              <p key={key} className="text-slate-400">
                <b className="mr-2 text-slate-200">{key}</b>
                {value}
              </p>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function StarDetailDrawer({
  star,
  stars,
  edges,
  shenlunCases,
  mastery,
  onClose,
  onSelectStar,
  onAttempt,
}: Props) {
  const mobile = useMobileLayout();
  const modalRef = useRef<HTMLDialogElement>(null);
  const dragY = useRef<number | null>(null);
  const [tab, setTab] = useState<"guide" | "links" | "practice">("guide");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [openOnly, setOpenOnly] = useState(false);

  // On-demand indexed star question retrieval state
  const [questions, setQuestions] = useState<XingceQuestion[]>([]);
  const [totalMatched, setTotalMatched] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [questionError, setQuestionError] = useState("");

  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const fetchCtrlRef = useRef<AbortController | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const modal = modalRef.current;
    if (modal) {
      modal.showModal();
      return () => modal.close();
    }
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [mobile]);

  useEffect(() => {
    if (mobile) scrollRef.current?.scrollTo(0, 0);
  }, [mobile, tab, questionIndex]);

  const buildStarQueryUrl = useCallback(
    (targetPage: number, onlyGithub: boolean) => {
      const sp = new URLSearchParams();
      sp.set("starId", star.id);
      if (onlyGithub) {
        sp.set("sourceFilter", "github");
      }
      sp.set("page", String(targetPage));
      sp.set("pageSize", String(STAR_PAGE_SIZE));
      return `/api/questions?${sp.toString()}`;
    },
    [star.id]
  );

  // Fetch page 1 on-demand whenever star or openOnly changes
  useEffect(() => {
    setQuestionIndex(0);
    setPage(1);
    scrollRef.current?.scrollTo(0, 0);

    fetchCtrlRef.current?.abort();

    // Shenlun-only star without行测 module or linked IDs
    if (star.arm === "shenlun" && !star.module && !(star.linkedQuestionIds?.length)) {
      setQuestions([]);
      setTotalMatched(0);
      setLoadingQuestions(false);
      setQuestionError("");
      return;
    }

    const controller = new AbortController();
    fetchCtrlRef.current = controller;
    setLoadingQuestions(true);
    setQuestionError("");

    fetch(buildStarQueryUrl(1, openOnly), {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`检索关联真题失败（HTTP ${res.status}）`);
        return (await res.json()) as {
          questions?: XingceQuestion[];
          totalMatched?: number;
        };
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(data.questions) ? data.questions : [];
        setQuestions(list);
        setTotalMatched(Number(data.totalMatched ?? list.length));
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setQuestionError(err instanceof Error ? err.message : "加载星辰题库失败");
          setQuestions([]);
          setTotalMatched(0);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingQuestions(false);
      });

    return () => controller.abort();
  }, [star.id, star.arm, star.module, star.linkedQuestionIds, openOnly, buildStarQueryUrl]);

  // Load next page (+20 questions) on demand
  const handleLoadMore = useCallback(
    async (advanceToFirstNew = false) => {
      if (loadingMore || questions.length >= totalMatched) return;
      const nextPage = page + 1;
      setLoadingMore(true);
      setQuestionError("");
      try {
        const res = await fetch(buildStarQueryUrl(nextPage, openOnly), {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`加载更多真题失败（HTTP ${res.status}）`);
        const data = (await res.json()) as {
          questions?: XingceQuestion[];
          totalMatched?: number;
        };
        const incoming = Array.isArray(data.questions) ? data.questions : [];
        let firstNewIdx = questions.length;
        setQuestions((prev) => {
          const seen = new Set(prev.map((q) => q.id));
          const merged = [...prev];
          firstNewIdx = prev.length;
          for (const q of incoming) {
            if (!seen.has(q.id)) {
              seen.add(q.id);
              merged.push(q);
            }
          }
          return merged;
        });
        setPage(nextPage);
        if (typeof data.totalMatched === "number") {
          setTotalMatched(data.totalMatched);
        }
        if (advanceToFirstNew && incoming.length > 0) {
          setQuestionIndex(firstNewIdx);
        }
      } catch (err) {
        setQuestionError(err instanceof Error ? err.message : "加载更多失败");
      } finally {
        setLoadingMore(false);
      }
    },
    [loadingMore, questions.length, totalMatched, page, buildStarQueryUrl, openOnly]
  );

  const handleNextBatch = useCallback(() => {
    const nextBatchStart = (Math.floor(questionIndex / 5) + 1) * 5;
    if (nextBatchStart < questions.length) {
      setQuestionIndex(nextBatchStart);
    } else if (questions.length < totalMatched) {
      void handleLoadMore(true);
    } else if (questions.length > 0) {
      setQuestionIndex(0);
    }
  }, [questionIndex, questions.length, totalMatched, handleLoadMore]);

  const handleNextQuestion = useCallback(() => {
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((i) => i + 1);
    } else if (questions.length < totalMatched) {
      void handleLoadMore(true);
    }
  }, [questionIndex, questions.length, totalMatched, handleLoadMore]);

  const arm = GALAXY_ARMS[star.arm];
  const connections = edges.filter((edge) => edge.source === star.id || edge.target === star.id);
  const question = questions[Math.min(questionIndex, Math.max(0, questions.length - 1))];
  const hasMoreServerQuestions = questions.length < totalMatched;
  const totalPracticeCount = totalMatched + shenlunCases.length;

  const tabs = mobile ? [
    { id: "guide", name: "考点速通", icon: BookOpen },
    { id: "practice", name: "实战刷题", icon: Zap },
    { id: "links", name: "关联星链", icon: GitBranch },
  ] as const : [
    { id: "guide", name: "通俗详解", icon: BookOpen },
    { id: "links", name: `星链 · ${connections.length}`, icon: GitBranch },
    { id: "practice", name: loadingQuestions ? "双题库 · 检索中" : `双题库 · ${totalPracticeCount.toLocaleString("zh-CN")}`, icon: Zap },
  ] as const;

  const content = (
    <aside
      role={mobile ? undefined : "dialog"}
      aria-modal={mobile ? undefined : "false"}
      aria-labelledby="galaxy-detail-title"
      className="galaxy-detail mobile-touch fixed inset-x-0 bottom-0 z-40 flex h-[85dvh] max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border-white/15 bg-slate-900 pb-[env(safe-area-inset-bottom)] text-slate-100 backdrop-blur-2xl md:absolute md:inset-y-0 md:left-auto md:h-auto md:max-h-none md:w-[540px] md:rounded-none md:border-l md:bg-[#0b1323]/95 md:pb-0 md:shadow-[-25px_0_80px_#0008]"
    >
      <header className="shrink-0 touch-none border-b border-white/10 px-4 pb-3 md:p-6"
        onTouchStart={e => { dragY.current = mobile && e.touches.length === 1 ? e.touches[0].clientY : null; }}
        onTouchEnd={e => { if (dragY.current !== null && e.changedTouches[0].clientY - dragY.current >= 64) onClose(); dragY.current = null; }}>
        <div className="mobile-sheet-handle md:hidden" />
        <div className="flex items-center justify-between gap-3">
          <span className="hidden md:inline text-[10px] font-medium tracking-[.18em]" style={{ color: arm.color }}>
            {arm.englishLabel}
          </span>
          <h2 className="line-clamp-2 text-lg font-semibold md:hidden">{star.name}</h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="关闭知识详解"
            className="grid size-11 shrink-0 place-items-center rounded-full md:size-auto border border-white/15 p-2 text-slate-300 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="galaxy-detail-title" className="hidden md:block mt-3 text-2xl font-semibold tracking-tight">
          {star.name}
        </h2>
        <div className="mt-1 flex flex-wrap gap-1 md:mt-4 md:gap-2 max-md:landscape:hidden text-[11px]">
          <span
            className="rounded-full border px-2.5 py-1"
            style={{ color: arm.color, borderColor: `${arm.color}55` }}
          >
            {arm.label}
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-slate-300">
            {star.frequencyTag}
          </span>
          <span
            className="rounded-full bg-white/5 px-2.5 py-1 text-amber-200"
            aria-label={`${star.magnitude} 星考频权重`}
          >
            {"✦".repeat(star.magnitude)}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 ${
              mastery === "mastered"
                ? "bg-emerald-400/10 text-emerald-300"
                : mastery === "weak"
                ? "bg-rose-400/10 text-rose-300"
                : "bg-sky-400/10 text-sky-300"
            }`}
          >
            {statusNames[mastery]}
          </span>
        </div>
      </header>
      <div className="grid shrink-0 grid-cols-3 border-b border-white/10 px-4" role="tablist" aria-label="星辰详情">
        {tabs.map(({ id, name, icon: Icon }, i) => (
          <button
            key={id}
            id={`galaxy-tab-${id}`}
            role="tab"
            aria-selected={tab === id}
            aria-controls="galaxy-tab-panel"
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next = tabs[(i + (e.key === "ArrowRight" ? 1 : 2)) % tabs.length].id;
                setTab(next);
                document.getElementById(`galaxy-tab-${next}`)?.focus();
              }
            }}
            onClick={() => setTab(id)}
            className={`flex items-center justify-center gap-1 border-b-2 py-3 md:gap-2 md:py-4 text-xs ${
              tab === id
                ? "border-sky-300 text-sky-200"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <Icon size={14} />
            {name}
          </button>
        ))}
      </div>
      <div
        ref={scrollRef}
        id="galaxy-tab-panel"
        role="tabpanel"
        aria-labelledby={`galaxy-tab-${tab}`}
        tabIndex={0}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3.5 pb-10 md:p-5 md:pb-10"
      >
        {tab === "guide" && (
          <>
            <blockquote className="rounded-2xl border border-sky-300/20 bg-sky-300/[.06] p-5 text-base leading-8 text-sky-100">
              <span className="mb-2 block text-[10px] tracking-[.2em] text-sky-400">
                一句话，点亮这个知识点
              </span>
              {star.tldr}
            </blockquote>
            <SafeDiagram svg={star.diagramSvg} variant="galaxy" />
            <section className={box}>
              <h3 className="mb-3 font-semibold">先建立直觉</h3>
              <p className="text-sm leading-7 text-slate-300">{star.plainGuide.intuition}</p>
            </section>
            <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5">
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-amber-200">
                <Zap size={16} />
                考场 5 秒起手式
              </h3>
              <p className="text-sm leading-7 text-amber-100/80">{star.plainGuide.trigger5s}</p>
            </section>
            <section className={box}>
              <h3 className="mb-4 font-semibold">把思路变成动作</h3>
              <ol className="space-y-4">
                {star.plainGuide.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-7 text-slate-300">
                    <span className="font-mono text-sky-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-2xl border border-rose-300/20 bg-rose-300/5 p-5">
              <h3 className="mb-3 font-semibold text-rose-200">命题人挖坑雷区</h3>
              <ul className="list-inside list-disc space-y-2 text-sm leading-7 text-rose-100/80">
                {star.plainGuide.pitfalls.map((pitfall, i) => (
                  <li key={i}>{pitfall}</li>
                ))}
              </ul>
            </section>
            <div className="rounded-2xl bg-white/5 p-5">
              <p className="mb-2 text-xs text-slate-400">随身记忆口令</p>
              <p className="text-lg font-medium leading-8 text-sky-200">
                {star.plainGuide.memoryHook}
              </p>
            </div>
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Play size={15} className="text-pink-300" />B 站公开课传送门
              </h3>
              <div className="space-y-2">
                {star.bilibiliCourses.map((course, i) => (
                  <a
                    key={i}
                    href={course.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3 rounded-xl border border-white/10 p-4 hover:bg-white/5"
                  >
                    <span className="flex-1">
                      <b className="block text-sm text-slate-200">
                        {course.teacher} · {course.title}
                      </b>
                      <span className="mt-1 block text-xs leading-6 text-slate-400">
                        {course.platformNote}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={16}
                      className="shrink-0 text-slate-500 group-hover:text-sky-300"
                    />
                  </a>
                ))}
              </div>
            </section>
            <section>
              <h3 className="mb-3 text-sm font-semibold">GitHub 开源教材出处</h3>
              <div className="space-y-2">
                {star.openTextbookRefs.map((ref, i) => (
                  <a
                    key={i}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-white/10 p-4 hover:bg-white/5"
                  >
                    <span className="break-all text-sm text-sky-300">{ref.repo} ↗</span>
                    <p className="mt-2 text-xs leading-6 text-slate-400">{ref.note}</p>
                  </a>
                ))}
              </div>
            </section>
          </>
        )}
        {tab === "links" && (
          <>
            <p className="text-sm leading-7 text-slate-400">
              知识从不孤立。沿着星链跃迁，把一个考点连成一张解题网络。
            </p>
            {connections.map((edge, i) => {
              const neighbor = stars.find(
                (s) => s.id === (edge.source === star.id ? edge.target : edge.source)
              );
              return neighbor ? (
                <button
                  key={i}
                  onClick={() => onSelectStar(neighbor.id)}
                  className="group w-full rounded-2xl border border-white/10 bg-white/[.025] p-5 text-left hover:border-sky-300/40 hover:bg-sky-300/5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] text-sky-300">
                      {relations[edge.relation]}
                      {edge.relation === "prerequisite" &&
                        (edge.source === star.id ? " · 由此出发" : " · 先修基础")}
                    </span>
                    <ChevronRight
                      size={16}
                      className="text-slate-500 group-hover:text-sky-300"
                    />
                  </div>
                  <h3 className="font-semibold">{neighbor.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{edge.label}</p>
                </button>
              ) : null;
            })}
            {!connections.length && (
              <p className="text-sm text-slate-400">这颗星辰暂未配置关联星链。</p>
            )}
          </>
        )}
        {tab === "practice" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <span>
                {loadingQuestions
                  ? "正在从索引库毫秒匹配真题…"
                  : `全库命中 ${totalMatched.toLocaleString("zh-CN")} 道真题（已载入 ${questions.length} 题）· ${shenlunCases.length} 套申论题`}
              </span>
              {star.arm !== "shenlun" && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={openOnly}
                    onChange={(e) => {
                      setOpenOnly(e.target.checked);
                      setQuestionIndex(0);
                    }}
                  />
                  只看开源真题
                </label>
              )}
            </div>

            {shenlunCases.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-orange-200/20 bg-orange-200/[.04] p-5"
              >
                <p className="text-[11px] text-orange-200/70">{item.source}</p>
                <h3 className="mt-2 font-semibold text-orange-100">{item.title}</h3>
                <div className="my-3 flex flex-wrap gap-2 text-[11px] text-orange-100/70">
                  <span>{item.questionTypeLabel}</span>
                  <span>限 {item.wordLimit} 字</span>
                  <span>满分 {item.maxScore}</span>
                  <span>{item.rubricPoints.length} 个采分要点</span>
                </div>
                <p className="line-clamp-3 text-sm leading-7 text-slate-300">{item.prompt}</p>
                <Link
                  href={`/shenlun?caseId=${encodeURIComponent(item.id)}`}
                  className="mt-4 block rounded-xl border border-orange-200/30 bg-orange-200/10 px-4 py-3 text-sm font-medium text-orange-100"
                >
                  进入申论材料解剖台实战 →
                </Link>
              </article>
            ))}

            {star.arm === "shenlun" && !shenlunCases.length && (
              <Link
                href="/shenlun"
                className="block rounded-2xl border border-orange-300/30 bg-orange-300/5 p-6"
              >
                <p className="mb-2 font-semibold text-orange-200">前往申论材料解剖台 ↗</p>
                <p className="text-sm leading-7 text-slate-300">
                  把方法放回真实材料，练习采点、规范表达与文章结构。
                </p>
              </Link>
            )}

            {questionError && (
              <p role="alert" className="rounded-xl border border-rose-300/25 bg-rose-500/10 p-3 text-xs text-rose-200">
                {questionError}
              </p>
            )}

            {loadingQuestions ? (
              <div className={`${box} flex items-center justify-center gap-2 py-12 text-xs text-sky-200`}>
                <LoaderCircle size={16} className="animate-spin" />
                正在按关键词检索全库对应真题…
              </div>
            ) : questions.length > 0 ? (
              <>
                <label className="flex items-center gap-3 text-xs text-slate-400">
                  关联题库
                  <select
                    aria-label="选择关联题目"
                    value={Math.min(questionIndex, questions.length - 1)}
                    onChange={(e) => setQuestionIndex(Number(e.target.value))}
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#111e33] p-3 text-slate-200"
                  >
                    {questions
                      .slice(
                        Math.floor(questionIndex / 5) * 5,
                        Math.floor(questionIndex / 5) * 5 + 5
                      )
                      .map((q, i) => (
                        <option key={q.id} value={Math.floor(questionIndex / 5) * 5 + i}>
                          {Math.floor(questionIndex / 5) * 5 + i + 1}. {q.source} · {q.subType}
                        </option>
                      ))}
                  </select>
                </label>

                {question && (
                  <PracticeQuestion
                    key={`${star.id}:${question.id}`}
                    question={question}
                    onAttempt={onAttempt}
                    onSelectStar={onSelectStar}
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    disabled={questionIndex <= 0}
                    onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
                    className="rounded-lg border border-white/15 px-4 py-2 text-xs disabled:opacity-30"
                  >
                    上一题
                  </button>
                  <button
                    disabled={loadingMore}
                    onClick={handleNextBatch}
                    className="inline-flex items-center gap-1.5 text-xs text-sky-200 hover:underline disabled:opacity-50"
                  >
                    {loadingMore ? (
                      <LoaderCircle size={13} className="animate-spin" />
                    ) : (
                      <RefreshCw size={12} />
                    )}
                    换一批 · {questionIndex + 1} / {totalMatched.toLocaleString("zh-CN")}
                  </button>
                  <button
                    disabled={
                      loadingMore ||
                      (questionIndex >= questions.length - 1 && !hasMoreServerQuestions)
                    }
                    onClick={handleNextQuestion}
                    className="rounded-lg border border-white/15 px-4 py-2 text-xs disabled:opacity-30"
                  >
                    {questionIndex >= questions.length - 1 && hasMoreServerQuestions
                      ? "加载下页 →"
                      : "下一题"}
                  </button>
                </div>

                {hasMoreServerQuestions && (
                  <button
                    disabled={loadingMore}
                    onClick={() => void handleLoadMore(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/25 bg-sky-300/10 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-300/15 disabled:opacity-50"
                  >
                    {loadingMore && <LoaderCircle size={13} className="animate-spin" />}
                    加载更多该考点真题（+20 题 · 还有{" "}
                    {(totalMatched - questions.length).toLocaleString("zh-CN")} 道未载入）
                  </button>
                )}
              </>
            ) : (
              star.arm !== "shenlun" && (
                <div className={box}>
                  <p className="text-sm leading-7 text-slate-400">
                    当前题库暂无匹配题目。可在题库导入引擎添加相关真题后继续练习。
                  </p>
                  <Link href="/import" className="mt-3 inline-block text-sm text-sky-300">
                    导入题库 ↗
                  </Link>
                </div>
              )
            )}

            {star.arm !== "shenlun" && (
              <Link
                href={question ? `/xingce?questionId=${encodeURIComponent(question.id)}` : "/xingce"}
                className="flex items-center justify-between rounded-xl border border-sky-300/25 bg-sky-300/5 p-4 text-sm text-sky-200"
              >
                {mobile ? "进入行测专练" : "进入行测 · 沉浸全键盘专练"}
                <ArrowUpRight size={16} />
              </Link>
            )}
          </>
        )}
      </div>
      <style jsx>{`.galaxy-detail{animation:galaxy-drawer-in .3s ease-out}@keyframes galaxy-drawer-in{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}}@media(max-width:767px){.galaxy-detail{animation:galaxy-sheet-in .26s cubic-bezier(.2,.8,.2,1);padding-inline:env(safe-area-inset-left) env(safe-area-inset-right)}@keyframes galaxy-sheet-in{from{transform:translateY(100%)}to{transform:translateY(0)}}}@media(prefers-reduced-motion:reduce){.galaxy-detail{animation:none}}`}</style>
    </aside>
  );
  return mobile ? (
    <dialog ref={modalRef} aria-label={star.name} className="mobile-sheet-backdrop"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {content}
    </dialog>
  ) : content;
}
