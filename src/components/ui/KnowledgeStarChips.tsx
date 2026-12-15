"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Compass, Sparkles } from "lucide-react";
import {
  findStarsForQuestion,
  type MatchedStarSummary,
} from "@/lib/star-matcher";
import { cn } from "@/lib/utils";
import type { XingceQuestion } from "@/types/domain";

export interface KnowledgeStarChipsProps {
  /** Pre-computed stars (optional; if omitted, computed from `question`). */
  stars?: MatchedStarSummary[];
  /** Question used to auto-match Knowledge Stars when `stars` is not supplied. */
  question?: XingceQuestion | null;
  /** Visual emphasis mode: wrong answers get stronger mistake-remediation highlight. */
  variant?: "wrong" | "correct" | "neutral";
  /** Compact inline layout for dense tables, navigator rows, and mistake sidebars. */
  compact?: boolean;
  /** Origin page identifier appended as `&from=` so Galaxy can offer a quick back jump. */
  from?: string;
  /** Optional custom heading prefix. */
  prefix?: string;
  /** Max number of star chips to render (default 3). */
  maxStars?: number;
  /** Optional in-place handler (e.g. inside StarDetailDrawer when already on /galaxy). */
  onSelectStarId?: (starId: string) => void;
  className?: string;
}

export function KnowledgeStarChips({
  stars,
  question,
  variant = "neutral",
  compact = false,
  from,
  prefix,
  maxStars = 3,
  onSelectStarId,
  className,
}: KnowledgeStarChipsProps) {
  const resolvedStars = useMemo(() => {
    if (stars && stars.length > 0) return stars.slice(0, maxStars);
    if (question) return findStarsForQuestion(question, maxStars);
    return [];
  }, [stars, question, maxStars]);

  if (resolvedStars.length === 0) return null;

  const defaultPrefix =
    variant === "wrong"
      ? "错题对应知识点 · 点开直达云图"
      : variant === "correct"
      ? "本题知识点 · 点开云图巩固"
      : "对应知识点 · 直达云图";

  const heading = prefix ?? defaultPrefix;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        !compact &&
          "rounded-xl border px-3 py-2 text-xs transition-colors",
        !compact &&
          (variant === "wrong"
            ? "border-[color-mix(in_srgb,var(--danger)_35%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--danger)_6%,var(--bg-surface))]"
            : variant === "correct"
            ? "border-[color-mix(in_srgb,var(--accent-primary)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--accent-primary)_6%,var(--bg-surface))]"
            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"),
        className
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1 font-semibold",
          compact ? "text-[11px]" : "text-xs",
          variant === "wrong"
            ? "text-[var(--danger)]"
            : variant === "correct"
            ? "text-[var(--accent-primary)]"
            : "text-[var(--text-secondary)]"
        )}
      >
        <Sparkles className={cn(compact ? "size-3" : "size-3.5")} />
        <span>{heading}：</span>
      </span>

      {resolvedStars.map((star) => {
        const href = `/galaxy?star=${encodeURIComponent(star.id)}${
          from ? `&from=${encodeURIComponent(from)}` : ""
        }`;
        const pillClasses = cn(
          "group inline-flex items-center gap-1.5 rounded-full border font-medium transition-all",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
          variant === "wrong"
            ? "border-[color-mix(in_srgb,var(--danger)_40%,var(--border-subtle))] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
        );

        const content = (
          <>
            <span
              className="inline-block size-2 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
              style={{ backgroundColor: star.color, color: star.color }}
              aria-hidden="true"
            />
            <span className="truncate max-w-[180px]">{star.shortName}</span>
            <Compass
              className={cn(
                "shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100",
                compact ? "size-3" : "size-3.5"
              )}
            />
          </>
        );

        if (onSelectStarId) {
          return (
            <button
              key={star.id}
              type="button"
              onClick={() => onSelectStarId(star.id)}
              title={`跃迁至 3D 知识星河：${star.name}（${star.armLabel}）`}
              className={pillClasses}
            >
              {content}
            </button>
          );
        }

        return (
          <Link
            key={star.id}
            href={href}
            title={`打开 3D 知识星河定位：${star.name}（${star.armLabel}）`}
            className={pillClasses}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
}

export default KnowledgeStarChips;
