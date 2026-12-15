import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

export const ARM_SHULIANG_STARS: KnowledgeStar[] = [
  // ============================================================================
  // Tier 1：数量关系核心必考恒星（3颗 · 最靠星核）
  // ============================================================================
  {
    id: "sl-01",
    name: "代入排除与整除奇偶倍数秒杀",
    shortName: "代入与数字特性",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.09,
    armTwist: -0.05,
    elevation: 0.11,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "代入排除",
      "数字特性",
      "倍数特性",
      "整除",
      "奇偶特性",
      "尾数法",
      "比例倍数",
      "不定方程",
      "余数问题",
      "多位数",
    ],
    tldr: "数量关系是选择题不是大题！先看选项能不能靠“3/9整除、奇偶同性、比例倍数”秒排2~3个，剩下直接代选项验算，20秒不列方程拿满分！",
    plainGuide: {
      intuition:
        "很多人把行测数量当成高考解答题，老老实实设 x、y、z 解方程，解完一题5分钟没了！其实正确答案就明晃晃躺在 A/B/C/D 四个选项里——就像配钥匙，根本不用拿游标卡尺量锁芯，先挑齿数对得上的（倍数/奇偶特性），再挨个插进去一拧（代入排除）就开锁！",
      trigger5s:
        "看到【年龄、余数、多位数、不定方程、选项给具体数值】或题干出现【分数、百分数、比例、倍数（如男生占3/7）】→ 立即停止列方程，先杀倍数奇偶再代入！",
      steps: [
        "第一招·比例倍数秒杀（超级高频）：若 A/B = m/n（互质），则 A 必为 m 的倍数、B 必为 n 的倍数、A+B 必为 m+n 的倍数！比如“甲比乙多 25%”即甲:乙=5:4，甲必为5的倍数！",
        "第二招·3与9整除判定：一个数各位数字之和能被3或9整除，它就能被3或9整除；能被4/25看末两位，能被8/125看末三位。",
        "第三招·奇偶同性破不定方程：记住【知和求差、知差求和，奇偶性完全相同】！解 ax+by=c 时，若 a 为偶数、c 为偶数，则 by 必为偶数，直接锁死未知数奇偶！",
        "第四招·最值代入顺序：问“最多/最大”从最大选项开始代，问“最少/最小”从最小选项开始代，普通题优先代最整好算的数字（如100、50）或居中选项。",
      ],
      pitfalls: [
        "忘了把分数化为最简互质比：如甲/乙=4/6，不能说甲是4的倍数，必须先约分到 2/3，甲只是2的倍数！",
        "问“总人数”却把“部分人数”的倍数特征错套在总数上：看清设问到底求 A、求 B 还是求 A+B！",
        "遇到需要求“和值/比例”的无法直接代入题硬代：只有选项给出了具体实体量或明确可逆验证时，代入排除才最丝滑。",
      ],
      memoryHook:
        "见比见分先查倍，和差同性奇偶推；最大从大最小小，好算居中秒杀回！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">数量第一思维：数字特性筛选项 + 代入排除 20 秒秒杀</text>
  <rect x="14" y="28" width="104" height="82" rx="6" fill="#3b0764" fill-opacity="0.55" stroke="#c084fc" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 比例倍数锁</text>
  <text x="66" y="60" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">A : B = m : n</text>
  <text x="66" y="75" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">A 是 m 倍 · B 是 n 倍</text>
  <text x="66" y="88" text-anchor="middle" font-size="7.6" fill="#5eead4" font-family="system-ui, sans-serif">A±B 是 (m±n) 倍</text>
  <text x="66" y="102" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">(m, n 须先约分互质)</text>
  <rect x="128" y="28" width="104" height="82" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 奇偶与整除</text>
  <text x="180" y="60" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">和差同性：A+B与A-B</text>
  <text x="180" y="74" text-anchor="middle" font-size="8.2" fill="#fde68a" font-family="system-ui, sans-serif">奇偶性完全一致!</text>
  <text x="180" y="89" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">3/9看各位之和</text>
  <text x="180" y="102" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">不定方程秒杀利器</text>
  <rect x="242" y="28" width="104" height="82" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 最优代入顺序</text>
  <text x="294" y="60" text-anchor="middle" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">问最大 → 从大代</text>
  <text x="294" y="74" text-anchor="middle" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">问最小 → 从小代</text>
  <text x="294" y="89" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">常规题优先代整十数</text>
  <text x="294" y="102" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">一验即中立省2分钟</text>
  <rect x="14" y="117" width="332" height="22" rx="5" fill="#0f172a" stroke="#a855f7" stroke-width="0.9"/>
  <text x="180" y="131" text-anchor="middle" font-size="8.2" fill="#e9d5ff" font-family="system-ui, sans-serif">黄金习惯：所有数量题动笔前先扫一眼选项，有倍数/尾数特征直接杀掉一半！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "数量关系秒杀第一课：代入排除、倍数特性与奇偶技巧",
        platformNote: "B站公开课 · 零基础数量救命课",
        url: bili("花生十三 数量关系 代入排除 倍数特性"),
      },
      {
        teacher: "高照",
        title: "数资超实用速算：整除特性与不定方程秒杀全解",
        platformNote: "B站公开课 · 接地气考场实操",
        url: bili("高照 数量关系 代入排除 整除"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测数量关系代入排除与数字特性历年高频真题集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "数量关系数字特性、整除判定与秒杀技巧速查表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-02",
    name: "工程问题效率/总量双赋值法",
    shortName: "工程双赋值法",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.15,
    armTwist: 0.07,
    elevation: -0.16,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "工程问题",
      "赋值法",
      "最小公倍数",
      "效率比",
      "给定时间型",
      "给定效率型",
      "合作完工",
      "交替完工",
      "工作总量",
      "工程队",
    ],
    linkedQuestionIds: ["xc-sl-01"],
    tldr: "数量关系第一必拿送分题！千万别把工作总量设成“1”算烦人分数：只给完工时间就赋总量=时间公倍数；给了效率比就直接赋效率=最简比值！",
    plainGuide: {
      intuition:
        "小学老师教我们把工作总量设成 1，结果甲效率 1/12、乙效率 1/18，满纸通分算到头晕！公考高手直接给总量赋一个好除的整数（12和18的最小公倍数36）：瞬间甲每天干3份、乙每天干2份，合作每天干5份，小学生口算30秒稳拿1分！",
      trigger5s:
        "看见“修路、生产零件、注水排水、完成某项目”→ 立刻分两类：【只给完工时间→赋总量为公倍数】【给效率比例/机器台数→直接赋效率为比值/每台效率=1】！",
      steps: [
        "题型1·给定时间型（只给各自完工时间）：①赋【工作总量 = 各完工时间的最小公倍数】；②算出各队整数效率（总量÷时间）；③按题干先后合作过程加减求天数。",
        "题型2·给定效率型（给出“甲效率是乙的1.5倍”或“效率比3:2”或“10台同型号机器”）：①直接赋效率为最简整数（甲=3, 乙=2，或每台机器效率=1）；②反推总量 = 效率×时间；③求解目标。",
        "题型3·周期交替完工（甲干1天乙干1天轮流）：先算【1个完整周期（2天）的工作量】，用 总量÷周期量 得完整周期数与余数，最后一步一步模拟收尾，严防最后半个周期提前干完！",
        "题型4·给具体工作量（如“甲每天多干5个零件”）：此时效率有具体单位不可随便赋值，直接设未知数 x 结合总量相等列一元方程即可。",
      ],
      pitfalls: [
        "审错问法“还需几天” vs “总共需要几天”：如 xc-sl-01 甲先干2天，甲乙再合作6天，题目问“完成全部工程共需几天”，答案是 2+6=8天，极易漏加前面的2天！",
        "周期交替题直接四舍五入：甲乙轮流干，最后余下工程量可能甲自己半天就干完了，绝不能把余数直接除以甲乙之和！",
        "看到多个队效率之和（如甲+乙、乙+丙、甲+丙）不知所措：把三个效率相加除以2，立刻得到 甲+乙+丙 总效率！",
      ],
      memoryHook:
        "给时间赋总量公倍，给比值直赋效率数；问总天别忘前期干，轮流交替收尾细！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">工程问题双赋值法（告别分数通分 · 30秒稳拿必得分）</text>
  <rect x="14" y="28" width="160" height="86" rx="7" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="44" text-anchor="middle" font-size="9" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">型一 · 给定完工时间</text>
  <text x="94" y="60" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">例：甲12天、乙18天</text>
  <rect x="28" y="67" width="132" height="20" rx="4" fill="#1e293b" stroke="#fbbf24"/>
  <text x="94" y="80" text-anchor="middle" font-size="8.3" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">赋总量 = 最小公倍数 36</text>
  <text x="94" y="102" text-anchor="middle" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">⇒ 效率：甲=3 · 乙=2 · 合=5</text>
  <rect x="186" y="28" width="160" height="86" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="44" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">型二 · 给定效率比/台数</text>
  <text x="266" y="60" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">例：甲乙效率 3:2 或 N台机器</text>
  <rect x="200" y="67" width="132" height="20" rx="4" fill="#0f172a" stroke="#2dd4bf"/>
  <text x="266" y="80" text-anchor="middle" font-size="8.3" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">直赋效率：甲=3, 乙=2 (或1)</text>
  <text x="266" y="102" text-anchor="middle" font-size="8" fill="#e2e8f0" font-family="system-ui, sans-serif">⇒ 反推总量 = 效率 × 时间</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">核心公式：工作总量 = 效率 × 时间 · 避坑：审清问“还需几天”还是“共需几天”！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "工程问题满分攻略：给定时间与效率双赋值精讲",
        platformNote: "B站公开课 · 考场必挑送分题",
        url: bili("花生十三 工程问题 赋值法"),
      },
      {
        teacher: "齐麟",
        title: "数量关系工程问题专项：交替完工与统筹合作秒杀",
        platformNote: "B站公开课 · 思路极简好上手",
        url: bili("齐麟 工程问题 效率赋值"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考工程问题双赋值法历年真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "工程问题三类标准题型与交替完工错题笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-03",
    name: "经济利润特值法与打折盈亏",
    shortName: "经济利润特值",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: -0.08,
    elevation: 0.20,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "经济利润",
      "利润率",
      "成本",
      "售价",
      "打折",
      "特值法",
      "分段计费",
      "盈亏",
      "总利润",
      "销量",
    ],
    tldr: "经济利润题满眼百分数没有具体元数？立刻把“成本赋为100、销量赋为10”，列表算总成本和总售价，打折促销分段计费全变小学加减法！",
    plainGuide: {
      intuition:
        "卖东西就这几个词转圈圈：进价（成本）、标价（定价）、售价（定价×折扣）、利润（售价-成本）。只要题干只给“按50%利润定价、卖掉70%后打八折”这类纯比例，就假装每件进价100元、一共进了10件货（总进价1000元），算完卖了多少钱一眼见利润率！",
      trigger5s:
        "题干出现【成本、定价、利润率、打几折、满减、阶梯水电费/打车费】→ 没给具体价格就赋【成本=100、件数=10】，给了具体价格就列表算【单利×销量=总利】！",
      steps: [
        "第一步·背死基本公式：①售价 = 成本×(1+利润率)；②利润率 = 利润÷成本（注意公考数量里利润率默认分母是【成本】，别和资料分析营收利润率混淆！）；③折扣 = 折后价÷原定价。",
        "第二步·纯比例题秒赋特值：若只问“利润率/打几折/涨价百分比”，直接赋进价=100（或10）、总进货量=10（或100），算出实际总收入减去总进价即得总利润。",
        "第三步·分段计费找拐点：遇到水电阶梯费、出租车起步价、个税起征点、商场满减，先画出每段价格的分界拐点，把总金额按区间一块块切开算！",
        "第四步·最值利润直接找对称轴：出现“每降价a元多卖b件，问总利润最大时的售价/降价额”，写成 总利润=(单利-ax)(原销+bx)，不必展开求导，直接令两括号各自为0求两个零点 x1、x2，最值点就在中点 x = (x1+x2)/2！",
      ],
      pitfalls: [
        "把“定价的八折”算成“成本的八折”：打折永远乘在【定价（标价）】上，绝不是乘在成本上！",
        "混淆数量利润率与资料利润率：在行测数量关系里，利润率 = 利润 ÷ 成本；而在资料分析财报里，利润率 = 利润 ÷ 营业收入！",
        "算最值利润忘检题目要求“整数次降价”：算出对称轴 x=3.4 时，要比较 x=3 和 x=4 哪个离 3.4 更近（3更近，选3）！",
      ],
      memoryHook:
        "无价就赋百和十，打折乘定莫乘本；分段计费划拐点，最值两根取中分！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">经济利润核心链条 + 特值法与两点最值速解</text>
  <rect x="14" y="30" width="70" height="34" rx="6" fill="#3b0764" stroke="#c084fc" stroke-width="1.2"/>
  <text x="49" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">成本(进价)</text>
  <text x="49" y="58" text-anchor="middle" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">赋 100</text>
  <line x1="84" y1="47" x2="122" y2="47" stroke="#c084fc" stroke-width="1.4"/>
  <polygon points="120,43 120,51 127,47" fill="#c084fc"/>
  <text x="104" y="41" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">×(1+期望率)</text>
  <rect x="128" y="30" width="68" height="34" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="162" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">定价(标价)</text>
  <text x="162" y="58" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">如 150</text>
  <line x1="196" y1="47" x2="234" y2="47" stroke="#fbbf24" stroke-width="1.4"/>
  <polygon points="232,43 232,51 239,47" fill="#fbbf24"/>
  <text x="216" y="41" text-anchor="middle" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">× 折扣</text>
  <rect x="240" y="30" width="106" height="34" rx="6" fill="#064e3b" fill-opacity="0.55" stroke="#34d399" stroke-width="1.2"/>
  <text x="293" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">实际售价</text>
  <text x="293" y="58" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">利润 = 售价 - 成本</text>
  <rect x="14" y="76" width="160" height="58" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1"/>
  <text x="94" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">打折销量组合特值表</text>
  <text x="94" y="106" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">赋单件成本=100 · 总件数=10</text>
  <text x="94" y="120" text-anchor="middle" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">总利润率 = (总收入-1000)÷1000</text>
  <rect x="186" y="76" width="160" height="58" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1"/>
  <text x="266" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">降价调销最值 5 秒解</text>
  <text x="266" y="106" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">y = (单利 - ax)(原销 + bx)</text>
  <text x="266" y="120" text-anchor="middle" font-size="7.8" fill="#4ade80" font-family="system-ui, sans-serif">求两零点 x1,x2 → 取中点最值!</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "经济利润问题全套解法：特值法、分段计费与函数最值",
        platformNote: "B站公开课 · 省考高频送分课",
        url: bili("高照 经济利润 特值法 最值"),
      },
      {
        teacher: "花生十三",
        title: "数量关系经济利润刷题课：打折盈亏与十字交叉结合",
        platformNote: "B站公开课 · 实战极速口算",
        url: bili("花生十三 经济利润 打折 利润率"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考经济利润、打折促销与分段计费高频真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "行测数量关系经济利润特值模型错题整理",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ============================================================================
  // Tier 2：数量关系旋臂骨干亮星（5颗 · 内中环）
  // ============================================================================
  {
    id: "sl-04",
    name: "行程相遇追及与比例赋值法",
    shortName: "行程相遇比例",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.29,
    armTwist: 0.13,
    elevation: -0.30,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "行程问题",
      "相遇",
      "追及",
      "相对速度",
      "比例法",
      "等距离平均速度",
      "多次相遇",
      "环形跑道",
      "S=vt",
      "火车过桥",
    ],
    linkedQuestionIds: ["xc-sl-03"],
    tldr: "行程问题别死列复杂方程！画张简图盯紧三大绝技：相遇用速度和、追及用速度差、同路程速度与时间成反比！",
    plainGuide: {
      intuition:
        "把相遇追及想象成两人在操场遛弯：面对面走（相遇），每分钟拉近的距离是两人速度和；一前一后追（追及），每分钟拉近的距离是速度差；如果走同一段路，速度提速成原来的 5/4，时间立马缩短成原来的 4/5，差那 1 份正好对应早到的分钟数！",
      trigger5s:
        "看见“相向而行、追上、环形跑道、提速20%提前10分钟、往返平均速度” → 3秒画线段图，锁定【相遇/追及公式】或【路程不变速度时间反比】！",
      steps: [
        "核心公式组：①相遇路程 = (v1 + v2) × t；②追及路程 = (v1 - v2) × t；③等距离往返平均速度 = 2·v1·v2 ÷ (v1 + v2)（如上坡v1、下坡v2，绝不是(v1+v2)/2！）。",
        "比例法秒杀提速/减速题：路程 S 不变时，v1 : v2 = t2 : t1！如“提速 25% 提前 12 分钟到达”→ 速度比 4:5 → 时间比 5:4 → 差 1 份 = 12 分钟 → 原时间 5 份 = 60 分钟，10秒心算！",
        "环形跑道两结论：同地反向出发，每相遇1次合走【1整圈】；同地同向出发，每追上1次快的比慢的多跑【1整圈】。",
        "直线两端多次相遇：两人从AB两端同时相向出发不断往返，第 n 次相遇时两人合走的总路程 = (2n - 1) × AB（第1次1个全程，第2次3个全程，第3次5个全程）！",
      ],
      pitfalls: [
        "等距离平均速度错算成算术平均数：(v1+v2)/2 只有在“两段时间相等”时才成立，只要是“两段路程相等（往返/上下坡）”，必须用调和平均 2v1v2/(v1+v2)！",
        "火车过桥/过隧道漏算车身长：从车头进到车尾出，总路程 = 桥长 + 车身长；若问“整列火车完全在桥上”，路程 = 桥长 - 车身长！",
        "单位换算翻车：记住黄金换算 1 m/s = 3.6 km/h（如 72 km/h = 20 m/s），先统一单位再动笔！",
      ],
      memoryHook:
        "相遇相加追相减，等距均速二积除和；同程速时成反比，两端多遇二恩减一！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">行程问题四大核心模型：相遇 · 追及 · 比例反比 · 往返均速</text>
  <rect x="14" y="28" width="160" height="48" rx="6" fill="#3b0764" fill-opacity="0.48" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">相遇与追及</text>
  <line x1="28" y1="54" x2="72" y2="54" stroke="#4ade80" stroke-width="1.6"/>
  <polygon points="70,50 70,58 77,54" fill="#4ade80"/>
  <line x1="160" y1="54" x2="116" y2="54" stroke="#38bdf8" stroke-width="1.6"/>
  <polygon points="118,50 118,58 111,54" fill="#38bdf8"/>
  <text x="94" y="69" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">S和=(v1+v2)t · S差=(v1-v2)t</text>
  <rect x="186" y="28" width="160" height="48" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">路程不变 · 速时反比秒算</text>
  <text x="266" y="56" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">提速25% ⇒ v原:v现 = 4:5</text>
  <text x="266" y="69" text-anchor="middle" font-size="8.2" fill="#4ade80" font-family="system-ui, sans-serif">⇒ t原:t现 = 5:4 (差1份=早到时间)</text>
  <rect x="14" y="84" width="160" height="50" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.1"/>
  <text x="94" y="99" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">等距离往返平均速度</text>
  <text x="94" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">v均 = 2·v1·v2 ÷ (v1+v2)</text>
  <text x="94" y="129" text-anchor="middle" font-size="7.3" fill="#94a3b8" font-family="system-ui, sans-serif">绝非 (v1+v2)/2 ! 1m/s=3.6km/h</text>
  <rect x="186" y="84" width="160" height="50" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="266" y="99" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">两端出发第 n 次相遇</text>
  <text x="266" y="116" text-anchor="middle" font-size="9.2" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">合走路程 = (2n - 1) × S</text>
  <text x="266" y="129" text-anchor="middle" font-size="7.3" fill="#94a3b8" font-family="system-ui, sans-serif">环形同地反向:合走1圈 · 同向:多跑1圈</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "行程问题系统突破：比例法与相遇追及全题型拆解",
        platformNote: "B站公开课 · 行程不再发怵",
        url: bili("齐麟 行程问题 比例法 相遇追及"),
      },
      {
        teacher: "花生十三",
        title: "数量关系行程问题专题：相对速度与多次相遇模型",
        platformNote: "B站公开课 · 考场提速秘籍",
        url: bili("花生十三 行程问题 相遇 追及"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考行程相遇追及、环形跑道与比例法真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "行程问题核心公式与画图解题 SOP 笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-05",
    name: "排列组合捆绑插空与正难则反",
    shortName: "排列组合三大招",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.34,
    armTwist: -0.15,
    elevation: 0.36,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "排列组合",
      "捆绑法",
      "插空法",
      "正难则反",
      "相邻",
      "不相邻",
      "分类相加",
      "分步相乘",
      "至少一个",
      "排序",
    ],
    linkedQuestionIds: ["xc-sl-02"],
    tldr: "排列组合就三句心法：要求“相邻”拿绳子捆一块（别忘内部松绑排序），要求“不相邻”先排别人再插空，看见“至少/至多”立刻反向减！",
    plainGuide: {
      intuition:
        "拍集体照时，小情侣非要挨着站——用一根绳子把他俩捆成一个“大胖子”跟大家一起站队，站完队他俩还能左右换一下位置（捆绑法）；两个死对头绝不能挨着——先让其他老实人排好队，再把死对头塞进老实人中间和两头的空档里（插空法）！",
      trigger5s:
        "看见【必须相邻→捆绑法】【不能相邻→插空法】【至少1个/至多不超→正难则反（总数 - 反面）】【先看交换顺序影不影响结果定 A 还是 C】！",
      steps: [
        "基础底盘·区分 A/C 与加/乘：挑出元素后【交换顺序算不同方案用排列 A】，【交换顺序无所谓用组合 C】；完成一件事一步到位并列方案用【分类相加】，分几个阶段依次完成用【分步相乘】。",
        "大招1·捆绑法（要求相邻）：①把必须相邻的 k 个元素捆成 1 个整体；②将大整体与其余元素排列；③【务必乘上内部排序 A(k,k)】！",
        "大招2·插空法（要求不相邻）：①先把没有限制的其他 m 个元素排好；②数出两边加中间一共形成 【m + 1 个空位】；③将不相邻元素插入空位（注意有序用 A、无序用 C）。",
        "大招3·正难则反（正面情况超过3类）：看到“至少有1名女生”“甲乙不全入选”时，直接用【总情况数 - 一个都没有/全入选的反面情况数】，一步出答案！",
      ],
      pitfalls: [
        "捆绑法忘记乘“内部排列”：如 xc-sl-02 社保和医保捆绑后，他俩左右互换有 A(2,2)=2 种，漏乘2直接错一半！",
        "插空法把“先排谁”搞反：当题目同时出现“相邻”和“不相邻”时，严格按【先捆绑→再排无限制+大整体→最后插不相邻空位】顺序操作，切忌先插空后捆绑！",
        "重复计数“定序/平均分组”坑：把6个人平均分成3组（无组名区分），C(6,2)·C(4,2)·C(2,2) 必须再除以 A(3,3) 消重！",
      ],
      memoryHook:
        "有序用A无序C，相邻捆绑记内排；不邻先排再插空，至少至多反向裁！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">排列组合三板斧：相邻捆绑 + 不邻插空 + 至少反向减</text>
  <rect x="14" y="28" width="106" height="86" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="67" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 捆绑法 (相邻)</text>
  <rect x="26" y="53" width="44" height="22" rx="10" fill="#7e22ce" fill-opacity="0.5" stroke="#fbbf24" stroke-dasharray="3 2" stroke-width="1.3"/>
  <circle cx="39" cy="64" r="6" fill="#fbbf24"/>
  <circle cx="57" cy="64" r="6" fill="#fbbf24"/>
  <circle cx="84" cy="64" r="6" fill="#38bdf8"/>
  <circle cx="102" cy="64" r="6" fill="#38bdf8"/>
  <text x="67" y="92" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">整体全排 × 内部排</text>
  <text x="67" y="105" text-anchor="middle" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">A(3,3) × A(2,2)!</text>
  <rect x="128" y="28" width="106" height="86" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="181" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 插空法 (不相邻)</text>
  <circle cx="155" cy="64" r="6" fill="#38bdf8"/>
  <circle cx="181" cy="64" r="6" fill="#38bdf8"/>
  <circle cx="207" cy="64" r="6" fill="#38bdf8"/>
  <text x="142" y="67" text-anchor="middle" font-size="10" font-weight="700" fill="#fbbf24" font-family="system-ui, sans-serif">^</text>
  <text x="168" y="67" text-anchor="middle" font-size="10" font-weight="700" fill="#fbbf24" font-family="system-ui, sans-serif">^</text>
  <text x="194" y="67" text-anchor="middle" font-size="10" font-weight="700" fill="#fbbf24" font-family="system-ui, sans-serif">^</text>
  <text x="220" y="67" text-anchor="middle" font-size="10" font-weight="700" fill="#fbbf24" font-family="system-ui, sans-serif">^</text>
  <text x="181" y="92" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">3人造出 4 个空位</text>
  <text x="181" y="105" text-anchor="middle" font-size="7.6" fill="#5eead4" font-family="system-ui, sans-serif">先排无限制再插空</text>
  <rect x="242" y="28" width="104" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 正难则反</text>
  <text x="294" y="61" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">“至少 1 个”</text>
  <text x="294" y="76" text-anchor="middle" font-size="9" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">总数 - 全没有</text>
  <text x="294" y="94" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">正面分类≥3种时</text>
  <text x="294" y="106" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">转算反面省半分钟</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">复合题黄金顺序：先做相邻捆绑 → 再排主体 → 最后不相邻插空！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "排列组合保姆级通关：捆绑、插空、分组消重全解析",
        platformNote: "B站公开课 · 高中忘光也能懂",
        url: bili("花生十三 排列组合 捆绑 插空"),
      },
      {
        teacher: "齐麟",
        title: "数量关系排列组合精讲：正难则反与高频母题刷题",
        platformNote: "B站公开课 · 逻辑清晰零迷糊",
        url: bili("齐麟 排列组合 捆绑 插空"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考排列组合捆绑插空与分组历年高频真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "行测排列组合经典错题与消重技巧汇总",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sl-06",
    name: "古典概型与分类分步概率",
    shortName: "概率与跟屁虫法",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.39,
    armTwist: 0.17,
    elevation: -0.42,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "概率",
      "古典概型",
      "跟屁虫法",
      "定位法",
      "独立事件",
      "分类概率",
      "分步概率",
      "逆向概率",
      "同排相邻",
      "比赛获胜",
    ],
    tldr: "考场概率题十有八九能用【定位法（跟屁虫法）】3秒秒杀：求甲乙同排/同组/相邻概率，直接让甲先随便坐下占死一个坑，只算乙挑到甲旁边的概率！",
    plainGuide: {
      intuition:
        "8个人排一排，求小王和小李挨着坐的概率。按传统排列组合要算 A(7,7)×A(2,2) ÷ A(8,8)，其实根本不用！直接让小王先闭眼坐好（无论坐哪，只要看剩余7个空位）——更绝的是如果排成一圈或者两两配对（如8人分4组，甲乙同组概率）：甲先占了1个位置，剩下7个位置里只有1个是甲的同组队友位，概率直接是 1/7，2秒心算！",
      trigger5s:
        "看到【同一排、同一组、配对成功、同一辆车、胜率比赛】→ 先看能否用【定位法(先固定一人，算另一人)】3秒秒杀，不行再用【满足数÷总数】或【1 - 反面概率】！",
      steps: [
        "神器1·定位法（跟屁虫法，国考省考头号高频）：当两个元素完全对称且问“在一起/同组/同车/相遇”的概率时，直接固定第一个元素，只算第二个元素落入目标位置的概率！例：10人抽签分5组，甲乙同组概率 = 1/(10-1) = 1/9。",
        "神器2·给概率算概率（独立事件）：分步完成用【相乘】，分类互斥用【相加】；特别注意五局三胜、三局两胜比赛题——【最后一局必定是获胜者赢】，前面几局只需从剩余局中选出赢球位置！",
        "神器3·正难则反（1 - 反面概率）：看到“至少命中一次”“至少有一人通过”→ 直接用 1 减去“全没命中/全没通过”的概率！",
        "神器4·古典概型标准算：分子 = 满足条件情况数，分母 = 总情况数，尽量把组合数写成乘法连约分，别算成超大数字再约！",
      ],
      pitfalls: [
        "五局三胜比赛漏定最后一局：甲3:1获胜不是 C(4,3)·p³(1-p)，因为如果前3局全赢就提前结束没有第4局！正确应是“前3局甲赢2局且第4局甲必赢”= C(3,2)·p²(1-p)·p！",
        "直线排座定位法忘了分“坐两头”和“坐中间”：环形/分组时每个位置等价可直接1步算，但直线8个座位里，坐两头只有1个邻座、坐中间有2个邻座，必须分两种情况加权或用常规捆绑除以总数！",
        "有放回 vs 无放回没看清：不放回抽球时第二次的分母要减 1，放回抽球分母不变！",
      ],
      memoryHook:
        "同组同车跟屁虫，先定一人秒出分；至少一减全没有，比赛末局胜者赢！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">概率速杀双引擎：跟屁虫定位法 + 赛制末局锁定法</text>
  <rect x="14" y="28" width="164" height="86" rx="7" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="96" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 定位法 (同组/同车秒杀)</text>
  <rect x="26" y="52" width="40" height="22" rx="4" fill="#7e22ce" fill-opacity="0.6" stroke="#fbbf24"/>
  <text x="46" y="66" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">甲 + ?</text>
  <rect x="74" y="52" width="40" height="22" rx="4" fill="#1e293b" stroke="#64748b"/>
  <text x="94" y="66" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">空 空</text>
  <rect x="122" y="52" width="40" height="22" rx="4" fill="#1e293b" stroke="#64748b"/>
  <text x="142" y="66" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">空 空</text>
  <text x="96" y="90" text-anchor="middle" font-size="8" fill="#f8fafc" font-family="system-ui, sans-serif">6人分3组: 甲先占1坑</text>
  <text x="96" y="104" text-anchor="middle" font-size="8.5" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">乙跟进同组 P = 1 / 5 !</text>
  <rect x="188" y="28" width="158" height="86" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="267" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 五局三胜 (3:1获胜坑)</text>
  <rect x="198" y="54" width="94" height="20" rx="4" fill="#0f172a" stroke="#38bdf8"/>
  <text x="245" y="67" text-anchor="middle" font-size="7.8" fill="#7dd3fc" font-family="system-ui, sans-serif">前3局赢2局 C(3,2)</text>
  <rect x="298" y="54" width="40" height="20" rx="4" fill="#064e3b" stroke="#34d399"/>
  <text x="318" y="67" text-anchor="middle" font-size="7.8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">第4局赢</text>
  <text x="267" y="91" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">P = C(3,2) · p²(1-p) · p</text>
  <text x="267" y="105" text-anchor="middle" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">切忌错算成 C(4,3)!</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">万能兜底：问“至少成功一次”立刻算 1 - 全失败概率，省时又防漏！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "概率问题封神技巧：跟屁虫定位法与比赛胜率精讲",
        platformNote: "B站公开课 · 国省考必学秒杀技",
        url: bili("花生十三 概率 定位法 跟屁虫"),
      },
      {
        teacher: "高照",
        title: "数量关系概率专题：古典概型、条件概率与独立事件",
        platformNote: "B站公开课 · 真题演练超清晰",
        url: bili("高照 数量关系 概率 定位法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考古典概率与定位法高频真题精选",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "概率题定位法适用边界与比赛题型易错点笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-07",
    name: "和差倍比设份数不列繁方程",
    shortName: "和差倍比份数",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.44,
    armTwist: -0.19,
    elevation: 0.48,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "和差倍比",
      "方程法",
      "设份数",
      "中间量",
      "比例统一",
      "不变量",
      "基础应用题",
      "鸡兔同笼",
      "盈亏问题",
      "调配问题",
    ],
    tldr: "行测数量占比最高的送分主力！别傻傻设一堆小数和分数未知数——紧盯“比例分母”设整份数（如甲=3x、乙=5x），遇两个比例变来变去就统一“不变量”！",
    plainGuide: {
      intuition:
        "和差倍比就像分蛋糕：题干说“甲占总数的 3/7，乙比甲多 12 个”，如果设总数为 x，就得列 (3/7)x 的讨厌分数！不如直接设总数为 7x，甲就是 3x，全盘整数加减！如果中间有人进出导致比例变了，就死盯那个【人数没变的部分或总数】把份数通成一样的数，答案直接呼之欲出！",
      trigger5s:
        "看到“比…多几倍/多几分之几/甲乙之比/调走几人后比例变为…”→ 立刻【见分母设整份数】或【抓不变量统一两套比例】！",
      steps: [
        "设未知数三黄金原则：①【设中间量】：甲、丙都和乙有关，果断设乙=x；②【见比例设整份】：男女比3:5直接设男=3x、女=5x；③【见分数设分母公倍数】：出现 1/3 和 1/4 直接设总数为 12x，告别分数！",
        "统一比例三不变量：①【单量不变】（如男生不变、女生转来5人）：把男生前后份数化相同；②【总量不变】（内部甲给乙10元）：把前后总份数和化相同；③【差值不变】（两人同时涨同额/年龄差）：把前后份数差化相同！",
        "鸡兔同笼秒杀假设法：已知总头数和总脚数（或大小车/对错题扣分），全部假设成其中一种，用【总差额 ÷ 单只差额】3秒得出另一种数量！",
        "不定方程组合求值（赋0法）：已知 3x+7y+z=32、4x+10y+z=43，问 x+y+z=？无需逐个解出，直接赋系数最复杂的 y=0，二元方程 10 秒解出 x、z 相加即可！",
      ],
      pitfalls: [
        "求出了份数 x 就直接选答案，忘了乘回去：设甲=3x，解出 x=12 后兴冲冲选了12，结果题目问甲是多少（3×12=36）！",
        "鸡兔同笼答错题扣分算错单差：答对+5分、答错-2分，每错一题比答对少得的不是 5-2=3 分，而是 5 - (-2) = 7 分！",
        "赋0法乱用在“未知数必须为正整数求单值”的题上：赋0法只适用于求【固定线性组合（如x+y+z）的唯一值】，且此时未知数不要求必须是整数！",
      ],
      memoryHook:
        "见分设倍去分母，两比相逢抓不变；对错扣分差相加，组合求值赋零快！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">和差倍比极速设元与“抓不变量”比例统一术</text>
  <rect x="14" y="28" width="162" height="86" rx="6" fill="#3b0764" fill-opacity="0.48" stroke="#c084fc" stroke-width="1.2"/>
  <text x="95" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 抓不变量统一比例</text>
  <text x="24" y="59" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">例：原男:女=2:3，来4女后变1:2</text>
  <text x="24" y="74" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">男生不变 → 后比×2 变 2:4</text>
  <text x="24" y="89" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">女生 3份→4份 (+1份 = 4人)</text>
  <text x="24" y="103" font-size="7.6" fill="#e9d5ff" font-family="system-ui, sans-serif">三大不变：单量 / 总和 / 差值</text>
  <rect x="186" y="28" width="160" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 巧设未知数 &amp; 赋0法</text>
  <text x="196" y="59" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">• 遇 1/3 与 1/4 → 设总量=12x</text>
  <text x="196" y="74" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">• 对+5错-2 → 单题差 = 7分!</text>
  <text x="196" y="89" font-size="7.8" fill="#5eead4" font-family="system-ui, sans-serif">• 求 x+y+z → 赋复杂项 y=0</text>
  <text x="196" y="103" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">• 算出 x 后切记乘回所求份数</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">考场地位：和差倍比占数量题近 1/3，必挑必拿，争取 50 秒内稳稳收割！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "数量关系和差倍比必拿课：比例统一、设份数与赋0法",
        platformNote: "B站公开课 · 考场主力提分模块",
        url: bili("高照 和差倍比 比例法 赋0法"),
      },
      {
        teacher: "花生十三",
        title: "基础应用题极速破局：方程技巧与鸡兔同笼秒杀",
        platformNote: "B站公开课 · 高性价比实战课",
        url: bili("花生十三 和差倍比 方程 鸡兔同笼"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考基础应用题与和差倍比高频母题精选",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "和差倍比三类不变量统一比例模板笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-08",
    name: "几何勾股相似与割补面积",
    shortName: "几何勾股割补",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.49,
    armTwist: 0.21,
    elevation: -0.52,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "几何问题",
      "勾股定理",
      "相似三角形",
      "割补法",
      "阴影面积",
      "等高模型",
      "几何最值",
      "立体体积",
      "圆锥圆柱",
      "尺度扩大",
    ],
    tldr: "几何题最怕硬算根号！先背5组常用勾股数，再掌握“相似平方比、同底等高转化、不规则阴影割补拼整”以及“尺规量角兜底”，难题秒变送分！",
    plainGuide: {
      intuition:
        "行测几何绝不会考你高中立体几何大证明，全是初中精华加一点巧思！看到不规则月牙阴影，就像切豆腐一样把鼓出来的一块割下来填进凹进去的洞里（割补法），瞬间拼成一个整圆或正方形；看到放大缩小模型，记住【边长变k倍，面积变k²倍，体积变k³倍】！",
      trigger5s:
        "看见三角形/圆/长方体/圆锥求面积体积或最短路径 → 立刻扫【常用勾股数 + 30°/45°特殊直角三角 + 平行线出相似 + 割补转化】！",
      steps: [
        "必背5组勾股数与特殊角：①(3,4,5)、(6,8,10)、(5,12,13)、(7,24,25)、(8,15,17)；②30°-60°-90°三边比 1 : √3 : 2；③45°-45°-90°三边比 1 : 1 : √2。",
        "相似与尺度扩大定理：平行截出A字/X字相似三角形，【相似比 = 边长比 = k】【面积比 = k²】【体积比 = k³】；同高三角形面积之比 = 底边之比（蝴蝶/燕尾常用）。",
        "不规则阴影割补与容斥：把花瓣/月牙阴影写成【规则大图面积之和 - 空白规则图面积】，例如正方形内两半圆相交叶形阴影 = 2×半圆 - 正方形！",
        "几何最值黄金口诀（周长定/面积定）：①平面图形周长一定，越接近【圆】面积越大（四边形里【正方形】最大）；②立体图形表面积一定，【球】体积最大（长方体里【正方体】最大）；③蚂蚁爬立体表面最短路径，直接把侧面【展开成平面连直线】用勾股算！",
      ],
      pitfalls: [
        "算圆锥体积漏乘 1/3：圆锥 V = (1/3)πr²h，棱锥同样乘 1/3，圆柱才不乘！",
        "忘记“三角形两边之和大于第三边、两边之差小于第三边”：考“木棒能拼成几个三角形”或边长范围时极易踩雷。",
        "立体表面最短路径忘了选“最短展开方式”：长方体有3种展开接法（长宽高分别当独立边），记住【把最长的那条棱单独放一边，另两条短棱相加平方】，展开斜边最短！",
      ],
      memoryHook:
        "勾股五组记心间，相似面积平方翻；阴影割补拼规则，立体最短展平算！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">几何高分四大武器：特殊直角 · 相似平方 · 割补拼整 · 尺度最值</text>
  <rect x="12" y="28" width="79" height="86" rx="6" fill="#3b0764" fill-opacity="0.45" stroke="#c084fc" stroke-width="1.2"/>
  <text x="51" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 勾股与特殊角</text>
  <polygon points="30,82 72,82 30,52" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <polyline points="30,75 37,75 37,82" fill="none" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="23" y="70" font-size="8" fill="#5eead4" font-family="system-ui, sans-serif">3</text>
  <text x="51" y="92" text-anchor="middle" font-size="8" fill="#5eead4" font-family="system-ui, sans-serif">4</text>
  <text x="56" y="64" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">5</text>
  <text x="51" y="106" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">5-12-13 / 1:√3:2</text>
  <rect x="98" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="137" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 相似 A/X 字</text>
  <polygon points="137,50 116,86 158,86" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <line x1="126" y1="68" x2="148" y2="68" stroke="#38bdf8" stroke-width="1.4"/>
  <text x="137" y="97" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">边比 k ⇒ 面比 k²</text>
  <text x="137" y="108" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">立体体积比 k³</text>
  <rect x="184" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="223" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">③ 阴影割补法</text>
  <rect x="203" y="52" width="40" height="34" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <path d="M 203 86 Q 223 52 243 86 Z" fill="#2dd4bf" fill-opacity="0.35" stroke="#5eead4" stroke-width="1.2"/>
  <text x="223" y="98" text-anchor="middle" font-size="7.4" fill="#ccfbf1" font-family="system-ui, sans-serif">凸切填凹拼整图</text>
  <text x="223" y="108" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">总图减去空白图</text>
  <rect x="270" y="28" width="78" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="309" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">④ 几何最值律</text>
  <circle cx="294" cy="68" r="11" fill="#fbbf24" fill-opacity="0.25" stroke="#fbbf24" stroke-width="1.3"/>
  <rect x="312" y="57" width="22" height="22" fill="none" stroke="#c084fc" stroke-width="1.3"/>
  <text x="309" y="96" text-anchor="middle" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">同周圆最大/正方</text>
  <text x="309" y="108" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">同面球最大/正体</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">国考提醒：几何题近三年题量攀升至 2~3 题，必背勾股数与圆锥体积公式(1/3)!</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "数量关系几何专题全解：勾股相似、割补与几何最值",
        platformNote: "B站公开课 · 国考高频必刷",
        url: bili("齐麟 数量关系 几何 相似 割补"),
      },
      {
        teacher: "高照",
        title: "几何问题超稳拿分课：常用公式与阴影面积秒杀",
        platformNote: "B站公开课 · 初中忘光快速捡回",
        url: bili("高照 几何问题 阴影面积 相似"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考几何平面割补、相似与立体体积历年真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "行测几何常用公式大全与最短路径展开真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ============================================================================
  // Tier 3：数量关系细分专题行星体（6颗 · 中外环）
  // ============================================================================
  {
    id: "sl-09",
    name: "最不利构造(最倒霉+1)与数列构造",
    shortName: "最值构造两强",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.55,
    armTwist: -0.24,
    elevation: 0.58,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "最不利构造",
      "数列构造",
      "最值问题",
      "至少才能保证",
      "最多最少",
      "排名第几",
      "抽屉原理",
      "最倒霉",
      "多集合反向构造",
    ],
    linkedQuestionIds: ["xc-sl-04"],
    tldr: "数量关系最稳的纯套路提分题！看到“至少…才能保证”直接算【最倒霉情况 + 1】；看到“排名第k的最多/最少”立刻走【排序—定位—反向构造—求和】四步法！",
    plainGuide: {
      intuition:
        "最不利构造就像抽扑克牌：你要“至少抽几张才能保证有3张同花色”？想象你今天运气倒霉透顶，红桃抽2张、黑桃抽2张、梅花抽2张、方块抽2张、连大小王2张都抽光了（凑够差一点点就成功的极限=10张），此时再随便抽最后1张，不管抽啥都必凑成3张同花色！答案就是 10 + 1 = 11！",
      trigger5s:
        "盯紧两句固定暗号：【“至少…才能保证…”→最不利构造(最倒霉+1)】【“排名第N的最多/最少有多少”→数列构造(定位反向凑总和)】！",
      steps: [
        "型1·最不利构造（“至少…保证有n个相同”）：①让每一类先各取 n-1 个；②把本身总数不足 n 个的类别【全部取光】（坑点！）；③最后统一 + 1，瞬间出答案！",
        "型2·数列构造（“分给k人，总和固定，求第m多的人最多/最少分几个”）：①按从大到小排出 k 个坑位；②把题目问的那个坑位设为 x；③【反向构造】：问 x 最多，就让其余人尽量少；问 x 最少，就让其余人尽量多！（重点看清有无“各不相同”和“至少为1”）；④全部相加等于总和解 x。",
        "型2·取整铁律（90%人容易错反）：解出 x 是小数（如 16.4）时——问“最多”不能超过 16.4，必须【向下取整得16】；问“最少”不能低于 16.4，必须【向上取整得17】！",
        "型3·多集合反向构造（“至少有多少人四项全喜欢”）：全对最少 = 总数 - (不A + 不B + 不C + 不D)，即每项反面人数全加起来被总数减！",
      ],
      pitfalls: [
        "最不利构造忘了“不足 n-1 的整类全拿”：比如要保证拿到4个同色球，但黄球只有2个，最倒霉情况要把2个黄球全摸走，不能写成4-1=3！",
        "数列构造漏看“各不相同”四个字：如果有“各不相同”，其余项按 x+1、x+2 或 1、2、3 错开排；如果没有“各不相同”，其余项可以并列相等（如全是x或全是1）！",
        "小数取整方向搞反：记住口诀【问大往小取（向下），问小往大取（向上）】，比如算出来最少需 16.2，16个不够，只能取 17！",
      ],
      memoryHook:
        "至少保证最倒霉，不足全拿再加一；数列构造反向挤，问大向下小向上！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">最值构造两件套：最不利(最倒霉+1) + 数列构造四步法</text>
  <rect x="14" y="28" width="160" height="88" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 最不利构造</text>
  <text x="94" y="57" text-anchor="middle" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">暗号：“至少…才能保证”</text>
  <rect x="24" y="64" width="140" height="22" rx="4" fill="#1e293b" stroke="#2dd4bf"/>
  <text x="94" y="78" text-anchor="middle" font-size="8.3" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">答案 = 最倒霉极限 + 1</text>
  <text x="94" y="98" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">每类取(n-1) + 不足类全取</text>
  <text x="94" y="109" text-anchor="middle" font-size="7.4" fill="#fca5a5" font-family="system-ui, sans-serif">最后加1必成功!</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 数列构造 (4步法)</text>
  <text x="196" y="58" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">1. 排序设问为 x (第m名)</text>
  <text x="196" y="71" font-size="7.8" fill="#5eead4" font-family="system-ui, sans-serif">2. 反向挤(x最大则别人极小)</text>
  <text x="196" y="84" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">3. 看清“各不相同”否求和</text>
  <text x="196" y="98" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">4. 问最多向下取 · 问最少向上</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">附赠多集合反向构造：全满足最少人数 = 总数 - 各科不满足人数之和！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "最值问题送分课：最不利构造、数列构造与反向构造",
        platformNote: "B站公开课 · 30秒稳拿套路分",
        url: bili("花生十三 最不利构造 数列构造"),
      },
      {
        teacher: "高照",
        title: "数量关系最值构造精讲：取整陷阱与各不相同实战",
        platformNote: "B站公开课 · 考场必挑白送题",
        url: bili("高照 最不利 数列构造"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考最不利构造与数列构造历年必考母题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "最值问题三大套路公式与取整方向避坑笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-10",
    name: "两集合/三集合容斥公式与画图",
    shortName: "容斥原理公式",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.60,
    armTwist: 0.26,
    elevation: -0.62,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "容斥原理",
      "两集合",
      "三集合",
      "标准型",
      "非标准型",
      "只满足两项",
      "都不满足",
      "文氏图",
      "尾数法",
      "交集",
    ],
    tldr: "公考界头号公式送分王！分清三集合里给的是“既A又B（标准型）”还是“只满足两项（非标准型）”，套公式直接尾数秒选，25秒白捡1分！",
    plainGuide: {
      intuition:
        "全班有人喜欢篮球、有人喜欢足球，你把两组人数直接相加，那些两样都喜欢的铁杆球迷就被数了两次，必须减掉1次重复！三集合一样：把三个圆加起来，重叠2次的区域多算了1遍（减1遍），重叠3次的正中心被加了3遍又被减掉，只需记住两个固定系数公式，闭眼代入！",
      trigger5s:
        "看见“参加甲乙丙三个兴趣班/订阅三种报刊/都不参加的有几人”→ 立刻看问句给的是【两两交集】还是【只参加两项】，选对公式并用【尾数法】秒出答案！",
      steps: [
        "公式1·两集合通用公式：A + B - A∩B = 总数 - 都不满足。（4知3直接秒求第4个！）",
        "公式2·三集合标准型（题干给“既A又B、既B又C、既A又C”具体两两交集）：A + B + C - AB - BC - AC + ABC = 总数 - 都不满足。",
        "公式3·三集合非标准型（题干给“只满足两项的总人数”）：A + B + C - 只满足两项 - 2 × 三项都满足 = 总数 - 都不满足！（注意：这里是【减2倍】三项都满足！）",
        "万能画图法（文氏图）：一旦题干出现“只喜欢A的比只喜欢B的多5人”这种奇葩单区域描述，别硬套公式，画3个相交圆，严格【从最中间三者交集开始往外标数】！",
      ],
      pitfalls: [
        "把“满足两项”和“只满足两项”混为一谈：三集合标准型里给的“A且B”其实包含了“三项都满足”的中心块；而非标准型的“只满足两项”是不含中心的！看到“只/仅满足两项”必用【-2×都满足】！",
        "算式太长老实做竖式：容斥方程全是加减法，先扫四个选项的个位数字，如果个位各不相同，直接用【尾数加减】5秒出答案！",
        "公式右侧漏减“都不满足”：总是习惯写成等于“总数”，如果题干说有8人三项都没报，右侧必须是 总数 - 8！",
      ],
      memoryHook:
        "两集合加减交等于总减无；三集标准减两加三，非标减只两再减二倍三！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">容斥原理三公式 + 文氏图从里往外标数法</text>
  <g transform="translate(18, 30)">
    <circle cx="48" cy="34" r="24" fill="#c084fc" fill-opacity="0.22" stroke="#c084fc" stroke-width="1.3"/>
    <circle cx="72" cy="34" r="24" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8" stroke-width="1.3"/>
    <circle cx="60" cy="54" r="24" fill="#fbbf24" fill-opacity="0.22" stroke="#fbbf24" stroke-width="1.3"/>
    <text x="36" y="28" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">A</text>
    <text x="84" y="28" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">B</text>
    <text x="60" y="70" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">C</text>
    <text x="60" y="44" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffffff" font-family="system-ui, sans-serif">ABC</text>
    <text x="60" y="94" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">画图法：从中心往外填</text>
  </g>
  <rect x="136" y="28" width="210" height="28" rx="5" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="241" y="45" text-anchor="middle" font-size="8.3" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">两集：A + B - AB = 总 - 都不</text>
  <rect x="136" y="62" width="210" height="30" rx="5" fill="#3b0764" fill-opacity="0.45" stroke="#c084fc" stroke-width="1.1"/>
  <text x="241" y="75" text-anchor="middle" font-size="8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">三集标准 (给AB/BC/AC)：</text>
  <text x="241" y="87" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">A+B+C - AB - BC - AC + ABC = 总 - 都不</text>
  <rect x="136" y="98" width="210" height="32" rx="5" fill="#1e293b" stroke="#fbbf24" stroke-width="1.1"/>
  <text x="241" y="111" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">三集非标 (给“只满足两项”)：</text>
  <text x="241" y="124" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">A+B+C - 只两项 - 2×三项 = 总 - 都不</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "容斥原理零失误精讲：两集合、三集合与文氏图秒杀",
        platformNote: "B站公开课 · 考场必捡送分题",
        url: bili("高照 容斥原理 三集合 公式"),
      },
      {
        teacher: "齐麟",
        title: "数量关系容斥原理专题：非标准型与尾数法提速",
        platformNote: "B站公开课 · 20秒拿稳1分",
        url: bili("齐麟 容斥原理 非标准型"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考两集合与三集合容斥原理历年真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "行测容斥原理三公式对照与文氏图例题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sl-11",
    name: "十字交叉法(浓度/混合利润/平均分)",
    shortName: "十字交叉线段法",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.64,
    armTwist: -0.27,
    elevation: 0.66,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "十字交叉",
      "线段法",
      "混合平均",
      "浓度混合",
      "混合利润率",
      "男女性平均分",
      "加权平均",
      "距离与量成反比",
      "稀释",
    ],
    tldr: "凡是“两个部分混成一个整体”求比例的题（溶液混合、男女平均分、打折混合利润、增长率混合），画一条线段：距离与量成反比，10秒不列方程直接出比！",
    plainGuide: {
      intuition:
        "把十字交叉法想象成跷跷板！左边坐着10%低浓度盐水，右边坐着30%高浓度盐水，混完变成22%盐水（支点）。谁的体重（溶液质量）更重，支点就偏向谁！左边离支点距离12、右边离支点距离8（距离比3:2），那两边质量比正好反过来是 2:3！",
      trigger5s:
        "看见“两杯溶液混合、男女平均分与全班平均分、前后两批商品不同利润率混合、总体与部分占比混合”→ 立即画【线段法：部分写两边，混合写中间，距离与量成反比】！",
      steps: [
        "第一步·画线段填三数：把两个子部分的比值（浓度、均分、利润率、折扣）标在左右两端，混合后的整体比值标在中间。",
        "第二步·算距离取反比：算出左端到中间的差值 d1、中间到右端的差值 d2；则【左量 : 右量 = d2 : d1】（大数减小数，绝不为负）。",
        "第三步·牢记最核心铁律——算出来的比到底是谁的比？【十字交叉得到的永远是“比值分母”之比】！例：浓度=溶质/溶液 → 得【溶液质量比】；利润率=利润/成本 → 得【成本/进货量比】；平均分=总分/人数 → 得【人数比】！",
        "第四步·无视具体数量巧代入：若给“加水稀释”，把清水当成【浓度为 0% 的溶液】写在一端；若给“加纯盐”，把纯盐当成【浓度为 100% 的溶液】写在一端，通杀一切！",
      ],
      pitfalls: [
        "弄错比值的“分母对应量”：如混合利润率交叉出来的是【总成本之比】（若单件成本相同即销量比），绝不是“总售价之比”！",
        "混合利润或增长率里忘记“加权分母不同”：数量里两商品进价不同时，利润率交叉出的是“总成本比（单成本×数量）”，不是直接的数量比！",
        "把蒸发水分的符号搞混：蒸发水分相当于“拿走浓度 0% 的水”，此时总溶液变少，最好写成“蒸发后的浓缩液 + 蒸发的 0% 纯水 = 蒸发前原溶液”，线段法照样秒杀！",
      ],
      memoryHook:
        "部分两边混中间，距离与量反比连；交叉得出分母比，水作零盐百通全！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">线段法(十字交叉) 跷跷板模型：距离与分母量成反比</text>
  <line x1="48" y1="62" x2="312" y2="62" stroke="#c084fc" stroke-width="2.2"/>
  <circle cx="48" cy="62" r="5" fill="#38bdf8"/>
  <circle cx="206" cy="62" r="6" fill="#fbbf24"/>
  <circle cx="312" cy="62" r="5" fill="#4ade80"/>
  <text x="48" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">部分A (10%)</text>
  <text x="206" y="45" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">混合整体 (22%)</text>
  <text x="312" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">部分B (30%)</text>
  <text x="127" y="57" text-anchor="middle" font-size="8.2" fill="#e9d5ff" font-family="system-ui, sans-serif">距离 d1 = 12%</text>
  <text x="259" y="57" text-anchor="middle" font-size="8.2" fill="#e9d5ff" font-family="system-ui, sans-serif">距离 d2 = 8%</text>
  <text x="48" y="82" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">量A = 8份 (2)</text>
  <text x="312" y="82" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">量B = 12份 (3)</text>
  <rect x="16" y="96" width="328" height="40" rx="6" fill="#1e293b" stroke="#a855f7" stroke-width="1"/>
  <text x="180" y="111" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">必记铁律：交叉比 = 比值“分母”之比！</text>
  <text x="180" y="126" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">浓度→溶液质量比 · 平均分→人数比 · 利润率→成本比 · 资料增长率→基期量比</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "线段法封神课：数资双杀的十字交叉底层逻辑",
        platformNote: "B站公开课 · 数量资料通吃绝学",
        url: bili("花生十三 线段法 十字交叉"),
      },
      {
        teacher: "高照",
        title: "十字交叉法全场景实战：溶液、平均分与混合利润",
        platformNote: "B站公开课 · 一招通杀四大题型",
        url: bili("高照 十字交叉法 线段法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测数量与资料通用十字交叉法高频真题精选",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "线段法四大适用场景与分母对应关系速查卡",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-12",
    name: "牛吃草与周期相遇同余问题",
    shortName: "牛吃草与周期",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.69,
    armTwist: 0.29,
    elevation: -0.70,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "牛吃草",
      "检票口",
      "抽水机",
      "周期相遇",
      "每隔N天",
      "最小公倍数",
      "余同加余",
      "和同加和",
      "差同减差",
      "同余问题",
    ],
    tldr: "牛吃草、排队检票、水库抽水全是一套 10 秒公式 y=(N-x)T；周期相遇牢记“每隔N天 = 每(N+1)天”，同余题直接背“余同加余、和同加和、差同减差”！",
    plainGuide: {
      intuition:
        "高铁站安检排队就像“牛吃草”：原本候车厅排着的老队列就是【原有草量 y】，源源不断新涌进来的乘客就是【新长草速 x】，开的检票口个数就是【牛数 N】！每个检票口每分钟放1个人，扣除新来的人，净消化速度就是 (N - x)，乘以放完的时间 T 就等于老队列人数 y！",
      trigger5s:
        "看见【草场放牛、检票窗口、水泵抽渗水、资源开采（给2~3组排比句）】→ 闭眼列 y=(N-x)T！看见【甲每隔3天、乙每隔5天去一次，求下次同去】→ 先 +1 再求最小公倍数！",
      steps: [
        "牛吃草标准三步：①设每头牛效率为1，草生长速度为 x，原有草量为 y；②把题干给的排比条件代入 【y = (N1 - x)·T1 = (N2 - x)·T2】 5秒算出 x 和 y；③代入第三问求 N3 或 T3（若问“永不枯竭最多放几头牛”，直接答 N ≤ x 的最大整数！）。",
        "牛吃草变体（消耗型/草在枯萎）：如果一边抽水一边漏水、或者草每天自然枯萎，草速变帮凶，公式里把减号改加号：【y = (N + x)·T】！",
        "周期相遇致命1字坑：【“每 N 天去一次”周期 = N】；【“每隔 N 天去一次”周期 = N + 1】（每隔1天 = 每2天！）然后把所有人的真实周期求【最小公倍数】即得下次相遇间隔！",
        "同余问题口诀秒杀：①【余同加余】：除3余1、除4余1 → 12n + 1；②【和同加和】：除3余2、除4余1(除数+余数均为5) → 12n + 5；③【差同减差】：除3余1、除4余2(除数-余数均为2) → 12n - 2！（或直接代入选项更快！）",
      ],
      pitfalls: [
        "“每隔 N 天”忘了加 1：这是周期相遇题全宇宙第一大坑！记住“每隔 0 天 = 每天(每1天)”，所以“每隔 N 天”铁定是“每 N+1 天”！",
        "没识别出牛吃草的伪装马甲：现在很少真出牛吃草，全改头换面成“窗口排队办业务”“蓄水池进水放水”“矿产开采与再生”，只要看到排比句“开A个窗口B分钟放完，开C个窗口D分钟放完”，马上识别！",
        "把“同余”当成死记题硬套：如果选项已经给了具体数值，别纠结和同差同，直接拿选项做除法看余数，10秒更稳！",
      ],
      memoryHook:
        "牛吃草看排比句，y等于N减x乘T；每隔N天加一算，余同加余差减差！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">牛吃草万能公式 + 周期相遇(+1坑)与同余口诀</text>
  <rect x="14" y="28" width="164" height="90" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="96" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 牛吃草 / 窗口检票 / 抽水</text>
  <rect x="28" y="51" width="136" height="22" rx="4" fill="#1e293b" stroke="#fbbf24"/>
  <text x="96" y="66" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">y = (N - x) × T</text>
  <text x="96" y="86" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">y=原存量 · N=牛/窗口 · x=增速</text>
  <text x="96" y="99" text-anchor="middle" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">自然枯萎/漏水 ⇒ y=(N+x)T</text>
  <text x="96" y="111" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">永不枯竭极限：N ≤ x</text>
  <rect x="188" y="28" width="158" height="44" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1.2"/>
  <text x="267" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">② 周期相遇致命 1 字坑</text>
  <text x="267" y="55" text-anchor="middle" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">“每隔 N 天” = 每 (N+1) 天!</text>
  <text x="267" y="66" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">真实周期求最小公倍数得相遇</text>
  <rect x="188" y="78" width="158" height="40" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="267" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">③ 同余问题速算口诀</text>
  <text x="267" y="106" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">余同加余 · 和同加和 · 差同减差</text>
  <text x="180" y="137" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">小技巧：同余题若选项给具体数字，直接代入除一遍比背口诀更稳！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "牛吃草与周期相遇送分专题：公式速推与每隔N天防坑",
        platformNote: "B站公开课 · 15秒纯套路得分",
        url: bili("高照 牛吃草 周期相遇"),
      },
      {
        teacher: "齐麟",
        title: "数量关系余数同余与周期问题精讲：最小公倍数妙用",
        platformNote: "B站公开课 · 考场必捡基础题",
        url: bili("齐麟 周期 同余 牛吃草"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考牛吃草、窗口排队与周期同余高频母题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "牛吃草模型马甲汇总与同余口诀速查笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-13",
    name: "溶液浓度稀释蒸发与反复操作",
    shortName: "溶液浓度操作",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.73,
    armTwist: -0.30,
    elevation: 0.74,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "溶液问题",
      "浓度",
      "溶质",
      "稀释",
      "蒸发",
      "反复倒出",
      "加满水",
      "等溶质",
      "饱和溶液",
      "盐水",
    ],
    tldr: "溶液题抓住一根主心骨——“谁没变？”稀释蒸发全程【溶质不变】；同一杯溶液反复“倒出a再加满水”直接套乘法降浓公式 C现 = C原 × [(M - a)/M]ⁿ！",
    plainGuide: {
      intuition:
        "往一杯咸盐水里倒白开水（稀释）或者放太阳下晒干一点水（蒸发），水多水少变了，但杯子里那几勺盐（溶质）一点没少！至于“倒出10克再加满10克清水、连干3次”，每次倒掉 1/10，杯里就只剩原来的 9/10 盐，连干3次浓度直接连乘三次 9/10，10秒完事！",
      trigger5s:
        "看到【盐水/酒精/糖水加水稀释、蒸发水分、倒出一半再加满水重复N次】→ 立刻分三类：【纯稀释蒸发→抓溶质不变/赋值】【混合→线段法】【反复倒出加满→连乘降浓公式】！",
      steps: [
        "基本定义牢记：浓度 = 溶质 ÷ 溶液 = 溶质 ÷ (溶质 + 溶剂)。",
        "技巧1·稀释与蒸发（赋溶质为公倍数）：例“盐水蒸发一定水后浓度从10%变12%，再蒸发同样多水浓度变多少？”——因溶质始终不变，赋【溶质 = 10和12的公倍数 60】→ 原溶液600，蒸发后溶液500（蒸发了100水）→ 再蒸发100水剩溶液400 → 新浓度 = 60/400 = 15%，绝杀！",
        "技巧2·反复倒出加满水公式：总质量 M、原浓度 C0，每次倒出 a 克再加满清水（溶液总量始终保持 M），操作 n 次后新浓度：C_n = C0 × [(M - a) / M]^n！",
        "技巧3·等质量/等溶质混合：等质量混合两杯溶液，新浓度就是【两浓度算术平均值】；不等质量混合一律上【十字交叉线段法】！",
      ],
      pitfalls: [
        "把“蒸发同样多的水”误以为浓度等差递增：10%→12% 后再蒸发同样多水，绝不是 14%！而是 15%（倒数成等差，分子不变分母等差减少）！",
        "反复操作题里每次倒出量不同却死套次方：若第1次倒出10%、第2次倒出20%，直接分步连乘 C0 × (1-10%) × (1-20%) 即可！",
        "忽略“加满的不是清水而是另一杯浓盐水”：若倒出后补的是纯盐或高浓度液体，不能用清水降浓公式，直接按每步“剩余溶质 + 新加溶质”算！",
      ],
      memoryHook:
        "稀释蒸发溶质稳，公倍赋值十秒准；倒出加满连乘算，不等混合线段跟！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">溶液浓度三大速解法：溶质赋值 · 连乘降浓 · 线段混合</text>
  <rect x="14" y="28" width="106" height="88" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="67" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 蒸发/稀释赋值</text>
  <text x="67" y="58" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">10% → 12% → ?</text>
  <text x="67" y="73" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">赋溶质 = 60</text>
  <text x="67" y="88" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">溶液: 600→500→400</text>
  <text x="67" y="103" text-anchor="middle" font-size="8.2" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">60÷400 = 15%!</text>
  <rect x="128" y="28" width="118" height="88" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="187" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 反复倒出加满水</text>
  <rect x="136" y="54" width="102" height="24" rx="4" fill="#0f172a" stroke="#2dd4bf"/>
  <text x="187" y="69" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">Cn = C0×[(M-a)/M]ⁿ</text>
  <text x="187" y="92" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">每次剩 (M-a)/M 的盐</text>
  <text x="187" y="105" text-anchor="middle" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">操作 n 次直接连乘</text>
  <rect x="254" y="28" width="92" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="300" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">③ 两液混合</text>
  <text x="300" y="62" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">等质量混合:</text>
  <text x="300" y="75" text-anchor="middle" font-size="7.8" fill="#4ade80" font-family="system-ui, sans-serif">(C1 + C2) ÷ 2</text>
  <text x="300" y="92" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">不等质量:</text>
  <text x="300" y="105" text-anchor="middle" font-size="7.8" fill="#c084fc" font-family="system-ui, sans-serif">直上十字交叉</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">核心铁律：浓度 = 溶质 ÷ 溶液 · 切勿将“蒸发同量水”误当成等差增加！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "溶液浓度问题全通关：溶质赋值、反复操作与混合秒杀",
        platformNote: "B站公开课 · 易懂好拿分",
        url: bili("花生十三 溶液 浓度 蒸发"),
      },
      {
        teacher: "高照",
        title: "数量关系溶液问题精讲：等溶质赋值法与反复稀释",
        platformNote: "B站公开课 · 考场必吃小甜点",
        url: bili("高照 溶液问题 浓度 赋值"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考溶液稀释蒸发与反复操作高频真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "溶液问题公式汇总与常见陷阱解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sl-14",
    name: "年龄问题年龄差不变与代入",
    shortName: "年龄问题速解",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.77,
    armTwist: 0.31,
    elevation: -0.77,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "年龄问题",
      "年龄差不变",
      "代入排除",
      "平方年",
      "出生年份",
      "过N年长N岁",
      "家庭年龄和",
      "小孩未出生",
    ],
    tldr: "年龄问题堪称数量界的“现金红包”：永远首选【代入排除】+【两人年龄差恒定不变】，只需盯紧“几年前最小孩子还没出生”这个唯一阴坑！",
    plainGuide: {
      intuition:
        "不管穿越到10年前还是30年后，你爸永远比你大28岁（年龄差不变），每过1年每个人同步长1岁（只要他已经出生了）！而遇到“某人年龄正好是出生年份数字之和”“x²年正好x岁”这类花活题，直接代入常识年份（1980~2026）15秒秒杀！",
      trigger5s:
        "看见“父子/一家四口年龄和、若干年前几倍、出生年份各位数字之和” → 优先【直接代入选项】+ 画【过去/现在/将来时间轴】！",
      steps: [
        "铁律1·优先代入排除：年龄题选项全都是具体岁数或具体年份，拿选项按题干顺推一遍，90%的题不用设方程30秒直接验收！",
        "铁律2·年龄差不变轴（经典模型）：题干说“当我像你现在这么大时，你才4岁；当你像我这么大时，我都64岁了”→ 数轴上均匀分布3段相等的年龄差 d！直接 【3d = 64 - 4 = 60 ⇒ d = 20】，小人 = 4+20=24，大人 = 24+20=44，5秒心算！",
        "铁律3·家庭年龄和必查“未出生坑”：一家4口今年年龄和80岁，6年前年龄和不是 80 - 4×6 = 56 岁而是 58 岁！多出来的2岁说明【最小的孩子6年前还没出生，今年才 6-2 = 4 岁】！",
        "铁律4·平方年份常识锚点：记住 44² = 1936、45² = 2025（2025年正是45²！近年国省考超高频热点！）！",
      ],
      pitfalls: [
        "家庭总年龄倒推忘检“最小娃未出生”：看到“n年前一家四口年龄和 ≠ 现在和 - 4n”，千万别以为题目出错，少减的那几年就是最小娃还没出生的年数！",
        "问“今年几岁”却选成“3年前/5年后几岁”：年龄题时间节点多，圈出设问里的年份词再落笔！",
        "忘记“2025 = 45²”与“同一年两个人的年龄和与年龄差奇偶相同”：灵活结合奇偶特性可瞬间排掉2个选项。",
      ],
      memoryHook:
        "年龄首选直代入，三段等差五秒数；全家倒推查未生，四五平方二零二五！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">年龄问题三秒轴：三段等差模型 + 全家“未出生”防坑</text>
  <line x1="36" y1="54" x2="324" y2="54" stroke="#c084fc" stroke-width="2"/>
  <circle cx="54" cy="54" r="4.5" fill="#38bdf8"/>
  <circle cx="138" cy="54" r="4.5" fill="#4ade80"/>
  <circle cx="222" cy="54" r="4.5" fill="#fbbf24"/>
  <circle cx="306" cy="54" r="4.5" fill="#f87171"/>
  <text x="54" y="42" text-anchor="middle" font-size="8" fill="#7dd3fc" font-family="system-ui, sans-serif">你过去(4)</text>
  <text x="138" y="42" text-anchor="middle" font-size="8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">你现在(24)</text>
  <text x="222" y="42" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">我现在(44)</text>
  <text x="306" y="42" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">我将来(64)</text>
  <text x="96" y="69" text-anchor="middle" font-size="8" fill="#e9d5ff" font-family="system-ui, sans-serif">年龄差 d</text>
  <text x="180" y="69" text-anchor="middle" font-size="8" fill="#e9d5ff" font-family="system-ui, sans-serif">年龄差 d</text>
  <text x="264" y="69" text-anchor="middle" font-size="8" fill="#e9d5ff" font-family="system-ui, sans-serif">年龄差 d</text>
  <rect x="14" y="84" width="162" height="50" rx="6" fill="#3b0764" fill-opacity="0.45" stroke="#c084fc" stroke-width="1"/>
  <text x="95" y="99" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">三段等差 5 秒公式</text>
  <text x="95" y="114" text-anchor="middle" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">年龄差 d = (大端 - 小端) ÷ 3</text>
  <text x="95" y="127" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">其余题型首选直接代入选项!</text>
  <rect x="186" y="84" width="160" height="50" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1"/>
  <text x="266" y="99" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">高频雷区 · 娃未出生</text>
  <text x="266" y="114" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">k年前和 ≠ 今和 - 人数×k</text>
  <text x="266" y="127" text-anchor="middle" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">差几岁 = 娃晚出生几年! (45²=2025)</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "年龄问题必拿送分课：代入排除、等差轴与未出生陷阱",
        platformNote: "B站公开课 · 考场白捡1分",
        url: bili("高照 年龄问题 未出生 代入"),
      },
      {
        teacher: "花生十三",
        title: "数量关系年龄问题专项：时间轴与平方年份妙解",
        platformNote: "B站公开课 · 15分钟吃透考点",
        url: bili("花生十三 年龄问题 数量关系"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考年龄问题与家庭年龄和历年真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "年龄问题三段等差与平方年份高频考点笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 4：数量关系外环边疆细节微星（5颗 · 外环）
  // ============================================================================
  {
    id: "sl-15",
    name: "隔板法与环形排列/错位重排",
    shortName: "隔板环排错排",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.82,
    armTwist: -0.34,
    elevation: 0.81,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "隔板法",
      "插板法",
      "环形排列",
      "错位重排",
      "全错位",
      "相同元素分配",
      "至少分1个",
      "圆桌就座",
      "贴错标签",
      "D5=44",
    ],
    linkedQuestionIds: ["xc-sl-02"],
    tldr: "排列组合三大进阶白送公式：相同名额分给不同人【隔板法 C(n-1, m-1)】；圆桌就座【环形排列 (n-1)!】；贴错信封【错位重排背死 0,1,2,9,44】！",
    plainGuide: {
      intuition:
        "把10个一模一样的保送名额分给3个班、每班至少1个，就像10个苹果排一排中间有9条缝，拿2块隔板插进9条缝里切成3堆——答案就是 C(9,2)=36！如果某班“至少分3个”？先提前塞给它2个变成“每班至少1个”；如果允许某班“可以分0个”？先向各班借1个变成“每班至少1个”！",
      trigger5s:
        "看见【相同物品分给不同人/班→隔板法】【围圆桌坐一圈→环形排列】【N个信封全装错/N个人全坐错位→错位重排】→ 10秒套三大固定公式！",
      steps: [
        "公式1·隔板法（相同元素分给不同对象）：n 个相同元素分给 m 个不同对象，每人【至少 1 个】⇒ C(n-1, m-1)！变形处理：①要求“至少 k 个”→ 先各发 k-1 个再隔板；②允许“分 0 个”→ 先借给每人 1 个（总数变 n+m）再套至少1个公式 C(n+m-1, m-1)！",
        "公式2·环形排列（无首尾之分）：n 个人围成一圈坐圆桌，因整体旋转算同一种坐法，种数 = A(n,n) ÷ n = (n - 1)!（例：5人坐圆桌 = 4! = 24种）。",
        "公式3·错位重排（全部不回原位）：直接死记前6项数值——【D1 = 0，D2 = 1，D3 = 2，D4 = 9，D5 = 44，D6 = 265】！（公考99%只考到 D4=9 和 D5=44！）。",
        "复合考法（部分错位）：如“5个人里恰好有2个人坐对位置、其余3人全坐错”⇒ 先挑2人坐对 C(5,2)，再让剩3人全错位 × D3 = 10 × 2 = 20 种！",
      ],
      pitfalls: [
        "隔板法乱用在“不同物品”上：隔板法只适用于【物品完全相同】（如名额、相同的苹果、相同的钞票），若是不同的人或不同的书绝不能用隔板法！",
        "圆桌座位带有固定编号（如1~6号椅）还用环形排列：一旦圆桌椅子标了固定号码或分了东南西北，就不再对称，变回普通直线排列 n!！",
        "把 D4 和 D5 背串：牢记递推校验 D_n = (n-1)(D_{n-1} + D_{n-2})：D4 = 3×(2+1) = 9，D5 = 4×(9+2) = 44！",
      ],
      memoryHook:
        "同物隔板减一挑，圆桌减一阶乘绕；错位重排记五数，零一二九四十四！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">排列组合三绝技：隔板法 · 环形排列 · 错位重排</text>
  <rect x="12" y="28" width="112" height="88" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="68" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 隔板法 (同物分配)</text>
  <circle cx="28" cy="60" r="4" fill="#38bdf8"/>
  <circle cx="42" cy="60" r="4" fill="#38bdf8"/>
  <line x1="50" y1="52" x2="50" y2="68" stroke="#fbbf24" stroke-width="2"/>
  <circle cx="58" cy="60" r="4" fill="#38bdf8"/>
  <circle cx="72" cy="60" r="4" fill="#38bdf8"/>
  <line x1="80" y1="52" x2="80" y2="68" stroke="#fbbf24" stroke-width="2"/>
  <circle cx="88" cy="60" r="4" fill="#38bdf8"/>
  <circle cx="102" cy="60" r="4" fill="#38bdf8"/>
  <text x="68" y="84" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">至少1个: C(n-1, m-1)</text>
  <text x="68" y="98" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">至少k个先发k-1</text>
  <text x="68" y="109" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">可为0先借1个</text>
  <rect x="130" y="28" width="102" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="181" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 环形圆桌</text>
  <circle cx="181" cy="68" r="14" fill="none" stroke="#2dd4bf" stroke-width="1.4"/>
  <circle cx="181" cy="51" r="3" fill="#fbbf24"/>
  <circle cx="198" cy="68" r="3" fill="#38bdf8"/>
  <circle cx="181" cy="85" r="3" fill="#38bdf8"/>
  <circle cx="164" cy="68" r="3" fill="#38bdf8"/>
  <text x="181" y="104" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">无编号 = (n - 1)!</text>
  <rect x="238" y="28" width="110" height="88" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="293" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 错位重排 (必背!)</text>
  <text x="293" y="61" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">D1 = 0 · D2 = 1</text>
  <text x="293" y="76" text-anchor="middle" font-size="8.2" fill="#5eead4" font-family="system-ui, sans-serif">D3 = 2 · D4 = 9</text>
  <text x="293" y="92" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">D5 = 44</text>
  <text x="293" y="107" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">部分对: C(n,k)×D(n-k)</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">考场速判：一旦识别出同物分名额、圆桌、贴错标签，套公式 15 秒稳赢！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "排列组合特殊模型三连杀：隔板法、环形排列、错位重排",
        platformNote: "B站公开课 · 高分拉分专题",
        url: bili("齐麟 隔板法 环形排列 错位重排"),
      },
      {
        teacher: "花生十三",
        title: "隔板法变形与错位重排精讲：考场10秒识别秒杀",
        platformNote: "B站公开课 · 高频母题合集",
        url: bili("花生十三 隔板法 错位重排"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考隔板法、圆桌排列与错位重排专题真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "排列组合三大特殊模型公式及易错边界清单",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-16",
    name: "流水行船与钟表指针夹角",
    shortName: "行船与钟表夹角",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: 0.35,
    elevation: -0.84,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "流水行船",
      "顺水",
      "逆水",
      "漂流瓶",
      "水速",
      "钟表问题",
      "时针分针",
      "夹角公式",
      "重合",
      "垂直",
    ],
    linkedQuestionIds: ["xc-sl-03"],
    tldr: "行程的两大特色支线：流水行船牢记“顺速+逆速=2船速、顺速-逆速=2水速”；钟表夹角直接用“分针每分追时针5.5°”和绝对值公式 |30H - 5.5M|，绝不错算！",
    plainGuide: {
      intuition:
        "把流水行船当成商场里的自动扶梯：顺着扶梯跑，速度是“人速+梯速”；逆着扶梯跑，速度是“人速-梯速”；掉进河里的漂流瓶没有发动机，速度纯粹等于水速！把表盘当成环形跑道：分针每分钟走6°、时针每分钟慢悠悠走0.5°，分针每分钟净追时针 5.5°！",
      trigger5s:
        "看见【轮船顺水逆水、木筏漂流、自动扶梯→流水行船公式】【几点几分两针夹角、重合、成直角、慢钟校准→5.5°追及公式】！",
      steps: [
        "流水行船四公式：①v顺 = v船 + v水；②v逆 = v船 - v水；③v船 = (v顺 + v逆) ÷ 2；④v水 = (v顺 - v逆) ÷ 2；【漂流瓶时间公式】：顺流航行需 t顺、逆流需 t逆，则漂流瓶顺水漂全程需 t漂 = 2·t顺·t逆 ÷ (t逆 - t顺)！",
        "钟表夹角秒算公式：在 H 点 M 分，时针与分针夹角 θ = |30H - 5.5M|（若算出结果大于 180°，用 360° - θ 取劣角！例：3点20分 = |90 - 110| = 20°）。",
        "钟表追及常用结论：①分针相对时针速度 = 6° - 0.5° = 5.5°/分 = 11/2 °/分；②两针相邻两次重合间隔 = 360° ÷ 5.5° = 65又5/11 分钟（约 65.45 分）；③一昼夜(24小时)两针重合【22次】、成一条直线(180°)【22次】、垂直(90°)【44次】！",
        "坏钟校准用比例法：标准表走60分、坏表走58分，则【标准时间 : 坏表时间 = 60 : 58】，直接拿走过的刻度按比例还原真实时间！",
      ],
      pitfalls: [
        "一昼夜两针重合误答 24 次：12小时内两针只重合 11 次（11点多那次直接跳过等到12点整重合），所以 24 小时共重合 22 次，垂直 44 次！",
        "两针成直角(90°)漏算“一小时内有2次”：多数整点区间里，分针在时针后面90°一次、追过时针前面90°一次，要看清问“第一次还是第二次”！",
        "流水行船里船速遇变速忘了水速不变：两船在河里相遇追及，【v顺 + v逆 = (v甲+v水)+(v乙-v水) = v甲 + v乙】，水速自动抵消，与静水完全一样！",
      ],
      memoryHook:
        "顺逆相加二船速，相减除二水速出；夹角三十时减五点五分，一天重合二十二！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">行程特色双支线：流水行船公式 + 钟表 5.5° 追及盘</text>
  <rect x="14" y="28" width="162" height="90" rx="6" fill="#3b0764" fill-opacity="0.48" stroke="#c084fc" stroke-width="1.2"/>
  <text x="95" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 流水行船 / 扶梯</text>
  <text x="24" y="60" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">顺水: v顺 = v船 + v水</text>
  <text x="24" y="74" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">逆水: v逆 = v船 - v水</text>
  <text x="24" y="90" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">v船=(v顺+v逆)/2 · v水=(v顺-v逆)/2</text>
  <text x="24" y="106" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">两船相遇追及：水速自动抵消!</text>
  <rect x="186" y="28" width="160" height="90" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 钟表夹角与重合</text>
  <circle cx="218" cy="76" r="22" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
  <line x1="218" y1="76" x2="218" y2="59" stroke="#5eead4" stroke-width="1.6"/>
  <line x1="218" y1="76" x2="232" y2="82" stroke="#fbbf24" stroke-width="2"/>
  <circle cx="218" cy="76" r="2.2" fill="#ffffff"/>
  <text x="292" y="62" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">|30H - 5.5M|</text>
  <text x="292" y="76" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">速度差 5.5°/分</text>
  <text x="292" y="90" text-anchor="middle" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">24h重合 22 次</text>
  <text x="292" y="103" text-anchor="middle" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">24h垂直 44 次</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">快算提醒：算出夹角若 ＞ 180°，立刻用 360° 减去它才是最终劣角！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "流水行船与钟表问题全套秒杀：夹角公式与坏钟校准",
        platformNote: "B站公开课 · 特色行程一口吃透",
        url: bili("齐麟 流水行船 钟表问题"),
      },
      {
        teacher: "高照",
        title: "数量关系钟表问题精讲：5.5度追及法与重合次数",
        platformNote: "B站公开课 · 10分钟永久掌握",
        url: bili("高照 钟表问题 夹角 流水行船"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测流水行船与钟表夹角专项历年真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "钟表问题快慢钟与重合垂直规律总结",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sl-17",
    name: "星期日期平闰年推算口诀",
    shortName: "星期日期推算",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.90,
    armTwist: -0.36,
    elevation: 0.87,
    magnitude: 2,
    frequencyTag: "高频必考",
    matchKeywords: [
      "星期日期",
      "平年",
      "闰年",
      "过一年加一",
      "闰日",
      "2月29日",
      "五个星期五",
      "大小月",
      "余数推星期",
      "百年不闰",
    ],
    tldr: "星期日期全靠3句铁口诀：除以7看余数；过1个平年星期+1、过2月29日再+1；一个月里“多出来的第5个星期几”必定落在 29、30、31 号！",
    plainGuide: {
      intuition:
        "一年365天除以7余1，所以今年你生日是周三，明年（只要没跨过2月29日）铁定往后推一天变周四！每个月前28天刚好完整4个星期（周一到周日各4个），所以题干说“某月有5个周五、4个周六”，那第5个周五必然是最后 29/30/31 号里的那几天，往前一推月初1号瞬间破案！",
      trigger5s:
        "看到【某年某月某日是星期几、某月有5个周一和4个周二、过了1000天是星期几】→ 立刻启用【平+1闰+2】【28天截断看余天(29~31号)】！",
      steps: [
        "口诀1·闰年判定与大小月：非世纪年能被4整除为闰年（如2024、2028）；世纪年必须能被400整除才闰（2000闰、1900不闰）！大小月“一三五七八十腊，三十一天永不差”。",
        "口诀2·跨年推星期（只看是否经过2月29日）：日期不变，每过1个平年星期【+1】；只要跨过的区间里【包含 2月29日】，再额外【+1】（即过闰年+2）！",
        "口诀3·“某月有5个星期X”秒杀法（超高频）：28天=整4周，剩下几天就只多出哪几个星期！①31天月多出【1/2/3号（即29/30/31号）】三天；②30天月多出【1/2号】两天；③29天闰二月多出【1号】一天；④28天平二月绝不可能有5个星期几！",
        "口诀4·跨日推算：算总天数 ÷ 7 取余数 r，往后推就加 r 天，往前推就减 r 天；连续多个月直接把各月对7的余数相加（31余3、30余2、29余1、28余0），不必算总天数！",
      ],
      pitfalls: [
        "以为只要是闰年就一律星期+2：大错！只有时间跨度真正【跨过 2月29日】那一天才加2！比如从 2024年3月1日 到 2025年3月1日，虽然2024是闰年，但3月1日已经在2月29日之后了，没经过闰日，只+1！",
        "把“过10天”和“第10天”混了：今天周一是第1天，过1天是周二（+1），过10天直接 +10；但问“从今天起第10天”只加 9！",
        "忘了2月也有29天：说“某月有5个周一且只有4个周日和4个周二”，说明这个月只能多出1天（周一）——必然是【闰年2月29天】，且1号和29号都是周一！",
      ],
      memoryHook:
        "平年加一闰日二，跨过二二九才算；廿八截断看余尾，五个周几锁月末！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">星期日期双口诀：跨年过闰日 + 28天截断锁第5周</text>
  <rect x="14" y="28" width="160" height="88" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 跨年星期推算</text>
  <text x="24" y="60" font-size="8" fill="#f8fafc" font-family="system-ui, sans-serif">• 每过 1 年：星期 +1</text>
  <text x="24" y="75" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">• 跨过 2月29日：额外 +1</text>
  <text x="24" y="90" font-size="7.6" fill="#5eead4" font-family="system-ui, sans-serif">月余速算: 31(+3) 30(+2) 29(+1)</text>
  <text x="24" y="105" font-size="7.4" fill="#fca5a5" font-family="system-ui, sans-serif">1900不闰 · 2000/2024/2028闰</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 28天截断 (5个周几)</text>
  <rect x="196" y="52" width="84" height="22" rx="4" fill="#0f172a" stroke="#64748b"/>
  <text x="238" y="66" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">1~28号 (整4周)</text>
  <rect x="284" y="52" width="52" height="22" rx="4" fill="#064e3b" stroke="#34d399"/>
  <text x="310" y="66" text-anchor="middle" font-size="7.8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">29·30·31</text>
  <text x="266" y="90" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">多1天(闰2月)→1号=29号</text>
  <text x="266" y="104" text-anchor="middle" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">多3天(大月)→1/2/3号均5次</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">致命避坑：跨年加不加闰日，唯一标准是“区间内到底有没有经过 2月29日”！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "星期日期问题满分技巧：28天截断法与跨年口诀",
        platformNote: "B站公开课 · 20秒拿稳白送分",
        url: bili("高照 星期日期 平闰年 口诀"),
      },
      {
        teacher: "花生十三",
        title: "数量关系星期日期专项：五个星期几反推月初神技",
        platformNote: "B站公开课 · 省考必考小模块",
        url: bili("花生十三 星期日期 数量关系"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考星期日期与闰年推算高频真题汇总",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "星期日期口诀与大月小月余数速算表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sl-18",
    name: "植树方阵与空瓶换水公式",
    shortName: "植树方阵空瓶",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.94,
    armTwist: 0.37,
    elevation: -0.89,
    magnitude: 1,
    frequencyTag: "高频必考",
    matchKeywords: [
      "植树问题",
      "楼间植树",
      "环形植树",
      "方阵问题",
      "实心方阵",
      "空心方阵",
      "相邻两层差8",
      "空瓶换水",
      "借空瓶",
      "剪绳子",
    ],
    tldr: "三类小巧纯公式送分包：植树分清两端种不种（+1/0/-1）；方阵牢记“外层每边N人，总N²，每往里缩一层少8人”；空瓶换水直接用 M ÷ (N - 1) 取整秒算白嫖瓶数！",
    plainGuide: {
      intuition:
        "空瓶换水最爱骗人：4个空瓶换1瓶新水，其实1瓶新水 = 1份纯水 + 1个空瓶！两边同时划掉1个空瓶，等价于【3个空瓶 = 1份纯水】！所以你有15个空瓶，直接 15 ÷ (4-1) = 5 份纯水，根本不用一次次模拟喝完再借瓶子！",
      trigger5s:
        "看见【种树/装路灯/爬楼梯→植树+1/0/-1】【学生列队正方形/摆花盆→方阵差8公式】【N个空瓶换1瓶水→M÷(N-1)】！",
      steps: [
        "植树问题三公式（段数 = 总长 ÷ 间距）：①直线两端都种：棵数 = 段数 + 1；②环形闭合或只种一端：棵数 = 段数；③两栋楼之间（两端都不种）：棵数 = 段数 - 1！（注意：公路【两侧】种树务必乘2！）。",
        "方阵问题四公式（N阶正方形实心方阵）：①总人数 = N²；②最外层一圈人数 = 4N - 4（四个角别重复算！）；③相邻两层每边差2人，【相邻两层总人数恒差 8 人】（特例：最内层若1人则次内层8人差7）；④已知某层人数反求该层每边数：边长 = 该层人数÷4 + 1。",
        "空瓶换水秒杀公式（N个空瓶换1瓶水）：①手头有 M 个空瓶，最多可免费换喝 【⌊M ÷ (N - 1)⌋ 瓶纯水】；②若题目说“买了 X 瓶水，喝完用空瓶继续换”，总喝瓶数 = X + ⌊X ÷ (N - 1)⌋；③若反问“要让 K 人每人喝1瓶，最少买几瓶”，列式 X + X/(N-1) ≥ K 即可！",
        "趣味同类（爬楼梯与剪绳子）：1楼到6楼只爬【5层】楼梯；把绳子对折 k 次再从中剪 m 刀，总段数 = 2^k × m + 1！",
      ],
      pitfalls: [
        "植树题漏看“道路两旁/两侧”：单侧算完得21棵兴冲冲选A，结果题目写着“在公路两侧植树”，必须乘以2得42棵！",
        "方阵最外层人数错写成 4N：正方形四个顶点被横竖两条边各数了一次，必须减4，即 4N - 4！",
        "空瓶换水问“最多还能喝几瓶” vs “一共喝了几瓶”：看清问的是额外白嫖的瓶数，还是加上原本买的瓶数！",
      ],
      memoryHook:
        "植树两端加一减，环形单端等于段；方阵外圈四减四，相邻两层总差八；空瓶换水除减一！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">考场小甜点三联包：植树 · 方阵 · 空瓶换水极速公式</text>
  <rect x="12" y="28" width="108" height="88" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">① 植树 (段=L/d)</text>
  <text x="20" y="60" font-size="7.8" fill="#4ade80" font-family="system-ui, sans-serif">两端都种：段 + 1</text>
  <text x="20" y="75" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">环形/一端：段</text>
  <text x="20" y="90" font-size="7.8" fill="#fca5a5" font-family="system-ui, sans-serif">楼间不种：段 - 1</text>
  <text x="20" y="106" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">防坑：公路两侧 ×2!</text>
  <rect x="126" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② N 阶方阵</text>
  <text x="134" y="60" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">实心总数 = N²</text>
  <text x="134" y="75" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">最外一圈 = 4N - 4</text>
  <text x="134" y="90" font-size="7.8" fill="#4ade80" font-family="system-ui, sans-serif">相邻两层总差 8 人!</text>
  <text x="134" y="106" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">边长 = 圈人数÷4 + 1</text>
  <rect x="240" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 空瓶换水</text>
  <text x="294" y="59" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">N 空瓶 = 1瓶(水+瓶)</text>
  <text x="294" y="74" text-anchor="middle" font-size="8.2" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">(N-1)空瓶 = 1纯水</text>
  <text x="294" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">换喝 = ⌊M ÷ (N-1)⌋</text>
  <text x="294" y="107" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">直接除(N-1)取整!</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">性价比极高：省考与事业单位常年出题，记住这三格 20 秒稳赚 1 分！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "高照",
        title: "趣味杂题送分合集：植树、方阵、空瓶换水与过河问题",
        platformNote: "B站公开课 · 考前必看捡分包",
        url: bili("高照 植树 方阵 空瓶换水"),
      },
      {
        teacher: "齐麟",
        title: "数量关系小模块秒杀：方阵差8规律与空瓶等价法",
        platformNote: "B站公开课 · 短小精悍提分快",
        url: bili("齐麟 方阵 空瓶换水 植树"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "省考与联考植树、方阵与空瓶换水高频真题集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "趣味杂题核心公式速背清单与真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sl-19",
    name: "函数最值均值不等式与考场10秒战略挑题",
    shortName: "最值与10秒挑题",
    arm: "shuliang",
    module: "shuliang",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.98,
    armTwist: -0.38,
    elevation: 0.91,
    magnitude: 1,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "均值不等式",
      "函数最值",
      "和定积最大",
      "积定和最小",
      "战略挑题",
      "10秒挑题",
      "数量蒙题策略",
      "放弃策略",
      "行测时间分配",
      "一正二定三相等",
    ],
    tldr: "数量关系拿高分的核心从来不是“全做完”，而是用10秒挑出最稳的5~8道送分题（工程/容斥/年龄/经济/最值/基础和差）稳稳吃掉，剩下难题果断猜同项！",
    plainGuide: {
      intuition:
        "行测15道数量题就像自助餐桌：上面既有剥好壳的大虾（工程、容斥、年龄、基础和差倍比），也有硌牙的硬核桃（复杂几何、多层排列、反复变速行程）。聪明考生绝不按1~15题傻傻顺序硬磕，而是10秒扫一眼挑走6~8只大虾吃饱拿满分，把硬核桃留给最后统一按已做选项分布蒙同一个冷门字母！",
      trigger5s:
        "最后剩10~15分钟进入数量模块 → 严格执行【3秒扫题干识别题型】：遇第一梯队送分题立做；遇题干超5行且无明显公式的硬骨头【10秒直接跳过】！",
      steps: [
        "均值不等式口诀（极值速算）：记住【和定积最大、积定和最小，相等时取最值】（一正二定三相等）！例：用40米篱笆靠墙围最大面积矩形（长+2宽=40）→ 令 长 = 2宽 = 20 ⇒ 长20、宽10、最大面积200，5秒心算！",
        "考场挑题·第一梯队（见了必吃，单题≤60秒）：①工程双赋值；②两/三集合容斥；③基础和差倍比/代入排除；④年龄与星期日期；⑤牛吃草与最不利/数列构造；⑥简单经济利润。",
        "考场挑题·第二梯队（视熟练度选吃）：常规行程比例、跟屁虫概率、简单勾股相似几何、溶液十字交叉。",
        "考场挑题·战略弃题与精准猜题：遇到超长阅读、复杂多步统筹、奇葩数论直接标跳过；全卷15道题做完6~8道稳拿对的之后，看已做对的选项里哪个字母（A/B/C/D）出现最少，把剩下没做的题【全部统一涂同一个最少字母】，通常还能再白捡 2~3 分！",
      ],
      pitfalls: [
        "从第1题死磕到第5题卡死耗光15分钟：出题人经常故意把最难的1道排列或行程放在数量第1题当“拦路虎”，心态一崩全盘皆输！",
        "靠墙围矩形套均值不等式错令“长=宽”：记住必须令相加的【两项整体相等】！若 长+2宽=40，就必须令 长 = 2宽 = 20，而不是长=宽！",
        "剩下7道不会的题随机花式乱蒙ABCD：随机蒙期望只有 25% 且可能全错；结合已做正确题的选项分布【全涂同一冷门字母】，在选项分布大致均匀的国省考中期望远高于盲猜！",
      ],
      memoryHook:
        "和定积大相等取，十秒挑题吃软柿；工程容斥年龄稳，难题跳过涂冷字！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#d8b4fe" font-family="system-ui, sans-serif">数量考场致胜法则：均值最值秒算 + 10秒三梯队挑题法</text>
  <rect x="14" y="28" width="158" height="88" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.2"/>
  <text x="93" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">必吃第一梯队 (≤60s)</text>
  <text x="24" y="59" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">✓ 工程赋值 / 容斥公式</text>
  <text x="24" y="73" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">✓ 基础和差倍比 / 代入排除</text>
  <text x="24" y="87" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">✓ 年龄 / 星期 / 牛吃草</text>
  <text x="24" y="101" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">✓ 最不利构造 / 经济特值</text>
  <rect x="184" y="28" width="162" height="42" rx="6" fill="#3b0764" fill-opacity="0.5" stroke="#c084fc" stroke-width="1.2"/>
  <text x="265" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">均值不等式 5 秒极值</text>
  <text x="265" y="56" text-anchor="middle" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">和定积最大 · 积定和最小 (两项相等)</text>
  <text x="265" y="66" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">例: L+2W=40 ⇒ L=2W=20</text>
  <rect x="184" y="76" width="162" height="40" rx="6" fill="#7f1d1d" fill-opacity="0.4" stroke="#f87171" stroke-width="1.2"/>
  <text x="265" y="90" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">10秒弃题 + 冷门字母统涂</text>
  <text x="265" y="105" text-anchor="middle" font-size="7.6" fill="#fef2f2" font-family="system-ui, sans-serif">题干＞5行无头绪即跳 · 剩题全涂最少项</text>
  <text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">目标收益：12分钟稳吃 6~8 题 + 科学猜对 2 题 = 数量稳拿 8~10 分超90%考生！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "数量关系考场实战策略：10分钟挑题做对8道心法",
        platformNote: "B站公开课 · 考前必看提分战略",
        url: bili("花生十三 数量关系 挑题 蒙题"),
      },
      {
        teacher: "高照",
        title: "函数最值均值不等式精讲与国省考数量做题顺序规划",
        platformNote: "B站公开课 · 考场节奏掌控课",
        url: bili("高照 均值不等式 数量挑题"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考数量关系题型难度分级与考场时间策略",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "数量关系函数最值公式与考场战略挑题复盘心得",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },
];

export const ARM_SHULIANG_EDGES: KnowledgeEdge[] = [
  // 核心恒星之间与第一梯队联动
  {
    source: "sl-01",
    target: "sl-07",
    relation: "prerequisite",
    label: "比例倍数与奇偶特性是和差倍比不列繁方程的先手筛网",
  },
  {
    source: "sl-01",
    target: "sl-14",
    relation: "synergy",
    label: "年龄问题是代入排除与奇偶特性发挥威力的最佳舞台",
  },
  {
    source: "sl-01",
    target: "sl-12",
    relation: "synergy",
    label: "同余余数问题首选数字整除特性与选项直接代入验证",
  },
  {
    source: "sl-02",
    target: "sl-03",
    relation: "synergy",
    label: "工程赋公倍数与经济赋百十同属核心特值赋值思维",
  },
  {
    source: "sl-02",
    target: "sl-04",
    relation: "synergy",
    label: "总量=效率×时间与路程=速度×时间底层三量比例完全同构",
  },
  {
    source: "sl-02",
    target: "sl-12",
    relation: "advanced",
    label: "牛吃草本质是“边干边长”的动态双效率工程问题",
  },
  {
    source: "sl-03",
    target: "sl-11",
    relation: "synergy",
    label: "分批不同折扣混合利润率可用十字交叉线段法秒算成本比",
  },
  {
    source: "sl-03",
    target: "sl-19",
    relation: "advanced",
    label: "经济利润降价调销最值与二次函数/均值不等式直接贯通",
  },
  // 行程与几何链路
  {
    source: "sl-04",
    target: "sl-16",
    relation: "advanced",
    label: "基础相遇追及延伸至流水行船相对速度与钟表5.5°追及",
  },
  {
    source: "sl-04",
    target: "sl-08",
    relation: "synergy",
    label: "直角拐弯行程、立体最短路径联动勾股定理与相似比例",
  },
  {
    source: "sl-04",
    target: "sl-07",
    relation: "prerequisite",
    label: "路程不变速时反比依赖比例统一与份数核心思维",
  },
  {
    source: "sl-08",
    target: "sl-19",
    relation: "advanced",
    label: "靠墙围矩形与周长定面积最大直接套用均值不等式极值",
  },
  // 排列组合与概率链路
  {
    source: "sl-05",
    target: "sl-06",
    relation: "prerequisite",
    label: "古典概型分子分母计数以排列组合分类分步为基础",
  },
  {
    source: "sl-05",
    target: "sl-15",
    relation: "advanced",
    label: "基础捆绑插空进阶到隔板法、圆桌环形排列与错位重排",
  },
  {
    source: "sl-06",
    target: "sl-15",
    relation: "synergy",
    label: "圆桌相邻概率与全错位概率联动环形排列与错位重排",
  },
  // 容斥与最值构造链路
  {
    source: "sl-09",
    target: "sl-10",
    relation: "synergy",
    label: "多集合反向构造最值与三集合容斥原理共用集合交并思维",
  },
  {
    source: "sl-07",
    target: "sl-09",
    relation: "prerequisite",
    label: "数列构造反向挤压后仍需整份数设元与线性求和求解",
  },
  // 溶液与十字交叉链路
  {
    source: "sl-11",
    target: "sl-13",
    relation: "synergy",
    label: "不等质量溶液混合直接套用十字交叉线段法求溶液比",
  },
  {
    source: "sl-02",
    target: "sl-13",
    relation: "synergy",
    label: "稀释蒸发赋溶质公倍数与工程赋总量公倍数异曲同工",
  },
  {
    source: "sl-07",
    target: "sl-11",
    relation: "contrast",
    label: "混合加权题用线段法替代和差倍比二元方程大幅提速",
  },
  // 周期、日期与趣味杂题链路
  {
    source: "sl-12",
    target: "sl-17",
    relation: "synergy",
    label: "周期相遇最小公倍数与星期日期7天循环余数一脉相承",
  },
  {
    source: "sl-14",
    target: "sl-17",
    relation: "synergy",
    label: "平方年份与出生日期推算共享平闰年日历常识锚点",
  },
  {
    source: "sl-12",
    target: "sl-18",
    relation: "synergy",
    label: "环形植树、方阵周期与牛吃草同属高频公式速杀包",
  },
  // 战略挑题总控
  {
    source: "sl-19",
    target: "sl-02",
    relation: "synergy",
    label: "工程双赋值位列考场10秒挑题第一梯队头号必吃题",
  },
  {
    source: "sl-19",
    target: "sl-10",
    relation: "synergy",
    label: "容斥原理套公式尾数法稳居考场第一梯队白送分阵营",
  },
  {
    source: "sl-19",
    target: "sl-09",
    relation: "synergy",
    label: "最不利与数列构造识别度极高，属10秒挑题优先收割对象",
  },
];
