"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BarChart3, BrainCircuit, ChevronLeft, ChevronRight, Compass, FileCheck2, Focus, Globe, Inbox, LayoutGrid, Moon, PanelLeftClose, ScanText, Settings2, Sparkles, Sun, Swords, Target, Timer, Undo2, Zap } from "lucide-react";
import { cn, daysUntil } from "@/lib/utils";
import type { UserProfile } from "@/types/domain";
import { Button, Kbd, MobileSheet, useMobileLayout } from "@/components/ui/primitives";

const navigation = [
  { href: "/", label: "今日作战台", icon: Compass },
  { href: "/galaxy", label: "知识星河云图", icon: Sparkles },
  { href: "/xingce", label: "行测思维链", icon: Zap },
  { href: "/mock", label: "全真模拟套卷", icon: FileCheck2 },
  { href: "/drills", label: "肌肉记忆道场", icon: Swords },
  { href: "/shenlun", label: "申论解剖台", icon: ScanText },
  { href: "/roi", label: "ROI 诊断中心", icon: BarChart3 },
  { href: "/fsrs", label: "FSRS 错题消灭", icon: Undo2 },
  { href: "/pacing", label: "配速仿真沙盘", icon: Timer },
  { href: "/posts", label: "智能选岗罗盘", icon: Target },
  { href: "/search", label: "全网联网搜题岗", icon: Globe },
  { href: "/import", label: "题库与岗位配置", icon: Inbox },
  { href: "/settings", label: "作战与AI设置", icon: Settings2 },
];

const menuGroups = [
  { title: "核心冲刺", entries: navigation.slice(0, 6) },
  { title: "复盘与诊断", entries: navigation.slice(6, 9) },
  { title: "选岗与数据工具", entries: navigation.slice(9, 12) },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [zen, setZen] = useState(false);
  const [theme, setTheme] = useState<"paper" | "dark">("paper");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [days, setDays] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const mobile = useMobileLayout();
  const activePage = navigation.find(item => item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, mobile]);

  useEffect(() => {
    const resolvedTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "paper";
    const color = resolvedTheme === "dark" ? "#0E1116" : "#F7F5F0";
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    const tags = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (!tags.length) {
      const tag = document.createElement("meta");
      tag.name = "theme-color";
      tag.content = color;
      document.head.appendChild(tag);
    } else {
      tags.forEach(tag => { tag.content = color; });
    }
    try {
      const w = window as unknown as {
        __GONGKAO_NATIVE_UI__?: { setSystemTheme?: (nextTheme: string, bgHex: string) => void; requestInsets?: () => void };
        webkit?: { messageHandlers?: { gongkaoNativeTheme?: { postMessage: (payload: { theme: string; color: string }) => void } } };
      };
      w.__GONGKAO_NATIVE_UI__?.setSystemTheme?.(resolvedTheme, color);
      w.__GONGKAO_NATIVE_UI__?.requestInsets?.();
      w.webkit?.messageHandlers?.gongkaoNativeTheme?.postMessage?.({ theme: resolvedTheme, color });
    } catch {
      /* Native bridge is optional outside Capacitor WebView. */
    }
  }, [theme, pathname]);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "paper");
    try { setCollapsed(localStorage.getItem("gongkao-sidebar") === "collapsed"); } catch { /* Storage may be unavailable. */ }
    const observer = new MutationObserver(() => setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "paper"));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    setLoadError(false);
    fetch("/api/profile", { signal: controller.signal, cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("profile"); return response.json(); })
      .then(data => { if (!data.profile) throw new Error("profile"); if (active && !controller.signal.aborted) setProfile(data.profile); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [pathname, revision]);

  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<Partial<UserProfile>>).detail;
      if (detail) setProfile(prev => prev ? { ...prev, ...detail } : null);
      setRevision(value => value + 1);
    };
    window.addEventListener("gongkao-profile-updated", update);
    return () => window.removeEventListener("gongkao-profile-updated", update);
  }, []);

  useEffect(() => {
    const update = () => setDays(profile?.examDate && Number.isFinite(Date.parse(profile?.examDate)) ? daysUntil(profile?.examDate) : null);
    update();
    const interval = window.setInterval(update, 60_000);
    return () => clearInterval(interval);
  }, [profile?.examDate]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('dialog[open], [role="dialog"]')) {
        setZen(false);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);

  function toggleTheme() {
    const next = theme === "paper" ? "dark" : "paper";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem("gongkao-theme", next); } catch { /* Theme still applies in memory. */ }
  }
  function toggleSidebar() {
    setCollapsed(!collapsed);
    try { localStorage.setItem("gongkao-sidebar", !collapsed ? "collapsed" : "expanded"); } catch { /* Layout still works. */ }
  }
  function closeDrawer() { setMenuOpen(false); }

  const nav = (compact = false) => <nav aria-label="主导航" className="shell-nav">
    {navigation.map(({ href, label, icon: Icon }) => {
      const active = href === "/" ? pathname === href : pathname.startsWith(href);
      return <Link key={href} href={href} onClick={closeDrawer} aria-current={active ? "page" : undefined} aria-label={compact ? label : undefined} title={compact ? label : undefined} className={cn("shell-nav-link", active && "is-active", href === "/posts" && "nav-divider")}>
        <Icon size={18} strokeWidth={1.7} aria-hidden="true" />{!compact && <><span>{label}</span>{active && <span className="nav-active-dot" />}</>}
      </Link>;
    })}
  </nav>;

  if (!profile) return <main className="onboarding-screen"><div className="onboarding-card text-center" role="status"><BrainCircuit className="mx-auto mb-4" size={32} /><p>{loadError ? "暂时无法读取个人档案" : "正在为你准备作战舱…"}</p>{loadError && <Button onClick={() => setRevision(value => value + 1)}>重新加载</Button>}</div></main>;
  if (!profile.onboardingCompleted) return <OnboardingWizard profile={profile} onComplete={setProfile} />;

  return <div className={cn("app-shell", collapsed && "sidebar-collapsed", zen && "zen-mode")}>
    <a className="skip-link" href="#main-content">跳至主要内容</a>
    {!zen && <aside className="shell-sidebar">
      <Link href="/" className="shell-brand" aria-label="考公智脑首页"><span className="brand-mark"><BrainCircuit size={23} strokeWidth={1.5} /></span>{!collapsed && <span><strong>考公智脑</strong><small>GONGKAO BRAIN</small></span>}</Link>
      {!collapsed && <div className="sidebar-caption">你好，{profile.nickname || "备考伙伴"} <span>YOUR WORKSPACE</span></div>}
      {nav(collapsed)}
      <div className="sidebar-bottom">{!collapsed && <div className="sidebar-manifesto"><span className="status-dot" />少一点内耗，多一次有效进步。<small>每一道题，都在接近上岸。</small></div>}<button className="sidebar-toggle" onClick={toggleSidebar} aria-label={collapsed ? "展开侧栏" : "收起侧栏"} aria-expanded={!collapsed}>{collapsed ? <ChevronRight size={17} /> : <><PanelLeftClose size={17} /><span>收起侧栏</span><ChevronLeft size={14} /></>}</button></div>
    </aside>}
    <div className="shell-workspace">
      {!zen && <header className="shell-topbar">
        <div className="flex min-w-0 items-center gap-2 md:hidden">
          <span className="brand-mark"><BrainCircuit size={19} strokeWidth={1.7} /></span>
          <span className="truncate text-[15px] font-semibold">{pathname === "/" ? `你好，${profile.nickname || "备考伙伴"}` : pathname === "/galaxy" ? "知识星河" : activePage?.label ?? "考公智脑"}</span>
        </div>
        <div className="hidden min-w-0 items-center gap-3 md:flex">
          <span className="topbar-brand" title={profile.nickname}>你好，{profile.nickname || "备考伙伴"}</span>
          <span className="topbar-separator" /><span className="topbar-section">{activePage?.label ?? "上岸作战舱"}</span>
        </div>
        <div className="topbar-mission"><span className="status-dot" /><span title={profile.targetExamName}><span className="md:hidden">距考</span><span className="hidden md:inline">距目标考试</span></span><strong>{days ?? "—"}</strong><span>天</span><span className="topbar-separator" /><Link href="/posts" className="target-post" title={profile.targetPostName || "未定岗位 · 点击选岗"}>{profile.targetPostName || "未定岗位 · 点击选岗"}</Link><span className="target-score">目标 <b>{profile.targetScore}</b></span></div>
        <div className="flex shrink-0 items-center gap-1"><Button variant="ghost" size="icon" onClick={toggleTheme} title={theme === "paper" ? "切换深夜作战" : "切换护眼纸感"} aria-label={theme === "paper" ? "切换深夜作战主题" : "切换护眼纸感主题"}>{theme === "paper" ? <Moon size={18} /> : <Sun size={18} />}</Button><Button variant="ghost" size="icon" onClick={() => setZen(true)} title="开启禅定专注模式" aria-label="开启禅定专注模式"><Focus size={18} /></Button></div>
      </header>}
      {zen && <div className="zen-exit"><Button variant="secondary" size="sm" onClick={() => setZen(false)}><Focus size={15} />退出专注<Kbd>Esc</Kbd></Button></div>}
      <main id="main-content" tabIndex={-1} className="shell-main">{children}</main>
      {!zen && <footer className="shell-footer"><span>GONGKAO BRAIN <span className="mx-2">/</span> 专注，是最好的上岸策略。</span><Link href="/settings">校准你的作战计划<ArrowUpRight size={12} /></Link></footer>}
    </div>
    {!zen && <nav className="mobile-bottom-nav" aria-label="底部导航">
      {navigation.slice(0, 4).map(({ href, icon: Icon }, index) => (
        <Link key={href} href={href} aria-current={activePage?.href === href ? "page" : undefined}>
          <span className="nav-symbol"><Icon size={20} /></span>{["作战台", "星河", "行测", "模考"][index]}
        </Link>
      ))}
      <button aria-haspopup="dialog" aria-expanded={menuOpen} data-active={navigation.slice(4).some(item => item.href === activePage?.href)} onClick={() => setMenuOpen(true)}>
        <span className="nav-symbol"><LayoutGrid size={20} /></span>更多
      </button>
    </nav>}
    {menuOpen && <MobileSheet title="更多" onClose={closeDrawer}>
      <div className="mobile-menu-grid quick-actions">
        <button onClick={() => { toggleTheme(); closeDrawer(); }}>
          {theme === "paper" ? <Moon /> : <Sun />}{theme === "paper" ? "深夜作战" : "护眼纸感"}
        </button>
        <button onClick={() => { setZen(true); closeDrawer(); }}><Focus />专注模式</button>
        <Link href="/settings" onClick={closeDrawer}><Settings2 />设置</Link>
      </div>
      {menuGroups.map(group => (
        <section key={group.title} className="mt-4">
          <h3 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">{group.title}</h3>
          <div className="mobile-menu-grid">
            {group.entries.map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href} onClick={closeDrawer} aria-current={activePage?.href === href ? "page" : undefined}>
                <Icon size={20} strokeWidth={1.7} />{label}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </MobileSheet>}
  </div>;
}

export default AppShell;
