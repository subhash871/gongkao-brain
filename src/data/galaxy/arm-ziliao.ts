import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FONT = "system-ui, sans-serif";

function svgWrap(body: string): string {
  return `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>${body}</svg>`;
}

/** 英雄公式卡（大公式居中 + 下方3个拆解胶囊 + 底部速算铁律） */
function svgFormula(
  title: string,
  formula: string,
  pills: [string, string, string],
  footer: string
): string {
  const xs = [14, 128, 242];
  const cols = ["#34d399", "#fbbf24", "#38bdf8"];
  const pillXml = pills
    .map((p, i) => {
      const x = xs[i];
      const c = cols[i];
      return (
        `<rect x="${x}" y="86" width="104" height="32" rx="6" fill="#1e293b" stroke="${c}" stroke-opacity="0.75" stroke-width="1"/>` +
        `<text x="${x + 52}" y="106" text-anchor="middle" font-size="8.5" font-weight="700" fill="${c}" font-family="${FONT}">${esc(p)}</text>`
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="24" y="28" width="312" height="46" rx="9" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.5"/>` +
      `<text x="180" y="56" text-anchor="middle" font-size="13" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(formula)}</text>` +
      pillXml +
      `<text x="180" y="138" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 百化分 4×3 速查网格表 */
function svgFractionGrid(): string {
  const rows: [string, string, string, string][] = [
    ["1/6 ≈ 16.7%", "1/7 ≈ 14.3%", "1/8 = 12.5%", "1/9 ≈ 11.1%"],
    ["1/11 ≈ 9.1%", "1/12 ≈ 8.3%", "1/13 ≈ 7.7%", "1/14 ≈ 7.1%"],
    ["1/15 ≈ 6.7%", "1/16 = 6.25%", "1/17 ≈ 5.9%", "1/18 ≈ 5.6%"],
  ];
  const cellW = 80;
  const cellH = 26;
  let cells = "";
  rows.forEach((row, r) => {
    row.forEach((txt, c) => {
      const x = 14 + c * 84;
      const y = 30 + r * 30;
      const hi = r === 0 || (r === 1 && c < 2);
      cells +=
        `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="5" fill="${hi ? "#064e3b" : "#1e293b"}" fill-opacity="${hi ? "0.5" : "0.9"}" stroke="${hi ? "#34d399" : "#475569"}" stroke-width="1"/>` +
        `<text x="${x + 40}" y="${y + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${hi ? "#fde68a" : "#e2e8f0"}" font-family="${FONT}">${esc(txt)}</text>`;
    });
  });
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">百化分高频条件反射核心表（1/6 ~ 1/18 · 互补配对秒背）</text>` +
      cells +
      `<text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="${FONT}">记忆外挂：1/7↔1/14(14.3/7.1) · 1/9↔1/11(11.1/9.1) · 1/19≈5.3% · 1/20=5%</text>`
  );
}

/** 左右双公式对照卡（适合正负百化分、化除为乘vs直除、多几倍vs是几倍、拉动vs贡献、顺差vs百分点） */
function svgDualCalc(
  title: string,
  leftHead: string,
  leftFormula: string,
  leftNote: string,
  rightHead: string,
  rightFormula: string,
  rightNote: string,
  vsTag: string,
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(title)}</text>` +
      `<rect x="14" y="29" width="144" height="90" rx="8" fill="#064e3b" fill-opacity="0.38" stroke="#34d399" stroke-width="1.3"/>` +
      `<text x="86" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(leftHead)}</text>` +
      `<text x="86" y="76" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(leftFormula)}</text>` +
      `<text x="86" y="102" text-anchor="middle" font-size="8" fill="#d1fae5" font-family="${FONT}">${esc(leftNote)}</text>` +
      `<circle cx="180" cy="74" r="15" fill="#0f172a" stroke="#fbbf24" stroke-width="1.4"/>` +
      `<text x="180" y="78" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(vsTag)}</text>` +
      `<rect x="202" y="29" width="144" height="90" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="1.3"/>` +
      `<text x="274" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="${FONT}">${esc(rightHead)}</text>` +
      `<text x="274" y="76" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fb923c" font-family="${FONT}">${esc(rightFormula)}</text>` +
      `<text x="274" y="102" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(rightNote)}</text>` +
      `<text x="180" y="138" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 混合增长率线段法 / 杠杆数轴图 */
function svgSegmentLever(): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">混合增长率线段法：居中 · 偏基期量大 · 距离反比</text>` +
      `<line x1="42" y1="68" x2="318" y2="68" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>` +
      `<line x1="42" y1="68" x2="218" y2="68" stroke="#38bdf8" stroke-width="3"/>` +
      `<line x1="218" y1="68" x2="318" y2="68" stroke="#34d399" stroke-width="3"/>` +
      `<circle cx="42" cy="68" r="6" fill="#38bdf8"/>` +
      `<circle cx="218" cy="68" r="7.5" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5"/>` +
      `<circle cx="318" cy="68" r="6" fill="#34d399"/>` +
      `<text x="42" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="${FONT}">r₁ (较小)</text>` +
      `<text x="42" y="57" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">量 A (较小)</text>` +
      `<text x="218" y="43" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="${FONT}">r 混 (总体)</text>` +
      `<text x="218" y="55" text-anchor="middle" font-size="8" fill="#fef3c7" font-family="${FONT}">偏向大基期量 B</text>` +
      `<text x="318" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="${FONT}">r₂ (较大)</text>` +
      `<text x="318" y="57" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">量 B (较大)</text>` +
      `<text x="130" y="88" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="${FONT}">距离 d₁ = r混 - r₁（较长）</text>` +
      `<text x="268" y="88" text-anchor="middle" font-size="8.5" font-weight="700" fill="#6ee7b7" font-family="${FONT}">d₂ = r₂ - r混（较短）</text>` +
      `<rect x="24" y="102" width="312" height="32" rx="7" fill="#064e3b" fill-opacity="0.35" stroke="#34d399" stroke-opacity="0.6" stroke-width="1"/>` +
      `<text x="180" y="122" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="${FONT}">反比铁律：基期量 A / 基期量 B = d₂ / d₁ （考场常以现期量近似代基期）</text>`
  );
}

/** 跨期时间轴图（适合间隔增长率、年均增长率/年份差） */
function svgTimeline(
  title: string,
  t0: string,
  t1: string,
  t2: string,
  arc1: string,
  arc2: string,
  formula: string,
  footer: string
): string {
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(title)}</text>` +
      `<line x1="48" y1="68" x2="312" y2="68" stroke="#475569" stroke-width="2"/>` +
      `<path d="M 48 64 Q 114 30 180 64" fill="none" stroke="#38bdf8" stroke-width="1.6"/>` +
      `<polygon points="175,60 182,65 173,66" fill="#38bdf8"/>` +
      `<text x="114" y="42" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="${FONT}">${esc(arc1)}</text>` +
      `<path d="M 180 64 Q 246 30 312 64" fill="none" stroke="#34d399" stroke-width="1.6"/>` +
      `<polygon points="307,60 314,65 305,66" fill="#34d399"/>` +
      `<text x="246" y="42" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(arc2)}</text>` +
      `<circle cx="48" cy="68" r="6" fill="#94a3b8"/>` +
      `<circle cx="180" cy="68" r="6" fill="#38bdf8"/>` +
      `<circle cx="312" cy="68" r="7" fill="#fbbf24"/>` +
      `<text x="48" y="85" text-anchor="middle" font-size="8.5" font-weight="700" fill="#cbd5e1" font-family="${FONT}">${esc(t0)}</text>` +
      `<text x="180" y="85" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="${FONT}">${esc(t1)}</text>` +
      `<text x="312" y="85" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(t2)}</text>` +
      `<rect x="24" y="96" width="312" height="26" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.2"/>` +
      `<text x="180" y="113" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(formula)}</text>` +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

/** 四步速算/决策流水线（适合截位直除、分数比较四招、基期和差、综合分析CD倒序） */
function svgStep4(
  title: string,
  steps: [[string, string], [string, string], [string, string], [string, string]],
  bottomBanner: string
): string {
  const xs = [12, 99, 186, 273];
  const cols = ["#34d399", "#38bdf8", "#fbbf24", "#c084fc"];
  const boxes = steps
    .map(([top, sub], i) => {
      const x = xs[i];
      const arrow =
        i < 3
          ? `<line x1="${x + 75}" y1="62" x2="${x + 84}" y2="62" stroke="${cols[i]}" stroke-width="1.4"/>` +
            `<polygon points="${x + 82},58 ${x + 82},66 ${x + 87},62" fill="${cols[i]}"/>`
          : "";
      return (
        `<rect x="${x}" y="32" width="75" height="60" rx="7" fill="#1e293b" stroke="${cols[i]}" stroke-width="1.2"/>` +
        `<text x="${x + 37.5}" y="53" text-anchor="middle" font-size="9" font-weight="700" fill="${cols[i]}" font-family="${FONT}">${esc(top)}</text>` +
        `<text x="${x + 37.5}" y="72" text-anchor="middle" font-size="7.8" fill="#e2e8f0" font-family="${FONT}">${esc(sub)}</text>` +
        arrow
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="20" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(title)}</text>` +
      boxes +
      `<rect x="14" y="106" width="332" height="30" rx="6" fill="#064e3b" fill-opacity="0.35" stroke="#34d399" stroke-opacity="0.55" stroke-width="1"/>` +
      `<text x="180" y="125" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="${FONT}">${esc(bottomBanner)}</text>`
  );
}

/** 六格清查雷达（适合时间与单位坑、乘积增长率六大高频变形） */
function svgTrapGrid6(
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
  const pos = [
    [14, 29],
    [128, 29],
    [242, 29],
    [14, 79],
    [128, 79],
    [242, 79],
  ];
  const cols = ["#f43f5e", "#fb923c", "#fbbf24", "#34d399", "#38bdf8", "#c084fc"];
  const xml = cells
    .map(([h, d], i) => {
      const [x, y] = pos[i];
      const c = cols[i];
      return (
        `<rect x="${x}" y="${y}" width="104" height="43" rx="6" fill="#111827" stroke="${c}" stroke-opacity="0.72" stroke-width="1"/>` +
        `<text x="${x + 52}" y="${y + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${c}" font-family="${FONT}">${esc(h)}</text>` +
        `<text x="${x + 52}" y="${y + 33}" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="${FONT}">${esc(d)}</text>`
      );
    })
    .join("");
  return svgWrap(
    `<text x="180" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#6ee7b7" font-family="${FONT}">${esc(title)}</text>` +
      xml +
      `<text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="${FONT}">${esc(footer)}</text>`
  );
}

export const ARM_ZILIAO_STARS: KnowledgeStar[] = [
  // ======================== TIER 1 · 核心必考恒星 (3颗) ========================
  {
    id: "zl-01",
    name: "百化分特征分数表(1/2~1/20条件反射)",
    shortName: "百化分表",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.08,
    armTwist: 0.07,
    elevation: 0.21,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "百化分",
      "特征分数",
      "12.5%",
      "14.3%",
      "16.7%",
      "11.1%",
      "9.1%",
      "8.3%",
      "7.7%",
      "6.7%",
      "增长量计算",
      "速算",
    ],
    linkedQuestionIds: ["xc-zl-02"],
    tldr: "资料分析的第一童子功！把 1/2 到 1/20 的百分数练成膝跳反射，乘除法瞬间变成小学一位数除法，每题省 25 秒。",
    plainGuide: {
      intuition:
        "如果考场上算 `4860 × 12.5%` 或 `4860 / (1 + 14.3%)`，别人列竖式算 40 秒还容易点错小数点，而你脑海里 0.5 秒弹出 `12.5%=1/8`、`14.3%=1/7`，直接口算 `4860 ÷ 8 = 607.5`，速度直接降维打击！",
      trigger5s:
        "只要看到算式里出现百分数（增长率 r 或比重），第一反应永远是扫描【它离哪个 1/n 最近】！若是两个常见分数的中间值（如 13.4% 介于 1/8 和 1/7 之间），直接取 `1/7.5`！",
      steps: [
        "【基础送分组(1/2~1/5)】：1/2=50%、1/3≈33.3%、1/4=25%、1/5=20%，外加 2/3≈66.7%、3/4=75%、2/5=40%。",
        "【核心拉分组(1/6~1/10)】：1/6≈16.7%、1/7≈14.3%、1/8=12.5%、1/9≈11.1%、1/10=10%——这五个考场出现频率最高，必须 0.3 秒脱口而出！",
        "【互补配对秒背组(1/11~1/20)】：利用【乘法互换律】成对背——1/9(11.1%)↔1/11(9.1%)、1/7(14.3%)↔1/14(7.1%)、1/8(12.5%)↔1/12.5(8%)、1/6(16.7%)↔1/16.7(6%)；单独记 1/12≈8.3%、1/13≈7.7%、1/15≈6.7%、1/16=6.25%、1/17≈5.9%、1/18≈5.6%、1/19≈5.3%、1/20=5%。",
        "【大百分数扩展技巧】：遇到 22.2%(=2/9)、28.6%(=2/7)、37.5%(=3/8)、42.9%(=3/7)、62.5%(=5/8) 直接套分子倍化，或者用 `n = 100 / 百分数` 瞬算小数 n（如 27% → n=100/27≈3.7）！",
      ],
      pitfalls: [
        "忽略小数点量级放缩坑：看见 1.25% 傻了眼，其实它就是 1/80（把 12.5%=1/8 缩小 10 倍）；看见 143% 就是 10/7！",
        "硬凑近似误差过大坑：选项极其接近（差不到 2%）时，把 13.4% 硬按 1/8(12.5%) 算会偏小，必须取折中 `1/7.5` 或放缩修正！",
        "只背表不会联动坑：百化分不仅算增长量，在基期计算 `A/(1+1/n)=A×n/(n+1)`、现期乘法 `B×16.7%=B÷6` 里同样神速。",
      ],
      memoryHook: "六167七143，八125九111；七十四九十一互换背，卡在中间取半数！",
    },
    diagramSvg: svgFractionGrid(),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "资料分析速算基石：百化分 1/2~1/20 记忆外挂与万能取中法",
        platformNote: "B站公开课 · 资料提速第一课",
        url: bili("花生十三 百化分 资料分析"),
      },
      {
        teacher: "高照",
        title: "高照百化分条件反射训练：3分钟背完终生不忘",
        platformNote: "B站公开课 · 互补配对记忆法",
        url: bili("高照 百化分 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "资料分析百化分全表及考场放缩修正实战例题",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国省考资料分析增长量与比重高频百化分真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-02",
    name: "截位直除与选项差距判别法",
    shortName: "截位直除",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.15,
    armTwist: -0.08,
    elevation: -0.16,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "截位直除",
      "截位",
      "选项差距",
      "直除",
      "约为",
      "最接近",
      "基期计算",
      "现期比重",
      "基期量计算",
      "直接找数",
    ],
    tldr: "资料分析 70% 的题本质是“一步除法”！先瞄一眼四个选项的差距决定截 2 位还是截 3 位，一步除完只看前两位就秒选。",
    plainGuide: {
      intuition:
        "资料分析从来不考你算到小数点后五位！考的是“算到刚好能把四个选项分开就停手”。如果四个选项是 21、35、48、62（首位全不同），你把分母截成 2 位除出首位 3 就直接涂卡；如果选项是 31.2、31.8、32.5、33.1（咬得很紧），就老实截 3 位稳稳拿下！",
      trigger5s:
        "列出除法式子后先停 1 秒【扫四个选项】：①首位全不同或次位差 > 首位 → 分母截 2 位；②首位相同且次位差 ≤ 首位（差距 < 10%）→ 分母截 3 位！",
      steps: [
        "【单步除法规则】：分子不动（或顺手约成易除数），【只截分母】！四舍五入看下一位，记住：一步除法量级一致时根本不用管小数点和万/亿，只看有效数字！",
        "【选项差距判别铁律】：①【大差距（>10%）】：选项首位不同，或首位相同但次位差 > 首位（如 21 vs 25，次位差 4 > 首位 2）→ 截 2 位大胆算；②【小差距（<10%）】：首位相同且次位差 ≤ 首位（如 51 vs 54，差 3 ≤ 5）→ 截 3 位稳健算。",
        "【多步乘除规则】：上下同时出现连乘连除（如基期比重），分子分母均截 3 位，先约分消掉相近的数再除，切忌硬乘出六位数！",
        "【拆 1 与假设分配进阶】：遇到如 `486 / 972` 一眼看出刚好一半；遇到 `532 / 1.04` 可快速用 532 减去 532×4%≈21 得 511，比死算竖式快两倍！",
      ],
      pitfalls: [
        "不看选项量级翻车坑：选项出现 `2.45` 和 `24.5`（有效数字一样只差 10 倍）——截位前先扫一眼选项量级是否统一，不统一必须严格对小数点！",
        "差距极小乱截两位坑：选项是 `62.1% / 63.4% / 64.8% / 66.2%`（差距仅约 2%），还敢截 2 位直接算偏选成隔壁项！",
        "算到底不肯停手坑：算到第二位已经唯一锁定 C 项了，强迫症非要除出第四位，白烧 15 秒。",
      ],
      memoryHook: "先扫量级再看距，次差超首截两位；咬得太紧截三位，分出答案立刻停！",
    },
    diagramSvg: svgStep4(
      "截位直除四步速判流水线 · 只算到能区分选项为止",
      [
        ["① 查量级", "看是否差10倍"],
        ["② 判选项距", "次差>首→大距"],
        ["③ 截分母", "大截2 · 小截3"],
        ["④ 首位停手", "唯一锁定即涂卡"],
      ],
      "铁律：一步除法分子不动只截分母；多步连乘先约分再直除！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "资料分析神级基本功：截位直除+假设分配速算全解析",
        platformNote: "B站公开课 · 算得又快又准核心技",
        url: bili("花生十三 截位直除 资料分析"),
      },
      {
        teacher: "高照",
        title: "截位直除选项差距判别法（截两位 vs 截三位一秒判断）",
        platformNote: "B站公开课 · 零基础必看速算",
        url: bili("高照 截位直除 选项差距"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "资料分析截位直除与选项差距经典真题演练",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国省考基期量与现期比重一步直除母题集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-03",
    name: "两期比重差5秒秒杀(a-b铁律)",
    shortName: "两期比重差",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: 0.1,
    elevation: 0.06,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "两期比重",
      "比重较",
      "占比同比",
      "比重比上年同期",
      "百分点",
      "比重上升",
      "比重下降",
      "两期比重差",
    ],
    linkedQuestionIds: ["xc-zl-01"],
    tldr: "今年比重比去年升还是降？只看部分增速 a 和总体增速 b：a>b 必上升，a<b 必下降，且变化绝对值几乎必小于 |a-b|！",
    plainGuide: {
      intuition:
        "把部分当成“你个人的工资”，总体当成“全公司总工资”：今年你涨薪 15%(a)，全公司平均涨薪 8%(b)，你跑得比大盘快，你占全公司的份额【一定上升】！而且因为你原本只占大盘的一小块，你份额涨的百分点一定比 `15%-8%=7` 个百分点小得多——90% 的题根本不用算直接秒杀！",
      trigger5s:
        "题干出现“今年 A 占 B 的比重较上年同期（上升/下降了多少个百分点）”→ 1 秒找出部分增速 `a` 和总体增速 `b`，3 步秒杀不列长式！",
      steps: [
        "【第 1 步·定方向砍一半】：比较部分增速 `a` 与总体增速 `b`——`a > b` 比重【上升】，`a < b` 比重【下降】，`a = b` 不变！立刻排除 2 个方向错误选项。",
        "【第 2 步·缩范围 |a-b| 秒杀】：套公式 `Δ比重 = (A/B) × (a - b) / (1 + a)`。因为 `A/B < 1` 且通常 `1+a > 1`，所以变化绝对值必然【小于 |a - b|】！剩下两个选项如果只有一个小于 `|a - b|`，0 秒直接秒选！",
        "【第 3 步·极速粗算】：若剩下两个选项都小于 `|a - b|`，把现期比重 `A/B` 粗估成约 1/3、1/2 或百分数，乘以 `(a - b) / (1 + a)` 估个大概量级即可精准区分！",
        "【特殊警示·负增长大坑】：如果 `a` 是很大的负数（如 `a = -50%`），分母 `1 + a = 0.5 < 1`，此时 `(A/B)/(1+a)` 可能大于 1，变化值可能超过 `|a - b|`，遇到负增速别偷懒，必须代公式核验一下！",
      ],
      pitfalls: [
        "把 a 和 b 找反坑：“A 占 B 的比重”里，“占”字前面是部分 A(增速 a)，“占”字后面是总体 B(增速 b)，找反直接正负全错！",
        "负增速盲目套用“必小于 |a-b|”坑：当 `a < 0`（如下降 40%）时，`1+a = 0.6`，可能使结果大于 `|a-b|`，必须留意 `a` 的正负号！",
        "与平均数增长率公式混淆坑：两期比重差答案单位是【百分点】，公式带系数 `A/B`；平均数增长率答案带【%】，公式只有 `(a-b)/(1+b)`！",
      ],
      memoryHook: "a大b升a小降，先砍两项看方向；差值多小于|a-b|，遇负增速防反常！",
    },
    diagramSvg: svgFormula(
      "两期比重差 · 5 秒免算秒杀公式与铁律",
      "Δ比重 = (A / B) × (a − b) / (1 + a)",
      ["① a > b 必上升", "② |Δ| 多 < |a−b|", "③ 单位：百分点"],
      "高危特例：当部分增速 a < 0 时 1+a < 1，须验算是否超出 |a−b|！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "两期比重差 5 秒秒杀全攻略（含负增速反杀特例）",
        platformNote: "B站公开课 · 国省考送分王牌",
        url: bili("花生十三 两期比重差 资料分析"),
      },
      {
        teacher: "高照",
        title: "两期比重比较与计算：一步看懂 a-b 铁律",
        platformNote: "B站公开课 · 每年必考 1~2 题",
        url: bili("高照 两期比重 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025 国考/山东等 4 套两期比重差与占比百分点真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "两期比重差公式推导与负增速易错母题汇总",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  // ======================== TIER 2 · 旋臂骨干亮星 (5颗) ========================
  {
    id: "zl-04",
    name: "增长量百化分(现期÷(n+1))速算",
    shortName: "增长量百化分",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.28,
    armTwist: -0.17,
    elevation: -0.44,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "增长量计算",
      "增长量",
      "同比增长了",
      "环比增量",
      "增量",
      "现期÷(n+1)",
      "12.5%",
      "百化分",
      "下降了多少",
    ],
    linkedQuestionIds: ["xc-zl-02"],
    tldr: "已知现期量 A 和增速 r 求增长量：正增长 r≈1/n 直接算 A÷(n+1)，负增长 -r≈-1/n 直接算 -A÷(n-1)，一步除完绝不走弯路！",
    plainGuide: {
      intuition:
        "正常公式 `增量 = A × r / (1 + r)` 又要乘又要除超级麻烦！把 `r = 1/n` 代进去化简，奇迹就发生了：`A × (1/n) / (1 + 1/n) = A / (n + 1)`！如果是负增长 `r = -1/n`，减少量就是 `A / (n - 1)`。记牢“加一减一”两字，每道增长量 10 秒解决！",
      trigger5s:
        "题干问“同比增长/减少了多少亿元（带具体单位，不是百分数）”且材料给【现期量 A + 增长率 r】→ 立刻把 `|r|` 化成 `1/n`，正增除 `n+1`，负降除 `n-1`！",
      steps: [
        "【正增长速算】：若 `r ≈ +1/n`，则 `增长量 ≈ A ÷ (n + 1)`。例如 `A=5400, r=+12.5%=1/8` → `增量 = 5400 ÷ 9 = 600`！",
        "【负增长/减少量速算】：若 `r ≈ -1/n`，则 `减少量 ≈ A ÷ (n - 1)`。例如 `A=5400, r=-10%=-1/10` → `减少量 = 5400 ÷ 9 = 600`！",
        "【放缩方向微调（差距小时救命）】：①正增长时，`r` 变大则增量变大——如果把 `r` 往大了估（如 13.8% 估成 14.3%=1/7），算出来的 `A÷8` 会略偏大，选稍小一点的项！②或者直接用精确 `n = 100 / r`（如 `13.8% → n=7.25 → A÷8.25`）。",
        "【超小增速偷懒招】：如果 `|r| < 3%`（如 1.2%），分母 `1+r ≈ 1`，直接用 `A × r` 略微往小调一点点即可秒出！",
      ],
      pitfalls: [
        "负增长错除 n+1 坑：看到下降 12.5% 顺手除以 `8+1=9`，大错特错！下降是除 `n - 1 = 7`（减少量比直乘要大）！",
        "增长率 vs 增长量看混坑：题目问“增长了多少”（单位亿元/万吨）是增长量；问“增长了百分之几”是增长率，千万看清选项单位！",
        "忽略“n 可以是小数”坑：以为只有 1/6、1/7 才能百化分，其实 `r=15.4%` 介于 `16.7%(1/6)` 和 `14.3%(1/7)` 正中间，取 `n=6.5` 直接算 `A ÷ 7.5` 精度高达 99.8%！",
      ],
      memoryHook: "正增一分之n，现期除n加一；负降一分之n，现期除n减一！",
    },
    diagramSvg: svgDualCalc(
      "增长量 / 减少量 · 百化分一步速杀双公式",
      "正增长（r = +1/n）",
      "增量 = A ÷ (n + 1)",
      "例：+12.5%=+1/8 → 现期 ÷ 9",
      "负增长（r = −1/n）",
      "减少量 = A ÷ (n − 1)",
      "例：−12.5%=−1/8 → 现期 ÷ 7",
      "±1",
      "精度外挂：r 落在两分数中间直接取半数 n（如 15.4% → n=6.5 → 除 7.5）"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "增长量百化分+放缩修正：10秒搞定一切增长量计算",
        platformNote: "B站公开课 · 资料核心必考题型",
        url: bili("高照 增长量 百化分 资料分析"),
      },
      {
        teacher: "花生十三",
        title: "假设分配法算增长量与基期量：精准到最后一位",
        platformNote: "B站公开课 · 进阶精准速算神技",
        url: bili("花生十三 假设分配 增长量"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国考/浙江/山东增长量计算与增量倍数真题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "增长量百化分（正/负增速与中间取半）错题精解集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-05",
    name: "基期量计算化除为乘与直除",
    shortName: "基期量速算",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.33,
    armTwist: 0.19,
    elevation: 0.38,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "基期量计算",
      "基期计算",
      "基期",
      "化除为乘",
      "单一指标基期值",
      "约为",
      "同比增长",
      "同比下降",
    ],
    linkedQuestionIds: ["xc-zl-03"],
    tldr: "求去年基期 `A/(1+r)`：|r|≤5% 用化除为乘 `A×(1∓r)` 5 秒口算，|r|>5% 直接截位直除或拆 1 估算，稳准狠！",
    plainGuide: {
      intuition:
        "题目给 2025 年数据让你求 2024 年，就是算 `基期 = 现期 / (1 + r)`。当 `|r|` 很小（不超过 5%）时，除法太费劲，利用泰勒近似 `1/(1+r) ≈ 1 - r` 直接变乘法口算（比如 `4200 / 1.03 ≈ 4200 - 4200×3% = 4074`）！而 `|r| > 5%` 时千万别硬套化除为乘，老实截位直除最稳！",
      trigger5s:
        "看到题干问【去年/上期（比材料早一年或早一月）】的具体数值，先瞄一眼增速 `|r|`：①`|r| ≤ 5%` → 秒启化除为乘（加变减、减变加）；②`|r| > 5%` → 看选项差距直接截位直除！",
      steps: [
        "【核心公式】：`基期 = 现期 / (1 + r)`（或 `现期 - 增长量`）；注意材料如果直接给了增长量，千万用减法别瞎做除法！",
        "【|r| ≤ 5% 化除为乘铁律】：`A / (1 + r) ≈ A × (1 - r) = A - A×r`；`A / (1 - r) ≈ A × (1 + r) = A + A×r`。记忆口诀：“分母加改减，分母减改加，结果略偏小（真实值大一点点 `A×r²`）”！",
        "【|r| > 5% 截位直除】：看选项差距截 2~3 位直接除；若 `r` 刚好是漂亮百分数（如 `+25%=1/4`），则 `A / (5/4) = A × 4/5 = A × 0.8`，比直除更快！",
        "【高阶核武器·假设分配】：当选项极近且 `|r| > 5%`，把现期 `A` 拆成 `基期 + 增量` 两轮分配（如 `r=12%`，先估基期整数再补尾差），精度直逼计算器！",
      ],
      pitfalls: [
        "超范围乱用化除为乘坑：`r = +20%` 还敢用 `A × (1 - 20%)`——`1/1.2 = 0.833`，而 `0.8` 误差高达 4%，直接算偏选错！严守 `|r| ≤ 5%` 红线！",
        "忽略题目已给增长量坑：材料写了“今年 520 亿，比上年增加 45 亿”，结果没看见直接傻傻去算除法！",
        "负增长符号写反坑：材料写“同比下降 4%”，求基期分母是 `1 - 4% = 0.96`，结果写成 `1.04` 导致基期越算越小（下降时基期一定大于现期！）。",
      ],
      memoryHook: "基期现期除一加r，五内化除变乘拉；加变减来减变加，超五截位直除杀！",
    },
    diagramSvg: svgDualCalc(
      "基期量计算 = 现期 / (1 + r) · 分界线 5% 双轨速算",
      "|r| ≤ 5% · 化除为乘",
      "A × (1 ∓ r)",
      "分母加改减/减改加 · 真实值略偏大",
      "|r| > 5% · 截位直除",
      "A ÷ (1 + r)",
      "看选项差距截2~3位 · 或用假设分配",
      "5%",
      "避坑铁律：下降(r<0)时基期必大于现期；材料直给增量直接用减法！"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "基期量计算全技巧：化除为乘(5%铁律)+截位直除+放缩",
        platformNote: "B站公开课 · 资料分析头号高频题",
        url: bili("高照 基期量 化除为乘 资料分析"),
      },
      {
        teacher: "花生十三",
        title: "基期量与增长量同步秒杀：假设分配法实战演示",
        platformNote: "B站公开课 · 高分必备神技",
        url: bili("花生十三 基期量 假设分配"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 安徽/浙江/国考 7 道以上基期量计算高频真题原卷",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "基期量计算（含时点余额与高增速 78.9% 直除）精选母题解析",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-06",
    name: "现期与基期比重计算/比较",
    shortName: "现期基期比重",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.38,
    armTwist: -0.13,
    elevation: -0.2,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "现期比重",
      "基期比重",
      "基期比重计算",
      "比重",
      "占比",
      "占",
      "部分占总体",
      "总体",
    ],
    linkedQuestionIds: ["xc-zl-01"],
    tldr: "现期比重 `A/B` 一步直除；基期比重 `(A/B)×(1+b)/(1+a)` 千万别硬乘，先算现期比重 `A/B`，再看 `(1+b)/(1+a)` 大于 1 还是小于 1 瞬间排除！",
    plainGuide: {
      intuition:
        "问“今年 A 占 B 的比重”就是 `A/B`；问“去年 A 占 B 的比重”就是把分子分母都还原回去年：`[A/(1+a)] ÷ [B/(1+b)] = (A/B) × (1+b)/(1+a)`。千万别傻傻把四个四位数硬乘起来！把它劈成两半——左半边是【现期比重 A/B】，右半边是【修正系数 (1+b)/(1+a)】，一眼判断去年比今年高还是低，选项立马死一半！",
      trigger5s:
        "看见“占……的比重/占比”立刻先看【年份】！与材料同年=现期比重 `A/B`（一步直除）；比材料早一年=基期比重 `(A/B) × (1+b)/(1+a)`（先算 `A/B`，再比 `a` 和 `b` 大小定修正方向）！",
      steps: [
        "【认准分子分母】：“A 占 B 的比重” / “B 中 A 的占比” → 部分 A 在上，总体 B 在下！若题干已知部分 A 和比重 P 求总体，则 `B = A / P`。",
        "【基期比重三步免乘秒杀】：①先一步直除算出【现期比重 `A/B`】（顺手注意：命题人几乎必把 `A/B` 本身设为强干扰项！）；②比较 `(1+b)/(1+a)` 与 1 的大小——`a > b` 则去年比重【小于】`A/B`，`a < b` 则去年比重【大于】`A/B`；③若余下两项仍接近，用拆 1 法估算修正量 `A/B × (b - a)/(1 + a)` 精准锁死！",
        "【利用两期比重反推】：若题干给了现期比重 P 和“比重较上年上升 x 个百分点”，求基期比重直接减法 `P - x`（上升减、下降加）！",
        "【基期倍数/基期平均数完全同公式】：基期倍数、基期平均数和基期比重长得一模一样，全是 `(A/B) × (1+b)/(1+a)`，学一通三！",
      ],
      pitfalls: [
        "直接选了现期比重 A/B 坑：算出 `A/B = 34.2%` 发现选项 A 正好有 `34.2%` 高兴地选了，完全忘了题目问的是【去年】！",
        "分子分母 (1+a)/(1+b) 写颠倒坑：记住【交叉配对】——分子上是 `A` 配 `1+b`，分母上是 `B` 配 `1+a`，绝不 `A` 配 `1+a`！",
        "现期已知“比重和部分”反求总体算成乘法坑：已知部分占总体的 20%，求总体是用【部分 ÷ 20%】，不是乘！",
      ],
      memoryHook: "现期A除B，基期乘反比；先算A除B定锚，再比ab排错项！",
    },
    diagramSvg: svgFormula(
      "基期比重（通杀基期平均数 / 基期倍数）· 劈半速杀",
      "基期比重 = (A / B) × (1 + b) / (1 + a)",
      ["① 先算现期 A/B", "② a>b 基期变小", "③ a<b 基期变大"],
      "高危防坑：选项里几乎必藏现期值 A/B 当诱饵，务必看清年份！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "基期比重/平均数/倍数三合一秒杀：先算A/B再看修正方向",
        platformNote: "B站公开课 · 一套公式通吃三类题",
        url: bili("花生十三 基期比重 资料分析"),
      },
      {
        teacher: "高照",
        title: "比重专题全通关：现期比重、反求总体与基期比重速算",
        platformNote: "B站公开课 · 避开现期诱饵项",
        url: bili("高照 现期比重 基期比重"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国考/广东/浙江 9 道现期与基期比重高频真题汇总",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "负增长场景下基期比重精确估算（加拿大针叶锯材、采矿业利润）真题精解",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-07",
    name: "混合增长率线段法与居中偏大",
    shortName: "混合增长率",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.44,
    armTwist: 0.21,
    elevation: 0.52,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "混合增长率",
      "十字交叉",
      "线段法",
      "进出口总值",
      "进出口总额",
      "上半年",
      "下半年",
      "全年",
      "居中",
      "总体增速",
    ],
    linkedQuestionIds: ["xc-zl-04"],
    tldr: "只要总体由两部分相加（如全年=上+下半年、进出口=进+出口），总体增速必夹在两者中间，且偏向基期量大的一边，距离与量成反比！",
    plainGuide: {
      intuition:
        "把混合增长率想象成倒两杯糖水：一杯甜度 6%(r₁)的小杯，一杯甜度 14%(r₂)的大桶，混在一起喝——甜度肯定在 6% 到 14% 之间（居中），而且因为大桶量多，混合后一定更接近 14%（偏向基期量大的一侧）！画一条杠杆线段，连算都不用就能砍掉三个选项！",
      trigger5s:
        "题干求【合计/总值】增速或由【总体+部分1】反求【部分2】增速（典型标志：进出口=进+出、全年=上+下半年、累计=1~11月+12月、城乡=城+乡）→ 3 秒画杠杆线段！",
      steps: [
        "【第 1 口诀·居中秒杀】：总体增速 `r混` 严格介于部分增速 `r₁` 和 `r₂` 之间（`r小 < r混 < r大`）。若已知 `r混` 和 `r₁` 反求 `r₂`，则 `r₂` 一定在另一侧外围！",
        "【第 2 口诀·偏向基期量大者】：算出正中平均数 `(r₁ + r₂) / 2`，谁的【基期量】大，`r混` 就往谁那边偏（考场上若两增速差距不大，可用现期量近似代替基期量判断大小）！",
        "【第 3 口诀·线段法精准反比】：画线段标出 `r₁ —— r混 —— r₂`，严格满足 `基期量₁ / 基期量₂ = (r₂ - r混) / (r混 - r₁)`（量之比 = 距离之反比）！把总距离按份数一分，瞬间出精确小数！",
        "【隐藏组合识别】：注意不明显的相加关系——如“1~11 月 + 12 月 = 全年”、“房产 + 地产 = 房地产”、“一季度 + 二季度 = 上半年”、“男 + 女 = 总人数”！",
      ],
      pitfalls: [
        "直接拿 (r₁+r₂)/2 当答案坑：除非两部分基期量完全相等，否则混合增速绝不是简单算术平均数！",
        "现期量大但基期量反超坑：如果一个部分增速高达 +200%，现期略大但基期可能反而更小！遇到悬殊增速，先粗估一下基期量大小再定偏向！",
        "求部分增速看反居中方向坑：已知全年 +8%、上半年 +12%，求下半年——下半年不是在中间，而是必须【小于 8%】！",
      ],
      memoryHook: "总体居中偏大基，先排外围定半区；线段距离成反比，一分份数秒精准！",
    },
    diagramSvg: svgSegmentLever(),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "混合增长率线段法天花板：5秒定范围+10秒出精确值",
        platformNote: "B站公开课 · 资料分析必学绝招",
        url: bili("花生十三 混合增长率 线段法"),
      },
      {
        teacher: "高照",
        title: "混合增长率三大铁律（居中/偏大/反比）与隐藏相加场景",
        platformNote: "B站公开课 · 进出口/上下半年真题",
        url: bili("高照 混合增长率 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考副省级“对最不发达国家进出口总值同比增速”混合增长率真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "混合增长率线段法与反求部分增速母题详解",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-08",
    name: "平均数增长率((a-b)/(1+b))",
    shortName: "平均数增长率",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.5,
    armTwist: -0.19,
    elevation: -0.49,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "平均数的增长率",
      "平均数计算",
      "平均每笔",
      "均价",
      "人均",
      "单价",
      "平均数的增长量",
      "现期平均数",
      "基期平均数",
      "月均",
      "日均",
    ],
    tldr: "问“平均每件/人均/单价同比增长了百分之几”，一步套公式 `(a - b) / (1 + b)`，不用找现期量，且分母是 `1+b` 别写成 `1+a`！",
    plainGuide: {
      intuition:
        "平均数本质就是“总数 A ÷ 份数 B”（记住口诀：【后除前】——“平均每笔金额”=金额÷笔数，“人均收入”=总收入÷人数）。它的增长率只由分子增速 `a` 和分母增速 `b` 决定：`r均 = (a - b) / (1 + b)`。和两期比重差最大的区别：这里没有 `A/B`，而且答案带【%】号！",
      trigger5s:
        "看见题干含【平均/每/单位/均价/人均】+ 问【比上年同期增长/下降了百分之几（选项带 %）】→ 立刻锁定总数增速 `a` 与份数增速 `b`，直套 `(a - b) / (1 + b)`！",
      steps: [
        "【后除前定分子分母】：永远把“每/单位/人/亩/笔”后面的量放分母 B（增速 b），前面的总量放分子 A（增速 a）！如“平均每笔业务金额”→ `A=金额(a)`，`B=笔数(b)`。",
        "【两期平均数升降判别】：只需看 `a` 和 `b`——`a > b` 平均数【上升】，`a < b` 平均数【下降】。",
        "【区分三胞胎问法】：①问【平均数增长率（选项带 %）】→ `(a - b) / (1 + b)`；②问【平均数增长量（选项带元/吨等具体单位）】→ `(A/B) × (a - b) / (1 + a)`（长得跟两期比重差完全一样！）；③问【基期平均数】→ `(A/B) × (1 + b) / (1 + a)`。",
        "【审清“月均/日均”份数坑】：1~11 月的月均除 11（别顺手除 12！），三季度日均除 92 天（7月31+8月31+9月30），二月平年 28 闰年 29！",
      ],
      pitfalls: [
        "分母错写成 1+a 坑：受两期比重差影响，算平均数增长率把 `(a-b)/(1+b)` 错写成 `(a-b)/(1+a)`！记住：平均数增长率分母跟着后面走，是【1 + b】！",
        "把平均数增长量当成增长率坑：没看清选项单位是“元/笔”还是“%”，直接套错公式！",
        "分子分母找反坑：问“平均每吨价格”是 `金额÷吨数`，问“每亿元产出多少吨”是 `吨数÷亿元`，严格坚持【后除前】！",
      ],
      memoryHook: "平均后除前，增速a减b除一加b；带%无AB，带单位才乘A除B！",
    },
    diagramSvg: svgFormula(
      "平均数增长率核心公式（严格区分增长量与比重差）",
      "r_平均 = (a − b) / (1 + b)",
      ["后除前定 A/B", "分母是 1+b !", "答案带百分号 %"],
      "防混对照：带具体单位(元/吨)是平均数增长量 (A/B)·(a−b)/(1+a)"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "平均数三胞胎一次讲透：现期/基期/增长量/增长率防混辨析",
        platformNote: "B站公开课 · 彻底分清 1+a 与 1+b",
        url: bili("花生十三 平均数增长率 资料分析"),
      },
      {
        teacher: "刘文超",
        title: "资料分析平均数核心公式与月均/日均时间陷阱",
        platformNote: "B站公开课 · 结合国考支付系统真题",
        url: bili("刘文超 平均数增长率 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/安徽 5 道平均数增长率、平均数增长量、月均/日均真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "平均数增长率与两期比重差易混题对比专练库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  // ======================== TIER 3 · 细分专题行星体 (6颗) ========================
  {
    id: "zl-09",
    name: "间隔增长率(r1+r2+r1r2)秒杀",
    shortName: "间隔增长率",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.54,
    armTwist: 0.27,
    elevation: 0.62,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "间隔增长率",
      "间隔基期",
      "比2020年增长",
      "比前年",
      "回落",
      "增速较上年同期",
      "两年",
      "隔年",
    ],
    tldr: "今年比前年（中间隔了一年）增长了多少？口诀 `R = r₁ + r₂ + r₁×r₂`；注意若题干说“增速回落/提高 x 个百分点”，先加减算出 `r₂`！",
    plainGuide: {
      intuition:
        "2022 年比 2021 年涨了 `r₁`，2021 年比 2020 年涨了 `r₂`，那 2022 年比 2020 年总共涨了多少？是利滚利复利关系：`(1+r₁)(1+r₂) - 1 = r₁ + r₂ + r₁×r₂`！有了这个总增速 `R`，不管后面再问【间隔基期】还是【间隔倍数】还是【间隔增长量】，全都瞬间退化成一步普通公式！",
      trigger5s:
        "发现问题年份和材料基期之间【正好跨两年（隔着中间一年）】，比如材料给 2022 年数据，问题问“2022 年比 2020 年增长了%”或求“2020 年量”→ 2 秒写出 `R = r₁ + r₂ + r₁×r₂`！",
      steps: [
        "【第 1 步·极速还原 r₂（头号挖坑点）】：材料常藏着 `r₂` 不直说，而是写“今年增速 `r₁` 较上年同期【提高】x 个百分点”→ 则上年 `r₂ = r₁ - x`；写“较上年同期【回落/放缓】x 个百分点”→ 则上年 `r₂ = r₁ + x`！（牢记：今年比去年高，说明去年更低→减；今年回落了，说明去年更高→加！）",
        "【第 2 步·套公式算 R】：`R = r₁ + r₂ + r₁ × r₂`。速算 `r₁ × r₂` 绝不硬乘：把其中一个化成百化分（如 `12.5% × 16% = 1/8 × 16% = 2%`），如果 `|r₁|、|r₂|` 都小于 10%，`r₁×r₂` 不到 1%，先算 `r₁ + r₂` 就能秒杀一大半！",
        "【第 3 步·三大衍生题型一键通】：①【间隔倍数】=`1 + R`；②【间隔基期】=`现期 / (1 + R)`；③【间隔增长量】=用 `R` 做百化分 `现期 ÷ (n + 1)`！",
        "【正负号小心】：若其中一年是负增长（下降），代入 `r₁×r₂` 时正负相乘得【负号】；两年全降，负负得【正号】！",
      ],
      pitfalls: [
        "“提高/回落”加减方向做反坑：看到“今年增长 10%，增速比上年回落 3 个百分点”，误以为去年是 `10%-3%=7%`——回落说明去年更高，去年是 `10%+3%=13%`！",
        "忽略 r₁×r₂ 项坑：当 `r₁=25%、r₂=20%` 时，`r₁×r₂=5%` 极其巨大，漏算直接选成 `45%` 而不是正解 `50%`！",
        "问“间隔倍数”忘加 1 坑：“2022 年是 2020 年的多少倍”是 `1 + R`，而“增长了多少倍”才是 `R`！",
      ],
      memoryHook: "隔年增长r1加r2，别忘尾巴r1乘r2；提高减来回落加，间隔基期除一加R！",
    },
    diagramSvg: svgTimeline(
      "间隔增长率 · 隔年复利时间轴与衍生全家桶",
      "2020 (基期)",
      "2021 (中间年)",
      "2022 (现期)",
      "r₂ (上年增速)",
      "r₁ (今年增速)",
      "R = r₁ + r₂ + r₁ × r₂   ｜   间隔基期 = A / (1 + R)",
      "高危排雷：今年增速比上年回落 x 个百分点 → 上年 r₂ = r₁ + x（回落加、提高减）"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "间隔增长率与间隔基期全家桶：5秒绕开“回落/提高”大坑",
        platformNote: "B站公开课 · 国省考年年必考",
        url: bili("高照 间隔增长率 间隔基期"),
      },
      {
        teacher: "花生十三",
        title: "间隔增长率速算技巧（含乘积增长率同源秒杀）",
        platformNote: "B站公开课 · r1×r2 百化分巧算",
        url: bili("花生十三 间隔增长率 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "2022 年软件业务收入比 2020 年增长（含增速回落陷阱）间隔增长率真题精解",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 安徽行测“2021年全国著作权登记总量”间隔基期真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-10",
    name: "年均增长率与年均增长量",
    shortName: "年均增长",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.59,
    armTwist: -0.28,
    elevation: -0.58,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "年均增长率",
      "年均增长量",
      "年均",
      "平均每年",
      "五年规划",
      "十四五",
      "十三五",
      "年份差",
    ],
    tldr: "年均增长量 `(末期-初期)/n` 直接减除；年均增长率 `(1+r)^n = 末/初` 绝对别开 n 次方，直接【代入居中选项估算】或比 `末/初`！",
    plainGuide: {
      intuition:
        "从 2020 年到 2024 年经过了 4 次增长（`n = 2024 - 2020 = 4`）。算【年均增长量】很简单：头尾相减除以 4；算【年均增长率】考场没有科学计算器开 4 次方，秘诀是倒过来算：先拿 `(末/初 - 1) ÷ n` 估个【上限值】，因为复利利滚利，真正年均增速必定【小于】这个平均值，再代入居中选项一秒验证！",
      trigger5s:
        "看见“年均增长（量/率）”第一件事先标出【年份差 n】，第二件事看是不是【江苏/五年规划特殊口径】，再分类型秒算！",
      steps: [
        "【年均增长量】：`年均增量 = (末期量 - 初期量) / n`；比较大小时，若 `n` 相同，只需直接比 `末期 - 初期`！",
        "【年均增长率比较】：当 `n` 相同，比较 `r` 大小等价于直接比较 `末期量 / 初期量`（分子大/倍数大则年均增速必大），连开方都不需要！",
        "【年均增长率计算三步杀】：①算 `末 / 初 = 1 + 总增速 R`；②因为复利滚雪球，必然有 `r < R / n`（先砍掉大于等于 `R/n` 的选项！）；③从剩余选项挑一个好算的居中项（如 10%、15%、20%）代入 `(1 + r)^n`（背熟 `1.1^3=1.331, 1.1^4=1.464, 1.2^3=1.728, 1.2^4=2.074`）直接夹逼锁答案！",
        "【年份差 n 超级避坑】：常规国考/联考“2020~2024 年”：`n = 2024 - 2020 = 4`；【特例】五年规划（如“十四五”2021~2025 年）及江苏真题有时基期前推一年到 2020 年（`n = 5`），要看材料有没有给出 2020 年数据！",
      ],
      pitfalls: [
        "把 2020~2024 错当 n=5 坑：数手指头数出 5 个年份就除以 5——错！2020 到 2024 中间只有 4 个增长间隔（`2024-2020=4`）！",
        "把总增速除以 n 直接当成 r 坑：4 年总共涨了 60%，直接选 `60%÷4=15%`——忘掉利滚利效应，真正答案一定小于 15%（约 12.5%）！",
        "审漏江苏/五年规划基期前推坑：遇“十三五/十四五期间年均增速”，先瞄一眼表格里有没有给前一年（如 2020 年）数据，有的话基期往往从前一年算起！",
      ],
      memoryHook: "年均增量减除n，年均增速必小于R除n；比较只看末除初，背熟1.1与1.2次方！",
    },
    diagramSvg: svgTimeline(
      "年均增长量 & 年均增长率 · 年份差 n 与复利夹逼术",
      "初期 A₀ (2020)",
      "经过 n = 末−初 个间隔",
      "末期 Aₙ (2024)",
      "间隔 n = 4 (常规)",
      "利滚利复利增长",
      "年均增量=(Aₙ−A₀)/n  ｜  年均增速 (1+r)ⁿ = Aₙ/A₀  ⇒  r < (Aₙ/A₀−1)/n",
      "必背次方：1.1³=1.331 · 1.1⁴=1.464 · 1.2³=1.728 · 1.2⁴=2.074 · 1.3³=2.197"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "年均增长率免开方秒杀：上限排除+居中代入+五年规划n值坑",
        platformNote: "B站公开课 · 攻克最烦计算题",
        url: bili("高照 年均增长率 资料分析"),
      },
      {
        teacher: "花生十三",
        title: "年均增长率与年均增长量核心公式与快速估算",
        platformNote: "B站公开课 · 常用次方速记",
        url: bili("花生十三 年均增长率"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "年均增长率常用次方表与五年规划年份差真题对比",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国省考年均增长量与年均增长率高频母题集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-11",
    name: "倍数与翻番(多几倍vs是几倍)",
    shortName: "倍数与翻番",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.64,
    armTwist: 0.16,
    elevation: 0.34,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "现期倍数",
      "基期倍数",
      "多少倍",
      "多几倍",
      "是几倍",
      "翻番",
      "翻一番",
      "翻两番",
      "增长了多少倍",
    ],
    linkedQuestionIds: ["xc-zl-03"],
    tldr: "“A 是 B 的几倍”=`A/B`；“A 比 B 多/增长了几倍”=`A/B - 1`（=增长率 r）；“翻 n 番”是乘以 `2^n`（翻两番=×4，不是×2）！",
    plainGuide: {
      intuition:
        "这一颗星专治最冤枉的“算对了却差了 1”血案！甲有 300 块，乙有 100 块：甲【是】乙的 `300/100 = 3` 倍，甲比乙【多/高出】`3 - 1 = 2` 倍！而“翻番”是 2 的指数倍——翻一番变 2 倍，翻两番变 `2×2=4` 倍，翻三番变 `2×2×2=8` 倍！",
      trigger5s:
        "只要看到题干带“倍”或“番”字，强制停顿 1 秒圈出动词：①看见“是几倍”→ `A/B`；②看见“多几倍 / 高出几倍 / 增长了几倍”→ `A/B - 1`；③看见“翻 n 番”→ 变成 `2^n` 倍！",
      steps: [
        "【核心三等式一键切换】：`是几倍 = A / B`；`多几倍（高出几倍/增长几倍）= A / B - 1 = 增长率 r`；反过来，若材料说“增长了 2.5 倍”，说明 `r = 250%`，现期是基期的 `3.5` 倍！",
        "【基期倍数同源速杀】：问“去年 A 是 B 的多少倍”，套基期比重同款公式 `(A/B) × (1+b)/(1+a)`，切记先查时间（现期还是基期）和单位（亿元还是万元）！",
        "【增量倍数避坑】：问“甲的增量是乙的增量的多少倍”——注意看清【两个都求增量】还是【一个增量一个是总量】（如 2025 山东真题问“甲的增长量是乙的经费（不是增量！）的多少倍”，读题少看两个字就白算半天）！",
        "【翻番速查】：翻 1 番 = `×2`（增长 100%）；翻 2 番 = `×4`（增长 300%）；翻 3 番 = `×8`（增长 700%）；翻 4 番 = `×16`！",
      ],
      pitfalls: [
        "“多几倍”忘减 1 坑：命题人最毒辣的标配选项就是把 `A/B` 和 `A/B - 1` 紧挨着放进 A 和 B（如 2.8 倍 vs 1.8 倍），一不留神直接阵亡！",
        "翻两番误当乘以 2 坑：把“国内生产总值翻两番”理解成变成原来的 2 倍——翻两番是 `2² = 4` 倍！",
        "基期倍数忘换单位坑：分子单位是“亿元”，分母单位是“万元”，粗心没统一单位直接差出 10000 倍或算错小数点！",
      ],
      memoryHook: "是几倍就A除B，多几倍定要减一；翻n番是2的n次方，两番4倍三番8！",
    },
    diagramSvg: svgDualCalc(
      "倍数与翻番 · 一字之差定生死对照卡",
      "是几倍 vs 多几倍",
      "A/B  vs  A/B − 1",
      "多/高/增长几倍 = 增长率 r（必减1）",
      "翻 n 番 = × 2ⁿ 倍",
      "1番×2 · 2番×4 · 3番×8",
      "翻两番是原来的 4 倍（增长 300%）",
      "易错",
      "基期倍数 = (A/B)·(1+b)/(1+a) · 务必先扫“亿元 vs 万元”单位一致"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "倍数与翻番高频陷阱全梳理（多几倍/基期倍数/增量倍数）",
        platformNote: "B站公开课 · 杜绝差 1 惨案",
        url: bili("高照 倍数 翻番 资料分析"),
      },
      {
        teacher: "刘文超",
        title: "资料分析倍数专题：10秒避开单位坑与“多几倍”文字坑",
        platformNote: "B站公开课 · 真实国省考母题",
        url: bili("刘文超 资料分析 倍数"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 浙江电梯增量倍数与 2025 山东 R&D 经费增量倍数真题精解",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "倍数、增长率与翻番文字辨析错题清单",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-12",
    name: "分数大小比较(差分法/直觉化同)",
    shortName: "分数比较",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.68,
    armTwist: -0.31,
    elevation: -0.74,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "分数比较",
      "大小比较",
      "差分法",
      "化同",
      "直除",
      "排序",
      "最大",
      "最小",
      "从高到低",
      "平均每笔业务",
    ],
    tldr: "比较四个分数的大小绝不要全算一遍！四级阶梯速判：先看一大一小和量级 → 再直除首位 → 再横纵看倍数 → 极接近时上差分法！",
    plainGuide: {
      intuition:
        "遇到给四个年份或四个部门的比重/平均数/增长率排序的题，傻算 4 次除法直接超 2 分钟！高手比较分数像打牌出顺子：能瞪眼看穿量级绝不动笔，能看分子分母谁涨得多（横向倍数）绝不直除，只有最后两个几乎一模一样的“双胞胎分数”才亮出【差分法】一刀封喉！",
      trigger5s:
        "看到“排序 / 最大的是 / 最小的是 / 比较四个比值”→ 按【①量级与分子大分母小 → ②直除首位 → ③横纵倍数 → ④差分法】四档逐级降维打击！",
      steps: [
        "【第 1 档·瞪眼秒杀】：①比量级（比如一个是 0.x，其余是 0.0x）；②比【分子大且分母小】者必大（如 `420/110 > 390/125`，0 秒胜出！）。",
        "【第 2 档·横向/纵向倍数法】：①【纵向看倍数】：如 `360/118`(超 3 倍) vs `290/105`(不到 3 倍) 秒判；②【横向看涨幅】：若分子分母都变大，看谁增长倍数（涨幅）大——如 `210/300` vs `250/330`，分子涨了约 20%，分母只涨了 10%，分子跑得快，所以后者更大！",
        "【第 3 档·差分法（专治双胞胎接近分数）】：把分子分母都大的叫【大分数】，都小的叫【小分数】，上下各自相减得【差分数 `Δ分子 / Δ分母`】。用【差分数】代替【大分数】跟【小分数】比：差分数 > 小分数 ⇒ 大分数 > 小分数（方向完全一致！）。",
        "【第 4 档·直除兜底】：如果实在不想拐弯，把最后二选一的两个分数直接截三位除前两位，3 秒照样出结果，考场怎么快怎么来！",
      ],
      pitfalls: [
        "差分法用错方向坑：忘记【差分数只代表大分数】！务必记牢：用差分数跟【小分数】比，差分数赢=大分数赢，差分数输=大分数输！",
        "不看排序选项偷懒技巧坑：排序题只要先找出【最大】或【最小】那一个，瞄一眼 ABCD 选项往往已经排除 3 个了，根本不用把四个全排完！",
        "增长率比较忘代“增量/基期”坑：比较 `增量 / 基期` 与比较 `增量 / 现期` 大小顺序完全一致（单调递增），直接比 `增量 / 现期` 或 `现期 / 基期` 更快！",
      ],
      memoryHook: "先看量级大小眼，再比分子分母涨；双胞胎上差分法，差赢小则大赢小！",
    },
    diagramSvg: svgStep4(
      "分数大小比较四档提速阶梯（专杀排序与最值题）",
      [
        ["① 瞪眼秒杀", "量级/分子大分母小"],
        ["② 横纵倍数", "谁涨幅大听谁的"],
        ["③ 差分绝杀", "差分数代大比小"],
        ["④ 选首尾项", "排1个看选项秒选"],
      ],
      "差分法核心：大分数 − 小分数 = 差分数 ｜ 差分数 > 小分数 ⇔ 大分数 > 小分数"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "分数比较四大神技：直觉化同、横纵倍数与差分法实战",
        platformNote: "B站公开课 · 排序题提速 3 倍",
        url: bili("花生十三 分数比较 差分法 资料分析"),
      },
      {
        teacher: "高照",
        title: "资料分析分数比较（含增长率比较等价转化：现/基）",
        platformNote: "B站公开课 · 零失误比较套路",
        url: bili("高照 分数比较 差分法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考“四大支付系统平均每笔业务金额排序”分数比较真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "分数大小比较与增长率大小比较高频母题汇总",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-13",
    name: "增量大小比较(大大则大/一大一小看倍数)",
    shortName: "增量比较",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.73,
    armTwist: 0.3,
    elevation: 0.68,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "增量比较",
      "增长量比较",
      "大大则大",
      "一大一小",
      "增量最大",
      "增量最小",
      "变化量",
      "柱状图",
    ],
    tldr: "比较两个正增长量的大小：现期大且增速也大，增量必大（大大则大）；一大一小看谁的倍数大，用 `现期×r` 估乘积或百化分 5 秒定胜负！",
    plainGuide: {
      intuition:
        "给四个省的产值和增速，问谁今年【增加得最多】——千万别傻傻把四个增长量全算出来！只要某个省底子又厚（现期大）、跑得又快（增速大），它的增量天生吊打别人（大大则大）！只有出现“A 现期大但增速小，B 现期小但增速大”的僵局时，才出手比一比谁的优势倍数碾压对方！",
      trigger5s:
        "问“同比增量最大 / 最小 / 增量排序”，且材料只给【现期量 A 和增速 r】→ 1 秒先扫【大大则大】淘汰弱者，剩下【一大一小】用 `现期 × r` 粗算对比（差距近时补看分母 `1+r`）！",
      steps: [
        "【核心铁律一·大大则大】：对于正增长量 `Δ = A × r / (1 + r)`，函数对 `A` 和 `r` 都是严格递增的！所以只要 `A₁ > A₂` 且 `r₁ > r₂`，必然 `Δ₁ > Δ₂`（无需计算直接淘汰较弱项！）。",
        "【核心铁律二·一大一小看倍数】：遇到 `A₁ > A₂` 但 `r₁ < r₂`：①先算 `A₁×r₁` 与 `A₂×r₂`（近似代替增量，谁的乘积明显大谁赢）；②注意当其中一个 `r` 极大（如 80% vs 10%）时，分母 `1+r` 不可忽略，直接上百化分 `A ÷ (n+1)` 精准一击！",
        "【特例·减少量比较（r 全负）】：减少量 `= A × |r| / (1 - |r|)`，依然严格满足【现期大且降幅 |r| 大 ⇒ 减少量必大（大大则大）】！",
        "【特例·变化量 vs 增长量审题坑】：①问“【增长量】最小”看带正负号（`-50 < +10`，负得越多越小！）；②问“【变化量/变化幅度】最大”看绝对值大小（不看正负号）！",
      ],
      pitfalls: [
        "忽略“变化量（绝对值）”与“增长量（带正负）”区别坑：问增长量最大选正最大；问变化量最大时，下降 800 亿的变化量大于增长 500 亿！",
        "高增速一大一小盲目只比 A×r 坑：比如 `A₁=100, r₁=100%`（增量 50）vs `A₂=600, r₂=11%`（增量≈60），光看 `A×r` 是 100 > 66 会判错，记住 `r > 30%` 必须带分母 `1+r` 或百化分！",
        "柱状图给相邻两年现期却去算增速坑：柱状图直接给了 2023 和 2024 现期量，增量就是直接看【相邻柱子高度差（末-初）】，直尺一比 2 秒出答案！",
      ],
      memoryHook: "现大r大必更大，一大一小比乘积；高增别忘一加r，带号增量绝变幅！",
    },
    diagramSvg: svgDualCalc(
      "增长量大小比较 · 大大则大 & 一大一小破局矩阵",
      "同向优势 · 大大则大",
      "A₁>A₂ 且 r₁>r₂ ⇒ Δ₁>Δ₂",
      "正增 / 减少量(|r|) 均严格成立，0秒淘汰",
      "反向僵局 · 一大一小",
      "估 A×r  /  高增用 A÷(n+1)",
      "r 均较小时看乘积；r>30% 必除 (1+r)",
      "秒判",
      "超级审题坑：增长量看正负号（正>负） ｜ 变化量/减少量看绝对值大小"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "增长量大小比较秒杀课：大大则大+一大一小看倍数（含高增速坑）",
        platformNote: "B站公开课 · 每年国省考高频题",
        url: bili("高照 增长量比较 大大则大"),
      },
      {
        teacher: "花生十三",
        title: "增量比较与柱状图直看高度差：10秒拿下综合分析选项",
        platformNote: "B站公开课 · 提速必刷",
        url: bili("花生十三 增长量比较 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "增长量比较（正增、减少量与绝对值变化量）典型错题合集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国省考增长量排序与综合分析增量判断真题库",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-14",
    name: "时间与单位高频挖坑清查(同比环比/累计当月)",
    shortName: "时间单位排雷",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.78,
    armTwist: -0.21,
    elevation: -0.45,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "环比",
      "累计",
      "当月",
      "亿元",
      "万元",
      "日均",
      "月均",
      "3月当月口径",
      "余额",
      "时点量",
      "单位换算",
      "千分",
    ],
    linkedQuestionIds: ["xc-zl-03"],
    tldr: "资料分析做错一半不是不会算，而是踩了文字坑！下笔前强制 3 秒安检：时间（现/基/累计/当月）、口径（同比/环比）、单位（亿/万/吨/公斤）！",
    plainGuide: {
      intuition:
        "命题人知道大家公式都背熟了，于是把最阴险的陷阱藏在括号、表头和不起眼的副词里：表头写着【累计】，题干偏问【当月】；左边单位是【亿元】，右边单位偷偷换【万元】；文字写【同比增长】，问题偏问【环比增长】！建立考前强制 3 秒安检习惯，白捡 3~5 分！",
      trigger5s:
        "动笔算之前强制给题干画三条下划线：①圈【时间范围】（2024还是2023？1~7月还是7月当月？）；②圈【对比方式】（同比还是环比？）；③圈【表头与选项单位】（亿/万、万亿元/亿元、人/人次、斤/公斤）！",
      steps: [
        "【坑一·累计 vs 当月】：材料给“1~8 月累计”和“8 月当月”，求“1~7 月”必须用【累计减当月】；若图表给“3~12 月各月累计”，求“5 月当月”= 1~5月累计 - 1~4月累计！",
        "【坑二·同比 vs 环比】：同比=和去年同一时期比（2025年8月 vs 2024年8月）；环比=和紧挨着的上一个统计周期比（2025年8月 vs 2025年7月；注意 1 月环比是去年 12 月，一季度环比是去年四季度！）。",
        "【坑三·单位换算连环杀】：`1 亿元 = 10000 万元`、`1 吨 = 1000 公斤 = 2000 斤`、`1 公顷 = 15 亩`、`1 平方公里 = 100 公顷`；尤其注意图表坐标轴单位（如“千亿元”或“%”与“‰”千分号！）。",
        "【坑四·日期天数与概念偷换】：月均除月份数（1~11月除11）、日均看大小月（1/3/5/7/8/10/12月31天，4/6/9/11月30天，闰年2月29天）；防偷换概念（“快递业务量”vs“业务收入”、“全社会”vs“规上工业”、“余额/时点量”vs“当月新增”）。",
      ],
      pitfalls: [
        "看到“1~11 月”下意识除以 12 坑：考场时间紧，大脑自动把月均当成除以 12，其实只到 11 月！",
        "表头里“（%）”看漏成绝对值坑：折线图纵轴标的是“增速（%）”，结果看着折线往下走就误以为“产量下降”——只要增速依然大于 0，产量依然在【增加】！",
        "月末余额当成全月累计坑：“1 月末贷款余额”是存量时点值，绝不能除以 31 天算日均发放额！",
      ],
      memoryHook: "动笔先做三秒检，时间口径单位显；累计减当算前段，增速为正量仍添！",
    },
    diagramSvg: svgTrapGrid6(
      "资料分析六大“防冤死”考前 3 秒强制安检表",
      [
        ["同比 vs 环比", "去年同月 ↔ 紧邻上月"],
        ["累计 vs 当月", "1~7月 = 1~8月 − 8月"],
        ["单位量级坑", "1亿=10000万 · 吨/公斤/‰"],
        ["天数份数坑", "1~11月÷11 · 三季度92天"],
        ["增速折线坑", "增速下降但>0 → 量仍增长"],
        ["主语偷换坑", "业务量↔收入 · 余额↔增量"],
      ],
      "习惯决定 90% 正确率：每题必圈【时间 + 口径 + 单位】再列式"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "资料分析 20 大高频文字陷阱清查：彻底告别会算却做错",
        platformNote: "B站公开课 · 考前必看排雷课",
        url: bili("高照 资料分析 陷阱 时间 单位"),
      },
      {
        teacher: "花生十三",
        title: "资料分析审题习惯养成：同比环比、累计当月与单位换算",
        platformNote: "B站公开课 · 稳拿 90%+ 正确率关键",
        url: bili("花生十三 资料分析 陷阱 累计 环比"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "“3月当月口径”“1月末余额（时点量）”“亿元/万元”高频陷阱真题汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2026 国考“1~11月月均”、2025 国考“三季度日均”与浙江环比真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ======================== TIER 4 · 外环边疆细节微星 (5颗) ========================
  {
    id: "zl-15",
    name: "拉动增长率与增长贡献率",
    shortName: "拉动与贡献率",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.81,
    armTwist: 0.34,
    elevation: -0.78,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "拉动增长",
      "拉动增长率",
      "增长贡献率",
      "贡献率",
      "同比增量约占",
      "拉动",
      "百分点",
    ],
    tldr: "分子都是“部分增长量”，区别全在分母：【拉动增长率】除“总体基期量”（单位百分点），【增长贡献率】除“总体增长量”（单位 %）！",
    plainGuide: {
      intuition:
        "假设你们班去年总分 1000 分，今年涨到 1100 分（总体增量 +100 分，总涨幅 10%），其中你一个人就涨了 40 分（部分增量 +40 分）：你对全班增长的【贡献率】=`40 / 100 = 40%`（你承包了全班增量里的 40%）；你【拉动】全班增长了 `40 / 1000 = 4` 个百分点（全班涨的 10 个百分点里，有 4 个百分点是你拉起来的）！",
      trigger5s:
        "题干出现“拉动……增长了多少个百分点”或“对……增长的贡献率 / 部分增量占总体增量的比重”→ 2 秒写出两个同分子公式，绝不把分母搞混！",
      steps: [
        "【增长贡献率】：`贡献率 = 部分增长量 / 总体增长量 × 100%`。本质就是“部分增量占总体增量的比重”（注意：部分可以是负贡献，且各部分贡献率相加等于 100%！）。",
        "【拉动增长率】：`拉动增长 = 部分增长量 / 总体基期量`（结果通常写作【X 个百分点】）。各部分拉动增长率相加，刚好等于【总体增长率】！",
        "【黄金桥梁公式（高频反求神技）】：观察两式比值立刻得出：`拉动增长率 = 增长贡献率 × 总体增长率`！已知其中任意两个，1 秒秒算第三个（例如“总体增速 8%，某产业贡献率 50%” → 拉动 `8% × 50% = 4` 个百分点）！",
        "【防算两遍增量】：问“部分增量占总体增量的比重（即贡献率）”时，分别用百化分算两个增量再相除，或写成 `(A/B) × [r_a/(1+r_a)] / [r_b/(1+r_b)]` 约分速算！",
      ],
      pitfalls: [
        "把拉动增长率的分母写成总体现期量坑：拉动增长率分母是【总体基期量】，只有总体增速极小时才可粗略近似现期，正常必须除基期！",
        "漏用黄金桥梁公式硬算坑：材料已经给了总体增速 6% 和拉动 2.4 个百分点，求贡献率直接 `2.4 / 6 = 40%`，2 秒出答案，千万别傻算基期量！",
        "以为贡献率不能超过 100% 坑：如果总体增量很小（某部分负增长拖后腿），另一部分的增长贡献率完全可以超过 100%！",
      ],
      memoryHook: "拉动增量除总基，贡献增量除总增；拉动等于贡献乘总率，两秒反求真轻松！",
    },
    diagramSvg: svgDualCalc(
      "拉动增长率 vs 增长贡献率 · 同分子双公式与桥梁",
      "拉动增长率（百分点）",
      "部分增量 / 总体基期",
      "各部分拉动之和 = 总体增长率",
      "增长贡献率（%）",
      "部分增量 / 总体增量",
      "各部分贡献之和 = 100%（可超100%）",
      "桥梁",
      "黄金桥梁：拉动增长率 = 增长贡献率 × 总体增长率（三缺一直接乘除秒杀）"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "拉动增长率与增长贡献率 5 分钟通关：黄金桥梁公式妙用",
        platformNote: "B站公开课 · 进阶拉分必会小众考点",
        url: bili("高照 拉动增长率 增长贡献率"),
      },
      {
        teacher: "花生十三",
        title: "资料分析冷门高频考点汇总：贡献率、拉动与两数之积",
        platformNote: "B站公开课 · 考前查漏补缺",
        url: bili("花生十三 增长贡献率 拉动增长率"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 国考地市“一带一路贸易额同比增量占中西部总增量比重”贡献率真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "拉动增长率与增长贡献率公式推导及反求真题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-16",
    name: "乘积增长率(总价=单价×数量)",
    shortName: "乘积增长率",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: -0.35,
    elevation: 0.84,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "乘积增长率",
      "两数之积",
      "总产量",
      "亩产",
      "播种面积",
      "销售额",
      "单价",
      "总价",
      "总收入",
      "同比增速",
    ],
    tldr: "只要指标满足 `A = B × C`（如总产=亩产×面积、总价=单价×销量），总增速直接照搬间隔增长率公式：`r_A = r_B + r_C + r_B×r_C`！",
    plainGuide: {
      intuition:
        "很多人遇到“今年小麦播种面积增长 5%，单产增长 4%，求总产量增长率”还在傻傻设特值算半天！其实 `总产 = 单产 × 面积` 和隔年复利 `(1+r₁)(1+r₂)` 在数学上是一对双胞胎——直接套 `r = r₁ + r₂ + r₁×r₂ = 5% + 4% + 0.2% = 9.2%`，3 秒出分！",
      trigger5s:
        "题干要求某个总量增速，但材料压根没给这个总量本身，反而给了它拆解出来的两个乘数各自的增速（如单价与销量、人均与人数、总量与比重）→ 2 秒秒套乘积增长率公式！",
      steps: [
        "【核心公式】：若 `A = B × C`，则 `r_A = r_B + r_C + r_B × r_C`（与间隔增长率一字不差！）。",
        "【熟记考场六大高频乘积变形】：①总产量 = 单位面积产量 × 播种面积；②销售额 = 单价 × 销售量；③总收入 = 人数 × 人均收入；④部分量 = 总体量 × 比重；⑤总利润 = 营业收入 × 利润率；⑥总耗时 = 次数 × 平均每次耗时。",
        "【逆向反求变式（回归平均数增长率）】：若已知 `r_A` 和 `r_B`，反求 `r_C`（即 `C = A / B`），公式立刻变回 `(r_A - r_B) / (1 + r_B)`——原来【乘积增长率】和【平均数增长率】互为逆运算！",
        "【注意正负号】：若面积下降 2%(-2%)、亩产增长 5%(+5%)，则总产增速 = `5% - 2% - 0.1% = +2.9%`！",
      ],
      pitfalls: [
        "认不出隐藏的“部分 = 总体 × 比重”乘积关系坑：材料给了总体增速 `r_总` 和比重增速 `r_比`（注意不是百分点！），求部分增速直接用乘积增长率！",
        "混淆“利润率上升 x 个百分点”与“增长 x%”坑：如果材料说利润率从 10% 升至 12%（上升 2 个百分点），那利润率的增长率是 `(12-10)/10 = +20%`，千万别把 2% 直接代进 `r_B`！",
        "漏算 `r_B × r_C` 尾项坑：当 `r_B` 和 `r_C` 都在 15% 以上时，交叉乘积项达 2%~5%，直接决定二选一生死！",
      ],
      memoryHook: "A等B乘C，总率套间隔；r1加r2再加积，单价销量亩产全秒杀！",
    },
    diagramSvg: svgTrapGrid6(
      "乘积增长率 r = r₁ + r₂ + r₁·r₂ · 六大高频应用场景",
      [
        ["总产 = 亩产 × 面积", "农业粮食高频必考"],
        ["总价 = 单价 × 销量", "零售外贸商品分析"],
        ["总收 = 人数 × 人均", "旅游收入 / 职工工资"],
        ["部分 = 总体 × 比重", "比重给增速时直接用"],
        ["利润 = 营收 × 利润率", "注意百分点先转增速!"],
        ["公式互逆彩蛋", "求乘积套间隔 · 求商套平均"],
      ],
      "超级排雷：若利润率从 10% 升至 12%，r₂ 是 +20% 而非 +2%！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "乘积增长率 5 分钟封神：一套公式贯通间隔、平均与两数之积",
        platformNote: "B站公开课 · 近年来省考/国考大热新考点",
        url: bili("花生十三 乘积增长率 资料分析"),
      },
      {
        teacher: "高照",
        title: "乘积增长率六大高频识别场景与易错真题精讲",
        platformNote: "B站公开课 · 3秒识别隐藏乘积关系",
        url: bili("高照 乘积增长率 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "两数之积增长率公式统一推导与高频变式例题",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国省考外贸总额/单价销量与利润率综合考查真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "zl-17",
    name: "基期和差快速估算技巧",
    shortName: "基期和差",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.9,
    armTwist: 0.19,
    elevation: -0.56,
    magnitude: 2,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "基期和差",
      "共约",
      "多约",
      "基期差",
      "基期和",
      "基期量计算",
      "比……多",
      "顺差",
    ],
    tldr: "遇到 `A/(1+a) ± B/(1+b)` 别急着算两次除法！先算现期和差 `A±B` 当锚点，结合 `a、b` 增速方向一秒砍掉 2~3 个干扰项！",
    plainGuide: {
      intuition:
        "基期和差是资料分析里出了名的“计算拦路虎”，命题人就喜欢把 `A ± B`（现期和差）塞进选项诱骗粗心考生。高手的反杀套路：先花 2 秒口算出【现期和差 `A ± B`】，看一眼两个增长率方向——比如两个都是正增长求基期和，那基期和一定【明显小于】现期和，选项里 ≥ 现期和的瞬间全军覆没！",
      trigger5s:
        "看到求去年两项（或三项）之和/之差（如“2022 年美术、摄影、文字作品登记量共约”“去年出口比进口多多少”）→ 先花 2 秒算现期和差定边界，再决定要不要精细算！",
      steps: [
        "【第 1 招·现期和差定界排除】：①求【基期和】且全为正增长 → 答案必 `< A + B`，且介于 `(A+B)/(1+r大)` 与 `(A+B)/(1+r小)` 之间（若增速接近，直接用混合增速估总体基期 `(A+B)/(1+r混)` 一步搞定！）；②求【基期差】→ 看谁缩水多，判断基期差比现期差变大还是变小，秒排 2 项！",
        "【第 2 招·“现期差 − 增量差”奇袭】：对于 `基期差 = (A - B) - (ΔA - ΔB)`，很多时候 `A - B` 口算 2 秒，再拿百化分估算 `ΔA` 和 `ΔB` 一相减，比做两次长除法快一倍且精度奇高！",
        "【第 3 招·截位分别直除兜底】：若两个增速一正一负且选项咬得特别紧，直接按选项差距分别截 3 位直除出两个基期量再加减，30 秒稳拿不冒险。",
        "【加和顺便看尾数】：如果是多个精准数求现期和差且选项末位不同，直接看最后一位尾数秒杀；但凡带估算/约字或除法的基期和差，严禁乱用尾数法！",
      ],
      pitfalls: [
        "直接选了现期和差 A±B 坑：算出 `A+B` 或 `A-B` 刚好在选项里，忘了退回去年！",
        "基期差把方向判反坑：比如今年 `A=500(+20%)`, `B=300(+2%)`，现期差=200；去年 A 缩水很大（约 417），B 几乎没动（约 294），所以去年差约 123（大幅变小！），别瞎猜成变大。",
        "三项基期和逐个死除坑：如果三项增速都在 10%~14% 之间，先把三项现期加起来直接除以 `1.12`，误差不到 1%，省掉两次除法！",
      ],
      memoryHook: "先算现期定边界，同增求和用合除；基期差改现差减增差，莫傻傻硬除两三回！",
    },
    diagramSvg: svgStep4(
      "基期和差 A/(1+a) ± B/(1+b) · 三招免死算提速链",
      [
        ["① 现期定界", "口算 A±B 排诱饵"],
        ["② 增速相近", "(A+B)/(1+r混)合算"],
        ["③ 巧转增量", "(A−B)−(ΔA−ΔB)"],
        ["④ 咬紧直除", "分截三位稳健加减"],
      ],
      "提速锦囊：多指标同向求和且增速相近 → 先求和再一步直除，快 3 倍！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "基期和差神速巧算：现期定界+差量转化+假设分配",
        platformNote: "B站公开课 · 攻克最耗时的基期和差",
        url: bili("花生十三 基期和差 资料分析"),
      },
      {
        teacher: "高照",
        title: "基期和差 3 种考场速算套路（含三项基期求和真题）",
        platformNote: "B站公开课 · 20秒搞定两步除法",
        url: bili("高照 基期和差 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025 安徽“2022年美术、摄影、文字作品著作权登记量共约”三项基期和真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "基期和差与贸易顺差基期估算真题解析",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-18",
    name: "综合分析题从C/D倒序排雷法",
    shortName: "综合分析倒序",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.95,
    armTwist: -0.37,
    elevation: 0.89,
    magnitude: 1,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "综合分析",
      "能够从上述资料中推出",
      "不能从上述资料中推出",
      "以下说法",
      "选非:未提及",
      "属实的是",
      "正确的是",
      "超过",
    ],
    tldr: "每篇资料最后一道综合分析题（4 小题合一）最耗时间！坚决执行“先圈选是/选非 → 从 C/D 倒序挑最简单项验证 → 遇大计算先跳”，1 分钟稳收！",
    plainGuide: {
      intuition:
        "综合分析题本质是 4 道独立小题捆在一起只给 1 道题的分！出题人把 A/B 做成巨长复杂计算就是为了拖垮你的心态。统计历年国省考大数据：正确答案落在 C/D 的概率超过 60%，且【文字直接查找/大小比较/两期升降】远比硬算快 5 倍——挑软柿子捏才是最高段位的考场智慧！",
      trigger5s:
        "看到每篇第 5 题“能/不能从上述资料中推出的是”→ 1 秒画大圈标清【选是（能推出）】还是【选非（不能推出）】，立刻从 D、C 两项里挑字最少、不用大算的先核对！",
      steps: [
        "【第 1 步·选是/选非死盯不看反】：尤其“不能推出 / 资料未提及”属于选非题，一旦看反直接白干 90 秒！",
        "【第 2 步·按计算量由易到难排优先级】：①【一等软柿子】：直接找数、文字概念判断、简单加减、两期比重升降、混合增长率范围；②【二等常规项】：一步乘法/除法（如“超过 50%”→只需看 `部分 × 2 > 总体` 改乘免除！）；③【三等硬骨头】：年均增长率、多步基期和差、复杂排序——最后再碰！",
        "【第 3 步·优先倒序验 D → C → B → A】：在难易度相近的选项里，严格从 D 和 C 倒着往回验，命中即停，坚决不看剩下未验证的硬骨头！",
        "【第 4 步·白嫖前四题现成算果】：综合分析题里常有一项直接考第 1~4 题刚算过的数字或增速，回头扫一眼刚才草稿纸，0 秒秒判！",
      ],
      pitfalls: [
        "强迫症从 A 硬算到 D 坑：花 1 分钟好不容易把 A 项基期和差算出来发现 A 是错的，回头一看 D 项只是翻表直接找数一眼就对，血亏！",
        "把“超过一半 / 超过三成”傻做除法坑：验证 `A/B > 50%` 直接口算 `2A > B`；验证 `A/B > 30%` 直接算 `B × 0.3 < A`，【化除为乘】快 4 倍！",
        "遇到“资料未提及”当成“错误”误判坑：选是题中“资料未给出无法判断”的选项属于不能推出，直接判错！",
      ],
      memoryHook: "先圈选是或选非，软柿子挑着捏；D和C先倒序验，除变乘来前题借！",
    },
    diagramSvg: svgStep4(
      "资料分析第 5 题（综合分析）· 60 秒降维破局策略",
      [
        ["① 圈选是/非", "防看反白干90秒"],
        ["② 挑软柿子", "找数/升降/化除为乘"],
        ["③ D→C 倒序", "命中即停绝不多算"],
        ["④ 复用前题", "白嫖1~4题现成结果"],
      ],
      "提速铁律：验“超过 50% / 超过 30%”一律改成乘法口算（2A>B / A>0.3B）！"
    ),
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "综合分析题 1 分钟满分策略：挑软柿子+倒序验算+防坑指南",
        platformNote: "B站公开课 · 资料分析省时王牌",
        url: bili("花生十三 综合分析 资料分析 倒序"),
      },
      {
        teacher: "高照",
        title: "综合分析“能推出/不能推出”高频真题实战演练",
        platformNote: "B站公开课 · 结合最新国省考套卷",
        url: bili("高照 综合分析 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "收录 2025-2026 国考/广东/安徽/山东/浙江 9 道综合分析真题全集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "综合分析题“由易到难”优先级判定与经典错题库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },

  {
    id: "zl-19",
    name: "顺差逆差与百分数/百分点辨析",
    shortName: "顺逆差与百分点",
    arm: "ziliao",
    module: "ziliao",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.99,
    armTwist: 0.35,
    elevation: -0.87,
    magnitude: 1,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "顺差",
      "逆差",
      "贸易顺差",
      "贸易逆差",
      "进出口",
      "百分点",
      "百分数",
      "外贸",
      "出口",
      "进口",
    ],
    tldr: "顺差=出口−进口（赚外汇），逆差=进口−出口；百分数（%）用来做乘除比，百分点（pp）用来做百分数之间的加减差！",
    plainGuide: {
      intuition:
        "外贸资料题几乎篇篇出现！记顺差只记一句大白话：【顺=赚钱=卖出去(出口)比买进来(进口)多】，所以 `顺差 = 出口 - 进口`；反之 `逆差 = 进口 - 出口`！再分清百分数和百分点：今年增速 12%、去年 10%，今年比去年【高 2 个百分点】（直接减 `12-10`），如果问“增速增长了百分之几”才是 `(12-10)/10 = 20%`！",
      trigger5s:
        "看到外贸题里的“顺差/逆差/进出口总值”秒写和差关系；看到“增速/比重较上年提高/回落了 X 个百分点”立刻知道直接【加减】不乘除！",
      steps: [
        "【外贸核心和差四连式】：①`进出口总额 = 出口 + 进口`；②`顺差 = 出口 - 进口`（出口 > 进口）；③`逆差 = 进口 - 出口`（进口 > 出口）；④【速判顺逆差神招】：只要 `出口 > 进出口总额的一半` 必为顺差，且 `顺差 = 2×出口 - 进出口总额 = 进出口总额 - 2×进口`（材料只给进出口总额和其一时 2 秒秒算！）。",
        "【百分数 vs 百分点铁律】：①【百分数(%)】表示比例/倍数关系，用于【增长率、比重、平均数增长率】；②【百分点】表示两个百分数直接做加减的差值，用于【两期比重差、两期增长率差、拉动增长率】！",
        "【警惕“降幅”与“增速”比较坑】：①比【增长率/增速】带正负号（`+2% > -10%`）；②比【降幅/变化幅度】看绝对值（下降 10% 的降幅大于下降 2% 的降幅，且正增长没有“降幅”！）。",
        "【基期顺差速算】：求去年贸易顺差，其实就是一道经典基期差 `出口/(1+r出) - 进口/(1+r进)`，注意若算出来是负数，说明去年是【贸易逆差】！",
      ],
      pitfalls: [
        "把“顺差 = 2×出口 − 总额”算漏乘 2 坑：材料只给进出口总额 100 亿和出口 60 亿，粗心把 `100 - 60 = 40`（这是进口！）当成顺差——顺差是 `60 - 40 = 20` 亿！",
        "百分数与百分点加减乘除乱混坑：材料说“2024 年增速 10%，比 2023 年加快 2 个百分点”，求 2023 年增速直接减 `10% - 2% = 8%`（千万别算 `10% / 1.02`！）。",
        "降幅扩大 vs 降幅收窄看反坑：去年下降 10%，今年下降 6% → 叫做【降幅收窄 4 个百分点】（但增速从 -10% 变为 -6%，是增速【提高 4 个百分点】！）。",
      ],
      memoryHook: "卖多顺差出减进，只给总额两倍减；百分乘除点加减，降幅绝对增速带号！",
    },
    diagramSvg: svgDualCalc(
      "贸易顺逆差速判 & 百分数 vs 百分点精辨",
      "顺差 / 逆差（外贸高频）",
      "顺差 = 出 − 进 = 2出 − 总",
      "出>进为顺差 · 进>出为逆差 · 切忌把进口当顺差",
      "百分数(%) vs 百分点(pp)",
      "乘除比(%)  vs  加减差(pp)",
      "12% 比 10% 高 2 个百分点（增速涨 20%）",
      "辨析",
      "降幅排雷：−10% → −6% 叫“降幅收窄 4 个百分点” / “增速提高 4 个百分点”"
    ),
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "资料分析高频统计术语一次扫盲：顺逆差、百分点、降幅收窄",
        platformNote: "B站公开课 · 统计术语零失误",
        url: bili("高照 顺差 逆差 百分点 资料分析"),
      },
      {
        teacher: "刘文超",
        title: "外贸进出口资料分析专题：顺差速算与基期差排雷",
        platformNote: "B站公开课 · 国考外贸高频主题",
        url: bili("刘文超 顺差 逆差 外贸 资料分析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "2025-2026 国考外贸进出口总额、进口额及增速百分点变化全套真题",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "资料分析常用统计术语（顺逆差/百分点/降幅/成数/翻番）速查手册",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
    ],
  },
];

export const ARM_ZILIAO_EDGES: KnowledgeEdge[] = [
  // Tier 1 核心三角
  { source: "zl-01", target: "zl-02", relation: "synergy", label: "百化分与截位直除并称资料分析速算双核：能化分化分，不能化分直接截位除" },
  { source: "zl-01", target: "zl-03", relation: "synergy", label: "两期比重差余下两项均小于|a-b|时，用百化分快速估算 (A/B)×(a-b)/(1+a)" },
  { source: "zl-02", target: "zl-03", relation: "prerequisite", label: "先用截位直除秒估现期比重 A/B，再结合 a-b 铁律 5 秒锁死两期比重差" },

  // Tier 1 -> Tier 2 骨干辐射
  { source: "zl-01", target: "zl-04", relation: "prerequisite", label: "百化分是增长量速算 A÷(n+1) / A÷(n-1) 的直接前置地基" },
  { source: "zl-02", target: "zl-05", relation: "prerequisite", label: "基期量计算当 |r|>5% 时直接依赖截位直除与选项差距判别法" },
  { source: "zl-01", target: "zl-05", relation: "synergy", label: "遇到 12.5%、16.7%、25% 等特征增速时，百化分求基期 A×n/(n+1) 更神速" },
  { source: "zl-02", target: "zl-06", relation: "prerequisite", label: "现期比重一步直除；基期比重先直除 A/B 再乘修正系数 (1+b)/(1+a)" },
  { source: "zl-03", target: "zl-06", relation: "contrast", label: "严辨两期比重差（百分点）与基期比重（百分数 %），切勿误把现期比重当答案" },
  { source: "zl-05", target: "zl-07", relation: "prerequisite", label: "混合增长率线段法偏向基期量大的一侧，高增速悬殊时须粗估基期量比" },
  { source: "zl-03", target: "zl-08", relation: "contrast", label: "考场最致命易混双胞胎：两期比重差 (A/B)(a-b)/(1+a) vs 平均数增长率 (a-b)/(1+b)" },
  { source: "zl-06", target: "zl-08", relation: "synergy", label: "基期比重、基期平均数、基期倍数共享完全同一公式 (A/B)×(1+b)/(1+a)" },

  // Tier 2 -> Tier 3 细分专题辐射
  { source: "zl-05", target: "zl-09", relation: "advanced", label: "先算隔年总增速 R=r1+r2+r1r2，再一键接入基期公式 A/(1+R) 破解间隔基期" },
  { source: "zl-04", target: "zl-09", relation: "synergy", label: "求出间隔总增速 R 后直接百化分 A÷(n+1)，同步秒杀间隔增长量" },
  { source: "zl-09", target: "zl-10", relation: "advanced", label: "两年间隔增长率是年均增长率 (1+r)^n=末/初 在 n=2 时的核心特例" },
  { source: "zl-06", target: "zl-11", relation: "synergy", label: "基期倍数与基期比重共用同一修正公式，重点排雷“多几倍减 1”与翻番指数" },
  { source: "zl-02", target: "zl-12", relation: "prerequisite", label: "分数大小比较结合截位直除首位、横纵倍数与差分法，专杀排序最值题" },
  { source: "zl-08", target: "zl-12", relation: "synergy", label: "平均数排序题（如平均每笔金额从高到低）高频调用分数比较四档阶梯" },
  { source: "zl-04", target: "zl-13", relation: "prerequisite", label: "增量比较先凭“大大则大”淘汰弱项，高增速一大一小直接调用百化分 A÷(n+1)" },
  { source: "zl-12", target: "zl-13", relation: "contrast", label: "分数比较看商 A/B，增量比较看 A×r/(1+r)，二者协同攻克全部比较类大题" },
  { source: "zl-05", target: "zl-14", relation: "synergy", label: "基期量、月均/日均、环比与当月口径高频叠加时间单位坑，动笔必先三秒安检" },
  { source: "zl-11", target: "zl-14", relation: "synergy", label: "倍数与翻番题最爱在“亿元 vs 万元”和“同比 vs 环比”处埋设连环坑" },

  // Tier 3 -> Tier 4 外环进阶与综合收网
  { source: "zl-04", target: "zl-15", relation: "advanced", label: "拉动增长率与增长贡献率分子皆为部分增长量，借黄金桥梁公式实现 2 秒反求" },
  { source: "zl-09", target: "zl-16", relation: "synergy", label: "乘积增长率与间隔增长率同源共享 r1+r2+r1r2，并与平均数增长率互为逆运算" },
  { source: "zl-08", target: "zl-16", relation: "contrast", label: "乘积关系 A=B×C 用 r1+r2+r1r2，商关系 C=A/B 用 (a-b)/(1+b)，一正一反全打通" },
  { source: "zl-05", target: "zl-17", relation: "advanced", label: "基期和差升级单基期计算：用现期和差定边界 + 增量差转化避开两次繁琐长除" },
  { source: "zl-07", target: "zl-17", relation: "synergy", label: "多指标基期求和且增速相近时，可借助混合增速 (A+B)/(1+r混) 一步速估" },
  { source: "zl-14", target: "zl-18", relation: "synergy", label: "综合分析题集结全部时间单位陷阱与大小比较，须倒序挑软柿子 + 三秒排雷" },
  { source: "zl-12", target: "zl-18", relation: "synergy", label: "综合分析常混入占比超半/超三成判断，用化除为乘与分数比较快速过筛" },
  { source: "zl-17", target: "zl-19", relation: "synergy", label: "求基期贸易顺差即基期差实战，并同步严辨百分数(%)与百分点(pp)差异" },
  { source: "zl-03", target: "zl-19", relation: "synergy", label: "两期比重差与增速回落均以“百分点”计量，准确区分乘除百分数与加减百分点" },
];
