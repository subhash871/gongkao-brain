import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FONT = "system-ui, sans-serif";

function svgWrap(body: string): string {
  return `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>${body}</svg>`;
}

/** 文本切片流图（前铺垫弱化 -> 关键路标高亮 -> 核心结论框） */
function svgSliceFlow(
  title: string,
  leftTop: string,
  leftSub: string,
  marker: string,
  rightTop: string,
  rightSub: string,
  ruleBar: string
): string {
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="14" y="34" width="102" height="58" rx="7" fill="#1e293b" fill-opacity="0.55" stroke="#475569" stroke-dasharray="3 2" stroke-width="1"/>` +
      `<text x="65" y="56" text-anchor="middle" font-size="9" fill="#94a3b8" font-family="${FONT}">${esc(leftTop)}</text>` +
      `<text x="65" y="73" text-anchor="middle" font-size="8" fill="#64748b" font-family="${FONT}">${esc(leftSub)}</text>` +
      `<line x1="116" y1="63" x2="140" y2="63" stroke="#60a5fa" stroke-width="1.5"/>` +
      `<polygon points="138,59 138,67 145,63" fill="#60a5fa"/>` +
      `<rect x="147" y="45" width="66" height="36" rx="18" fill="#2563eb" fill-opacity="0.3" stroke="#fbbf24" stroke-width="1.4"/>` +
      `<text x="180" y="66" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(marker)}</text>` +
      `<line x1="213" y1="63" x2="237" y2="63" stroke="#34d399" stroke-width="1.6"/>` +
      `<polygon points="235,59 235,67 242,63" fill="#34d399"/>` +
      `<rect x="244" y="34" width="102" height="58" rx="7" fill="#1d4ed8" fill-opacity="0.28" stroke="#60a5fa" stroke-width="1.5"/>` +
      `<text x="295" y="56" text-anchor="middle" font-size="9.5" font-weight="700" fill="#eff6ff" font-family="${FONT}">${esc(rightTop)}</text>` +
      `<text x="295" y="74" text-anchor="middle" font-size="8" fill="#86efac" font-family="${FONT}">${esc(rightSub)}</text>` +
      `<rect x="14" y="106" width="332" height="30" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1"/>` +
      `<text x="180" y="125" text-anchor="middle" font-size="8.5" font-weight="700" fill="#bae6fd" font-family="${FONT}">${esc(ruleBar)}</text>`
  );
}

/** 四维雷达/象限卡片（适合四维语境辨析、行文结构四型、标点提示四线） */
function svgQuad(
  title: string,
  centerText: string,
  tl: [string, string],
  tr: [string, string],
  bl: [string, string],
  br: [string, string],
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="14" y="26" width="140" height="44" rx="7" fill="#1e293b" stroke="#60a5fa" stroke-width="1"/>` +
      `<text x="84" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(tl[0])}</text>` +
      `<text x="84" y="59" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(tl[1])}</text>` +
      `<rect x="206" y="26" width="140" height="44" rx="7" fill="#1e293b" stroke="#34d399" stroke-width="1"/>` +
      `<text x="276" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(tr[0])}</text>` +
      `<text x="276" y="59" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(tr[1])}</text>` +
      `<rect x="14" y="80" width="140" height="44" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1"/>` +
      `<text x="84" y="97" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(bl[0])}</text>` +
      `<text x="84" y="113" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(bl[1])}</text>` +
      `<rect x="206" y="80" width="140" height="44" rx="7" fill="#1e293b" stroke="#c084fc" stroke-width="1"/>` +
      `<text x="276" y="97" text-anchor="middle" font-size="9" font-weight="700" fill="#d8b4fe" font-family="${FONT}">${esc(br[0])}</text>` +
      `<text x="276" y="113" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(br[1])}</text>` +
      `<line x1="154" y1="48" x2="168" y2="66" stroke="#60a5fa" stroke-width="1.2"/>` +
      `<line x1="206" y1="48" x2="192" y2="66" stroke="#34d399" stroke-width="1.2"/>` +
      `<line x1="154" y1="102" x2="168" y2="84" stroke="#fbbf24" stroke-width="1.2"/>` +
      `<line x1="206" y1="102" x2="192" y2="84" stroke="#c084fc" stroke-width="1.2"/>` +
      `<circle cx="180" cy="75" r="22" fill="#1d4ed8" fill-opacity="0.35" stroke="#93c5fd" stroke-width="1.4"/>` +
      `<text x="180" y="78" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff" font-family="${FONT}">${esc(centerText)}</text>` +
      `<text x="180" y="140" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 6格排雷矩阵（适合细节判断六大陷阱、搭配对象分类、常见病句六型） */
function svgGrid6(
  title: string,
  items: [
    [string, string],
    [string, string],
    [string, string],
    [string, string],
    [string, string],
    [string, string],
  ],
  footer: string
): string {
  const pos = [
    [14, 29],
    [128, 29],
    [242, 29],
    [14, 79],
    [128, 79],
    [242, 79],
  ];
  const cols = ["#f43f5e", "#fb923c", "#fbbf24", "#60a5fa", "#34d399", "#c084fc"];
  const cells = items
    .map(([h, d], i) => {
      const [x, y] = pos[i];
      const c = cols[i];
      return (
        `<rect x="${x}" y="${y}" width="104" height="43" rx="6" fill="#111827" stroke="${c}" stroke-opacity="0.7" stroke-width="1"/>` +
        `<text x="${x + 52}" y="${y + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${c}" font-family="${FONT}">${esc(h)}</text>` +
        `<text x="${x + 52}" y="${y + 33}" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(d)}</text>`
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      cells +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 链条捆绑/轨道图（适合语句排序、语句填空居中承上启下、接语选择尾句延续、指代锚定） */
function svgChainTrack(
  title: string,
  nodes: [string, string, string, string],
  subLabels: [string, string, string, string],
  highlightIndex: number,
  arcNote: string,
  footer: string
): string {
  const xs = [16, 102, 188, 274];
  const blocks = nodes
    .map((n, i) => {
      const x = xs[i];
      const hi = i === highlightIndex;
      const fill = hi ? "#1d4ed8" : "#1e293b";
      const fillOp = hi ? "0.4" : "0.9";
      const stroke = hi ? "#fbbf24" : "#60a5fa";
      const arrow =
        i < 3
          ? `<line x1="${x + 70}" y1="68" x2="${x + 82}" y2="68" stroke="#38bdf8" stroke-width="1.5"/>` +
            `<polygon points="${x + 80},64 ${x + 80},72 ${x + 86},68" fill="#38bdf8"/>`
          : "";
      return (
        `<rect x="${x}" y="44" width="70" height="48" rx="7" fill="${fill}" fill-opacity="${fillOp}" stroke="${stroke}" stroke-width="${hi ? "1.6" : "1.1"}"/>` +
        `<text x="${x + 35}" y="64" text-anchor="middle" font-size="9" font-weight="700" fill="${hi ? "#fde68a" : "#f8fafc"}" font-family="${FONT}">${esc(n)}</text>` +
        `<text x="${x + 35}" y="80" text-anchor="middle" font-size="7.8" fill="${hi ? "#fef3c7" : "#94a3b8"}" font-family="${FONT}">${esc(subLabels[i])}</text>` +
        arrow
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      `<path d="M 51 44 Q 180 22 309 44" fill="none" stroke="#34d399" stroke-dasharray="4 3" stroke-width="1.2"/>` +
      `<text x="180" y="34" text-anchor="middle" font-size="8" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(arcNote)}</text>` +
      blocks +
      `<rect x="16" y="106" width="328" height="28" rx="6" fill="#0f172a" stroke="#334155" stroke-width="1"/>` +
      `<text x="180" y="124" text-anchor="middle" font-size="8.5" fill="#cbd5e1" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 语义标尺/光谱对比图（适合成语感情色彩与语义轻重、反面论证与正面等价、递进呼应） */
function svgSpectrum(
  title: string,
  leftTag: string,
  midTag: string,
  rightTag: string,
  row1: [string, string, string],
  row2: [string, string, string],
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      `<line x1="30" y1="45" x2="330" y2="45" stroke="#475569" stroke-width="2" stroke-linecap="round"/>` +
      `<circle cx="62" cy="45" r="6" fill="#34d399"/>` +
      `<circle cx="180" cy="45" r="6" fill="#fbbf24"/>` +
      `<circle cx="298" cy="45" r="6" fill="#f43f5e"/>` +
      `<text x="62" y="34" text-anchor="middle" font-size="8.5" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(leftTag)}</text>` +
      `<text x="180" y="34" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(midTag)}</text>` +
      `<text x="298" y="34" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fda4af" font-family="${FONT}">${esc(rightTag)}</text>` +
      `<rect x="16" y="58" width="102" height="26" rx="5" fill="#064e3b" fill-opacity="0.4" stroke="#34d399" stroke-width="1"/>` +
      `<text x="67" y="74" text-anchor="middle" font-size="8.5" fill="#d1fae5" font-family="${FONT}">${esc(row1[0])}</text>` +
      `<rect x="129" y="58" width="102" height="26" rx="5" fill="#78350f" fill-opacity="0.35" stroke="#fbbf24" stroke-width="1"/>` +
      `<text x="180" y="74" text-anchor="middle" font-size="8.5" fill="#fef3c7" font-family="${FONT}">${esc(row1[1])}</text>` +
      `<rect x="242" y="58" width="102" height="26" rx="5" fill="#881337" fill-opacity="0.4" stroke="#f43f5e" stroke-width="1"/>` +
      `<text x="293" y="74" text-anchor="middle" font-size="8.5" fill="#ffe4e6" font-family="${FONT}">${esc(row1[2])}</text>` +
      `<rect x="16" y="92" width="102" height="26" rx="5" fill="#1e293b" stroke="#34d399" stroke-opacity="0.6" stroke-width="1"/>` +
      `<text x="67" y="108" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(row2[0])}</text>` +
      `<rect x="129" y="92" width="102" height="26" rx="5" fill="#1e293b" stroke="#fbbf24" stroke-opacity="0.6" stroke-width="1"/>` +
      `<text x="180" y="108" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(row2[1])}</text>` +
      `<rect x="242" y="92" width="102" height="26" rx="5" fill="#1e293b" stroke="#f43f5e" stroke-opacity="0.6" stroke-width="1"/>` +
      `<text x="293" y="108" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(row2[2])}</text>` +
      `<text x="180" y="138" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 漏斗/三层筛选架构（适合意图判断决策树、标题填入体裁漏斗、篇章阅读快扫三步） */
function svgFunnel3(
  title: string,
  step1: [string, string],
  step2: [string, string],
  step3: [string, string],
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="18" y="27" width="324" height="26" rx="6" fill="#1e3a8a" fill-opacity="0.45" stroke="#60a5fa" stroke-width="1.1"/>` +
      `<text x="180" y="40" text-anchor="middle" font-size="8.5" font-weight="700" fill="#bfdbfe" font-family="${FONT}">${esc(step1[0])} · ${esc(step1[1])}</text>` +
      `<polygon points="175,55 185,55 180,61" fill="#60a5fa"/>` +
      `<rect x="48" y="63" width="264" height="26" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.1"/>` +
      `<text x="180" y="79" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(step2[0])} · ${esc(step2[1])}</text>` +
      `<polygon points="175,91 185,91 180,97" fill="#fbbf24"/>` +
      `<rect x="82" y="99" width="196" height="26" rx="6" fill="#064e3b" fill-opacity="0.5" stroke="#34d399" stroke-width="1.3"/>` +
      `<text x="180" y="115" text-anchor="middle" font-size="9" font-weight="700" fill="#a7f3d0" font-family="${FONT}">${esc(step3[0])} → ${esc(step3[1])}</text>` +
      `<text x="180" y="140" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 并列汇合图（左三分支 -> 右侧总括唯一答案，适合并列全面概括、主题词+高频词锁定） */
function svgMerge3(
  title: string,
  branches: [string, string, string],
  targetTop: string,
  targetMain: string,
  targetSub: string,
  footer: string
): string {
  const ys = [30, 62, 94];
  const left = branches
    .map(
      (b, i) =>
        `<rect x="16" y="${ys[i]}" width="142" height="24" rx="6" fill="#1e293b" stroke="#60a5fa" stroke-width="1"/>` +
        `<text x="87" y="${ys[i] + 15}" text-anchor="middle" font-size="8.5" fill="#e2e8f0" font-family="${FONT}">${esc(b)}</text>` +
        `<line x1="158" y1="${ys[i] + 12}" x2="196" y2="74" stroke="#38bdf8" stroke-width="1.3"/>`
    )
    .join("");
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(title)}</text>` +
      left +
      `<polygon points="193,70 193,78 201,74" fill="#38bdf8"/>` +
      `<rect x="204" y="38" width="140" height="72" rx="8" fill="#1d4ed8" fill-opacity="0.3" stroke="#fbbf24" stroke-width="1.5"/>` +
      `<text x="274" y="58" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(targetTop)}</text>` +
      `<text x="274" y="77" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff" font-family="${FONT}">${esc(targetMain)}</text>` +
      `<text x="274" y="96" text-anchor="middle" font-size="8" fill="#86efac" font-family="${FONT}">${esc(targetSub)}</text>` +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

export const ARM_YANYU_STARS: KnowledgeStar[] = [
  // ======================== TIER 1 · 核心必考恒星 (3颗) ========================
  {
    id: "yy-01",
    name: "转折因果必要条件关联词切片",
    shortName: "关联词切片",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.1,
    armTwist: -0.07,
    elevation: -0.14,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "关联词",
      "转折",
      "因果",
      "必要条件",
      "然而",
      "但是",
      "不过",
      "事实上",
      "因此",
      "所以",
      "唯有",
      "必须",
      "对策",
    ],
    linkedQuestionIds: ["xc-yy-02"],
    tldr: "别逐字精读长文段！拿关联词当手术刀：转折切后面，因果切结论，唯有/必须切中间对策，15 秒锁死文段主旨。",
    plainGuide: {
      intuition:
        "出题人写 200 字片段阅读，真正想说的话往往只有 30 字。关联词就是他不小心留下的霓虹灯路牌——“然而/其实/殊不知”把前面的风光全推翻，“因此/可见”直接甩结论，“只有……才……/必须/亟需”直接亮出干货对策！",
      trigger5s:
        "一拿到中心理解或意图判断，视线先“扫雷”三组金牌路标：①强弱转折（但是/然而/不过/事实上/殊不知）；②尾句因果（因此/所以/由此可见）；③必要条件对策（唯有……才、必须、亟须、需要）！",
      steps: [
        "转折结构：重点永远在转折之后！转折前通常用来引出话题或设干扰项（考场上把转折前内容做成选项直接划掉）。",
        "因果结构：结论词（因此/所以/故而/可见）引导重点；若“因此”后又出现“但是”或“必须”，按后者层级更高的规则处理。",
        "必要条件（对策句）：看到“只有 A 才 B”“必须 A”“离不开 A”“前提是 A”，重点精准落在【A（条件/对策）】上，而不是结果 B！",
        "多重关联词嵌套：若文段既有转折又有对策（例如“虽然 A，但是出现问题 B，因此唯有 C 才能解决”），对策句权重最高，直接锁定 C！",
      ],
      pitfalls: [
        "弱转折隐身坑：只盯着“但是/然而”，漏掉伪装成陈述句的弱转折“其实、事实上、实际上、殊不知、遗憾的是”。",
        "必要条件主次颠倒坑：在“唯有深耕内容，才能让文物真正活起来”中，误把结果“让文物活起来”当重点，漏掉核心对策“深耕内容”。",
        "局部转折误当全文转折坑：某个例子内部的小转折不能代表全文中心，要先看转折处于总句还是分述句里。",
      ],
      memoryHook: "转折切后删前戏，因果抓结不看因；唯有必须锁对策，隐形其实别漏盯！",
    },
    diagramSvg: svgSliceFlow(
      "关联词手术刀切片法 · 权重递进链",
      "转折前 / 原因铺垫",
      "引入话题 · 高频干扰源",
      "然而/因此/唯有",
      "重点主旨 / 对策",
      "答案 90% 落在此处",
      "权重排序：对策（必须/唯有…才） > 尾句因果（因此） > 转折（但是/事实上）"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "言语理解片段阅读核心课：关联词切片秒杀中心理解",
        platformNote: "B站公开课 · 行测言语口碑神课",
        url: bili("郭熙 言语理解 关联词 中心理解"),
      },
      {
        teacher: "阿里木江",
        title: "行测言语转折因果与必要条件对策真题刷题带练",
        platformNote: "B站公开课 · 抓重点极速切题",
        url: bili("阿里木江 言语 关联词 对策"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国省考中心理解/意图判断中高频考查“然而/不过/因此/必须”真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东言语片段阅读对策类与转折类最新真题合集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-02",
    name: "总分总行文脉络与中心理解",
    shortName: "行文脉络",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.17,
    armTwist: 0.08,
    elevation: 0.19,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "中心理解",
      "行文脉络",
      "总分",
      "分总",
      "总分总",
      "片段阅读",
      "主旨",
      "重点",
      "核心观点",
      "主要说明",
      "主要介绍",
    ],
    linkedQuestionIds: ["xc-yy-02"],
    tldr: "遇到没有明显关联词的“裸奔文段”，直接画建筑蓝图：找出谁是总观点、谁是解释铺垫，中心句一眼浮出水面。",
    plainGuide: {
      intuition:
        "近年国省考越来越反套路，经常整段没有一个“但是”或“因此”。这时候不能傻读，要像架构师看图纸一样给每句话贴角色标签：【提出观点（总）】【解释原因/下定义/举例子（分）】【总结升华/提对策（总）】，把“分”折叠起来，“总”就是答案！",
      trigger5s:
        "文段几乎没有强关联词 → 3 秒启动行文脉络扫描：先看首句像不像观点（提出结论/核心特征），再看后文是不是围绕首句解释或举例；若首句是背景引入，立刻直扑尾句看总结！",
      steps: [
        "【总—分结构】：首句亮出核心观点或定义，后文用原因、数据、例子、对比展开说明→答案锁定首句同义替换。",
        "【分—总结构】：前文先铺陈背景、现象、问题或实验过程，尾句用总结句、评价句或对策句收网→答案锁定尾句。",
        "【总—分—总结构】：首句抛大观点，中间展开论证，尾句再次呼应升华→首尾结合取最精准概括。",
        "【分—总—分结构】：先铺背景引出话题，中间甩出核心观点/转折句，后面再举例解释中间句→警惕尾句只是例子，重点在中间！",
      ],
      pitfalls: [
        "迷信“首尾句必是重点”坑：遇到“背景引入 → 中间提出核心观点 → 后文举例解释”的分—总—分结构，死盯尾句会误选例子项！",
        "把“下定义/背景句”当总句坑：“随着……的发展”“近年来……”只是暖场背景，不是观点总句。",
        "细节项抢戏坑：某个分述句里说得极其具体生动，容易把你带偏，记住“分述句只服务总句，不能反客为主”。",
      ],
      memoryHook: "无词看脉络，给句贴标签；背景举例全折叠，总句藏在架构间！",
    },
    diagramSvg: svgQuad(
      "无关联词文段 · 行文脉络四大骨架定位",
      "中心句",
      ["总 — 分 结构", "首句亮观点 → 后文解释举例"],
      ["分 — 总 结构", "前文铺现象问题 → 尾句总结"],
      ["总 — 分 — 总", "首句提出 → 中论证 → 尾升华"],
      ["分 — 总 — 分", "背景引出 → 中央核心 → 尾举例"],
      "实战口诀：先给每句标“总/分”，所有背景、数据、案例全部折叠"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "行文脉络彻底打通：无关联词中心理解题怎么 20 秒做对",
        platformNote: "B站公开课 · 总分结构透视术",
        url: bili("郭熙 行文脉络 中心理解"),
      },
      {
        teacher: "刘文超",
        title: "言语中心理解结构分析法：一眼识破分总分陷阱",
        platformNote: "B站公开课 · 真题精讲",
        url: bili("刘文超 言语 行文脉络"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/浙江/安徽/江苏全套中心理解行文脉络真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东言语中心理解（如“家常话”、高质量发展阶段）真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-03",
    name: "逻辑填空四维语境辨析法",
    shortName: "逻辑填空语境",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.23,
    armTwist: -0.09,
    elevation: -0.08,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "逻辑填空",
      "词的辨析",
      "对应关系",
      "前后呼应",
      "实词填空",
      "成语填空",
      "语境",
      "解释说明",
      "横线",
    ],
    linkedQuestionIds: ["xc-yy-01", "xc-yy-03"],
    tldr: "逻辑填空千万别靠“读着顺口”蒙！用“解释呼应、搭配对象、感情色彩、语义轻重”四把卡尺精准量体裁衣。",
    plainGuide: {
      intuition:
        "很多人做逻辑填空纯凭语感默念，结果四个词读着都挺顺，二选一必选错！其实命题人在挖空前，一定在上下文悄悄埋了“提示词”（就像破案现场留下的指纹）。先找语境提示，再用四把卡尺逐项排除，准确率飙升！",
      trigger5s:
        "看见逻辑填空，强制自己“先看空前后 15 字，不急着看选项”！找破折号、冒号、顿号、关联词与形象比喻等【语境锚点】，再从最好排除的一空破局！",
      steps: [
        "【维度一·语境呼应】：寻找文段中对横线的直接解释句、形象比喻或同义/反义对应词（如“敷衍塞责”提示前空表应付走过场）。",
        "【维度二·固定搭配】：紧盯横线前后的动词、主语、宾语（抽象事物 vs 具体对象、人 vs 物），排除搭配不当项。",
        "【维度三·感情色彩】：先判文段整体是褒扬、中性还是贬斥批判，感情色彩不合的选项一刀切掉。",
        "【维度四·语义轻重与侧重】：对比剩余两项的程度深浅与核心语素差异（拆字组词法，把相同字划掉，专比不同字！）。",
      ],
      pitfalls: [
        "纯语感顺口溜坑：把平时新闻里听熟的词直接硬塞进去，完全无视上下文的反义或形象提示。",
        "死磕第一空坑：第一空常常四个词都勉强能通，真正的突破口往往藏在第二空或第三空！",
        "无视拆字组词坑：遇到近义实词（如“遏制”vs“扼制”、“扶植”vs“扶持”）不拆不同语素，胡乱靠感觉猜。",
      ],
      memoryHook: "先找指纹再看词，语境搭配色轻重；突破别死磕首空，拆字专比不同字！",
    },
    diagramSvg: svgQuad(
      "逻辑填空四维卡尺 · 告别玄学语感",
      "精准锁定",
      ["① 语境解释呼应", "破折号/冒号/形象比喻锚点"],
      ["② 搭配对象匹配", "主谓宾固定搭档 · 人/物区分"],
      ["③ 感情色彩一致", "褒义 / 中性 / 贬义绝不串台"],
      ["④ 轻重与拆字法", "划掉相同字，专比不同语素"],
      "提速铁律：哪空提示最明显就先破哪空，切忌死磕第一空"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "逻辑填空底层逻辑课：告别玄学语感，找准文段提示指纹",
        platformNote: "B站公开课 · 语境对应实战天花板",
        url: bili("花生十三 逻辑填空 语境"),
      },
      {
        teacher: "郭熙",
        title: "逻辑填空四维辨析法与高频实词成语拆分精讲",
        platformNote: "B站公开课 · 系统方法论",
        url: bili("郭熙 逻辑填空 四维辨析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/安徽/浙江等逻辑填空对应关系与词义辨析原题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东逻辑填空高频实词与政务成语精解",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  // ======================== TIER 2 · 旋臂骨干亮星 (5颗) ========================
  {
    id: "yy-04",
    name: "意图判断隐性对策与不过度推断",
    shortName: "意图判断",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.3,
    armTwist: 0.18,
    elevation: 0.42,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "意图判断",
      "意在说明",
      "意在强调",
      "想表达",
      "隐性对策",
      "过度推断",
      "对策",
      "呼吁",
      "随手拍",
      "西方中心主义",
      "关键矿产清单",
    ],
    linkedQuestionIds: ["xc-yy-02"],
    tldr: "意图判断不是让你脑补编故事！有明确对策直接选，只有负面问题且无对策才选紧扣原因的合理对策，其余老实选主旨。",
    plainGuide: {
      intuition:
        "无数考生做“意在说明/强调”题时总爱自我加戏：“文段说汽车尾气污染，作者意图肯定是要大力发展核聚变飞船！”停！国考早就不考“瞎脑补”了。意图判断本质是【主旨理解的微延伸】：只有当文段光喊痛、没开药方时，才允许选贴着病因开的药方。",
      trigger5s:
        "看到提问“这段文字意在说明 / 意在强调 / 主要想表达”→ 3 秒走三步决策漏斗：①文段已给对策→直接同义替换；②文段只有负面问题/痛点→优先找紧扣病因的精准对策；③客观科普/正向现象→老实选主旨，绝不过度引申！",
      steps: [
        "情形一【文段已有对策】：比如出现“必须/唯有/应当”，作者已经把药方写出来了，直接选原对策的同义替换，千万别再瞎引申！",
        "情形二【文段只提问题/危害】：没有给对策时，先找“针对问题根源”的合理对策项；若选项里的对策太空泛（假大空）或跑偏无中生有，退回来选“客观概括问题本身”！",
        "情形三【纯科普/正面成就】：比如介绍某种海洋固氮菌或某项创新经验，没有负面问题，直接选主旨概括，凡强行加“应该/必须呼吁”的反而是过度推断坑！",
        "辨别“真对策 vs 假对策”：真对策必须有针对性（打中材料里的具体病因），假对策往往是大水漫灌的“加强监管、完善法律、提高意识”。",
      ],
      pitfalls: [
        "逢意图必选“应该/必须”坑：面对一篇纯科普文段，硬选带“应当加大研究力度”的过度脑补项！",
        "万能空话对策坑：文段病因明明是“技术标准不统一”，选项给个“政府应高度重视并出台政策”——太过宽泛无针对性。",
        "忽略主旨直接跳步坑：文段重点本来是呼吁 A，选项借机偷换主题呼吁 B。",
      ],
      memoryHook: "有策直选不加戏，无策遇病找对因；科普正向守主旨，拒绝脑补假大空！",
    },
    diagramSvg: svgFunnel3(
      "意图判断防过度推断 · 三层黄金决策漏斗",
      ["① 查文段是否自带对策", "有“必须/唯有/应” → 直接同义替换"],
      ["② 若无对策，查是否只讲痛点问题", "有明确病因 → 选精准对症下药项"],
      ["③ 纯科普/正面现象/无靠谱对策", "坚决退回选主旨，零脑补"],
      "避坑警示：警惕“应加大重视/亟需立法”等脱离病因的万能假大空选项"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "意图判断题彻底不纠结：什么时候选对策、什么时候选问题",
        platformNote: "B站公开课 · 彻底治好过度推断",
        url: bili("郭熙 意图判断 过度推断 对策"),
      },
      {
        teacher: "阿里木江",
        title: "言语意图判断“有策选策、无策看病”真题精练",
        platformNote: "B站公开课 · 区分真假对策",
        url: bili("阿里木江 意图判断 对策"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/安徽/浙江全套意图判断真题（含科普与对策双类型）",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东言语“随手拍”与“以文化人”意图判断真题精解",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-05",
    name: "高频成语感情色彩与语义轻重",
    shortName: "成语色彩轻重",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.35,
    armTwist: -0.18,
    elevation: -0.46,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "成语",
      "成语填空",
      "感情色彩",
      "语义轻重",
      "贬义",
      "褒义",
      "程度",
      "堤溃蚁孔，气泄针芒",
      "望文生义",
    ],
    linkedQuestionIds: ["xc-yy-03"],
    tldr: "高频成语翻车 80% 栽在三处：褒贬颠倒（如“趋之若鹜”是贬义）、轻重失衡（小错用了“罪大恶极”）、望文生义！",
    plainGuide: {
      intuition:
        "给文章选成语就像挑穿搭：参加婚礼不能穿黑西装配白花（感情色彩错），只是手指擦破皮不能喊“病入膏肓”（语义过重）。而且很多成语长得一脸正派其实藏着毒刺（如“首当其冲”“处心积虑”“推波助澜”），必须建立专属错词本一眼排雷！",
      trigger5s:
        "成语填空二选一时，3 秒过三筛：①文段夸还是骂？（贬义词绝不进正面语境）；②问题多大？（轻重与语境“轻微/严重/致命”严格对齐）；③有没有经典望文生义坑（如“万人空巷”“差强人意”“不刊之论”）？",
      steps: [
        "【高频贬义/消极预警词】：趋之若鹜（争抢坏事物）、推波助澜（助长坏风气）、始作俑者（坏事首创者）、处心积虑（费尽心机干坏事）、罄竹难书、如履薄冰（侧重极度谨慎而非危险本身）。",
        "【高频望文生义反杀词】：差强人意（大体还算满意，褒/中，不是不满意！）、万人空巷（家家户户走出门欢迎，极其热闹，不是冷清！）、不刊之论（不可删改的精辟言论，褒义！）、首当其冲（最先受到攻击或遭遇灾难，不是冲锋在前！）。",
        "【语义轻重刻度尺】：看语境修饰词（如“略有/稍显”配轻词，“容错率极低/埋下公共安全隐患”配重词，如“饮鸩止渴”“南辕北辙”）。",
        "【词义侧重防重复】：检查成语本身是否已包含横线前后某个词的意思（例如已有“显得”就不配“相形见绌”里“相比之下”，已有“不断”就不配“屡见不鲜”造成语义赘余）。",
      ],
      pitfalls: [
        "“差强人意”当贬义用坑：看到“差”字以为“很差、让人不满意”，其实“差”是稍微、大体之意。",
        "“首当其冲”当褒义用坑：误把“首当其冲”当成“一马当先、带头冲锋”，其实它是“第一个挨打受冲击”。",
        "语义重复赘余坑：前面刚写“让人感到”，横线还填“令人发指”；前面已有“非常”，横线还填“蔚为壮观”导致叠床架屋。",
      ],
      memoryHook: "先分褒贬再秤重，望文生义黑名单；差强尚可空巷热，首当其冲最先挨！",
    },
    diagramSvg: svgSpectrum(
      "高频成语感情色彩与语义轻重光谱排雷尺",
      "褒义 / 轻度",
      "中性 / 适中",
      "贬义 / 重度",
      ["差强人意 · 不刊之论", "循序渐进 · 按部就班", "趋之若鹜 · 饮鸩止渴"],
      ["微瑕 · 略有不足", "掣肘 · 捉襟见肘", "釜底抽薪 · 病入膏肓"],
      "避坑清单：万人空巷=极热闹 · 首当其冲=最先遭殃 · 不孚众望=辜负期望"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "考公高频 300 成语精准辨析：感情色彩+轻重+望文生义",
        platformNote: "B站公开课 · 考前必刷成语集",
        url: bili("花生十三 高频成语 逻辑填空"),
      },
      {
        teacher: "阿里木江",
        title: "逻辑填空易错成语黑名单：一次彻底记牢褒贬与侧重",
        platformNote: "B站公开课 · 真题成语归类",
        url: bili("阿里木江 逻辑填空 成语 感情色彩"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考副省级“堤溃蚁孔，气泄针芒”等成语感情色彩真题精解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测高频易混成语四维对比与望文生义词典",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-06",
    name: "搭配对象与固定政务搭档",
    shortName: "固定搭配",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.4,
    armTwist: 0.14,
    elevation: 0.24,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "搭配对象",
      "固定搭配",
      "实词填空",
      "词的辨析",
      "主谓搭配",
      "动宾搭配",
      "政务",
      "一刀切",
      "敷衍塞责",
    ],
    linkedQuestionIds: ["xc-yy-01"],
    tldr: "抓紧横线左右“主语是谁、宾语是谁”：人还是物、抽象还是具体、政务固定动宾组合，不搭边的一秒淘汰。",
    plainGuide: {
      intuition:
        "实词就像插座和插头：国标两孔插不进美标三孔。“遏制”专配“势头/蔓延”，“防范”专配“风险/隐患”，“弘扬”配“精神/文化”，“激发”配“活力/动能”。而且党政公文和《人民日报》评论员文章有极强的固定搭配基因，摸清了直接秒选！",
      trigger5s:
        "遇到实词辨析纠结，立刻提取横线前后的【主干动宾 / 主谓结构】（把中间定语状语全砍掉！），直接裸读“动词 + 宾语”看违不违和，再验“人/物、具体/抽象”适配度！",
      steps: [
        "【砍枝留干法】：把横线前后冗长的修饰定语删光，只留“主语 + ___ + 宾语”，例如“___（高科技的）较量”瞬间暴露动宾核心。",
        "【区分人/物与具体/抽象】：如“休戚相关”多用于人/集体之间，“息息相关”人/物皆可；“开拓”配市场/视野（抽象），“开垦”配荒地（具体）；“扶植”配新生势力/产业，“扶持”配弱小群体。",
        "【背牢高频政务黄金搭档】：筑牢（防线/根基）、厚植（优势/沃土）、涵养（生态/正气）、破除（壁垒/障碍）、释放（潜能/红利）、赋能（产业/治理）、兜牢（底线）。",
        "【兼顾多空并列搭配】：若一个动词后接多个并列宾语（如“___了流程与成本”），所选动词必须能同时管住后面每一个宾语（如“优化流程”可、“优化成本”怪，选“压缩/精简”才匹配）。",
      ],
      pitfalls: [
        "被长定语遮眼坑：横线和真正宾语之间隔了 20 个字定语，考生只看了紧挨横线的词，没找到真正搭配的中心宾语！",
        "只顾前宾语不管后宾语坑：遇到“___风险和挑战”，选了只能配“风险”不能配“挑战”的词（应对风险和挑战才全覆盖）。",
        "口语习惯干扰坑：平时口语乱用“改善水平”“提高环境”，规范政务表达必须是“提高水平”“改善环境”。",
      ],
      memoryHook: "砍掉定语留主干，动宾裸读验违和；具体抽象分人物，政务高频记搭档！",
    },
    diagramSvg: svgGrid6(
      "逻辑填空 · 高频政务黄金动宾搭档速查卡",
      [
        ["筑牢 / 兜牢", "防线 · 根基 · 民生底线"],
        ["厚植 / 涵养", "发展沃土 · 政治生态"],
        ["破除 / 畅通", "体制壁垒 · 经济循环"],
        ["激发 / 释放", "内生动力 · 改革红利"],
        ["遏制 / 防范", "蔓延势头 · 重大风险"],
        ["赋能 / 撬动", "产业转型 · 社会资本"],
      ],
      "砍枝留干术：删光中间长定语，直接裸读“主语 + 横线 + 核心宾语”"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "逻辑填空高频实词与人民日报政务固定搭配汇总课",
        platformNote: "B站公开课 · 动宾主干提纯法",
        url: bili("郭熙 逻辑填空 搭配对象 实词"),
      },
      {
        teacher: "刘文超",
        title: "行测言语实词辨析：如何用搭配对象秒杀二选一",
        platformNote: "B站公开课 · 经典政务词组",
        url: bili("刘文超 逻辑填空 固定搭配"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考/安徽逻辑填空“搭配对象”标注真题全集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东行测言语实词微语境与政务搭配真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-07",
    name: "语句排序首句特征与捆绑链",
    shortName: "语句排序",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.45,
    armTwist: -0.21,
    elevation: -0.51,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "语句排序",
      "确定首句",
      "首句特征",
      "确定捆绑",
      "确定顺序",
      "确定尾句",
      "排序",
      "捆绑",
      "重新排列",
    ],
    linkedQuestionIds: ["xc-yy-04"],
    tldr: "绝对不要自己从头排 6 个句子！直接从选项倒推：先抓首句排除法砍掉一半，再用“指代/关联/顶针”铁链捆绑秒杀。",
    plainGuide: {
      intuition:
        "语句排序是给 6 块拼图排序，自己硬拼 6!=720 种会拼到怀疑人生！但 ABCD 选项已经帮你把 720 种筛成了 4 种，通常首句只有 2 个候选。你只要当裁判：先判谁不能当排头兵，再找两块咬合死死的拼图（捆绑链），30 秒稳拿满分！",
      trigger5s:
        "看见①②③④⑤⑥语句排序，严禁先通读所有句子！第一步直接扫 ABCD 四个选项的首句序号，只对比那 2~3 个候选首句，瞬间砍掉 2 个错误选项！",
      steps: [
        "【首句排雷黑名单】（绝不能做首句）：①孤立指代词开头（这/这种/其/这些/它）；②关联词后半段（但/然而/因此/同时/而且/也）；③补充/总结/具体举例句。",
        "【首句高光白名单】（天生首句料）：下定义（……是指……）、大背景引入（近年来/随着……）、总括提观点、援引名言。",
        "【四大铁血捆绑链】：①指代词捆绑（找到“这种条件/这两大主张”前必须紧接被指代对象）；②关联词配套（虽然…但是…、不仅…而且…）；③重复词/顶针捆绑（上一句尾词=下一句首词）；④时间/空间/逻辑顺序（早期→如今、提出→分析→解决）。",
        "【尾句兜底验算】：出现“因此/总之/唯有……才能……”的对策总结句往往坐镇最末位，用来做最后一次交叉验证！",
      ],
      pitfalls: [
        "闷头手排不看选项坑：自己辛苦排出个顺序，结果四个选项里压根没有，白白浪费 90 秒！",
        "忽略局部指代跨越坑：以为只要前面提到过那个词就行，其实“这/这种”通常紧贴着它的【前一句】。",
        "把“但是”强行按在首句坑：偶尔极少数文学段落有例外，但在国省考排序题里，无前提的“但是/但这种”几乎 100% 不做首句。",
      ],
      memoryHook: "先看选项比首句，代词反词砍排头；指代关联顶针捆，尾句对策来收口！",
    },
    diagramSvg: svgChainTrack(
      "语句排序 · 首句排除 + 铁血捆绑 30 秒流水线",
      ["① 扫选项首句", "② 排雷黑名单", "③ 锁铁血捆绑", "④ 验尾句收网"],
      ["只看2~3个候选", "砍代词/但/因此", "指代·关联·顶针", "对策总结坐镇尾"],
      2,
      "严禁自己盲排！从 ABCD 选项倒推校验",
      "核心捆绑：找“这种/它们/因此”→ 立刻回搜指代源或原因句并死锁相邻"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "语句排序满分 SOP：首句特征+指代捆绑+尾句验证真题实操",
        platformNote: "B站公开课 · 排序题提速利器",
        url: bili("郭熙 语句排序 首句 捆绑"),
      },
      {
        teacher: "花生十三",
        title: "语句排序 30 秒快解：如何找最致命的唯一捆绑链",
        platformNote: "B站公开课 · 高分冲刺技巧",
        url: bili("花生十三 语句排序 捆绑"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/安徽/浙江 5 套完整语句排序真题（含首句与捆绑标注）",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东语句排序“两大主张”指代捆绑真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-08",
    name: "细节判断六大无中生有陷阱",
    shortName: "细节判断",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.5,
    armTwist: 0.2,
    elevation: 0.48,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "细节判断",
      "细节判断题",
      "选非:没有提及",
      "下列说法正确",
      "下列说法不正确",
      "与文段相符",
      "无中生有",
      "偷换概念",
      "绝对化",
    ],
    tldr: "细节判断就是“文字大家来找茬”：先扫选项敏感雷词（唯一/最/已/导致），再带着定位词回原文精准对表！",
    plainGuide: {
      intuition:
        "细节题最怕先通读全文再看选项，读完选项全忘了又得重读一遍！高手的做法是倒过来当“质检员”：先瞄一眼提问（选是还是选非），再扫四个选项里谁带着【命题人最爱的造假标配词】（唯一、必然、最、已经、大于），先核查它，往往第一刀就中！",
      trigger5s:
        "看到“下列说法与文段相符 / 不符 / 未提及的是”→ 1 秒圈出【相符还是不符】防看反！随后优先核查带【绝对词、比较词、时态词、因果词】的高危选项！",
      steps: [
        "【查雷一·无中生有】：原文压根没提过的概念、原因或结论，哪怕听着特别像生活常识也判错！",
        "【查雷二·偷换概念与范围】：把“部分”偷换成“全部”，把“A 的特征”嫁接到“B 的头上”，把“可能”改成“必然”。",
        "【查雷三·偷换时态】：把“将要/正在/有望”（未然/进行时）偷换成“已经/完成了”（已然时），最隐蔽！",
        "【查雷四·强加因果/倒置因果】：原文两件事只是先后或并列发生，选项硬用“导致/因为/使得”强行拉郎配；或者把 A 导致 B 改成 B 导致 A。",
        "【查雷五·偷换逻辑与绝对化】：把“重要条件之一”偷换成“唯一/最主要/只要……就……”，选是题见温和词（可能/往往/有助于）优先验，选非题见绝对词优先验！",
        "【查雷六·偷换数量与比较】：把“更高”写成“最高”，把“远大于”写成“接近”或反向比较。",
      ],
      pitfalls: [
        "选是/选非看反坑：全卷最冤枉的丢分——明明找出了 3 个对的 1 个错的，结果题目问的是“相符”却选了那个错的！",
        "用自身专业知识脑补坑：原文没写某物理原理，你觉得科学上是对的就选了——细节题只认原文，不认课外常识！",
        "漏看选项后半截坑：前半句完全照抄原文，陷阱全藏在最后 4 个字（如把“减少”悄悄改成“增加”）。",
      ],
      memoryHook: "先圈选是或选非，高危雷词优先核；无中偷换时态因，绝对比较全查清！",
    },
    diagramSvg: svgGrid6(
      "细节判断 · 命题人六大造假高频陷阱雷达",
      [
        ["① 无中生有", "原文未提及 · 切忌常识脑补"],
        ["② 偷换概念", "张冠李戴 · 扩大缩小范围"],
        ["③ 偷换时态", "将要/正在 ↔ 已经/完成"],
        ["④ 强加/倒置因果", "并列硬变导致 · 因果互换"],
        ["⑤ 绝对化表达", "可能/之一 ↔ 唯一/必然/最"],
        ["⑥ 错乱比较", "无中比较 · 高低方向颠倒"],
      ],
      "提速秘诀：选是题优先验温和表述，选非题优先验绝对词与比较词"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "细节判断题提速秘籍：六大命题陷阱与高危词秒检法",
        platformNote: "B站公开课 · 告别反复回读浪费时间",
        url: bili("郭熙 细节判断 陷阱"),
      },
      {
        teacher: "阿里木江",
        title: "行测细节判断“先选后文”精准定位真题带练",
        platformNote: "B站公开课 · 选非题排雷演练",
        url: bili("阿里木江 细节判断 选非"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国考/安徽“早期宇宙星系”“同位素定年”“月球氦-3”细节判断全套真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "细节判断六大陷阱经典误项拆解库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  // ======================== TIER 3 · 细分专题行星体 (6颗) ========================
  {
    id: "yy-09",
    name: "并列结构全面概括法",
    shortName: "并列概括",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.56,
    armTwist: -0.26,
    elevation: -0.6,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "并列",
      "全面概括",
      "同时",
      "此外",
      "一方面",
      "另一方面",
      "分号",
      "片面",
      "多个方面",
    ],
    tldr: "文段如果用“此外/同时/分号”平起平坐讲了几件事，答案必须把它们全部打包概括，只提其中之一的片面项全砍！",
    plainGuide: {
      intuition:
        "假设妈妈交代你去超市：“顺便买点苹果，此外买两斤香蕉，另外再拿一串葡萄。”你要是回家汇报说“妈要我买苹果”，肯定挨骂——正确概括是“买水果”！并列文段里每个分句地位相等，谁也不能代表全队，必须提炼出共同上位词或双面并举。",
      trigger5s:
        "看见文段布满并列信号：【分号；】【此外 / 另外 / 同时 / 除此之外】【一方面……另一方面……】【相同句式排比】→ 立刻警觉：这是并列文段，提防片面干扰项！",
      steps: [
        "【标出全部并列分块】：把文段切分成“块 A + 块 B（+ 块 C）”，检查彼此是不是平等并列而非转折/总分关系。",
        "【方法一·求同提炼上位词】：若各块都是同一主题的不同方面（如讲历史渊源、工艺特色、审美价值），选能把所有块全包进去的上位概括词（如“多维文化价值/多重特征”）。",
        "【方法二·双面相加全覆盖】：若只有两块且并无明显统称（如“既要注重技术赋能，也要守住人文温度”），正确答案必须同时包含 A 和 B（常用“和、及、与、双重、两方面”等词）。",
        "【果断淘汰片面项】：选项里写得极其动听、字字来自原文，但只覆盖了第一块没提第二块——这是并列题头号钓鱼选项，直接删！",
      ],
      pitfalls: [
        "把“总分里的分并列”错当“全文并列”坑：如果首句已经有总括句，后面分号并列只是解释首句，直接看总句即可，别瞎归纳！",
        "偏心最后一块坑：习惯性以为最后一句话最重要，结果最后一句只是并列第三点，选了它正好中片面雷。",
        "过度拔高脱离主题坑：打包概括要紧扣各块共同主题词，不能为了全面把“苹果香蕉”拔高成“宇宙万物”。",
      ],
      memoryHook: "分号此外加同时，平起平坐无主次；片面项儿全淘汰，提取共性双打包！",
    },
    diagramSvg: svgMerge3(
      "并列结构全面概括 · 剔除片面项模型",
      ["并列分块 A（如：历史渊源）", "此外 / 分号 ； 并列分块 B", "同时 / 另一方面 · 分块 C"],
      "唯一正确出口",
      "全面打包概括",
      "提炼上位词 或 A+B 全覆盖",
      "头号干扰陷阱：只说 A、只说 B 或只说 C 的片面表述一律淘汰"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "并列文段防片面专项：如何 10 秒识别真假并列与提炼共性",
        platformNote: "B站公开课 · 突破片面项魔咒",
        url: bili("郭熙 言语 并列结构 全面概括"),
      },
      {
        teacher: "花生十三",
        title: "片段阅读并列结构与选项“全面度”比较技巧",
        platformNote: "B站公开课 · 实战排除法",
        url: bili("花生十三 言语 并列结构"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国省考中心理解中典型“分号/同时/一方面另一方面”并列真题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "并列结构片面项排查与上位词提炼方法论笔记",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-10",
    name: "反面论证与举例援引略读术",
    shortName: "反面与举例略读",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.6,
    armTwist: 0.29,
    elevation: 0.64,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "反面论证",
      "举例子",
      "分述句特征",
      "否则",
      "如果不",
      "一旦",
      "比如",
      "例如",
      "以……为例",
      "略读",
      "如果一味",
    ],
    tldr: "“比如/例如/正如”后面是用来捧哏的例子，直接略读且答案绝不选例子本身；“否则/如果不”后面是吓唬你的，反着推回正面做法就是主旨！",
    plainGuide: {
      intuition:
        "文章里两种句子最占字数却最容易骗人：①【举例/援引/数据】好比演讲时的 PPT 配图，图再好看也是为了证明前面那句核心论点，绝不是演讲主题！②【反面论证】好比妈妈说“如果你不穿秋裤，明天就会冻感冒”，她真正想表达的永远是正面动作——“必须穿秋裤”！",
      trigger5s:
        "眼睛扫到【比如、例如、以……为例、数据显示、正如……】直接开启 2 倍速略读，回头锁它前面那句观点；扫到【如果不、否则、倘若一味……就会……】立刻把反面假设【取反】得到正面核心观点！",
      steps: [
        "【举例略读法】：看到“比如/例如/以某地为例”，立刻用括号把它整体括起来当透明！答案里如果专门大谈这个具体例子（如“江苏智慧重卡如何运行”），100% 是非重点干扰项。",
        "【反面论证两情形】：①前面已有正面观点+“否则/如果不+坏结果”→反面论证纯属加强语气，略读直接选前句；②文段直接开篇抛反面假设（如“如果一味沉湎于琐碎事务……就会陷入事务主义”）→把前提取反（“不能沉湎琐碎，要有大局观和政治远见”）就是主旨！",
        "【背景/原因/数据同步略读】：年份数据列举、专业术语详细科普解释，只要不是科普类主旨句，统统降权略读，把脑力留给观点句！",
        "【特例核查】：如果整篇文段 80% 都在介绍一个具体事物（没有先抛抽象大观点），那它就不是“例子”而是文段的唯一主角，不能误删！",
      ],
      pitfalls: [
        "被生动例子吸魂坑：因为例子里的具体名词（如“杭州亚运会”“只此青绿”）特别有画面感，误把例子当成全文中心！",
        "反面论证直选坏结果坑：文段说“如果不重视基础研究，就会受制于人”，错选“忽视基础研究会导致严重后果”，漏掉作者真正呼吁的正面做法“应重视基础研究”。",
        "把唯一主角错当例子坑：全篇都在科普“冻胀丘”，没有上位总论点，不能把“冻胀丘”当成例子略掉。",
      ],
      memoryHook: "比如例如是捧哏，选项出现直接砍；否则如果吓唬你，反推正面即答案！",
    },
    diagramSvg: svgSliceFlow(
      "反面论证取反 & 举例援引略读提速引擎",
      "比如 / 例如 / 数据",
      "例子纯捧哏 · 略读不选",
      "取反 / 回溯",
      "正面观点 / 论点",
      "例子前句 或 反面假设取反",
      "公式：若“如果不 A，就会惨 B” → 核心主旨 = “必须做到 A”"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "行测言语略读术：反面论证取反与非重点分述句一刀切",
        platformNote: "B站公开课 · 阅读速度直接翻倍",
        url: bili("郭熙 反面论证 举例子 略读"),
      },
      {
        teacher: "刘文超",
        title: "分述句五大非重点特征（举例/数据/原因/反面/背景）秒排法",
        platformNote: "B站公开课 · 精准定位非重点干扰项",
        url: bili("刘文超 言语 分述句 略读"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考“如果一味沉湎于琐碎日常事务”与江苏“举例子”分述句真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "反面论证与举例援引高频错题归类集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-11",
    name: "指代词就近锚定与话题一致",
    shortName: "指代锚定",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.65,
    armTwist: -0.15,
    elevation: -0.36,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "指代",
      "指代词",
      "就近原则",
      "话题一致",
      "这种",
      "这一过程",
      "这两大",
      "它们",
      "但这种",
      "由此可见",
      "在这个意义上",
    ],
    linkedQuestionIds: ["xc-yy-04"],
    tldr: "“这/这种/其/它们”就是文章里的超链接！顺着指代词往前贴身找最近匹配的先行词，排序、填空、理解三题通杀。",
    plainGuide: {
      intuition:
        "文章里的“这、这种、此、其、它们”就像代码里的指针变量，本身没有含义，全靠指向前面刚刚声明过的对象！在语句排序里，它能把两句话焊死在一起；在中心理解里，“这说明/这意味着”还能帮你一秒定位宏观总结句！",
      trigger5s:
        "一旦在句子里捕到【这、此、其、该、它们、这种、这两者、这一过程】→ 立刻向【前一句】精准回溯匹配“单复数 + 属性（人/物/过程/问题）”，死锁指代对象！",
      steps: [
        "【就近锚定原则】：指代词优先指向它紧邻的前半句或前一句中的核心名词/整件事，绝不轻易跨三四句话乱认亲。",
        "【单复数与数量锁定】：看到“这两大主张/它们/这些离子”，前一句必须明确出现【两个并列概念】或【复数名词】，数量不符直接拆散！",
        "【宏观指代抓主旨】：若尾句出现“由此可见 / 这一过程 / 在这个意义上 / 这说明……”，这个“这”打包指代前面整段话，其后紧跟的就是全文总结论！",
        "【话题一致连贯检验】：相邻两句若无指代词，也要核对主语或核心宾语是否保持同一话题链（前句尾话题 = 后句首话题），话题突变必有插句！",
      ],
      pitfalls: [
        "单复数粗心忽略坑：前句只说了单数概念“一种算法”，后句冒出“这两大机制”，明显配不上却强行捆绑！",
        "漏看宏观指代总结坑：没看出“在这个意义上，科学民主的程序文本是……”是对前文全部内容的终极升华。",
        "混淆“此”与“彼”坑：前文同时出现甲乙两对象，“前者/后者”“此/彼”指代方向一错全盘皆输。",
      ],
      memoryHook: "代词指针向前找，就近贴身不乱跑；数量属性严对齐，宏观之“这”锁总纲！",
    },
    diagramSvg: svgChainTrack(
      "指代词超链接回溯与话题一致锁链",
      ["前句：两主张", "单复数校验", "后句：这两大", "话题无缝衔接"],
      ["抛出先行词源", "数量/属性匹配", "指针死锁前句", "排序填空通杀"],
      2,
      "回溯方向：永远紧盯前一句核心对象（就近原则）",
      "进阶妙用：尾句“这说明 / 在这个意义上”= 宏观打包前文，直指主旨！"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "言语通用核武器：指代词就近锚定+话题一致秒杀三类题",
        platformNote: "B站公开课 · 贯通排序/填空/理解",
        url: bili("郭熙 指代词 话题一致 言语"),
      },
      {
        teacher: "花生十三",
        title: "话题一致与指代捆绑：言语语句表达 100% 正确率秘籍",
        platformNote: "B站公开课 · 极速破局语句表达",
        url: bili("花生十三 话题一致 指代词"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考“在这种条件下”“这些离子”等典型指代词排序与理解真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东“这两大主张”复数指代捆绑真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-12",
    name: "下文推断尾句落脚点秒杀",
    shortName: "接语选择",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.69,
    armTwist: 0.31,
    elevation: 0.72,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "接语选择",
      "接语选择题",
      "下文推断",
      "接下来最可能",
      "尾句",
      "落脚点",
      "未来人",
      "远方的陌生人",
      "冻胀丘",
      "帕金森",
    ],
    tldr: "接语选择专盯文段最后一句话！前文讲烂的已经过篇了不选，尾句刚抛出的“新概念/新问题/新转折”才是下集预告。",
    plainGuide: {
      intuition:
        "接语选择题就像追连续剧：这集结尾最后 5 秒突然蹦出一个黑衣新角色，或者主角刚喊出“但更大的危机还在后面”，那下一集开场必然紧接着拍这个新坑！前面 40 分钟已经演完的剧情，下一集绝不会倒带重演。",
      trigger5s:
        "看见“作者接下来最可能讲述的是”→ 直接空降最后 1~2 句话，划出【尾句核心落脚名词】和【尾句提出的新话题/新问题】，同时秒杀所有“前文已详述”的旧话题选项！",
      steps: [
        "【直奔尾句抓落脚点】：重点研读最后 1~2 句，找出最新登场的名词或最后落脚的方向（如尾句刚引入“传统伦理学无法回应‘未来人’伦理困境”→下文必然探讨如何构建面向未来的新伦理学）。",
        "【三类必砍干扰项】：①【本文已论述项】（刚才已经详细展开过的，下文不重复炒冷饭）；②【无中生有跳跃项】（尾句压根没铺垫过的突兀新名词）；③【强行跳过中间环节项】（刚提出一个新概念，下文通常先解释它是什么/有何特征，不会直接跳去讲怎么治理它）。",
        "【按尾句类型精准预测】：尾句抛新概念→下文阐释内涵/机制；尾句提痛点/困境→下文给解决对策；尾句提 A 与 B 并重点落向 B→下文顺着 B 展开。",
        "【防尾句只是例子】：极少数文段尾句是对前句的顺带举例，此时要看倒数第二句的观点落脚点，保持整体行文连贯！",
      ],
      pitfalls: [
        "选成“主旨概括项”坑：很多考生习惯性把全文中心句当答案，忘了题目问的是“接下来讲什么”而不是“这段讲了什么”！",
        "忽略尾句最后半句转折坑：尾句前半段还在夸 A，逗号后面一句“但如何破解 B 才是关键”——落脚点已瞬间切换至 B！",
        "错选前文已经讲透的信息坑：前文已经把某病的致病机制讲了三句，选项又出“该病的致病原理”，典型倒带陷阱。",
      ],
      memoryHook: "空降尾句找新坑，前文已讲绝不重；新词先解问给策，莫把主旨当续集！",
    },
    diagramSvg: svgChainTrack(
      "接语选择（下文推断）· 尾句落脚点无缝接龙",
      ["前文铺垫", "尾句转折/新词", "锁定落脚点", "下集开场内容"],
      ["已讲透·坚决不选", "最新抛出核心词", "新概念/新问题", "解释它 / 解决它"],
      2,
      "黄金铁律：尾句尾部话题 = 下文首句核心话题",
      "三秒排雷：砍掉“前文已详述项” + “全文主旨项” + “无铺垫跳跃项”"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "接语选择题 15 秒满分法：尾句落脚点与三大必杀干扰项",
        platformNote: "B站公开课 · 最容易拿满分的题型",
        url: bili("郭熙 接语选择 下文推断"),
      },
      {
        teacher: "阿里木江",
        title: "下文推断真题带刷：新概念、新问题、对比落脚如何接龙",
        platformNote: "B站公开课 · 真题实例演练",
        url: bili("阿里木江 接语选择 尾句"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考副省/地市 4 道最新接语选择真题（帕金森/未来人/过紧日子/冻胀丘）",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "接语选择题尾句类型分类与避坑指南",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-13",
    name: "语句填空居中承上启下术",
    shortName: "语句填空",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.74,
    armTwist: -0.3,
    elevation: -0.68,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "语句填空",
      "横线在开头",
      "横线在中间",
      "横线在结尾",
      "承上启下",
      "填入划横线部分最恰当",
      "迷你月亮",
      "古村落",
    ],
    tldr: "横线在哪，功能就定死了：在开头当总起帽，在结尾当总结锁，在中间当双向桥——一手接上文，一手引下文！",
    plainGuide: {
      intuition:
        "语句填空就像修一座断掉的桥：如果断口在桥头（开头），你需要补一个总领全篇的大牌坊；断口在桥尾（结尾），要补一个收拢全文的总结闸；断口在桥中央（居中），桥板左侧必须严丝合缝卡住上文话题，右侧必须稳稳牵出下文内容，只顾一头桥就塌了！",
      trigger5s:
        "拿到语句填空先看【横线位置】（开头 / 中间 / 结尾），再检查横线紧邻前后有没有【指代词、关联词或分号标点】，3 秒锁定它该干的活！",
      steps: [
        "【横线在开头】：充当全文总领句/总观点！快速概括后文全部内容，选一个既能统领全文又紧贴后句第一词（如“迷你月亮”“古村落更新”）的总括句。",
        "【横线在中间】：严格执行【承上启下双校验】！所选句子既要顺承前句话题/指代（不突兀），又要为后句埋下伏笔/引出新词（确保后句的“这/因此/比如”有着落）。",
        "【横线在结尾】：充当总结句或对策句！紧盯横线前有没有“因此/可见/换言之”，若有则必须是前文逻辑的自然推导结论，不能节外生枝。",
        "【标点与句式暗线】：横线后是逗号还是句号？前后是否构成排比或反问？句式与主语一致度往往是二选一时的终极决胜手！",
      ],
      pitfalls: [
        "居中只顾上不顾下坑：选了一个顺承上文特别通顺的句子，但读到横线下一句发现话题彻底断层！",
        "开头选得太窄坑：横线在开头，只概括了后文第一句话，漏掉了后文第二、三句的核心内容。",
        "忽略横线后紧跟的指代词坑：横线后面写着“它们与地球一样……”，说明横线里必须精准落脚到复数名词对象！",
      ],
      memoryHook: "开头总起领全篇，结尾总结扣前文；居中搭桥顾两头，主语标点严咬合！",
    },
    diagramSvg: svgChainTrack(
      "语句填空 · 按位置定功能（开头 / 居中 / 结尾）",
      ["横线在开头", "横线在中间", "双侧话题校验", "横线在结尾"],
      ["总起全篇大帽", "左手承上·右启下", "核对指代与标点", "因果总结或对策"],
      1,
      "居中题决胜铁律：必须同时接住上文尾词 + 牵出下文首词",
      "高阶绝招：紧盯横线紧邻标点（逗号/句号/冒号）与下句指代词"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "语句填空满分攻略：居中承上启下与首尾定位真题精析",
        platformNote: "B站公开课 · 三位置分类秒杀",
        url: bili("郭熙 语句填空 承上启下"),
      },
      {
        teacher: "花生十三",
        title: "语句填空怎么做到零失误：话题锚定与句式对称术",
        platformNote: "B站公开课 · 真题高阶思路",
        url: bili("花生十三 语句填空"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考地市“迷你月亮”与 2025 江苏“古村落更新改造”语句填空真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "语句填空首中尾三类母题结构解析库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-14",
    name: "标题填入体裁风格匹配法",
    shortName: "标题填入",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.78,
    armTwist: 0.22,
    elevation: 0.46,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "标题填入",
      "标题填入题",
      "最适合做这段文字标题",
      "小切口",
      "上门经济",
      "水墨入诗画",
      "体裁",
      "醒目",
    ],
    tldr: "好标题必须“先准后美”：第一底线是精准涵盖中心主旨与主题词，第二加分项才是按体裁匹配风格（政务严正/科普吸睛）。",
    plainGuide: {
      intuition:
        "选标题就像给电影起片名：绝不能为了好听变成“标题党”（如电影讲环保，片名叫《宇宙无敌霸王龙》），所以【紧扣核心主旨+包含核心主题词】永远是第一铁律！在都准确的前提下，政务政论文配大气对仗标题，科普说明文配生动形象/设问标题！",
      trigger5s:
        "看见“最适合做这段文字标题的是”→ 先当成【中心理解题】划出核心主题词与中心观点，把偏题、片面、缺主题词的标题先斩光，再看文风契合度！",
      steps: [
        "【第一刀·锁主题词】：标题必须精准命中全文主角（如“上门经济”“智慧城市”“科学民主程序文本”），缺主角或把配角放进标题的直接删！",
        "【第二刀·扣中心主旨】：核对标题传达的感情态度和核心论点（是对策还是介绍？是夸还是反思？），拒绝“只提一半”或“夸大范围”。",
        "【第三刀·辨体裁配风格】：①【政论/评论类】偏爱干练精准、对仗有力、点明核心对策或价值（如“以小切口赋能智慧城市”）；②【科普/文化说明类】偏爱形象生动、巧用修辞或设问吸睛（如“水墨入诗画，人在画中游”）；③【新闻简讯类】紧盯导语（第一句话）高度凝练核心事件。",
        "【警惕“伪文艺标题党”】：一个选项辞藻极其华丽对仗工整，但跟文段重点对不上号——毫不留情踢出去，准确度永远大于文采！",
      ],
      pitfalls: [
        "被华丽辞藻忽悠坑：选了一个诗情画意却跑偏主题的“标题党”，放弃了朴素但直击主旨的正解。",
        "把例子词当标题坑：文段只是顺嘴举了“飞来峰”或“只此青绿”作例证，错选只围绕例子的狭窄标题！",
        "科普文选成死板官腔坑：两个选项内容都准，科普文却舍弃生动形象项而选干瘪生硬项。",
      ],
      memoryHook: "标题先准后再美，主题主旨是底线；政论干练科普活，莫被伪美标题骗！",
    },
    diagramSvg: svgFunnel3(
      "标题填入题 · “先准后美”三阶精准筛滤器",
      ["① 硬筛主题词", "缺失全文主角 / 误把例子当主角 → 直接砍"],
      ["② 严核中心主旨", "跑偏态度 / 片面以偏概全 → 直接砍"],
      ["③ 匹配体裁文风", "政论干练对仗 · 科普生动吸睛"],
      "防坑警钟：准确度永远排第一！绝不选跑题的“华丽标题党”"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "标题填入题防标题党攻略：体裁匹配+主旨核心双校验",
        platformNote: "B站公开课 · 真题高频对比",
        url: bili("郭熙 标题填入 体裁 言语"),
      },
      {
        teacher: "刘文超",
        title: "行测标题选择题满分技巧：新闻/科普/政论三类模板",
        platformNote: "B站公开课 · 极速辨别伪文艺项",
        url: bili("刘文超 标题填入 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/安徽“小切口”“水墨入诗画”“上门经济”等全部标题填入真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东政论体裁标题填入真题详解",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  // ======================== TIER 4 · 外环边疆细节微星 (5颗) ========================
  {
    id: "yy-15",
    name: "词句理解上下文同义替换",
    shortName: "词句理解",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.83,
    armTwist: -0.34,
    elevation: 0.78,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "词句理解",
      "加引号",
      "指的是",
      "同义替换",
      "含义",
      "空闲时间",
      "家常话",
      "小马拉大车",
      "比喻",
    ],
    tldr: "考某个带引号的词或短句是什么意思，千万别查词典按字面猜！答案 100% 藏在它前后两句话的解释和比喻还原里。",
    plainGuide: {
      intuition:
        "文章里给“空闲时间”“家常话”“小马拉大车”加上双引号，意思就是作者给它赋予了【特定语境义】！就像侦探破译暗号，密码本就在目标词左右两句话里——把文段里的形象比喻剥掉外衣、还原成直白大白话，就是标准答案。",
      trigger5s:
        "看到“文中画横线/加引号的‘XX’指的是”→ 1 秒精确定位该词所在句，紧扫其【前一句+本句+后一句】，抓破折号、冒号、也就是说、比如等解释标志！",
      steps: [
        "【定位三句黄金窗】：以目标词句为圆心，重点精读“前 1 句 + 所在句 + 后 1 句”，绝大多数解释就在紧邻位置。",
        "【标点与解释词秒抓】：看到冒号（：）、破折号（——）、“即”“换言之”“也就是说”“所谓”，后面往往直接甩出官方同义替换释义！",
        "【比喻外衣还原术】：若目标词是形象比喻（如“小马拉大车”“信息茧房”），必须穿透字面还原它的【本体现实含义】（绝不选只解释字面意思的选项）。",
        "【代入原句验通顺】：把你选出的选项意思塞回目标词原位置重读一遍，逻辑完全严丝合缝才算过关！",
      ],
      pitfalls: [
        "望字生义按字典选坑：脱离文段特定语境，直接选该词在现代汉语词典里的普通字面含义。",
        "把词义扩大成全文主旨坑：词句理解问的是“局部某词/某句含义”，选项若扯太远把全文意义都塞进去反而失准。",
        "漏看前后感情色彩坑：目标词在原文带讽刺双引号（反语），选项却按正面褒义解释。",
      ],
      memoryHook: "定位前后三句窗，标点解释紧盯防；剥掉比喻见本体，代入原句验流畅！",
    },
    diagramSvg: svgSliceFlow(
      "词句理解 · 黄金三句窗 + 比喻还原定位法",
      "前一句（铺垫/引出）",
      "寻找指代源与态度",
      "目标“词句”",
      "后一句（直接释义）",
      "破折号/冒号/即/本体还原",
      "终极检验：将选项含义直接代入原句替换“词句”，通顺且色彩一致即正解"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "词句理解题速杀：语境解释定位+比喻还原母题精析",
        platformNote: "B站公开课 · 轻松拿捏带引号词句",
        url: bili("郭熙 词句理解 言语"),
      },
      {
        teacher: "阿里木江",
        title: "行测言语词句理解就近原则与同义替换实战",
        platformNote: "B站公开课 · 避免望文生义",
        url: bili("阿里木江 词句理解"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 浙江“空闲时间”、国考“小马拉大车”等引号词句理解相关真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东“家常话”等特定语境词义理解真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-16",
    name: "主旨概括“主题词+高频词”锁定",
    shortName: "主题词锁定",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.87,
    armTwist: 0.35,
    elevation: -0.82,
    magnitude: 2,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "主题词",
      "高频词",
      "主旨概括",
      "中心理解",
      "液化",
      "砂涌",
      "二时",
      "核心话题",
      "偷换话题",
    ],
    tldr: "中心理解最快的秒杀绝招就是抓【主题词】：全文反复绕着它转的主角，正确答案里几乎必须露脸，缺主角的选项 3 秒淘汰！",
    plainGuide: {
      intuition:
        "如果一部电影演了 2 小时都在讲“砂土液化与砂涌”，结果简介写的是《论地震防灾的重要性》，虽然没错但主角丢了！国考省考中心理解题里，超过 60% 的干扰项都犯了“缺主题词”或“放大/偷换主题词”的毛病，先拿主题词扫一遍选项能瞬间清场！",
      trigger5s:
        "遇到专业科普文或较长中心理解，先圈出文段中【高频重复出现】且位于【主旨句核心主语/宾语】的 1~2 个名词（主题词），直接拿去扫 ABCD 选项！",
      steps: [
        "【两招锁定真主题词】：①看主旨句（总句/转折后/结论句）里谈论的核心对象；②看全文高频复现词（含它的指代词“它/这一现象”也算频次！）。",
        "【双主题词防漏杀】：如果文段主旨在讲 A 与 B 的关系（如“传统绘画与传统舞蹈的融合”“早期季节体系与农事周期的联系”），正确选项必须同时包含 A 和 B，只提一个直接淘汰！",
        "【防“大概念吞并”陷阱】：原文主角是具体的“数字技术融入智慧城市”，选项偷偷放大成“现代科技改变人类生活”——范围太大没点名主角，秒杀！",
        "【防“伪高频背景词”陷阱】：有些词在开头铺垫里重复两遍，但转折后主角换成了新对象，此时以【重点句里的主题词】为唯一老大！",
      ],
      pitfalls: [
        "只数出现次数不看主旨句坑：把背景铺垫里的配角当成主角，被命题人用高频背景词钓鱼。",
        "忽略同义替身主题词坑：原文叫“饱水松散砂土液化”，选项用严谨上位/同义表达指代，要认出是同一个主角而非机械数死字。",
        "双主题漏掉其一坑：文段强调“科技赋能传统农业”，错选只谈“科技创新”或只谈“传统农业”的单边项。",
      ],
      memoryHook: "先锁主旨核心词，双核关系缺一死；放大跑偏全秒杀，高频配角莫抢戏！",
    },
    diagramSvg: svgMerge3(
      "主题词 + 高频词 · 选项 5 秒清场雷达",
      ["主旨句核心主语 / 宾语", "全文高频复现（含代词）", "A 与 B 双向关系词组"],
      "主题词通行证",
      "精准锁定正解",
      "缺主角 / 扩范围 → 直接秒杀",
      "警惕伪高频：转折前反复出现的背景词是配角，主旨句对象才是老大"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "言语中心理解大杀器：主题词秒杀法与双主题词锁定",
        platformNote: "B站公开课 · 考场提速核心技",
        url: bili("花生十三 主题词 中心理解"),
      },
      {
        teacher: "郭熙",
        title: "如何一眼分清真主题词与高频背景干扰词",
        platformNote: "B站公开课 · 真题专项精练",
        url: bili("郭熙 主题词 高频词 言语"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考“砂涌/液化”、2025 安徽“二时与农事周期”主题词锁定真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "中心理解主题词与双主题词错题拆解手册",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "yy-17",
    name: "逻辑填空反向并列与递进呼应",
    shortName: "反向与递进呼应",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.91,
    armTwist: -0.2,
    elevation: 0.56,
    magnitude: 2,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "反向并列",
      "递进",
      "不是……而是",
      "既不能……也不能",
      "既不能",
      "甚至",
      "更是",
      "进而",
      "反义",
      "顿号",
      "对应关系",
      "前后呼应",
    ],
    linkedQuestionIds: ["xc-yy-01"],
    tldr: "遇到“不是……而是……”直接找反义词，“甚至/更”后面必须填语义更重、更进一层的词，结构直接把答案拍你脸上！",
    plainGuide: {
      intuition:
        "逻辑填空里最爽的送分结构就是关联对称！看到“不是 A，而是 B”就像天平两端挂着一黑一白（必须意思相反或相对）；看到“不仅 A，甚至/更 B”就像上楼梯（B 必须比 A 程度更深一步，平级或倒退直接判死刑）！",
      trigger5s:
        "扫到【不是……而是…… / 并非……却…… / 与其……不如……】立刻触发【反义配对】；扫到【顿号、/ 和 / 既不能……也不能……】触发【近义/两极并列】；扫到【甚至 / 更 / 进而】触发【前轻后重阶梯】！",
      steps: [
        "【反向并列找反义】：看到“不是一时之需，而是____”“既不能____，也不能因循守旧”，直接找已知词的反义/相对面（“因循守旧”的反面是“盲目冒进/好高骛远”！）。",
        "【同向并列找近义/互补】：看到顿号（、）、分号（；）或“和/与”，横线词与相邻词必须感情色彩一致、语义相近或形成互补（如“____、敷衍塞责”必选表应付糊弄的贬义词）。",
        "【递进呼应比轻重】：看到“不仅……而且……”“甚至”“更”，后空词的程度必须明显【重于或深于】前空词，且感情色彩方向保持一致（不能前褒后贬）。",
        "【警惕“既不能……也不能……”双极端结构】：这种结构经常否定一左一右两个极端（如既不盲目冒进，也不固步自封），别误当成找近义词！",
      ],
      pitfalls: [
        "把“既不能 A，也不能 B”错当同义并列坑：在政策论述里，“既不……也不……”极高频用来否定两个相反极端（左倾冒进 vs 右倾保守），先读懂已知那端再反推！",
        "递进词程度倒挂坑：前面已经填了个程度很重的词，“甚至”后面反倒填了个轻飘飘的词，违背阶梯上升规律。",
        "忽略反向并列的“相对面”坑：反向并列未必是字典里的死板反义词，只要语境中构成鲜明背离对照即成立。",
      ],
      memoryHook: "不是而是找反义，顿号同向色一致；甚至更字步步高，既不也不防两极！",
    },
    diagramSvg: svgSpectrum(
      "逻辑填空三大强结构呼应 · 反向 / 同向 / 递进",
      "反向并列（反义）",
      "同向并列（近义）",
      "递进阶梯（加重）",
      ["不是A，而是B", "A、B / 既A又B", "不仅A，甚至/更B"],
      ["因循守旧 ↔ 盲目冒进", "敷衍塞责 ≈ 走马观花", "了解 → 精通（前轻后重）"],
      "高危特例：“既不能 A，也不能 B”在政论文中常否定左右两个相反极端！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "逻辑填空强关联秒杀：反向并列、顿号同向与递进程度对比",
        platformNote: "B站公开课 · 抓稳最铁语境线索",
        url: bili("花生十三 反向并列 递进 逻辑填空"),
      },
      {
        teacher: "郭熙",
        title: "“既不能……也不能……”两极呼应真题高频考法拆解",
        platformNote: "B站公开课 · 政论文填空必会",
        url: bili("郭熙 逻辑填空 并列 递进"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考副省“既不能____，也不能因循守旧”反向两极呼应经典真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东逻辑填空“既不……也不……”并列结构真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "yy-18",
    name: "病句歧义与标点提示线",
    shortName: "病句与标点",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.95,
    armTwist: 0.36,
    elevation: -0.88,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "病句",
      "歧义",
      "标点",
      "语病",
      "句式杂糅",
      "搭配不当",
      "成分残缺",
      "两面对一面",
      "冒号",
      "破折号",
      "语句表达",
    ],
    tldr: "挑病句专抓六大高频癌细胞（缺主语、两面对一面、否定失当、杂糅、搭配、歧义）；顺手把冒号破折号当全言语的“解释雷达”！",
    plainGuide: {
      intuition:
        "虽然国考很少单考病句，但省考（广东、上海、江苏、天津等）常年稳考！查病句不需要把语文语法全背完，只要当外科医生抓 6 个高频病灶词（比如句首见“通过……使……”瞬间警报缺主语，见“能否/是否”立刻查后半句是不是只给了一面）！同时标点符号更是整个言语模块的隐藏提示线。",
      trigger5s:
        "遇病句辨析先扫 6 个超级触发词：【通过/随着……使/让……】【能否/是否/好坏】【切忌/避免/防止+不】【超过/约+以上/左右】【和/的（歧义高发地）】！",
      steps: [
        "【病灶一·滥用介词缺主语】：“通过这次培训，使我学到了很多”——删掉“通过”或“使”，否则整句没主语！",
        "【病灶二·两面对一面】：“能否坚持锻炼，是身体健康的关键”——前半句正反两面，后半句只有正面，前后不照应！",
        "【病灶三·多重否定与约数重复】：“切忌不要酒驾”（双重否定变肯定，错！）；“大约 50 人左右”“增长了超过一倍以上”（约数叠词重复，错！）。",
        "【病灶四·句式杂糅与歧义】：高频杂糅如“原因是……造成的”“本着……为原则”“围绕……为中心”；高频歧义如“几个学校的领导”（修饰范围不清）、“借他 500 元”（动作方向不清）。",
        "【标点隐藏提示线（通杀逻辑填空/片段阅读）】：冒号/破折号=解释说明；分号/顿号=并列关系；双引号=特指/比喻/反语；问号=设问自答（答案才是重点）或反问（强调反面观点）。",
      ],
      pitfalls: [
        "被“隐蔽两面词”晃过坑：像“质量”“水平”“成败”“高低”本身也隐含两面性，遇“提高”可配单面，遇“能否”须防失衡。",
        "忽视主语偷换坑：前分句主语是“这部电影”，后分句没加新主语却写成“深受观众喜爱”没问题，但写成“令观众纷纷落泪并给予高度评价”就暗换了主语！",
        "看漏顿号与分号层级坑：把小顿号当大并列，错判整个文段的层次关系。",
      ],
      memoryHook: "通过使字缺主语，能否两面查单边；切忌不要防反意，冒破解释引号玄！",
    },
    diagramSvg: svgGrid6(
      "省考病句六大癌细胞 + 标点提示速查卡",
      [
        ["缺主语（高发）", "通过/随着……使/让……"],
        ["两面对一面", "能否/是否 ↔ 只有正面"],
        ["否定/约数失当", "切忌不要 · 约50人左右"],
        ["句式杂糅", "原因是…造成 / 围绕…为中心"],
        ["经典歧义", "几个学校的领导 / 借他钱"],
        ["标点提示线", "：——解释 · ；并列 · “”特指"],
      ],
      "主干压缩法：遇长难句先砍定状补，裸查“主+谓+宾”立刻现形"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "省考言语病句歧义专项：6个触发词 10 秒秒杀语病题",
        platformNote: "B站公开课 · 省考提分必看",
        url: bili("郭熙 病句 歧义 言语"),
      },
      {
        teacher: "阿里木江",
        title: "言语标点符号隐藏密码：冒号/破折号/分号/引号全解析",
        platformNote: "B站公开课 · 细节辅助提分",
        url: bili("阿里木江 标点符号 言语"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "省考常见病句六大类型与歧义句典型错题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "浙江/广东/江苏等省考语句表达与标点语境真题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "yy-19",
    name: "篇章阅读快扫定位术",
    shortName: "篇章快扫",
    arm: "yanyu",
    module: "yanyu",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.99,
    armTwist: -0.36,
    elevation: 0.86,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "篇章阅读",
      "文章阅读",
      "定位",
      "段落",
      "副省级",
      "快扫",
      "先题后文",
      "中心理解",
      "细节判断",
    ],
    tldr: "国考副省级 2 篇 10 题的篇章阅读最忌一口气通读全篇！坚持“先看 5 道题干标定位 → 局部题顺手秒 → 主旨标题放最后”，5 分钟拿满 10 分。",
    plainGuide: {
      intuition:
        "一篇 1500 字的文章配 5 道题，如果傻傻从第一字读到最后一字，读完做题早忘光前两段，等于读两遍超时崩盘！把篇章阅读当成“寻宝地图”：先扫 5 道题干知道要挖哪几块宝藏（第 2 段填空、第 3 段词义、第 4 段细节），按图索骥边扫段边收割，最后顺带吃下全文主旨/标题题！",
      trigger5s:
        "遇到 1000+ 字文章阅读（副省级/北京/江苏/吉林等），绝对禁止先读文章！立刻把 5 道小题干在 10 秒内快速扫一遍，按【局部定位题 → 细节核查题 → 全文主旨/标题题】排兵布阵！",
      steps: [
        "【第一步·先题后文画地图】：快速扫 5 道小题干，圈出自带坐标的题（“第②段横线处”“第④段加引号词”“某专有名词”），这些都是白送分的定位锚点！",
        "【第二步·首尾句扫描法】：快速浏览每个自然段的首句与尾句，5 秒在脑中建好“段落大纲目录”（如①引出背景、②原理、③困境、④对策、⑤展望）。",
        "【第三步·按段收割局部题】：带着具体题干关键词直扑对应段落精读，先做逻辑填空、词句理解、指代与单段细节，每做完一题顺带加深对全文的理解。",
        "【第四步·最后通吃全局题】：前几道局部题做完后，全文脉络已在掌中，最后收尾“全文主旨/最适合标题/全文细节”，零返工且极准！",
      ],
      pitfalls: [
        "强迫症逐字通读坑：花 3 分钟精读完 1500 字科普文，看题目时全忘了细节，被迫回头重找，整场考试时间瞬间炸裂！",
        "先做全文主旨题坑：刚看开头两段就急着做全文主旨或标题题，容易被前面铺垫段落误导。",
        "跨段乱拼信息坑：细节选项常常把第②段的主语和第⑤段的结论偷偷嫁接，定位时必须核准出处段落。",
      ],
      memoryHook: "先扫五题画坐标，段首段尾建目录；局部定点先收割，主旨标题最后捕！",
    },
    diagramSvg: svgFunnel3(
      "副省级篇章阅读 5 分钟通杀 SOP",
      ["① 10秒先扫五道题干", "圈出段落号 / 专有名词 / 填空与词义坐标"],
      ["② 段首尾快扫建目录 + 逐段秒杀局部题", "填空 → 词句 → 单段细节，绝不重复通读"],
      ["③ 最后收割全局题", "全文主旨 / 标题 / 跨段综合细节"],
      "时间控制：每篇（5 题）严格控在 4~5 分钟，严防先通读超时崩盘"
    ),
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "国考副省级篇章阅读提速课：先题后文 5 分钟稳拿 9/10",
        platformNote: "B站公开课 · 副省级必练拿分模块",
        url: bili("郭熙 篇章阅读 副省级 言语"),
      },
      {
        teacher: "花生十三",
        title: "文章阅读定位与做题顺序优化实战演练",
        platformNote: "B站公开课 · 大长文零返工技巧",
        url: bili("花生十三 篇章阅读 文章阅读"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国考副省级行测长文片段与文章阅读真题原卷",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "篇章阅读“先题后文”标准解题流程与时间分配表",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },
];

export const ARM_YANYU_EDGES: KnowledgeEdge[] = [
  // Tier 1 核心三角
  { source: "yy-01", target: "yy-02", relation: "synergy", label: "有关联词用切片术，无关联词看行文脉络，双剑合璧打通中心理解" },
  { source: "yy-01", target: "yy-03", relation: "synergy", label: "关联词逻辑关系（转折/因果/递进）同样是逻辑填空寻找语境提示的头号锚点" },
  { source: "yy-02", target: "yy-03", relation: "synergy", label: "把握文段整体行文脉络与核心主旨，防止逻辑填空“只见树木不见森林”" },

  // Tier 1 -> Tier 2 骨干辐射
  { source: "yy-01", target: "yy-04", relation: "prerequisite", label: "意图判断第一步即用必要条件/对策关联词检验文段是否已自带明确对策" },
  { source: "yy-02", target: "yy-04", relation: "advanced", label: "意图判断本质是中心理解的微延伸：有策选策，科普正向老实退回主旨" },
  { source: "yy-03", target: "yy-05", relation: "prerequisite", label: "感情色彩与语义轻重是逻辑填空四维辨析卡尺中最具杀伤力的两把刀" },
  { source: "yy-03", target: "yy-06", relation: "prerequisite", label: "搭配对象与政务固定动宾组合专治逻辑填空近义实词二选一纠结" },
  { source: "yy-05", target: "yy-06", relation: "contrast", label: "成语辨析侧重褒贬轻重与望文生义，实词辨析侧重搭配对象与拆字语素" },
  { source: "yy-01", target: "yy-07", relation: "synergy", label: "关联词前半段/后半段配套特征直接构成语句排序首句排雷与捆绑铁链" },
  { source: "yy-02", target: "yy-08", relation: "contrast", label: "中心理解要“抓大放小”，细节判断则要“盯死微词、逐字排雷”，思维严禁串台" },

  // Tier 2 -> Tier 3 细分专题辐射
  { source: "yy-02", target: "yy-09", relation: "contrast", label: "总分结构抓唯一中心句，并列结构须防片面项、打包全面概括" },
  { source: "yy-01", target: "yy-10", relation: "synergy", label: "关联词切重点，举例援引与反面论证略读砍非重点，阅读提速一倍" },
  { source: "yy-02", target: "yy-10", relation: "prerequisite", label: "识别分述句（举例/数据/反面论证）是折叠杂音、看清总分骨架的核心功" },
  { source: "yy-07", target: "yy-11", relation: "prerequisite", label: "指代词就近锚定（这/这种/它们）是语句排序焊死相邻两句的最硬核捆绑链" },
  { source: "yy-02", target: "yy-12", relation: "contrast", label: "中心理解看全文主旨，接语选择专盯尾句新落脚点且坚决淘汰已详述主旨" },
  { source: "yy-11", target: "yy-12", relation: "synergy", label: "保持尾句尾部与下文首句的话题一致，防止接语选择无中生有跳跃" },
  { source: "yy-07", target: "yy-13", relation: "synergy", label: "语句排序与语句填空底层同源：皆凭位置功能+指代词+话题一致精准嵌合" },
  { source: "yy-11", target: "yy-13", relation: "prerequisite", label: "居中语句填空须借指代词与话题一致实现左手承上、右手启下" },
  { source: "yy-02", target: "yy-14", relation: "prerequisite", label: "标题填入坚持“先准后美”，第一步必须精准拿捏全文主旨与核心主题词" },
  { source: "yy-04", target: "yy-14", relation: "synergy", label: "政论类标题常呼应作者核心意图与对策，拒绝华而不实的伪文艺标题党" },

  // Tier 3 -> Tier 4 外环拓展与综合进阶
  { source: "yy-11", target: "yy-15", relation: "synergy", label: "词句理解同样依赖就近三句黄金窗定位与上下文同义替换还原本体" },
  { source: "yy-02", target: "yy-16", relation: "synergy", label: "行文脉络锁中心句，再用“主题词+高频词”对四个选项实施 5 秒清场" },
  { source: "yy-14", target: "yy-16", relation: "synergy", label: "好标题必含全文主角，精准捕捉双主题词可瞬间淘汰片面标题干扰项" },
  { source: "yy-03", target: "yy-17", relation: "advanced", label: "反向并列、同向顿号与递进呼应是四维语境法中最硬核的强结构秒杀锚点" },
  { source: "yy-05", target: "yy-17", relation: "synergy", label: "递进关系（甚至/更）强依赖词语语义轻重阶梯，前轻后重绝不倒挂" },
  { source: "yy-06", target: "yy-18", relation: "synergy", label: "动宾主干提纯法既秒杀实词搭配，又一眼识破省考病句缺主语与搭配不当" },
  { source: "yy-09", target: "yy-18", relation: "synergy", label: "标点提示线（分号并列、冒号破折号解释、双引号特指）贯穿全部言语题型" },
  { source: "yy-08", target: "yy-19", relation: "advanced", label: "篇章阅读集大成应用：先题后文快扫定位，逐段收割细节/词句/填空，最后通吃主旨" },
  { source: "yy-15", target: "yy-19", relation: "synergy", label: "副省级文章阅读常含 1~2 道引号词句理解与局部定位题，优先顺手秒杀" },
];
