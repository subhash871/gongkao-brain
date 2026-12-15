import type {
  FigureFlashItem,
  PoliticsTrapItem,
  WordPairItem,
} from "@/types/domain";

export const FIGURE_FLASH_ITEMS: FigureFlashItem[] = [
  {
    id: "ff-01",
    title: "对称轴定向旋转",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="45,20 26,64 45,52 64,64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <g transform="rotate(45 140 45)">
    <polygon points="140,20 121,64 140,52 159,64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  </g>
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <g transform="rotate(90 235 45)">
    <polygon points="235,20 216,64 235,52 254,64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  </g>
</svg>`,
    correctTrigger: "对称轴方向 / 旋转",
    triggerChoices: [
      "对称轴方向 / 旋转",
      "封闭面数量",
      "黑白块部分数",
      "曲直交点数",
    ],
    chainExplanation:
      "每幅图造型规整、仅有一条明显对称轴：竖直(|) → 右斜(/) → 水平(—)，顺时针每次旋转 45°。",
    secondaryChecks: [
      "先画唯一对称轴，观察顺/逆时针旋转角度（45°/90°）",
      "若选项同方向，再看对称轴与原图线条重合/垂直关系",
      "区分轴对称、中心对称与轴+中心双对称",
    ],
  },
  {
    id: "ff-02",
    title: "一笔画经典特征图",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <rect x="27" y="21" width="36" height="48" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="27" y1="45" x2="63" y2="45" stroke="currentColor" stroke-width="2.3"/>
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="140,18 147,38 168,38 151,50 157,70 140,58 123,70 129,50 112,38 133,38" fill="none" stroke="#2563eb" stroke-width="2.1" stroke-linejoin="round"/>
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="225" cy="45" r="18" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <circle cx="245" cy="45" r="18" fill="none" stroke="currentColor" stroke-width="2.3"/>
</svg>`,
    correctTrigger: "一笔画 / 奇点数",
    triggerChoices: [
      "位置规律 / 平移",
      "一笔画 / 奇点数",
      "直角数 / 垂直关系",
      "元素种类 / 素数量",
    ],
    chainExplanation:
      "“日”字、五角星、相交圆（“奥迪”变形）是国省考一笔画三大王牌标志图，奇点数分别为 2、0、0，全部一笔画！",
    secondaryChecks: [
      "切记端点也是奇点（度数为 1），切勿漏数出头线段",
      "笔画数 = 奇点数 ÷ 2（连通图 0 或 2 奇点为一笔画）",
      "看到“日”“田”“圆相切/相交”“多端点”立即触发笔画数检验",
    ],
  },
  {
    id: "ff-03",
    title: "黑白块部分数递增",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- Box 1: 1 black part -->
  <g transform="translate(18,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="1" y="1" width="16" height="16" fill="currentColor"/>
    <rect x="1" y="19" width="16" height="16" fill="currentColor"/>
    <rect x="19" y="19" width="16" height="16" fill="currentColor"/>
    <rect x="19" y="37" width="16" height="16" fill="currentColor"/>
  </g>
  <!-- Box 2: 2 black parts -->
  <g transform="translate(113,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="1" y="1" width="16" height="16" fill="currentColor"/>
    <rect x="19" y="1" width="16" height="16" fill="currentColor"/>
    <rect x="19" y="37" width="16" height="16" fill="currentColor"/>
    <rect x="37" y="37" width="16" height="16" fill="currentColor"/>
  </g>
  <!-- Box 3: 3 black parts -->
  <g transform="translate(208,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="1" y="1" width="16" height="16" fill="currentColor"/>
    <rect x="37" y="1" width="16" height="16" fill="currentColor"/>
    <rect x="19" y="37" width="16" height="16" fill="currentColor"/>
  </g>
</svg>`,
    correctTrigger: "黑白块部分数",
    triggerChoices: [
      "黑白块部分数",
      "样式遍历 / 去同存异",
      "曲直交点数",
      "内外框分开看",
    ],
    chainExplanation:
      "黑块个数不同（4、4、3）直接排除平移，立刻转查黑块连通部分数：1 部分 → 2 部分 → 3 部分！",
    secondaryChecks: [
      "黑白块口诀：数量相同先看平移，数量不同看对称/部分数/黑白运算/一笔画",
      "部分数按公共边连通计算（仅顶角相接不算连通）",
      "黑块没规律时，切记同步数“白球/白块”部分数",
    ],
  },
  {
    id: "ff-04",
    title: "封闭面数量递增",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- 2 faces -->
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <rect x="22" y="22" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="22" y1="22" x2="68" y2="68" stroke="#0d9488" stroke-width="2.2"/>
  <!-- 3 faces -->
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="140,18 114,68 166,68" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
  <line x1="140" y1="18" x2="131" y2="68" stroke="#0d9488" stroke-width="2.1"/>
  <line x1="140" y1="18" x2="149" y2="68" stroke="#0d9488" stroke-width="2.1"/>
  <!-- 4 faces -->
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <rect x="212" y="22" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="212" y1="22" x2="258" y2="68" stroke="#0d9488" stroke-width="2.1"/>
  <line x1="258" y1="22" x2="212" y2="68" stroke="#0d9488" stroke-width="2.1"/>
</svg>`,
    correctTrigger: "封闭面数量",
    triggerChoices: [
      "封闭面数量",
      "元素种类 / 素数量",
      "黑白块部分数",
      "位置规律 / 平移",
    ],
    chainExplanation:
      "外框被内部线条切割出清晰封闭空白区域：图1(2面) → 图2(3面) → 图3(4面)，第一反应秒数封闭面！",
    secondaryChecks: [
      "面数量选不出唯一答案时，查最大面/最小面的形状与对称性",
      "高频细化考点：所有面均为三角形、相同形状面的个数",
      "外框边数与面数做差/求和也是近年省考常客",
    ],
  },
  {
    id: "ff-05",
    title: "线条叠加·去同存异",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- Frame 1: Diamond + vertical -->
  <rect x="6" y="10" width="70" height="70" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="41,20 66,45 41,70 16,45" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <line x1="41" y1="20" x2="41" y2="70" stroke="#2563eb" stroke-width="2.4"/>
  <text x="90" y="51" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor" fill-opacity="0.5">+</text>
  <!-- Frame 2: Diamond + horizontal -->
  <rect x="104" y="10" width="70" height="70" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="139,20 164,45 139,70 114,45" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <line x1="114" y1="45" x2="164" y2="45" stroke="#2563eb" stroke-width="2.4"/>
  <text x="188" y="51" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor" fill-opacity="0.5">=</text>
  <!-- Frame 3: Cross only (diamond cancelled) -->
  <rect x="202" y="10" width="70" height="70" rx="6" fill="none" stroke="#2563eb" stroke-opacity="0.45" stroke-width="1.6"/>
  <line x1="237" y1="20" x2="237" y2="70" stroke="#2563eb" stroke-width="2.6"/>
  <line x1="212" y1="45" x2="262" y2="45" stroke="#2563eb" stroke-width="2.6"/>
</svg>`,
    correctTrigger: "样式遍历 / 去同存异",
    triggerChoices: [
      "一笔画 / 奇点数",
      "样式遍历 / 去同存异",
      "内外框分开看",
      "曲直交点数",
    ],
    chainExplanation:
      "线条组成相似且存在大片相同外框（菱形）→ 秒触样式叠加！图1 与图2 相同的菱形消去，不同的竖线与横线保留合成十字。",
    secondaryChecks: [
      "考场秒杀技巧：绝不画全图，直接盯住 1~2 条特征短线验证消留，排除 3 项",
      "警惕“先旋转/翻转再去同存异”的国考复合升级考法",
      "同步检验“去异存同”与“直接相加”",
    ],
  },
  {
    id: "ff-06",
    title: "垂直与直角数特征",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- 1 right angle -->
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polyline points="26,22 26,64 64,64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="26,54 36,54 36,64" fill="none" stroke="#d97706" stroke-width="1.8"/>
  <!-- 2 right angles -->
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polyline points="120,24 120,64 160,64 160,24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="120,54 130,54 130,64" fill="none" stroke="#d97706" stroke-width="1.8"/>
  <polyline points="150,64 150,54 160,54" fill="none" stroke="#d97706" stroke-width="1.8"/>
  <!-- 4 right angles (cross inside circle) -->
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="235" cy="45" r="24" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <line x1="211" y1="45" x2="259" y2="45" stroke="currentColor" stroke-width="2.4"/>
  <line x1="235" y1="21" x2="235" y2="69" stroke="currentColor" stroke-width="2.4"/>
  <rect x="235" y="37" width="8" height="8" fill="none" stroke="#d97706" stroke-width="1.6"/>
</svg>`,
    correctTrigger: "直角数 / 垂直关系",
    triggerChoices: [
      "直角数 / 垂直关系",
      "对称轴方向 / 旋转",
      "元素种类 / 素数量",
      "黑白块部分数",
    ],
    chainExplanation:
      "出现大量垂直折线、电话卡缺口、圆内正十字（明显人为修正出的直角）→ 5 秒触发直角数规律（1、2、4）！",
    secondaryChecks: [
      "常见直角暗示图：十字架、工字、电话卡、矩形缺一角、圆内直角直径",
      "若总数递增不明显，检查“内部直角数”或“锐角数”",
    ],
  },
  {
    id: "ff-07",
    title: "曲直交点数递增",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- 1 curve-straight intersection (tangent) -->
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="45" cy="52" r="18" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="18" y1="34" x2="72" y2="34" stroke="currentColor" stroke-width="2.3"/>
  <circle cx="45" cy="34" r="3.5" fill="#dc2626"/>
  <!-- 2 curve-straight intersections -->
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="140" cy="45" r="20" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="112" y1="45" x2="168" y2="45" stroke="currentColor" stroke-width="2.3"/>
  <circle cx="120" cy="45" r="3.5" fill="#dc2626"/>
  <circle cx="160" cy="45" r="3.5" fill="#dc2626"/>
  <!-- 3 curve-straight intersections -->
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="235" cy="49" r="19" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <line x1="208" y1="30" x2="262" y2="30" stroke="currentColor" stroke-width="2.2"/>
  <line x1="208" y1="53" x2="262" y2="53" stroke="currentColor" stroke-width="2.2"/>
  <circle cx="235" cy="30" r="3.5" fill="#dc2626"/>
  <circle cx="216.4" cy="53" r="3.5" fill="#dc2626"/>
  <circle cx="253.6" cy="53" r="3.5" fill="#dc2626"/>
</svg>`,
    correctTrigger: "曲直交点数",
    triggerChoices: [
      "曲直交点数",
      "封闭面数量",
      "对称轴方向 / 旋转",
      "位置规律 / 平移",
    ],
    chainExplanation:
      "每幅图都由“纯圆/弧线 + 直线”相切相交构成 → 立即放弃数总交点，直奔【曲直交点数】：1 → 2 → 3！",
    secondaryChecks: [
      "切点也属于曲直交点，万不可漏数！",
      "曲直交点无规律时，再看框内交点 / 框上交点（圆内点）",
    ],
  },
  {
    id: "ff-08",
    title: "独立小元素种类递增",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- 1 kind -->
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="32" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <circle cx="58" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <circle cx="45" cy="58" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <!-- 2 kinds -->
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="127" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <circle cx="153" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <polygon points="140,49 131,66 149,66" fill="#7c3aed"/>
  <!-- 3 kinds -->
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <circle cx="222" cy="34" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <polygon points="248,26 239,42 257,42" fill="#7c3aed"/>
  <rect x="227" y="51" width="16" height="16" fill="none" stroke="#0d9488" stroke-width="2.2"/>
</svg>`,
    correctTrigger: "元素种类 / 素数量",
    triggerChoices: [
      "样式遍历 / 去同存异",
      "元素种类 / 素数量",
      "一笔画 / 奇点数",
      "直角数 / 垂直关系",
    ],
    chainExplanation:
      "画面出现多个独立散落的几何小图标 → 3 秒触发“素”考法：先数种类（1 种 → 2 种 → 3 种），再数个数与元素换算！",
    secondaryChecks: [
      "若仅有 2 种小元素且总个数无递增，立刻检查【元素换算】（1△ = 2○ 等差）",
      "也常考“相邻两图有且仅有 1 种相同元素”或“元素传递”",
    ],
  },
  {
    id: "ff-09",
    title: "元素同轨步进平移",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- Grid 1 -->
  <g transform="translate(18,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="2" y="2" width="14" height="14" rx="2" fill="#2563eb"/>
    <circle cx="45" cy="45" r="6" fill="#d97706"/>
  </g>
  <!-- Grid 2 -->
  <g transform="translate(113,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="20" y="2" width="14" height="14" rx="2" fill="#2563eb"/>
    <circle cx="27" cy="45" r="6" fill="#d97706"/>
  </g>
  <!-- Grid 3 -->
  <g transform="translate(208,18)">
    <rect x="0" y="0" width="54" height="54" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.4"/>
    <line x1="18" y1="0" x2="18" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="36" y1="0" x2="36" y2="54" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="18" x2="54" y2="18" stroke="currentColor" stroke-opacity="0.25"/>
    <line x1="0" y1="36" x2="54" y2="36" stroke="currentColor" stroke-opacity="0.25"/>
    <rect x="38" y="2" width="14" height="14" rx="2" fill="#2563eb"/>
    <circle cx="9" cy="45" r="6" fill="#d97706"/>
  </g>
</svg>`,
    correctTrigger: "位置规律 / 平移",
    triggerChoices: [
      "位置规律 / 平移",
      "黑白块部分数",
      "封闭面数量",
      "直角数 / 垂直关系",
    ],
    chainExplanation:
      "元素组成完全相同（1 蓝块 + 1 橙圆）且格子背景一致 → 条件反射看位置平移！蓝块沿顶行右移 1 格，橙圆沿底行左移 1 格。",
    secondaryChecks: [
      "走到底后注意辨别“穿墙循环”还是“碰壁反弹”",
      "4×4 宫格中出现中心 4 格不动时，立刻按“内外圈分开顺/逆时针转”破解",
    ],
  },
  {
    id: "ff-10",
    title: "内外框独立演变",
    svg: `<svg viewBox="0 0 280 90" xmlns="http://www.w3.org/2000/svg" class="w-full max-w-[340px] h-auto">
  <!-- Triangle + inner circle -->
  <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="45,18 19,66 71,66" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
  <circle cx="45" cy="49" r="8" fill="#059669"/>
  <!-- Square + inner square -->
  <rect x="103" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <rect x="116" y="21" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.3"/>
  <rect x="132" y="37" width="16" height="16" fill="#059669"/>
  <!-- Pentagon + inner triangle -->
  <rect x="198" y="8" width="74" height="74" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.4"/>
  <polygon points="235,18 261,37 251,67 219,67 209,37" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
  <polygon points="235,34 225,53 245,53" fill="#059669"/>
</svg>`,
    correctTrigger: "内外框分开看",
    triggerChoices: [
      "曲直交点数",
      "内外框分开看",
      "样式遍历 / 去同存异",
      "一笔画 / 奇点数",
    ],
    chainExplanation:
      "图形呈现明显的“外轮廓多边形 + 内部独立图形”分层结构 → 必须拆成内外两套规律！外框边数 3 → 4 → 5 递增，内部独立变化。",
    secondaryChecks: [
      "常见内外联动：外框边数与内部面数/线条数相等或差值恒定",
      "近年国考极爱考：内外对称轴夹角（平行 / 垂直 / 45°）",
    ],
  },
];

export const WORD_PAIR_ITEMS: WordPairItem[] = [
  {
    id: "wp-01",
    wordA: "推脱",
    wordB: "推托",
    diffDimensions: {
      severity: "“推脱”程度偏重于彻底卸责；“推托”侧重找借口委婉拒绝",
      emotion: "“推脱”多含贬义（逃避担当）；“推托”偏中性或微贬",
      collocation: "推脱责任/过错/干系；推托之词/推托生病/推托不去",
      context: "看对象：甩掉【责任/任务】用“推脱”；借故拒绝【请求/邀请】用“推托”",
    },
    sentence:
      "面对巡视反馈的环保整改清单，个别基层干部不仅没有立行立改，反而百般______责任，试图将历史遗留问题当作不作为的挡箭牌。",
    answer: "A",
    explanation:
      "空格直接搭配宾语“责任”，甩掉应尽职责必选“推脱”（A）；“推托”侧重借故推辞别人请求，不能直接搭配“责任”。",
  },
  {
    id: "wp-02",
    wordA: "相得益彰",
    wordB: "相辅相成",
    diffDimensions: {
      severity: "“相得益彰”= 锦上添花（1+1>2 更显光彩）；“相辅相成”= 缺一不可（互相依存）",
      emotion: "二者均为褒义，但前者强调美感/效果凸显，后者强调功能必要互补",
      collocation: "古建与夜景相得益彰；立法与执法相辅相成、缺一不可",
      context: "有“缺一不可/互相促进”选相辅相成；有“更加出彩/互相映衬”选相得益彰",
    },
    sentence:
      "在现代化治理体系中，刚性的法治底线与柔性的德治教化______、缺一不可，共同托举起社会长治久安的稳固基石。",
    answer: "B",
    explanation:
      "后文明确提示“缺一不可”，强调法治与德治互相配合、彼此支撑的必要互补关系，锁定“相辅相成”（B）。",
  },
  {
    id: "wp-03",
    wordA: "一蹴而就",
    wordB: "一挥而就",
    diffDimensions: {
      severity: "“一蹴而就”指宏大工程/目标一步成功；“一挥而就”指才思敏捷下笔即成",
      emotion: "“一蹴而就”常用于否定句（并非一蹴而就）；“一挥而就”为纯褒义赞美",
      collocation: "改革/转型不能一蹴而就；诗文/书法/画作一挥而就",
      context: "谈政策、改革、产业升级用“一蹴而就”；谈写文章、作画、题字用“一挥而就”",
    },
    sentence:
      "核心关键技术攻关从来不是______的短跑，而是需要数十年坐冷板凳、持续投入“耐心资本”的马拉松。",
    answer: "A",
    explanation:
      "语境强调科研攻关需要长期积累、不可能一步登天，搭配否定结构“从来不是……”，精准对应“一蹴而就”（A）。",
  },
  {
    id: "wp-04",
    wordA: "遏制",
    wordB: "遏止",
    diffDimensions: {
      severity: "“遏制”重在控制、压住势头（可未完全停止）；“遏止”重在彻底阻止、令其停止",
      emotion: "均为中性偏严肃的政务/书面动词，多用于消极趋势",
      collocation: "有效遏制腐败蔓延势头/通胀抬头；历史潮流不可遏止",
      context: "搭配“势头/现象/增量”选“遏制”；搭配“潮流/洪流/脚步（不可遏止）”选“遏止”",
    },
    sentence:
      "通过穿透式监管与联合惩戒，相关部门有效______了资本无序扩张与“内卷式”恶性价格战的蔓延势头。",
    answer: "A",
    explanation:
      "搭配“蔓延势头”且强调有效控制压制其扩散，选“遏制”（A）；“遏止”侧重令其彻底停止（常用于“不可遏止的潮流”）。",
  },
  {
    id: "wp-05",
    wordA: "不以为然",
    wordB: "不以为意",
    diffDimensions: {
      severity: "“不以为然”= 认为不对（观点反对）；“不以为意”= 不放在心上（态度轻视）",
      emotion: "两者皆可偏贬，但心理落脚点截然不同（认知否定 vs 麻痹大意）",
      collocation: "对专家建议不以为然（觉得不对）；对安全隐患不以为意（毫不在乎）",
      context: "前文是【警告/隐患/提醒】且麻痹大意 → 不以为意；前文是【观点/方案】觉得不对 → 不以为然",
    },
    sentence:
      "面对消防部门三次下达的线路老化整改通知，该仓储企业负责人却______，认为“这么多年都没起火”，最终酿成惨重火灾。",
    answer: "B",
    explanation:
      "负责人对安全整改通知漫不经心、心存侥幸不放在心上，精准对应“不以为意”（B）；若选“不以为然”则意为认为整改通知在道理上不对，不如 B 精准。",
  },
  {
    id: "wp-06",
    wordA: "南辕北辙",
    wordB: "背道而驰",
    diffDimensions: {
      severity: "“南辕北辙”= 自身行动与自身目标相反；“背道而驰”= 两者方向或理念完全相反",
      emotion: "均含贬义，批评方向性根本错误",
      collocation: "做法与初衷南辕北辙；与绿色发展理念背道而驰",
      context: "主语往往是【同一主体的手段 vs 目的】用南辕北辙；涉及【与时代潮流/政策原则相对立】首选背道而驰",
    },
    sentence:
      "任何企图以保护主义筑起“小院高墙”、人为割裂全球产业链的行径，都与经济全球化的历史大势______。",
    answer: "B",
    explanation:
      "语境对比的是“保护主义行径”与“历史大势”两者方向完全对立，非自身目的与手段矛盾，必选“背道而驰”（B）。",
  },
  {
    id: "wp-07",
    wordA: "休戚与共",
    wordB: "息息相关",
    diffDimensions: {
      severity: "“休戚与共”= 祸福同担、利害一致（程度极深）；“息息相关”= 联系紧密（范围更广）",
      emotion: "“休戚与共”带强烈命运共同体情感温度；“息息相关”偏客观陈述关联性",
      collocation: "党群休戚与共、命运共同体；民生与物价息息相关",
      context: "仅用于【人/群体/国家/命运】间同甘共苦用“休戚与共”；涉及【事物/指标/生活】关系紧密用“息息相关”",
    },
    sentence:
      "从社区养老食堂到托育服务网点，这些看似细微的“关键小事”，都与千家万户的日常幸福感______。",
    answer: "B",
    explanation:
      "连接对象是“社区服务小事”与“日常幸福感”（抽象事物间关系密切），不能用只形容人或群体祸福同担的“休戚与共”，选“息息相关”（B）。",
  },
  {
    id: "wp-08",
    wordA: "如履薄冰",
    wordB: "战战兢兢",
    diffDimensions: {
      severity: "“如履薄冰”强调面对风险高度谨慎敬畏；“战战兢兢”侧重极度恐惧发抖",
      emotion: "“如履薄冰”常作褒义/中性（履职敬畏之心）；“战战兢兢”多含贬义（胆怯心虚）",
      collocation: "始终保持如履薄冰的谨慎；在铁证面前战战兢兢",
      context: "赞扬领导干部居安思危、敬畏权力与安全底线，100% 选“如履薄冰”",
    },
    sentence:
      "安全生产容不得半点麻痹松懈，一线监管人员必须始终保持______的危机意识，把隐患排查落细到每一个班组。",
    answer: "A",
    explanation:
      "正面肯定监管人员审慎敬畏、时刻警惕风险的职业态度，应选“如履薄冰”（A）；“战战兢兢”偏害怕发抖，色彩不符。",
  },
  {
    id: "wp-09",
    wordA: "耳濡目染",
    wordB: "潜移默化",
    diffDimensions: {
      severity: "“耳濡目染”强调经常听看自然受影响（主语为人）；“潜移默化”强调外部力量暗中改变人的思想（主语常为文化/环境）",
      emotion: "均为中性偏褒义，重在无形浸润",
      collocation: "从小耳濡目染；文化/家风的潜移默化",
      context: "做定语修饰【作用/影响】或主语为【环境/制度/艺术】选“潜移默化”；主语是【人】长期见闻选“耳濡目染”",
    },
    sentence:
      "优秀的廉洁文化润物无声，能够通过______的浸润熏陶，在广大党员干部心中筑牢不想腐的思想堤坝。",
    answer: "B",
    explanation:
      "主语是“廉洁文化”，且直接搭配“浸润熏陶”作定语，强调文化对思想观念无形中的深刻转化，锁定“潜移默化”（B）。",
  },
  {
    id: "wp-10",
    wordA: "无可厚非",
    wordB: "无可非议",
    diffDimensions: {
      severity: "“无可厚非”= 有小缺点但情有可原（不必过分责备）；“无可非议”= 完美无瑕（找不出任何毛病）",
      emotion: "前者带“宽容谅解”意味（后常接转折“但……”）；后者为极高褒奖",
      collocation: "追求流量本无可厚非，但不能突破底线；其学术严谨态度无可非议",
      context: "看见【本……，但/然而……】让步转折结构，99% 锁死“无可厚非”！",
    },
    sentence:
      "文旅景区适度开发网红打卡项目以吸引年轻客流本______，但若一味跟风克隆、丢掉了本土文化灵魂，终究难逃昙花一现的命运。",
    answer: "A",
    explanation:
      "经典“本……，但……”让步转折语境：承认做法可以理解、不必过度苛责，但随之指出弊端，必选“无可厚非”（A）。",
  },
  {
    id: "wp-11",
    wordA: "见微知著",
    wordB: "一叶知秋",
    diffDimensions: {
      severity: "“见微知著”重在由微小苗头洞察本质规律与宏观趋势（偏向能力/方法）；“一叶知秋”侧重由细微征兆感知大局将变（多指时局/萧条）",
      emotion: "“见微知著”多用于政务治理、风险研判褒义赞美；“一叶知秋”文学意境更浓",
      collocation: "提升见微知著的风险洞察力；从细枝末节中见微知著",
      context: "搭配【能力/洞察力/本质/大局】的公文语境首选“见微知著”",
    },
    sentence:
      "基层应急管理贵在______，要善于从群众反映的零星苗头性诉求中精准研判区域性、系统性风险隐患。",
    answer: "A",
    explanation:
      "语境强调通过零星苗头洞察系统性风险本质的治理能力，属于典型的政务分析表达，精准锁定“见微知著”（A）。",
  },
  {
    id: "wp-12",
    wordA: "因地制宜",
    wordB: "因势利导",
    diffDimensions: {
      severity: "“因地制宜”= 按各地空间/资源禀赋制定方案；“因势利导”= 顺应发展趋势加以引导",
      emotion: "均为高频褒义政策方法论词",
      collocation: "因地制宜发展新质生产力；顺应消费升级趋势因势利导",
      context: "抓关键词：前文提【不同地区/禀赋差异/乡情】选因地制宜；前文提【潮流/趋势/苗头/热潮】选因势利导",
    },
    sentence:
      "面对年轻人热衷“反向旅游”与小城漫游的新风尚，地方文旅部门不必强行造景，而应______，将生态慢生活与市井烟火气转化为持久消费力。",
    answer: "B",
    explanation:
      "前文核心触发词是“新风尚”（发展趋势与热潮），强调顺应市场趋势顺势引导转化，选“因势利导”（B）。",
  },
];

export const POLITICS_TRAP_ITEMS: PoliticsTrapItem[] = [
  {
    id: "pt-01",
    topic: "高质量发展的核心定位",
    statement:
      "在全面建设社会主义现代化国家的战略布局中，高质量发展处于______地位。",
    trapTarget: "易与“基础性、战略性支撑（科教人才）”或“本质要求”混淆",
    options: [
      { key: "A", text: "首要任务" },
      { key: "B", text: "基础性、战略性支撑" },
      { key: "C", text: "重要保障" },
      { key: "D", text: "必然要求" },
    ],
    answer: "A",
    pitfallAnalysis:
      "二十大及二十届三中全会反复锚定：高质量发展是全面建设社会主义现代化国家的“首要任务”，一字不可替换。",
    shenlunUsage:
      "【大作文开篇定调】高质量发展是全面建设社会主义现代化国家的首要任务。面向新征程，唯有把质的有效提升和量的合理增长统一起来，方能筑牢中国式现代化的坚实物质技术基础。",
  },
  {
    id: "pt-02",
    topic: "进一步全面深化改革的总目标",
    statement:
      "党的二十届三中全会明确，进一步全面深化改革的总目标是继续完善和发展中国特色社会主义制度，推进______。",
    trapTarget: "易被篡改为“实现全面小康”或“建成科技强国”等分领域目标",
    options: [
      { key: "A", text: "国家治理体系和治理能力现代化" },
      { key: "B", text: "产业体系高端化与绿色化" },
      { key: "C", text: "共同富裕取得决定性进展" },
      { key: "D", text: "全过程人民民主制度化" },
    ],
    answer: "A",
    pitfallAnalysis:
      "总目标“两句话”雷打不动：继续完善和发展中国特色社会主义制度，推进国家治理体系和治理能力现代化。切勿与 2035 年分领域目标混为一谈。",
    shenlunUsage:
      "【治理类作文总论点】进一步全面深化改革，核心指向就是完善和发展中国特色社会主义制度、推进国家治理体系和治理能力现代化，把制度优势源源不断转化为治理效能。",
  },
  {
    id: "pt-03",
    topic: "教育、科技、人才的战略定性",
    statement:
      "党的二十大与二十届三中全会共同指出，教育、科技、人才是中国式现代化的______。",
    trapTarget: "命题人极爱偷换为“根本保证”或“鲜明标识”",
    options: [
      { key: "A", text: "鲜明标识" },
      { key: "B", text: "基础性、战略性支撑" },
      { key: "C", text: "根本政治保证" },
      { key: "D", text: "重要物质基础" },
    ],
    answer: "B",
    pitfallAnalysis:
      "精准对应：教育、科技、人才 = 基础性、战略性支撑；开放 = 鲜明标识；党的领导 = 根本保证。",
    shenlunUsage:
      "【科教人才类分论点】教育、科技、人才是中国式现代化的基础性、战略性支撑。统筹推进教育科技人才体制机制一体改革，方能打通创新链、产业链、资金链、人才链深度融合的任督二脉。",
  },
  {
    id: "pt-04",
    topic: "高水平社会主义市场经济体制定位",
    statement:
      "高水平社会主义市场经济体制是中国式现代化的______，必须更好发挥市场机制作用，既“放得活”又“管得住”。",
    trapTarget: "常把“重要保障”偷换为“必然要求”或“首要任务”",
    options: [
      { key: "A", text: "首要任务" },
      { key: "B", text: "必然要求" },
      { key: "C", text: "重要保障" },
      { key: "D", text: "鲜明底色" },
    ],
    answer: "C",
    pitfallAnalysis:
      "牢记双“重要保障”：高水平社会主义市场经济体制是中国式现代化的重要保障；法治是中国式现代化的重要保障。",
    shenlunUsage:
      "【经济体制改革金句】高水平社会主义市场经济体制是中国式现代化的重要保障。坚持有效市场和有为政府更好结合，既“放得活”又“管得住”，才能实现资源配置效率最优化和效益最大化。",
  },
  {
    id: "pt-05",
    topic: "新质生产力的核心标志",
    statement:
      "新质生产力是由技术革命性突破、生产要素创新性配置、产业深度转型升级而催生的，其核心标志是______。",
    trapTarget: "易与“基本内涵（劳动者/资料/对象跃升）”或“特点（创新）”混淆",
    options: [
      { key: "A", text: "全要素生产率大幅提升" },
      { key: "B", text: "传统产业全面退出市场" },
      { key: "C", text: "劳动者与劳动资料数量倍增" },
      { key: "D", text: "资本要素占比持续扩大" },
    ],
    answer: "A",
    pitfallAnalysis:
      "背死四要素：核心标志 = 全要素生产率大幅提升；基本内涵 = 劳动者、劳动资料、劳动对象及其优化组合的跃升；特点 = 创新；关键 = 质优。",
    shenlunUsage:
      "【新质生产力核心论据】新质生产力以全要素生产率大幅提升为核心标志，特点是创新，关键在质优，本质是先进生产力，要求我们告别要素粗放堆砌，转向以科技创新引领产业全面跃升。",
  },
  {
    id: "pt-06",
    topic: "城乡融合发展的战略定性",
    statement:
      "党的二十届三中全会强调，______是中国式现代化的必然要求，必须统筹新型工业化、新型城镇化和乡村全面振兴。",
    trapTarget: "常把“城乡融合发展”偷换为“单一城市扩张”，或把“必然要求”改作“本质要求”",
    options: [
      { key: "A", text: "城乡融合发展" },
      { key: "B", text: "城镇规模无限扩张" },
      { key: "C", text: "农业单一化生产" },
      { key: "D", text: "超大城市优先集聚" },
    ],
    answer: "A",
    pitfallAnalysis:
      "标准原句：城乡融合发展是中国式现代化的必然要求。同时记住“三统筹”：新型工业化、新型城镇化、乡村全面振兴。",
    shenlunUsage:
      "【乡村振兴作文分论点】城乡融合发展是中国式现代化的必然要求。打破要素单向流出壁垒，统筹新型城镇化与乡村全面振兴，方能绘就城乡双向奔赴、共同繁荣的现代化新图景。",
  },
  {
    id: "pt-07",
    topic: "全过程人民民主的本质定位",
    statement:
      "发展全过程人民民主是中国式现代化的本质要求，全过程人民民主是社会主义民主政治的______。",
    trapTarget: "极易与“最广泛、最真实、最管用（特点）”或“根本制度”混淆",
    options: [
      { key: "A", text: "具体实现形式" },
      { key: "B", text: "本质属性" },
      { key: "C", text: "重要补充" },
      { key: "D", text: "阶段性目标" },
    ],
    answer: "B",
    pitfallAnalysis:
      "精准辨析：全过程人民民主是社会主义民主政治的【本质属性】，是【最广泛、最真实、最管用】的民主。",
    shenlunUsage:
      "【基层民主/治理金句】全过程人民民主是社会主义民主政治的本质属性。从“云端微议事厅”到“院坝协商会”，把民主实践嵌入基层治理全链条，才能让群众真正成为社会治理的参与者与受益者。",
  },
  {
    id: "pt-08",
    topic: "全面依法治国的总抓手",
    statement:
      "法治是中国式现代化的重要保障。推进全面依法治国的总抓手是______。",
    trapTarget: "易与“根本目的（依法保障人民权益）”或“关键（严格执法）”混淆",
    options: [
      { key: "A", text: "深化司法责任制改革" },
      { key: "B", text: "推进全民守法普法" },
      { key: "C", text: "建设中国特色社会主义法治体系" },
      { key: "D", text: "加快涉外法治人才培养" },
    ],
    answer: "C",
    pitfallAnalysis:
      "全面依法治国高频锚点：总抓手 = 建设中国特色社会主义法治体系；根本目的 = 依法保障人民权益；首要任务 = 全面贯彻实施宪法。",
    shenlunUsage:
      "【法治政府类结尾升华】法治是中国式现代化的重要保障。紧紧扭住建设中国特色社会主义法治体系这个总抓手，在法治轨道上深化改革、推进治理，方能为高质量发展提供最稳固的预期。",
  },
  {
    id: "pt-09",
    topic: "国家安全与中国式现代化的关系",
    statement:
      "党的二十届三中全会指出，国家安全是中国式现代化行稳致远的______。",
    trapTarget: "命题人惯用“重要保障”混淆“重要基础”，专门挖一字之坑",
    options: [
      { key: "A", text: "重要基础" },
      { key: "B", text: "鲜明标识" },
      { key: "C", text: "首要任务" },
      { key: "D", text: "根本动力" },
    ],
    answer: "A",
    pitfallAnalysis:
      "三连精准对比防丢分：国家安全 = 行稳致远的【重要基础】；市场经济/法治 = 【重要保障】；开放 = 【鲜明标识】！",
    shenlunUsage:
      "【底线思维/安全发展金句】国家安全是中国式现代化行稳致远的重要基础。坚持统筹高质量发展和高水平安全，以新安全格局保障新发展格局，才能在大风大浪中牢牢掌握发展主动权。",
  },
  {
    id: "pt-10",
    topic: "开放的战略定性与制度型开放内涵",
    statement:
      "开放是中国式现代化的鲜明标识。稳步扩大制度型开放，核心是主动对接国际高标准经贸规则，实现______相通相容。",
    trapTarget: "常把“规则、规制、管理、标准”四要素篡改为“商品、关税、人口、土地”",
    options: [
      { key: "A", text: "商品、要素、关税、物流" },
      { key: "B", text: "规则、规制、管理、标准" },
      { key: "C", text: "资金、技术、土地、数据" },
      { key: "D", text: "产能、市场、品牌、渠道" },
    ],
    answer: "B",
    pitfallAnalysis:
      "区分两类开放：商品和要素流动型开放（传统）→ 制度型开放（高水平）= 规则、规制、管理、标准四大维度！",
    shenlunUsage:
      "【高水平对外开放金句】开放是中国式现代化的鲜明标识。从商品要素流动型开放向规则、规制、管理、标准等制度型开放跃升，方能以开放促改革、促发展、促创新。",
  },
  {
    id: "pt-11",
    topic: "进一步全面深化改革的重大原则",
    statement:
      "二十届三中全会总结“六个坚持”重大原则，其中居于首位、确保改革始终沿着正确政治方向前进的是______。",
    trapTarget: "易与“坚持以人民为中心（价值取向）”或“坚持守正创新（方法论）”排序混淆",
    options: [
      { key: "A", text: "坚持党的全面领导" },
      { key: "B", text: "坚持以制度建设为主线" },
      { key: "C", text: "坚持全面依法治国" },
      { key: "D", text: "坚持系统观念" },
    ],
    answer: "A",
    pitfallAnalysis:
      "“六个坚持”顺序铁律：①坚持党的全面领导（首位根本保证）；②坚持以人民为中心；③坚持守正创新；④坚持以制度建设为主线；⑤坚持全面依法治国；⑥坚持系统观念。",
    shenlunUsage:
      "【党建引领/改革定调】办好中国的事情，关键在党。坚持党的全面领导是进一步全面深化改革的根本政治保证，把稳方向盘、拧紧责任链，方能凝聚起攻坚克难的磅礴合力。",
  },
  {
    id: "pt-12",
    topic: "保障和改善民生的战略定位",
    statement:
      "在发展中保障和改善民生是中国式现代化的______，推动高质量发展的最终目的是______。",
    trapTarget: "两空极易互换或被改为“基本前提 / GDP 高速增长”",
    options: [
      { key: "A", text: "重大任务 ； 人民幸福安康" },
      { key: "B", text: "首要任务 ； 经济总量翻番" },
      { key: "C", text: "重要保障 ； 财政收入倍增" },
      { key: "D", text: "鲜明标识 ； 产业规模领先" },
    ],
    answer: "A",
    pitfallAnalysis:
      "民生双金句必背：①在发展中保障和改善民生是中国式现代化的【重大任务】；②【人民幸福安康】是推动高质量发展的最终目的。",
    shenlunUsage:
      "【民生类作文结尾金句】民之所望，施政所向。人民幸福安康是推动高质量发展的最终目的，唯有坚持在发展中保障和改善民生，让现代化建设成果更多更公平惠及全体人民，发展才最有温度、最可持续。",
  },
];
