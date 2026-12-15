"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, BrainCircuit, Check, Moon, Sun, Target } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import type { ExamCategory, PostItem, UserProfile } from "@/types/domain";

const provinces = ["北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江", "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州", "云南", "西藏", "陕西", "甘肃", "青海", "宁夏", "新疆"];
const exams: { id: ExamCategory; name: string; date: string; note: string }[] = [
  { id: "guokao", name: "2027 国家公务员考试", date: "2027-11-28", note: "副省级 / 地市级 / 行政执法" },
  { id: "shengkao", name: "2027 省考 / 多省联考", date: "2027-03-20", note: "选择你的目标省份" },
  { id: "xuandiao", name: "2027 选调生考试", date: "2027-03-15", note: "走向基层，开启新篇章" },
  { id: "shiyedanwei", name: "2027 事业单位联考", date: "2027-05-15", note: "为理想职业稳步准备" },
  { id: "custom", name: "自定义考试", date: "2027-03-20", note: "按自己的节奏设定目标" },
];

function recordedScore(post: PostItem) {
  const real = post.realCutoffs;
  if (!real || real.isEstimated) return null;
  for (const year of [2026, 2025, 2024] as const) {
    const score = real[`y${year}`];
    if (typeof score === "number" && score > 0) return { year, score };
  }
  return null;
}

export function OnboardingWizard({ profile, onComplete }: { profile: UserProfile; onComplete: (profile: UserProfile) => void }) {
  const [step, setStep] = useState(1);
  const [nickname, setNickname] = useState(profile.nickname || "");
  const [theme, setTheme] = useState<"paper" | "dark">("paper");
  const [category, setCategory] = useState<ExamCategory>(profile.examCategory || "shengkao");
  const [province, setProvince] = useState(profile.examProvince || "联考");
  const [level, setLevel] = useState("地市级");
  const [customName, setCustomName] = useState(profile.examCategory === "custom" ? profile.targetExamName : "");
  const [date, setDate] = useState(profile.examCategory ? profile.examDate : "2027-03-20");
  const [hours, setHours] = useState(profile.dailyHours || 3.5);
  const [score, setScore] = useState(profile.targetScore || 75);
  const [choosePost, setChoosePost] = useState(false);
  const [selected, setSelected] = useState<PostItem | null>(null);
  const [query, setQuery] = useState("");
  const [postProvince, setPostProvince] = useState(
    profile.examProvince && profile.examProvince !== "联考" ? profile.examProvince : ""
  );
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "paper"); }, []);
  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    if (step !== 3 || !choosePost) return;
    const controller = new AbortController();
    setSearching(true); setSearchError(""); setPosts([]);
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, province: postProvince, pageSize: "8", latestSeason: "1" });
        const response = await fetch(`/api/posts?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("岗位加载失败，请重试");
        const data = await response.json();
        if (!controller.signal.aborted) setPosts(data.posts || []);
      } catch (err) {
        if (!controller.signal.aborted) setSearchError(err instanceof Error ? err.message : "岗位加载失败");
      } finally { if (!controller.signal.aborted) setSearching(false); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [step, choosePost, query, postProvince, retry]);

  function previewTheme(next: "paper" | "dark") {
    setTheme(next); document.documentElement.dataset.theme = next;
    try { localStorage.setItem("gongkao-theme", next); } catch { /* Preview remains available. */ }
    const color = next === "dark" ? "#0E1116" : "#F7F5F0";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", color);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!nickname.trim() || Array.from(nickname.trim()).length > 20) { setError("请输入 1～20 字的个人称呼"); return; }
    if (step >= 2 && category === "custom" && !customName.trim()) { setError("请填写考试名称"); return; }
    setError("");
    if (step < 3) { setStep(step + 1); return; }
    if (choosePost && !selected) { setError("请选择一个岗位，或选择暂不选岗"); return; }
    setSaving(true);
    try {
      const exam = exams.find(item => item.id === category)!;
      const targetExamName = category === "custom" ? customName.trim() : `${exam.name}${category === "guokao" ? ` · ${level}` : category === "shengkao" ? ` · ${province}` : ""}`;
      const response = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        nickname: nickname.trim(), theme, examCategory: category, examProvince: province, targetExamName, examDate: date,
        dailyHours: hours, targetScore: score, onboardingCompleted: true,
        ...(choosePost && selected ? { targetPostId: selected.id, targetPostName: `${selected.department} · ${selected.positionName}` } : { clearTargetPost: true }),
      }) });
      const data = await response.json();
      if (!response.ok || !data.profile) throw new Error(data.error || "保存失败，请重试");
      window.dispatchEvent(new CustomEvent("gongkao-profile-updated", { detail: data.profile }));
      onComplete(data.profile);
    } catch (err) { setError(err instanceof Error ? err.message : "保存失败，请重试"); }
    finally { setSaving(false); }
  }

  return <main className="onboarding-screen">
    <div className="onboarding-card">
      <div className="onboarding-brand"><span className="brand-mark"><BrainCircuit size={24} /></span><span>考公智脑<small>GONGKAO BRAIN · YOUR NEXT CHAPTER</small></span></div>
      <ol className="onboarding-progress" aria-label="设置进度">{["个人称呼", "目标考试", "目标岗位"].map((name, index) => <li key={name} aria-current={step === index + 1 ? "step" : undefined} data-active={step >= index + 1}><span>{step > index + 1 ? <Check size={14} /> : `0${index + 1}`}</span>{name}</li>)}</ol>
      <form onSubmit={submit}>
        <fieldset disabled={saving} className="onboarding-fields">
          <header className="onboarding-heading"><p>STEP 0{step} / 03</p><h1 ref={heading} tabIndex={-1}>{step === 1 ? "开启你的个人上岸作战舱" : step === 2 ? "让努力，有一个方向" : "目标岗位，可以慢慢选"}</h1><p>{step === 1 ? "从一个熟悉的称呼开始。接下来的每一步，都为你而设。" : step === 2 ? "考试计划随时可调整，先找到适合自己的节奏。" : "现在锁定，或先专心备考。你的节奏，由你决定。"}</p></header>
          {step === 1 && <div className="onboarding-stack">
            <label className="onboarding-label">你的专属昵称<input autoComplete="nickname" autoFocus required maxLength={20} value={nickname} onChange={event => setNickname(event.target.value)} placeholder="希望我们怎么称呼你？" /></label>
            <div className="onboarding-welcome" aria-live="polite">你好，{nickname.trim() || "未来的你"}<span>每一道题，都在靠近上岸。</span></div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3" aria-label="选择外观">{(["paper", "dark"] as const).map(value => <button key={value} type="button" className="onboarding-option min-h-[54px] justify-center px-3 py-3 sm:min-h-[64px] sm:justify-start sm:px-4" aria-pressed={theme === value} onClick={() => previewTheme(value)}>{value === "paper" ? <Sun size={18} /> : <Moon size={18} />}<strong className="text-sm">{value === "paper" ? "护眼纸感" : "深夜作战"}</strong>{theme === value && <Check size={15} />}</button>)}</div>
          </div>}
          {step === 2 && <div className="onboarding-stack">
            <div className="onboarding-options">{exams.map(exam => <button type="button" key={exam.id} className="onboarding-option exam-option" aria-pressed={category === exam.id} onClick={() => { setCategory(exam.id); setDate(exam.date); }}><strong>{exam.name}</strong><small>{exam.note}</small></button>)}</div>
            {category === "guokao" && <label className="onboarding-label">试卷类别<select value={level} onChange={e => setLevel(e.target.value)}>{["副省级", "地市级", "行政执法"].map(item => <option key={item}>{item}</option>)}</select></label>}
            {category === "shengkao" && <label className="onboarding-label">目标省份<select required value={province} onChange={e => { setProvince(e.target.value); setPostProvince(e.target.value === "联考" ? "" : e.target.value); }}><option value="联考">多省联考（不限省份）</option>{provinces.map(item => <option key={item}>{item}</option>)}</select></label>}
            {category === "custom" && <label className="onboarding-label">考试名称<input required maxLength={80} value={customName} onChange={e => setCustomName(e.target.value)} placeholder="填写你的目标考试" /></label>}
            <div className="onboarding-options"><label className="onboarding-label">目标考试日期<input required type="date" value={date} onChange={e => setDate(e.target.value)} /></label><label className="onboarding-label">目标分数（行测或双科）<input required type="number" min={40} max={200} step={0.5} value={score} onChange={e => setScore(Number(e.target.value))} /></label></div>
            <p className="onboarding-note">日期为可调整的备考占位，非官方公告日期；国考届次请按报考公告校准。单科按 100 分、双科按 200 分设定。</p>
            <label className="onboarding-label" htmlFor="onboarding-hours">每日备考 · {hours} 小时</label><input id="onboarding-hours" type="range" min={0.5} max={12} step={0.5} value={hours} onChange={e => setHours(Number(e.target.value))} />
            <div className="flex flex-wrap gap-2">{[2, 3.5, 5, 7].map(value => <Button key={value} type="button" variant={hours === value ? "primary" : "secondary"} onClick={() => setHours(value)} aria-pressed={hours === value}>{value}h</Button>)}</div>
          </div>}
          {step === 3 && <div className="onboarding-stack">
            <button type="button" className="onboarding-option exam-option" aria-pressed={!choosePost} onClick={() => setChoosePost(false)}><strong>暂不选岗，直接进入作战舱</strong><small>先迈出第一步，随时在「选岗罗盘」补选。</small></button>
            <button type="button" className="onboarding-option exam-option" aria-pressed={choosePost} onClick={() => setChoosePost(true)}><strong>现在从 15.2 万+ 职位中锁定目标岗位</strong><small>检索官方岗位，找到你的努力方向。</small></button>
            {choosePost && <section aria-label="检索目标岗位" className="onboarding-stack">
              <div className="onboarding-options"><label className="onboarding-label">省份<select value={postProvince} onChange={e => setPostProvince(e.target.value)}><option value="">全国</option>{provinces.map(item => <option key={item}>{item}</option>)}</select></label><label className="onboarding-label">关键词 / 专业<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="部门、岗位或专业" /></label></div>
              {selected && <p className="onboarding-selected"><Check size={16} />已选：{selected.department} · {selected.positionName} · 目标 {score} 分</p>}
              <div aria-live="polite">{searching ? "正在查找最新考季岗位…" : searchError ? <p role="alert">{searchError} <button type="button" onClick={() => setRetry(retry + 1)}>重新加载</button></p> : posts.length === 0 ? "暂无匹配岗位，试试其他关键词，或稍后再选。" : null}</div>
              <div className="onboarding-posts">{posts.map(post => { const recorded = recordedScore(post); return <button type="button" key={post.id} className="onboarding-option exam-option" aria-pressed={selected?.id === post.id} onClick={() => { setSelected(post); if (recorded) setScore(Math.min(200, Math.max(40, Math.round((recorded.score + 5) * 2) / 2))); }}><small>{post.department}</small><strong><Target size={15} />{post.positionName}</strong><small>{post.city} · 招录 {post.quota} 人 · {recorded ? `${recorded.year} 实录进面 ${recorded.score} 分` : "暂无岗位实录进面分"}</small></button>; })}</div>
              <p className="onboarding-note">有实录时按进面分 +5 回填目标，历史分数仅供参考。若当前为刚安装的基础体验库，进入后点击左侧「题库与岗位配置」即可 1 键拉取全国 15 万+ 最新职位或拖入官方 Excel 职位表。</p>
            </section>}
          </div>}
          {error && <p role="alert" className="text-[var(--danger)]">{error}</p>}
          <footer className="onboarding-actions">{step > 1 ? <Button type="button" variant="secondary" onClick={() => { setError(""); setStep(step - 1); }}>上一步</Button> : <span>约 1 分钟，为自己出发。</span>}<Button type="submit" loading={saving}>{step === 3 ? "进入我的作战舱" : "下一步"}<ArrowRight size={16} /></Button></footer>
        </fieldset>
      </form>
    </div>
  </main>;
}
