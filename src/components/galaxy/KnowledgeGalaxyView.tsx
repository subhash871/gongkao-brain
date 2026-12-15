"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, CircleHelp, Eye, GitBranch, List, Pause, Play, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { Button, MobileSheet, useMobileLayout } from "@/components/ui/primitives";
import { KNOWLEDGE_STARS, KNOWLEDGE_EDGES } from "@/data/knowledge-galaxy";
import { GALAXY_ARMS, type GalaxyArmId, type KnowledgeStar } from "@/types/galaxy";
import type { AttemptRecord, FsrsCardItem, ShenlunCase, XingceQuestion } from "@/types/domain";
import type { QuestionBankFacets } from "@/lib/question-bank";
import type { MasteryMap } from "./GalaxyCanvas3D";
import StarDetailDrawer from "./StarDetailDrawer";

type EnrichedFsrsCard = FsrsCardItem & { question?: XingceQuestion | null };

const GalaxyCanvas3D = dynamic(() => import("./GalaxyCanvas3D"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center text-sm tracking-[.2em] text-sky-200/70">
      正在点亮知识星河…
    </div>
  ),
});
const armNames: Record<GalaxyArmId, string> = {
  zhengzhi: "政治",
  yanyu: "言语",
  ziliao: "资料",
  panduan: "判断",
  shuliang: "数量",
  changshi: "常识",
  shenlun: "申论",
};
const arms = Object.values(GALAXY_ARMS);

interface ArrivalOrigin {
  label: string;
  href: string;
}

const ORIGIN_RETURN_MAP: Record<string, ArrivalOrigin> = {
  drills: { label: "返回肌肉训练道场", href: "/drills" },
  xingce: { label: "返回行测实战场", href: "/xingce" },
  mock: { label: "返回全真模考复盘", href: "/mock" },
  fsrs: { label: "返回 FSRS 错题队列", href: "/fsrs" },
};

export { matchQuestionsForStar as matchStarQuestions } from "@/lib/star-matcher";
import { STAR_PRECISION_RULES, scoreQuestionForStar, matchQuestionsForStar as matchStarQuestions, matchShenlunCasesForStar as matchStarShenlunCases } from "@/lib/star-matcher";

export default function KnowledgeGalaxyView() {
  const mobile = useMobileLayout();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const pinchDistance = useRef(0);
  useEffect(() => {
    setSearchOpen(false);
    setFiltersOpen(false);
  }, [mobile]);
  const [shenlunCases, setShenlunCases] = useState<ShenlunCase[]>([]);
  const [activeTier, setActiveTier] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [totalQuestionCount, setTotalQuestionCount] = useState(0);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [cards, setCards] = useState<EnrichedFsrsCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeArm, setActiveArm] = useState<GalaxyArmId | "all">("all");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showEdges, setShowEdges] = useState(true);
  const [paused, setPaused] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const [showCatalog, setShowCatalog] = useState(false);
  const [arrivalOrigin, setArrivalOrigin] = useState<ArrivalOrigin | null>(null);
  const [arrivedStarId, setArrivedStarId] = useState<string | null>(null);
  const [arrivalBannerOpen, setArrivalBannerOpen] = useState(false);

  const syncStarUrl = useCallback((starId: string | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (starId) {
      url.searchParams.set("star", starId);
    } else {
      url.searchParams.delete("star");
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  // Deep-link focus via window.location.search (keeps /galaxy static-prerender compatible)
  useEffect(() => {
    const applyUrlDeepLink = () => {
      const params = new URLSearchParams(window.location.search);
      const starParam = params.get("star")?.trim() ?? "";
      const fromParam = params.get("from")?.trim() ?? "";
      if (!starParam) {
        setSelectedId(null);
        return;
      }
      const targetStar = KNOWLEDGE_STARS.find((star) => star.id === starParam);
      if (!targetStar) return;
      setActiveArm("all");
      setActiveTier(0);
      setSelectedId(targetStar.id);
      setFocusKey((v) => v + 1);
      setShowLabels(true);
      setArrivedStarId(targetStar.id);
      setArrivalOrigin(ORIGIN_RETURN_MAP[fromParam] ?? null);
      setArrivalBannerOpen(true);
    };

    applyUrlDeepLink();
    window.addEventListener("popstate", applyUrlDeepLink);
    return () => window.removeEventListener("popstate", applyUrlDeepLink);
  }, []);

  // Zero-payload bootstrap: only fetch facetsOnly=1 for real 20,000+ count + attempts + fsrs + shenlun
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    async function load() {
      try {
        const results = await Promise.all(
          [
            "/api/questions?facetsOnly=1",
            "/api/attempts?limit=2000",
            "/api/fsrs",
            "/api/shenlun/cases",
          ].map(async (url) => {
            const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
            if (!response.ok) throw new Error("学习数据暂时无法加载，请重试");
            return response.json();
          })
        );
        if (controller.signal.aborted) return;
        const qData = results[0] as { facets?: QuestionBankFacets; totalMatched?: number; total?: number };
        setTotalQuestionCount(Number(qData.facets?.total ?? qData.totalMatched ?? qData.total ?? 0));
        setAttempts(results[1].attempts ?? []);
        setCards(results[2].cards ?? []);
        setShenlunCases(results[3].cases ?? []);
        setNow(Date.now());
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "加载失败");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);

  // Compute star mastery directly from attempts + enriched FSRS cards without loading 20,000+ questions
  const masteryMap = useMemo<MasteryMap>(() => {
    const latest = new Map<string, AttemptRecord>();
    for (const attempt of attempts) {
      const previous = latest.get(attempt.questionId);
      if (!previous || Date.parse(attempt.createdAt) > Date.parse(previous.createdAt)) {
        latest.set(attempt.questionId, attempt);
      }
    }
    const latestList = Array.from(latest.values());
    const dueCards = cards.filter((card) => Date.parse(card.due) <= now);

    return Object.fromEntries(
      KNOWLEDGE_STARS.map((star) => {
        const explicitIds = new Set(star.linkedQuestionIds ?? []);
        const matchedAttempts = latestList.filter((a) => {
          if (!star.module || a.module !== star.module) return false;
          if (explicitIds.has(a.questionId)) return true;
          const sub = a.subType.toLowerCase();
          return STAR_PRECISION_RULES[star.id]?.subTypes.includes(sub) ?? false;
        });

        const hasDueCard = dueCards.some((card) => {
          if (explicitIds.has(card.questionId)) return true;
          const q = card.question;
          if (!q || !star.module || q.module !== star.module) return false;
          return scoreQuestionForStar(star, q).score >= 30;
        });

        const weak =
          hasDueCard ||
          matchedAttempts.some((a) => !a.isCorrect || a.isSkipped || a.confidence !== "sure");

        if (weak) return [star.id, "weak"];

        const allExplicitMastered =
          explicitIds.size === 0 ||
          Array.from(explicitIds).every((id) => {
            const rec = latest.get(id);
            return Boolean(rec && rec.isCorrect && !rec.isSkipped && rec.confidence === "sure");
          });

        if (matchedAttempts.length > 0 && allExplicitMastered) {
          return [star.id, "mastered"];
        }
        return [star.id, "unexplored"];
      })
    );
  }, [attempts, cards, now]);

  const onAttempt = useCallback((attempt: AttemptRecord, card: FsrsCardItem | null) => {
    setAttempts((previous) => [attempt, ...previous]);
    if (card) {
      setCards((previous) => [card, ...previous.filter((item) => item.questionId !== card.questionId)]);
    }
    setNow(Date.now());
    window.dispatchEvent(new CustomEvent("gongkao-attempt-updated", { detail: { attempt } }));
  }, []);

  const selectStar = useCallback(
    (id: string) => {
      setSelectedId(id);
      setFocusKey((v) => v + 1);
      setQuery("");
      setSearchOpen(false);
      setShowCatalog(false);
      syncStarUrl(id);
    },
    [syncStarUrl]
  );

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    syncStarUrl(null);
  }, [syncStarUrl]);

  const selected = KNOWLEDGE_STARS.find((star) => star.id === selectedId);
  const bannerStar =
    selected ?? KNOWLEDGE_STARS.find((star) => star.id === arrivedStarId) ?? null;
  const visibleStars = KNOWLEDGE_STARS.filter(
    (star) =>
      (activeArm === "all" || star.arm === activeArm) &&
      (!activeTier ||
        (star.magnitude === 5 ? 1 : star.magnitude === 4 ? 2 : star.magnitude === 3 ? 3 : 4) ===
          activeTier)
  );
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return KNOWLEDGE_STARS.filter((star) =>
      [star.name, star.shortName, star.plainGuide.memoryHook, ...star.matchKeywords]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    ).slice(0, 9);
  }, [query]);

  const masteredCount = Object.values(masteryMap).filter((value) => value === "mastered").length;

  return (
    <div className="md:space-y-5">
      <header className="hidden flex-wrap items-end justify-between gap-4 md:flex">
        <div>
          <p className="mb-2 text-[10px] font-medium tracking-[.28em] text-[var(--text-muted)]">
            GONGKAO BRAIN / KNOWLEDGE OBSERVATORY
          </p>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight md:text-3xl">
            考公知识星河
            <Sparkles size={22} className="text-sky-500" />
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            让零散考点形成星系，让每一次练习点亮你的宇宙。
          </p>
        </div>
        <div className="text-right">
          <span className="font-mono text-2xl">{String(masteredCount).padStart(2, "0")}</span>
          <span className="ml-2 text-xs text-[var(--text-muted)]">
            / {KNOWLEDGE_STARS.length} 已掌握
          </span>
        </div>
      </header>
      <section
        aria-label="交互知识星河观测舱"
        className="galaxy-observatory relative isolate h-[min(860px,calc(100dvh_-_180px))] min-h-[650px] overflow-hidden rounded-[24px] border border-[#24334c] bg-[#060913] text-slate-100 shadow-[0_24px_70px_#02081725]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 45%,#14213b 0%,#0d1526 38%,#060913 78%)",
        }}
      >
        <div className="absolute inset-0 touch-none"
          onTouchStart={event => {
            if (event.touches.length !== 2) { pinchDistance.current = 0; return; }
            // Cancel single-pointer picking before translating a pinch into camera zoom.
            event.currentTarget.querySelector("canvas")?.dispatchEvent(new PointerEvent("pointercancel"));
            const [a, b] = [event.touches[0], event.touches[1]];
            pinchDistance.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          }}
          onTouchMove={event => {
            if (event.touches.length !== 2 || !pinchDistance.current) return;
            const [a, b] = [event.touches[0], event.touches[1]];
            const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            if (distance < 2) return;
            const deltaY = 1000 * Math.log(pinchDistance.current / distance);
            event.currentTarget.querySelector("canvas")?.dispatchEvent(new WheelEvent("wheel", { deltaY }));
            pinchDistance.current = distance;
          }}
          onTouchEnd={() => { pinchDistance.current = 0; }}
          onTouchCancel={() => { pinchDistance.current = 0; }}>
        <GalaxyCanvas3D
          stars={KNOWLEDGE_STARS}
          edges={KNOWLEDGE_EDGES}
          masteryMap={masteryMap}
          selectedId={selectedId}
          activeArm={activeArm}
          activeTier={activeTier}
          onSelectArm={(arm) => {
            setActiveArm(arm);
            clearSelection();
          }}
          showLabels={showLabels}
          showEdges={showEdges}
          paused={paused}
          resetKey={resetKey}
          focusKey={focusKey}
          onSelectStar={selectStar}
        />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#06091388_100%)]" />
        {mobile && (
          <div className="absolute inset-x-2 top-2 z-30 flex items-center gap-1.5 text-xs text-slate-100">
            <button className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-slate-950/80 px-3 backdrop-blur-xl"
              onClick={() => { setSearchOpen(true); setShowCatalog(false); }}>
              <Search size={15} className="text-sky-300" /><span className="truncate">搜索知识点…</span>
            </button>
            <button className="flex min-h-10 items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 px-3 backdrop-blur-xl"
              aria-label="筛选旋臂和圈层" onClick={() => { setFiltersOpen(true); setShowCatalog(false); }}>
              <SlidersHorizontal size={15} />{activeArm === "all" ? "筛选" : armNames[activeArm]}{activeTier > 0 && ` T${activeTier}`}
            </button>
            <span className="rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-2.5 font-mono text-sky-200 backdrop-blur-xl"
              aria-label={`已掌握 ${masteredCount} / ${KNOWLEDGE_STARS.length}`}>
              {String(masteredCount).padStart(2, "0")}/{KNOWLEDGE_STARS.length}
            </span>
          </div>
        )}
        {mobile && searchOpen && (
          <MobileSheet title="搜索知识点" onClose={() => setSearchOpen(false)} className="galaxy-search-sheet">
            <form className="flex items-center rounded-xl border border-white/15 bg-slate-950/80 px-3 text-slate-100"
              onSubmit={event => { event.preventDefault(); if (matches[0]) selectStar(matches[0].id); }}>
              <Search size={16} className="text-sky-300" />
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="搜索知识点、关键词或口诀"
                placeholder="知识点、关键词、口诀…" className="w-0 min-w-0 flex-1 !border-0 !bg-transparent !text-slate-100 placeholder:!text-slate-400" />
            </form>
            <p className="mt-4 mb-1 text-xs text-slate-400">{query ? "搜索结果" : "推荐探索"}</p>
            {matches.map(star => (
              <button key={star.id} onClick={() => selectStar(star.id)} className="flex min-h-12 w-full items-center justify-between gap-2 border-b border-white/10 text-left">
                {star.name}<span className="shrink-0 text-xs" style={{ color: GALAXY_ARMS[star.arm].color }}>{armNames[star.arm]}</span>
              </button>
            ))}
            {!matches.length && <p className="py-6 text-slate-300">没有匹配的星辰，试试其他关键词。</p>}
          </MobileSheet>
        )}
        {mobile && filtersOpen && (
          <MobileSheet title="筛选星河" onClose={() => setFiltersOpen(false)}
            footer={<Button className="w-full" onClick={() => setFiltersOpen(false)}>查看 {visibleStars.length} 颗星辰</Button>}>
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">知识旋臂</p>
            <div className="grid grid-cols-4 gap-2">
              {[{ id: "all" as const, color: "" }, ...arms].map(arm => (
                <button key={arm.id} aria-pressed={activeArm === arm.id} onClick={() => setActiveArm(arm.id)}
                  className="flex min-h-11 items-center justify-center gap-1 rounded-xl bg-[var(--bg-canvas)] text-sm aria-pressed:bg-[var(--accent-soft)] aria-pressed:font-semibold aria-pressed:text-[var(--accent-primary)]">
                  {arm.id === "all" ? "全部" : <><i className="size-2 rounded-full" style={{ background: arm.color }} />{armNames[arm.id]}</>}
                </button>
              ))}
            </div>
            <p className="mt-5 mb-2 text-xs font-semibold text-[var(--text-secondary)]">引力圈层</p>
            <div className="grid grid-cols-2 gap-2">
              {["全部圈层", "T1 核爆必考", "T2 骨干亮星", "T3 细分专题", "T4 边疆拓展"].map((label, tier) => (
                <button key={label} aria-pressed={activeTier === tier} onClick={() => setActiveTier(tier as typeof activeTier)}
                  className="min-h-11 rounded-xl bg-[var(--bg-canvas)] first:col-span-2 aria-pressed:bg-[var(--accent-soft)] aria-pressed:font-semibold aria-pressed:text-[var(--accent-primary)]">{label}</button>
              ))}
            </div>
          </MobileSheet>
        )}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-14 transition-[padding] md:p-6 ${
            selected ? "md:pr-[560px]" : ""
          }`}
        >
          <div className="pointer-events-auto relative z-40 hidden md:flex flex-wrap items-center gap-3">
            <div className="relative z-50 min-w-[180px] flex-1 sm:max-w-[340px]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (matches[0]) selectStar(matches[0].id);
                }}
                className="flex items-center rounded-xl border border-white/15 bg-slate-950/80 text-slate-100 px-3 shadow-xl backdrop-blur-xl"
              >
                <Search size={16} className="shrink-0 text-sky-300" />
                <input
                  value={query}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchOpen(false);
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      document.getElementById("galaxy-search-result-0")?.focus();
                    }
                  }}
                  aria-label="搜索知识点、关键词或口诀"
                  aria-expanded={searchOpen}
                  aria-controls="galaxy-search-results"
                  placeholder="搜索知识点、关键词、口诀…"
                  className="w-0 min-w-0 flex-1 !border-0 !bg-transparent px-3 py-3 text-xs !text-slate-100 outline-none placeholder:text-slate-500"
                />
                <span className="text-[10px] text-slate-500">↵</span>
              </form>
              {!mobile && searchOpen && (
                <div
                  id="galaxy-search-results"
                  className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-white/15 bg-[#0c1629] p-2 shadow-2xl"
                >
                  <div className="flex items-center justify-between px-2 py-2 text-[10px] text-slate-500">
                    <span>{query ? "搜索结果 · 点击跃迁" : "推荐探索"}</span>
                    <button onClick={() => setSearchOpen(false)} aria-label="关闭搜索结果">
                      <X size={13} />
                    </button>
                  </div>
                  {matches.map((star, i) => (
                    <button
                      id={`galaxy-search-result-${i}`}
                      key={star.id}
                      onClick={() => selectStar(star.id)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          document
                            .getElementById(
                              `galaxy-search-result-${
                                (i + (e.key === "ArrowDown" ? 1 : matches.length - 1)) %
                                matches.length
                              }`
                            )
                            ?.focus();
                        }
                        if (e.key === "Escape") setSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg p-3 text-left text-xs hover:bg-white/5 focus:bg-white/5"
                    >
                      <span>{star.name}</span>
                      <span style={{ color: GALAXY_ARMS[star.arm].color }}>
                        {armNames[star.arm]}
                      </span>
                    </button>
                  ))}
                  {matches.length === 0 && (
                    <p className="p-3 text-xs text-slate-400">
                      没有找到匹配星辰，试试其他关键词。
                    </p>
                  )}
                </div>
              )}
            </div>
            <span className="rounded-full border border-white/10 bg-[#0b1425]/80 px-3 py-2 text-[10px] text-slate-400 backdrop-blur-xl">
              {KNOWLEDGE_STARS.length} 颗知识星辰{" "}
              <span className="mx-1 text-slate-600">·</span>{" "}
              {loading
                ? "题库连接中"
                : `${totalQuestionCount.toLocaleString("zh-CN")} 道行测真题 · ${shenlunCases.length} 套申论真题`}
            </span>
          </div>
          {(!mobile || !selected) && arrivalBannerOpen && bannerStar && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto relative z-10 mt-2.5 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-sky-300/30 bg-[#0b182e]/90 px-3.5 py-2 text-xs text-sky-100 shadow-lg backdrop-blur-xl"
            >
              <span className="hidden md:inline-flex items-center gap-1.5">
                <Sparkles size={14} className="shrink-0 text-sky-300" />
                <span className="text-sky-200/85">已定位至知识点星辰：</span>
                <span
                  className="inline-block size-2 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
                  style={{
                    backgroundColor: GALAXY_ARMS[bannerStar.arm].color,
                    color: GALAXY_ARMS[bannerStar.arm].color,
                  }}
                  aria-hidden="true"
                />
                <strong className="font-semibold text-white">{bannerStar.name}</strong>
              </span>
              {arrivalOrigin && (
                <Link
                  href={arrivalOrigin.href}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300/35 bg-sky-400/15 px-2.5 py-1 text-[11px] font-medium text-sky-100 transition-colors hover:bg-sky-400/25"
                >
                  <ArrowLeft size={12} />
                  {arrivalOrigin.label}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setArrivalBannerOpen(false)}
                aria-label="关闭定位提示"
                className="ml-0.5 rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X size={13} />
              </button>
            </div>
          )}
          <div className="pointer-events-auto mt-3 hidden md:flex w-fit max-w-full flex-wrap gap-1 rounded-2xl border border-white/10 bg-[#0b1425]/75 p-1.5 backdrop-blur-xl">
            <button
              onClick={() => setActiveArm("all")}
              aria-pressed={activeArm === "all"}
              className={`rounded-xl px-3 py-2 text-[11px] ${
                activeArm === "all" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              全部星河
            </button>
            {arms.map((arm) => (
              <button
                key={arm.id}
                onClick={() => setActiveArm(arm.id)}
                aria-pressed={activeArm === arm.id}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] hover:bg-white/5"
                style={{
                  color: activeArm === arm.id ? arm.color : "#9baac1",
                  background: activeArm === arm.id ? `${arm.color}18` : undefined,
                }}
              >
                <span className="size-1.5 rounded-full" style={{ background: arm.color }} />
                {armNames[arm.id]}
              </button>
            ))}
          </div>
          <div
            aria-label="引力圈层快速筛选"
            className="pointer-events-auto mt-2 hidden md:flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-white/10 bg-[#0b1425]/80 p-1 backdrop-blur-xl"
          >
            {(["全部圈层", "核爆必考", "骨干亮星", "细分专题", "边疆拓展"] as const).map(
              (label, tier) => (
                <button
                  key={label}
                  aria-pressed={activeTier === tier}
                  onClick={() => setActiveTier(tier as 0 | 1 | 2 | 3 | 4)}
                  className={`rounded-lg px-3 py-2 text-[10px] ${
                    activeTier === tier
                      ? "bg-amber-200/10 text-amber-100"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tier > 0 && <span className="mr-1 opacity-50">T{tier}</span>}
                  {label}
                </button>
              )
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="pointer-events-auto mt-3 w-fit rounded-lg border border-rose-300/20 bg-[#23151f] px-3 py-2 text-xs text-rose-200"
            >
              {error}
              <button onClick={() => setReload((v) => v + 1)} className="ml-3 underline">
                重试
              </button>
            </p>
          )}
        </div>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 md:bottom-24 md:translate-x-0 z-20 flex md:flex-col gap-1 rounded-full md:rounded-2xl border border-white/10 bg-[#0b1425]/80 p-1 md:p-1.5 backdrop-blur-xl md:left-6">
          {[
            { label: "显示全部星名", icon: Eye, active: showLabels, action: () => setShowLabels((v) => !v) },
            { label: "显示星座连线", icon: GitBranch, active: showEdges, action: () => setShowEdges((v) => !v) },
            { label: paused ? "继续银河自转" : "暂停银河自转", icon: paused ? Play : Pause, active: paused, action: () => setPaused((v) => !v) },
            { label: "星辰目录", icon: List, active: showCatalog, action: () => setShowCatalog((v) => !v) },
          ].map(({ label, icon: Icon, active, action }) => (
            <button
              key={label}
              onClick={action}
              aria-label={label}
              title={label}
              aria-pressed={active}
              className={`rounded-xl p-3 ${
                active ? "bg-sky-300/10 text-sky-200" : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={17} />
            </button>
          ))}
          <button
            onClick={() => {
              clearSelection();
              setActiveArm("all");
              setActiveTier(0);
              setResetKey((v) => v + 1);
            }}
            title="重置全景视角"
            aria-label="重置全景视角"
            className="rounded-xl p-3 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <RotateCcw size={17} />
          </button>
        </div>
        {showCatalog && (
          <div className="absolute bottom-20 left-3 md:bottom-24 md:left-20 z-30 max-h-[50%] w-[calc(100%_-_24px)] md:w-[min(280px,calc(100%_-_100px))] overflow-y-auto rounded-2xl border border-white/15 bg-[#0c1629]/95 p-3 shadow-2xl backdrop-blur-xl">
            <p className="px-2 py-2 text-xs text-slate-400">
              星辰目录 · {visibleStars.length} 个知识点
            </p>
            {visibleStars.map((star) => (
              <button
                key={star.id}
                onClick={() => selectStar(star.id)}
                className="flex w-full items-center justify-between rounded-lg p-3 text-left text-xs hover:bg-white/5"
              >
                <span>{star.name}</span>
                <span className="ml-2 text-[10px]" style={{ color: GALAXY_ARMS[star.arm].color }}>
                  {armNames[star.arm]}
                </span>
              </button>
            ))}
          </div>
        )}
        {!selected && (
          <div className="pointer-events-none absolute bottom-24 right-6 hidden text-right md:block">
            <p className="text-[10px] tracking-[.28em] text-slate-500">YOUR NEXT DISCOVERY</p>
            <p className="mt-2 text-lg font-light text-slate-300">
              点击一颗星，打开一个解题世界。
            </p>
            <p className="mt-2 text-[11px] text-slate-500">
              七大星臂 · 从知识理解到考场直觉
            </p>
          </div>
        )}
        <footer className="absolute inset-x-0 bottom-0 z-20 hidden md:flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#080f1d]/85 px-5 py-4 text-[10px] text-slate-400 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2">
              <i className="size-1.5 rounded-full bg-emerald-300" />
              已掌握
            </span>
            <span className="flex items-center gap-2">
              <i className="size-1.5 rounded-full bg-rose-400" />
              薄弱 / 到期需抢救
            </span>
            <span className="flex items-center gap-2">
              <i className="size-1.5 rounded-full bg-sky-300" />
              待探索
            </span>
          </div>
          <span className="flex items-center gap-2">
            <CircleHelp size={12} />
            拖拽旋转 · 滚轮缩放 · 点击星辰开启详解
          </span>
        </footer>
        {selected && (
          <StarDetailDrawer
            star={selected}
            stars={KNOWLEDGE_STARS}
            edges={KNOWLEDGE_EDGES}
            shenlunCases={matchStarShenlunCases(selected, shenlunCases)}
            mastery={masteryMap[selected.id] ?? "unexplored"}
            onClose={clearSelection}
            onSelectStar={selectStar}
            onAttempt={onAttempt}
          />
        )}
      </section>
      <p className="hidden md:block text-xs leading-6 text-[var(--text-muted)]">
        掌握度参考最近 2,000 次作答：关联题目均确定答对、且没有到期复习时点亮翡翠星环；点击任意知识星辰即从本地索引题库毫秒级按需检索全部对应真题。
      </p>
      <style jsx global>{`.galaxy-observatory button:focus-visible,.galaxy-observatory a:focus-visible,.galaxy-observatory select:focus-visible{outline:2px solid #7dd3fc;outline-offset:3px}.galaxy-observatory input:focus-visible{outline:none}.galaxy-observatory form:focus-within{border-color:#7dd3fc}.galaxy-observatory ::-webkit-scrollbar{width:5px;height:5px}.galaxy-observatory ::-webkit-scrollbar-thumb{background:#334155;border-radius:5px}@media(max-width:767px){
          .shell-main:has(.galaxy-observatory){padding-bottom:calc(var(--mobile-bottom) + 12px)}
          .galaxy-observatory{height:calc(100dvh - var(--mobile-top) - var(--mobile-bottom) - 24px);min-height:0}
          .galaxy-observatory canvas{touch-action:none}
          .galaxy-search-sheet .mobile-sheet{background:var(--color-slate-900);color:var(--color-slate-100)}
          .galaxy-search-sheet .ui-button{color:var(--color-slate-200)}
        }`}</style>
    </div>
  );
}
