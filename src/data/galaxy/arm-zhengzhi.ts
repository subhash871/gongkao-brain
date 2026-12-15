import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FONT = "system-ui, sans-serif";

function svgWrap(body: string): string {
  return `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>${body}</svg>`;
}

/** 中心辐射图（核心枢纽 + 5个外环特征节点 + 右侧时间轴/摘要） */
function svgHub5(
  coreTop: string,
  coreSub: string,
  nodes: [string, string, string, string, string],
  rightTitle: string,
  box1: [string, string],
  box2: [string, string],
  footer: string
): string {
  return svgWrap(
    `<circle cx="108" cy="72" r="54" fill="none" stroke="#f87171" stroke-opacity="0.25" stroke-dasharray="4 3" stroke-width="1.2"/>` +
      `<circle cx="108" cy="72" r="27" fill="#ef4444" fill-opacity="0.22" stroke="#f87171" stroke-width="1.6"/>` +
      `<text x="108" y="69" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fef2f2" font-family="${FONT}">${esc(coreTop)}</text>` +
      `<text x="108" y="82" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="${FONT}">${esc(coreSub)}</text>` +
      `<rect x="78" y="8" width="60" height="19" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
      `<text x="108" y="21" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(nodes[0])}</text>` +
      `<rect x="145" y="34" width="60" height="19" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
      `<text x="175" y="47" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(nodes[1])}</text>` +
      `<rect x="143" y="92" width="64" height="19" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
      `<text x="175" y="105" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(nodes[2])}</text>` +
      `<rect x="12" y="92" width="64" height="19" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
      `<text x="44" y="105" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(nodes[3])}</text>` +
      `<rect x="12" y="34" width="60" height="19" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
      `<text x="42" y="47" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(nodes[4])}</text>` +
      `<line x1="215" y1="16" x2="215" y2="128" stroke="#334155" stroke-dasharray="3 3" stroke-width="1"/>` +
      `<text x="286" y="25" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(rightTitle)}</text>` +
      `<rect x="226" y="34" width="120" height="33" rx="6" fill="#7f1d1d" fill-opacity="0.35" stroke="#f87171" stroke-width="1"/>` +
      `<text x="286" y="48" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(box1[0])}</text>` +
      `<text x="286" y="61" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(box1[1])}</text>` +
      `<line x1="286" y1="67" x2="286" y2="82" stroke="#f87171" stroke-width="1.5"/>` +
      `<polygon points="282,80 290,80 286,87" fill="#f87171"/>` +
      `<rect x="226" y="88" width="120" height="36" rx="6" fill="#991b1b" fill-opacity="0.4" stroke="#fbbf24" stroke-width="1.2"/>` +
      `<text x="286" y="103" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(box2[0])}</text>` +
      `<text x="286" y="117" text-anchor="middle" font-size="8" fill="#f8fafc" font-family="${FONT}">${esc(box2[1])}</text>` +
      `<text x="108" y="138" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 三引擎汇聚流程图（左侧三要素 -> 中央核心 -> 右侧三大输出） */
function svgEngine(
  title: string,
  lefts: [string, string, string],
  midTop: string,
  midMain: string,
  midSub: string,
  rights: [string, string, string],
  footer: string
): string {
  const ys = [32, 62, 92];
  const leftXml = lefts
    .map(
      (txt, i) =>
        `<rect x="14" y="${ys[i]}" width="92" height="23" rx="5" fill="#1e293b" stroke="#f87171" stroke-width="1"/>` +
        `<text x="60" y="${ys[i] + 15}" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(txt)}</text>` +
        `<line x1="106" y1="${ys[i] + 11}" x2="128" y2="73" stroke="#f87171" stroke-width="1.2"/>`
    )
    .join("");
  const rightXml = rights
    .map(
      (txt, i) =>
        `<rect x="252" y="${ys[i]}" width="94" height="23" rx="5" fill="#064e3b" fill-opacity="0.42" stroke="#34d399" stroke-width="1"/>` +
        `<text x="299" y="${ys[i] + 15}" text-anchor="middle" font-size="8.5" fill="#d1fae5" font-family="${FONT}">${esc(txt)}</text>`
    )
    .join("");
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(title)}</text>` +
      leftXml +
      `<polygon points="126,69 126,77 133,73" fill="#f87171"/>` +
      `<rect x="135" y="42" width="92" height="62" rx="8" fill="#ef4444" fill-opacity="0.2" stroke="#fbbf24" stroke-width="1.4"/>` +
      `<text x="181" y="60" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(midTop)}</text>` +
      `<text x="181" y="76" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff" font-family="${FONT}">${esc(midMain)}</text>` +
      `<text x="181" y="92" text-anchor="middle" font-size="8" fill="#86efac" font-family="${FONT}">${esc(midSub)}</text>` +
      `<line x1="227" y1="73" x2="246" y2="73" stroke="#34d399" stroke-width="1.5"/>` +
      `<polygon points="244,69 244,77 251,73" fill="#34d399"/>` +
      rightXml +
      `<text x="180" y="138" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 2×3 速查排雷矩阵（适合高频定语、制度层级、原则速查） */
function svgMatrix6(
  title: string,
  cells: [
    [string, string],
    [string, string],
    [string, string],
    [string, string],
    [string, string],
    [string, string],
  ],
  footer: string
): string {
  const coords = [
    [14, 30],
    [128, 30],
    [242, 30],
    [14, 80],
    [128, 80],
    [242, 80],
  ];
  const accents = ["#f87171", "#fb923c", "#fbbf24", "#34d399", "#60a5fa", "#c084fc"];
  const cellsXml = cells
    .map(([head, val], i) => {
      const [x, y] = coords[i];
      const c = accents[i];
      return (
        `<rect x="${x}" y="${y}" width="104" height="42" rx="6" fill="#111827" stroke="${c}" stroke-opacity="0.7" stroke-width="1"/>` +
        `<text x="${x + 52}" y="${y + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${c}" font-family="${FONT}">${esc(head)}</text>` +
        `<text x="${x + 52}" y="${y + 32}" text-anchor="middle" font-size="8.5" fill="#f1f5f9" font-family="${FONT}">${esc(val)}</text>`
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(title)}</text>` +
      cellsXml +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 左右双列对照卡（适合正反辨析、双答案、经济基础vs上层建筑、商品二因素） */
function svgCompare(
  title: string,
  leftTitle: string,
  leftItems: [string, string, string],
  rightTitle: string,
  rightItems: [string, string, string],
  midTag: string,
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="14" y="28" width="144" height="94" rx="8" fill="#1e293b" fill-opacity="0.85" stroke="#f87171" stroke-width="1.2"/>` +
      `<text x="86" y="45" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(leftTitle)}</text>` +
      `<line x1="26" y1="52" x2="146" y2="52" stroke="#f87171" stroke-opacity="0.3" stroke-width="1"/>` +
      `<text x="86" y="69" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(leftItems[0])}</text>` +
      `<text x="86" y="88" text-anchor="middle" font-size="8.5" fill="#e2e8f0" font-family="${FONT}">${esc(leftItems[1])}</text>` +
      `<text x="86" y="107" text-anchor="middle" font-size="8.5" fill="#cbd5e1" font-family="${FONT}">${esc(leftItems[2])}</text>` +
      `<circle cx="180" cy="75" r="15" fill="#0f172a" stroke="#fbbf24" stroke-width="1.3"/>` +
      `<text x="180" y="79" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(midTag)}</text>` +
      `<rect x="202" y="28" width="144" height="94" rx="8" fill="#0f172a" stroke="#34d399" stroke-width="1.2"/>` +
      `<text x="274" y="45" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(rightTitle)}</text>` +
      `<line x1="214" y1="52" x2="334" y2="52" stroke="#34d399" stroke-opacity="0.3" stroke-width="1"/>` +
      `<text x="274" y="69" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="${FONT}">${esc(rightItems[0])}</text>` +
      `<text x="274" y="88" text-anchor="middle" font-size="8.5" fill="#e2e8f0" font-family="${FONT}">${esc(rightItems[1])}</text>` +
      `<text x="274" y="107" text-anchor="middle" font-size="8.5" fill="#cbd5e1" font-family="${FONT}">${esc(rightItems[2])}</text>` +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 四步横向链条 + 底部要点栏（适合依法治国、全过程民主、深化改革、认识论循环） */
function svgChain4(
  title: string,
  steps: [[string, string], [string, string], [string, string], [string, string]],
  bottomLabel: string,
  bottomDetail: string
): string {
  const xs = [12, 99, 186, 273];
  const cols = ["#f87171", "#fb923c", "#fbbf24", "#34d399"];
  const boxes = steps
    .map(([top, sub], i) => {
      const x = xs[i];
      const arrow =
        i < 3
          ? `<line x1="${x + 75}" y1="55" x2="${x + 84}" y2="55" stroke="${cols[i]}" stroke-width="1.4"/>` +
            `<polygon points="${x + 82},51 ${x + 82},59 ${x + 87},55" fill="${cols[i]}"/>`
          : "";
      return (
        `<rect x="${x}" y="30" width="75" height="50" rx="6" fill="#1e293b" stroke="${cols[i]}" stroke-width="1.1"/>` +
        `<text x="${x + 37.5}" y="49" text-anchor="middle" font-size="9" font-weight="700" fill="${cols[i]}" font-family="${FONT}">${esc(top)}</text>` +
        `<text x="${x + 37.5}" y="66" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(sub)}</text>` +
        arrow
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(title)}</text>` +
      boxes +
      `<rect x="14" y="92" width="332" height="44" rx="7" fill="#7f1d1d" fill-opacity="0.25" stroke="#f87171" stroke-opacity="0.5" stroke-width="1"/>` +
      `<text x="180" y="109" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(bottomLabel)}</text>` +
      `<text x="180" y="126" text-anchor="middle" font-size="8.5" fill="#f1f5f9" font-family="${FONT}">${esc(bottomDetail)}</text>`
  );
}

/** 三层金字塔/阶梯架构（适合三次分配、农业强国、唯物史观、双碳路径） */
function svgLayers3(
  title: string,
  top: [string, string],
  mid: [string, string],
  bot: [string, string],
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="66" y="27" width="228" height="27" rx="6" fill="#991b1b" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>` +
      `<text x="180" y="40" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(top[0])}</text>` +
      `<text x="180" y="50" text-anchor="middle" font-size="7.8" fill="#fef3c7" font-family="${FONT}">${esc(top[1])}</text>` +
      `<rect x="40" y="61" width="280" height="27" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1.1"/>` +
      `<text x="180" y="74" text-anchor="middle" font-size="9" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(mid[0])}</text>` +
      `<text x="180" y="84" text-anchor="middle" font-size="7.8" fill="#e2e8f0" font-family="${FONT}">${esc(mid[1])}</text>` +
      `<rect x="14" y="95" width="332" height="27" rx="6" fill="#0f172a" stroke="#34d399" stroke-width="1.2"/>` +
      `<text x="180" y="108" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(bot[0])}</text>` +
      `<text x="180" y="118" text-anchor="middle" font-size="7.8" fill="#d1fae5" font-family="${FONT}">${esc(bot[1])}</text>` +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 双循环/联动闭环图（适合双循环、两个结合、教育科技人才一体、人类命运共同体） */
function svgLoop(
  title: string,
  leftTitle: string,
  leftSub: string,
  rightTitle: string,
  rightSub: string,
  topArrow: string,
  botArrow: string,
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#fca5a5" font-family="${FONT}">${esc(title)}</text>` +
      `<circle cx="96" cy="76" r="42" fill="#ef4444" fill-opacity="0.16" stroke="#f87171" stroke-width="1.5"/>` +
      `<text x="96" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fef2f2" font-family="${FONT}">${esc(leftTitle)}</text>` +
      `<text x="96" y="86" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="${FONT}">${esc(leftSub)}</text>` +
      `<circle cx="264" cy="76" r="42" fill="#10b981" fill-opacity="0.15" stroke="#34d399" stroke-width="1.5"/>` +
      `<text x="264" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ecfdf5" font-family="${FONT}">${esc(rightTitle)}</text>` +
      `<text x="264" y="86" text-anchor="middle" font-size="8" fill="#6ee7b7" font-family="${FONT}">${esc(rightSub)}</text>` +
      `<path d="M 138 56 Q 180 34 220 56" fill="none" stroke="#fbbf24" stroke-width="1.5"/>` +
      `<polygon points="217,51 224,57 215,59" fill="#fbbf24"/>` +
      `<text x="180" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(topArrow)}</text>` +
      `<path d="M 222 96 Q 180 118 140 96" fill="none" stroke="#60a5fa" stroke-width="1.5"/>` +
      `<polygon points="143,101 136,95 145,93" fill="#60a5fa"/>` +
      `<text x="180" y="114" text-anchor="middle" font-size="8.5" font-weight="700" fill="#93c5fd" font-family="${FONT}">${esc(botArrow)}</text>` +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

export const ARM_ZHENGZHI_STARS: KnowledgeStar[] = [
  // ======================== TIER 1 · 核心必考恒星 (3颗) ========================
  {
    id: "zz-01",
    name: "中国式现代化五大特征与本质要求",
    shortName: "中国式现代化",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.09,
    armTwist: -0.06,
    elevation: 0.16,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "中国式现代化",
      "五大特征",
      "本质要求",
      "重大原则",
      "自信自立",
      "守正创新",
      "新思想总论",
      "二十大",
      "三个代表",
      "两步走",
      "2035",
    ],
    linkedQuestionIds: ["xc-zz-01"],
    tldr: "抓住“党的领导决定根本性质”这根总开关，把五大特征、九条本质要求、五项重大原则拆成三张牌，永不串台。",
    plainGuide: {
      intuition:
        "把中国式现代化想象成一艘超级巨轮：“党的领导”是总舵室，“五大特征”是区别于西方老路的五张名片（人口超大、全体共富、物质精神双文明、绿水青山、和平不扩张），“五项重大原则”是绝不触碰的航行红线。",
      trigger5s:
        "题干只要出现“中国式现代化 + 特征/本质要求/重大原则/战略安排”，3 秒调用“五特·九本·五原·两步走”对照表，严防命题人把西方资本中心逻辑或错位年份塞进选项！",
      steps: [
        "先锁最高定位：党的领导直接关系根本方向、前途命运、最终成败；高质量发展是全面建设社会主义现代化国家的首要任务。",
        "用“人口、共富、双文明、自然、和平”五词核验【五大特征】，凡出现“先污染后治理/两极分化/对外掠夺”一律判错。",
        "记【本质要求】首尾锚点：开头是“坚持中国共产党领导，坚持中国特色社会主义”，收尾是“创造人类文明新形态”。",
        "核对【两步走】年份：2035 年基本实现社会主义现代化，本世纪中叶建成富强民主文明和谐美丽的社会主义现代化强国。",
      ],
      pitfalls: [
        "年份偷换坑：把“2035 年基本实现现代化”偷换成“2035 年建成现代化强国”，或与 2029 年改革任务完成节点混用。",
        "中西对立坑：宣称“现代化=西方化”或“中国式现代化完全抛弃各国现代化共性”——准确表述是既有共同特征，更有中国特色。",
        "共富节奏坑：把“全体人民共同富裕”偷换成“同步富裕、同等富裕”，漏掉“分阶段促进”的长期性。",
      ],
      memoryHook: "党领方向高质首，五特人富双绿和；三五基本中叶强，共性特色兼得着！",
    },
    diagramSvg: svgHub5(
      "党的领导",
      "根本性质",
      ["人口规模巨大", "全体人民共富", "双文明相协调", "人与自然共生", "走和平发展路"],
      "两步走时间轴",
      ["2035 年", "基本实现社会主义现代化"],
      ["本世纪中叶", "建成社会主义现代化强国"],
      "五大中国特色 · 既有各国共性更有中国国情"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "2025/2026国省考政治理论：中国式现代化核心考点与母题串讲",
        platformNote: "B站公开课 · 五特九本五原系统拆解",
        url: bili("超格 政治理论 中国式现代化"),
      },
      {
        teacher: "李梦娇",
        title: "政治理论速记口诀：二十大报告与中国式现代化高频必背",
        platformNote: "B站公开课 · 押韵口诀速记",
        url: bili("李梦娇 中国式现代化 口诀"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国省考政治理论真题中关于中国式现代化与新思想总论原题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东/福建行测政治理论专项真题汇编与官方解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-02",
    name: "新质生产力与高质量发展",
    shortName: "新质生产力",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.16,
    armTwist: 0.09,
    elevation: -0.18,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "新质生产力",
      "高质量发展",
      "全要素生产率",
      "因地制宜",
      "先立后破",
      "传统产业",
      "未来产业",
      "绿色生产力",
      "现代化产业体系",
      "十五五",
    ],
    linkedQuestionIds: ["xc-zz-02", "xc-zz-03", "xc-zz-04"],
    tldr: "新质生产力不是砸掉老饭碗一窝蜂上新，而是靠科技创新让全要素生产率跃升，因地制宜推动传统与未来产业协同。",
    plainGuide: {
      intuition:
        "以前增产靠拼人力、拼土地、拼能耗（粗放堆量），现在靠芯片算法、智能制造与绿色能源让同样投入产出翻倍。把绿皮火车升级为复兴号，但绝不一夜拆光普速铁路——传统产业智能化改造同样长出新质生产力。",
      trigger5s:
        "看见“新质生产力”3 秒亮四张牌：【主导=创新】【核心标志=全要素生产率大幅提升】【底色=绿色】【落地=因地制宜、先立后破】，顺手秒杀“淘汰传统产业/全国统一模式”极端项！",
      steps: [
        "背准核心定义：特点在【创新】，关键在【质优】，本质是【先进生产力】；由技术革命性突破、生产要素创新性配置、产业深度转型升级催生。",
        "验三要素跃升：更高素质劳动者、更高技术含量劳动资料、更广范围劳动对象及其优化组合。",
        "查产业态度：统筹推进“传统产业高端化智能化绿色化升级 + 新兴产业壮大 + 未来产业前瞻布局”，绝不忽视或放弃传统产业。",
        "查体制配套：发展新质生产力必须进一步全面深化改革，形成与之相适应的新型生产关系，打通束缚堵点。",
      ],
      pitfalls: [
        "淘汰传统产业坑：选项鼓吹“全面淘汰传统制造业、只保留未来产业”——100% 错！传统产业改造升级也能发展新质生产力。",
        "一哄而上坑：忽视各地资源禀赋，主张“全国统一模式同步推进未来产业”——违背“因地制宜、分类指导、防止泡沫化”。",
        "核心标志偷换坑：把“全要素生产率大幅提升”偷换成“GDP 增速高速扩张”或“资本投入翻倍”。",
      ],
      memoryHook: "创新主导质优核，全要素跃升绿底色；因地制宜先立破，传统升级不割舍！",
    },
    diagramSvg: svgEngine(
      "新质生产力底层引擎：三要素跃升 → 全要素生产率",
      ["更高素质劳动者", "更高技术劳动资料", "更广范围劳动对象"],
      "核心标志",
      "全要素生产率",
      "大幅提升 · 绿色底色",
      ["传统产业 · 智改数转", "新兴产业 · 集群壮大", "未来产业 · 前瞻布局"],
      "排雷铁律：因地制宜 · 先立后破 · 绝不放弃传统产业"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "新质生产力与十五五高质量发展专项：行测+申论双杀课",
        platformNote: "B站公开课 · 政策原文逐句拆坑",
        url: bili("超格 新质生产力 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "高质量发展与新质生产力时政高频母题精析",
        platformNote: "B站公开课 · 真题对比带刷",
        url: bili("马克 新质生产力 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "收录 2026 省考“十五五”因地制宜发展新质生产力与未来产业最新真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国省考高质量发展与金融服务实体经济真题精解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zz-03",
    name: "高频政治定语精准排雷（根本保证/必然要求/核心要义）",
    shortName: "政治定语排雷",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: -0.1,
    elevation: 0.12,
    magnitude: 5,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "核心战略定位",
      "根本保证",
      "必然要求",
      "核心要义",
      "首要任务",
      "重要保障",
      "基础性、战略性支撑",
      "选非:不准确",
      "选非:有误的是",
      "选非:不属于",
      "四个新",
      "本质特征",
      "鲜明标识",
      "定位词",
    ],
    linkedQuestionIds: ["xc-zz-01"],
    tldr: "行测政治理论最爱玩“定语连连看”：谁是根本保证、谁是首要任务、谁是战略支撑，张冠李戴一换字就中招。",
    plainGuide: {
      intuition:
        "政治文件里的定语就像精密齿轮的编号，不是随便修饰的形容词！“党的领导”配“根本保证”，“高质量发展”配“首要任务”，“教育科技人才”配“基础性、战略性支撑”，“城乡融合”配“必然要求”，“法治”配“重要保障”。记混一对，整题翻车。",
      trigger5s:
        "看到题干出现“表述完全准确 / 下列说法有误的是”，且选项密布“根本/首要/基础性/必然要求/重要保障”等高浓度定语，立刻逐个把【主语—定语】配对抽出来交叉验票！",
      steps: [
        "建立“第一梯队”铁打配对：党的领导=根本保证/本质特征；高质量发展=首要任务；高水平社会主义市场经济体制=重要保障。",
        "盯紧“三中全会高频六连击”：教育科技人才=基础性、战略性支撑；城乡融合=必然要求；开放=鲜明标识；法治=重要保障；国家安全=重要基础；绿色发展=底色。",
        "警惕“程度降格或升格”：把“重要保障”偷换成“根本保证”，或把“重要基础”偷换成“首要任务”，一律是命题人亲手埋的雷。",
        "选非题先划“不准确/不正确/有误”，优先挑定语层级异常突兀、绝对化或时代过时的选项复核。",
      ],
      pitfalls: [
        "“根本”乱贴坑：只有“党的领导”配得上“最本质特征 / 根本保证”，若选项把某项具体经济政策捧成“根本保证”，高度可疑！",
        "“支撑”与“保障”互换坑：教育科技人才是【基础性、战略性支撑】，市场经济体制与法治是【重要保障】，经常被命题人互换。",
        "审题反选坑：题干问“不准确的是”，看到 A 项极其顺眼一激动直接选了 A。",
      ],
      memoryHook: "党领根本高质首，科教支撑市场保；城乡必然开放标，安全基础绿底色！",
    },
    diagramSvg: svgMatrix6(
      "二十届三中全会 · 高频政治定语防张冠李戴矩阵",
      [
        ["党的领导", "根本保证 · 根本方向"],
        ["高质量发展", "全面建设首要任务"],
        ["教育科技人才", "基础性战略性支撑"],
        ["市场经济体制", "中国式现代化重要保障"],
        ["城乡融合发展", "中国式现代化必然要求"],
        ["开放 / 国家安全", "鲜明标识 / 行稳基础"],
      ],
      "考场秒杀法：先拆主语，再查定语是否被降格/升格/互换"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "政治理论最致命陷阱：100组高频定语精准排雷手册",
        platformNote: "B站公开课 · 考前急救必刷",
        url: bili("超格 政治理论 定语 排雷"),
      },
      {
        teacher: "小黑公考",
        title: "2026国考政治理论定位词对比速记（根本/首要/保障/支撑）",
        platformNote: "B站公开课 · 高频定位词汇总",
        url: bili("小黑 政治理论 定位词 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "政治理论高频定语错题辨析与官方标准表述对照库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "近两年国省考政治理论选非题与定语偷换母题集合",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ======================== TIER 2 · 旋臂骨干亮星 (5颗) ========================
  {
    id: "zz-04",
    name: "二十届三中全会进一步全面深化改革",
    shortName: "全面深化改革",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.29,
    armTwist: 0.17,
    elevation: -0.38,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "全面深化改革",
      "三中全会",
      "四中全会",
      "经济体制改革",
      "六个坚持",
      "七个聚焦",
      "放得活",
      "管得好",
      "制度型开放",
      "五年规划",
      "十四五",
      "2029",
    ],
    linkedQuestionIds: ["xc-zz-01"],
    tldr: "经济体制改革当火车头牵引，守住“六个坚持”轨道，做到“放得活又管得住”，2029 年建国八十周年准点交卷。",
    plainGuide: {
      intuition:
        "全面深化改革就像给国家治理这台操作系统做架构级升级：火车头是【经济体制改革】，原则轨道是【六个坚持】，核心手法是让市场“放得活”、政府“管得住”，对外从卖商品升级为对接国际规则的【制度型开放】。",
      trigger5s:
        "见到“二十届三中全会/四中全会/全面深化改革”立刻触发 4 组密码：【总目标=制度+治理能力】【牵引=经济体制改革】【市场=决定性作用】【时间表=2029完成改革任务、2035建成高水平市场经济体制】！",
      steps: [
        "盯准总目标：继续完善和发展中国特色社会主义制度，推进国家治理体系和治理能力现代化。",
        "抓牢牵引与出发点：以【经济体制改革】为牵引，以促进社会公平正义、增进人民福祉为出发点和落脚点。",
        "严查“市场作用”旧提法：必须是【决定性作用】，一旦出现十八届三中全会前的“基础性作用”，秒判错误！",
        "核对两张关键年份卡：2029 年中华人民共和国成立八十周年完成《决定》提出的改革任务；2035 年全面建成高水平社会主义市场经济体制。",
      ],
      pitfalls: [
        "旧词回魂坑：把市场在资源配置中的“决定性作用”暗改成“基础性作用”。",
        "2029 与 2035 互换坑：把 2029 年任务完成节点与 2035 年远景目标对调。",
        "改革脱离法治坑：宣称改革可突破法治底线——正确表述是“在法治下推进改革，在改革中完善法治”。",
      ],
      memoryHook: "经济牵引六坚持，放活管住定市场；二九交卷三五成，制度开放更敞亮！",
    },
    diagramSvg: svgChain4(
      "进一步全面深化改革核心路线（二十届三中/四中全会）",
      [
        ["总牵引", "经济体制改革"],
        ["核心关系", "市场决定+政府更好"],
        ["开放升级", "稳步制度型开放"],
        ["2029交卷", "建国80周年完成"],
      ],
      "六个坚持重大原则（必背防错）",
      "党的全面领导 · 以人民为中心 · 守正创新 · 制度建设为主线 · 全面依法治国 · 系统观念"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "二十届三中全会《决定》+四中全会五年规划精讲",
        platformNote: "B站公开课 · 全会公报逐条排雷",
        url: bili("超格 二十届三中全会 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "全面深化改革与“六个坚持”行测高频母题汇总",
        platformNote: "B站公开课 · 结构图解记忆",
        url: bili("马克 全面深化改革 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "包含 2026 浙江/福建关于二十届四中全会与全面深化改革真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 省考五年规划与“放得活、管得好”真题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-05",
    name: "以人民为中心与共同富裕",
    shortName: "人民与共富",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.34,
    armTwist: -0.19,
    elevation: 0.44,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "以人民为中心",
      "共同富裕",
      "人民福祉",
      "社会建设",
      "三明医改",
      "最多跑一次",
      "出生一件事",
      "三次分配",
      "分配制度",
      "民生",
      "社会公平正义",
    ],
    tldr: "共同富裕不是劫富济贫“平均主义”，而是先靠勤劳创新把蛋糕做大，再用初次、再分配、三次分配把蛋糕切好。",
    plainGuide: {
      intuition:
        "把社会财富想象成一个大蛋糕：初次分配看市场效率（按劳分配为主、多劳多得），再分配看政府托底（税收、社保、转移支付），三次分配靠社会自愿公益慈善（锦上添花，绝不能强制摊派）。核心目的是形成“橄榄型”中等收入大群体。",
      trigger5s:
        "看到“共同富裕 / 分配制度 / 民生改革（如三明医改、最多跑一次）”立刻锁定两把标尺：【是否鼓励勤劳致富而非平均主义】【三次分配是否标明自愿原则而非政府强制】！",
      steps: [
        "分清三次分配主体：初次分配=市场机制（重效率兼公平）；再分配=政府调节（税收/社保/转移支付）；三次分配=社会道德力量（自愿慈善公益）。",
        "牢记分配结构原则：坚持按劳分配为主体、多种分配方式并存；提高【劳动报酬】在初次分配中的比重，提高【居民收入】在国民收入分配中的比重。",
        "校准共富内涵：是全体人民共同富裕、物质和精神都富裕，不是少数人富裕，也不是整齐划一的平均主义和福利主义。",
        "关联民生治理典型：三明医改（医药卫生体制改革）、“最多跑一次”“高效办成一件事”（政务服务便民利民）均体现人民至上。",
      ],
      pitfalls: [
        "三次分配强制坑：选项称“通过行政命令强制高收入群体开展三次分配”——错！三次分配基于自愿原则。",
        "福利陷阱坑：宣称“通过大幅举债实行高福利兜底即可实现共同富裕”——错！要防止落入“福利主义”养懒汉陷阱，必须尽力而为、量力而行。",
        "只讲分不讲做坑：忽略“高质量发展做大蛋糕”是前提，把共富曲解为纯粹存量再分配。",
      ],
      memoryHook: "先做大再切好，初市再政三自愿；尽力而为量力行，不搞平均防懒汉！",
    },
    diagramSvg: svgLayers3(
      "共同富裕分配金字塔：把蛋糕做大 + 三次分配切好",
      ["第三次分配 · 社会自愿", "公益慈善志愿帮扶 · 绝非行政强制摊派"],
      ["再分配 · 政府精准调节", "税收 + 社保 + 转移支付 · 托底扩中调高"],
      ["初次分配 · 市场基础机制", "按劳分配为主体 · 提高居民与劳动报酬比重"],
      "总原则：尽力而为、量力而行 · 形成橄榄型分配格局"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "共同富裕与三次分配高频考点拆解（含三明医改等民生实例）",
        platformNote: "B站公开课 · 政治+经济双视角",
        url: bili("超格 共同富裕 三次分配 考公"),
      },
      {
        teacher: "李梦娇",
        title: "以人民为中心与保障改善民生必背金句与排雷点",
        platformNote: "B站公开课 · 民生专题速记",
        url: bili("李梦娇 共同富裕 分配制度"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 辽宁等省考“三明医改、最多跑一次、增进人民福祉”真题汇总",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "收入分配制度与共同富裕政治理论核心笔记",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-06",
    name: "全过程人民民主与协商民主",
    shortName: "全过程民主",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.39,
    armTwist: 0.12,
    elevation: -0.22,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "全过程人民民主",
      "协商民主",
      "人民代表大会",
      "政治建设",
      "人民当家作主",
      "根本政治制度",
      "基本政治制度",
      "基层群众自治",
      "民主监督",
    ],
    tldr: "民主不只在投票那一秒，而是选举、协商、决策、管理、监督全链条在线；人大是根本政治制度，协商民主是独特优势。",
    plainGuide: {
      intuition:
        "西方选举民主像“只管下单投票，售后全员失联”；全过程人民民主则是从提议案、坐下来商量（协商）、集体拍板（决策）、盯紧执行（管理）到打分追责（监督）全周期闭环。其中“有事好商量，众人的事情由众人商量”就是协商民主的灵魂。",
      trigger5s:
        "题干出现“全过程人民民主 / 协商民主 / 制度载体”3 秒核对三组定语：【本质属性=全过程人民民主】【重要制度载体=人民代表大会制度】【独特优势=协商民主】！",
      steps: [
        "区分“根本”与“基本”政治制度：【根本政治制度】只有 1 个——人民代表大会制度；【基本政治制度】有 3 个——中国共产党领导的多党合作和政治协商制度、民族区域自治制度、基层群众自治制度。",
        "背准五环节全链条：民主选举、民主协商、民主决策、民主管理、民主监督——构成最广泛、最真实、最管用的社会主义民主。",
        "识别人民政协性质：政协不是国家机关（不行使立法/行政/司法权），而是爱国统一战线组织和社会主义协商民主的重要渠道与专门协商机构。",
        "认清“民主的真谛”：有事好商量，众人的事情由众人商量；基层群众自治（村委会/居委会）同样不是基层政权机关。",
      ],
      pitfalls: [
        "“全民民主”偷换坑：把“全过程人民民主”写成“全民民主”——错！民主具有阶级性，我国是人民民主，对极少数敌对分子实行专政。",
        "政协/村委会定性坑：把人民政协写成“国家权力机关”或把村委会写成“基层人民政府派出机构”——经典送分雷！",
        "根本与基本混淆坑：把民族区域自治制度或政党制度错标为“根本政治制度”。",
      ],
      memoryHook: "人大根本三基本，政协统战非机关；选协决管监闭环，人民民主非全民！",
    },
    diagramSvg: svgChain4(
      "全过程人民民主 · 全链条闭环与制度体系",
      [
        ["民主选举", "人大代表源头"],
        ["民主协商", "独特优势灵魂"],
        ["决策管理", "科学落地执行"],
        ["民主监督", "权力阳光运行"],
      ],
      "1 根本 + 3 基本政治制度速判",
      "根本：人民代表大会制度 ｜ 基本：政党协商 · 民族区域自治 · 基层群众自治"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "全过程人民民主与协商民主核心制度体系精讲",
        platformNote: "B站公开课 · 政治建设高频考法",
        url: bili("超格 全过程人民民主 政治理论"),
      },
      {
        teacher: "李梦娇",
        title: "根本政治制度与三大基本政治制度避坑口诀",
        platformNote: "B站公开课 · 政协/人大/基层自治辨析",
        url: bili("李梦娇 根本政治制度 基本政治制度"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "政治建设、人民代表大会制度与社会主义民主政治真题合集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "全过程人民民主定语汇总与政协职能易错点清单",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-07",
    name: "全面依法治国与法治政府",
    shortName: "依法治国",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.44,
    armTwist: -0.2,
    elevation: 0.5,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "全面依法治国",
      "法治政府",
      "依宪治国",
      "依宪执政",
      "科学立法",
      "严格执法",
      "公正司法",
      "全民守法",
      "法治社会",
      "诚信合规",
      "信用中国",
    ],
    tldr: "依法治国首位是依宪治国，重点任务是法治政府，立法前提、执法关键、司法防线、守法基础四环相扣。",
    plainGuide: {
      intuition:
        "把全面依法治国看成一套社会法治操作系统：宪法是不可动摇的底层内核（依宪治国），立法部门写好高质量代码（前提），政府带头按规矩运行（关键与重点工程），法院检察院守住最后一道防火墙（防线），全体公民养成守法习惯（基础）。",
      trigger5s:
        "看见“全面依法治国 / 习近平法治思想”立刻秒排四字定位：【立法=前提】【执法=关键】【司法=防线】【守法=基础】，再验【重点任务=法治政府】【首要=依宪治国】！",
      steps: [
        "背准“十一个坚持”顶层锚点：坚持党对全面依法治国的领导（根本保证）、坚持以人民为中心、坚持中国特色社会主义法治道路。",
        "区分“三位一体”建设定位：法治国家是【目标】，法治政府是【重点任务和主体工程】，法治社会是【基础】。",
        "牢记十六字方针精准定语：科学立法（前提）、严格执法（关键）、公正司法（防线/最后一道防线）、全民守法（基础）。",
        "校准党法关系与德法关系：党领导立法、保证执法、支持司法、带头守法；坚持依法治国与以德治国相结合（法治是成文道德，道德是内心法律）。",
      ],
      pitfalls: [
        "重点任务错配坑：把“公正司法”错标成全面依法治国的重点任务——重点任务和主体工程是【法治政府】！",
        "以德代法/轻德重法坑：认为法治可以完全取代道德教化，或认为道德约束力高于法律强制力。",
        "宪法地位低估坑：漏掉“坚持依法治国首先要坚持依宪治国，坚持依法执政首先要坚持依宪执政”。",
      ],
      memoryHook: "依宪首要法政重，立前执关司防线；全民守法筑基石，法德并举党领先！",
    },
    diagramSvg: svgChain4(
      "全面依法治国十六字方针 · 精准定位防错链",
      [
        ["科学立法", "前提 · 良法善治"],
        ["严格执法", "关键 · 法治政府"],
        ["公正司法", "防线 · 公平正义"],
        ["全民守法", "基础 · 法治社会"],
      ],
      "法治建设“三位一体”角色定位",
      "法治国家（目标） · 法治政府（重点任务与主体工程） · 法治社会（构筑基础）"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "习近平法治思想与全面依法治国高频母题精析",
        platformNote: "B站公开课 · 十一个坚持与定位词",
        url: bili("超格 全面依法治国 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "法治政府建设与依法治国十六字方针考公速记",
        platformNote: "B站公开课 · 结合行政法联动记忆",
        url: bili("马克 全面依法治国 法治政府"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 福建行测政治理论“全面依法治国”专题最新真题与解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "安徽/国考依法治国、信用中国合规经营及宪法相关真题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zz-08",
    name: "党的自我革命与跳出历史周期率",
    shortName: "自我革命",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.49,
    armTwist: 0.2,
    elevation: -0.46,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "自我革命",
      "跳出历史周期率",
      "让人民来监督政府",
      "全面从严治党",
      "党建与党史",
      "党章党纪",
      "中国共产党纪律处分条例",
      "中央八项规定",
      "纪律建设",
      "关键少数",
      "四个全面",
      "思想建党",
      "不敢腐",
      "作风问题",
      "两个确立",
      "两个维护",
      "四个服从",
    ],
    tldr: "窑洞对给出“人民监督”第一答案，新时代给出“自我革命”第二答案；政治建设统领全局，思想建党解决总开关，三不腐一体推进。",
    plainGuide: {
      intuition:
        "任何百年大组织都面临“由盛转衰”的熵增魔咒（历史周期率）。外部监督就像定期请群众体检（毛泽东窑洞对“让人民来监督政府”），内部免疫系统就是刀刃向内的【自我革命】（第二个答案），内外双保险才能永葆青春。",
      trigger5s:
        "看到“跳出历史周期率 / 全面从严治党 / 党纪条例 / 八项规定 / 三不腐”，立刻调出党建四张牌：【双答案】【政治建设首位】【思想建党总开关】【三不腐一体推进】！",
      steps: [
        "记牢跳出历史周期率“两个答案”：第一个答案是【让人民来监督政府】（外在监督）；第二个答案是【自我革命】（内在自觉），二者相辅相成。",
        "排准新时代党建六大建设定位：【政治建设】为统领（首位）；【思想建设】是基础性建设（解决世界观人生观价值观“总开关”）；【组织建设】抓“关键少数”与基层战斗堡垒；【作风建设】核心是保持党同人民群众血肉联系（中央八项规定是徙木立信之举）；【纪律建设】是治本之策；【制度建设】贯穿其中。",
        "分清“三不腐”功能分工：【不敢腐】（震慑/高压反腐）、【不能腐】（制度笼子/监督制约）、【不想腐】（思想觉悟/新时代廉洁文化），三者同时发力、同向发力、综合发力。",
        "核对党纪与民主集中制：“四个服从”中核心是全党服从中央；党内六大纪律为政治、组织、廉洁、群众、工作、生活纪律，【政治纪律】是最重要、最根本、最关键的纪律。",
      ],
      pitfalls: [
        "“首位”张冠李戴坑：把“思想建设”或“纪律建设”说成党的建设的统领/首位——统领和首位永远是【党的政治建设】！",
        "三不腐顺序割裂坑：宣称“先彻底实现不敢腐，再依次推进不能腐和不想腐”——错！必须一体推进、贯通融合。",
        "党纪处分种类混淆坑：党员纪律处分五种为【警告、严重警告、撤销党内职务、留党察看、开除党籍】，没有“记过/降级/撤职”（那是政务处分）！",
      ],
      memoryHook: "外靠人民内自革，政治统领思想核；三不一体非分步，五种党纪别混政！",
    },
    diagramSvg: svgCompare(
      "跳出历史周期率“两个答案”与全面从严治党双擎",
      "第一答案 · 外部监督",
      ["毛泽东延安“窑洞对”", "核心：让人民来监督政府", "路径：全过程民主+群众路线"],
      "第二答案 · 自我革命",
      ["新时代刀刃向内免疫系统", "统领：党的政治建设摆首位", "机制：不敢·不能·不想一体"],
      "双擎",
      "党纪五处分：警告·严重警告·撤销党内职务·留党察看·开除党籍"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "党建与自我革命专项：党章党纪+三不腐+八项规定真题精讲",
        platformNote: "B站公开课 · 2025/2026国省考高频模块",
        url: bili("超格 自我革命 全面从严治党 政治理论"),
      },
      {
        teacher: "李梦娇",
        title: "党纪处分条例与党建六大建设必考口诀对比",
        platformNote: "B站公开课 · 区分党纪与政务处分",
        url: bili("李梦娇 党章 党纪处分 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025 国考/江苏/辽宁关于自我革命、窑洞对、党纪条例与思想建党全套真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 省考中央八项规定精神与党的作风建设最新真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  // ======================== TIER 3 · 细分专题行星体 (6颗) ========================
  {
    id: "zz-09",
    name: "新发展格局与全国统一大市场",
    shortName: "新发展格局",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.55,
    armTwist: -0.27,
    elevation: 0.62,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "新发展格局",
      "全国统一大市场",
      "双循环",
      "国内大循环",
      "必须统筹",
      "区域发展协调性",
      "雄安新区",
      "金融",
      "经济建设",
      "政策与经济理论",
      "逆周期调节",
    ],
    linkedQuestionIds: ["xc-zz-03"],
    tldr: "双循环不是关门自嗨，而是把国内统一大市场做成强磁场，以国内大循环为主体、国内国际双循环相互促进。",
    plainGuide: {
      intuition:
        "以前外贸像“两头在外”（原料进口、产品全靠出口），国际一感冒咱们就打喷嚏；现在先把 14 亿人的【全国统一大市场】打通（拆掉地方保护围墙），让内需和创新自主转起来（国内大循环为主体），同时敞开大门吸引全球顶尖要素（双循环相互促进）。",
      trigger5s:
        "遇到“新发展格局 / 双循环 / 统一大市场 / 五个必须统筹 / 区域协调”题，先排两颗雷：①把双循环曲解为“封闭内循环”；②允许地方保护与“内卷式”恶性招商竞争！",
      steps: [
        "背准核心定义：以【国内大循环】为主体、国内国际双循环相互促进——本质特征是实现高水平的【自立自强】，最关键是实现经济循环的畅通无阻。",
        "抓牢全国统一大市场“五统一、一开放”核心方向：破除地方保护、市场分割和“内卷式”竞争，规范地方招商引资法规制度。",
        "记中央经济工作会议【五个必须统筹】：有效市场和有为政府、总供给和总需求、培育新动能和更新旧动能、做优增量和盘活存量、提升质量和做大总量。",
        "联动区域协调与金融服务：京津冀（高标准建设雄安新区）、长三角、粤港澳大湾区、长江经济带、黄河流域协调发展；金融必须服务实体经济，守住不发生系统性金融风险底线。",
      ],
      pitfalls: [
        "封闭内循环坑：把“以国内大循环为主体”歪曲成“降低对外开放水平、闭门造车”。",
        "宏观政策方向反向坑：把“适度宽松的货币政策”错配成“上调存款准备金率 / 提高利率”（上调准备金率是紧缩，降准降息才是宽松！）。",
        "统一大市场=消灭特色坑：建设全国统一大市场不是搞行政垄断或计划统购，而是统一基础制度规则、破除地方壁垒。",
      ],
      memoryHook: "内主外促非闭门，破除分割建统一；五个统筹抓平衡，降准降息叫宽松！",
    },
    diagramSvg: svgLoop(
      "双循环新发展格局 · 全国统一大市场引擎",
      "国内大循环",
      "为主体 · 统一大市场",
      "国际大循环",
      "高水平制度型开放",
      "强内需吸引全球要素",
      "外循环倒逼产业升级",
      "本质特征：高水平自立自强 · 破除地方保护与内卷式竞争"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "中央经济工作会议+全国统一大市场+五个必须统筹精讲",
        platformNote: "B站公开课 · 经济理论必考热点",
        url: bili("超格 全国统一大市场 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "新发展格局与宏观财政货币政策逆周期调节专题",
        platformNote: "B站公开课 · 降准降息秒辨",
        url: bili("马克 新发展格局 货币政策"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025 辽宁“五个必须统筹”与国考金融高质量发展真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 福建行测区域发展协调性与雄安新区建设真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-10",
    name: "科技自立自强与教育科技人才一体",
    shortName: "科教人才一体",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.6,
    armTwist: 0.28,
    elevation: -0.58,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "科技自立自强",
      "科技体制改革",
      "教育科技人才",
      "科技创新",
      "产业出题、科技答题",
      "科创高地",
      "基础研究",
      "卡脖子",
      "新型举国体制",
    ],
    tldr: "教育出人、科技出招、人才领跑，三者是现代化基础性战略性支撑；企业当创新主体，打赢关键核心技术攻坚战。",
    plainGuide: {
      intuition:
        "把国家科技突围比作一场硬核电竞比赛：教育是青训营（育苗），人才是王牌选手（第一资源），科技是绝杀技能（第一生产力），创新是驱动引擎（第一动力）。三张牌打成一套连招，关键是让贴近战场的【企业】出题并挑大梁！",
      trigger5s:
        "见到“教育科技人才 / 科技体制改革 / 关键核心技术”秒对三组“第一”：【科技=第一生产力】【人才=第一资源】【创新=第一动力】，并确认【企业】是科技创新主体！",
      steps: [
        "背准“三个第一”与总定位：科技是第一生产力、人才是第一资源、创新是第一动力；教育、科技、人才是中国式现代化的【基础性、战略性支撑】。",
        "明确创新主体分工：强化【企业】科技创新主体地位（“产业出题、科技答题”），发挥【新型举国体制】优势攻克原创性引领性“卡脖子”难题。",
        "抓准基础研究地位：加强【基础研究】是实现高水平科技自立自强的迫切要求，是建设世界科技强国的必由之路（绝不能因为见效慢就压缩基础研究）。",
        "校准科技人才评价导向：破“四唯”（唯论文、唯职称、唯学历、唯奖项），建立以创新能力、质量、实效、贡献为导向的评价体系。",
      ],
      pitfalls: [
        "主体错位坑：把“高校和科研院所”说成市场化科技创新的唯一主体，忽略【企业】的科技创新主体地位。",
        "“三个第一”混搭坑：把“人才”错标为“第一动力”，或把“创新”错标为“第一资源”。",
        "急功近利坑：选项宣称“应把资金全部转向短期见效的应用研发，减少基础研究投入”——100% 违背国家科技战略。",
      ],
      memoryHook: "科产人资创动力，基础研究筑根基；企业出题又主导，破除四唯拼实绩！",
    },
    diagramSvg: svgEngine(
      "教育 · 科技 · 人才三位一体战略支撑闭环",
      ["教育 · 筑基育苗", "科技 · 第一生产力", "人才 · 第一资源"],
      "总定位",
      "基础性战略支撑",
      "创新是第一动力",
      ["企业主体 · 产业出题", "基础研究 · 从0到1", "破除四唯 · 贡献导向"],
      "核心抓手：健全新型举国体制 · 打赢关键核心技术攻坚战"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "深化科技体制改革与教育科技人才一体化高频真题精析",
        platformNote: "B站公开课 · 2025/2026国考命题热点",
        url: bili("超格 科技体制改革 教育科技人才"),
      },
      {
        teacher: "小黑公考",
        title: "科技自立自强与破“四唯”时政考点一课通",
        platformNote: "B站公开课 · 精准区分三个第一",
        url: bili("小黑 科技自立自强 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考副省级“深化科技体制改革、打造科创高地”真题详解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 福建“产业出题、科技答题”未来产业与科创真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-11",
    name: "乡村振兴与农业强国",
    shortName: "农业强国",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.64,
    armTwist: -0.16,
    elevation: 0.34,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "乡村振兴",
      "农业强国",
      "三农",
      "粮食安全",
      "千万工程",
      "农村现代化",
      "耕地红线",
      "五大振兴",
      "脱贫攻坚",
    ],
    tldr: "强国必先强农：守牢 18 亿亩耕地与粮食安全底线、不发生规模性返贫底线，学用“千万工程”经验推进五大振兴。",
    plainGuide: {
      intuition:
        "国家现代化要是少了农村就像一条腿走路。建设农业强国先守住两条保命底线（饭碗端牢自己手里 + 脱贫户不返贫），再给农业插上科技和装备两只翅膀（藏粮于地、藏粮于技），照着浙江“千万工程”样板把乡村建美、产业做活。",
      trigger5s:
        "看见“农业强国 / 三农 / 乡村振兴 / 千万工程”秒核四锚点：【两底线（粮食安全+不规模性返贫）】【双轮驱动（科技+改革）】【五个振兴（产业首位）】【农村土地三权分置】！",
      steps: [
        "背准“两条底线”：确保国家【粮食安全】（守牢 18 亿亩耕地红线，严防耕地“非农化”“非粮化”）、确保【不发生规模性返贫致贫】。",
        "记牢“五大振兴”与排序：产业振兴（重中之重/首要）、人才振兴、文化振兴、生态振兴、组织振兴。",
        "辨清农村土地“三权分置”：【所有权】归农村集体、【承包权】归农户（二轮延包再延长 30 年）、【经营权】可依法流转——绝不能把所有权写成归农户私有！",
        "抓准《加快建设农业强国规划（2024—2035 年）》重点：以科技创新和深化农村改革为双轮驱动，学习运用“千万工程”经验建设宜居宜业和美乡村。",
      ],
      pitfalls: [
        "土地所有权私有化坑：把农村土地所有权写成“归承包农户所有”——农村土地除法律规定属于国家所有外，属于【农民集体所有】！",
        "宅基地买卖坑：宣称“允许城里人随意购买农村宅基地建别墅”——严禁城里人下乡利用农村宅基地建别墅大院和私人会馆。",
        "重硬件轻产业坑：把乡村振兴简单等同于拆旧建新搞形象工程，忽略【产业振兴】是重中之重。",
      ],
      memoryHook: "粮安返贫两底线，千万工程和美村；所有集体包归户，产业振兴最核心！",
    },
    diagramSvg: svgLayers3(
      "加快建设农业强国（2024-2035）· 底线与动力架构",
      ["五大振兴协同推进", "产业(重中之重) · 人才 · 文化 · 生态 · 组织"],
      ["双轮驱动 + 千万工程经验", "藏粮于地藏粮于技 · 三权分置(集体所有/农户承包/放活经营)"],
      ["两条不可逾越的保命底线", "①确保国家粮食安全(18亿亩耕地红线)  ②不发生规模性返贫"],
      "核心定位：坚持把解决好“三农”问题作为全党工作重中之重"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "一号文件+《加快建设农业强国规划(2024-2035)》三农考点串讲",
        platformNote: "B站公开课 · 2026国考最新命题热点",
        url: bili("超格 农业强国 乡村振兴 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "农村土地三权分置与千万工程行测常识/政治双杀",
        platformNote: "B站公开课 · 易错三农法规梳理",
        url: bili("马克 乡村振兴 三权分置 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考《加快建设农业强国规划(2024-2035)》及 2025 辽宁千万工程真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 福建行测农业农村现代化与乡村全面振兴真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-12",
    name: "绿水青山与“双碳”生态文明",
    shortName: "双碳生态文明",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.69,
    armTwist: 0.3,
    elevation: -0.7,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "绿水青山",
      "金山银山",
      "双碳",
      "碳达峰",
      "碳中和",
      "生态文明建设",
      "人与自然",
      "生命共同体",
      "水安全",
      "绿色低碳",
      "先立后破",
    ],
    linkedQuestionIds: ["xc-zz-04"],
    tldr: "2030 碳达峰、2060 碳中和不是盲目“运动式减碳”，而是坚持先立后破、山水林田湖草沙一体化系统治理。",
    plainGuide: {
      intuition:
        "很多人把“双碳”误会成突然拉闸限电不让发展；恰恰相反，绿水青山就是金山银山——新能源、绿色制造本身就是新赛道！而且转轨必须“先立后破”：先把风电光伏和储能立稳，再有序退出高碳煤电，手里饭碗不能先砸了。",
      trigger5s:
        "看见“碳达峰 / 碳中和 / 生态文明 / 人与自然 / 水安全”秒抓三铁律：【2030 达峰 + 2060 中和】【先立后破防运动式减碳】【保护生态就是保护生产力】！",
      steps: [
        "锁死双碳时间表：力争【2030 年前】实现碳达峰，努力争取【2060 年前】实现碳中和；这是党中央重大战略决策，也是对国际社会的庄严承诺。",
        "理解“先立后破”辩证法：立足我国“富煤贫油少气”的能源资源禀赋，绝不能搞“运动式减碳”“碳冲锋”，不能把传统能源饭碗提前扔掉。",
        "背准系统治理观：坚持【山水林田湖草沙】一体化保护和系统治理；治水坚持“节水优先、空间均衡、系统治理、两手发力”十六字思路。",
        "牢记生态法治红线：用最严格制度最严密法治保护生态环境，坚持【生态保护红线、环境质量底线、资源利用上线】。",
      ],
      pitfalls: [
        "达峰中和年份记反坑：把 2030 达峰、2060 中和写成 2035/2050，或把“碳达峰”（排放见顶不再增）误解为“零排放”。",
        "极端环保坑：宣称“保护生态就必须牺牲经济增长、一刀切关停所有传统能源”——错！正确逻辑是协同推进降碳、减污、扩绿、增长。",
        "单要素治理坑：头痛医头、脚痛医脚，违背山水林田湖草沙生命共同体整体性原则。",
      ],
      memoryHook: "三零达峰六零和，先立后破不盲撤；山水林田湖草沙，降碳减污扩绿增！",
    },
    diagramSvg: svgChain4(
      "生态文明与“双碳”战略 · 协同推进路径",
      [
        ["能源转型", "先立后破稳推进"],
        ["2030年前", "实现碳达峰见顶"],
        ["系统治理", "山水林田湖草沙"],
        ["2060年前", "实现碳中和目标"],
      ],
      "习近平生态文明思想考场排雷铁律",
      "协同推进降碳、减污、扩绿、增长 ｜ 治水十六字：节水优先·空间均衡·系统治理·两手发力"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "双碳战略与生态文明思想高频母题（含水安全与系统治理）",
        platformNote: "B站公开课 · 政治+马哲综合考点",
        url: bili("超格 双碳 生态文明 政治理论"),
      },
      {
        teacher: "李梦娇",
        title: "绿水青山与“双碳”年份口诀及先立后破辩证题",
        platformNote: "B站公开课 · 一图秒记双碳",
        url: bili("李梦娇 碳达峰 碳中和 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 浙江/广东碳达峰碳中和与人与自然生命共同体真题详解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "2026 广东政治理论“水安全”治水思路最新真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  {
    id: "zz-13",
    name: "文化自信与“两个结合”",
    shortName: "两个结合",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.73,
    armTwist: -0.29,
    elevation: 0.68,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "文化自信",
      "两个结合",
      "第二个结合",
      "文化建设",
      "中华优秀传统文化",
      "廉洁文化",
      "文化强国",
      "文明新形态",
      "五个突出特性",
    ],
    tldr: "“第一个结合”对接中国具体实际，“第二个结合”对接中华优秀传统文化，是又一次思想解放，筑牢文化主体性。",
    plainGuide: {
      intuition:
        "马克思主义好比种子，中国土壤是中华五千多年文明。只有“第一个结合”（接地气看现实）还不够，“第二个结合”（接文脉融传统）让马克思主义扎深根、中华优秀传统文化焕新生，化学反应生出既现代又地道的中国式现代化文化形态！",
      trigger5s:
        "见到“两个结合 / 习近平文化思想 / 中华文明突出特性”立刻调出 3 组硬核词：【第二个结合=又一次思想解放】【五大特性=连续/创新/统一/包容/和平】【文化自信=更基础更广泛更深厚】！",
      steps: [
        "分清“两个结合”：第一结合=马克思主义基本原理同【中国具体实际】相结合；第二结合=同【中华优秀传统文化】相结合（“又一次的思想解放”，巩固了文化主体性）。",
        "背准中华文明【五个突出特性】：连续性、创新性、统一性、包容性、和平性——注意高频题常把特性和含义错配！",
        "牢记【创造性转化、创新性发展】（“两创”方针）：转化侧重改造形式赋予时代内涵，发展侧重补充拓展完善使之发扬光大；绝不是复古照搬，也不是历史虚无主义。",
        "认准【四个自信】地位关系：文化自信是更基础、更广泛、更深厚的自信，是一个国家、一个民族发展中最基本、最深沉、最持久的力量。",
      ],
      pitfalls: [
        "复古主义与虚无主义两极坑：宣称“中华传统文化全部都是精华应原样照搬”或“传统文化已过时应彻底抛弃”——均错！必须是“优秀”传统文化 + “两创”。",
        "“两个结合”对象漏字坑：漏掉“优秀”二字写成“同中国传统文化相结合”——行测政治理论极其抠字眼！",
        "五大特性含义张冠李戴坑：把“从根本上决定了中华民族必然走自己的路”（连续性）张冠李戴成包容性或创新性。",
      ],
      memoryHook: "一结实际二结文，又一解放筑主体；连创统包和五性，取其精华搞两创！",
    },
    diagramSvg: svgLoop(
      "“两个结合”思想化学反应与文化主体性",
      "马克思主义",
      "魂脉 · 基本原理",
      "中华优秀传统文化",
      "根脉 · 五大突出特性",
      "结合中国具体实际(第一)",
      "又一次思想解放(第二)",
      "五大特性：连续性 · 创新性 · 统一性 · 包容性 · 和平性"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "习近平文化思想与“两个结合”中华文明五大特性精讲",
        platformNote: "B站公开课 · 魂脉与根脉高频考法",
        url: bili("超格 两个结合 习近平文化思想"),
      },
      {
        teacher: "李梦娇",
        title: "文化自信、两创方针与五大突出特性速记口诀",
        platformNote: "B站公开课 · 避免漏字丢分",
        url: bili("李梦娇 两个结合 五大特性"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 辽宁“两个结合”与安徽“新时代廉洁文化建设”真题详解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "习近平文化思想与中华文明五大突出特性对照讲义",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-14",
    name: "总体国家安全观与底线思维",
    shortName: "国家安全观",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.77,
    armTwist: 0.21,
    elevation: -0.45,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "总体国家安全观",
      "国家安全",
      "底线思维",
      "政治安全",
      "人民安全",
      "建军一百年",
      "世界一流军队",
      "粮食安全",
      "水安全",
      "黑天鹅",
      "灰犀牛",
    ],
    tldr: "以人民安全为宗旨、以政治安全为根本、以经济安全为基础；统筹发展和安全，既防黑天鹅又防灰犀牛。",
    plainGuide: {
      intuition:
        "如果高质量发展是踩油门向前冲，国家安全就是刹车系统和防撞气囊。总体国家安全观把“大安全”拼成一张无缝盾牌：最核心是【政治安全】（根本），最温暖是【人民安全】（宗旨），强军兴军则是硬核压舱石（2027 建军一百年奋斗目标）。",
      trigger5s:
        "看见“总体国家安全观 / 国家安全 / 建军一百年”秒刷五词定语表：【人民=宗旨】【政治=根本】【经济=基础】【军事科技文化社会=保障】【国际安全=依托】，严防互换！",
      steps: [
        "背死“五大要素”铁配对：人民安全（宗旨）、政治安全（根本）、经济安全（基础）、军事科技文化社会安全（保障）、促进国际安全（依托）。",
        "掌握风险防御两动物隐喻：【黑天鹅】=小概率、突发性、颠覆性意外事件；【灰犀牛】=大概率、隐患早已显现却常被忽视的系统性危机——都要严防死守。",
        "牢记国防强军时间节点：如期实现【建军一百年奋斗目标】（2027 年），到 2035 年基本实现国防和军队现代化，到本世纪中叶全面建成世界一流军队。",
        "坚持【底线思维和极限思维】：统筹高质量发展和高水平安全，国家安全是中国式现代化行稳致远的重要基础。",
      ],
      pitfalls: [
        "宗旨与根本互换坑：把“人民安全”错说成“根本”，或把“政治安全”错说成“基础”——考场最高频挖坑点！",
        "安全与发展对立坑：把“统筹发展和安全”歪曲成“为了绝对安全可以暂停发展”，或只顾发展不管安全。",
        "黑天鹅与灰犀牛混淆坑：把早已积累的房地产/地方债隐患当成“黑天鹅”（应为灰犀牛）。",
      ],
      memoryHook: "民宗政根经基础，军科文社保外依；黑鹅突发灰犀久，二七建军强国盾！",
    },
    diagramSvg: svgHub5(
      "总体安全观",
      "关键在总体",
      ["人民安全·宗旨", "政治安全·根本", "经济安全·基础", "军科文社·保障", "国际安全·依托"],
      "风险双预警",
      ["黑天鹅事件", "小概率突发意外"],
      ["灰犀牛风险", "大概率显性隐患"],
      "统筹高质量发展与高水平安全 · 2027建军百年目标"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "总体国家安全观五大要素+国防强军目标高频定语排雷",
        platformNote: "B站公开课 · 每年必考定语配对",
        url: bili("超格 总体国家安全观 政治理论"),
      },
      {
        teacher: "马克公考",
        title: "底线思维、黑天鹅灰犀牛与建军一百年真题精析",
        platformNote: "B站公开课 · 结合时政母题",
        url: bili("马克 总体国家安全观 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 安徽行测“如期实现建军一百年奋斗目标”政治理论真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "国家安全与水安全/粮食安全底线思维专题真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },

  // ======================== TIER 4 · 外环边疆细节微星 (5颗) ========================
  {
    id: "zz-15",
    name: "马克思主义哲学唯物论与辩证法",
    shortName: "唯物辩证法",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.82,
    armTwist: -0.33,
    elevation: -0.78,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "唯物辩证法",
      "马哲原理",
      "矛盾",
      "辩证",
      "问题导向",
      "先立后破",
      "扬弃",
      "对立统一",
      "量变质变",
      "否定之否定",
      "主要矛盾",
      "具体问题具体分析",
    ],
    linkedQuestionIds: ["xc-zz-04"],
    tldr: "唯物论讲“物质决定意识，规律客观可利用”；辩证法抓住矛盾（对立统一）这个实质核心，看问题一分为二、抓重点、先立后破。",
    plainGuide: {
      intuition:
        "考公考马哲从不背枯燥黑话，而是拿一句时政金句或古诗词考你背后的哲学骨架！比如“先立后破”考【辩证否定观（扬弃）】，“坚持问题导向”考【矛盾的普遍性与客观性】，“因地制宜”考【矛盾的特殊性—具体问题具体分析】。",
      trigger5s:
        "题干给出习近平总书记金句或古语问“体现的哲学原理”→ 3 秒按关键词对号入座：【问题/一分为二=矛盾】【因地制宜/对症下药=矛盾特殊性】【抓牛鼻子=主要矛盾】【先立后破=辩证否定/扬弃】【积微成著=量变质变】！",
      steps: [
        "唯物论避坑铁律：规律是客观的，人只能【认识和利用】规律，绝不能“创造、改变、消灭”规律！意识能动作用必须通过实践才能转化为物质力量。",
        "吃透辩证法核心——对立统一规律（矛盾）：①普遍性（时时有、事事有→坚持问题导向）；②特殊性（因地制宜→具体问题具体分析，是马克思主义活的灵魂）；③主次矛盾（牵牛鼻子/重中之重→办事情抓重点）；④矛盾主次方面（九个指头与一个指头→看性质分主流支流）。",
        "辨清质量互变与否定之否定：量变是必要准备、质变是必然结果（警惕“只要量变就必然质变”——必须达到“度”）；辩证否定是“扬弃”（既克服又保留，不是全盘肯定或全盘否定）。",
        "快速排除唯心论选项：凡出现“心外无物”“存在即被感知”“理在事先”等，归类为主观/客观唯心主义。",
      ],
      pitfalls: [
        "主矛盾 vs 主要方面傻傻分不清：记住“做事情、抓重点、中心任务”选【主要矛盾】；“看性质、评好坏、主流支流”选【矛盾主要方面】！",
        "改造规律坑：选项写“充分发挥主观能动性改造和创新客观规律”——100% 错！规律只能尊重和利用，不能改造。",
        "形而上学否定坑：把“先立后破”误解为“彻底抛弃旧事物”（形而上学否定观），正解是辩证否定（扬弃）。",
      ],
      memoryHook: "规律客观不可改，做事主矛看性面；问题导向普遍性，因地制宜特殊显！",
    },
    diagramSvg: svgMatrix6(
      "考公马哲高频金句 → 唯物论与辩证法秒配表",
      [
        ["先立后破 / 批判继承", "辩证否定观（扬弃）"],
        ["问题导向 / 居安思危", "矛盾普遍性 · 客观性"],
        ["因地制宜 / 一把钥匙", "矛盾特殊性 · 具体分析"],
        ["牵牛鼻子 / 经济牵引", "抓主要矛盾（办事情）"],
        ["瑕不掩瑜 / 总体向好", "抓主要方面（看性质）"],
        ["滴水穿石 / 循序渐进", "量变质变 · 坚持适度"],
      ],
      "铁律：规律只能认识和利用，严禁出现“创造/改变/消灭规律”"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "马哲唯物论与辩证法母题课：15分钟搞定主次矛盾与扬弃",
        platformNote: "B站公开课 · 结合2025/2026国考真题",
        url: bili("超格 马哲 唯物辩证法 政治理论"),
      },
      {
        teacher: "李梦娇",
        title: "马克思主义哲学口诀秒杀：主矛主面+古诗词对应",
        platformNote: "B站公开课 · 零基础听懂马哲",
        url: bili("李梦娇 马哲 辩证法 口诀"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/浙江/辽宁“坚持问题导向”“现代化共性个性”“人与自然”全部马哲真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "马哲高频原理与领导人金句映射速查表",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-16",
    name: "认识论与实践真理标准",
    shortName: "实践与认识论",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: 0.34,
    elevation: 0.82,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "认识论",
      "实践",
      "真理",
      "世界观",
      "方法论",
      "教义",
      "教条",
      "调查研究",
      "实事求是",
      "感性认识",
      "理性认识",
      "哲学",
    ],
    tldr: "实践是认识的唯一来源和检验真理的唯一标准；认识呈“实践—认识—再实践”螺旋上升，真理客观且具体有条件。",
    plainGuide: {
      intuition:
        "想知道梨子甜不甜，光听别人讲（间接经验）只是辅助，亲自咬一口（实践）才是认识的根本来源。同时“没有调查就没有发言权”——实践出真知，而且理论不是一成不变的死教条，会随着实践演进不断迭代升级。",
      trigger5s:
        "看见“实践 / 调查研究 / 恩格斯名言‘不是教义而是方法’ / 真理与谬误”立刻验三条铁律：【实践是唯一来源和唯一检验标准】【真理客观、具体、有条件】【认识具有反复性与无限性】！",
      steps: [
        "区分“来源”与“途径”：获得认识的【唯一来源】是实践；但获得认识的【途径】有两条——直接经验（亲自做）和间接经验（读书学习），千万别把“读书”当成来源！",
        "理解认识两次飞跃：第一次是从【感性认识】上升到【理性认识】（去粗取精、去伪存真）；第二次是从理性认识回到【实践】（意义更重大，改造世界）。",
        "吃透真理三大特征：①【客观性】（内容客观，真理面前人人平等，不因权威/多数人同意而改变）；②【绝对性与相对性统一】；③【具体性与条件性】（真理跨出适用范围一步就变谬误）。",
        "识别“马克思主义不是教条而是行动指南”：反对本本主义、教条主义，坚持理论联系实际、与时俱进。",
      ],
      pitfalls: [
        "来源与途径混淆坑：选项写“书本知识与实践都是认识的来源”——错！实践是【唯一】来源，书本只是获取途径。",
        "真理永恒不变坑：宣称“真理放之四海而皆准、永远不会发展”——忽略真理的条件性与相对性。",
        "检验标准多元化坑：称“权威论断、逻辑自洽或多数人共识可以作为检验真理的标准”——【实践】是检验真理的唯一标准！",
      ],
      memoryHook: "来源唯一在实践，途径直接加书卷；真理客观有边界，螺旋上升无终点！",
    },
    diagramSvg: svgChain4(
      "辩证唯物主义认识论 · 螺旋上升闭环",
      [
        ["实践出发", "唯一来源与动力"],
        ["感性→理性", "第一次飞跃深化"],
        ["回到实践", "第二次飞跃改造"],
        ["检验真理", "唯一标准再循环"],
      ],
      "高频排雷：区分“唯一来源”与“两条途径”",
      "认识来源=实践（唯一） ｜ 获得途径=直接经验+间接经验 ｜ 真理=客观·具体·有条件"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "马哲认识论与真理观精讲：如何秒杀实践检验标准母题",
        platformNote: "B站公开课 · 结合恩格斯方法论真题",
        url: bili("超格 马哲 认识论 实践 真理"),
      },
      {
        teacher: "马克公考",
        title: "认识论高频陷阱辨析（来源vs途径、绝对真理vs相对真理）",
        platformNote: "B站公开课 · 短小精悍排雷",
        url: bili("马克 马哲 认识论 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考副省级“恩格斯：马克思的整个世界观不是教义而是方法”真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "认识论与实践真理标准专项讲义与易错题库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-17",
    name: "历史唯物主义与社会基本矛盾",
    shortName: "唯物史观",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.9,
    armTwist: -0.19,
    elevation: -0.56,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "唯物史观",
      "历史唯物主义",
      "经济基础",
      "上层建筑",
      "生产力",
      "生产关系",
      "人民群众",
      "社会存在",
      "社会意识",
      "宪法",
      "社会基本矛盾",
    ],
    tldr: "生产力决定生产关系，经济基础决定上层建筑；宪法制度改革属于调整上层建筑，人民群众才是历史的真正创造者。",
    plainGuide: {
      intuition:
        "把人类社会看成一栋三层大楼：最底层地基是【生产力】（工具与科技），中间承重墙是【生产关系/经济基础】（分配与产权制度），顶层装修与规则是【上层建筑】（宪法、法律、政府机构、意识形态）。地基升级了，中间和顶层就必须跟着改革适配！",
      trigger5s:
        "看见“宪法修改 / 机构改革 / 经济基础与上层建筑 / 人民群众创造历史 / 社会意识相对独立性”秒定楼层：【产权分配改=生产关系】【法律机构文化改=上层建筑】！",
      steps: [
        "快速判层不出错：科技/劳动者/工具→【生产力】；所有制/分配制/市场体制→【生产关系（总和=经济基础）】；法律/宪法/政府机构/政治体制/思想道德→【上层建筑】。",
        "把握社会存在与社会意识：社会存在决定社会意识，但社会意识具有【相对独立性】（可能落后于也可能超前于社会存在，且能反作用于社会存在）。",
        "牢记历史主体铁律：【人民群众】是社会历史的创造者（物质财富创造者、精神财富创造者、社会变革决定力量）；英雄人物只能起重要作用，绝不能决定历史发展基本趋势。",
        "认清改革的实质：社会主义改革是社会主义制度的自我完善和发展，直接动力是解决社会基本矛盾（非对抗性矛盾）。",
      ],
      pitfalls: [
        "“社会意识同步变化”坑：宣称“经济一发展，社会意识就必然同步立刻提升”——错！忽略社会意识的相对独立性与不完全同步性。",
        "法律机构归类坑：把修改宪法、调整国务院机构错当成“调整生产关系”——宪法与国家机构属于【上层建筑】！",
        "英雄史观坑：把“杰出历史人物”捧成历史发展的决定力量——只有【人民群众】才是决定力量。",
      ],
      memoryHook: "地基生产产关系，上层法政与意识；宪改机构调上层，人民群众定历史！",
    },
    diagramSvg: svgLayers3(
      "历史唯物主义三层社会大厦 · 改革精准分层",
      ["上层建筑（法律·宪法·政府机构·意识形态）", "如修宪、机构改革、法治建设 → 适应经济基础变化"],
      ["经济基础 = 生产关系总和（所有制·分配·市场体制）", "如新型生产关系、要素市场化改革 → 适应生产力跃升"],
      ["最底层决定力量：生产力（劳动者·工具·科技）", "根本动力：社会基本矛盾运动 ｜ 历史主体：人民群众"],
      "避坑：社会意识具有相对独立性，不一定与社会存在完全同步"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "唯物史观必考真题：5秒区分生产关系与上层建筑",
        platformNote: "B站公开课 · 结合修宪与改革真题",
        url: bili("超格 唯物史观 上层建筑 经济基础"),
      },
      {
        teacher: "李梦娇",
        title: "历史唯物主义与人民群众史观口诀精讲",
        platformNote: "B站公开课 · 轻松避开英雄史观坑",
        url: bili("李梦娇 唯物史观 考公"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 广东“宪法作为上层建筑适应经济基础变化”与 2025 国考人民立言真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "唯物史观两对基本矛盾高频分类对照表",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zz-18",
    name: "政治经济学商品价值与剩余价值",
    shortName: "政治经济学",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.94,
    armTwist: 0.36,
    elevation: 0.88,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "政治经济学",
      "商品",
      "使用价值",
      "价值",
      "具体劳动",
      "抽象劳动",
      "剩余价值",
      "不变资本",
      "可变资本",
      "价值规律",
      "货币职能",
      "存款准备金率",
    ],
    linkedQuestionIds: ["xc-zz-03"],
    tldr: "商品二因素（使用价值+价值）来自劳动二重性（具体+抽象）；只有活劳动（可变资本）创造剩余价值，价格围绕价值上下波动。",
    plainGuide: {
      intuition:
        "买一瓶矿泉水：能解渴是【使用价值】（自然属性，干具体装水活儿造出来的），卖 2 块钱背后凝结的人类无差别劳动是【价值】（社会属性，抽象劳动造出来的）。在工厂里，机器厂房（不变资本 c）只会转移旧价值，只有工人活劳动（可变资本 v）才能生出额外的【剩余价值 m】。",
      trigger5s:
        "见到“商品二因素 / 劳动二重性 / 不变与可变资本 / 绝对与相对剩余价值 / 货币五大职能”，立刻画对应连线表，3 秒排掉“使用价值决定价格”“机器创造剩余价值”等经典陷阱！",
      steps: [
        "连准核心映射：具体劳动→创造【使用价值】（自然属性）；抽象劳动→形成【价值】（商品本质/社会属性）；价值量由【社会必要劳动时间】决定，与社会劳动生产率成反比。",
        "区分货币五大职能：标价签=【价值尺度】（观念货币，不需真钱）；一手交钱一手交货=【流通手段】（必须现实货币）；还债/交房租/发工资=【支付手段】（钱货分离）；存金条=贮藏手段；跨境结算=世界货币。",
        "分清资本构成与剩余价值：厂房机器原料=【不变资本 c】（不增值）；雇佣劳动力=【可变资本 v】（唯一源泉，产生剩余价值 m）；剩余价值率 m'=m/v。",
        "区分两种剥削手法：延长加班时间或提高劳动强度=【绝对剩余价值】；靠技术进步缩短必要劳动时间=【相对剩余价值】（个别企业先搞技术赚的是【超额剩余价值】）。",
      ],
      pitfalls: [
        "价格决定源头坑：错说“供求关系决定商品价值”——【价值决定价格】，供求关系只能【影响】价格围绕价值上下波动！",
        "流通 vs 支付混淆坑：刷信用卡还账单、交水电费、发工资、还房贷都是钱货分离的【支付手段】，不是流通手段。",
        "劳动生产率陷阱：个别企业提高劳动生产率，单位商品价值量不变，但同一时间内创造的价值总量增加（赚超额剩余价值）。",
      ],
      memoryHook: "具体使用抽象价，社必时间反比查；标价尺度现流通，赊账工资支付抓！",
    },
    diagramSvg: svgCompare(
      "马克思主义政治经济学 · 商品与资本核心对照",
      "商品二因素 × 劳动二重性",
      ["具体劳动 → 使用价值(自然)", "抽象劳动 → 价值(社会本质)", "价值量 = 社会必要劳动时间"],
      "资本分类 × 剩余价值",
      ["不变资本 c：机器原料(转移)", "可变资本 v：劳动力(唯一源)", "绝对(加班) vs 相对(提效)"],
      "核心",
      "价值规律：价值决定价格，供求影响价格上下波动 · 货币五职能防混淆"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "马政经一节课通关：商品二因素、货币职能与剩余价值",
        platformNote: "B站公开课 · 理科思维秒懂政经",
        url: bili("超格 政治经济学 剩余价值 考公"),
      },
      {
        teacher: "马克公考",
        title: "政治经济学与宏观经济常识联动考点精讲",
        platformNote: "B站公开课 · 真题实例拆解",
        url: bili("马克 政治经济学 商品 货币职能"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "马克思主义政治经济学高频概念与真题错题整理",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "政治理论与经济常识交叉考查真题集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zz-19",
    name: "中国特色大国外交与人类命运共同体",
    shortName: "命运共同体",
    arm: "zhengzhi",
    module: "zhengzhi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.98,
    armTwist: -0.35,
    elevation: -0.86,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "人类命运共同体",
      "大国外交",
      "一带一路",
      "世界多极化",
      "经济全球化",
      "三大全球倡议",
      "和平发展",
      "不仅属于中国",
      "共商共建共享",
      "外交",
    ],
    tldr: "以构建人类命运共同体为主线，倡导平等有序的世界多极化与普惠包容的经济全球化，用三大全球倡议和“一带一路”提供中国方案。",
    plainGuide: {
      intuition:
        "面对动荡的世界，中国外交不做霸权警察，也不搞拉帮结派的零和博弈，而是提出“地球村一起过好日子”的方案：【人类命运共同体】是总目标，【高质量共建一带一路】是落地高速路，【全球发展/安全/文明倡议】是三把金钥匙。",
      trigger5s:
        "看见“中国特色大国外交 / 人类命运共同体 / 三大全球倡议 / 多极化全球化”秒核 4 组金配：【主线=人类命运共同体】【多极化=平等有序】【全球化=普惠包容】【一带一路原则=共商共建共享】！",
      steps: [
        "背准两大最新国际主张（2024-2026 高频）：倡导【平等有序的世界多极化】和【普惠包容的经济全球化】，严防定语对调！",
        "牢记【三大全球倡议】：全球发展倡议、全球安全倡议、全球文明倡议——构成构建人类命运共同体的战略引领。",
        "核对全人类共同价值：和平、发展、公平、正义、民主、自由（六词，注意与社会主义核心价值观区分）。",
        "抓准外交总基调：坚持独立自主的和平外交政策；【大国是关键、周边是首要、发展中国家是基础、多边是重要舞台】；高质量共建“一带一路”坚持【共商共建共享】原则。",
      ],
      pitfalls: [
        "多极化与全球化定语互换坑：把“平等有序的世界多极化”写成“普惠包容的世界多极化”——定语精准对应不可互换！",
        "外交布局定位错配坑：记住“周边是首要、大国是关键、发展中国家是基础”，命题人最爱把“大国”和“周边”互换。",
        "“一带一路”性质误判坑：“一带一路”不是中国一家独奏，也不是地缘政治军事同盟，而是共商共建共享的国际合作平台。",
      ],
      memoryHook: "平等有序多极化，普惠包容全球化；发安文三倡议，大关周首基发多！",
    },
    diagramSvg: svgHub5(
      "命运共同体",
      "外交总主线",
      ["全球发展倡议", "全球安全倡议", "全球文明倡议", "高质量一带一路", "独立自主和平"],
      "两大世界主张",
      ["世界多极化", "坚持：平等有序"],
      ["经济全球化", "坚持：普惠包容"],
      "外交布局：大国关键 · 周边首要 · 发展中国家基础 · 多边舞台"
    ),
    bilibiliCourses: [
      {
        teacher: "超格政治理论",
        title: "习近平外交思想与三大全球倡议+一带一路高频考点串讲",
        platformNote: "B站公开课 · 国际热点与定语速记",
        url: bili("超格 人类命运共同体 政治理论"),
      },
      {
        teacher: "李梦娇",
        title: "中国特色大国外交布局与全人类共同价值必背口诀",
        platformNote: "B站公开课 · 周边首要大国关键",
        url: bili("李梦娇 外交思想 人类命运共同体"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 浙江“不仅属于中国也属于世界”及外交思想真题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/xingcezhenti",
        note: "平等有序多极化、普惠包容全球化等最新政经热词真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
    ],
  },
];

export const ARM_ZHENGZHI_EDGES: KnowledgeEdge[] = [
  // Tier 1 核心三角闭环
  { source: "zz-01", target: "zz-02", relation: "synergy", label: "高质量发展是推进中国式现代化的首要任务，新质生产力是核心引擎" },
  { source: "zz-01", target: "zz-03", relation: "prerequisite", label: "中国式现代化五大特征与九条本质要求是高频定语排雷的最大命题源" },
  { source: "zz-02", target: "zz-03", relation: "contrast", label: "精准区分“首要任务/核心标志/底色/必然要求”等高层定语防串台" },

  // Tier 1 -> Tier 2 骨干辐射
  { source: "zz-01", target: "zz-04", relation: "prerequisite", label: "二十届三中全会围绕推进中国式现代化主题部署进一步全面深化改革" },
  { source: "zz-01", target: "zz-05", relation: "synergy", label: "全体人民共同富裕是中国式现代化的重要特征与价值落脚点" },
  { source: "zz-01", target: "zz-06", relation: "synergy", label: "发展全过程人民民主是中国式现代化的本质要求之一" },
  { source: "zz-03", target: "zz-07", relation: "contrast", label: "精准锚定依法治国“依宪首要、法政重点、立前执关司防线”高频定语" },
  { source: "zz-01", target: "zz-08", relation: "prerequisite", label: "党的领导决定中国式现代化根本性质，自我革命确保党不变质不变色" },
  { source: "zz-02", target: "zz-04", relation: "synergy", label: "发展新质生产力必须通过全面深化改革构建与之相适应的新型生产关系" },
  { source: "zz-04", target: "zz-05", relation: "synergy", label: "进一步全面深化改革以促进社会公平正义、增进人民福祉为出发点" },
  { source: "zz-06", target: "zz-07", relation: "synergy", label: "全过程人民民主需要全面依法治国提供制度保障，人民监督助推法治政府" },
  { source: "zz-06", target: "zz-08", relation: "contrast", label: "跳出历史周期率双答案联动：外部人民民主监督 vs 内部党的自我革命" },
  { source: "zz-07", target: "zz-08", relation: "contrast", label: "辨析国家法治政务处分与党内纪律处分（五种党纪）及党法统一关系" },

  // Tier 2 -> Tier 3 细分专题辐射
  { source: "zz-02", target: "zz-09", relation: "synergy", label: "高质量发展依托双循环新发展格局与全国统一大市场畅通经济循环" },
  { source: "zz-04", target: "zz-09", relation: "prerequisite", label: "经济体制改革牵引破除地方保护壁垒，建设高水平市场经济与统一大市场" },
  { source: "zz-02", target: "zz-10", relation: "prerequisite", label: "教育科技人才一体化支撑科技自立自强，为新质生产力提供原创动力" },
  { source: "zz-05", target: "zz-11", relation: "synergy", label: "促进全体人民共同富裕最艰巨繁重的任务在农村，须加快建设农业强国" },
  { source: "zz-02", target: "zz-12", relation: "synergy", label: "绿色发展是高质量发展底色，新质生产力本身就是绿色生产力" },
  { source: "zz-01", target: "zz-13", relation: "synergy", label: "“两个结合”拓展中国式现代化文化根基，推动物质与精神双文明协调" },
  { source: "zz-08", target: "zz-13", relation: "synergy", label: "新时代廉洁文化建设与中华优秀传统文化相融，夯实“不想腐”思想堤坝" },
  { source: "zz-07", target: "zz-14", relation: "synergy", label: "以法治方式筑牢总体国家安全观防线，守牢高质量发展安全底线" },
  { source: "zz-11", target: "zz-14", relation: "synergy", label: "确保国家粮食安全与水安全是总体国家安全观底线思维的关键基石" },

  // Tier 3 -> Tier 4 外环理论溯源与全球拓展
  { source: "zz-02", target: "zz-15", relation: "advanced", label: "“因地制宜、先立后破”深度对应马哲矛盾特殊性与辩证否定观（扬弃）" },
  { source: "zz-12", target: "zz-15", relation: "advanced", label: "人与自然生命共同体与山水林田湖草沙治理体现普遍联系与系统辩证法" },
  { source: "zz-15", target: "zz-16", relation: "prerequisite", label: "唯物辩证法与认识论共同构成马克思主义世界观方法论与调查研究底座" },
  { source: "zz-13", target: "zz-16", relation: "advanced", label: "“第二个结合”坚持理论与实践相统一，反对教条主义实现思想再解放" },
  { source: "zz-04", target: "zz-17", relation: "advanced", label: "全面深化改革与修宪、机构调整深刻印证经济基础决定上层建筑的唯物史观" },
  { source: "zz-09", target: "zz-18", relation: "advanced", label: "全国统一大市场与逆周期宏观调控背后贯通商品价值规律与政治经济学原理" },
  { source: "zz-01", target: "zz-19", relation: "advanced", label: "中国式现代化走和平发展道路，对外指向构建人类命运共同体与文明新形态" },
];
