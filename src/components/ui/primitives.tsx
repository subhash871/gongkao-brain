import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { Inbox, LoaderCircle } from "lucide-react";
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
    {action && <div className="shrink-0">{action}</div>}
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
    <div className="flex items-center justify-between gap-3 text-sm text-[var(--text-secondary)]"><span>{label}</span>{icon && <span className="stat-icon" data-tone={tone}>{icon}</span>}</div>
    <div className="mt-5 flex items-end justify-between gap-3"><div className="font-mono text-3xl font-semibold tracking-tighter tabular-nums">{value}</div>{trend && <Badge tone={tone}>{trend}</Badge>}</div>
    {hint && <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{hint}</p>}
  </Card>;
}

export interface SectionTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: ReactNode; description?: ReactNode; eyebrow?: ReactNode; action?: ReactNode;
}
export function SectionTitle({ title, description, eyebrow, action, className, ...props }: SectionTitleProps) {
  return <div className={cn("flex flex-wrap items-end justify-between gap-4", className)} {...props}>
    <div>{eyebrow && <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[var(--accent-primary)] uppercase">{eyebrow}</p>}<h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">{description}</p>}</div>
    {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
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
