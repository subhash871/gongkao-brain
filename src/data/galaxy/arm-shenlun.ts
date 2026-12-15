import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

export const ARM_SHENLUN_STARS: KnowledgeStar[] = [
  // ============================================================================
  // Tier 1：申论方法论核心必考恒星（3颗 · 最靠星核）
  // ============================================================================
  {
    id: "sh-01",
    name: "材料五色解剖法(问题/原因/对策/成效/定调)",
    shortName: "材料五色解剖",
    arm: "shenlun",
    module: undefined,
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.09,
    armTwist: -0.04,
    elevation: 0.13,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "申论",
      "材料阅读",
      "五色标注",
      "采分点",
      "问题",
      "原因",
      "对策",
      "成效",
      "权威定调",
      "首尾句",
    ],
    linkedShenlunTypes: ["gaikuo", "duice", "yingyong", "zuowen"],
    tldr: "申论75+根本不是靠文采，而是像刑警搜证一样扫给定资料！把每段材料切分为红问题、橙原因、蓝对策、绿成效、紫定调五色，采分点一个都逃不掉！",
    plainGuide: {
      intuition:
        "阅卷老师改一道申论小题只有15~25秒，手里死盯的是6~8个按点给分的关键词雷达！给定资料就像混满泥沙的淘金河床，用五色解剖法扫一遍——红标痛点、橙标症结、蓝标做法动词、绿标数据成效、紫标领导专家定调——沙子故事瞬间退散，采分金沙全部浮出水面！",
      trigger5s:
        "永远不要上来就通读6000字材料！先审题干锁死【限定资料范围 + 作答要素 + 字数红线】，然后带着靶心对对应材料逐段打五色标签！",
      steps: [
        "第一步·审题定靶心：问“做法/举措/经验”主扫蓝色【对策动词】；问“痛点/瓶颈”主扫红色【问题】与橙色【原因】；问“变化/亮点”主扫绿色【成效对比】；做综合分析与大作文，紫色【领导/专家/政策定调句】就是最高立意锚点！",
        "第二步·盯紧四大路标词：①转折词(但/然而/却)后藏核心矛盾或转机；②因果词(由于/导致/根源在于)前后出原因和危害；③高频动词(建立/依托/推行/打造/完善)后直出做法；④前后对比数据(从…降至…/突破…)直出成效。",
        "第三步·剥离案例故事壳：遇到“小李开民宿、王大妈吐槽”等事例型材料，果断跳过人名、对话和铺垫细节，用一句话反问自己“这件事暴露了什么问题 / 采取了什么动作 / 带来了什么改变”！",
        "第四步·首尾句与段落核点：每段首尾句常埋现成总括词；读完对应资料后数一遍标注出的段数和要素数，防止漏掉最后一段或过渡段里的隐藏得分点！",
      ],
      pitfalls: [
        "不看题目先闷头读完全部给定资料：读完前面忘了后面，时间白白浪费15分钟，正确姿势永远是“带着一道题去读它指定的材料”！",
        "直接抄故事对话占满格子：把“村支书老张笑着说如今路灯亮了、大家跳广场舞真开心”原封抄上答题卡，耗掉25个字却踩不到“完善基础设施、丰富群众文化生活”采分点！",
        "漏掉紫色权威专家/文件定调句：材料里某教授或某政府文件的一句精辟点评，往往就是命题人设计的小题总括词或大作文总论点原话！",
      ],
      memoryHook:
        "先审题再进材，红问橙因蓝对策；绿成效紫定调，剥掉故事留动词！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">申论给定资料 · 五色要素解剖扫描仪</text>
  <rect x="14" y="28" width="62" height="64" rx="6" fill="#7f1d1d" fill-opacity="0.55" stroke="#ef4444" stroke-width="1.2"/>
  <text x="45" y="45" text-anchor="middle" font-size="9.2" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">红 · 问题</text>
  <text x="45" y="61" text-anchor="middle" font-size="7.4" fill="#fef2f2" font-family="system-ui, sans-serif">短板 / 痛点</text>
  <text x="45" y="75" text-anchor="middle" font-size="7.4" fill="#fecaca" font-family="system-ui, sans-serif">不足 / 瓶颈</text>
  <rect x="81" y="28" width="62" height="64" rx="6" fill="#7c2d12" fill-opacity="0.55" stroke="#f97316" stroke-width="1.2"/>
  <text x="112" y="45" text-anchor="middle" font-size="9.2" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">橙 · 原因</text>
  <text x="112" y="61" text-anchor="middle" font-size="7.4" fill="#fff7ed" font-family="system-ui, sans-serif">由于 / 根源</text>
  <text x="112" y="75" text-anchor="middle" font-size="7.4" fill="#fed7aa" font-family="system-ui, sans-serif">机制症结</text>
  <rect x="148" y="28" width="64" height="64" rx="6" fill="#1e3a8a" fill-opacity="0.55" stroke="#3b82f6" stroke-width="1.2"/>
  <text x="180" y="45" text-anchor="middle" font-size="9.2" font-weight="700" fill="#93c5fd" font-family="system-ui, sans-serif">蓝 · 对策</text>
  <text x="180" y="61" text-anchor="middle" font-size="7.4" fill="#eff6ff" font-family="system-ui, sans-serif">动词抓手</text>
  <text x="180" y="75" text-anchor="middle" font-size="7.4" fill="#bfdbfe" font-family="system-ui, sans-serif">建立/推行</text>
  <rect x="217" y="28" width="62" height="64" rx="6" fill="#064e3b" fill-opacity="0.55" stroke="#10b981" stroke-width="1.2"/>
  <text x="248" y="45" text-anchor="middle" font-size="9.2" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">绿 · 成效</text>
  <text x="248" y="61" text-anchor="middle" font-size="7.4" fill="#ecfdf5" font-family="system-ui, sans-serif">增收 / 跃升</text>
  <text x="248" y="75" text-anchor="middle" font-size="7.4" fill="#a7f3d0" font-family="system-ui, sans-serif">数据对比</text>
  <rect x="284" y="28" width="62" height="64" rx="6" fill="#581c87" fill-opacity="0.55" stroke="#a855f7" stroke-width="1.2"/>
  <text x="315" y="45" text-anchor="middle" font-size="9.2" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">紫 · 定调</text>
  <text x="315" y="61" text-anchor="middle" font-size="7.4" fill="#faf5ff" font-family="system-ui, sans-serif">专家/文件</text>
  <text x="315" y="75" text-anchor="middle" font-size="7.4" fill="#d8b4fe" font-family="system-ui, sans-serif">立意锚点</text>
  <rect x="14" y="102" width="332" height="34" rx="6" fill="#0f172a" stroke="#fb923c" stroke-width="1"/>
  <text x="180" y="116" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">读材四路标：转折(但/却) · 因果(由于/导致) · 动词群 · 首尾总括句</text>
  <text x="180" y="129" text-anchor="middle" font-size="7.8" fill="#94a3b8" font-family="system-ui, sans-serif">实战铁律：一字不漏圈要素，剥掉人名对话壳，绝不脱离材料主观瞎编！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论核心读材课：段落逻辑解剖与精准找全采分点",
        platformNote: "B站公开课 · 申论高分奠基神课",
        url: bili("袁东 申论 阅读材料 采分点"),
      },
      {
        teacher: "白鹭",
        title: "申论零基础通关：事例型与观点型材料五要素切分法",
        platformNote: "B站公开课 · 接地气拆材实战",
        url: bili("白鹭 申论 阅读材料 五要素"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考申论历年真题给定资料拆解与采分点汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "申论五色解剖 SOP 与国省考真题逐段批注笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-02",
    name: "白话转体制内高分规范词转化术",
    shortName: "白话转规范词",
    arm: "shenlun",
    module: undefined,
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.16,
    armTwist: 0.06,
    elevation: -0.15,
    magnitude: 5,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "规范词",
      "白话转化",
      "去口语化",
      "去事例化",
      "申论词汇",
      "精准表达",
      "体制内表述",
      "提炼概括",
      "动宾短语",
    ],
    linkedShenlunTypes: ["gaikuo", "duice", "yingyong"],
    tldr: "申论250字格子寸土寸金！把材料里20字的大白话压缩成6字“高浓度体制规范词”，既省出一倍格子写全要点，又100%撞中阅卷采分关键词！",
    plainGuide: {
      intuition:
        "材料里写“城管、环保、民政11个部门各建一套系统，账号不兼容，干部每天光打卡就切十个网页”——白话抄下来40个字！转成体制内规范词只需8个字：【条线分割、数据壁垒】！这就是为什么高手200字能塞进12个得分点，而小白写满250字才写完3个点！",
      trigger5s:
        "遇到材料里出现【群众吐槽、干部抱怨、具体数字描述、一连串日常琐事】→ 立即触发【去主语事例 + 压成4~8字“动词+规范名词”】！",
      steps: [
        "转化公式1·口语痛点→问题规范词：“各干各的没人管”→【条块分割/权责不清/推诿扯皮】；“光填表不干活”→【形式主义/基层负担过重】；“没人买账赚不到钱”→【市场认可度低/盈利模式单一】；“留不住年轻人”→【人才外流/引育机制不健全】。",
        "转化公式2·零碎动作→举措规范词：“修路通网装路灯”→【完善基础设施】；“建微信群/上线小程序”→【搭建数字平台/强化科技赋能】；“请专家来培训农民”→【强化技能培训/加强人才支撑】；“给好人发积分换礼品”→【健全激励机制/激发内生动力】。",
        "转化公式3·保留原词防失真原则（极其重要！）：材料中本身已经出现的高频精准短语（如“一网统管”“街乡吹哨”“一件事一次办”），【直接原词照抄】，千万不要画蛇添足自己瞎换生造词！",
        "转化公式4·“上位概括 + 原词具象”双保险：不确定阅卷表写的是上位规范词还是材料原词时，写成【规范总括词：材料核心原词】（如“破除数据壁垒，建成一网统管底座”），两头通吃必得分！",
      ],
      pitfalls: [
        "过度拔高脱离材料（空喊假大空）：材料讲“菜市场地上积水发臭、摊位乱摆”，硬拔高成“国家宏观生态文明体系崩塌”——大错！应精准转为【卫生环境脏乱、摊位管理无序】！",
        "把材料里本来就极好的金句原词改写丢分：如材料明写“未诉先办”，自己偏改写成“没打电话前就先处理”，白白丢掉标准得分词！",
        "整段堆砌四字虚词缺乏实在内容：规范词是为了【浓缩实意】，不是写空洞口号，后面一定要紧跟具体动作或材料细节！",
      ],
      memoryHook:
        "大白话要挤水分，四到八字动宾准；原词精妙直接留，规范加原双保险！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">申论“榨汁机”：材料大白话 → 高浓度体制内规范词</text>
  <rect x="14" y="28" width="144" height="24" rx="5" fill="#1e293b" stroke="#64748b"/>
  <text x="86" y="43" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">“11部门软件不兼容、互相推诿”</text>
  <line x1="160" y1="40" x2="194" y2="40" stroke="#fb923c" stroke-width="1.6"/>
  <polygon points="192,36 192,44 199,40" fill="#fb923c"/>
  <rect x="201" y="28" width="145" height="24" rx="5" fill="#7c2d12" fill-opacity="0.55" stroke="#fb923c"/>
  <text x="273" y="43" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">数据壁垒 · 权责不清</text>
  <rect x="14" y="58" width="144" height="24" rx="5" fill="#1e293b" stroke="#64748b"/>
  <text x="86" y="73" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">“修路装灯通5G、建文化广场”</text>
  <line x1="160" y1="70" x2="194" y2="70" stroke="#38bdf8" stroke-width="1.6"/>
  <polygon points="192,66 192,74 199,70" fill="#38bdf8"/>
  <rect x="201" y="58" width="145" height="24" rx="5" fill="#1e3a8a" fill-opacity="0.55" stroke="#38bdf8"/>
  <text x="273" y="73" text-anchor="middle" font-size="8" font-weight="700" fill="#93c5fd" font-family="system-ui, sans-serif">完善基础设施与公共服务</text>
  <rect x="14" y="88" width="144" height="24" rx="5" fill="#1e293b" stroke="#64748b"/>
  <text x="86" y="103" text-anchor="middle" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">“骑手随手拍攒积分换理发券”</text>
  <line x1="160" y1="100" x2="194" y2="100" stroke="#34d399" stroke-width="1.6"/>
  <polygon points="192,96 192,104 199,100" fill="#34d399"/>
  <rect x="201" y="88" width="145" height="24" rx="5" fill="#064e3b" fill-opacity="0.55" stroke="#34d399"/>
  <text x="273" y="103" text-anchor="middle" font-size="8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">健全积分激励 · 多元共治</text>
  <text x="180" y="133" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">双保险法则：规范上位词作帽 + 材料精炼原词作骨，绝不胡乱拔高丢原词！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "申论规范词转化大全：高频口语秒变阅卷标准采分词",
        platformNote: "B站公开课 · 提炼归纳必刷课",
        url: bili("郭熙 申论 规范词 概括"),
      },
      {
        teacher: "飞扬",
        title: "申论去事例化与体制内规范表达实战训练",
        platformNote: "B站公开课 · 告别大白话丢分",
        url: bili("飞扬 申论 规范词 去口语化"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "申论高频规范词200组（问题/对策/成效分类速查表）",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "材料口语转政务规范短语对照词典与真题示范",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-03",
    name: "大作文审题立意防跑题与五段三分式",
    shortName: "大作文立意结构",
    arm: "shenlun",
    module: undefined,
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: -0.07,
    elevation: 0.19,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "申论大作文",
      "审题立意",
      "总论点",
      "五段三分式",
      "不跑题",
      "题干关键词",
      "二元关系",
      "政论文",
      "策论文",
      "立意升格",
    ],
    linkedShenlunTypes: ["zuowen"],
    tldr: "申论大作文40分定生死，第一铁律是【绝不跑题】！立意全藏在“题干那句引文 + 给定资料高频主题”的交叉点里；考场最稳高分结构就是【五段三分式（约1050字）】！",
    plainGuide: {
      intuition:
        "阅卷老师改大作文只需30~50秒，视线呈“Z”字扫描：看标题 → 看第一段末尾总论点 → 看中间三段段首分论点 → 看结尾回扣！只要这5处全部紧扣题干核心词、逻辑顺畅、字迹工整，哪怕不用华丽辞藻也能稳进一类文（30~34分）！一旦审偏题干关键词，文采飞扬也只能进三类文（20分以下）！",
      trigger5s:
        "拿到大作文题干 → 立刻圈出【核心话题词（尤其是一组二元关系词，如“有为政府与有效市场”“快与慢”“守正与创新”）】，再回材料首尾与权威定调句找总分论点！",
      steps: [
        "第一步·死磕题干关键词定总论点：若题干给1个核心词（如“让城市更有温度”），必须围绕它回答“为什么/怎么做”；若题干给【二元关系词】（如“有为与有效”“留白与填满”“远与近”），总论点【必须同时包含两者并写清二者辩证统一关系】，只写一半必判偏题！",
        "第二步·回材料挖分论点（材料为王）：大作文不是高考自由发挥！90%的分论点都直接藏在前面几则材料的大主题或前面小题的结论里（如材料1讲政府定规则、材料2讲市场激活力、材料3讲双向协同 → 正好是三个分论点！）。",
        "第三步·稳健五段三分式黄金字数配比（目标1050~1150字）：①标题（含核心词，15~22字）；②开头段（引出话题+亮明总论点，150字）；③分论点段一（段首亮句+道理论证+案例+回扣，240字）；④分论点段二（240字）；⑤分论点段三（240字）；⑥结尾段（总结回扣+时代升华，140字）。",
        "第四步·全篇“标题-开头-段首-结尾”五点高频复现核心词：确保阅卷人扫一眼就知道你牢牢扣题，绝不给误判偏题留一丝机会！",
      ],
      pitfalls: [
        "二元关系作文“偏科”只写一边：如题干谈“有为政府与有效市场协同”，整篇都在歌颂政府宏观调控、几乎不提市场决定性作用，直接降入三类文！",
        "抛开给定资料凭空写背好的“万能爱国/创新模板”：阅卷最反感套作宿构！分论点必须扎根于本套卷子的给定资料案例与政策语境！",
        "字数硬伤扣惨分：要求“1000~1200字”，如果只写了850字，直接按每少50字扣1分甚至直接归三四类文；务必写过1050字红线！",
      ],
      memoryHook:
        "审题抓词莫偏科，材料里面挖分论；五段三分千字稳，首尾段首扣题准！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">申论大作文一类文骨架：五段三分式 · 阅卷30秒视线热区</text>
  <rect x="110" y="25" width="140" height="18" rx="4" fill="#7c2d12" stroke="#fb923c" stroke-width="1.2"/>
  <text x="180" y="37" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">热区1 · 精准标题 (亮明总论点)</text>
  <rect x="26" y="48" width="308" height="20" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="1"/>
  <text x="180" y="61" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">热区2 · 开头段 (150字)：引材料破题 → 末句清晰抛出总论点(涵盖二元双词!)</text>
  <rect x="14" y="74" width="106" height="40" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.1"/>
  <text x="67" y="88" text-anchor="middle" font-size="8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">分论点一 (240字)</text>
  <text x="67" y="103" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">段首句+理+材例+回扣</text>
  <rect x="127" y="74" width="106" height="40" rx="5" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="180" y="88" text-anchor="middle" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">分论点二 (240字)</text>
  <text x="180" y="103" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">段首句+理+材例+回扣</text>
  <rect x="240" y="74" width="106" height="40" rx="5" fill="#1e293b" stroke="#c084fc" stroke-width="1.1"/>
  <text x="293" y="88" text-anchor="middle" font-size="8" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">分论点三 (240字)</text>
  <text x="293" y="103" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">段首句+理+材例+回扣</text>
  <rect x="26" y="120" width="308" height="20" rx="4" fill="#064e3b" fill-opacity="0.5" stroke="#34d399" stroke-width="1"/>
  <text x="180" y="133" text-anchor="middle" font-size="7.8" fill="#a7f3d0" font-family="system-ui, sans-serif">热区5 · 结尾段 (140字)：呼应开头 + 回扣总论点 + 时代升华 (总字数稳过1050!)</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论大作文审题立意精讲：10分钟学会从材料精准抓分论点",
        platformNote: "B站公开课 · 大作文彻底不跑题",
        url: bili("袁东 申论 大作文 审题立意"),
      },
      {
        teacher: "飞扬",
        title: "申论大作文五段三分式保姆教学：二元关系题破题实战",
        platformNote: "B站公开课 · 一类文框架拆解",
        url: bili("飞扬 申论 大作文 五段三分"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考申论大作文真题立意剖析与高分范文汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "近年申论大作文二元关系审题模板与分论点拆解库",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ============================================================================
  // Tier 2：申论方法论旋臂骨干亮星（5颗 · 内中环）
  // ============================================================================
  {
    id: "sh-04",
    name: "归纳概括“前置总括词+分条并列”公式",
    shortName: "概括前置总括法",
    arm: "shenlun",
    module: undefined,
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.29,
    armTwist: 0.14,
    elevation: -0.32,
    magnitude: 4,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "归纳概括",
      "前置总括词",
      "分条并列",
      "合并同类项",
      "总分结构",
      "采分点",
      "关键词前置",
      "分类归纳",
    ],
    linkedShenlunTypes: ["gaikuo"],
    tldr: "申论第一大题拿高分的秘密武器：把每一条最核心的4~8字关键词写成“前置总括帽”放最前面，再用序号分条并列展开细节，阅卷人5秒打满勾！",
    plainGuide: {
      intuition:
        "想象阅卷老师一天要批2000份卷子，眼睛都花成马赛克了：A考生写了一大坨没标号的散文，老师得费劲拿放大镜找关键词；B考生清清爽爽写了“一、破除数据壁垒。建成一网统管底座……二、明晰权责清单。完善街乡吹哨……”——老师扫一眼帽檐就把分全给满！",
      trigger5s:
        "看到题干要求“归纳概括……特点：全面、准确、有条理/分类合理”→ 立刻执行【提点→合并同类项→每条戴上4~8字前置总括帽→“一、二、三、四”分条】！",
      steps: [
        "第一步·广撒网穷尽要点：按段落把材料里所有沾边的关键词全摘出来，宁多勿漏（第一遍草稿先别急着删）。",
        "第二步·合并同类项分类：把意思相近、属于同一维度的碎片合并成 4~6 个清晰大条（常按【主体维度：政府/企业/群众】【领域维度：制度/技术/资金/人才/宣传】或【材料自然段序】归类）。",
        "第三步·精准戴帽“前置总括词”：每条开头用【4~8字动宾短语或偏正短语】点破核心，后接句号或冒号，再紧跟浓缩后的具体细节（例：“一、强化数字赋能。整合11个条线数据，建成一网统管平台……”）。",
        "第四步·核对字数与去重：如果字数超了，优先删掉修饰语、虚词（“的、了、以及、非常”）和重复举例，【绝不删掉核心实词采分点】！",
      ],
      pitfalls: [
        "分类交叉重叠：第一条写“加强基础设施建设”，第三条又写“修路装路灯完善配套”，自相矛盾显得逻辑极乱！",
        "只写空洞总括词不写具体展开：250字限制只写了5个四字成语共40字交卷，结果细化得分点全丢光——必须是【总括词 + 紧实细节】！",
        "总括词太长超过15个字：总括词像一顶小帽子，4~8个字最醒目，写一整行就失去了“一眼抓眼球”的视觉红利！",
      ],
      memoryHook:
        "先找全点再归类，四到八字戴顶帽；序号清晰分条列，留实删虚字数俏！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">归纳概括黄金排版公式：序号 + 前置总括帽 + 紧实采分细节</text>
  <rect x="14" y="28" width="332" height="24" rx="5" fill="#7c2d12" fill-opacity="0.5" stroke="#fb923c" stroke-width="1.2"/>
  <text x="26" y="43" font-size="8.2" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">一、整合数据底座。</text>
  <text x="122" y="43" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">破除11个条线壁垒，基础台账上云，建成一网统管平台。</text>
  <rect x="14" y="57" width="332" height="24" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.1"/>
  <text x="26" y="72" font-size="8.2" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">二、明晰权责清单。</text>
  <text x="122" y="72" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">健全街乡吹哨派单机制，限时办结回访，形成治理闭环。</text>
  <rect x="14" y="86" width="332" height="24" rx="5" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="26" y="101" font-size="8.2" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">三、激发多元共治。</text>
  <text x="122" y="101" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">开设云端议事厅，吸纳新就业群体，推行积分激励兑换。</text>
  <rect x="14" y="117" width="332" height="22" rx="5" fill="#0f172a" stroke="#fbbf24" stroke-width="0.9"/>
  <text x="180" y="131" text-anchor="middle" font-size="8" fill="#fde68a" font-family="system-ui, sans-serif">阅卷友好密码：帽子4~8字一眼中标 · 同类合并4~6条 · 删虚词保实词填满85%~95%格！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "归纳概括满分公式：前置总括词提炼与分类合并实战",
        platformNote: "B站公开课 · 小题提分必看",
        url: bili("郭熙 归纳概括 总括词 分类"),
      },
      {
        teacher: "袁东",
        title: "申论概括题如何拿85%+：分条逻辑与精准控字技巧",
        platformNote: "B站公开课 · 真题示范手把手",
        url: bili("袁东 归纳概括 分条 采分点"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考归纳概括历年参考答案与总括词写法范例",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "归纳概括合并同类项五大常用分类维度速查卡",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-05",
    name: "单一要素概括(问题/做法/变化/特点)",
    shortName: "单一要素概括",
    arm: "shenlun",
    module: undefined,
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.34,
    armTwist: -0.15,
    elevation: 0.37,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "单一要素",
      "概括问题",
      "概括做法",
      "概括变化",
      "概括特点",
      "主要成效",
      "主要原因",
      "从到句式",
      "审题要素",
    ],
    linkedShenlunTypes: ["gaikuo"],
    tldr: "概括题四大高频问法各有专属写法：问“做法”用【动词+抓手】、问“问题”用【名词+负面缺失】、问“变化”必用【从A变为B】、问“特点”抓【区别于他人的独有属性】！",
    plainGuide: {
      intuition:
        "很多人概括题老被扣分，是因为“答非所问的语法毛病”：人家问你“发生了哪些变化”，你光写现在多好，忘了写过去什么样——没有前后对比哪来的“变化”？人家问你“主要做法”，你光写结果赚了多少钱，忘了写“是怎么干出来的”！用对要素专属句式，分数瞬间跃升！",
      trigger5s:
        "审题时拿笔圈死设问最后两个核心字：【问题/困境】【做法/经验】【变化/变迁】【特点/优势】【原因/背景】→ 立即切换对应语法模板！",
      steps: [
        "要素1·概括【做法/举措/经验】：核心语法 = 【动词 + 具体手段】（建机制、搭平台、强监管、优服务）；注意【经验】比普通做法多一层“可推广的普遍规律”，需把具体地名人名抽象成通用机制！",
        "要素2·概括【问题/短板/瓶颈】：核心语法 = 【主体/领域 + 缺失/不足/不力/落后/失衡】；注意材料中“专家呼吁应当加强监管”这种【反推对策句】，反过来写就是“监管缺失/不到位”这一隐藏问题！",
        "要素3·概括【变化/变迁】（近年超高频！）：核心语法 = 【从（过去状态）转变为（现在状态）】或【由……向……升级】（例：由过去的“九龙治水”转变为如今的“一屏统览”），只写现在不写过去容易丢一半对比分！",
        "要素4·概括【特点/优势/亮点】：核心语法 = 【形容词性/概括性属性词 + 表现】（如“周期短、门槛低、覆盖广、人性化、数字化、多元化”），紧盯材料里“不同于传统模式、首次、独特、兼具”等提示词！",
      ],
      pitfalls: [
        "问“变化”只写现在的好处、不写以前的对照：切记变化是动态箭头（A→B），简明带出“由…变为…”才能踩全采分点！",
        "问“主要做法”把大段【成效数据】抄进去占格子：问做法就重点写“怎么干的动作”，成效最多一笔带过3个字，别本末倒置！",
        "问“问题”漏掉【正面建议反推的问题】：很多材料不直接骂街，而是借专家之口说“亟需打破部门壁垒、补齐资金缺口”，这背后藏的就是实打实的问题！",
      ],
      memoryHook:
        "做法重动词，问题抓缺失；变化写从到，特点抠独异！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">四大单一要素概括专属句式（拒绝答非所问！）</text>
  <rect x="12" y="28" width="164" height="50" rx="6" fill="#1e3a8a" fill-opacity="0.45" stroke="#3b82f6" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#93c5fd" font-family="system-ui, sans-serif">① 做法 / 举措 / 经验</text>
  <text x="20" y="56" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">句式：【强动词 + 手段抓手】</text>
  <text x="20" y="69" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">例：建立清单/搭建平台(少写成效)</text>
  <rect x="184" y="28" width="164" height="50" rx="6" fill="#7f1d1d" fill-opacity="0.45" stroke="#ef4444" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">② 问题 / 困境 / 瓶颈</text>
  <text x="192" y="56" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">句式：【领域 + 不足/缺失/滞后】</text>
  <text x="192" y="69" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">秘诀：遇“亟需加强X”反推“X缺失”!</text>
  <rect x="12" y="86" width="164" height="50" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#10b981" stroke-width="1.2"/>
  <text x="94" y="100" text-anchor="middle" font-size="8.6" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">③ 变化 / 变迁 (高频!)</text>
  <text x="20" y="114" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">句式：【从(过去)转变为(现在)】</text>
  <text x="20" y="127" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">例：由九龙治水转为一屏统览!</text>
  <rect x="184" y="86" width="164" height="50" rx="6" fill="#7c2d12" fill-opacity="0.45" stroke="#fb923c" stroke-width="1.2"/>
  <text x="266" y="100" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">④ 特点 / 优势 / 特征</text>
  <text x="192" y="114" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">句式：【独有属性词 + 简明表现】</text>
  <text x="192" y="127" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">例：精准化、低成本、多元参与</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "白鹭",
        title: "申论概括变化与特点题专攻：告别只写一半丢对比分",
        platformNote: "B站公开课 · 近年国省考新宠",
        url: bili("白鹭 申论 概括 变化 特点"),
      },
      {
        teacher: "郭熙",
        title: "单一要素概括实战精讲：问题、原因、做法与成效区分",
        platformNote: "B站公开课 · 要素边界清清楚楚",
        url: bili("郭熙 单一要素 概括 问题 做法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考概括问题、做法、变化、特点分类真题汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "申论变化类与特点类高分答案对比解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sh-06",
    name: "提出对策“针对性+主体+手段+可行性”",
    shortName: "提出对策四维",
    arm: "shenlun",
    module: undefined,
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.39,
    armTwist: 0.18,
    elevation: -0.43,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "提出对策",
      "解决问题",
      "针对性",
      "可行性",
      "可操作性",
      "问题反推",
      "直接对策",
      "经验借鉴",
      "权责范围",
      "对策题",
    ],
    linkedShenlunTypes: ["duice"],
    tldr: "提出对策切忌喊“加强管理、加大投入”空口号！一条满分对策必须做到【一一对应材料问题】+【明确主体、具体手段、预期目标】，并且严守题干给你的身份权限！",
    plainGuide: {
      intuition:
        "假设你是某街道办事处工作人员，题干让你针对小区“电动自行车飞线充电起火”提对策。如果你写“全国人大修改刑法严惩充电居民”，阅卷老师直接给0分（越权不具可行性！）；如果你只写“加强宣传和监管”，只能拿2分（太空泛没操作性！）；高分写法是：“一、完善充电配套。街道联合社区物业盘活闲置空地，增建集中智能充电棚并推行惠民电价……”——有主体、有动作、可落地！",
      trigger5s:
        "看到题干“提出解决建议/改进措施/化解办法，要求：针对性强、具体可行”→ 先查有没有隐含【两问（先概括问题再提对策）】+ 确认你的【身份权限】！",
      steps: [
        "第一步·审清“隐性两问”与“身份边界”：若题干说“指出存在的问题并提出对策”显然是两问；若题干说“针对材料反映的问题提出解决对策”且字数给到400字，建议先用极简一两句概括核心问题再逐条提对策，或按“针对XX问题，采取XX举措”一一挂钩！同时看清身份（基层干部绝不提“出台国家法律”！）。",
        "第二步·对策三大来源（按优先级取用）：①【直接对策】：材料里专家/群众/领导已经说出来的建议直接抄并精炼；②【问题/原因反推】：材料写“缺资金、不懂技术、没人监管”→ 反推“拓宽融资渠道、开展技术培训、建立常态监管”；③【他山之石借鉴】：材料里其他地区成功经验转化移植过来！",
        "第三步·单条对策四零件扩充公式：【前置总括帽 + 谁来做(主体) + 怎么做(具体方式/抓手) + 达成何效(目的)】。把空泛的“加强宣传”扩成“通过社区网格群、入户宣讲及典型火灾警示案例，提升居民安全意识”！",
        "第四步·全维度查漏补缺（防漏点）：写完后快速用【思想宣传 + 制度机制 + 监管执法 + 资金/技术/人才/设施保障】五大维度反查，确保材料里的每一个痛点都有对应解药！",
      ],
      pitfalls: [
        "只喊“加强领导、提高认识、加大宣传、严厉打击”万能假大空：既没针对材料具体症结，也没写怎么干，阅卷直接按低档打分！",
        "越权提对策违背身份可行性：给你的身份是“社区网格员”或“市文旅局科员”，却大谈“调整央行货币政策、制定全国性法律”，严重缺乏可行性！",
        "有问漏答或问题与对策脱节：材料明明提了5个具体问题，只针对其中2个写了很长对策，另3个痛点完全不管，直接丢60%分数！",
      ],
      memoryHook:
        "先审身份和两问，直摘反推加借鉴；主体手段加目的，拒绝空喊能落地！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">提出对策四维落地模型：三源取策 + 主体手段具体化</text>
  <rect x="14" y="28" width="104" height="62" rx="6" fill="#7c2d12" fill-opacity="0.5" stroke="#fb923c" stroke-width="1.2"/>
  <text x="66" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">对策三大来源</text>
  <text x="22" y="57" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">1. 摘材料直接建议</text>
  <text x="22" y="70" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">2. 问题/原因反推</text>
  <text x="22" y="83" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">3. 他地成功经验移植</text>
  <line x1="120" y1="59" x2="140" y2="59" stroke="#fb923c" stroke-width="1.6"/>
  <polygon points="138,55 138,63 145,59" fill="#fb923c"/>
  <rect x="147" y="28" width="199" height="62" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="246" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">单条满分扩充公式 (拒空喊!)</text>
  <text x="155" y="57" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">【总括帽】+ 谁来做(守身份权限!)</text>
  <text x="155" y="71" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">+ 具体抓手(渠道/载体/频次/技术)</text>
  <text x="155" y="84" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">+ 解决哪一具体痛点(一一挂钩!)</text>
  <rect x="14" y="98" width="332" height="38" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1"/>
  <text x="180" y="113" text-anchor="middle" font-size="8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">五维查漏网：思想宣传 · 制度机制 · 执法监管 · 资金设施 · 人才技术</text>
  <text x="180" y="128" text-anchor="middle" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">大忌：基层干部提“制定国家法律”(越权) · 只写“加强管理”(空洞无手段)！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论提出对策满分课：身份权限、问题反推与具体可行扩写",
        platformNote: "B站公开课 · 行政执法卷高频必考",
        url: bili("袁东 申论 提出对策 具体可行"),
      },
      {
        teacher: "白鹭",
        title: "对策题如何告别假大空：把空口号扩成满分实操方案",
        platformNote: "B站公开课 · 实战案例极接地气",
        url: bili("白鹭 申论 提出对策 实操"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考行政执法卷与省考提出对策高频真题及满分示范",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "提出对策五维工具库与空洞表达升格改写对照表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-07",
    name: "贯彻执行公文格式五要素(标题/称谓/正文/落款)",
    shortName: "公文格式五要素",
    arm: "shenlun",
    module: undefined,
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.44,
    armTwist: -0.19,
    elevation: 0.49,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "贯彻执行",
      "公文格式",
      "应用文",
      "标题居中",
      "称谓顶格",
      "落款右对齐",
      "提纲格式",
      "通知",
      "倡议书",
      "公开信",
    ],
    linkedShenlunTypes: ["yingyong"],
    tldr: "申论应用文（贯彻执行）就是“给归纳概括穿上正式衣裳”！格式只占2~4分但白送绝不能丢：一眼判清【全格式(标题+称谓+正文+落款)】vs【极简格式(只需标题+正文)】！",
    plainGuide: {
      intuition:
        "很多人一看到写“通知、发言稿、调研报告、公开信”就慌神，其实内容90%依然是从材料里找的要点！唯一多出来的就是外面那套“礼服”：发给特定人或单位的（通知/公开信/倡议书/演讲稿）要穿全套礼服（标题+称谓+落款）；写给媒体发表或只写“提纲/要点/材料/短评/编者按”的，通常穿半套（只要标题+正文，不必画蛇添足乱写落款日期）！",
      trigger5s:
        "审清公文文种与“是否带‘提纲/要点/内容’后缀” → 5秒定好格式档位，正文严格按【开篇背景目的 → 主体分条要点 → 结尾号召/呼吁】三段论推进！",
      steps: [
        "格式判断1·完整五要素（标题 + 称谓 + 正文 + 发文者 + 日期）：适用于【正式法定公文(通知/通告/通报/请示/函)】、【信函倡议(公开信/倡议书/感谢信/慰问信/宣传稿)】。注意：标题居中；称谓顶格写加冒号；正文每段空2格；落款居右（上一行发文单位，下一行日期如“2025年X月X日”或“XXXX年XX月XX日”）。",
        "格式判断2·只需“标题 + 称谓 + 正文”（无落款）：适用于【现场口头讲话稿、致辞、推介词、主持词】（台下听众就在面前，说完“谢谢大家！”不用在纸尾签日期！）。",
        "格式判断3·只需“标题 + 正文”（无称谓、无落款）：适用于【新闻稿、短评、编者按、简报、经验介绍材料、调研报告正文】以及题干明写【“……发言提纲/汇报要点/思路，不考虑格式”】！",
        "正文黄金三段论（占分85%+）：①开头(2~3行)：简明交代发文背景、现状成就或目的意义（“为深入推进……现就有关事项通知如下：”）；②主体(占80%篇幅)：严格用前置总括词+分条列出材料里挖出的做法/问题/建议；③结尾(1~2行)：针对文种自然收束（通知写“特此通知/望认真落实”、倡议写“让我们携手行动”、讲话写“谢谢大家”）。",
      ],
      pitfalls: [
        "看到题干写“只需列出内容要点/不必拘泥于格式”还花4行写落款日期浪费格子：看清题干要求，省出来的100格全是宝贵采分点！",
        "称谓漏顶格、漏冒号，或者落款把日期写在了单位上面：记住口诀【称谓顶格冒号跟，落款右靠上名下时】！",
        "把公文写成了空洞套话、内容干瘪：格式顶多值3分，内容采分点值17分！绝不可为了华丽寒暄挤占主体要点字数！",
      ],
      memoryHook:
        "信函通知全套穿，讲话无尾媒无头；称谓顶格落款右，正文三段要点足！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">贯彻执行公文五要素版式图 + 三档文种穿衣法则</text>
  <rect x="14" y="26" width="148" height="110" rx="6" fill="#0f172a" stroke="#fb923c" stroke-width="1.2"/>
  <text x="88" y="40" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">关于XX的通知 (居中)</text>
  <text x="22" y="54" font-size="7.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">各相关单位：(顶格+冒号)</text>
  <text x="32" y="67" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">为推进XX工作，现通知如下：</text>
  <text x="32" y="80" font-size="7.2" fill="#f8fafc" font-family="system-ui, sans-serif">一、前置总括词。细节要点…</text>
  <text x="32" y="92" font-size="7.2" fill="#f8fafc" font-family="system-ui, sans-serif">二、前置总括词。细节要点…</text>
  <text x="32" y="104" font-size="7.2" fill="#94a3b8" font-family="system-ui, sans-serif">特此通知。</text>
  <text x="154" y="118" text-anchor="end" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">XX办公室 (居右)</text>
  <text x="154" y="129" text-anchor="end" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">2025年X月X日</text>
  <rect x="172" y="26" width="174" height="32" rx="5" fill="#7c2d12" fill-opacity="0.45" stroke="#fb923c" stroke-width="1"/>
  <text x="180" y="39" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">全套 (标题+称谓+正文+落款)</text>
  <text x="180" y="52" font-size="7.2" fill="#f8fafc" font-family="system-ui, sans-serif">通知/通告/函/公开信/倡议书/宣传稿</text>
  <rect x="172" y="64" width="174" height="32" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
  <text x="180" y="77" font-size="8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">半套 (标题+称谓+正文, 无落款)</text>
  <text x="180" y="90" font-size="7.2" fill="#f8fafc" font-family="system-ui, sans-serif">现场讲话稿/致辞/推介词/主持词</text>
  <rect x="172" y="102" width="174" height="34" rx="5" fill="#1e293b" stroke="#2dd4bf" stroke-width="1"/>
  <text x="180" y="115" font-size="8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">极简 (仅标题+正文)</text>
  <text x="180" y="128" font-size="7.2" fill="#f8fafc" font-family="system-ui, sans-serif">短评/编者按/简报/提纲/经验材料</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "郭熙",
        title: "申论应用文(贯彻执行)全格式汇总：15分钟搞定所有文种",
        platformNote: "B站公开课 · 格式绝不丢1分",
        url: bili("郭熙 贯彻执行 应用文 格式"),
      },
      {
        teacher: "飞扬",
        title: "贯彻执行高分写法：格式判断+主体要点结构化展开",
        platformNote: "B站公开课 · 国考省考通杀",
        url: bili("飞扬 申论 贯彻执行 公文格式"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "申论贯彻执行高频20种应用文格式标准及真题示范",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "公文格式三档速判表与开头结尾套语精选",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-08",
    name: "综合分析“是什么-为什么-怎么办”闭环",
    shortName: "综合分析闭环",
    arm: "shenlun",
    module: undefined,
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.49,
    armTwist: 0.21,
    elevation: -0.52,
    magnitude: 4,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "综合分析",
      "是什么为什么怎么办",
      "总分总",
      "观点评析",
      "现象评价",
      "启示分析",
      "比较分析",
      "辩证看待",
      "亮明态度",
    ],
    linkedShenlunTypes: ["gaikuo", "yingyong"],
    tldr: "遇到让你“谈谈看法/评价某现象/评析某观点”的综合分析题，千万别散漫议论！牢牢锁死黄金三段闭环：【1.总起亮明态度/本质(是什么) → 2.多维拆原因影响正反面(为什么) → 3.落脚对策结论(怎么办)】！",
    plainGuide: {
      intuition:
        "综合分析其实就是“把一段给定资料里零散的评价、原因、利弊、建议，按逻辑严丝合缝拼成一篇微型政论文”！比如题干问你怎么看“网红城市昙花一现”，第一句先定调（既要肯定流量红利，也要警惕短板隐忧），中间写“为什么火、为什么凉（正反分析/原因危害）”，最后收口写“应当如何变流量为留量（对策）”！",
      trigger5s:
        "看见设问【谈谈你对……的看法/见解/评析/认识】或【从……中能获得哪些启示】→ 立刻启动【亮态度(是什么) → 摆理由(为什么) → 给落脚(怎么办)】总分总三步！",
      steps: [
        "第一步·开篇一锤定音（是什么/表态度）：①遇到单一积极/消极现象直接定性（值得肯定/发人深省/亟待警惕）；②遇到争议观点或双刃剑现象（如AI替代人力、夜市经济扰民），必须【辩证客观定调】（如“该观点片面/不完全正确，既看到……也忽视了……”或“是一把双刃剑，应理性看待、趋利避害”）！",
        "第二步·中段多维展开（为什么/占70%分值）：严格从材料中抠出支撑依据——材料有积极意义就写意义，有问题危害就写危害，有深层原因就写原因，【材料给什么要素就展开什么要素】，并用逻辑连接词（“一方面……另一方面……”“其背后原因在于……”）自然串联。",
        "第三步·结尾简洁收束（怎么办/落脚升华）：材料给了明确对策就直接精炼概括；材料没给具体对策，就针对前文问题用1~2句简练对策收尾（“因此，应坚持……推动……”），形成完整逻辑闭环！",
        "第四步·区分“启示类综合分析”：若题干只问“谈谈某地做法给我们带来哪些启示”，本质是【普适化经验概括】，直接“总括句 + 分条写可借鉴的普遍经验（去地名人名）”即可，无需强行三段辩证！",
      ],
      pitfalls: [
        "评析型题目不亮明态度：通篇模棱两可、不敢判断观点对错或片面与否，直接丢掉最关键的“观点明确”3~4分！",
        "无视材料死套“意义+危害+原因+对策”四件套：如果材料里压根没讲危害、全在讲成功原因和意义，硬编一段危害反而画蛇添足丢分——记住【框架是骨架，血肉100%忠于材料】！",
        "把“比较分析题”写成分开两段自说自话：问“对比A地和B地做法的异同”，必须明确列出【相同点】与【不同点（各自侧重）】，绝不能只抄A再抄B！",
      ],
      memoryHook:
        "开篇亮明啥态度，中段据材析原利；结尾对策成闭环，启示专提通用策！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">综合分析黄金“总—分—总”闭环（是什么 · 为什么 · 怎么办）</text>
  <rect x="14" y="34" width="98" height="72" rx="7" fill="#7c2d12" fill-opacity="0.55" stroke="#fb923c" stroke-width="1.2"/>
  <text x="63" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 是什么 (15%)</text>
  <text x="63" y="66" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">亮明核心观点</text>
  <text x="63" y="80" text-anchor="middle" font-size="7.4" fill="#fdba74" font-family="system-ui, sans-serif">肯定/否定/辩证</text>
  <text x="63" y="94" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">1~2句直击本质</text>
  <line x1="114" y1="70" x2="128" y2="70" stroke="#fb923c" stroke-width="1.6"/>
  <polygon points="126,66 126,74 132,70" fill="#fb923c"/>
  <rect x="134" y="34" width="110" height="72" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="189" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 为什么 (65%)</text>
  <text x="189" y="66" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">紧扣材料挖多维依据</text>
  <text x="189" y="80" text-anchor="middle" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">意义 / 问题 / 原因</text>
  <text x="189" y="94" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">材料有啥就展开啥!</text>
  <line x1="246" y1="70" x2="260" y2="70" stroke="#2dd4bf" stroke-width="1.6"/>
  <polygon points="258,66 258,74 264,70" fill="#2dd4bf"/>
  <rect x="266" y="34" width="80" height="72" rx="7" fill="#064e3b" fill-opacity="0.5" stroke="#34d399" stroke-width="1.2"/>
  <text x="306" y="50" text-anchor="middle" font-size="9" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">③ 怎么办 (20%)</text>
  <text x="306" y="66" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">落脚总结对策</text>
  <text x="306" y="80" text-anchor="middle" font-size="7.4" fill="#a7f3d0" font-family="system-ui, sans-serif">简明务实收口</text>
  <text x="306" y="94" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">形成逻辑闭环</text>
  <text x="180" y="132" text-anchor="middle" font-size="8.2" fill="#94a3b8" font-family="system-ui, sans-serif">特殊提醒：遇到“谈启示”不需辩证正反，直接提炼可复制推广的普适经验分条写！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论综合分析满分突破：现象评析与观点评价三步闭环",
        platformNote: "B站公开课 · 国考难题彻底打通",
        url: bili("袁东 申论 综合分析 评析"),
      },
      {
        teacher: "郭熙",
        title: "综合分析总分总逻辑实战：如何紧扣材料不瞎编",
        platformNote: "B站公开课 · 逻辑顺滑阅卷最爱",
        url: bili("郭熙 综合分析 是什么 为什么 怎么办"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考综合分析评析类与启示类真题精选解析",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "综合分析辩证表态句式库与真题高分示范",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  // ============================================================================
  // Tier 3：申论方法论细分专题行星体（6颗 · 中外环）
  // ============================================================================
  {
    id: "sh-09",
    name: "词句理解题“表层解释+多维展开+落脚对策”",
    shortName: "词句理解三步",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.55,
    armTwist: -0.24,
    elevation: 0.59,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "词句理解",
      "谈谈理解",
      "解释含义",
      "表层含义",
      "深层展开",
      "拆词法",
      "定位原句",
      "上下文",
      "国考必考",
    ],
    linkedShenlunTypes: ["gaikuo"],
    tldr: "国考几乎年年必考的“谈谈对划线句子的理解”绝不是只做名词解释！严格走三层阶梯：①先拆词把字面意思讲透(表层释义)；②再回原文上下扫全问题/原因/意义(多维展开)；③最后简洁点出怎么做(落脚对策)！",
    plainGuide: {
      intuition:
        "比如国考让你谈谈对“种下梧桐树，引得凤凰来，更要让凤凰留下来”的理解。小白只解释了一句“要优化环境吸引人才留住人才”就交卷了——300字题只拿了3分！高手会先精准释义这句话，接着立刻把材料里“为什么引不来(痛点)、他们怎么搭环境(做法)、带来了什么好效果(意义)、接下来怎么留人(对策)”全拆开填满300字，拿稳满分！",
      trigger5s:
        "看见题干给出一段带引号的比喻句/哲理句并问“请谈谈你对这句话的理解/解释其含义”→ 立即在材料里【精确定位原句坐标】，再按【拆词释义→回材全要素展开→简短落脚】三步答！",
      steps: [
        "第一步·定位原句 + 拆词破比喻（占20%）：回到材料找到划线句所在段落，紧盯它【紧邻的上一句和下一句】（90%的直接解释就藏在相邻两句里！）；把句中所有比喻词全部翻译成大白话实指（如“梧桐树”=优质营商/产业生态，“凤凰”=高端人才/优质企业）。",
        "第二步·多维深层展开（占65%得分大头）：围绕划线句核心意思，把全篇指定材料里的【表现/问题/原因/做法/积极影响】全数捞出来分层次写清！哪怕句子看着像正面肯定，只要材料提到了背后的隐忧或困境，也必须展开写进中段！",
        "第三步·对策/结论落脚（占15%）：若材料最后给出了未来方向或建议，精炼收尾；若前面已充分写了做法举措，则用1句话总结价值升华收口。",
        "第四步·句式结构清晰化：三层之间用清晰自然段或过渡短语隔开（“这句话是指……具体体现在：一方面……另一方面……因此，我们要……”），严防写成毫无条理的一整块！",
      ],
      pitfalls: [
        "只翻译字面意思不展开材料要素：最惨痛的失分！词句理解题的采分点80%都在“材料里的具体表现、原因、做法和影响”里，绝不是语文课考名词解释！",
        "漏译句子里的【后半句/转折部分】：划线句经常有两层甚至三层意思（如“既要A，又要B”），第一层表层释义时必须把A和B全部拆开解释到位，少拆半句立扣核心分！",
        "只看划线句那一段、不看整则指定材料：国考词句理解往往串联整则甚至两则材料，只扫原句附近两行会漏掉后面4~5个关键得分点！",
      ],
      memoryHook:
        "先找原句拆比喻，前后两句藏真意；全材深挖各要素，结尾对策稳收齐！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">词句理解题三层剥洋葱法（国考高分必杀技）</text>
  <rect x="14" y="28" width="332" height="28" rx="5" fill="#7c2d12" fill-opacity="0.55" stroke="#fb923c" stroke-width="1.2"/>
  <text x="24" y="45" font-size="8.3" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">第1层 · 表层精准释义(20%)：</text>
  <text x="144" y="45" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">定位原句上下行 + 拆解全部比喻与分句实指!</text>
  <rect x="14" y="62" width="332" height="36" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="24" y="77" font-size="8.3" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">第2层 · 全材多维展开(65%大头)：</text>
  <text x="166" y="77" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">把整则指定材料的所有要素一网打尽!</text>
  <text x="24" y="91" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">表现 / 问题困境 / 深层原因 / 具体做法 / 积极意义 → 有啥写啥分层次展开!</text>
  <rect x="14" y="104" width="332" height="28" rx="5" fill="#064e3b" fill-opacity="0.5" stroke="#34d399" stroke-width="1.1"/>
  <text x="24" y="121" font-size="8.3" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">第3层 · 落脚对策结论(15%)：</text>
  <text x="144" y="121" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">提炼材料建议或简明总结收口，绝不烂尾!</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "国考高频词句理解满分拆解：拆词释义与全要素展开",
        platformNote: "B站公开课 · 国考副省/地市常客",
        url: bili("袁东 申论 词句理解 含义"),
      },
      {
        teacher: "飞扬",
        title: "申论“谈谈对一句话的理解”万能三步法实战演练",
        platformNote: "B站公开课 · 彻底告别只翻译字面",
        url: bili("飞扬 申论 词句理解 谈谈理解"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "近十年国考申论词句理解真题与阅卷参考答案集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "词句理解题拆词译比喻技巧与错题复盘集",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-10",
    name: "调研报告与发言提纲结构模板",
    shortName: "调研报告与提纲",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.60,
    armTwist: 0.26,
    elevation: -0.63,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "调研报告",
      "调查报告",
      "发言提纲",
      "汇报提纲",
      "经验交流材料",
      "基本情况",
      "存在问题",
      "对策建议",
      "贯彻执行",
    ],
    linkedShenlunTypes: ["yingyong"],
    tldr: "国省考最爱考的两类硬核事务应用文！调研报告死扣【背景概况→主要成效/做法→存在问题→对策建议】四板块；发言提纲记住【“重内容轻格式”，主抓清晰小标题逻辑层级】！",
    plainGuide: {
      intuition:
        "领导让你写一份《关于县域文旅发展的调研发言提纲》（如本平台申论案例 sl-case-02），领导拿上台是要直接照着念重点的！他不需要你花里胡哨写客套话，他最想要一眼清清楚楚的四个模块：①开头简要亮现状；②先肯定成绩再直面短板；③核心拿出3~4条硬核抓手；④一句有力收尾表态！",
      trigger5s:
        "看见【调研报告、调查问卷情况汇报、座谈会发言提纲、经验介绍材料】→ 立刻划清板块层级，用【一、（一）】或【简洁核心小标题】搭起骨架，把材料要点精准归位！",
      steps: [
        "模板1·调研报告/汇报材料标准四段式：①【标题】：《关于XX情况的调研报告》；②【基本情况/背景】（1段3行）：交代调研对象、目的与总体态势；③【核心主体】：据材料内容分模块设一级小标题——常见为“一、主要成效与做法”“二、存在的突出问题”“三、下一步对策建议”（材料缺哪块就不写哪块！）；④【落款】：正式报告可右置单位日期，写“提纲/要点”可省。",
        "模板2·会议发言提纲/汇报提纲：①【标题】：《关于推动XX发展的发言提纲》；②【称谓】：带“提纲”二字通常可不写称谓落款，写全“各位领导、各位同仁：”亦不扣分（视字数宽松度决定）；③【正文】：开场1~2句切入主题（“围绕本次调研主题，现汇报如下：”），主体分3~5大核心要点并前置精炼总括句，结尾简短呼吁或表态收束。",
        "模板3·经验交流发言稿：多用于先进单位上台传经送宝——开头简要晒亮眼成效（数据说话），主体重点分条拆解“我们是怎么干成的”（做法核心，占75%篇幅），结尾谦虚表态“再接再厉/请大家多提宝贵意见”。",
        "字数与层级控制：这类大应用文通常给450~600字，必须把大板块分成清晰自然段，每个大板块下用“一是……二是……三是……”或“1. 2. 3.”展开，做到层次分明、扫视即懂！",
      ],
      pitfalls: [
        "调研报告把“成绩、问题、建议”全揉成一锅粥写在一起：必须用清晰一级小标题把【成效/问题/建议】彻底物理隔离开！",
        "发言提纲写成了冗长记叙文、满篇口语寒暄：提纲的灵魂是【精炼、骨架硬、逻辑清】，开场寒暄绝不超过2行！",
        "强行凑齐四板块自己瞎编材料里没有的内容：如果给定资料只写了做法没写问题，调研报告就聚焦“背景+主要做法+成效”，绝不要自己凭空捏造几条问题！",
      ],
      memoryHook:
        "调研报告分板块，概况成效问题策；发言提纲骨架硬，小标清晰不啰嗦！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">调研报告 &amp; 发言提纲 黄金模块骨架图</text>
  <rect x="14" y="28" width="164" height="92" rx="6" fill="#7c2d12" fill-opacity="0.45" stroke="#fb923c" stroke-width="1.2"/>
  <text x="96" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">调研报告四板块 (450~600字)</text>
  <text x="22" y="59" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">0. 开头：调研对象与总体态势(3行)</text>
  <text x="22" y="73" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">一、主要成效 / 创新做法</text>
  <text x="22" y="87" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">二、存在的突出短板与症结</text>
  <text x="22" y="101" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">三、下一步改进对策与建议</text>
  <text x="22" y="114" font-size="7.1" fill="#94a3b8" font-family="system-ui, sans-serif">(材料有哪几块就搭哪几块!)</text>
  <rect x="188" y="28" width="158" height="92" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="267" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">发言提纲 / 经验材料</text>
  <text x="196" y="59" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 重内容轻格式：有标题+正文即可</text>
  <text x="196" y="73" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 开场1~2句直奔主题(拒冗长寒暄)</text>
  <text x="196" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 主体：3~5个硬核小标题+分条细节</text>
  <text x="196" y="101" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">• 经验类：做法占75%+数据亮成效</text>
  <text x="196" y="114" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">• 结尾：一句务实表态/呼吁收束</text>
  <text x="180" y="137" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">联动演练：结合本平台申论工作台“县域文旅调研发言提纲(sl-case-02)”实战精练！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "白鹭",
        title: "调研报告与发言提纲高分写法：如何合理分板块不丢逻辑分",
        platformNote: "B站公开课 · 国省考压轴小题必看",
        url: bili("白鹭 申论 调研报告 发言提纲"),
      },
      {
        teacher: "袁东",
        title: "申论大型应用文(调研报告/经验交流材料)真题示范精讲",
        platformNote: "B站公开课 · 600字大应用文拆解",
        url: bili("袁东 申论 调研报告 发言提纲"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考调研报告、经验交流材料与发言提纲真题范本",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "申论大型贯彻执行题结构分块与高分模板汇编",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sh-11",
    name: "倡议书/公开信/宣传稿群众语境切换",
    shortName: "倡议公开信语境",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.64,
    armTwist: -0.27,
    elevation: 0.67,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "倡议书",
      "公开信",
      "宣传稿",
      "推介词",
      "群众语境",
      "感染力",
      "全格式",
      "呼吁号召",
      "第二人称",
      "换位沟通",
    ],
    linkedShenlunTypes: ["yingyong"],
    tldr: "写给老百姓、青年、商户的倡议书/公开信，绝不能打官腔命令人！立刻切换【群众语境】：称谓亲切（广大市民朋友们）、多用“我们/您”、少说“必须严惩”多说“共建共享”、结尾热情号召！",
    plainGuide: {
      intuition:
        "给机关下属发通知可以说“各单位务必于周五前完成整改”，但给社区居民发《垃圾分类倡议书》要是写成“现严令各户必须分类，违者严肃问责”，阅卷人直接扣掉你的【语境身份分】！倡议书和公开信的精髓是“蹲下来和群众拉家常+讲清对他自己有什么好处+温柔有力地发出行动倡议”！",
      trigger5s:
        "看见题干受众为【广大市民、父老乡亲、返乡青年、商户、游客】且文种是【倡议书/公开信/宣传稿/推介词】→ 立刻开启【全格式五要素 + 亲民感染力语境】！",
      steps: [
        "第一步·全格式五要素写满：①【标题】：《关于……的倡议书》或活泼双行/动宾标题（如《文明养宠 共筑和谐家园——致全体社区居民的一封信》）；②【称谓】：亲切顶格（“亲爱的广大市民朋友们：”“各位父老乡亲：”）；③【落款】：右下角写清倡议单位与日期。",
        "第二步·开头共情破冰（先讲“与你有关”）：用温情或生动场景切入，说明当前现状带来的美好愿景或紧迫危害，让群众产生“这事跟我息息相关”的共鸣（“为此，我们向全体居民发出如下倡议：”）。",
        "第三步·主体分条发出具体倡议（带感召力的动宾短句）：每条尽量用【“做……的践行者/宣传者/守护者”】或【“从我做起，……”】等亲和总括句，把材料里的具体做法自然融进老百姓听得懂的行动指南里！",
        "第四步·结尾热情呼吁收束：用简洁有力的号召句结尾（如“一份倡议，一份责任！让我们携起手来，从点滴做起，共同建设美丽家园！”），切忌生硬写“特此通知”！",
      ],
      pitfalls: [
        "写倡议书满篇“强制命令式官腔”：动辄“严厉打击、追究责任、务必贯彻落实”——群众不是你的行政下属，倡议靠的是引导、共鸣和自觉！",
        "只顾抒情煽情、把材料里的干货要点全扔了：切记申论依然按采分点给分！感召力是【包装纸】，里面装的必须还是材料里挖出来的具体举措与政策干货！",
        "公开信/感谢信忘记根据对象换称谓和人称：给返乡大学生写信称“广大青年学子”，正文多用“你我/大家”，切忌出现第三人称“广大青年应该……”。",
      ],
      memoryHook:
        "面对群众收官腔，标题称谓落款全；共情开头讲切身，热情号召融干货！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">倡议书 / 公开信 / 宣传稿：机关语境 → 群众语境切换板</text>
  <rect x="14" y="28" width="142" height="86" rx="6" fill="#7f1d1d" fill-opacity="0.4" stroke="#f87171" stroke-width="1.2"/>
  <text x="85" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">✗ 错误：冰冷官腔命令</text>
  <text x="22" y="60" font-size="7.5" fill="#fef2f2" font-family="system-ui, sans-serif">• 各居民务必高度重视</text>
  <text x="22" y="75" font-size="7.5" fill="#fef2f2" font-family="system-ui, sans-serif">• 严禁乱扔，违者严惩</text>
  <text x="22" y="90" font-size="7.5" fill="#fef2f2" font-family="system-ui, sans-serif">• 第三人称“群众应当”</text>
  <text x="22" y="105" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• 结尾生硬写“特此通知”</text>
  <line x1="160" y1="71" x2="184" y2="71" stroke="#fb923c" stroke-width="1.8"/>
  <polygon points="182,66 182,76 189,71" fill="#fb923c"/>
  <rect x="192" y="28" width="154" height="86" rx="6" fill="#064e3b" fill-opacity="0.48" stroke="#34d399" stroke-width="1.2"/>
  <text x="269" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">✓ 高分：亲民感染力语境</text>
  <text x="200" y="60" font-size="7.5" fill="#ecfdf5" font-family="system-ui, sans-serif">• 亲爱的市民朋友们：(亲切)</text>
  <text x="200" y="75" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 做绿色生活的践行者/示范者</text>
  <text x="200" y="90" font-size="7.5" fill="#ecfdf5" font-family="system-ui, sans-serif">• 多用“我们/您”+ 融全材料干货</text>
  <text x="200" y="105" font-size="7.5" fill="#6ee7b7" font-family="system-ui, sans-serif">• 结尾：让我们携手共筑美好家园!</text>
  <text x="180" y="135" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">切记：倡议书/公开信均属全套五要素格式，落款居右写明发文主体与日期！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "白鹭",
        title: "申论倡议书、公开信与推介词高分写法：如何写出感染力",
        platformNote: "B站公开课 · 语境切换一听就懂",
        url: bili("白鹭 申论 倡议书 公开信 宣传稿"),
      },
      {
        teacher: "郭熙",
        title: "应用文写作专项：宣传稿与公开信格式范例精讲",
        platformNote: "B站公开课 · 省考高频应用文",
        url: bili("郭熙 倡议书 公开信 宣传稿"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国省考倡议书、公开信、文旅推介词历年高分范文汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "面向群众类公文亲和开头结尾与号召句式精选",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-12",
    name: "编者按/短评/简报精炼提纲写法",
    shortName: "编者按短评简报",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.69,
    armTwist: 0.29,
    elevation: -0.71,
    magnitude: 3,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "编者按",
      "短评",
      "时评",
      "简报",
      "导语",
      "新闻稿",
      "案例简介",
      "小标题",
      "极简格式",
      "高度凝练",
    ],
    linkedShenlunTypes: ["yingyong"],
    tldr: "国考最爱出新奇轻巧文种！记住三大速写密码：【编者按】= 前面加“编者按：”简述背景意义+高度提炼全文精髓+引导阅读；【短评】= 精准标题+夹叙夹议(评析闭环)；【简报】= 醒目主标题+导语概况+分条亮做法成效！",
    plainGuide: {
      intuition:
        "遇到没见过的“编者按、导语、微评论、简报、展板文案”千万别吓傻！它们全属于【无称谓、无落款的极简媒体文书】：比如【编者按】就是报社编辑放在精彩报道最前面的一小段“推荐语+内容精华剧透”，把后面几则材料的共性亮点浓缩成200~300字，最后来一句“本期推出相关报道，以飨读者/供各地参考借鉴”就满分了！",
      trigger5s:
        "看见【编者按、短评、时评、工作简报、新闻导语、推介展板文案】→ 立刻丢掉复杂公文称谓落款，把95%篇幅砸给【醒目标题 + 高度凝练核心干货】！",
      steps: [
        "文种1·编者按（国考高频创新题）：①格式：第一行直接顶格或空两格写【编者按：】紧接正文（若字数300+可分2~3小段，不需要落款）；②内容结构：开篇交代时代背景与主题意义 → 中段高度提炼所推介案例的共性做法/核心经验 → 结尾引导推荐（“本期编发有关做法，以供交流借鉴”）。",
        "文种2·短评 / 时评（微型大作文，通常350~500字）：①必拟一个【观点鲜明、带感染力】的居中标题（切忌平淡如“关于XX的短评”！）；②正文结构就是【综合分析闭环】：简述热点事实并亮明观点 → 深入剖析原因/价值/危害 → 指出破解方向与升华号召。",
        "文种3·工作简报 / 新闻通稿：①【标题】：精准醒目（可双行或概括式，如《多措并举提效能 数字赋能惠民生——XX街道基层治理工作简报》）；②【导语段】：用1~2句交代时间、主体、总体动作与核心数据成效；③【主体】：按“一、二、三”浓缩具体做法与亮点；④【尾段】：简述下一步打算或经验推广价值。",
        "文种4·导语 / 内容摘要 / 展板小标题：字数极少（150~250字），必须做到【一字不废】，狂删修饰词，把材料里所有最值钱的高频关键词全部串成流畅短句！",
      ],
      pitfalls: [
        "短评标题起得毫无观点像普通报告：短评的标题必须有锋芒和态度（如《让“微改造”托起城市“大幸福”》），平淡标题立失亮点分！",
        "编者按写成流水账事无巨细复述故事：编者按定位是“站在编辑高视角提纲挈领、画龙点睛”，必须高度概括并带推荐引导语！",
        "给新闻稿/简报硬塞“各位领导：”“此致敬礼”：媒体发布类与简报类文书面向不特定公众或作为内部情况快报，绝不写书信称谓和致敬语！",
      ],
      memoryHook:
        "编者按里浓缩精，引导阅读画龙睛；短评亮剑带锐气，简报导语亮实绩！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">轻巧创新应用文三剑客（无称谓无落款 · 全力拼干货）</text>
  <rect x="12" y="28" width="108" height="88" rx="6" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 编者按</text>
  <text x="20" y="59" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">开头：编者按：紧接文</text>
  <text x="20" y="73" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 背景意义点题</text>
  <text x="20" y="87" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 提炼案例共性精髓</text>
  <text x="20" y="101" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">• 尾句推荐阅读借鉴</text>
  <rect x="126" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 短评 / 时评</text>
  <text x="134" y="59" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">标题：必须鲜明带观点!</text>
  <text x="134" y="73" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 简述热点+亮明态度</text>
  <text x="134" y="87" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 夹叙夹议析原因利弊</text>
  <text x="134" y="101" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">• 落脚破局对策与号召</text>
  <rect x="240" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">③ 简报 / 新闻稿</text>
  <text x="248" y="59" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">标题：亮亮点抓眼球</text>
  <text x="248" y="73" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 导语：概况+核心数据</text>
  <text x="248" y="87" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 主体：分条硬核做法</text>
  <text x="248" y="101" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">• 结尾：成效与推广展望</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">共同铁律：极简版式省格子，把 95% 篇幅全部留给精准凝练的核心要点！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "飞扬",
        title: "国考创新应用文专攻：编者按、短评与简报一课拿下",
        platformNote: "B站公开课 · 国考高分拉分专项",
        url: bili("飞扬 申论 编者按 短评 简报"),
      },
      {
        teacher: "袁东",
        title: "申论短评与工作简报满分示范：拟题技巧与导语写法",
        platformNote: "B站公开课 · 真题演练超透彻",
        url: bili("袁东 申论 短评 简报 编者按"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考编者按、短评、简报及导语历年真题范文",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "创新公文题型拆解与高分标题拟定词库",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sh-13",
    name: "大作文三大分论点平行与递进拆解",
    shortName: "大作文分论拆解",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.73,
    armTwist: -0.30,
    elevation: 0.74,
    magnitude: 3,
    frequencyTag: "提分命脉",
    matchKeywords: [
      "分论点",
      "平行式",
      "递进式",
      "二元辩证",
      "意义分论点",
      "对策分论点",
      "主体拆分",
      "材料找分论点",
      "段首句",
      "论证展开",
    ],
    linkedShenlunTypes: ["zuowen"],
    tldr: "写大作文凑不出3个高质量分论点？别硬憋！按【材料逻辑自然切分】优先，其次套四大拆解公式：二元三步法（A、B、A+B协同）、价值/对策平行法、小中大递进法！",
    plainGuide: {
      intuition:
        "写大作文最痛苦的就是憋出1个分论点后，第2、第3个开始车轱辘话重复！其实拆解分论点有四把现成手术刀：比如考二元关系题“有为政府与有效市场”（见本平台 sl-case-03），天生就是绝妙三段——①有为政府定规矩托底线；②有效市场强配置激活力；③双轮协同破堵点促转化！绝不交叉、逻辑滴水不漏！",
      trigger5s:
        "确定总论点后，先扫一遍全套卷子各则材料主题 → 能直接从材料提炼3条最佳；若材料散乱，立刻套用【二元三段 / 三大主体 / 思想-制度-技术 / 个人-社会-国家】四把刀！",
      steps: [
        "刀法1·二元关系黄金三段（最稳一类文结构）：题干给“A与B”（如守正与创新、快与慢、政府与市场）⇒ ①分论点1：单独写深 A 的核心价值与发力点；②分论点2：单独写透 B 的不可或缺与落脚点；③分论点3：写 A 与 B 双向奔赴、辩证统一如何1+1>2！",
        "刀法2·对策/要素平行拆解（策论文最稳）：按全卷材料侧重拆成3个互不重叠的维度，如【制度筑基（完善机制）+ 科技/产业赋能（激发活力）+ 人才/文化润心（久久为功）】或【政府引导 + 企业主体 + 群众参与】。",
        "刀法3·“是什么—为什么—怎么办”/“由小到大”递进拆解：政论文可按【对个人安身立命 → 对社会和谐向善 → 对国家民族复兴】三层递进，格局层层拔高，极具气势！",
        "刀法4·单段240字黄金五步写法（彻底治好没话写）：①【段首亮明分论点(25字)】；②【阐释道理/正反对比(65字)】；③【嵌入材料案例+自己储备案例，重分析轻复述(95字)】；④【点出深层意义或对策抓手(35字)】；⑤【回扣总论点收束本段(20字)】！",
      ],
      pitfalls: [
        "三个分论点逻辑交叉打架：比如分论点一写“加强政府治理”，分论点二写“强化行政监管”，本质是一回事，阅卷人立刻觉得你思想贫瘠！",
        "把材料案例原封不动大段照抄充字数：引用材料案例最多【2~3句高度浓缩】并马上分析它如何印证你的分论点，抄一整段直接降档！",
        "分论点段首句藏在段落中间：必须放在每段【第一句话】，且句式尽量整齐对仗（如均以核心词开头或动宾排比），让阅卷人3秒扫完三个亮点！",
      ],
      memoryHook:
        "二元就拆A、B、合，平行不重按维割；段首亮剑理加例，浓缩分析莫照抄！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">大作文分论点三把手术刀 + 单段 240 字黄金五步结构</text>
  <rect x="12" y="28" width="108" height="60" rx="6" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.2"/>
  <text x="66" y="42" text-anchor="middle" font-size="8.4" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 二元关系三段</text>
  <text x="20" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">分1：聚焦 A 的核心价值</text>
  <text x="20" y="69" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">分2：聚焦 B 的关键发力</text>
  <text x="20" y="82" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">分3：A+B 双向协同升华</text>
  <rect x="126" y="28" width="108" height="60" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="180" y="42" text-anchor="middle" font-size="8.4" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 多维平行拆解</text>
  <text x="134" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 维度：制度 / 科技 / 文化</text>
  <text x="134" y="69" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 主体：政府 / 市场 / 社会</text>
  <text x="134" y="82" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">铁律：互不重叠、全出材料!</text>
  <rect x="240" y="28" width="108" height="60" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="294" y="42" text-anchor="middle" font-size="8.4" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 小中大递进式</text>
  <text x="248" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">层1：于个体(安身立命)</text>
  <text x="248" y="69" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">层2：于社会(治理向善)</text>
  <text x="248" y="82" font-size="7.4" fill="#e9d5ff" font-family="system-ui, sans-serif">层3：于国家(民族复兴)</text>
  <rect x="12" y="96" width="336" height="40" rx="6" fill="#0f172a" stroke="#2dd4bf" stroke-width="1"/>
  <text x="180" y="111" text-anchor="middle" font-size="8.2" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">单段240字五步流：段首亮句(25) → 说理(65) → 浓缩例析(95) → 抓手(35) → 回扣(20)</text>
  <text x="180" y="127" text-anchor="middle" font-size="7.5" fill="#94a3b8" font-family="system-ui, sans-serif">严防照抄大段材料！用 2 句浓缩案例 + 3 句扣题深度分析，立刻拉开分差！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论大作文分论点提炼与论证段落展开实战精讲",
        platformNote: "B站公开课 · 治好大作文没话写",
        url: bili("袁东 大作文 分论点 论证展开"),
      },
      {
        teacher: "飞扬",
        title: "大作文平行与递进分论点拆解：如何做到段段紧扣材料",
        platformNote: "B站公开课 · 高分范文逐段拆解",
        url: bili("飞扬 申论 大作文 分论点"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考大作文三大分论点拆解思路与范文段落精选",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "申论大作文分论点四套拆解模型与论证例析模板",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-14",
    name: "基层治理与数字赋能高频专题库",
    shortName: "基层治理数字赋能",
    arm: "shenlun",
    module: undefined,
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.77,
    armTwist: 0.31,
    elevation: -0.77,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "基层治理",
      "数字赋能",
      "一网统管",
      "街乡吹哨",
      "未诉先办",
      "基层减负",
      "多元共治",
      "枫桥经验",
      "网格化",
      "智慧城市",
    ],
    linkedShenlunTypes: ["gaikuo", "duice", "zuowen"],
    tldr: "近五年国省考申论最高频头号主题！备考直接背牢五组高分专题词汇与逻辑链：【一网统管破壁垒 + 权责清单吹哨闭环 + 未诉先办技术温度 + 基层减负增效 + 多元共治枫桥经验】！",
    plainGuide: {
      intuition:
        "基层是国家治理的“最后一公里”，也是申论最爱出的民生考题（如本平台申论案例 sl-case-01 青川街道）。出题人围绕基层治理反复考的就两对矛盾：①【上面千条线，下面一根针】→ 破局靠“明晰权责清单 + 基层减负 + 街乡吹哨部门报到”；②【冷冰冰的算法 vs 有温度的服务】→ 破局靠“数字赋能不替代人文关怀，推动从接诉即办向未诉先办升级”！",
      trigger5s:
        "拿到基层社区、老旧小区、物业纠纷、智慧政务、指尖上的形式主义材料 → 立刻调出【基层治理五维词库与辩证金句】！",
      steps: [
        "痛点诊断词库：九龙治水/条块分割、数据孤岛/信息壁垒、权责失衡/小马拉大车、指尖上的形式主义(多头填表留痕)、响应滞后/推诿扯皮、数字鸿沟(老年人办事难)。",
        "核心做法词库：①【数字底座】：一网统管、一网通办、数据多跑腿群众少跑路、物联感知分级预警、从“接诉即办”迈向“未诉先办”；②【机制协同】：权责清单、“街乡吹哨、部门报到”、发现—派单—处置—反馈全流程闭环；③【多元共治】：党建引领、新时代“枫桥经验”、吸纳外卖骑手等新就业群体担任网格哨兵、积分激励共建共治共享。",
        "辩证升华观点（大作文一类文神句）：技术是手段，民生是目的；既要发挥大数据、AI的【治理精度】，更要守住面向高龄独居老人等特殊群体的【民生温度】，让科技为基层真减负、真赋能，而不是增添新的“指尖负担”！",
        "典型案例储备：北京“接诉即办”12345市民热线改革、浙江“枫桥经验”与“最多跑一次”、上海城市运行“一网统管”、多地整治“指尖上的形式主义”为村社减负增效。",
      ],
      pitfalls: [
        "把“数字赋能”吹成万能神药：高阶申论常考【技术赋能的边界与温度】，若材料里提到老年人不会扫码、干部天天手机打卡，必须辩证写出“既要智能高效，也要兜底适老、防止指尖形式主义”！",
        "基层治理对策只谈政府大包大揽：现代基层治理强调【党委领导、政府负责、民主协商、社会协同、公众参与】，绝不能漏掉居民自治与社会多元力量参与！",
        "背了案例不会紧扣本题：引用“枫桥经验/接诉即办”只需20字精准点题，必须迅速拉回本套卷子的具体材料语境！",
      ],
      memoryHook:
        "一网统管破孤岛，吹哨报到权责明；未诉先办有温度，减负共治枫桥兴！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">申论头号专题：基层治理 × 数字赋能五维高分语料网</text>
  <rect x="14" y="28" width="106" height="44" rx="6" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.1"/>
  <text x="67" y="42" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 破数据孤岛</text>
  <text x="67" y="56" text-anchor="middle" font-size="7.3" fill="#f8fafc" font-family="system-ui, sans-serif">一网统管 / 一屏统览</text>
  <text x="67" y="67" text-anchor="middle" font-size="7.1" fill="#cbd5e1" font-family="system-ui, sans-serif">数据多跑路群众少跑腿</text>
  <rect x="127" y="28" width="106" height="44" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.1"/>
  <text x="180" y="42" text-anchor="middle" font-size="8.2" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 明权责闭环</text>
  <text x="180" y="56" text-anchor="middle" font-size="7.3" fill="#f8fafc" font-family="system-ui, sans-serif">街乡吹哨 · 部门报到</text>
  <text x="180" y="67" text-anchor="middle" font-size="7.1" fill="#cbd5e1" font-family="system-ui, sans-serif">破小马拉大车与推诿</text>
  <rect x="240" y="28" width="106" height="44" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="293" y="42" text-anchor="middle" font-size="8.2" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">③ 精度与温度</text>
  <text x="293" y="56" text-anchor="middle" font-size="7.3" fill="#f8fafc" font-family="system-ui, sans-serif">接诉即办→未诉先办</text>
  <text x="293" y="67" text-anchor="middle" font-size="7.1" fill="#cbd5e1" font-family="system-ui, sans-serif">适老兜底 · 防指尖负担</text>
  <rect x="14" y="80" width="160" height="48" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.1"/>
  <text x="94" y="95" text-anchor="middle" font-size="8.4" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">④ 多元共治 · 新枫桥</text>
  <text x="94" y="109" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">党建引领 + 议事协商 + 积分激励</text>
  <text x="94" y="121" text-anchor="middle" font-size="7.3" fill="#a7f3d0" font-family="system-ui, sans-serif">吸纳骑手等新就业群体当哨兵</text>
  <rect x="186" y="80" width="160" height="48" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1.1"/>
  <text x="266" y="95" text-anchor="middle" font-size="8.4" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">⑤ 基层减负增效</text>
  <text x="266" y="109" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">严控多头重复填表与过度留痕</text>
  <text x="266" y="121" text-anchor="middle" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">让干部腾出精力真下沉服务群众</text>
  <text x="180" y="142" text-anchor="middle" font-size="7.8" fill="#94a3b8" font-family="system-ui, sans-serif">实战关联：搭配本平台 sl-case-01 青川街道真题，直接炼成肌肉记忆！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论高频母题专题：基层治理与数字赋能高分语料精讲",
        platformNote: "B站公开课 · 国省考最稳热点",
        url: bili("袁东 申论 基层治理 数字赋能"),
      },
      {
        teacher: "白鹭",
        title: "基层微治理、减负与枫桥经验申论范文精析",
        platformNote: "B站公开课 · 乡镇/地市卷必刷",
        url: bili("白鹭 申论 基层治理 减负"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "申论基层治理、一网统管与新时代枫桥经验专题语料库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "基层治理高频痛点与规范对策万能组合词典",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 4：申论方法论外环边疆细节微星（5颗 · 外环）
  // ============================================================================
  {
    id: "sh-15",
    name: "文旅融合与乡村振兴申论素材转化",
    shortName: "文旅与乡村振兴",
    arm: "shenlun",
    module: undefined,
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.82,
    armTwist: -0.34,
    elevation: 0.81,
    magnitude: 2,
    frequencyTag: "高频必考",
    matchKeywords: [
      "文旅融合",
      "乡村振兴",
      "流量变留量",
      "网红城市",
      "三产融合",
      "土特产",
      "非遗活化",
      "千万工程",
      "青年返乡",
      "县域经济",
    ],
    linkedShenlunTypes: ["yingyong", "zuowen"],
    tldr: "省考联考与乡镇卷出题率极高的两大民生热土！文旅融合抓【破同质化 + 业态沉浸体验 + 诚信服务让“流量变留量”】；乡村振兴抓【产业(土特产三产融合)+ 人才(新农人返乡)+ 文化生态(千万工程)】！",
    plainGuide: {
      intuition:
        "这两年哈尔滨、淄博、天水、贵州村超、泉州簪花轮番火出圈，申论最爱问你“怎么防止网红变长红/一阵风凉掉”？核心答案就三招：①别干千城一面的烤肠小吃街，深挖本地独有文化非遗 IP（以文塑旅）；②延长停留时间做夜经济、研学、康养新业态（流量变留量）；③严打宰客乱涨价，用口碑和服务留住回头客！",
      trigger5s:
        "看见【县域古镇同质化、网红打卡昙花一现、农产品卖不上价、空心村缺年轻人、非遗传承断层】→ 立刻调用【文旅三升级 + 乡村五大振兴】素材库！",
      steps: [
        "文旅融合·三大高分抓手：①【深挖特色破同质】：坚持“以文塑旅、以旅彰文”，活化非遗民俗与红色文化，打造差异化地域IP，告别“千镇一面”；②【丰富业态变留量】：从单一“门票经济/走马观花”升级为“沉浸式夜游 + 特色民宿 + 农文体旅融合 + 文创衍生”，拉长消费链条；③【诚信监管优体验】：完善智慧交通停车配套，严打宰客欺客，以“宠客温度”和过硬口碑赢得长红！",
        "乡村振兴·五大支柱（紧扣“千万工程”经验）：①【产业振兴(重中之重)】：做好“土特产”文章，延长精深加工链条，推动农文旅【一二三产业融合】、农村电商直播与地理标志品牌打造；②【人才振兴】：畅通“新农人/农创客/返乡青年”引育通道；③【文化与生态】：守住乡愁村落肌理，推进人居环境整治与绿水青山转化“金山银山”(两山论)。",
        "素材转化金句（拒绝假大空）：如“热度是一时的风口，品质才是长久的口碑；唯有深耕文化底蕴、补齐服务短板，方能让一城‘流量’沉淀为发展‘留量’”；“乡村振兴既要塑形，更要铸魂；既要鼓起农民的‘钱袋子’，也要富足乡村的‘精气神’”！",
        "典型案例点题储备：浙江“千万工程”久久为功、淄博/哈尔滨以真诚服务和诚信监管破圈、贵州“村BA/村超”群众主体燃爆农文体旅融合、安吉余村生态变现。",
      ],
      pitfalls: [
        "乡村振兴只谈修路发钱，漏掉【产业造血与内生动力】：输血只能解一时之渴，必须突出特色产业品牌化、联农带农利益联结机制和激发农民主体意识！",
        "文旅融合脱离商业规律空谈情怀：要兼顾【文化保护与市场化运营】（如创新投融资、引入专业运营团队、防止一哄而上盲目举债建仿古街烂尾）！",
        "堆砌网红城市名字却不分析背后共通机制：大作文写淄博、村超时，必须落脚提炼出“诚信治理、群众首创、文化认同”等可推广深层规律！",
      ],
      memoryHook:
        "文旅破同挖特色，业态升级变留量；乡村产业土特产，千万工程新农人！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">文旅融合(流量→留量) &amp; 乡村振兴(千万工程) 高分素材库</text>
  <rect x="14" y="28" width="162" height="88" rx="6" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.2"/>
  <text x="95" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 文旅融合 · 流量变留量</text>
  <text x="22" y="59" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 以文塑旅：活化非遗IP破同质</text>
  <text x="22" y="73" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">• 业态升级：门票经济→沉浸夜游</text>
  <text x="22" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 市场运营：专业团队防盲目烂尾</text>
  <text x="22" y="101" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">• 口碑留客：智慧配套+严打宰客</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">② 乡村振兴 · 造血与铸魂</text>
  <text x="194" y="59" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 产业：土特产深加工+三产融合</text>
  <text x="194" y="73" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 人才：引育新农人与返乡青创</text>
  <text x="194" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 生态：“千万工程”+两山转化</text>
  <text x="194" y="101" font-size="7.5" fill="#a7f3d0" font-family="system-ui, sans-serif">• 案例：村超/安吉余村/地标电商</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">联动演练：本平台 sl-case-02 县域文旅调研发言提纲直接演练全套高频词！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "白鹭",
        title: "申论必背热门专题：文旅融合出圈与乡村振兴写作素材",
        platformNote: "B站公开课 · 省考/乡镇卷高频命题",
        url: bili("白鹭 申论 文旅融合 乡村振兴"),
      },
      {
        teacher: "飞扬",
        title: "从流量到留量：文旅经济申论大作文立意与案例转化",
        platformNote: "B站公开课 · 2025/2026时政爆款",
        url: bili("飞扬 申论 文旅 乡村振兴"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "乡村振兴、千万工程与文旅融合申论历年真题及范文集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "县域文旅经济与农文旅融合申论高频语料与金句库",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sh-16",
    name: "营商环境与有为政府有效市场专题",
    shortName: "营商环境双轮",
    arm: "shenlun",
    module: undefined,
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: 0.35,
    elevation: -0.84,
    magnitude: 2,
    frequencyTag: "高频必考",
    matchKeywords: [
      "营商环境",
      "有为政府",
      "有效市场",
      "放管服",
      "无事不扰",
      "有求必应",
      "民营经济",
      "新质生产力",
      "全国统一大市场",
      "亲清政商",
    ],
    linkedShenlunTypes: ["duice", "zuowen"],
    tldr: "国考副省级与经济强省申论王牌专题！吃透【“放得活”+“管得住”】辩证法：政府做到“无事不扰、有求必应、不越位不缺位”，市场发挥资源配置决定性作用，双轮协同激发新质生产力！",
    plainGuide: {
      intuition:
        "“有为政府”和“有效市场”就像一场精彩的足球赛（见本平台申论大作文案例 sl-case-03）：企业是场上拼抢进球的【运动员】（有效市场），政府是定规则、修草坪、吹黑哨、保医疗的【裁判员和场地管家】（有为政府）！政府既不能自己穿球鞋下场抢企业球（越位乱干预），也不能看着黑哨垄断横行不管（缺位不作为）！",
      trigger5s:
        "看见【企业审批繁琐、政策落地打折、民营企业融资难、地方保护壁垒、新业态包容审慎监管、新质生产力】→ 立刻调出【有为+有效双轮话语体系】！",
      steps: [
        "有为政府核心表达（定规矩、优生态、托底线）：①【政务减负】深化“放管服”与“高效办成一件事”，推动惠企政策【免申即享】；②【法治公平】破除隐性门槛与地方保护，构建【全国统一大市场】，严格保护知识产权与民企产权；③【执法温度】对新兴未来产业实行【包容审慎监管】与“首违不罚”，推行“综合查一次”，做到【无事不扰、有求必应】、构建【亲清政商关系】。",
        "有效市场核心表达（强配置、重主体、促竞争）：充分发挥市场在资源配置中的【决定性作用】，强化【企业科技创新主体地位】，让资本、技术、数据等要素顺畅流动，以公平优胜劣汰激发经营主体内生动力与企业家精神！",
        "双向协同高阶切入（大作文第三分论点绝杀）：产学研深度融合畅通科技成果转化“最初一公里”与“最后一公里”；政府建共性技术平台/耐心资本引导基金，市场牵引应用场景与商业化落地，实现“放得活”与“管得住”辩证统一！",
        "高频金句储备：“水深则鱼悦，城强则贾兴。法治是最好的营商环境”；“政府之‘有为’不在包办代替，而在定好规矩、搭好舞台、护好底线；市场之‘有效’不在野蛮生长，而在公平竞争、激发活力、精准配置”！",
      ],
      pitfalls: [
        "把“有为政府”写成“事无巨细替企业拍板决策”：那是计划经济越位老路！政府应坚决守住边界——市场能干好的交还给市场，市场失灵处政府精准补位！",
        "遗漏二十届三中全会最新提法：务必用准确表述——市场在资源配置中起【决定性作用】（绝不写“基础性作用”！），构建【高水平社会主义市场经济体制】与【高效办成一件事】！",
        "只谈大企业忽视中小微与民营经济：民营经济贡献了“五六七八九”，营商环境题一定要紧扣纾困中小微、解决融资难贵、清理拖欠账款等实操痛点！",
      ],
      memoryHook:
        "裁判护场企冲锋，放得活来管得住；免申即享亲清风，法治最优营商路！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">营商环境高分模型：有为政府 × 有效市场 双轮协同引擎</text>
  <rect x="14" y="28" width="144" height="84" rx="7" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.2"/>
  <text x="86" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">有为政府 (管得住·托底)</text>
  <text x="22" y="58" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 定规矩：统一大市场+护产权</text>
  <text x="22" y="72" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">• 优生态：免申即享/无事不扰</text>
  <text x="22" y="86" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 有温度：包容审慎+首违不罚</text>
  <text x="22" y="100" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">• 守边界：不越位、不缺位</text>
  <circle cx="180" cy="70" r="16" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
  <text x="180" y="68" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">双轮</text>
  <text x="180" y="78" text-anchor="middle" font-size="7.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">协同</text>
  <rect x="202" y="28" width="144" height="84" rx="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="274" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">有效市场 (放得活·激活)</text>
  <text x="210" y="58" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 资源配置起【决定性作用】</text>
  <text x="210" y="72" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">• 强化企业科技创新主体地位</text>
  <text x="210" y="86" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 畅通要素流动与产学研转化</text>
  <text x="210" y="100" font-size="7.4" fill="#7dd3fc" font-family="system-ui, sans-serif">• 弘扬企业家精神与耐心资本</text>
  <text x="180" y="135" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">实战关联：搭配本平台 sl-case-03 申论大作文真题，亲手打磨一类政论文！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "袁东",
        title: "申论经济类核心专题：营商环境、有为政府与新质生产力",
        platformNote: "B站公开课 · 副省/省考重头戏",
        url: bili("袁东 申论 营商环境 有为政府 有效市场"),
      },
      {
        teacher: "郭熙",
        title: "优化营商环境与民营经济申论高分对策与政论范文",
        platformNote: "B站公开课 · 三中全会热点直击",
        url: bili("郭熙 申论 营商环境 市场 政府"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "营商环境、放管服与有为政府有效市场申论专题汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "经济高质量发展与政商关系高频政论金句集",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-17",
    name: "申论方格纸25×N精准控字与标点占格",
    shortName: "方格纸控字规范",
    arm: "shenlun",
    module: undefined,
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.90,
    armTwist: -0.36,
    elevation: 0.87,
    magnitude: 2,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "方格纸",
      "字数控制",
      "标点占格",
      "25乘N",
      "数字占格",
      "超字数扣分",
      "字数不够",
      "答题卡规范",
      "卷面规范",
    ],
    linkedShenlunTypes: ["gaikuo", "yingyong", "zuowen"],
    tldr: "申论答题纸每行固定 25 个方格（25×N），字数限制全部【包含标点与序号】！牢记标点与数字占格规矩、提前算好每段占几行，绝不在最后 2 行被迫写蚂蚁字或少字扣惨分！",
    plainGuide: {
      intuition:
        "国省考标准申论答题纸几乎全是每行 25 格：4行正好100字、10行正好250字、40行正好1000字！考前拿真方格纸模拟过“规划行数”的考生，大作文每一段正好落点在标红的 1000 字线往后第 3~5 行（1075~1125字），工整饱满像印刷品；没规划的考生写到第3分论点发现只剩3行格子，被迫草草收尾痛失 6 分！",
      trigger5s:
        "落笔写进答题卡前 5 秒先做【行数预算】！（例：250字概括题 = 10行，若有5条则平均每条占2行；大作文1000~1200字 = 42~46行，开头6行+三分论点各10行+结尾6行！）",
      steps: [
        "规范1·字数红线铁律：①小题写“不超过250字”→ 最佳落在【220~250字】（填满90%~100%格，绝对不超最后1格！）；②大作文写“1000~1200字”→ 最佳落在【1050~1150字】（稳跨1000字刻度线后4~6行，既不欠字也不爆格！）。",
        "规范2·标点占格四原则：①逗号、句号、顿号、分号、冒号、问号、叹号各【独立占1格】；②破折号（——）、省略号（……）各【占2格】；③行首禁落孤标点：除左引号/左括号/左书名号外，句号逗号问号等【不得出现在一行最开头第1格】，应挤在上一行末尾格右下角外侧！④引号配逗号/句号（如“。”“，”）可并占1格省字数。",
        "规范3·数字、字母与序号占格：①两位阿拉伯数字（如“25”“80”）或两个英文字母（如“AI”“5G”）【合占1格】；②四位年份（如“2025”）占2格；③序号如“1.”“一、”通常占1~2格，保持全文一致即可！",
        "规范4·严控涂改保卷面：写错字只需用笔【轻轻斜划一或两道删除线】，绝不要把错字涂成一个大黑煤球！尽量不写连笔草书，字占方格中间 70%~80% 最显清秀！",
      ],
      pitfalls: [
        "误以为字数限制“不算标点符号”：大错！国省考答题卡直接按【方格总数】印好红字标尺，标点、空格、段落末尾空出来的半行全算占了格子！",
        "大作文分太多细碎小段导致浪费100+空余格：段落末尾留白也会把你的字推过1200字底线，因此五段或六段最省格也最美观！",
        "写完小题发现还多出1个核心得分点塞不下了，直接写到方格框外空白边上：扫描仪切图可能把框外字直接截断，务必提前打好草稿控字！",
      ],
      memoryHook:
        "一行二十五格算，大作先划行预算；行首不落孤标点，两数一格错轻划！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">申论 25×N 方格纸实战控字与标点占格规范示范</text>
  <g transform="translate(22, 28)">
    <rect x="0" y="0" width="24" height="24" fill="#0f172a" stroke="#475569"/>
    <rect x="24" y="0" width="24" height="24" fill="#0f172a" stroke="#475569"/>
    <rect x="48" y="0" width="24" height="24" fill="#1e293b" stroke="#fb923c"/>
    <text x="60" y="16" text-anchor="middle" font-size="9" fill="#f8fafc" font-family="system-ui, sans-serif">20</text>
    <rect x="72" y="0" width="24" height="24" fill="#1e293b" stroke="#fb923c"/>
    <text x="84" y="16" text-anchor="middle" font-size="9" fill="#f8fafc" font-family="system-ui, sans-serif">25</text>
    <rect x="96" y="0" width="24" height="24" fill="#1e293b" stroke="#475569"/>
    <text x="108" y="16" text-anchor="middle" font-size="9.5" fill="#f8fafc" font-family="system-ui, sans-serif">年</text>
    <rect x="120" y="0" width="24" height="24" fill="#1e293b" stroke="#38bdf8"/>
    <text x="132" y="16" text-anchor="middle" font-size="9" fill="#7dd3fc" font-family="system-ui, sans-serif">，</text>
    <rect x="144" y="0" width="24" height="24" fill="#1e293b" stroke="#475569"/>
    <text x="156" y="16" text-anchor="middle" font-size="9" fill="#f8fafc" font-family="system-ui, sans-serif">A I</text>
    <rect x="168" y="0" width="24" height="24" fill="#1e293b" stroke="#475569"/>
    <text x="180" y="16" text-anchor="middle" font-size="9.5" fill="#f8fafc" font-family="system-ui, sans-serif">赋</text>
    <rect x="192" y="0" width="24" height="24" fill="#1e293b" stroke="#475569"/>
    <text x="204" y="16" text-anchor="middle" font-size="9.5" fill="#f8fafc" font-family="system-ui, sans-serif">能</text>
    <rect x="216" y="0" width="48" height="24" fill="#1e293b" stroke="#2dd4bf"/>
    <text x="240" y="16" text-anchor="middle" font-size="9.5" fill="#5eead4" font-family="system-ui, sans-serif">——</text>
    <rect x="264" y="0" width="24" height="24" fill="#1e293b" stroke="#475569"/>
    <text x="276" y="16" text-anchor="middle" font-size="9.5" fill="#f8fafc" font-family="system-ui, sans-serif">治</text>
    <rect x="288" y="0" width="24" height="24" fill="#1e293b" stroke="#f87171"/>
    <text x="298" y="16" text-anchor="middle" font-size="9.5" fill="#f8fafc" font-family="system-ui, sans-serif">理</text>
    <text x="310" y="19" text-anchor="middle" font-size="9" fill="#fca5a5" font-family="system-ui, sans-serif">。</text>
    <text x="24" y="36" text-anchor="middle" font-size="7" fill="#94a3b8" font-family="system-ui, sans-serif">段首空2格</text>
    <text x="72" y="36" text-anchor="middle" font-size="7" fill="#fde68a" font-family="system-ui, sans-serif">2数字占1格</text>
    <text x="240" y="36" text-anchor="middle" font-size="7" fill="#5eead4" font-family="system-ui, sans-serif">破折/省略占2格</text>
    <text x="296" y="36" text-anchor="middle" font-size="7" fill="#fca5a5" font-family="system-ui, sans-serif">行末挤标点!</text>
  </g>
  <rect x="14" y="76" width="332" height="60" rx="6" fill="#1e293b" stroke="#fb923c" stroke-width="1"/>
  <text x="180" y="92" text-anchor="middle" font-size="8.4" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">大作文 44 行黄金预算 (25×44 = 1100 格，稳跨 1000 刻度线!)</text>
  <text x="180" y="108" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">标题(1~2行) + 开头(6行) + 三大分论点(各10行 = 30行) + 结尾(6行)</text>
  <text x="180" y="124" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">涂改规范：错字轻划斜杠绝不涂黑团 · 写进方格 75% 居中留白最显干净利落！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "白鹭",
        title: "申论方格纸书写规范全指南：标点占格、数字与精准控字",
        platformNote: "B站公开课 · 考前必看细节拉分",
        url: bili("白鹭 申论 格子 标点 占格 字数"),
      },
      {
        teacher: "飞扬",
        title: "申论答题卡高颜值排版技巧：如何靠方格规划多拿3~5分",
        platformNote: "B站公开课 · 卷面提分肉眼可见",
        url: bili("飞扬 申论 卷面 格子 排版"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考申论标准25格答题纸打印模板与占格规则",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "申论标点数字占格细则与大作文行数预算速查表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "sh-18",
    name: "卷面结构层次可视化与反模板化升格",
    shortName: "卷面可视反模板",
    arm: "shenlun",
    module: undefined,
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.94,
    armTwist: 0.37,
    elevation: -0.89,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "卷面可视化",
      "反模板化",
      "结构层次",
      "阅卷心理",
      "去八股味",
      "政论语风",
      "序号层级",
      "考场升格",
      "阅卷提分",
    ],
    linkedShenlunTypes: ["gaikuo", "duice", "yingyong", "zuowen"],
    tldr: "为什么同样踩中采分点，有人62分有人78分？差在【卷面结构一眼可见】和【彻底祛除廉价八股模板味】！用清晰的序号层级+贴合材料的鲜活表达，瞬间跳出千篇一律的普通卷！",
    plainGuide: {
      intuition:
        "阅卷老师连续改了一百份全是“随着经济的快速发展，XXX问题日益凸显”“第一要加强领导，第二要加大宣传”的模板卷，胃都看倒了！突然看到你的卷子：层次如导航栏般清清爽爽、句式有紧扣材料的鲜活词汇、观点犀利接地气——老师眼前一亮，大作文和印象分瞬间多给 5~8 分！",
      trigger5s:
        "写每一道申论题前自检两条红线：①【盲扫3秒能不能一眼看出我的结构层次？】②【我写下的这句开头/小标题，是不是换到任何一套卷子都能套（如果能，立刻删掉重写！）】！",
      steps: [
        "视觉化1·统一规范的序号层级：大板块用【一、二、三、】，小要点用【（一）（二）】或【1. 2. 3.】，小题单层直接【1. 2. 3.】或【一、二、三、】，绝不混用“①②③”再套“A、B、C”显得杂乱无章！",
        "视觉化2·黄金段落视觉呼吸感：小题若有两问（如问题+对策），【必须自然换行分段】并用小标题标清“一、存在问题：”“二、对策建议：”；大作文坚决避免写15行以上的“大砖头段落”！",
        "反模板3·彻底封杀四大廉价八股开场白：直接拉黑“随着社会经济的高速发展”“改革开放以来”“古人云/哲人说”“这是一把双刃剑，我们要高度重视”——改为【紧贴本卷材料现象/政策热词/鲜活意象直切主题】！",
        "反模板4·大白话/八股句升格为“人民日报评论风”：善用【短句节奏 + 精准动词 + 辩证对偶】（例：把“政府要管理好还要服务好”升格为“既守牢安全底线，又托举发展活力；既当好‘守夜人’，更做好‘店小二’”）！",
      ],
      pitfalls: [
        "字写得又小又密挤成一团或者龙飞凤舞连笔：申论不要求书法家字帖，但必须【横平竖直、大小均匀、字字分离】，电脑高扫阅卷下“工整清晰”比“艺术连笔”得分高得多！",
        "为了“反模板”刻意堆砌生僻古文和辞藻：申论是机关实用政论文不是高考散文，语言要【平实有力、准确克制、少形容词多实词动词】，切忌矫揉造作！",
        "两问小题挤在同一个自然段里写：阅卷人极易漏看你答的第二问，养成习惯——【一问一段、层次分明】！",
      ],
      memoryHook:
        "一问一段清层级，字字分离不连笔；封杀陈旧八股套，贴材鲜活评论气！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">卷面突破 75+ 双引擎：层次可视化 + 彻底反八股升格</text>
  <rect x="14" y="28" width="160" height="88" rx="6" fill="#7c2d12" fill-opacity="0.45" stroke="#fb923c" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">① 卷面结构一眼可视</text>
  <text x="22" y="59" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 层级规范：一、→(一)→1.</text>
  <text x="22" y="73" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">• 两问必分段(问题段+对策段)</text>
  <text x="22" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 拒超12行砖头段，留呼吸感</text>
  <text x="22" y="101" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 横平竖直、字字分离高扫清</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 反模板化升格对照</text>
  <text x="194" y="59" font-size="7.4" fill="#fca5a5" font-family="system-ui, sans-serif">✗ “随着经济快速发展，出现问题”</text>
  <text x="194" y="73" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">✓ 紧贴本卷材料现象直切痛点</text>
  <text x="194" y="87" font-size="7.4" fill="#fca5a5" font-family="system-ui, sans-serif">✗ 万能空套“加强领导加大宣传”</text>
  <text x="194" y="101" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">✓ 短句强动词+人民日报政论风</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">试金石：如果一句开头/分论点换到任意一套卷子都能套用，说明模板味过重，立刻改！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "飞扬",
        title: "申论如何跳出65分瓶颈冲80+：反模板化表达与卷面可视化",
        platformNote: "B站公开课 · 高分进阶必看课",
        url: bili("飞扬 申论 反模板 政论 升格"),
      },
      {
        teacher: "袁东",
        title: "阅卷老师视角看申论卷面：为什么同样要点能高出10分",
        platformNote: "B站公开课 · 深度拆解阅卷心理",
        url: bili("袁东 申论 卷面 阅卷 高分"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "人民日报评论高频政论表达与申论高分答卷卷面范例",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "申论“八股句→高分政论句”升格改写100例",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "sh-19",
    name: "开头破题与结尾升华政论金句法",
    shortName: "开头破题与结尾",
    arm: "shenlun",
    module: undefined,
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.98,
    armTwist: -0.38,
    elevation: 0.91,
    magnitude: 1,
    frequencyTag: "进阶拉分",
    matchKeywords: [
      "开头破题",
      "结尾升华",
      "凤头豹尾",
      "政论金句",
      "大作文开头",
      "大作文结尾",
      "排比破题",
      "名言警句",
      "首尾呼应",
      "标题拟定",
    ],
    linkedShenlunTypes: ["zuowen"],
    tldr: "阅卷30秒第一眼和最后一眼决定你的档位上限！开头4句搞定【鲜活引题 → 辩证转折 → 精准亮总论点】（绝不超160字）；结尾3句收官【回扣主题 → 排比升华 → 时代展望】，干净利落凤头豹尾！",
    plainGuide: {
      intuition:
        "大作文的开头是“进门第一印象”，结尾是“出门回甘余韵”：开头最忌啰啰嗦嗦扯半页背景还见不着中心论点！最惊艳的开头只需要短短5~6行——用排比对比或材料意象2秒把阅卷人拉进情境，紧接着笔锋一转亮出铿锵有力的总论点；结尾则轻轻呼应开头意象，再把落脚点拔高到高质量发展或中国式现代化，干脆有力绝不拖泥带水！",
      trigger5s:
        "写大作文开头前先选定【排比切入 / 题干释义 / 时代对比】三法之一（控6行以内）；写结尾前先看一眼开头意象做【首尾呼应】+ 一句政论收束金句！",
      steps: [
        "开头破题三套高分模板（彻底告别“随着经济发展”）：①【场景排比切入】：用3个极短材料场景排比（“从青川街道‘一屏统览’的数字底座，到县域古城‘破圈长红’的文旅新篇……”）瞬间贴材引出主题；②【题干名言释义切入】：精准拆解出题人给的那句原话核心内涵，自然引出总论点；③【辩证对比切入】：“一方面……另一方面……唯有统筹A与B，方能……”（极适配二元关系题！）。",
        "开头唯一生死线：无论怎么引题，【第一段最后一句必须清清楚楚亮出完整总论点】，且包含题干所有核心关键词，整段字数严控 130~170 字（约6行）！",
        "结尾升华黄金三句式：①【回扣呼应句】：用简短意象呼应标题和开头，重申总论点；②【凝练排比总结句】：用极简三短语把三个分论点凝成一句铿锵排比（如“以有为政府筑牢底线，以有效市场澎湃动能，以双向协同打通堵点”）；③【时代展望金句】：拔高落脚到民生福祉/高质量发展/中国式现代化新征程，控 120~150 字！",
        "高频万能政论金句库（活学活用不生搬）：①实干治理类：“道虽迩，不行不至；事虽小，不为不成”“既要有‘功成不必在我’的境界，更要有‘功成必定有我’的担当”；②创新改革类：“惟改革者进，惟创新者强，惟改革创新者胜”；③民生温度类：“治国有常，利民为本”“民之所忧，我必念之；民之所盼，我必行之”！",
      ],
      pitfalls: [
        "开头绕弯子写到第10行还没看见总论点：阅卷老师扫完前6行找不到中心论点，直接产生“思路混乱/偏题”的坏印象！",
        "结尾突然冒出全新的大段论据或新分论点：结尾的任务是【收拢与升华】，绝不能在收尾时再新开一条没讲过的新话题！",
        "强行背诵与本题毫不相干的名言硬塞进文章：名言金句宁缺毋滥，贴合本题语境的一句抵十句，硬套反而暴露模板味！",
      ],
      memoryHook:
        "开头六行直破题，末句亮剑总论立；结尾呼应排比收，时代金句豹尾气！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">大作文“凤头豹尾”速写图：6行直破题 + 5行金句收官</text>
  <rect x="14" y="28" width="160" height="88" rx="6" fill="#7c2d12" fill-opacity="0.48" stroke="#fb923c" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">凤头 · 开头破题 (≤160字)</text>
  <text x="22" y="58" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">1. 材料场景排比 / 释义题干</text>
  <text x="22" y="72" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">2. 简短辩证过渡 (点破意义/症结)</text>
  <text x="22" y="86" font-size="7.5" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">3. 末句鲜明亮出总论点!</text>
  <text x="22" y="101" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">红线：6行内必须亮出全部核心词</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">豹尾 · 结尾升华 (≤150字)</text>
  <text x="194" y="58" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">1. 首尾呼应，简洁重申总论点</text>
  <text x="194" y="72" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">2. 三短语排比凝练三分论点</text>
  <text x="194" y="86" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">3. 政论金句拔高至时代新征程</text>
  <text x="194" y="101" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">禁区：绝不新开论据、绝不拖沓</text>
  <text x="180" y="136" text-anchor="middle" font-size="7.9" fill="#94a3b8" font-family="system-ui, sans-serif">金句典范：治国有常，利民为本 · 惟改革者进，惟创新者强 · 功成不必在我，功成必定有我</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "飞扬",
        title: "申论大作文开头结尾一类文模板：3种破题法与高分政论金句",
        platformNote: "B站公开课 · 考前急救直接用",
        url: bili("飞扬 申论 大作文 开头 结尾 金句"),
      },
      {
        teacher: "郭熙",
        title: "申论高分作文凤头豹尾实战：如何写出高级感不套话",
        platformNote: "B站公开课 · 告别廉价八股开篇",
        url: bili("郭熙 申论 大作文 开头 结尾"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "申论大作文历年一类文开头破题、结尾升华与人民日报金句库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "政论高频名言警句按主题分类速背手册",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },
];

export const ARM_SHENLUN_EDGES: KnowledgeEdge[] = [
  // 核心恒星底层统领全臂
  {
    source: "sh-01",
    target: "sh-02",
    relation: "prerequisite",
    label: "五色解剖精准定位原材后，立即转成高浓度体制规范词",
  },
  {
    source: "sh-01",
    target: "sh-03",
    relation: "prerequisite",
    label: "紫色权威定调句与各段主旨正是大作文防跑题总分论点之源",
  },
  {
    source: "sh-01",
    target: "sh-04",
    relation: "prerequisite",
    label: "五色捞全采分点是归纳概括合并同类项与戴总括帽的前提",
  },
  {
    source: "sh-02",
    target: "sh-04",
    relation: "synergy",
    label: "体制内动宾规范词直接充当归纳概括4~8字前置总括帽",
  },
  // 归纳概括与单一要素、词句、综合分析链路
  {
    source: "sh-04",
    target: "sh-05",
    relation: "advanced",
    label: "通用前置总括法按问题/做法/变化/特点四要素定制专属语法",
  },
  {
    source: "sh-04",
    target: "sh-08",
    relation: "prerequisite",
    label: "概括提炼要点能力支撑综合分析“为什么”中段多维展开",
  },
  {
    source: "sh-08",
    target: "sh-09",
    relation: "advanced",
    label: "综合分析总分总闭环在国考词句理解题中落地为三层剥洋葱",
  },
  {
    source: "sh-02",
    target: "sh-09",
    relation: "synergy",
    label: "规范词提炼帮助词句理解精准翻译比喻词并浓缩多维要素",
  },
  // 提出对策链路
  {
    source: "sh-01",
    target: "sh-06",
    relation: "prerequisite",
    label: "红问题、橙原因反推与蓝对策直摘构成提出对策三大来源",
  },
  {
    source: "sh-02",
    target: "sh-06",
    relation: "synergy",
    label: "规范词转化避免空喊口号，将对策落到主体与具体手段",
  },
  {
    source: "sh-06",
    target: "sh-08",
    relation: "synergy",
    label: "务实可行对策为综合分析“怎么办”收口闭环提供硬核落脚",
  },
  // 贯彻执行应用文链路
  {
    source: "sh-04",
    target: "sh-07",
    relation: "prerequisite",
    label: "贯彻执行本质上是“归纳概括前置分条 + 公文规范礼服”",
  },
  {
    source: "sh-07",
    target: "sh-10",
    relation: "advanced",
    label: "公文格式框架细分至大型硬核文种：调研报告与发言提纲",
  },
  {
    source: "sh-07",
    target: "sh-11",
    relation: "advanced",
    label: "面向群众全格式文种：倡议书、公开信与宣传稿语境切换",
  },
  {
    source: "sh-07",
    target: "sh-12",
    relation: "advanced",
    label: "面向媒体极简版式文种：编者按、短评与简报精炼写法",
  },
  {
    source: "sh-08",
    target: "sh-12",
    relation: "synergy",
    label: "短评与时评主体结构直接复用综合分析“亮态—析理—破局”",
  },
  {
    source: "sh-06",
    target: "sh-10",
    relation: "synergy",
    label: "调研报告“下一步对策建议”板块深度依赖提出对策落地四维",
  },
  // 大作文链路
  {
    source: "sh-03",
    target: "sh-13",
    relation: "advanced",
    label: "总论点锚定后，运用二元/平行/递进手术刀拆解三大分论点",
  },
  {
    source: "sh-03",
    target: "sh-19",
    relation: "advanced",
    label: "五段三分式骨架配齐“凤头破题 + 豹尾金句”冲刺一类文",
  },
  {
    source: "sh-13",
    target: "sh-19",
    relation: "synergy",
    label: "结尾三短语排比直接凝练三大分论点并与开头形成首尾呼应",
  },
  // 三大高频专题库赋能小题与大作文
  {
    source: "sh-14",
    target: "sh-02",
    relation: "synergy",
    label: "基层治理一网统管、吹哨闭环等专题语料直接扩充规范词库",
  },
  {
    source: "sh-15",
    target: "sh-10",
    relation: "synergy",
    label: "文旅融合流量变留量语料直接支撑县域文旅调研发言提纲",
  },
  {
    source: "sh-16",
    target: "sh-13",
    relation: "synergy",
    label: "有为政府与有效市场双轮协同完美示范大作文二元关系三段法",
  },
  {
    source: "sh-14",
    target: "sh-16",
    relation: "synergy",
    label: "基层治理效能提升与营商环境优化共筑国家治理现代化双翼",
  },
  // 控字、卷面可视化与反模板升格
  {
    source: "sh-17",
    target: "sh-18",
    relation: "synergy",
    label: "25×N精准控字与序号层级可视化共同打造阅卷友好高分卷面",
  },
  {
    source: "sh-18",
    target: "sh-19",
    relation: "synergy",
    label: "彻底封杀陈旧八股模板，用鲜活贴材破题与政论金句实现升格",
  },
  {
    source: "sh-17",
    target: "sh-03",
    relation: "synergy",
    label: "44行方格预算确保五段三分式大作文稳跨1000字红线不爆格",
  },
];
