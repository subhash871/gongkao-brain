import Link from "next/link";
import { Compass, FileCheck2, Globe, ScanText, Sparkles, Target, Zap } from "lucide-react";

const QUICK_ROUTES = [
  { href: "/", label: "今日作战台", icon: Compass },
  { href: "/galaxy", label: "133星知识星河", icon: Sparkles },
  { href: "/xingce", label: "行测思维链", icon: Zap },
  { href: "/mock", label: "全真模拟套卷", icon: FileCheck2 },
  { href: "/shenlun", label: "申论解剖台", icon: ScanText },
  { href: "/posts", label: "15万岗智能选岗", icon: Target },
  { href: "/search", label: "全网联网搜题岗", icon: Globe },
];

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center py-12 text-center">
      <div className="ui-card w-full space-y-5 p-8">
        <p className="font-mono text-xs font-semibold tracking-[0.22em] text-[var(--accent-primary)] uppercase">
          ROUTE RECOVERY · 404
        </p>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
          该页面路径不存在或版本已刷新
        </h1>
        <p className="text-sm leading-7 text-[var(--text-secondary)]">
          如果你此前保留了旧标签页，请按 <kbd className="kbd-cap">Ctrl</kbd> +{" "}
          <kbd className="kbd-cap">F5</kbd> 强制刷新加载最新版本，或直接点击下方任意实战工位进入：
        </p>

        <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
          {QUICK_ROUTES.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
            >
              <Icon className="size-3.5" />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
