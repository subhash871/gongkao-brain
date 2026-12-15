import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

export const ARM_PANDUAN_STARS: KnowledgeStar[] = [
  // ============================================================================
  // Tier 1：判断推理核心必考恒星（3颗 · 最靠星核）
  // ============================================================================
  {
    id: "pd-01",
    name: "图推5秒特征排查树(对称/部分/笔画/面)",
    shortName: "图推5秒特征树",
    arm: "panduan",
    module: "panduan",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.09,
    armTwist: 0.04,
    elevation: 0.12,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "图形推理",
      "特征图",
      "对称",
      "对称轴",
      "部分数",
      "一笔画",
      "奇点",
      "封闭面",
      "元素相同",
      "元素不同",
    ],
    linkedQuestionIds: ["xc-pd-01", "xc-pd-02"],
    tldr: "图推不是拼灵感，而是看图找症状、按“对称→面→一笔画→部分数”四大科室精准检索，5秒锁定规律。",
    plainGuide: {
      intuition:
        "急诊医生不会一上来把300项检查全做一遍，而是看症状直奔科室：发烧验血、骨折拍片。做图推也一样——看到规整等腰图形直奔对称轴，看到白色窟窿多直奔面数量，看到日字田字相交圆直奔一笔画，看到零散粗黑小块直奔部分数！",
      trigger5s:
        "拿到图推先花3秒看宏观长相：【组成完全相同→平移旋转翻转】【组成相似→遍历与加减同异】【组成凌乱不同→立按“对称→面→一笔画→部分/线/点”排序排查】！",
      steps: [
        "第一顺位·查对称性：图形规整、出现等腰三角形/箭头/平行四边形时，立刻画出每幅图对称轴，检查轴方向旋转、轴数量及轴与原图线面关系。",
        "第二顺位·查封闭面：白色封闭窟窿明显且图被分割成多块时，先数面总数，总数无规律再看最大/最小面形状与相同面个数。",
        "第三顺位·查一笔画：一旦扫到“日、田、五角星、奥迪相交圆、切圆、多端点出头线”，立刻数奇点（记住端点也是奇点），笔画数=奇点数÷2。",
        "第四顺位·查部分数与复合规律：出现生活化图标、粗黑体、离散小元素时数连成一片的独立部分；二选一纠结时立刻检查双规律复合（如对称+部分、面+一笔画）。",
      ],
      pitfalls: [
        "盲目从点线面角素硬数起：一上来先数几十个交点，一道题耗掉2分钟还没规律，结果人家考的是最简单的轴对称！",
        "只验证一级规律就抢选：国考省考极爱在两个符合一级规律的选项里埋二级细化坑，如两个选项都是竖直对称轴但部分数不同。",
        "超过45秒死磕不放：图推具有极强“盲点效应”，卡壳超45秒立刻标记跳过，回头扫一眼反而3秒破案。",
      ],
      memoryHook:
        "相同位置相似算，凌乱先画对称轴；窟窿数面看最大，日田交圆奇点求！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">图推 5 秒特征排查树（元素不同四大优先科室）</text>
  <rect x="12" y="28" width="79" height="84" rx="7" fill="#134e4a" fill-opacity="0.5" stroke="#2dd4bf" stroke-width="1.3"/>
  <text x="51" y="43" text-anchor="middle" font-size="9.5" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">① 对称性</text>
  <polygon points="51,51 36,76 66,76" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <line x1="51" y1="47" x2="51" y2="81" stroke="#fbbf24" stroke-dasharray="3 2" stroke-width="1.4"/>
  <text x="51" y="93" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">轴方向/数量</text>
  <text x="51" y="105" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">轴过点/过线</text>
  <rect x="98" y="28" width="79" height="84" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="137" y="43" text-anchor="middle" font-size="9.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 封闭面</text>
  <rect x="120" y="52" width="34" height="24" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <line x1="120" y1="64" x2="154" y2="64" stroke="#f8fafc" stroke-width="1.2"/>
  <line x1="137" y1="52" x2="137" y2="76" stroke="#f8fafc" stroke-width="1.2"/>
  <text x="137" y="93" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">面总数递增</text>
  <text x="137" y="105" text-anchor="middle" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">最大面/同形面</text>
  <rect x="184" y="28" width="79" height="84" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="223" y="43" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 一笔画</text>
  <circle cx="215" cy="64" r="11" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <circle cx="231" cy="64" r="11" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <text x="223" y="93" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">日/田/相交圆</text>
  <text x="223" y="105" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">奇点0或2(含端)</text>
  <rect x="270" y="28" width="78" height="84" rx="7" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="309" y="43" text-anchor="middle" font-size="9.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">④ 部分数</text>
  <circle cx="298" cy="62" r="6" fill="#c084fc"/>
  <rect x="309" y="56" width="12" height="12" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <circle cx="308" cy="75" r="3" fill="#2dd4bf"/>
  <text x="309" y="93" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">生活化/粗黑</text>
  <text x="309" y="105" text-anchor="middle" font-size="7.5" fill="#e9d5ff" font-family="system-ui, sans-serif">独立连片块数</text>
  <rect x="12" y="120" width="336" height="20" rx="5" fill="#0f172a" stroke="#14b8a6" stroke-width="0.9"/>
  <text x="180" y="133" text-anchor="middle" font-size="8.2" fill="#99f6e4" font-family="system-ui, sans-serif">铁律：相同查位置 · 相似查样式 · 凌乱按①②③④扫 · 二选一必查复合规律</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "图形推理系统精讲：特征图条件反射与高效排查顺序",
        platformNote: "B站公开课 · 图推实战天花板",
        url: bili("齐麟 图形推理 特征图"),
      },
      {
        teacher: "刘义恒",
        title: "图推100张高频母图速记：对称/面/笔画/部分全通关",
        platformNote: "B站公开课 · 特征图全景图谱",
        url: bili("刘义恒 图形推理 特征图"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测图形推理高频母图分类与国省考历年原题解析",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "图推5秒特征树速查笔记与二级细化错题复盘集",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-02",
    name: "论证削弱核心大招(拆桥/否定论点/另有他因)",
    shortName: "论证削弱核心",
    arm: "panduan",
    module: "panduan",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.16,
    armTwist: -0.06,
    elevation: -0.14,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "削弱",
      "质疑",
      "反驳",
      "拆桥",
      "否定论点",
      "另有他因",
      "论点",
      "论据",
      "无关项",
      "逻辑判断",
    ],
    linkedQuestionIds: ["xc-pd-03"],
    tldr: "削弱题先锁死“论点+论据”两块砖，论点论据话题一跳就狠狠“拆桥”，话题一致就“否定论点”或“另有他因”。",
    plainGuide: {
      intuition:
        "把论证想象成一座小桥：左岸是论据（走路多→睡得深），右岸是论点（走路多→防痴呆）。最狠的削弱不是在岸边挑小毛病，而是直接一斧子砍断连接两岸的木桥（睡得深根本防不了痴呆=拆桥），或者直接掀翻右岸房子（走路多反而不能防痴呆=否定论点）！",
      trigger5s:
        "看见设问“最能削弱/质疑上述观点”→ 先找“因此/可见/结论认为”后的【论点】和前面的【论据】，对比两句关键词：出现新概念立刻预判【拆桥】！",
      steps: [
        "第一步·精准抠论点：直奔“因此、由此推出、专家认为、研究表明”之后的完整主谓宾，别把背景铺垫当论点。",
        "第二步·比对论据与论点话题：如果论据讲 A→B、论点跳到 A→C（如步行→深睡→防痴呆），立刻找切断 B 与 C 联系的【拆桥项】，力度王者！",
        "第三步·话题一致看力度排序：否定论点（直接唱反调） > 因果倒置 > 拆桥 > 另有他因（同时存在别的原因导致结果） > 否定论据。",
        "第四步·秒排四大干扰项：主体偷换（说猫变说狗）、诉诸无知（目前尚未发现证据≠没有）、不明确选项（“可能/有些/部分”往往力度极弱）、偷换概念。",
      ],
      pitfalls: [
        "论点找错满盘皆输：题干有两拨人吵架（甲方说X、乙方反驳说Y），没看清问的是“削弱谁的观点”，直接反向做题。",
        "把“另有他因”当万能解：当选项中同时出现【拆桥/否定论点】和【另有他因】时，拆桥与否定论点直接击穿主链条，力度远大于另有他因！",
        "主观脑补加戏：看到一个生活里听着像坏话的选项就选，完全不管它和题干论点话题风马牛不相及。",
      ],
      memoryHook:
        "先找论点再比据，话题跳跃狠拆桥；直接唱反力度王，主体偷换全排掉！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">论证削弱火力阶梯：一刀拆桥 + 直接掀桌</text>
  <rect x="16" y="34" width="96" height="44" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="64" y="52" text-anchor="middle" font-size="9.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">论据 (A → B)</text>
  <text x="64" y="67" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">步行多→深度睡眠好</text>
  <line x1="114" y1="56" x2="236" y2="56" stroke="#2dd4bf" stroke-dasharray="4 3" stroke-width="1.8"/>
  <polygon points="234,51 234,61 244,56" fill="#2dd4bf"/>
  <line x1="164" y1="40" x2="188" y2="72" stroke="#f87171" stroke-width="2.4"/>
  <line x1="188" y1="40" x2="164" y2="72" stroke="#f87171" stroke-width="2.4"/>
  <rect x="136" y="76" width="80" height="20" rx="4" fill="#7f1d1d" fill-opacity="0.7" stroke="#f87171" stroke-width="1"/>
  <text x="176" y="89" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fecaca" font-family="system-ui, sans-serif">拆桥：B与C无关</text>
  <rect x="246" y="34" width="98" height="44" rx="7" fill="#134e4a" fill-opacity="0.55" stroke="#2dd4bf" stroke-width="1.3"/>
  <text x="295" y="52" text-anchor="middle" font-size="9.5" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">论点 (A → C)</text>
  <text x="295" y="67" text-anchor="middle" font-size="8" fill="#f8fafc" font-family="system-ui, sans-serif">步行多→防痴呆</text>
  <rect x="16" y="106" width="328" height="32" rx="6" fill="#0f172a" stroke="#334155" stroke-width="1"/>
  <text x="180" y="120" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">削弱力度：否定论点 / 拆桥 / 因果倒置  ＞  另有他因  ＞  否定论据</text>
  <text x="180" y="132" text-anchor="middle" font-size="7.8" fill="#94a3b8" font-family="system-ui, sans-serif">秒排雷区：主体偷换 · 概念跳跃 · 无关对比 · 不明确表述</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "逻辑判断核心课：削弱加强力度比较与拆桥模型",
        platformNote: "B站公开课 · 论证逻辑口碑神课",
        url: bili("花生十三 逻辑判断 削弱 拆桥"),
      },
      {
        teacher: "聂佳",
        title: "判断推理系统课：论证削弱四大模型与无关项排雷",
        platformNote: "B站公开课 · 清晰好上手体系课",
        url: bili("聂佳 判断推理 论证 削弱"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测逻辑判断历年削弱加强高频真题与拆桥题型归纳",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考削弱论证错题库与干扰项特征标注",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-03",
    name: "论证加强与前提假设搭桥术",
    shortName: "加强与前提搭桥",
    arm: "panduan",
    module: "panduan",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: 0.08,
    elevation: 0.18,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "加强",
      "支持",
      "前提",
      "假设",
      "搭桥",
      "必要条件",
      "没它不行",
      "排除他因",
      "补充论据",
      "论证",
    ],
    linkedQuestionIds: ["xc-pd-03"],
    tldr: "问“前提/假设”90%考搭桥和必要条件：缺口在哪就搭哪座桥，或者用“否定代入法”验一验没它结论是不是当场塌房。",
    plainGuide: {
      intuition:
        "朋友说：“老王每天吃西兰花，所以老王身体倍儿棒！”这话中间少了一块垫脚石——“吃西兰花能增强体质”。加强题里的【搭桥】就是把论据和论点断掉的跳板补上；【必要条件】就是把地基找出来：如果把选项取反，整个结论直接崩塌，那它就是铁打的前提！",
      trigger5s:
        "看见设问“最能支持/加强”或“必须基于以下哪项前提/假设”→ 立即扫描论据与论点有没有【概念跳跃】！有跳跃必选搭桥项，没跳跃就用【否定代入】锁必要条件！",
      steps: [
        "第一步·找跳跃建搭桥：把论据和论点相同的词划掉，剩下的两个“孤岛词”连成一句话（论据独有词→论点独有词），这就是秒杀搭桥项！",
        "第二步·无跳跃用否定代入：针对“前提/假设”题，把备选项取反（加“不/没有”）放回题干，如果原结论立刻不成立，就是【没它不行】的必要前提。",
        "第三步·普通加强排力度：搭桥（建立联系） > 必要条件 / 排除他因 / 对比实验支持 > 解释原理 > 举个别例子。",
        "第四步·防“加强变削弱/无关”：确认选项方向与论点完全同向，警惕只重复论据或仅仅“可能有关”的弱选项。",
      ],
      pitfalls: [
        "把“搭桥方向”搞反：论据是A，论点是B，正确搭桥应把A推向B（或建立A与B正向关联），切勿选成反向推导或仅谈A和C。",
        "前提题误选“举个例子”：举例子只是补充论据，即使没有这个例子原论证仍可成立，所以绝不是“必须基于的前提/假设”！",
        "没看清“除了哪项都能加强”的选非设问：考场走神看反设问，把最强搭桥项给选成答案。",
      ],
      memoryHook:
        "问前提先去同留异搭个桥，无跳跃取反代入验崩塌；搭桥强过举例子，方向同向别看差！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">加强与前提假设双核：去同留异搭桥 + 否定代入验基</text>
  <rect x="16" y="32" width="90" height="44" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="61" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">论据孤岛词</text>
  <text x="61" y="65" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc" font-family="system-ui, sans-serif">概念 B</text>
  <path d="M 108 54 Q 180 26 248 54" fill="none" stroke="#2dd4bf" stroke-width="2.2"/>
  <polygon points="245,48 254,55 243,58" fill="#2dd4bf"/>
  <rect x="128" y="45" width="104" height="24" rx="5" fill="#134e4a" stroke="#5eead4" stroke-width="1.2"/>
  <text x="180" y="60" text-anchor="middle" font-size="8.8" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">搭桥：B → C 必成立</text>
  <rect x="254" y="32" width="90" height="44" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="299" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">论点孤岛词</text>
  <text x="299" y="65" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc" font-family="system-ui, sans-serif">概念 C</text>
  <rect x="16" y="88" width="160" height="48" rx="6" fill="#0f172a" stroke="#2dd4bf" stroke-width="1"/>
  <text x="96" y="104" text-anchor="middle" font-size="8.8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">法宝一 · 去同留异搭桥</text>
  <text x="96" y="118" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">划掉论点论据相同主体</text>
  <text x="96" y="130" text-anchor="middle" font-size="7.8" fill="#99f6e4" font-family="system-ui, sans-serif">把剩下两词直接相连！</text>
  <rect x="184" y="88" width="160" height="48" rx="6" fill="#0f172a" stroke="#fbbf24" stroke-width="1"/>
  <text x="264" y="104" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">法宝二 · 否定代入(必要条件)</text>
  <text x="264" y="118" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">把选项加“不”放回题干</text>
  <text x="264" y="130" text-anchor="middle" font-size="7.8" fill="#fef08a" font-family="system-ui, sans-serif">结论当场塌房 = 必选前提！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "论证加强与前提假设专题：搭桥法与必要条件秒杀技巧",
        platformNote: "B站公开课 · 高分必备逻辑课",
        url: bili("花生十三 前提假设 搭桥"),
      },
      {
        teacher: "齐麟",
        title: "逻辑判断刷题精讲：前提假设与排除他因深度拆解",
        platformNote: "B站公开课 · 严谨推理实战",
        url: bili("齐麟 逻辑判断 前提 加强"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考前提假设搭桥与加强论证历年真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "判断推理加强削弱论证题型结构化思维导图",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 2：判断推理旋臂骨干亮星（5颗 · 内中环）
  // ============================================================================
  {
    id: "pd-04",
    name: "黑白块五维排查链(移动/叠加/部分/对称/连接)",
    shortName: "黑白块五维链",
    arm: "panduan",
    module: "panduan",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.29,
    armTwist: -0.14,
    elevation: 0.34,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "黑白块",
      "黑白球",
      "平移",
      "黑白运算",
      "部分数",
      "对称",
      "连接方式",
      "穿墙",
      "折返",
      "十六宫格",
    ],
    tldr: "遇到黑白块/黑白球先数黑块个数：个数相同看平移与对称，个数不同先查黑白运算、部分数、公共边与笔画！",
    plainGuide: {
      intuition:
        "黑白块就像考场里的“魔方格子”，出题人其实就那五板斧！先清点每幅图黑块数量，就像查案先点人数：人数没少，肯定在格子里散步（平移）或者排队照镜子（对称）；人数变了，要么是两张图叠在一起变色（黑白运算），要么是在考黑/白块各自连成几大片（部分数）！",
      trigger5s:
        "满屏九宫格/十六宫格黑白块或黑白球 → 3秒数完每幅图黑块个数！个数全等优先【平移/对称】；个数不等优先【黑白运算→部分数→黑块连接/一笔画】！",
      steps: [
        "第1维·平移（黑块数相同）：十六宫格优先看“内外圈分开转”（中间4格转一圈、外围12格转一圈），行/列平移注意【穿墙循环】和【撞墙折返】两条路线。",
        "第2维·黑白运算（黑块数不同，常见于两组图/九宫格）：直接套“黑+白=？、白+黑=？”，注意黑+白不一定等于白+黑，从选项差异格反推最快！",
        "第3维·对称性（整体规整、黑白都对称）：当平移半天走不通时，退后一步整体看黑块或白块是否构成轴对称、中心对称，以及对称轴旋转角度。",
        "第4~5维·部分数与连接方式：分别数黑块和白块连成几部分（常考白块部分数=1/2/3），或看相邻黑块是点连接、边连接，以及黑球是否能一笔画连串。",
      ],
      pitfalls: [
        "十六宫格死盯每一行平移：现在国省考十六宫格超70%考“内外圈回字形走位”，按行看容易直接看花眼。",
        "黑白运算把全部16个格子算完：考场只需对比四个选项最不同的2个角落格子，5秒就能出唯一答案！",
        "忘了数“白块”的部分数和对称性：只盯着黑块看，结果规律藏在白色空白区域分成几部分里。",
      ],
      memoryHook:
        "先数黑块定方向，相同平移内外圈；不同先试黑白算，对称部分加连边！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">黑白块/黑白球 · 五维条件反射排查链</text>
  <rect x="14" y="34" width="66" height="44" rx="6" fill="#134e4a" stroke="#2dd4bf" stroke-width="1.3"/>
  <text x="47" y="53" text-anchor="middle" font-size="9" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">数黑块数量</text>
  <text x="47" y="67" text-anchor="middle" font-size="7.8" fill="#99f6e4" font-family="system-ui, sans-serif">第1秒分叉</text>
  <line x1="80" y1="48" x2="108" y2="39" stroke="#2dd4bf" stroke-width="1.4"/>
  <polygon points="106,35 114,38 107,43" fill="#2dd4bf"/>
  <line x1="80" y1="64" x2="108" y2="85" stroke="#fbbf24" stroke-width="1.4"/>
  <polygon points="105,81 113,88 104,88" fill="#fbbf24"/>
  <rect x="116" y="26" width="230" height="32" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="126" y="40" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">数量相同 →</text>
  <text x="186" y="40" font-size="8.3" fill="#f8fafc" font-family="system-ui, sans-serif">① 平移(内外圈/穿墙/折返)</text>
  <text x="186" y="52" font-size="8" fill="#99f6e4" font-family="system-ui, sans-serif">② 黑/白整体轴对称与中心对称</text>
  <rect x="116" y="66" width="230" height="46" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.1"/>
  <text x="126" y="81" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">数量不同 →</text>
  <text x="186" y="81" font-size="8.3" fill="#f8fafc" font-family="system-ui, sans-serif">③ 黑白运算(先找选项差异格)</text>
  <text x="186" y="94" font-size="8.3" fill="#cbd5e1" font-family="system-ui, sans-serif">④ 黑块/白块部分数(极高频!)</text>
  <text x="186" y="107" font-size="8.3" fill="#cbd5e1" font-family="system-ui, sans-serif">⑤ 公共边/点线连接/黑球一笔画</text>
  <g transform="translate(18, 92)">
    <rect x="0" y="0" width="12" height="12" fill="#2dd4bf" stroke="#0f172a"/>
    <rect x="12" y="0" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="24" y="0" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="0" y="12" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="12" y="12" width="12" height="12" fill="#fbbf24" stroke="#0f172a"/>
    <rect x="24" y="12" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="0" y="24" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="12" y="24" width="12" height="12" fill="#1e293b" stroke="#334155"/>
    <rect x="24" y="24" width="12" height="12" fill="#2dd4bf" stroke="#0f172a"/>
  </g>
  <text x="230" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">考场提醒：白块部分数与十六宫格内外圈是近三年国省考最爱！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "图推专项攻坚：黑白块/黑白球最新考法大汇总",
        platformNote: "B站公开课 · 近五年真题全覆盖",
        url: bili("齐麟 黑白块 黑白球 图推"),
      },
      {
        teacher: "花生十三",
        title: "图形推理高频母题：黑白球部分数与对称速解",
        platformNote: "B站公开课 · 实战刷题思路",
        url: bili("花生十三 黑白块 图形推理"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考黑白块与黑白球专项分类真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "黑白块五维排查流程图与典型真题总结",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-05",
    name: "一笔画奇点法与日田变形特征",
    shortName: "一笔画奇点法",
    arm: "panduan",
    module: "panduan",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.35,
    armTwist: 0.16,
    elevation: -0.32,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "一笔画",
      "奇点",
      "笔画数",
      "日字",
      "田字",
      "多笔画",
      "端点",
      "五角星",
      "相交圆",
      "去框法",
    ],
    linkedQuestionIds: ["xc-pd-02"],
    tldr: "不用拿笔试画！数清引出奇数条线的“奇点”（千万别漏端点），笔画数直接等于奇点数除以2，0或2个奇点必是一笔画。",
    plainGuide: {
      intuition:
        "把线条当成马路，交点当成路口：如果一个路口连着偶数条路（2条、4条），小车有进必有出；只有连着奇数条路（1条、3条、5条）的路口，小车才必须在这里当起点或终点。一趟车最多1个起点1个终点，所以每2个奇点就需要1笔画！",
      trigger5s:
        "一眼扫到【“日”字变形、“田”字变形、五角星、圆相切/相交（奥迪标）、圆内接多边形、明显出头线段】→ 立即停止数点线面，3秒启动奇点数数！",
      steps: [
        "第一步·确认连通性：先看图形是不是连成一整块；如果是分开的两块独立图形，需要分别算各自笔画数再相加。",
        "第二步·秒杀去框法（提速神器）：一个图形里任何纯粹的封闭外框/纯圆圈，拿掉它不改变内部节点奇偶性，直接眼睛抹掉封闭圈，只数剩下T字口和端点！",
        "第三步·精准数奇点：只找引出1条线（自由端点）、3条线（T字口/Y字口）、5条线的点；十字路口引出4条线不是奇点！",
        "第四步·套公式算笔画：奇点数必为偶数（0,2,4,6…）。奇点数=0或2 → 1笔画；其他情况 → 笔画数 = 奇点数 ÷ 2。",
      ],
      pitfalls: [
        "漏数自由端点血案：一根伸出来的孤立线段末端，只连了1条线，1是奇数，绝对是奇点！这是考场丢分头号元凶。",
        "漏看图形不连通：两个完全分离的圆，虽然总奇点数是0，但它分成了2个独立连通块，所以是 1+1 = 2笔画，不是一笔画！",
        "数出奇数个奇点还在算：数学定理保证任意图形奇点总数必为偶数，数出3或5个说明你一定漏了一个或看错了一个！",
      ],
      memoryHook:
        "日田交圆五角星，先看连通再去框；端点也是奇点算，奇点除二笔画明！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">一笔画特征母图与奇点计数公式（笔画 = 奇点数 ÷ 2）</text>
  <rect x="14" y="28" width="102" height="78" rx="7" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="65" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">“日”字变形 = 1笔画</text>
  <rect x="44" y="50" width="42" height="36" fill="none" stroke="#f8fafc" stroke-width="1.6"/>
  <line x1="44" y1="68" x2="86" y2="68" stroke="#f8fafc" stroke-width="1.6"/>
  <circle cx="44" cy="68" r="3.5" fill="#fbbf24"/>
  <circle cx="86" cy="68" r="3.5" fill="#fbbf24"/>
  <text x="65" y="99" text-anchor="middle" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">2 个奇点 (T字口)</text>
  <rect x="128" y="28" width="104" height="78" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">“田”字变形 = 2笔画</text>
  <rect x="160" y="50" width="40" height="36" fill="none" stroke="#f8fafc" stroke-width="1.6"/>
  <line x1="160" y1="68" x2="200" y2="68" stroke="#f8fafc" stroke-width="1.5"/>
  <line x1="180" y1="50" x2="180" y2="86" stroke="#f8fafc" stroke-width="1.5"/>
  <circle cx="180" cy="50" r="3.2" fill="#f87171"/>
  <circle cx="180" cy="86" r="3.2" fill="#f87171"/>
  <circle cx="160" cy="68" r="3.2" fill="#f87171"/>
  <circle cx="200" cy="68" r="3.2" fill="#f87171"/>
  <text x="180" y="99" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">4 个奇点 (中十字=4线不算)</text>
  <rect x="244" y="28" width="102" height="78" rx="7" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="295" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">出头端点必计入!</text>
  <circle cx="295" cy="68" r="14" fill="none" stroke="#f8fafc" stroke-width="1.6"/>
  <line x1="270" y1="68" x2="320" y2="68" stroke="#f8fafc" stroke-width="1.6"/>
  <circle cx="270" cy="68" r="3.2" fill="#fbbf24"/>
  <circle cx="320" cy="68" r="3.2" fill="#fbbf24"/>
  <circle cx="281" cy="68" r="2.5" fill="#94a3b8"/>
  <circle cx="309" cy="68" r="2.5" fill="#94a3b8"/>
  <text x="295" y="99" text-anchor="middle" font-size="8" fill="#e9d5ff" font-family="system-ui, sans-serif">左右2端点=2奇点(1画)</text>
  <rect x="14" y="114" width="332" height="24" rx="5" fill="#0f172a" stroke="#14b8a6" stroke-width="0.9"/>
  <text x="180" y="129" text-anchor="middle" font-size="8.3" fill="#ccfbf1" font-family="system-ui, sans-serif">速算秘诀：先判断连通块数，再“去外框”数 T 字口与自由端点，奇点总数为偶！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "一笔画终极速算：去框法与复杂图形奇点秒判",
        platformNote: "B站公开课 · 考场提速绝技",
        url: bili("齐麟 一笔画 去框法 奇点"),
      },
      {
        teacher: "聂佳",
        title: "图形推理笔画数专题：日字田字特征图全解",
        platformNote: "B站公开课 · 基础到进阶全覆盖",
        url: bili("聂佳 一笔画 奇点 图形推理"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测一笔画与多笔画高频变形特征图真题集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "近年国考省考一笔画复合考点真题精析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-06",
    name: "对称轴方向数量与线面关系",
    shortName: "对称轴细化",
    arm: "panduan",
    module: "panduan",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.40,
    armTwist: -0.18,
    elevation: 0.42,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "对称",
      "轴对称",
      "中心对称",
      "对称轴方向",
      "对称轴数量",
      "过点过线",
      "轴与线重合",
      "经过面数",
      "旋转45度",
    ],
    linkedQuestionIds: ["xc-pd-01"],
    tldr: "国省考已不满足于只考“是不是对称”，必须把对称轴画出来，顺手连查“种类、方向、数量、轴与图形线点面关系”四重细化！",
    plainGuide: {
      intuition:
        "如果以前考对称只是问“这人长得周不周正”，现在考对称就是拿尺子量他中轴线歪了几度、有几条中轴线、中轴线到底踩着哪根骨头（重合原图线段）还是穿过几个房间（经过几个封闭面）！画出轴，一切细化立刻现原形。",
      trigger5s:
        "看到一串等腰元素、风车、S/Z/N型、平行四边形或规整拼接图 → 立刻手画对称轴，顺手扫完【种类→方向→数量→轴线点面关系】四件套！",
      steps: [
        "细化1·对称种类：区分仅轴对称、仅中心对称（旋转180°完全重合，如S/Z/N/平行四边形）、轴+中心双对称（如圆、矩形、双垂直轴图形）。",
        "细化2·轴方向与旋转：每幅图只有1条轴时，立刻看它是不是按每次顺/逆时针45°或90°有规律转动，或呈现横轴/竖轴交替。",
        "细化3·轴数量与复合：数出每幅图对称轴条数（1,2,3… 或全为2条），有时还会把轴数量和封闭面数量做相等或相减运算！",
        "细化4·轴与原图的关系（国考最爱）：看对称轴与原图线是【重合】还是【垂直】、穿过原图【顶点】还是【边】、穿过【几个封闭面】，以及两个拼在一起的图形各自对称轴是平行、相交还是垂直。",
      ],
      pitfalls: [
        "把“仅有1条对称轴”和“有多条对称轴”混为一谈：图形看着挺对称，没注意它其实是轴+中心对称（如正方形有4条轴，不是1条）。",
        "忘记把对称轴画全：遇到“多个独立小图形拼成大图”时，既要看整体对称，也要看每个小图形各自的对称轴夹角关系。",
        "忽略对称轴经过的面个数：当轴方向和数量都没规律时，最容易漏查“对称轴穿过3个面还是穿过2条线”。",
      ],
      memoryHook:
        "先辨轴心再画轴，方向旋转数条头；轴踩线点穿几面，两轴平行垂或交！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">国省考对称性四大高频细化图谱</text>
  <rect x="12" y="28" width="79" height="86" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="51" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">① 轴方向旋转</text>
  <circle cx="51" cy="68" r="18" fill="none" stroke="#334155" stroke-width="1"/>
  <line x1="51" y1="48" x2="51" y2="88" stroke="#fbbf24" stroke-dasharray="3 2" stroke-width="1.4"/>
  <line x1="37" y1="54" x2="65" y2="82" stroke="#5eead4" stroke-dasharray="3 2" stroke-width="1.4"/>
  <line x1="31" y1="68" x2="71" y2="68" stroke="#38bdf8" stroke-dasharray="3 2" stroke-width="1.4"/>
  <text x="51" y="103" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">顺/逆时针 45°/90°</text>
  <rect x="98" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="137" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 轴心双分类</text>
  <polygon points="122,78 134,54 152,54 140,78" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <circle cx="137" cy="66" r="2.6" fill="#fbbf24"/>
  <text x="137" y="95" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">Z/S/平行四边形</text>
  <text x="137" y="106" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">纯中心对称标志</text>
  <rect x="184" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="223" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">③ 轴过点/过线</text>
  <polygon points="223,50 206,79 240,79" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <line x1="223" y1="45" x2="223" y2="85" stroke="#fbbf24" stroke-dasharray="3 2" stroke-width="1.5"/>
  <circle cx="223" cy="50" r="2.8" fill="#f87171"/>
  <text x="223" y="96" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">过顶点 / 与线重合</text>
  <text x="223" y="107" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">经过几个封闭面</text>
  <rect x="270" y="28" width="78" height="86" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="309" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">④ 双图轴夹角</text>
  <polygon points="292,54 282,76 302,76" fill="none" stroke="#f8fafc" stroke-width="1.3"/>
  <line x1="292" y1="49" x2="292" y2="82" stroke="#2dd4bf" stroke-dasharray="2 2" stroke-width="1.3"/>
  <rect x="310" y="57" width="22" height="16" fill="none" stroke="#f8fafc" stroke-width="1.3"/>
  <line x1="306" y1="65" x2="336" y2="65" stroke="#c084fc" stroke-dasharray="2 2" stroke-width="1.3"/>
  <text x="309" y="96" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">两子图对称轴</text>
  <text x="309" y="107" text-anchor="middle" font-size="7.5" fill="#e9d5ff" font-family="system-ui, sans-serif">平行 / 垂直 / 45°</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">提分忠告：只要图形规整，把对称轴实实在在画在卷面上，80%细化一眼看破！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "图推对称性深度细化：近5年国考对称真题全拆解",
        platformNote: "B站公开课 · 国考必刷专题",
        url: bili("齐麟 图形推理 对称性 细化"),
      },
      {
        teacher: "刘义恒",
        title: "对称轴的六种变形考法：过点过线与分开看对称",
        platformNote: "B站公开课 · 专项秒杀课",
        url: bili("刘义恒 对称轴 细化 考法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考对称轴方向、数量与线面关系专题题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "图形推理对称性二级细化全清单笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-07",
    name: "翻译推理(肯前推肯后/否后推否前/德摩根)",
    shortName: "翻译推理公式",
    arm: "panduan",
    module: "panduan",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.45,
    armTwist: 0.2,
    elevation: -0.44,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "翻译推理",
      "如果那么",
      "只有才",
      "肯前推肯后",
      "否后推否前",
      "逆否等价",
      "德摩根",
      "除非否则",
      "且和或",
      "充分必要",
    ],
    tldr: "翻译推理就是行测里的“纯代码送分题”：先按口诀把汉字转成 A→B 箭头，再严守“肯前必肯后、否后必否前、且或取反互变”。",
    plainGuide: {
      intuition:
        "翻译推理千万别靠语文语感硬读！它就像程序里的 if 语句：“如果下雨(A)，那么地面湿(B)”写成 A→B。看到下雨肯定湿（肯前推肯后），看到地面没湿肯定没下雨（否后推否前）；但地面湿了不一定下雨，可能是洒水车路过（肯后推不出）！",
      trigger5s:
        "题干密布“如果…就、只有…才、除非…否则不、必须、不可或缺”且设问“由此可以推出”→ 立刻停掉语文直觉，动笔写成箭头链条！",
      steps: [
        "第一步·三句翻译铁律：【前推后】：如果…那么、只要…就、所有…都、若…则；【后推前】：只有…才、不…不、…是…的前提/基础/必要条件；【除非否则】：谁在“除非”后谁当必要，快捷公式“否一推一”（除非A否则B = ¬B→A）。",
        "第二步·严守逆否等价：A→B 等价于 ¬B→¬A（肯前必肯后，否后必否前）；凡是【否前】和【肯后】一律推不出确定结论！",
        "第三步·牢记德摩根与或关系：¬(A且B) = ¬A或¬B；¬(A或B) = ¬A且¬B（括弧外加负号，且变或、或变且）；在“A或B”为真时，否定其中一个必能肯定另一个（¬A→B）。",
        "第四步·串链条与二难推理：把 A→B、B→C 串成 A→B→C；遇到 A→B 且 ¬A→B 时，不管A真假，结论B恒成立（归谬/二难）！",
      ],
      pitfalls: [
        "“除非A，否则B”方向翻车：记住万能口诀【去除非、去否则，剩下的否一个推另一个】，即 ¬A→B 或 ¬B→A，绝不再背晕。",
        "把“A是B的必要条件”写成A→B：大错！谁是必要条件，箭头就指向谁！所以“A是B的必要条件”必须写成 B→A（谁必不可少，谁在箭头后）。",
        "误把“可能”当“必然”或忽略“有的”：记住“有的A是B”可以互换为“有的B是A”，但不能推出“有的A不是B”！",
      ],
      memoryHook:
        "如果前推后，只有后推前；肯前推肯后，否后推否前；去负且变或，谁必要谁在后！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">翻译推理核心代码表：箭头翻译 + 逆否等价 + 德摩根</text>
  <rect x="14" y="28" width="160" height="52" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="9" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">① 汉字转箭头</text>
  <text x="24" y="57" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">如果/只要 A 就 B  ⇒  A → B</text>
  <text x="24" y="71" font-size="8.2" fill="#fde68a" font-family="system-ui, sans-serif">只有 A 才 B (必要) ⇒  B → A</text>
  <rect x="184" y="28" width="162" height="52" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="265" y="42" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 逆否四判 (已知 A → B)</text>
  <text x="194" y="57" font-size="8.2" fill="#4ade80" font-family="system-ui, sans-serif">✓ 肯前推肯后 (A→B)  否后推否前 (¬B→¬A)</text>
  <text x="194" y="71" font-size="8.2" fill="#f87171" font-family="system-ui, sans-serif">✗ 否前 (¬A→?)   肯后 (B→?) 均推不出</text>
  <rect x="14" y="88" width="160" height="48" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="103" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 德摩根律 (取反互变)</text>
  <text x="94" y="117" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">¬(A 且 B) = ¬A 或 ¬B</text>
  <text x="94" y="129" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">¬(A 或 B) = ¬A 且 ¬B</text>
  <rect x="184" y="88" width="162" height="48" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="265" y="103" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">④ 除非否则 &amp; 或关系</text>
  <text x="265" y="117" text-anchor="middle" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">除非 A 否则 B  ⇔  ¬A → B</text>
  <text x="265" y="129" text-anchor="middle" font-size="8.2" fill="#fde68a" font-family="system-ui, sans-serif">A 或 B 为真：否一必推一 (¬A → B)</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "翻译推理零失误全攻略：箭头串链与除非否则速杀",
        platformNote: "B站公开课 · 零基础1小时通关",
        url: bili("花生十三 翻译推理 除非否则"),
      },
      {
        teacher: "聂佳",
        title: "逻辑判断翻译推理：逆否命题与德摩根律精讲",
        platformNote: "B站公开课 · 保姆级公式带练",
        url: bili("聂佳 翻译推理 德摩根"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测翻译推理公式表与国省考历年逻辑母题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "翻译推理关联词速查表与易错点复盘清单",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-08",
    name: "类比推理逻辑语义二级辨析",
    shortName: "类比二级辨析",
    arm: "panduan",
    module: "panduan",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.49,
    armTwist: -0.21,
    elevation: 0.50,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "类比推理",
      "二级辨析",
      "种属关系",
      "组成关系",
      "交叉关系",
      "并列关系",
      "矛盾反对",
      "语义关系",
      "语法结构",
      "动宾关系",
    ],
    linkedQuestionIds: ["xc-pd-05"],
    tldr: "类比推理字越少坑越深！第一层定清大关系（种属/组成/并列/对应），两个都像立刻切入“感情色彩、主体一致、程度轻重、动宾结构”二级辨析。",
    plainGuide: {
      intuition:
        "类比推理就像相亲配对：一级关系先看是不是同一物种（比如都是“动作：对象：结果”），如果两个候选人都满足一级条件，千万别凭感觉瞎蒙，马上比“二级基因”——对象是好物还是坏物？词性是不是动宾？是矛盾非黑即白还是反对还有第三者？",
      trigger5s:
        "看到“A：B”或“A：B：C”先横着找逻辑关系；一旦发现2个以上选项都满足一级关系，立刻竖着对比二级细化（词性/感情色彩/物理化学/必然或然）！",
      steps: [
        "第一步·横向锁定四大一级关系：①语义（近反义、比喻象征）；②外延（全同、并列矛盾/反对、种属“A是B”、组成“A是B的一部分”、交叉“有的A是B”）；③内涵对应（功能、材料、因果、方式目的）；④语法（主谓、动宾、偏正）。",
        "第二步·区分最爱混的“种属 vs 组成”：直接用“是”造句！苹果是水果（种属），轮胎不能说“是”汽车，只能说是汽车的一部分（组成）。",
        "第三步·启动五大高频二级辨析：①感情色彩（褒贬中性）；②程度轻重/词性；③主体一致（动作是不是同一人发出，如“疏浚河道→河道畅通”vs“治疗疾病→病人痊愈”）；④物理变化 vs 化学变化 / 天然 vs 人工；⑤必然属性 vs 或然属性。",
        "第四步·巧用“纵向对比”兜底：横向实在拉不开差距时，竖着看题干第一个词和选项第一个词是不是同一范畴（如都是古代官职/都是动词）。",
      ],
      pitfalls: [
        "种属和组成傻傻分不清：看到“北京：中国”和“苹果：水果”觉得都是包含关系，直接掉进出题人经典陷阱！",
        "成语拆分没看清结构：四字成语既考整体近反义，也极爱考内部结构（前2字与后2字并列、因果、目的、偏正，如“刻舟求剑”是方式目的，“南辕北辙”是并列）。",
        "三词类比偷换结果承受者：如 xc-pd-05“疏浚：河道：畅通”中畅通的是河道本身，而“治疗：疾病：痊愈”中痊愈的是病人不是疾病，必须抓对象一致！",
      ],
      memoryHook:
        "横看大类竖看齐，是字种属部分组；二选一别凭语感，褒贬主体词性数！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">类比推理两层筛网：一级逻辑定框架 → 二级辨析锁唯一</text>
  <rect x="14" y="28" width="152" height="96" rx="7" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="90" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">一级筛网 · 四大关系</text>
  <text x="24" y="59" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">• 外延：全同/矛盾反对/交叉</text>
  <text x="24" y="73" font-size="8.2" fill="#fde68a" font-family="system-ui, sans-serif">• 种属(A是B) vs 组成(部分)</text>
  <text x="24" y="87" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">• 语义：近反义/象征/成语拆</text>
  <text x="24" y="101" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">• 语法：主谓/动宾/偏正结构</text>
  <text x="24" y="115" font-size="8" fill="#99f6e4" font-family="system-ui, sans-serif">• 对应：功能/因果/材料/目的</text>
  <line x1="168" y1="76" x2="188" y2="76" stroke="#fbbf24" stroke-width="1.8"/>
  <polygon points="186,71 186,81 194,76" fill="#fbbf24"/>
  <rect x="196" y="28" width="150" height="96" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="271" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">二级筛网 · 破二选一</text>
  <text x="206" y="59" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">① 感情色彩 (褒/贬/中性)</text>
  <text x="206" y="73" font-size="8.2" fill="#5eead4" font-family="system-ui, sans-serif">② 主体/对象一致 (极易错)</text>
  <text x="206" y="87" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">③ 物理变化 vs 化学变化</text>
  <text x="206" y="101" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">④ 必然属性 vs 或然属性</text>
  <text x="206" y="115" font-size="8.2" fill="#f8fafc" font-family="system-ui, sans-serif">⑤ 命名方式 / 词性 / 纵向</text>
  <text x="180" y="139" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">示例：疏浚:河道:畅通 → 加固:堤坝:稳固（对象一致，排除“治疗:疾病:痊愈”）</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "聂佳",
        title: "类比推理高分突破：二级辨析核心维度与高频坑位",
        platformNote: "B站公开课 · 二选一破局神课",
        url: bili("聂佳 类比推理 二级辨析"),
      },
      {
        teacher: "花生十三",
        title: "类比推理刷题精讲：外延关系与成语拆分技巧",
        platformNote: "B站公开课 · 实战高正确率心法",
        url: bili("花生十三 类比推理 二级辨析"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测类比推理语义逻辑与二级辨析历年真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考类比推理高错题集与二级辨析速查表",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ============================================================================
  // Tier 3：判断推理细分专题行星体（6颗 · 中外环）
  // ============================================================================
  {
    id: "pd-09",
    name: "空间重构六面体(相对面/公共边/画边法)",
    shortName: "空间重构六面体",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.55,
    armTwist: 0.24,
    elevation: -0.58,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "空间重构",
      "六面体",
      "折纸盒",
      "相对面",
      "公共边",
      "公共点",
      "画边法",
      "箭头法",
      "Z字形",
      "立体图形",
    ],
    tldr: "空间想象力差照样全对！牢记三大纯机械手法：先用“一字/Z字”杀相对面，再靠“垂直边贴合+画边法”零想象验证公共边。",
    plainGuide: {
      intuition:
        "折纸盒千万别在脑子里硬掰着折，越想越晕！把展开图当成一张平面地图：相对的两个面就像地球南北极，站在立体盒前绝对不能同时看见；相邻面的旋转方向就像时钟顺时针1-2-3-4走一圈，只要顺序对了，根本不用脑补立体形状！",
      trigger5s:
        "看到六面体展开图折纸盒（外表面/内表面先看清！）→ 3秒画出三组相对面先排1~2个选项，剩下立刻用【垂直公共边】或【唯一面画边法】10秒定生死！",
      steps: [
        "第一刀·相对面秒排除（必考）：在展开图中，同行/同列【相隔一个面】或构成【Z字形两端】的两个面必为相对面。立体图里相对面“只能且必须出现一个”，同时出现直接枪毙！",
        "第二刀·公共边与公共点：展开图中构成直角的两条邻边，折起来必定粘成同一条公共边；4个面排成一排时，最左最右两头边也是同一条边；三个面围成的拐角交点就是公共点，核对从公共点引出的线条数。",
        "第三刀·画边法（万能终极技）：找一个非中心对称、长得最独特的面当基准面，从它的唯一顶点出发，按【顺时针】把四条边标成 1、2、3、4；再回到展开图里同样从该顶点顺时针标 1、2、3、4，比对每条边紧挨着哪个面！",
        "第四刀·审清内外表面：务必看清题干问的是“折成的外表面”还是“哪项不能折成”，选是/选非千万别看反！",
      ],
      pitfalls: [
        "把“箭头法”用在不对称面外的对称面上：如果所选面上下左右完全一样（比如纯正方形或全对称圆），画箭头会分不清方向，必须找有唯一特征顶点的面画边！",
        "移面时忘了旋转90°：将展开图某面绕90°夹角转过来贴合时，面上的斜线/小黑角也必须同步跟着转90°！",
        "忽略相同面：当展开图里有两个一模一样的空白面或斜线面时，切忌只拿其中一个去否决选项，两个都要验证。",
      ],
      memoryHook:
        "一字Z字杀相对，直角贴合公共边；找个怪面顺时针，画边一二三四验！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">六面体零想象三板斧：相对面排除 + 直角公共边 + 顺时针画边法</text>
  <g transform="translate(22, 34)">
    <rect x="26" y="0" width="26" height="26" fill="#134e4a" stroke="#2dd4bf" stroke-width="1.3"/>
    <text x="39" y="16" text-anchor="middle" font-size="9" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">A</text>
    <rect x="0" y="26" width="26" height="26" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
    <text x="13" y="42" text-anchor="middle" font-size="9" fill="#e2e8f0" font-family="system-ui, sans-serif">B</text>
    <rect x="26" y="26" width="26" height="26" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
    <text x="39" y="42" text-anchor="middle" font-size="9" fill="#e2e8f0" font-family="system-ui, sans-serif">C</text>
    <rect x="52" y="26" width="26" height="26" fill="#1e293b" stroke="#fbbf24" stroke-width="1.3"/>
    <text x="65" y="42" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">D</text>
    <rect x="26" y="52" width="26" height="26" fill="#134e4a" stroke="#2dd4bf" stroke-width="1.3"/>
    <text x="39" y="68" text-anchor="middle" font-size="9" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">A'</text>
    <rect x="52" y="52" width="26" height="26" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/>
    <text x="65" y="68" text-anchor="middle" font-size="9" fill="#e2e8f0" font-family="system-ui, sans-serif">E</text>
    <path d="M 52 20 Q 60 12 65 25" fill="none" stroke="#f87171" stroke-width="1.5"/>
    <text x="39" y="94" text-anchor="middle" font-size="7.8" fill="#5eead4" font-family="system-ui, sans-serif">A与A'隔一格=相对面</text>
    <text x="39" y="105" text-anchor="middle" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">直角红弧=同一公共边</text>
  </g>
  <rect x="128" y="32" width="100" height="92" rx="7" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="178" y="46" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">顺时针画边法</text>
  <rect x="155" y="56" width="46" height="46" fill="#0f172a" stroke="#2dd4bf" stroke-width="1.4"/>
  <polygon points="155,56 178,56 155,79" fill="#fbbf24" fill-opacity="0.7"/>
  <circle cx="155" cy="56" r="3" fill="#f87171"/>
  <text x="178" y="53" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">1</text>
  <text x="206" y="81" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">2</text>
  <text x="178" y="112" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">3</text>
  <text x="148" y="81" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">4</text>
  <text x="178" y="121" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">唯一起点绕圈比邻面</text>
  <rect x="238" y="32" width="108" height="92" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="292" y="47" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">立体核验口诀</text>
  <polygon points="292,55 316,67 292,79 268,67" fill="#134e4a" stroke="#2dd4bf" stroke-width="1.2"/>
  <polygon points="268,67 292,79 292,102 268,90" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
  <polygon points="316,67 292,79 292,102 316,90" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <circle cx="292" cy="79" r="3" fill="#f87171"/>
  <text x="292" y="116" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">红点=三面公共点</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "六面体空间重构零想象通关：画边法与移面全解",
        platformNote: "B站公开课 · 空间弱项救星",
        url: bili("齐麟 六面体 画边法 空间重构"),
      },
      {
        teacher: "花生十三",
        title: "折纸盒快速秒杀：相对面、公共点与时针法",
        platformNote: "B站公开课 · 考场20秒解题术",
        url: bili("花生十三 六面体 空间重构"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考六面体展开图与折纸盒高频真题汇总",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "六面体相对面、公共边与画边法图文笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-10",
    name: "面数量与最大面最小面细化",
    shortName: "面数量细化",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.60,
    armTwist: -0.25,
    elevation: 0.62,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "面数量",
      "封闭区间",
      "最大面",
      "最小面",
      "相同面",
      "三角形面",
      "面形状",
      "外框相似",
      "封闭面",
    ],
    linkedQuestionIds: ["xc-pd-02"],
    tldr: "数完白窟窿总数发现没规律或选不出唯一项？别急着换考点，立刻看“最大/最小面的形状与对称、相同面个数、三角形面数”！",
    plainGuide: {
      intuition:
        "以前考封闭面就像查一栋楼有几个房间（3间、4间、5间），现在题目升级了：每栋楼都是5个房间，但命题人专门考“最大那间客厅是三角形还是矩形？最大房间跟整栋楼外观是不是长得相似？一模一样的双胞胎房间有几间？”",
      trigger5s:
        "图形被分割出明显封闭白窟窿，数总数得到常量（如全是5个面）或选出2个相同面数的选项 → 立刻触发【面形状→最大/最小面→相同面→复合规律】！",
      steps: [
        "第一级·面总数：数纯白色封闭区域个数（注意黑色实心块不算面！），看是否呈等差数列（2,3,4,5,6）或恒定值。",
        "第二级·最大面与最小面（最火细化）：一眼锁定面积明显最大或最小的那个面，查它的【形状（三角/四边）】【对称性（轴对称/中心对称）】【是否与最外框形状相似】！",
        "第三级·相同面与特定形状面：数每幅图里有几个“完全一样形状”的双胞胎面，或者单独数每幅图里有多少个三角形面（如全由三角形构成或三角形个数递增）。",
        "第四级·面与外框/线/点运算：若面数本身无规律但图形外框规整，查【面数量 = 外框边数】或【面数量 - 直线数 = 常数】。",
      ],
      pitfalls: [
        "把黑色实心区域当成面数进去：封闭面一定是“白色封闭空白区域”，纯黑块既不算面也不算开口！",
        "漏看“最大面与外框相似”：比如外框是个五边形，里面的最大面恰好也是个五边形，这种特征极其明显，不往这想就会白白丢分。",
        "忘记面数+一笔画复合：如 xc-pd-02，面数量全为5个时，有两个选项也是5个面，此时别忘联动检查一笔画或对称性。",
      ],
      memoryHook:
        "黑块不算白算面，总数不灵看细化；最大最小形与框，同形双胞三角查！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">封闭面四大进阶细化（面总数卡壳时的必查清单）</text>
  <rect x="14" y="30" width="104" height="84" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="66" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">① 最大面 = 外框形</text>
  <polygon points="66,52 44,92 88,92" fill="none" stroke="#f8fafc" stroke-width="1.5"/>
  <polygon points="66,64 52,88 80,88" fill="#2dd4bf" fill-opacity="0.35" stroke="#5eead4" stroke-width="1.2"/>
  <line x1="66" y1="52" x2="66" y2="64" stroke="#f8fafc" stroke-width="1.2"/>
  <text x="66" y="106" text-anchor="middle" font-size="7.5" fill="#ccfbf1" font-family="system-ui, sans-serif">外框三角 · 最大面亦三角</text>
  <rect x="128" y="30" width="104" height="84" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="180" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 相同形状面数</text>
  <rect x="150" y="54" width="60" height="36" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <line x1="170" y1="54" x2="170" y2="90" stroke="#f8fafc" stroke-width="1.3"/>
  <line x1="190" y1="54" x2="190" y2="90" stroke="#f8fafc" stroke-width="1.3"/>
  <rect x="151" y="55" width="18" height="34" fill="#fbbf24" fill-opacity="0.28"/>
  <rect x="171" y="55" width="18" height="34" fill="#fbbf24" fill-opacity="0.28"/>
  <rect x="191" y="55" width="18" height="34" fill="#fbbf24" fill-opacity="0.28"/>
  <text x="180" y="106" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">双胞胎同形面 = 3个</text>
  <rect x="242" y="30" width="104" height="84" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="294" y="45" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">③ 面数与边数运算</text>
  <polygon points="294,52 314,66 306,89 282,89 274,66" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
  <line x1="294" y1="52" x2="294" y2="89" stroke="#f8fafc" stroke-width="1.2"/>
  <line x1="274" y1="66" x2="314" y2="66" stroke="#f8fafc" stroke-width="1.2"/>
  <line x1="294" y1="66" x2="306" y2="89" stroke="#f8fafc" stroke-width="1.2"/>
  <text x="294" y="106" text-anchor="middle" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">5边形外框 = 5个面</text>
  <text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">排雷提醒：黑色实心区域不算面！仅统计纯白色封闭区间及其形状特征</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "刘义恒",
        title: "图推面数量细化全攻略：最大面最小面与相同面考法",
        platformNote: "B站公开课 · 国省考高分专题",
        url: bili("刘义恒 面数量 最大面 最小面"),
      },
      {
        teacher: "齐麟",
        title: "图形推理数量类精讲：面与外框关系高频真题",
        platformNote: "B站公开课 · 规律提炼极清晰",
        url: bili("齐麟 图形推理 面数量 细化"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测图推封闭面及最大最小面细化真题专项",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考图推面细化新题型汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-11",
    name: "点线角素与曲直交点切点",
    shortName: "点线角素细化",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.65,
    armTwist: 0.28,
    elevation: -0.66,
    magnitude: 3,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "曲直交点",
      "框内交点",
      "框上交点",
      "切点",
      "直角数",
      "直线数",
      "曲线数",
      "元素种类",
      "元素换算",
      "平行线",
    ],
    tldr: "点线角素早已不做无脑总数！看到大圆配直线立刻查“曲直交点+框内交点”，看到电话卡/十字修正图立刻数“直角数”，看到两三种小图标立刻查“元素换算”！",
    plainGuide: {
      intuition:
        "数量类里的点线角素就像厨房里的精细调料，绝不是乱撒一通：每道菜都有专属暗号——每个图都有圆圈穿直线就是喊你数【曲直交点】或【圆内交点】，满屏横平竖直小直角就是喊你数【直角】，每种图就两样小符号变来变去就是小学天平【元素换算】！",
      trigger5s:
        "对称/面/一笔画都走不通时看特征暗号：【圆+直线→曲直交点/框内交点/切点】【规整横竖缺口→直角数】【多种独立小图标→种类/个数/元素换算】！",
      steps: [
        "点细化·三巨头：出现明显封闭外框（尤其圆形外框）且内部穿插线条时，分别数【曲直交点】、【框内交点】、【框上交点】以及【切点】。",
        "线细化·曲直分开与平行线：线条凌乱时分开数直线数与曲线数（看差值或和值）；出现梯形、平行四边形或工字形时，查每幅图有几组【平行线】。",
        "角细化·专盯直角：一般考角85%只考【直角数】（如1,2,3,4,5递增），典型特征图是电话卡/直角三角形/十字架/矩形缺一角。",
        "素细化·种类个数与元素换算：先数元素种类和总个数，都不成规律且只有2种小图标时，立套等差换算公式【图1 + 图3 = 2 × 图2】求出 1个★ = 几个▲！",
      ],
      pitfalls: [
        "算曲直交点把“直直交点”误算进去：曲直交点只算曲线和直线相碰的点，相切点也算曲直交点，纯直线相交不算！",
        "忘记“图1+图3=2×图2”换算公式：两类小元素个数跳来跳去，死凑加减凑不出来，套一次等差公式10秒解出换算比。",
        "一上来就把直角、锐角、钝角全数一遍：考场时间宝贵，数角优先数直角，9成考题只数直角！",
      ],
      memoryHook:
        "圆穿直线曲直点，框内框上分开检；横竖缺口数直角，两素换算二倍中！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">点 · 线 · 角 · 素四大特征暗号速查板</text>
  <rect x="12" y="28" width="79" height="86" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="51" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">点 · 曲直/框内</text>
  <circle cx="51" cy="68" r="16" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
  <line x1="29" y1="68" x2="73" y2="68" stroke="#f8fafc" stroke-width="1.4"/>
  <line x1="51" y1="48" x2="51" y2="88" stroke="#f8fafc" stroke-width="1.4"/>
  <circle cx="35" cy="68" r="2.8" fill="#fbbf24"/>
  <circle cx="67" cy="68" r="2.8" fill="#fbbf24"/>
  <circle cx="51" cy="68" r="2.8" fill="#f87171"/>
  <text x="51" y="99" text-anchor="middle" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">黄=曲直 红=框内</text>
  <text x="51" y="109" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">含切点必查</text>
  <rect x="98" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="137" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">线 · 曲直/平行</text>
  <line x1="116" y1="56" x2="158" y2="56" stroke="#2dd4bf" stroke-width="1.6"/>
  <line x1="116" y1="68" x2="158" y2="68" stroke="#2dd4bf" stroke-width="1.6"/>
  <path d="M 118 82 Q 137 72 156 82" fill="none" stroke="#fbbf24" stroke-width="1.6"/>
  <text x="137" y="99" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">直/曲线分开数</text>
  <text x="137" y="109" text-anchor="middle" font-size="7.3" fill="#7dd3fc" font-family="system-ui, sans-serif">平行线组数</text>
  <rect x="184" y="28" width="79" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="223" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">角 · 专盯直角</text>
  <polyline points="208,54 208,82 238,82" fill="none" stroke="#f8fafc" stroke-width="1.8"/>
  <polyline points="208,74 216,74 216,82" fill="none" stroke="#fbbf24" stroke-width="1.3"/>
  <text x="223" y="99" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">十字/电话卡特征</text>
  <text x="223" y="109" text-anchor="middle" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">直角 1→2→3→4</text>
  <rect x="270" y="28" width="78" height="86" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="309" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">素 · 元素换算</text>
  <circle cx="294" cy="64" r="6" fill="#c084fc"/>
  <text x="309" y="68" text-anchor="middle" font-size="10" fill="#f8fafc" font-family="system-ui, sans-serif">=</text>
  <polygon points="322,58 316,70 328,70" fill="#2dd4bf"/>
  <polygon points="334,58 328,70 340,70" fill="#2dd4bf"/>
  <text x="309" y="96" text-anchor="middle" font-size="7.5" fill="#e9d5ff" font-family="system-ui, sans-serif">图1+图3 = 2×图2</text>
  <text x="309" y="109" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">两类图标求等差</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">口诀：没有特征不硬数，看见圆框查曲直，看见直角卡数90°！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "图推点线角素细化考法：曲直交点与元素换算秒解",
        platformNote: "B站公开课 · 高阶细节拉分",
        url: bili("齐麟 曲直交点 元素换算 图推"),
      },
      {
        teacher: "刘义恒",
        title: "图形推理数量类难点攻坚：框内交点、直角与平行线",
        platformNote: "B站公开课 · 真题母图全覆盖",
        url: bili("刘义恒 曲直交点 框内交点 直角"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测图推点线角素细分考点与元素换算真题集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "点线角素特征图触发对照表与错题复盘",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-12",
    name: "功能元素标记点箭头指示",
    shortName: "功能元素标记",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.69,
    armTwist: -0.29,
    elevation: 0.70,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "功能元素",
      "小黑点",
      "小白圈",
      "箭头",
      "标记点",
      "标记线",
      "标记角",
      "标记面",
      "相交区域",
      "分组分类",
    ],
    tldr: "每幅图都配一两个一模一样的小黑点/小白圈/小箭头？它们根本不是凑数，而是“激光笔”，专门指示它落在哪个点、线、角、面或相交区域！",
    plainGuide: {
      intuition:
        "黑点、白圈、小箭头就像老师讲PPT时手里的红色激光笔！只要每幅图里都有这些格格不入的小点或箭头，别把它们当普通图案去数总数，顺着激光笔照过去看：它点在了锐角还是直角？点在了最长边还是最短边？点在了两个图形的重叠相交面，还是独自站在非相交面？",
      trigger5s:
        "六幅图分类题或顺推题里，每幅图都自带1~2个突兀的小黑点/小圆圈/小箭头/小三角 → 立刻启动【标记位置五连查：点、线、角、面、连线关系】！",
      steps: [
        "查单个点/圈标记位置：①标记【交点】（曲直交点还是直直交点）；②标记【线】（直线/曲线、最长边/最短边）；③标记【角】（锐角/直角/钝角、最大角/最小角）；④标记【面】（最大面/最小面、相交区域/非相交区域、面积大小）。",
        "查两个相同小点的“连线关系”：若每幅图有2个黑点，把两点连成一条虚拟线段！看连线是否穿过图形公共边、连线与原图对称轴是平行还是垂直、两点在同一个面还是隔着线。",
        "查两个不同元素的相对关系（如1黑点+1白圈）：看黑点在大面还是小面、黑点在曲边还是直边、两元素位置是否互换。",
        "查小箭头指示方向：看箭头指向的是锐角/直角、对称轴方向、开口方向，还是指向直线/曲线，以及两个箭头之间是平行、垂直还是相向。",
      ],
      pitfalls: [
        "把2个小黑点漏做“虚拟连线”：两个点分别看好像都在空白处毫无规律，一连线立刻发现①③⑤连线与对称轴垂直、②④⑥连线与对称轴平行！",
        "忽略图形本身有相交区域：看到两个几何图形相交且带黑点，优先看黑点是否在【相交面】内部，这是分组分类题的绝对常客。",
        "把箭头方向看反：只盯着箭头尾巴所在位置，忘了看箭头尖端“指向”的角或边。",
      ],
      memoryHook:
        "黑点箭头激光笔，专照点线角与面；一点查框和相交，两点快把虚线连！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">功能元素“激光笔”三大高频标记模型</text>
  <rect x="14" y="28" width="104" height="86" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">① 标记角/边/相交</text>
  <rect x="34" y="54" width="36" height="28" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <circle cx="72" cy="70" r="15" fill="none" stroke="#38bdf8" stroke-width="1.4"/>
  <circle cx="63" cy="69" r="3.5" fill="#fbbf24"/>
  <text x="66" y="100" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">黑点落入相交区</text>
  <text x="66" y="110" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">或标锐角/最长边</text>
  <rect x="128" y="28" width="104" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">② 两点连线关系</text>
  <rect x="152" y="52" width="56" height="36" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <line x1="180" y1="48" x2="180" y2="92" stroke="#38bdf8" stroke-dasharray="3 2" stroke-width="1.2"/>
  <circle cx="164" cy="70" r="3.5" fill="#fbbf24"/>
  <circle cx="196" cy="70" r="3.5" fill="#fbbf24"/>
  <line x1="164" y1="70" x2="196" y2="70" stroke="#f87171" stroke-dasharray="2 2" stroke-width="1.4"/>
  <text x="180" y="100" text-anchor="middle" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">红虚连线 ⊥ 对称轴</text>
  <text x="180" y="110" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">或两点同面/跨面</text>
  <rect x="242" y="28" width="104" height="86" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 小箭头指向</text>
  <polygon points="294,52 272,86 316,86" fill="none" stroke="#f8fafc" stroke-width="1.4"/>
  <line x1="294" y1="80" x2="294" y2="62" stroke="#2dd4bf" stroke-width="1.8"/>
  <polygon points="290,64 298,64 294,56" fill="#2dd4bf"/>
  <text x="294" y="100" text-anchor="middle" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">指向最小角/直线</text>
  <text x="294" y="110" text-anchor="middle" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">双箭头平行/垂直</text>
  <text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">分组分类高频考点：小黑点/白圈/箭头出现，直接当标记工具看，绝不数笔画！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "聂佳",
        title: "图形推理功能元素专题：黑点标记与两点连线真题精讲",
        platformNote: "B站公开课 · 分类题送分技巧",
        url: bili("聂佳 功能元素 小黑点 图形推理"),
      },
      {
        teacher: "齐麟",
        title: "图推分组分类速解：功能点线角面与相交区标记",
        platformNote: "B站公开课 · 高频考点秒杀",
        url: bili("齐麟 功能元素 图形推理"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考功能元素标记点与箭头指示分类真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "图形推理分组分类功能元素高频母题汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-13",
    name: "定义判断(主体/客体/方式/目的拆解)",
    shortName: "定义拆解排雷",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.73,
    armTwist: 0.30,
    elevation: -0.72,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "定义判断",
      "主体",
      "客体",
      "方式",
      "目的",
      "多定义",
      "关键要件",
      "属于",
      "不属于",
      "拆词法",
    ],
    tldr: "定义判断绝不是背专业百科！把长定义当成“安检闸机”，拆出主体、客体、方式、目的四个硬要件，拿选项逐个过安检，不合格立刻出局！",
    plainGuide: {
      intuition:
        "哪怕题目给你一个完全没听过的生僻学术名词（比如“防御性行政”“巴纳姆效应”），千万别发怵！定义判断就像超市核销优惠券：满足“主体=行政机关”“动机=规避问责”“行为=过度留痕”三条硬条件就能核销，缺一条哪怕听着再合理也直接作废！",
      trigger5s:
        "先看清问法是【属于】还是【不属于】！遇到长段定义立刻切词划出【谁(主体) + 对谁(客体) + 通过什么(方式) + 为了什么(目的/结果)】四大零件！",
      steps: [
        "第一步·看设问与拆词：多定义题先只看设问要求的那一个定义，别白费时间全读；同时看被定义词本身字面拆词（如“防御性行政”=“行政机关”+“自我防御”），3秒抓准核心意思！",
        "第二步·抓四大硬要件：用笔或目光锁定【主体】（政府/企业/个人）、【客体】（作用对象）、【方式】（“通过/利用/采取…”）、【目的与结果】（“为了/以…为目标/导致…”），以及“并非…而是…”转折后的真正核心！",
        "第三步·列举补充信息秒杀：定义末尾出现“包括…/例如…/如…”时，往往直接对应正确答案的具体场景，千万别跳过！",
        "第四步·选项同构比较（择优法）：如果4个选项看起来都不太完美，立刻把3个明显特征高度一致的归为一类，剩下那个“异类”往往就是选非题或难题的正确答案！",
      ],
      pitfalls: [
        "看反“属于”和“不属于”：定义判断10道题里常有3~4道选非题，一眼扫漏一个“不”字直接白丢分。",
        "用生活常识替代题干定义：即使生活里觉得某做法挺对，只要违背了题干给出的某一个硬性限定条件（如主体要求是“行政机关”而选项是“民营企业”），必须果断排除！",
        "被多定义里的无关定义绕晕：遇到A、B、C三个并列定义，如果只问“属于B的是”，直接先看B定义，只有二选一时再拿A、C当对照排除。",
      ],
      memoryHook:
        "先看选是或选非，主客方式目的拆；拆词抓核看列举，同构排除择优来！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">定义判断四道安检闸机：要件逐一过筛 + 拆词同构择优</text>
  <rect x="14" y="32" width="76" height="58" rx="6" fill="#134e4a" fill-opacity="0.5" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="52" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">闸机1 · 主体</text>
  <text x="52" y="64" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">谁发出的行为?</text>
  <text x="52" y="78" text-anchor="middle" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">政府/企业/个人</text>
  <polygon points="92,57 92,65 98,61" fill="#2dd4bf"/>
  <rect x="100" y="32" width="76" height="58" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="138" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">闸机2 · 客体</text>
  <text x="138" y="64" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">作用在谁身上?</text>
  <text x="138" y="78" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">人群/标的/范围</text>
  <polygon points="178,57 178,65 184,61" fill="#38bdf8"/>
  <rect x="186" y="32" width="76" height="58" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="224" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">闸机3 · 方式</text>
  <text x="224" y="64" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">通过/利用/采取</text>
  <text x="224" y="78" text-anchor="middle" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">手段/条件限定</text>
  <polygon points="264,57 264,65 270,61" fill="#fbbf24"/>
  <rect x="272" y="32" width="76" height="58" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="310" y="48" text-anchor="middle" font-size="9" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">闸机4 · 目的</text>
  <text x="310" y="64" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">为了/导致/并非</text>
  <text x="310" y="78" text-anchor="middle" font-size="7.4" fill="#e9d5ff" font-family="system-ui, sans-serif">核心动机结果</text>
  <rect x="14" y="102" width="334" height="34" rx="6" fill="#0f172a" stroke="#14b8a6" stroke-width="1"/>
  <text x="181" y="116" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">提速绝招：① 定义词字面拆解  ② 紧盯“并非…而是…”与“例如”  ③ 三同选一异</text>
  <text x="181" y="129" text-anchor="middle" font-size="7.8" fill="#94a3b8" font-family="system-ui, sans-serif">高危警示：落笔前最后1秒务必复核题干问的是“属于”还是“不属于”！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "定义判断提速与高正确率秘籍：拆词法与同构选项法",
        platformNote: "B站公开课 · 告别读完就忘",
        url: bili("花生十三 定义判断 拆词法"),
      },
      {
        teacher: "聂佳",
        title: "判断推理定义判断：关键要件精准提取与多定义秒杀",
        platformNote: "B站公开课 · 实战母题拆解",
        url: bili("聂佳 定义判断 关键要件"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考定义判断高频法学/管理/心理学真题库",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "定义判断要件拆解 SOP 与多定义对比技巧笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-14",
    name: "真假推理矛盾与反对关系",
    shortName: "真假推理破局",
    arm: "panduan",
    module: "panduan",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.77,
    armTwist: -0.31,
    elevation: 0.76,
    magnitude: 3,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "真假推理",
      "矛盾关系",
      "反对关系",
      "只有一句为真",
      "只有一句为假",
      "两真两假",
      "所有都是",
      "有的不是",
      "一真一假",
      "绕开矛盾看其余",
    ],
    tldr: "遇到几个人互相甩锅“只有一句真/假”，10秒三步收工：先抓必有一真一假的矛盾对，再绕开它定其余话的真假，最后把结论代回去秒破案！",
    plainGuide: {
      intuition:
        "四个嫌疑人里只有一个说真话：甲说“是丙干的”，丙说“不是我干的”。这俩人针锋相对（矛盾关系），唯一的真话肯定藏在他俩之间！那剩下的乙和丁岂不是100%全在撒谎？顺着他俩的反话一推，真凶瞬间水落石出！",
      trigger5s:
        "题干给出3~4个人的陈述并限定“其中只有一人说真话/只有一人说假话/两真两假” → 立刻扫描【6组标准矛盾关系】或【2组反对关系】！",
      steps: [
        "第一步·找矛盾（必有一真一假）：背牢6组标准矛盾——①某个是 vs 某个不是；②所有都是 vs 有的不是；③所有都不是 vs 有的是；④A→B vs A且¬B；⑤A且B vs ¬A或¬B；⑥A或B vs ¬A且¬B。",
        "第二步·看其余定真假：若题干“只有一真”，矛盾里占了唯一真话，则【其余全假】；若“只有一假”，矛盾里占了唯一假话，则【其余全真】。",
        "第三步·没矛盾找反对（两“有的”必有一真，两“所有”必有一假）：①看到“所有都是”和“所有都不是”→【必有一假】，若只有一假则其余全真；②看到“有的是”和“有的不是”→【必有一真】，若只有一真则其余全假。",
        "第四步·代回判断与“两真两假”：由其余真假推出确定事实后，带回矛盾/反对中验明谁真谁假；遇到“两真两假”常由1组矛盾（占1真1假）+ 剩下两句推出关系（若A→B，则一真一假必为A假B真）秒杀！",
      ],
      pitfalls: [
        "误把“所有都是”和“所有都不是”当矛盾关系：大坑！它们可以同时为假（比如一半是、一半不是），它们是【必有一假】的上反对关系，不是一真一假的矛盾！",
        "把“A→B”的矛盾错写成“A→¬B”：大错特错！“如果考上就请你吃饭”的唯一打脸方式是“考上了(A)但没请吃饭(¬B)”，即【A且¬B】！",
        "忘了“某个是”能推出“有的是”：在反对关系里，若确认“张三是党员”为真，则“有的同学是党员”也一定为真。",
      ],
      memoryHook:
        "一找矛盾二看余，一真余假一假真；两有必真两所假，箭头矛盾前且非后！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">真假推理黄金破案引擎：找矛盾/反对 → 绕开看其余 → 代回锁真凶</text>
  <rect x="14" y="28" width="166" height="82" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="97" y="42" text-anchor="middle" font-size="8.8" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">矛盾关系 (必一真一假)</text>
  <text x="22" y="57" font-size="8" fill="#f8fafc" font-family="system-ui, sans-serif">• 所有都是  ↔  有的不是</text>
  <text x="22" y="70" font-size="8" fill="#f8fafc" font-family="system-ui, sans-serif">• 所有不是  ↔  有的是</text>
  <text x="22" y="83" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">• A → B     ↔  A 且 ¬B (高频坑!)</text>
  <text x="22" y="96" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">• A 且 B    ↔  ¬A 或 ¬B</text>
  <rect x="190" y="28" width="156" height="82" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="268" y="42" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">反对关系 (无矛盾时启动)</text>
  <rect x="198" y="49" width="140" height="24" rx="4" fill="#0f172a" stroke="#f87171" stroke-width="0.9"/>
  <text x="268" y="64" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">两所有(全是/全非) → 必有一假</text>
  <rect x="198" y="79" width="140" height="24" rx="4" fill="#0f172a" stroke="#4ade80" stroke-width="0.9"/>
  <text x="268" y="94" text-anchor="middle" font-size="8" fill="#86efac" font-family="system-ui, sans-serif">两有的(有是/有非) → 必有一真</text>
  <rect x="14" y="116" width="332" height="24" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1"/>
  <text x="180" y="131" text-anchor="middle" font-size="8.3" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">三步口诀：找到一对锁真假 → 其余全假(一真)/全真(一假) → 推真事回代验身！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "聂佳",
        title: "真假推理满分攻略：矛盾关系、反对关系与两真两假",
        platformNote: "B站公开课 · 逻辑入门送分课",
        url: bili("聂佳 真假推理 矛盾 反对"),
      },
      {
        teacher: "花生十三",
        title: "逻辑判断真假推理：快速找矛盾与包容关系秒杀",
        platformNote: "B站公开课 · 实战提速技巧",
        url: bili("花生十三 真假推理 矛盾关系"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测真假推理矛盾反对与两真两假经典真题集",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "真假推理六组矛盾与两组反对速查口诀卡",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 4：判断推理外环边疆细节微星（5颗 · 外环）
  // ============================================================================
  {
    id: "pd-15",
    name: "组合排列代入排除与最大信息法",
    shortName: "组合排列破题",
    arm: "panduan",
    module: "panduan",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.82,
    armTwist: 0.34,
    elevation: -0.80,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "组合排列",
      "分析推理",
      "代入排除",
      "最大信息",
      "确定信息",
      "假设法",
      "一拖五",
      "列表法",
      "匹配题",
    ],
    tldr: "别拿组合排列当数独硬算！选项把所有人的去向都配齐了就直接“读一句排一轮”代入排除；选项不全才找“确定信息+最大信息”切入！",
    plainGuide: {
      intuition:
        "组合排列就像把四把钥匙配四把锁：如果四个选项已经把配对方案都摆你面前了，直接拿题干条件当试金石，读一句淘汰一批选项，15秒就能收摊！只有选项不给全套答案（尤其是国考地市级一拖五）时，才挑题干里出现次数最多的那个“大嘴巴信息”做突破口画表推！",
      trigger5s:
        "看到人名+职业/城市/时间/名次配对题 → 第1秒先盯选项！【选项信息充分(每人全配齐)→直接代入排除】【选项信息不充分→确定信息/最大信息+列表】！",
      steps: [
        "第一技·排除法秒杀（题干全真+选项全配）：根本不用自己推！读题干第一句条件，扫四个选项划掉违背的；读第二句再划掉一批，通常3句内剩唯一选项。",
        "第二技·确定信息与最大信息切入：选项只问某一个人时，先找“确定事实”（如甲是医生），没确定事实就找题干里被反复点名次数最多的【最大信息】（比如“甲”出现3次）作为画表起点。",
        "第三技·代入法破“半真半假/每人猜对一半”：看到每人说两句话“一对一错”，或者只问“可能为真”的复杂题，直接把选项代回题干检验，只要与“一对一错”冲突立排。",
        "第四技·国考“一拖五”草稿复用：做材料分析推理一拖五时，第一题画出的基础排布限制表千万别划乱，后面4道附加条件题全部复用同一张底图！",
      ],
      pitfalls: [
        "选项全配齐还埋头自己画半页表格：本来排除法15秒搞定的送分题，硬算耗掉2分钟。",
        "漏看题干隐藏条件：如“每人只去一个城市、每个城市至少一人、甲乙年龄不同”等隐藏约束，漏读一条就会推出多组解。",
        "做一拖五把第2题的临时附加条件带进第3题：每道小题的“如果甲去北京”仅限本题生效，切忌污染共用底图！",
      ],
      memoryHook:
        "选项充分读句排，信息不全抓最大；半真半假直代入，一拖五共用干净表！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">组合排列极速分流：先看选项决定打法，拒绝盲目硬算</text>
  <rect x="14" y="34" width="76" height="50" rx="6" fill="#134e4a" stroke="#2dd4bf" stroke-width="1.3"/>
  <text x="52" y="54" text-anchor="middle" font-size="9" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">先盯选项</text>
  <text x="52" y="70" text-anchor="middle" font-size="7.6" fill="#99f6e4" font-family="system-ui, sans-serif">信息是否充分?</text>
  <line x1="90" y1="49" x2="118" y2="39" stroke="#2dd4bf" stroke-width="1.4"/>
  <polygon points="116,35 124,38 117,43" fill="#2dd4bf"/>
  <line x1="90" y1="69" x2="118" y2="85" stroke="#fbbf24" stroke-width="1.4"/>
  <polygon points="116,81 124,88 115,89" fill="#fbbf24"/>
  <rect x="126" y="26" width="220" height="36" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="136" y="41" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">选项全配齐 → 读一句排一轮 (15秒秒杀)</text>
  <text x="136" y="54" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">逐句拿题干条件淘汰选项 · 绝不自己从头推</text>
  <rect x="126" y="68" width="220" height="46" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.1"/>
  <text x="136" y="83" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">选项不充分 → 确定信息 / 最大信息切入</text>
  <text x="136" y="96" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">• 出现次数最多主体画表 · 大小排序画不等号</text>
  <text x="136" y="108" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">• 问“半真半假/可能”直接代入选项验证</text>
  <text x="180" y="135" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">国考一拖五秘诀：底图画干净不污染，小题附加条件单独打草稿！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "组合排列与国考一拖五实战拆解：排除与最大信息法",
        platformNote: "B站公开课 · 地市级必刷提分",
        url: bili("花生十三 组合排列 一拖五"),
      },
      {
        teacher: "齐麟",
        title: "分析推理高频题型精讲：代入排除与假设法提速",
        platformNote: "B站公开课 · 逻辑清晰极易懂",
        url: bili("齐麟 组合排列 分析推理"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考地市级组合排列一拖五与省考匹配真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "行测分析推理高频难题拆解与解题路径图",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-16",
    name: "因果倒置与对比实验削弱",
    shortName: "因果倒置削弱",
    arm: "panduan",
    module: "panduan",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: -0.35,
    elevation: 0.84,
    magnitude: 2,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "因果倒置",
      "对比实验",
      "实验组",
      "对照组",
      "初始条件",
      "相关性",
      "因果论证",
      "另有他因",
      "没A也有B",
      "有A没有B",
    ],
    tldr: "论点是“A导致B”时，削弱天花板是【因果倒置】（其实是B导致A！）；遇到科研对比实验，直戳两组“实验前就不一样”或“实验过程混入干扰变量”！",
    plainGuide: {
      intuition:
        "有人统计发现“家里书架越多，孩子成绩越好”，得出结论“买书架能提高成绩”。最绝的打脸是什么？不是说“智商也能影响成绩”（另有他因），而是直接拍案指出：“是因为爱读书成绩好的家庭，才去买更多书架！”——这就是削弱界核武器【因果倒置】！",
      trigger5s:
        "题干先给“A与B同时伴随发生”的数据调查或两组对照实验，再下因果结论“A引起B” → 立刻优先扫视【因果倒置(B引起A)】和【实验两组初始条件不一致】！",
      steps: [
        "核武器①·因果倒置：题干说“A导致B”，选项直指“实际上是B导致了A”，把原因和结果彻底反转，削弱力度稳压另有他因！",
        "核武器②·拆穿伪对比实验：看到“给实验组吃X、对照组不吃X，结果实验组指标高”，专找指出【实验前两组体质/基线本来就不同】或【实验期间存在未控制变量】的选项。",
        "核武器③·有A无B / 无A有B：题干断言“因为采取了措施A，所以产生了结果B”，找一个“没采取A的地方同样出现了B”或“采取了A却压根没出现B”的反例。",
        "核武器④·加强对应反向用：若题目改为“加强对比实验结论”，则选【排除他因】（两组初始条件完全一致/无其他干扰变量）或【无A无B】做补充对照！",
      ],
      pitfalls: [
        "把“相关性”当成“因果性”：调查数据只证明A和B同时出现，并不证明谁引起谁；选项若指出“同时还有第三个隐藏因素C同时引起A和B”（同因异果）同样强力削弱！",
        "因果倒置和另有他因同时出现时犹豫不决：记住铁律——因果倒置直接否定了原因果方向，力度大于“除了A还有D也能导致B”的另有他因！",
        "对比实验漏看样本量或样本代表性：若实验仅抽查了极特殊小众群体却推广到全体人群，指出“样本无代表性”同样构成有效削弱。",
      ],
      memoryHook:
        "伴随推因果，先找因果倒置杀；对比做实验，专挑初始条件差！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">因果论证与对比实验 · 精准打击靶点图</text>
  <rect x="14" y="30" width="160" height="86" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="94" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">模型1 · 因果倒置 (力度王)</text>
  <rect x="26" y="54" width="42" height="20" rx="4" fill="#1e293b" stroke="#38bdf8"/>
  <text x="47" y="67" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="system-ui, sans-serif">原因 A</text>
  <line x1="70" y1="61" x2="112" y2="61" stroke="#94a3b8" stroke-dasharray="3 2" stroke-width="1.2"/>
  <polygon points="110,58 110,64 116,61" fill="#94a3b8"/>
  <rect x="118" y="54" width="44" height="20" rx="4" fill="#1e293b" stroke="#fbbf24"/>
  <text x="140" y="67" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="system-ui, sans-serif">结果 B</text>
  <line x1="116" y1="86" x2="72" y2="86" stroke="#f87171" stroke-width="2"/>
  <polygon points="75,82 75,90 67,86" fill="#f87171"/>
  <text x="94" y="104" text-anchor="middle" font-size="8" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">真凶：其实是 B 导致 A!</text>
  <rect x="186" y="30" width="160" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="266" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">模型2 · 对比实验拆台</text>
  <rect x="196" y="54" width="64" height="22" rx="4" fill="#0f172a" stroke="#2dd4bf"/>
  <text x="228" y="68" text-anchor="middle" font-size="8" fill="#99f6e4" font-family="system-ui, sans-serif">实验组 (有A)</text>
  <rect x="272" y="54" width="64" height="22" rx="4" fill="#0f172a" stroke="#94a3b8"/>
  <text x="304" y="68" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">对照组 (无A)</text>
  <text x="266" y="92" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">削弱：实验前基线就不一致</text>
  <text x="266" y="106" text-anchor="middle" font-size="8" fill="#4ade80" font-family="system-ui, sans-serif">加强：两组初始条件完全相同</text>
  <text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">削弱排序：因果倒置 ＞ 另有他因 / 初始条件不同 ＞ 仅质疑样本略小</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "因果论证精讲：因果倒置、对比实验与他因削弱",
        platformNote: "B站公开课 · 论证高阶突破",
        url: bili("花生十三 因果倒置 对比实验 削弱"),
      },
      {
        teacher: "齐麟",
        title: "逻辑判断因果模型：科研实验题高频拆台套路",
        platformNote: "B站公开课 · 国考科普文专攻",
        url: bili("齐麟 对比实验 因果论证"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考省考因果倒置与科研对比实验论证真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "逻辑判断因果论证模型及力度比较速查笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-17",
    name: "三视图截面图与立体拼合",
    shortName: "三视图与截面",
    arm: "panduan",
    module: "panduan",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.90,
    armTwist: 0.35,
    elevation: -0.84,
    magnitude: 2,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "三视图",
      "截面图",
      "立体拼合",
      "主视图",
      "俯视图",
      "左视图",
      "凹凸",
      "斜切",
      "圆锥截面",
      "正方体截面",
    ],
    tldr: "立体图形不拼纯脑补！三视图牢记“平视无透视+实线外露虚线遮”；截面图背死“正方体、圆柱、圆锥切法禁区”；立体拼合先按“凹凸互补+方块总数”秒排！",
    plainGuide: {
      intuition:
        "三视图就是把立体积木压扁在玻璃板上拍照：看不见的背面棱不画实线，有落差阶梯才画线；截面图就是拿一把笔直的大菜刀一刀切下去，记住这把刀绝不能拐弯——只要刀是直的，切在平面上必出直线，切到曲面才出弧线！",
      trigger5s:
        "见到【三视图→盯外轮廓与可见实线】【截面图→秒判菜刀能否一刀切出该几何形状】【立体拼合→先数小方块总数+盯最大块凹凸卡槽】！",
      steps: [
        "三视图铁律：①正视图看长高、俯视图看长宽、左视图看宽高；②原图有遮挡/内部空洞在标准平视里不乱画实线，只画从该方向能直接看到的轮廓和高度落差线；③弧面平视变矩形，不要画成拱形！",
        "截面图必背禁区：①正方体一刀能切出三角(非钝角/非直角)、矩形、梯形、五边形、六边形，但【绝不能切出直角/钝角三角形、七边形】；②圆柱能切出圆、椭圆、矩形、拱形，【绝不能切出梯形或三角形】；③圆锥能切出圆、椭圆、等腰三角形、抛物线弓形，【绝不能切出矩形或梯形】。",
        "截面图三校验：切面是平面，因此截面交线经过几个面就有几条边；经过一组平行面，两条交线必平行！",
        "立体拼合三步走：①先数缺口需要多少个小正方体，方块总数不对直接排；②找体积最大或形状最怪的零件先卡进底座（优先考虑旋转但不翻转）；③利用【分层切片法】逐层核对每层缺口形状。",
      ],
      pitfalls: [
        "三视图误用透视近大远小思维：工程三视图是绝对平行正投影，后面和前面一样宽，绝没有画画里的近大远小！",
        "截面图忘了“平行面切出平行线”：正方体上下底面平行，如果菜刀同时切过上下底面，截面上下两条边必须平行，不平行直接判错！",
        "立体拼合允许旋转却误做镜像翻转：真实积木在三维空间里只能上下左右转动，绝不能像镜子一样把手套左手变右手！",
      ],
      memoryHook:
        "三视平看无透视，菜刀直切平行面；柱无三角锥无矩，拼合先数方块分层填！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">空间三姐妹：常见几何体截面禁区与立体拼合速判</text>
  <rect x="14" y="28" width="104" height="86" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#99f6e4" font-family="system-ui, sans-serif">正方体截面</text>
  <rect x="44" y="52" width="36" height="32" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
  <polygon points="52,52 80,62 68,84 44,74" fill="#2dd4bf" fill-opacity="0.35" stroke="#5eead4" stroke-width="1.4"/>
  <text x="66" y="98" text-anchor="middle" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">✓ 锐角△/矩/梯/五/六</text>
  <text x="66" y="109" text-anchor="middle" font-size="7.5" fill="#f87171" font-family="system-ui, sans-serif">✗ 直角/钝角△ · 七边</text>
  <rect x="128" y="28" width="104" height="86" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">圆柱 &amp; 圆锥截面</text>
  <ellipse cx="158" cy="58" rx="14" ry="5" fill="none" stroke="#f8fafc" stroke-width="1.2"/>
  <line x1="144" y1="58" x2="144" y2="82" stroke="#f8fafc" stroke-width="1.2"/>
  <line x1="172" y1="58" x2="172" y2="82" stroke="#f8fafc" stroke-width="1.2"/>
  <ellipse cx="158" cy="82" rx="14" ry="5" fill="none" stroke="#f8fafc" stroke-width="1.2"/>
  <polygon points="204,53 190,84 218,84" fill="none" stroke="#fbbf24" stroke-width="1.3"/>
  <text x="180" y="98" text-anchor="middle" font-size="7.5" fill="#f87171" font-family="system-ui, sans-serif">圆柱 ✗ 三角/梯形</text>
  <text x="180" y="109" text-anchor="middle" font-size="7.5" fill="#f87171" font-family="system-ui, sans-serif">圆锥 ✗ 矩形/梯形</text>
  <rect x="242" y="28" width="104" height="86" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">立体拼合分层法</text>
  <rect x="268" y="54" width="16" height="16" fill="#38bdf8" fill-opacity="0.4" stroke="#7dd3fc"/>
  <rect x="284" y="54" width="16" height="16" fill="#38bdf8" fill-opacity="0.4" stroke="#7dd3fc"/>
  <rect x="284" y="70" width="16" height="16" fill="#fbbf24" fill-opacity="0.4" stroke="#fde68a"/>
  <rect x="300" y="70" width="16" height="16" fill="#fbbf24" fill-opacity="0.4" stroke="#fde68a"/>
  <text x="294" y="98" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">① 数总块数直接排</text>
  <text x="294" y="109" text-anchor="middle" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">② 可旋转 · 禁镜像</text>
  <text x="180" y="136" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">战略提醒：考场遇到复杂立体拼合若超45秒无头绪，果断先过，稳拿性价比！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "齐麟",
        title: "截面图、三视图与立体拼合保姆级精讲（含秒杀口诀）",
        platformNote: "B站公开课 · 国考立体必刷",
        url: bili("齐麟 截面图 三视图 立体拼合"),
      },
      {
        teacher: "刘义恒",
        title: "空间类难题通关：截面切法禁区与分层立体拼合",
        platformNote: "B站公开课 · 空间思维速成",
        url: bili("刘义恒 截面图 立体拼合"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "国考近六年三视图、截面图与立体拼合专项真题",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "空间图形截面与拼合常见误区图文图谱",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "pd-18",
    name: "类比常识对应与造句子法",
    shortName: "类比常识造句",
    arm: "panduan",
    module: "panduan",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.94,
    armTwist: -0.36,
    elevation: 0.88,
    magnitude: 1,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "类比推理",
      "对应关系",
      "造句子",
      "功能对应",
      "材料对应",
      "时间顺承",
      "地点场所",
      "常识对应",
      "主体一致",
      "主要功能",
    ],
    tldr: "遇到三个词甚至填空式类比摸不着逻辑时，把词组穿成一句最简主谓宾短句（“A用B在C做D”），保持语序和主被动一致，直接秒出对应项！",
    plainGuide: {
      intuition:
        "对应关系包罗万象（材料、功能、地点、人物作品、时间顺序、因果），死背几十种细分标签太累。最好的通用胶水就是【造最简短句】：比如“医生：手术刀：手术室”造句“医生在手术室用手术刀工作”，把选项按完全相同的语序塞进句子，读着顺且合逻辑的就是答案！",
      trigger5s:
        "三词类比（A：B：C）或填空类比（A对于___相当于___对于B）且不属明显种属/并列 → 3秒启动【最简造句+常考对应二级校验】！",
      steps: [
        "第一步·造最短、最本质句子：少加多余修饰词，尽量用“用、做、导致、在…发生、由…制成”把词串起来，保持词序完全不动。",
        "第二步·填空式类比“逐项代入检验”：千万别凭脑补猜横线，把 A/B/C/D 四个选项直接填进括号里，左右两边用同一句式核对逻辑是否完全对称！",
        "第三步·扫雷五大高频对应二级坑：①【功能】主要功能 vs 次要功能（白醋主功能是调味，除垢是次要功能）；②【材料】物理加工 vs 化学变化（木头→桌子是物理，粮食→酒是化学）；③【时间顺承】同一主体 vs 不同主体（买票→乘车同主体）；④【因果】必然因果 vs 或然因果。",
        "第四步·日常积累常识型类比：重点记高频跨界词——古今同义（鸿雁:书信）、典故人物（破釜沉舟:项羽）、作品作者、诗句与节气/地点对应。",
      ],
      pitfalls: [
        "填空式类比左右语序颠倒：左边是“工具：职业”，右边填成“职业：工具”，看着关系一样其实顺序完全反了！",
        "造句太长太随意：自己强行加了一堆背景故事把毫不相干的词圆通了，结果选错——造句越短越贴本质越准确。",
        "忽视“配套使用”与“原料成品”区分：如“羽毛球：羽毛球拍”是配套使用，而“羽毛：羽毛球”才是原材料与成品。",
      ],
      memoryHook:
        "词序不动造短句，填空代入左右齐；主次功能物化变，顺承必查同主体！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">类比对应万能胶水：极简造句法 + 四大二级雷区</text>
  <rect x="16" y="30" width="328" height="36" rx="6" fill="#134e4a" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="180" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">造句铁律：词序绝对不动 · 句式尽量最短 · 左右严格对称</text>
  <text x="180" y="59" text-anchor="middle" font-size="8" fill="#99f6e4" font-family="system-ui, sans-serif">例：下单 → 发货 → 签收（时间顺承，注意买家/卖家不同主体！）</text>
  <rect x="16" y="76" width="76" height="54" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
  <text x="54" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">功能对应</text>
  <text x="54" y="106" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">区分主功能</text>
  <text x="54" y="119" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">与次要功能</text>
  <rect x="100" y="76" width="76" height="54" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1"/>
  <text x="138" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">原料成品</text>
  <text x="138" y="106" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">物理加工 vs</text>
  <text x="138" y="119" text-anchor="middle" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">化学发酵变化</text>
  <rect x="184" y="76" width="76" height="54" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1"/>
  <text x="222" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">时间顺承</text>
  <text x="222" y="106" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">先后顺序+</text>
  <text x="222" y="119" text-anchor="middle" font-size="7.5" fill="#e9d5ff" font-family="system-ui, sans-serif">动作同/异主体</text>
  <rect x="268" y="76" width="76" height="54" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1"/>
  <text x="306" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">填空类比</text>
  <text x="306" y="106" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">逐项代入括号</text>
  <text x="306" y="119" text-anchor="middle" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">严防左右反序</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "聂佳",
        title: "类比推理对应关系全解：造句子技巧与高频常识对应",
        platformNote: "B站公开课 · 快速拿稳类比",
        url: bili("聂佳 类比推理 对应关系 造句子"),
      },
      {
        teacher: "花生十三",
        title: "类比推理高频常识与三词类比实战秒杀",
        platformNote: "B站公开课 · 真题规律归纳",
        url: bili("花生十三 类比推理 对应关系"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测类比推理常识对应与三词造句真题汇总",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "类比推理高频常识对应与古今成语典故速背表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "pd-19",
    name: "日常结论从弱原则与偷换概念",
    shortName: "日常结论从弱",
    arm: "panduan",
    module: "panduan",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.98,
    armTwist: 0.37,
    elevation: -0.90,
    magnitude: 1,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "日常结论",
      "由此可以推出",
      "无法推出",
      "从弱原则",
      "偷换概念",
      "无中生有",
      "绝对化表述",
      "强加因果",
      "可能",
      "一定",
    ],
    tldr: "日常结论其实最像“细节理解题”！核心秘诀就四个字——【谦虚从弱】：带“可能、有些、往往”的谦虚选项优先当选，带“必然、所有、越来越、最”的嚣张选项80%是雷！",
    plainGuide: {
      intuition:
        "做日常结论要把自己想象成严谨的法官：卷宗里写了什么就只认什么，绝不替它添油加醋！选项说话越留余地（“可能有助于”“部分人面临”），越难被挑错，越容易对；选项说话越满（“彻底解决”“唯一原因”“必然导致”），几乎一查一个假！",
      trigger5s:
        "题干像一段科普短文且无明显逻辑关联词，设问“由此可以推出/无法推出” → 立刻启用【先扫绝对词+无中生有，再优选谦虚从弱项】！",
      steps: [
        "第一步·秒辨选是还是选非：问“可以推出”就优选稳妥谦虚的【从弱项】；问“无法推出”反而专挑瞎吹牛的【绝对项/偷换项】！",
        "第二步·严查四大高频雷区：①【无中生有】（题干根本没提两个事物的比较，选项硬说“A比B更受欢迎”）；②【偷换概念/扩大范围】（把“部分中年男性”换成“所有人”，把“缓解症状”换成“治愈疾病”）；③【偷换时态】（把“正在研发/有望实现”偷换成“已经普及”）；④【强加因果】（题干并列说了A和B，选项硬扯因为A所以B）。",
        "第三步·善用“从弱原则”提速：遇到拿不准的二选一，优先选带有“可能、也许、部分、有助于、一定程度上”的选项，慎选“必须、全部、一定、唯一、最、越来越”。",
        "第四步·回文逐词锚定：对留下的1~2个选项，把主语、谓语、修饰定语精准拉回原文逐字核对，拒绝凭生活常识想当然！",
      ],
      pitfalls: [
        "把“从弱原则”当死律盲选：如果原文明确说了“某现象绝不可能发生”，那带“可能”的选项反而与原文直接矛盾——从弱是在原文支持基础上的择优，不能违背原文事实！",
        "忽视比较关系无中生有：原文分别说“甲增速高”和“乙规模大”，选项说“甲比乙规模大”，看似有印象实则强行拼凑。",
        "被“越…越…”坑害：原文仅说高A对应高B，不等于随着A增加B就会无限越来越高，出现“越来越/越…越…”务必回文核实原话。",
      ],
      memoryHook:
        "日常结论像细节，谦虚从弱最稳妥；无中生有偷概念，绝对时态因果躲！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">日常结论红绿灯：优先谦虚从弱 · 狠杀四大篡改坑</text>
  <rect x="14" y="28" width="152" height="92" rx="7" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.2"/>
  <text x="90" y="44" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">绿灯 · 优选从弱词</text>
  <text x="90" y="61" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="system-ui, sans-serif">可能 / 也许 / 往往</text>
  <text x="90" y="76" text-anchor="middle" font-size="8.5" fill="#f8fafc" font-family="system-ui, sans-serif">部分 / 有的 / 一定程度</text>
  <text x="90" y="91" text-anchor="middle" font-size="8.5" fill="#a7f3d0" font-family="system-ui, sans-serif">有助于 / 或许存在</text>
  <text x="90" y="110" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">(前提：不与原文事实矛盾)</text>
  <rect x="180" y="28" width="166" height="92" rx="7" fill="#7f1d1d" fill-opacity="0.42" stroke="#f87171" stroke-width="1.2"/>
  <text x="263" y="44" text-anchor="middle" font-size="9" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">红灯 · 四大高频雷区</text>
  <text x="190" y="60" font-size="8" fill="#fef2f2" font-family="system-ui, sans-serif">✗ 绝对词：所有/必然/唯一/最</text>
  <text x="190" y="74" font-size="8" fill="#fef2f2" font-family="system-ui, sans-serif">✗ 偷换概念：部分→全体/缓解→治愈</text>
  <text x="190" y="88" font-size="8" fill="#fef2f2" font-family="system-ui, sans-serif">✗ 无中生有：瞎编“A比B更…”</text>
  <text x="190" y="102" font-size="8" fill="#fef2f2" font-family="system-ui, sans-serif">✗ 偷换时态(有望→已经) / 强加因果</text>
  <text x="180" y="137" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">黄金习惯：遇“无法推出”反着打，优先捉拿红灯区的嚣张选项！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "花生十三",
        title: "逻辑判断日常结论专题：从弱原则与高频设错方式",
        platformNote: "B站公开课 · 稳拿细节推理分",
        url: bili("花生十三 日常结论 从弱原则"),
      },
      {
        teacher: "聂佳",
        title: "判断推理日常结论：四大错误选项特征极速排雷",
        platformNote: "B站公开课 · 零失误实战课",
        url: bili("聂佳 日常结论 偷换概念"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/xingcezhenti",
        note: "行测日常结论与逻辑细节推出类历年真题汇编",
        url: "https://github.com/ERRRC/xingcezhenti",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考日常结论典型干扰项分类解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },
];

export const ARM_PANDUAN_EDGES: KnowledgeEdge[] = [
  // 核心恒星互相协同与总领
  {
    source: "pd-02",
    target: "pd-03",
    relation: "contrast",
    label: "削弱拆桥与加强搭桥互为正反镜像双核",
  },
  {
    source: "pd-01",
    target: "pd-04",
    relation: "advanced",
    label: "图推特征树延伸至黑白块五维专属排查链",
  },
  {
    source: "pd-01",
    target: "pd-05",
    relation: "advanced",
    label: "特征树第三科室深化：日田交圆一笔画奇点法",
  },
  {
    source: "pd-01",
    target: "pd-06",
    relation: "advanced",
    label: "特征树头号科室深化：对称轴方向数量与线面关系",
  },
  {
    source: "pd-01",
    target: "pd-10",
    relation: "advanced",
    label: "特征树第二科室深化：面总数与最大最小面细化",
  },
  {
    source: "pd-01",
    target: "pd-11",
    relation: "advanced",
    label: "基础四强走不通时进入点线角素细化排查",
  },
  {
    source: "pd-01",
    target: "pd-12",
    relation: "synergy",
    label: "黑点与箭头出现时直接切入功能元素标记专线",
  },
  // 图推细分之间联动与复合
  {
    source: "pd-04",
    target: "pd-06",
    relation: "synergy",
    label: "黑白块高阶常考黑/白整体对称轴方向与旋转",
  },
  {
    source: "pd-04",
    target: "pd-05",
    relation: "synergy",
    label: "黑白球新兴考法联动一笔画连线与部分数",
  },
  {
    source: "pd-05",
    target: "pd-10",
    relation: "synergy",
    label: "国考高阶双规律：封闭面数量与一笔画复合命题",
  },
  {
    source: "pd-06",
    target: "pd-10",
    relation: "synergy",
    label: "对称轴经过封闭面数与轴数量=面数量高频复合",
  },
  {
    source: "pd-06",
    target: "pd-12",
    relation: "synergy",
    label: "双黑点虚拟连线常考与原图对称轴平行或垂直",
  },
  {
    source: "pd-10",
    target: "pd-11",
    relation: "synergy",
    label: "面数与框内交点、外框直线数常组合成加减运算",
  },
  {
    source: "pd-01",
    target: "pd-09",
    relation: "advanced",
    label: "从平面图推迈向空间重构六面体折纸盒",
  },
  {
    source: "pd-09",
    target: "pd-17",
    relation: "advanced",
    label: "由六面体展开折合进阶到三视图、截面与立体拼合",
  },
  // 论证逻辑链路
  {
    source: "pd-02",
    target: "pd-16",
    relation: "advanced",
    label: "削弱大招在因果与科研对比实验题中的核武器应用",
  },
  {
    source: "pd-03",
    target: "pd-16",
    relation: "contrast",
    label: "实验排除他因加强与对比实验初始差异削弱正反互鉴",
  },
  {
    source: "pd-02",
    target: "pd-19",
    relation: "contrast",
    label: "论证需找逻辑漏洞，日常结论需严守原文从弱推断",
  },
  // 必然性推理链路（翻译、真假、组合排列）
  {
    source: "pd-07",
    target: "pd-14",
    relation: "prerequisite",
    label: "翻译箭头与德摩根律是真假推理找矛盾的底层公式",
  },
  {
    source: "pd-07",
    target: "pd-15",
    relation: "prerequisite",
    label: "复杂组合排列一拖五高频嵌套翻译推理箭头条件",
  },
  {
    source: "pd-14",
    target: "pd-15",
    relation: "synergy",
    label: "半真半假型组合排列联动真假矛盾与代入排除法",
  },
  {
    source: "pd-07",
    target: "pd-03",
    relation: "synergy",
    label: "逻辑搭桥本质上就是补充箭头推导的缺失中间项",
  },
  // 类比与定义链路
  {
    source: "pd-08",
    target: "pd-18",
    relation: "advanced",
    label: "一级外延逻辑辨析衔接三词造句与高频常识对应",
  },
  {
    source: "pd-13",
    target: "pd-08",
    relation: "synergy",
    label: "拆词抓核与主体客体一致思维在定义与类比中相通",
  },
  {
    source: "pd-13",
    target: "pd-19",
    relation: "synergy",
    label: "定义精准比对要件与日常结论防偷换概念同属精细阅读",
  },
  {
    source: "pd-03",
    target: "pd-19",
    relation: "contrast",
    label: "前提假设主动补足缺口，日常结论严禁无中生有脑补",
  },
];

