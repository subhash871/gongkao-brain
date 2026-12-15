"use client";

import { useEffect, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { Inbox, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ui-card", className)} {...props} />;
}

export interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title?: ReactNode; description?: ReactNode; action?: ReactNode;
}
export function CardHeader({ title, description, action, children, className, ...props }: CardHeaderProps) {
  return <div className={cn("flex flex-wrap items-start justify-between gap-4", className)} {...props}>
    <div className="min-w-0">{title && <h2 className="text-base font-semibold tracking-tight">{title}</h2>}{description && <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>}{children}</div>
    {action && <div className="max-w-full">{action}</div>}
  </div>;
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: Tone; variant?: Tone; }
export function Badge({ tone, variant, className, ...props }: BadgeProps) {
  return <span className={cn("ui-badge", className)} data-tone={tone ?? variant ?? "neutral"} {...props} />;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon"; loading?: boolean;
}
export function Button({ variant = "primary", size = "md", loading, disabled, type = "button", className, children, ...props }: ButtonProps) {
  return <button type={type} className={cn("ui-button", className)} data-variant={variant} data-size={size} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
    {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}{children}
  </button>;
}

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <kbd className={cn("kbd-cap", className)} {...props} />;
}

export interface StatTileProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; trend?: ReactNode; tone?: Tone;
}
export function StatTile({ label, value, hint, icon, trend, tone = "neutral", className, ...props }: StatTileProps) {
  return <Card className={cn("stat-tile", className)} {...props}>
    <div className="flex items-center justify-between gap-2 text-xs md:gap-3 md:text-sm text-[var(--text-secondary)]"><span>{label}</span>{icon && <span className="stat-icon" data-tone={tone}>{icon}</span>}</div>
    <div className="mt-2 flex flex-wrap items-end justify-between gap-1 md:mt-5 md:gap-3"><div className="font-mono text-2xl md:text-3xl font-semibold tracking-tighter tabular-nums">{value}</div>{trend && <Badge tone={tone}>{trend}</Badge>}</div>
    {hint && <p className="mt-1 text-xs md:mt-2 leading-relaxed text-[var(--text-muted)]">{hint}</p>}
  </Card>;
}

export interface SectionTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: ReactNode; description?: ReactNode; eyebrow?: ReactNode; action?: ReactNode;
}
export function SectionTitle({ title, description, eyebrow, action, className, ...props }: SectionTitleProps) {
  return <div className={cn("flex flex-wrap items-end justify-between gap-2.5 md:gap-4", className)} {...props}>
    <div className="min-w-0">{eyebrow && <p className="mb-1 md:mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[var(--accent-primary)] uppercase">{eyebrow}</p>}<h1 className="font-display text-xl font-semibold tracking-tight md:text-3xl">{title}</h1>{description && <p className="mt-1 max-w-2xl text-[13px] leading-5 md:mt-2 md:text-sm md:leading-7 text-[var(--text-secondary)]">{description}</p>}</div>
    {action && <div className="flex flex-wrap items-center gap-2 max-w-full">{action}</div>}
  </div>;
}

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> { value: number; max?: number; label?: string; tone?: Tone; }
export function ProgressBar({ value, max = 100, label = "完成进度", tone = "primary", className, ...props }: ProgressBarProps) {
  const percent = Number.isFinite(value) && Number.isFinite(max) && max > 0 ? Math.min(100, Math.max(0, value / max * 100)) : 0;
  return <div className={cn("ui-progress", className)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} {...props}><div data-tone={tone} style={{ width: `${percent}%` }} /></div>;
}

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> { title: ReactNode; description?: ReactNode; icon?: ReactNode; action?: ReactNode; }
export function EmptyState({ title, description, icon, action, className, ...props }: EmptyStateProps) {
  return <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)} {...props}>
    <div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">{icon ?? <Inbox className="size-5" aria-hidden="true" />}</div>
    <h3 className="text-base font-semibold">{title}</h3>{description && <p className="mt-2 max-w-md text-sm leading-7 text-[var(--text-secondary)]">{description}</p>}{action && <div className="mt-6">{action}</div>}
  </div>;
}

const phoneQuery = "(max-width: 767px)";
function subscribePhone(change: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function useMobileLayout() {
  return useSyncExternalStore(subscribePhone, () => window.matchMedia(phoneQuery).matches, () => false);
}

// Native modal focus containment and restoration also work inside a WebView.
export function MobileSheet({ title, onClose, children, footer, className }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} className={cn("mobile-sheet-backdrop", className)}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mobile-sheet">
        <div className="shrink-0 touch-none px-4"
          onTouchStart={event => { dragStart.current = event.touches.length === 1 ? event.touches[0].clientY : null; }}
          onTouchEnd={event => {
            if (dragStart.current !== null && event.changedTouches[0].clientY - dragStart.current >= 64) onClose();
            dragStart.current = null;
          }}>
          <div className="mobile-sheet-handle" />
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="text-base font-semibold">{title}</h2>
            <Button variant="ghost" size="icon" aria-label={`关闭${title}`} onClick={onClose}><X size={20} /></Button>
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-3">{children}</div>
        {footer && <div className="shrink-0 border-t px-4 pt-3">{footer}</div>}
      </div>
    </dialog>
  );
}
