import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";

const bili = (keyword: string): string =>
  `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;

export const ARM_CHANGSHI_STARS: KnowledgeStar[] = [
  // ============================================================================
  // Tier 1：常识判断核心必考恒星（3颗 · 最靠星核）
  // ============================================================================
  {
    id: "cs-01",
    name: "宪法国家机构职权与公民基本权利",
    shortName: "宪法机构与权利",
    arm: "changshi",
    module: "changshi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.09,
    armTwist: 0.06,
    elevation: -0.10,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "宪法",
      "全国人大",
      "全国人大常委会",
      "国务院",
      "国家主席",
      "监察委员会",
      "选举权",
      "基本权利",
      "修宪",
      "紧急状态",
    ],
    tldr: "宪法题80%考“谁管哪件事”别串台：全国人大管修宪和最高人事，常委会管解释宪法与决定全国紧急状态，国务院管省级部分地区戒严，公民选举权认准“中国+18岁+未剥夺”！",
    plainGuide: {
      intuition:
        "把国家机构想象成一家超级集团的治理架构：全国人大是每年开一次的“最高股东大会”（改章程修宪、选董事长/总理/监察委主任）；人大常委会是“常驻董事会”（开会闭幕时解释章程、决定特赦、宣布全国紧急状态）；国务院是“执行总裁办”（管具体行政和省级范围内部分地区紧急状态）；国家主席则是对外礼仪公布令的“国家元首代表”！",
      trigger5s:
        "题干出现【修宪、释宪、特赦、紧急状态、选举权、基本权利与义务、土地所有权】→ 立即对照【人大 vs 常委会 vs 国务院】职权边界与【劳动+受教育既是权利又是义务】排雷！",
      steps: [
        "第一步·分清“全国人大” vs “全国人大常委会”：①修宪（常委会或1/5以上代表提议，全体代表2/3以上通过）只能【全国人大】，但解释宪法和监督宪法实施是【常委会】；②批准省自治区直辖市建置、决定特区设立归【全国人大】；决定特赦、宣布战争状态、决定全国或个别省紧急状态归【常委会】。",
        "第二步·盯死“紧急状态”三级切分：全国或个别省/区/市进入紧急状态 → 【全国人大常委会】决定、国家主席宣布；省/区/市范围内【部分地区】进入紧急状态 → 【国务院】决定！",
        "第三步·公民基本权利四大常考点：①选举权与被选举权三条件：中国公民 + 年满18周岁 + 未被剥夺政治权利（精神病人有选举权但暂不行使，被判刑但未附加剥夺政治权利者仍有选举权！）；②既是权利又是义务只有两项：【劳动权、受教育权】；③政治自由六项（言论、出版、集会、结社、游行、示威，不含罢工！）。",
        "第四步·土地所有权铁律：【城市土地归国家所有】；农村和城市郊区土地除法律规定属国家外归集体所有；宅基地和自留地/自留山归【集体所有】（农民仅有使用权！）。",
      ],
      pitfalls: [
        "误把“特赦”算成全国人大或最高法职权：决定特赦的是【全国人大常委会】，发布特赦令的是【国家主席】！",
        "混淆“自治条例”审批层级：自治区的自治条例报【全国人大常委会】批准生效；自治州、自治县的报【省/自治区/直辖市人大常委会】批准并报全国人大常委会备案。",
        "把“罢工自由”混进我国宪法政治自由，或误以为“通信检查”谁都能查：除公安机关或检察机关依照法律规定程序因国家安全或追查刑事犯罪需要外，任何组织个人不得检查通信！",
      ],
      memoryHook:
        "人大修宪建省特，常委释宪决特赦；全紧常委部紧院，劳动教育双权利！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">宪法国家机构职权切分图（防串台速查表）</text>
  <rect x="12" y="28" width="108" height="86" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">全国人大 (最高权力)</text>
  <text x="20" y="59" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 修改宪法 (2/3通过)</text>
  <text x="20" y="73" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 制定修改基本法律</text>
  <text x="20" y="87" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 批准省级建置/设特区</text>
  <text x="20" y="101" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 选主席/决定总理/监委</text>
  <rect x="126" y="28" width="108" height="86" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">全国人大常委会</text>
  <text x="134" y="59" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 解释宪法 + 解释法律</text>
  <text x="134" y="73" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 决定特赦 / 战争状态</text>
  <text x="134" y="87" font-size="7.6" fill="#5eead4" font-family="system-ui, sans-serif">• 全国/个别省紧急状态</text>
  <text x="134" y="101" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">• 撤销国务院违宪法规</text>
  <rect x="240" y="28" width="108" height="86" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">国务院 &amp; 公民权利</text>
  <text x="248" y="59" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 省内部分地区紧急状态</text>
  <text x="248" y="73" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 批准市县建置与区划</text>
  <text x="248" y="87" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">• 劳动+受教育=权且义</text>
  <text x="248" y="101" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">• 城国农集(宅基地集体)</text>
  <text x="180" y="135" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">高频坑：国家主席仅根据全国人大/常委会决定“公布/宣布”，本身不单独决策！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "常识法律速记口诀课：宪法国家机构职权与基本权利",
        platformNote: "B站公开课 · 考公口诀天花板",
        url: bili("李梦娇 宪法 国家机构 口诀"),
      },
      {
        teacher: "马克公考",
        title: "常识宪法核心考点串讲：修宪历程、土地与选举权",
        platformNote: "B站公开课 · 真题命中率高",
        url: bili("马克 宪法 常识判断"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测常识宪法条文、国家机构职权对比讲义与真题",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "宪法高频易错机构职权与公民权利速背卡片",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-02",
    name: "行政处罚与新行政复议法高频考点",
    shortName: "行政处罚与复议",
    arm: "changshi",
    module: "changshi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.16,
    armTwist: -0.07,
    elevation: 0.15,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "行政处罚",
      "行政复议",
      "新行政复议法",
      "当场处罚",
      "行政拘留",
      "法律保留",
      "本级政府",
      "垂直领导",
      "复议前置",
      "一事不再罚",
    ],
    linkedQuestionIds: ["xc-cs-01"],
    tldr: "2024新《行政复议法》和《行政处罚法》是国省考绝对头号法考！盯死两大巨变：①告县市部门统一找【本级人民政府】（彻底取消选上一级主管部门！）；②行政拘留只能由【法律】设定！",
    plainGuide: {
      intuition:
        "2024年生效的新《行政复议法》做了一个超级利民的大改革：以前你被某市市场监管局罚了款，既可以找市政府复议，也可以找省市场监管局复议（双轨制）；现在为了便民和统一主渠道，除海关金融税务国安等垂直部门外，告政府部门【一律找本级人民政府】当复议机关！",
      trigger5s:
        "看到【行政拘留、罚款200/3000元、申请行政复议机关、60日复议期、当场收缴】→ 3秒调出【2024新复议管辖规则】+【处罚设定权限与简易程序门槛】！",
      steps: [
        "考点1·2024新《行政复议法》管辖核心（超高频！）：对县级以上地方政府工作部门（如市市场监管局、县公安）不服 → 统一向【本级人民政府】申请复议！（仅对海关、金融、外汇管理等实行垂直领导的行政机关、税务和国家安全机关，才找上一级主管部门！）。",
        "考点2·新《行政复议法》新增复议前置范围：对【当场作出的行政处罚决定】不服、对行政机关不履行法定职责不服、认为政府信息公开侵犯商业秘密等，须【先复议再起诉】（复议前置）；普通复议申请期限为知道之日起【60日】。",
        "考点3·行政处罚设定权限与种类：①限制人身自由（行政拘留）只能由【法律】设定；②行政法规可设定除限制人身自由以外的处罚；③地方性法规不可设定限制人身自由和吊销营业执照；④新处罚法新增：通报批评、降低资质等级、限制开展生产经营活动等。",
        "考点4·简易当场处罚与一事不再罚：当场处罚（简易程序）门槛为【公民≤200元、法人/其他组织≤3000元或警告】（当场收缴罚款门槛为100元以下或不当场收缴事后难以执行）；【一事不再罚】指对同一违法行为不得给予两次以上【罚款】，但可以罚款+没收/吊销并行！",
      ],
      pitfalls: [
        "拿旧法记忆做新复议题：看到“某市市场监管局罚款，甲公司可选择向上一级市场监管局或市政府复议”还以为是对的——2024新法已取消“双选择”，统一由【本级政府】管辖（xc-cs-01核心母题）！",
        "把“一事不再罚”理解成“不能给予任何两种处罚”：大错！它仅指不能给予两次以上【罚款】，如果同时违法触犯两条款，可以按罚款数额高的规定处罚，且罚款与暂扣执照可并用。",
        "混淆当场处罚与当场收缴金额：当场【开罚单】是公民200元/组织3000元以下；当场【收现金】是100元以下或事后难执行！",
      ],
      memoryHook:
        "新复议找本级府，海关税务找上级；拘留唯法律能定，当场二百三千记！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">行政处罚 &amp; 2024新行政复议法 核心变革对照板</text>
  <rect x="14" y="28" width="164" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="96" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">2024新复议法管辖 (必考!)</text>
  <text x="22" y="59" font-size="7.8" fill="#4ade80" font-family="system-ui, sans-serif">✓ 普通工作部门 → 本级人民政府</text>
  <text x="22" y="73" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">✗ 旧法“选上级部门”已废除!</text>
  <text x="22" y="88" font-size="7.8" fill="#7dd3fc" font-family="system-ui, sans-serif">• 海关/金融/税务/国安 → 上一级</text>
  <text x="22" y="103" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 当场处罚不服 → 新增复议前置</text>
  <rect x="188" y="28" width="158" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="267" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">行政处罚法关键数字</text>
  <text x="196" y="59" font-size="7.8" fill="#fde68a" font-family="system-ui, sans-serif">• 行政拘留：仅【法律】可设</text>
  <text x="196" y="73" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">• 简易当场罚：人≤200 / 企≤3000</text>
  <text x="196" y="88" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">• 当场收现金：≤100元或难执行</text>
  <text x="196" y="103" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">• 一事不再罚：仅限不两次罚款</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">追责时效：一般违法2年未发现不再罚；涉生命安全金融危害后果的延长至5年！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "2025/2026国省考必看：新行政复议法与行政处罚法口诀",
        platformNote: "B站公开课 · 每年必中真题模块",
        url: bili("李梦娇 新行政复议法 行政处罚法"),
      },
      {
        teacher: "马克公考",
        title: "行政法高频核心串讲：复议管辖变革与处罚程序",
        platformNote: "B站公开课 · 新旧法对比极清",
        url: bili("马克 行政复议法 行政处罚法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "新修订《行政复议法》与《行政处罚法》高频法考真题汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考行政法新法真题与易错门槛总结",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-03",
    name: "民法典物权合同与侵权核心条文",
    shortName: "民法典核心条文",
    arm: "changshi",
    module: "changshi",
    importanceTier: 1,
    bodyType: "stellar_core",
    orbitRadius: 0.22,
    armTwist: 0.08,
    elevation: -0.21,
    magnitude: 5,
    frequencyTag: "高频必考",
    matchKeywords: [
      "民法典",
      "民事行为能力",
      "物权变动",
      "善意取得",
      "居住权",
      "定金罚则",
      "高空抛物",
      "自甘风险",
      "好意同乘",
      "诉讼时效",
    ],
    tldr: "民法典直接记四大生活高频模块：8岁18岁行为能力、不动产登记/动产交付、定金不超20%且不可与违约金并用、高空抛物/自甘风险/好意同乘归责！",
    plainGuide: {
      intuition:
        "民法典号称“社会生活的百科全书”，考公专挑接地气的日常纠纷考：买房必须登记才算你的，买手机交到手就算你的；打篮球撞伤了（自甘风险）除非对方故意/重大过失否则别索赔；免费搭同事顺风车出事故（好意同乘）可以减轻司机赔偿责任！",
      trigger5s:
        "看见【8岁打赏主播、买房登记、定金与违约金、高空抛物、打球受伤、搭便车、借条3年】→ 3秒调出民法典四大生活刚性条文！",
      steps: [
        "模块1·自然人行为能力与诉讼时效：①不满【8周岁】=无民事行为能力（打赏/买大件一律无效）；②【8~18周岁】=限制行为能力（纯获利益如收红包、与其年龄相适应如买文具直接有效，其余需父母追认）；③【16周岁以上以自己劳动收入为主要生活来源】视为完全民事行为能力人；④普通诉讼时效为【3年】。",
        "模块2·物权核心三规则：①【不动产登记生效、动产交付生效】（例外：车船航空器未经登记不得对抗善意第三人）；②【居住权】原则上无偿设立、不得转让继承、登记设立；③【善意取得】须满足无权处分+受让人善意+合理价格+已完成登记/交付（注意：盗窃物/遗失物原则上不适用善意取得！）。",
        "模块3·合同定金与格式条款：①【定金】数额不得超过主合同标的额的【20%】，给付方违约不退、收受方违约【双倍返还】；②定金与违约金【只能二选一】，绝不能同时并用；③“订金”不是法律定金，无双倍罚则。",
        "模块4·侵权亮点新规：①【自甘风险】：自愿参加有风险文体活动受伤，除非其他参加者有故意或重大过失，否则不担责；②【好意同乘】：免费搭便车出事故属机动车一方责任的，应当【减轻】赔偿责任（故意或重大过失除外）；③【高空抛物】：先由公安机关依法调查查清责任人，实在查不清的由可能加害的建筑物使用人给予【补偿】（非赔偿，且物业未尽安全义务也要担责）。",
      ],
      pitfalls: [
        "混淆“定金”与“订金”，以及允许“定金+违约金”双重要求：法律明文规定只能择一适用！",
        "高空抛物直接判“全楼分摊赔钱”：民法典明确强调先由【公安等机关依法及时调查查清责任人】，实在难以确定才由可能加害使用人给予【补偿】（自证清白者免责）。",
        "把“8周岁”记成旧法“10周岁”，把“3年诉讼时效”记成旧法“2年”：老题库残留坑，务必按现行民法典 8岁/3年 作答！",
      ],
      memoryHook:
        "八岁限制十六完，不动登记动产交；定金两成不并用，自甘风险好意轻！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">《民法典》生活高频四大刚性考点速记板</text>
  <rect x="12" y="28" width="166" height="48" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="95" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 年龄界线 &amp; 诉讼时效</text>
  <text x="20" y="56" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">&lt;8岁无能力 · 8~18限制 · 16自食视为完</text>
  <text x="20" y="69" font-size="7.6" fill="#5eead4" font-family="system-ui, sans-serif">普通诉讼时效 = 3年 (最长保护20年)</text>
  <rect x="184" y="28" width="164" height="48" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 物权变动 &amp; 居住权</text>
  <text x="192" y="56" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">不动产登记生效 · 动产交付生效</text>
  <text x="192" y="69" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">居住权：登记设/无偿/不可转让继承</text>
  <rect x="12" y="84" width="166" height="50" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="95" y="98" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 定金罚则 (≤20%)</text>
  <text x="20" y="112" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">给付违约不退 · 收受违约双倍返还</text>
  <text x="20" y="125" font-size="7.6" fill="#fca5a5" font-family="system-ui, sans-serif">定金 vs 违约金：二选一绝不并用!</text>
  <rect x="184" y="84" width="164" height="50" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="98" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">④ 侵权亮点三新规</text>
  <text x="192" y="112" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">自甘风险免责 · 好意同乘应当减轻</text>
  <text x="192" y="125" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">高空抛物：公安先查 · 查不清补偿</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "民法典核心考点一口气全背完：物权、合同与侵权",
        platformNote: "B站公开课 · 常识法律稳拿分",
        url: bili("李梦娇 民法典 物权 侵权 口诀"),
      },
      {
        teacher: "马克公考",
        title: "国省考民法典真题精讲：高空抛物、居住权与善意取得",
        platformNote: "B站公开课 · 案例带学极易懂",
        url: bili("马克 民法典 善意取得 定金"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "《民法典》高频条文、生活案例与国省考法律真题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "民法典数字考点与易混条款对比速背笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 2：常识判断旋臂骨干亮星（5颗 · 内中环）
  // ============================================================================
  {
    id: "cs-04",
    name: "刑法责任年龄/正当防卫/故意犯罪形态",
    shortName: "刑法核心高频",
    arm: "changshi",
    module: "changshi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.29,
    armTwist: -0.14,
    elevation: 0.31,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "刑法",
      "刑事责任年龄",
      "12周岁",
      "14周岁",
      "正当防卫",
      "特殊防卫",
      "紧急避险",
      "犯罪未遂",
      "犯罪中止",
      "自首立功",
    ],
    tldr: "刑法四大金刚闭眼背：12岁核准追诉、14岁八宗重罪、16岁全责；无限防卫打杀人抢劫强奸绑架；未遂是“想干干不成”，中止是“能干自己停”！",
    plainGuide: {
      intuition:
        "区分犯罪形态只需看他“停下来的原因”：小偷撬保险柜半天撬不开被迫跑路，或者刚下手被警察摁住——这是【欲达目的而不能 = 犯罪未遂】；小偷都撬开看到钱了，突然良心发现合上柜子走了——这是【能达目的而不欲 = 犯罪中止】！",
      trigger5s:
        "看见【13岁杀人、醉酒犯罪、反杀行凶歹徒、中途自动放弃、主动投案】→ 立即调出【12/14/16岁阶梯】【特殊防卫五类暴力罪】【未遂vs中止vs预备】！",
      steps: [
        "考点1·刑事责任年龄新四档（刑修十一必考！）：①不满12周岁一律不负刑责；②【12~14周岁】：犯故意杀人、故意伤害致人死亡或特别残忍致人重伤造成严重残疾，情节恶劣经【最高检核准追诉】的负刑责；③【14~16周岁】：仅对【烧杀淫掠、伤贩爆投】八种重罪负责；④已满【16周岁】：负完全刑事责任。（注：醉酒的人犯罪【应当】负刑责；75岁以上故意犯罪可从轻、过失犯罪应当从轻！）。",
        "考点2·正当防卫与特殊防卫：①普通正当防卫须针对【正在进行】的不法侵害，防卫过当应负刑责但应当减轻或免除处罚；②【特殊防卫（无限防卫权）】：对正在进行【行凶、杀人、抢劫、强奸、绑架】以及其他严重危及人身安全的暴力犯罪采取防卫致伤亡的，不属防卫过当，【不负刑责】！③【紧急避险】损害的法益必须【小于】保护的法益，且职务负有特定责任者（如消防员/警察）不能避险！",
        "考点3·故意犯罪停止形态：①【预备】：还没着手实行（买刀踩点时被抓）；②【未遂】：已经着手实行，因意志以外原因未得逞；③【中止】：在犯罪过程中【自动放弃】或自动有效防止结果发生（没有造成损害的【应当免除】处罚，造成损害的应当减轻）。",
        "考点4·刑罚与自首立功：主刑（管制、拘役、有期、无期、死刑，【只能独立适用】）；附加刑（罚金、剥夺政治权利、没收财产、驱逐出境，可独立也可附加）；死刑不适用于犯罪时不满18周岁和审判时怀孕的妇女；如实供述自己未被掌握的同种罪行是【坦白】，供述司法机关未掌握的【不同种罪行】是【特别自首】！",
      ],
      pitfalls: [
        "12~14周岁核准机关错记成“最高法”：是经【最高人民检察院】核准追诉，不是最高法院！",
        "把“事后防卫”或“假想防卫”当成正当防卫：歹徒已经转身逃跑放弃侵害，再追上去打伤属于事后防卫（可能构成故意伤害）。",
        "混淆“罚金”（刑罚附加刑，法院判）和“罚款”（行政处罚，行政机关开）；混淆“拘役”（刑罚主刑）和“行政拘留”（行政处罚）！",
      ],
      memoryHook:
        "十二最高检核准，十四八罪十六全；无限防卫五重暴，能而不欲是中止！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">刑法四大金刚：责任年龄阶梯 · 正当防卫 · 犯罪形态</text>
  <rect x="12" y="28" width="336" height="36" rx="6" fill="#78350f" fill-opacity="0.4" stroke="#fbbf24" stroke-width="1.1"/>
  <text x="180" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">刑事责任年龄四阶梯 (刑修十一新规)</text>
  <text x="180" y="56" text-anchor="middle" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">&lt;12无责  |  12~14杀人重残(最高检核准)  |  14~16八宗重罪  |  ≥16全责</text>
  <rect x="12" y="72" width="164" height="62" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.1"/>
  <text x="94" y="86" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">正当防卫 vs 特殊防卫</text>
  <text x="20" y="100" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 必须针对【正在进行】不法侵害</text>
  <text x="20" y="113" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 特殊防卫：行凶/杀人/抢劫/强奸/绑架</text>
  <text x="20" y="126" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">• 避险需小保大 · 消防警察不可避险</text>
  <rect x="184" y="72" width="164" height="62" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1.1"/>
  <text x="266" y="86" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">故意犯罪停止形态</text>
  <text x="192" y="100" font-size="7.6" fill="#cbd5e1" font-family="system-ui, sans-serif">• 预备：未着手 (买刀踩点被抓)</text>
  <text x="192" y="113" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 未遂：已着手 + 欲干而不能(外因)</text>
  <text x="192" y="126" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">• 中止：能干而不干(自动放弃,无损免罚)</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "刑法核心高频速背课：12周岁核准、正当防卫与犯罪形态",
        platformNote: "B站公开课 · 轻松秒杀刑法题",
        url: bili("李梦娇 刑法 责任年龄 正当防卫"),
      },
      {
        teacher: "马克公考",
        title: "常识刑法必考案例精析：未遂中止与主刑附加刑区分",
        platformNote: "B站公开课 · 考场案例全覆盖",
        url: bili("马克 刑法 犯罪中止 正当防卫"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "刑法修正案十一热点、责任年龄与防卫过当真题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "刑法与行政法易混概念（罚金/罚款、拘役/拘留）对照表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-05",
    name: "财政政策与货币政策工具箱",
    shortName: "财政与货币政策",
    arm: "changshi",
    module: "changshi",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.34,
    armTwist: 0.16,
    elevation: -0.37,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "财政政策",
      "货币政策",
      "央行",
      "财政部",
      "存款准备金率",
      "公开市场业务",
      "再贴现率",
      "通货膨胀",
      "通货紧缩",
      "国债",
    ],
    linkedQuestionIds: ["xc-cs-03"],
    tldr: "宏观调控两只手绝不串门：政府财政部管“税、支、债、补贴”；央行管“两率一业务（存款准备金率、基准利率/再贴现率、公开市场买卖国债）”！经济冷就放水，经济热(通胀)就抽水！",
    plainGuide: {
      intuition:
        "把全国经济市场当成一个大泳池：经济萧条/通货紧缩就是泳池缺水太冷清，国家要【扩张放水】（减税降费、多发超长期国债搞基建、央行降准降息、央行买入国债把钱洒出去）；经济过热/通货膨胀就是泳池溢水物价飞涨，国家要【紧缩抽水】（加税减支、央行提准加息、央行卖出国债把钱收回来）！",
      trigger5s:
        "题干问【对抗通货膨胀/刺激经济下行该用什么政策】或【下列属于货币政策/财政政策的是】→ 3秒查【主体(政府财政 vs 央行)】+【方向(热抽水、冷放水)】！",
      steps: [
        "第一步·严格区分工具归属：①【财政政策（政府/财政部）】：税收（减税降费）、政府购买支出（基建投资）、转移支付（社保补贴）、发行国债（政府向社会借钱搞建设）；②【货币政策（中国人民银行/央行）】：法定存款准备金率（降准/提准）、存贷款利率/LPR/再贴现率、公开市场业务（央行在二级市场【买卖】国债/逆回购）。",
        "第二步·区分“国债”在两大政策里的不同马甲：【财政部发行国债】融资修桥铺路 → 属于【财政政策】；【央行在公开市场买入或卖出国债】调节市场流通钱量 → 属于【货币政策】！",
        "第三步·牢记方向口诀“逆风向调节”：①经济下行/通货紧缩 → 实行【积极财政(减税+增支+发债)】+【适度宽松货币(降准+降息+央行买债/逆回购放水)】；②经济过热/通货膨胀 → 实行【紧缩财政(增税+减支)】+【从紧货币(提准+加息+央行卖债/正回购抽水)】。",
        "第四步·识别央行操作正逆回购：央行【逆回购】= 央行拿现金向商业银行买债券 = 【向市场释放流动性(放水)】；央行【正回购】= 央行卖债券收现金 = 【回收流动性(抽水)】！",
      ],
      pitfalls: [
        "把“央行降低存款准备金率”错当成财政政策：只要涉及银行、利率、准备金、公开市场操作，100%是【货币政策】！",
        "央行“买入国债” vs “卖出国债”方向搞反：顺着现金流向想！央行【买入】国债，央行付出去的是人民币现金 → 市场里钱变多（扩张放水）；央行【卖出】国债，别人把现金交回央行 → 市场里钱变少（紧缩抽水）！",
        "把“提高利率”当成刺激消费：利率一高，大家更愿意把钱存银行、企业借钱成本更高，所以加息是【紧缩降温】打压通胀的！",
      ],
      memoryHook:
        "财政税支债补贴，货币准备利公开；经济冷时降准减，通胀热时提息抽！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">宏观调控双工具箱：财政部 vs 央行 · 冷放水 vs 热抽水</text>
  <rect x="14" y="28" width="160" height="58" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">财政政策 (政府 / 财政部)</text>
  <text x="22" y="57" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">工具：税收 · 政府支出 · 转移支付 · 发国债</text>
  <text x="22" y="72" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">扩张(稳增长)：减税 + 增支 + 多发债</text>
  <rect x="186" y="28" width="160" height="58" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.8" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">货币政策 (中国人民银行)</text>
  <text x="194" y="57" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">工具：准备金率 · 利率/再贴现 · 公开市场</text>
  <text x="194" y="72" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">宽松(放水)：降准 + 降息 + 买债/逆回购</text>
  <rect x="14" y="94" width="332" height="42" rx="6" fill="#0f172a" stroke="#f87171" stroke-width="1"/>
  <text x="180" y="109" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">通货膨胀 (经济过热) ⇒ 紧缩抽水：加税减支 + 提准加息 + 央行卖债!</text>
  <text x="180" y="125" text-anchor="middle" font-size="7.8" fill="#cbd5e1" font-family="system-ui, sans-serif">易混鉴别：财政部【发行国债】= 财政政策；央行【公开市场买卖国债】= 货币政策</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "常识经济核心课：财政政策与货币政策通俗秒懂",
        platformNote: "B站公开课 · 政治+常识双科覆盖",
        url: bili("李梦娇 财政政策 货币政策 经济常识"),
      },
      {
        teacher: "马克公考",
        title: "宏观经济调控工具箱：降准降息、正逆回购与通货膨胀",
        platformNote: "B站公开课 · 结合最新经济会议热点",
        url: bili("马克 财政政策 货币政策 央行"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考宏观经济调控、财政与货币政策高频真题汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "经济常识财政与货币工具对照与易错题精析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-06",
    name: "中共党史重要会议与历史转折点",
    shortName: "中共党史会议轴",
    arm: "changshi",
    module: "changshi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.39,
    armTwist: -0.18,
    elevation: 0.43,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "中共党史",
      "重要会议",
      "八七会议",
      "古田会议",
      "遵义会议",
      "瓦窑堡会议",
      "洛川会议",
      "中共七大",
      "七届二中全会",
      "十一届三中全会",
    ],
    tldr: "党史会议题全考“时间先后排序 + 一句话核心定性”！把从中共一大到十一届三中全会的10个关键会议钉死在时间轴上，口诀一背排序题5秒满分！",
    plainGuide: {
      intuition:
        "党史会议不是死背年份，而是跟着革命闯关打怪的主线走：建党(一大)→反帝反封建(二大)→国共合作(三大)→大革命失败枪杆子出政权(八七)→思想建党政治建军(古田)→长征生死攸关转折(遵义)→抗日统一战线(瓦窑堡)→毛泽东思想写入党章(七大)→工作重心回城市+两个务必(七届二中)→改革开放(十一届三中)！",
      trigger5s:
        "看见“下列党史会议按时间先后排序”或“会议与口号/论断对应错误的是”→ 立刻调出【建党→土地革命→抗战→解放→改革开放】五段会议坐标轴！",
      steps: [
        "建党与大革命时期：中共一大(1921上海→嘉兴南湖，建党) → 中共二大(1922，首次提出反帝反封建民主革命纲领) → 中共三大(1923，决定国共合作) → 中共四大(1925，提出无产阶级领导权和工农联盟)。",
        "土地革命时期（超高频）：①【八七会议】(1927汉口)：总方针土地革命与武装反抗，提出“枪杆子里出政权”；②【古田会议】(1929福建)：确立思想建党、政治建军原则；③【遵义会议】(1935贵州)：挽救党、红军、革命，党历史上生死攸关转折点，开始确立以毛泽东为主要代表的正确领导（注意：只解决军事和组织问题，未系统清算思想路线！）。",
        "抗战与解放时期：①【瓦窑堡会议】(1935.12)：确定建立抗日民族统一战线方针；②【洛川会议】(1937.8)：全面抗战路线；③【中共七大】(1945延安)：确立【毛泽东思想】为党的指导思想并写入党章；④【七届二中全会】(1949.3西柏坡)：党的工作重心由乡村转向城市，提出【“两个务必”】！",
        "新中国与改革开放：①【中共八大】(1956)：正确分析国内主要矛盾变化；②【十一届三中全会】(1978)：工作中心转移到经济建设、实行改革开放伟大转折；③【中共十四大】(1992)：确立建立社会主义市场经济体制目标。",
      ],
      pitfalls: [
        "张冠李戴三大“转折/建军”：三湾改编确立【党对军队的绝对领导（支部建在连上）】；古田会议确立【思想建党、政治建军】；遵义会议是【生死攸关的转折点】——千万别互换！",
        "把“毛泽东思想确立为指导思想”错配成遵义会议：遵义会议是1935年确立核心领导，而把毛泽东思想写进党章是十年后的【1945年中共七大】！",
        "把“两个务必”错记成延安时期或新中国成立后：是1949年3月建国前夕在河北【西柏坡】召开的【七届二中全会】提出的！",
      ],
      memoryHook:
        "一大建党二反帝，八七枪杆古田军；遵义生死瓦窑抗，七大思想西柏城！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">中共党史核心会议时间轴（排序题 + 定性匹配 5 秒秒杀）</text>
  <line x1="20" y1="62" x2="340" y2="62" stroke="#fbbf24" stroke-width="2"/>
  <circle cx="34" cy="62" r="4" fill="#ef4444"/>
  <text x="34" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">1921 一大</text>
  <text x="34" y="77" text-anchor="middle" font-size="7" fill="#cbd5e1" font-family="system-ui, sans-serif">建党开天</text>
  <circle cx="88" cy="62" r="4" fill="#f97316"/>
  <text x="88" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fdba74" font-family="system-ui, sans-serif">1927 八七</text>
  <text x="88" y="77" text-anchor="middle" font-size="7" fill="#cbd5e1" font-family="system-ui, sans-serif">枪杆政权</text>
  <circle cx="144" cy="62" r="4" fill="#fbbf24"/>
  <text x="144" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">1929 古田</text>
  <text x="144" y="77" text-anchor="middle" font-size="7" fill="#cbd5e1" font-family="system-ui, sans-serif">政治建军</text>
  <circle cx="200" cy="62" r="4.5" fill="#4ade80"/>
  <text x="200" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">1935 遵义</text>
  <text x="200" y="77" text-anchor="middle" font-size="7" fill="#6ee7b7" font-family="system-ui, sans-serif">生死转折</text>
  <circle cx="256" cy="62" r="4" fill="#38bdf8"/>
  <text x="256" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">1945 七大</text>
  <text x="256" y="77" text-anchor="middle" font-size="7" fill="#cbd5e1" font-family="system-ui, sans-serif">思想入章</text>
  <circle cx="318" cy="62" r="4.5" fill="#c084fc"/>
  <text x="318" y="48" text-anchor="middle" font-size="7.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">1949 七届二中</text>
  <text x="318" y="77" text-anchor="middle" font-size="7" fill="#e9d5ff" font-family="system-ui, sans-serif">城心+两务必</text>
  <rect x="14" y="92" width="332" height="44" rx="6" fill="#1e293b" stroke="#fbbf24" stroke-width="1"/>
  <text x="180" y="108" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">易混锚点：三湾改编(支部建连) · 瓦窑堡(35.12抗日统战) · 洛川(37.8全面抗战)</text>
  <text x="180" y="125" text-anchor="middle" font-size="8" fill="#cbd5e1" font-family="system-ui, sans-serif">改革开放轴：1978十一届三中全会(转折) → 1992十四大(市场经济) → 2024二十届三中</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "党史必考会议歌谣速记：20分钟打通百年党史时间线",
        platformNote: "B站公开课 · 考前急救爆款课",
        url: bili("李梦娇 党史 会议 口诀"),
      },
      {
        teacher: "马克公考",
        title: "中共党史高频考点串讲：重大会议与经典著作对应",
        platformNote: "B站公开课 · 政治+常识双杀",
        url: bili("马克 党史 重要会议"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "中共党史重大会议、地点与核心历史定性速背讲义",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "百年党史会议时间线与易混口号对照表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-07",
    name: "中国航天深海大国重器与前沿科技",
    shortName: "大国重器科技",
    arm: "changshi",
    module: "changshi",
    importanceTier: 2,
    bodyType: "main_star",
    orbitRadius: 0.44,
    armTwist: 0.20,
    elevation: -0.47,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "大国重器",
      "航天",
      "嫦娥六号",
      "天宫空间站",
      "天问一号",
      "奋斗者号",
      "拉索",
      "中国天眼",
      "九章量子",
      "核聚变",
    ],
    linkedQuestionIds: ["xc-cs-02"],
    tldr: "科技常识近三年几乎卷卷必考！精准锁定“谁干了哪项世界/中国首次”：嫦娥六号月背采样、天问一号火星、奋斗者号万米深潜、夸父/羲和探日、中国天眼射电望远镜！",
    plainGuide: {
      intuition:
        "我国大国重器的起名超有浪漫规律，记名字就能猜功能：【嫦娥】奔月探月、【天问】屈原问天探火星、【祝融】火神火星车、【羲和/夸父】逐日探太阳、【墨子】光影传量子、【悟空】火眼金睛找暗物质、【蛟龙/深海勇士/奋斗者】层层下潜深海！",
      trigger5s:
        "题干出现“大国重器/重大科技成就表述错误的是”→ 3秒查【任务对象有没有串台（月/火/日/深海）】【发射场/运载火箭/首次定语有没有被偷换】！",
      steps: [
        "太空舰队精准对号：①【嫦娥系列】：嫦娥四号（人类首次月背软着陆+玉兔二号）、嫦娥五号（月面采样返回）、【嫦娥六号】（2024年人类首次月球背面南极—艾特肯盆地采样返回！）；②【行星与探日】：天问一号+祝融号（火星绕落巡）、羲和号与夸父一号（探日）；③【天宫空间站】：天和核心舱 + 问天/梦天实验舱，神舟载人、天舟货运！",
        "四大发射场与火箭：①海南【文昌】纬度最低、靠海海运大型火箭（长征五号“胖五”）、省燃料；②酒泉（载人神舟主力）、太原（太阳同步轨道）、西昌（北斗地球同步轨道）。",
        "深海与海洋工程：①【奋斗者号】：全海深载人潜水器（马里亚纳海沟坐底 10909 米）；②【梦想号】：我国自主设计建造的首艘大洋钻探船；③【雪龙2号】：我国首艘自主建造极地破冰船；④【爱达·魔都号】：首艘国产大型邮轮；⑤【福建舰】：我国首艘电磁弹射型航母。",
        "前沿物理与量子/能源：①【FAST中国天眼】（贵州平塘）：500米口径球面【射电望远镜】（接收无线电波，非光学望远镜！）；②【九章/祖冲之号】：光量子与超导量子计算原型机；③【EAST东方超环】：“人造太阳”全超导托卡马克【核聚变】（非核裂变！）；④【华龙一号】：自主三代核电技术；⑤【C919】：国产大型干线客机。",
      ],
      pitfalls: [
        "把“中国天眼 FAST”偷换成“光学望远镜”：它是【射电望远镜】，看的是射电波脉冲星，不是光学成像！",
        "把“人造太阳 EAST”偷换成“可控核裂变”：太阳与东方超环均是【核聚变】（轻核聚变），而核电站（如华龙一号）目前是【核裂变】！",
        "混淆“嫦娥五号（月正采样）”与“嫦娥六号（月背采样）”，或混淆“文昌发射场（纬度最低）”与“酒泉发射场（载人神舟发射地）”！",
      ],
      memoryHook:
        "嫦六月背天问火，羲和夸父逐日行；奋斗万米天眼射，东方超环聚变明！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">中国大国重器浪漫命名图谱（一眼防任务对象串台）</text>
  <rect x="12" y="28" width="108" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">深空探测舰队</text>
  <text x="20" y="59" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 嫦娥六号：首月背采样</text>
  <text x="20" y="73" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 天问/祝融：火星绕落巡</text>
  <text x="20" y="87" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 羲和/夸父：探日工程</text>
  <text x="20" y="101" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">• 天和+问天+梦天=天宫</text>
  <rect x="126" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">深海极地重器</text>
  <text x="134" y="59" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 奋斗者号：万米深潜</text>
  <text x="134" y="73" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">• 梦想号：大洋钻探船</text>
  <text x="134" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 雪龙2号：国产破冰船</text>
  <text x="134" y="101" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">• 福建舰：电磁弹射航母</text>
  <rect x="240" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">前沿物理 &amp; 能源</text>
  <text x="248" y="59" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• 天眼FAST：射电(非光)</text>
  <text x="248" y="73" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• EAST：核聚变(非裂变)</text>
  <text x="248" y="87" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">• 墨子/九章：量子通信算</text>
  <text x="248" y="101" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">• 悟空：暗物质探测卫星</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">发射场：文昌纬度最低海运大箭 · 酒泉发神舟载人 · 西昌发北斗同步轨！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "马克公考",
        title: "2025/2026科技常识热点全汇总：航天深海与大国重器",
        platformNote: "B站公开课 · 时政科技必刷专题",
        url: bili("马克 科技常识 大国重器 航天"),
      },
      {
        teacher: "李梦娇",
        title: "最新科技成就速记课：嫦娥六号、梦想号与量子核聚变",
        platformNote: "B站公开课 · 考前急救高命中",
        url: bili("李梦娇 科技常识 航天 大国重器"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "2023-2026 我国重大科技成果、航天工程与前沿科技汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考科技常识“大国重器”高频真题解析集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-08",
    name: "古代重要制度与朝代变迁脉络",
    shortName: "古代制度与朝代",
    arm: "changshi",
    module: "changshi",
    importanceTier: 2,
    bodyType: "blue_giant",
    orbitRadius: 0.49,
    armTwist: -0.21,
    elevation: 0.52,
    magnitude: 4,
    frequencyTag: "高频必考",
    matchKeywords: [
      "古代制度",
      "选官制度",
      "科举制",
      "三省六部制",
      "郡县制",
      "行省制",
      "赋税制度",
      "两税法",
      "一条鞭法",
      "朝代顺序",
    ],
    tldr: "中国古代史必考三条主干制度演进：【中央官制】三公九卿→三省六部→废相设内阁→军机处；【选官】世袭→察举→九品中正→科举；【赋税】租庸调→两税法→一条鞭法→摊丁入亩！",
    plainGuide: {
      intuition:
        "历代皇帝搞改革其实就琢磨三件事：①怎么把权抓牢（中央废相强皇权、地方从分封→郡县→推恩令→行省）；②怎么挑听话能干的打工人（选官从拼爹察举→看门第九品→靠考试科举）；③怎么更省事地收税（从按人头收粮布→按资产两税→合起来收白银一条鞭→彻底废人头税摊丁入亩）！",
      trigger5s:
        "看到【某制度最早始于哪朝、某赋税变革对应哪朝、历史事件先后排序、某历史人物能不能喝到玉米/辣椒/读到某书】→ 立刻调出【三大制度朝代轴】！",
      steps: [
        "脉络1·中央与地方制度：①西周【分封制+宗法制】；②秦【三公九卿(丞相/太尉/御史大夫)+郡县制】；③汉武帝【推恩令(削藩)+刺史+中外朝】；④隋创唐完善【三省六部制】（中书草拟、门下审核封驳、尚书执行下辖吏户礼兵刑工）；⑤元【行省制】+宣政院管西藏；⑥明朱元璋【废丞相】、明成祖设【内阁】；⑦清雍正设【军机处】（君主专制顶峰）。",
        "脉络2·选官制度演进：先秦世卿世禄 → 汉代【察举制】（孝廉，自下而上推荐） → 魏晋南北朝【九品中正制】（上品无寒门） → 隋炀帝创、唐完善【科举制】（武则天首创【殿试与武举】，宋代糊名誊录，明清八股取士，1905清末废除）。",
        "脉络3·赋税制度演进（从人头税走向财产税）：唐前期【租庸调制】（以庸代役） → 唐中后期杨炎【两税法】（按资产夏秋两季，首次改变以人丁为主） → 明张居正【一条鞭法】（赋役合一折银征收） → 清雍正【摊丁入亩】（彻底废除两千多年人头税！）。",
        "脉络4·高频“穿越排雷”农作物与发明：汉张骞通西域传入【葡萄/石榴/胡萝卜/核桃/苜蓿】；宋传入【占城稻】；明中后期传入美洲作物【玉米/番薯/马铃薯/辣椒/烟草/花生】（所以苏轼、岳飞、关羽绝不可能吃炒辣椒、烤红薯！）。",
      ],
      pitfalls: [
        "搞混三省职能分工：中书省负责【草拟决策】，门下省负责【审议封驳】，尚书省负责【执行】；常考点把中书和门下职能对调！",
        "误把科举制记成唐太宗首创，或把殿试记成唐太宗首创：科举始于【隋炀帝设进士科】，殿试和武举始于【武则天】！",
        "把“文景之治/光武中兴/开皇之治/贞观之治/开元盛世/康乾盛世”朝代串台：牢记开皇是【隋文帝】，光武中兴是【东汉刘秀】，仁宣之治是【明朝】！",
      ],
      memoryHook:
        "秦郡汉察魏九品，隋科唐省元行省；明废丞相清军机，租庸两税一鞭丁！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">中国古代三大制度演进主干轴（常识文史提分骨）</text>
  <rect x="14" y="28" width="332" height="30" rx="5" fill="#78350f" fill-opacity="0.4" stroke="#fbbf24" stroke-width="1"/>
  <text x="24" y="46" font-size="8.2" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">官制：</text>
  <text x="64" y="46" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">秦三公九卿/郡县 → 隋唐三省六部 → 元行省 → 明废相设内阁 → 清军机处</text>
  <rect x="14" y="64" width="332" height="30" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
  <text x="24" y="82" font-size="8.2" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">选官：</text>
  <text x="64" y="82" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">先秦世袭 → 汉察举(孝廉) → 魏晋九品中正 → 隋炀帝科举(武则天殿试)</text>
  <rect x="14" y="100" width="332" height="30" rx="5" fill="#1e293b" stroke="#2dd4bf" stroke-width="1"/>
  <text x="24" y="118" font-size="8.2" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">赋税：</text>
  <text x="64" y="118" font-size="7.8" fill="#f8fafc" font-family="system-ui, sans-serif">唐租庸调 → 唐杨炎两税法(按资产) → 明一条鞭法(征银) → 清摊丁入亩(废丁税)</text>
  <text x="180" y="143" text-anchor="middle" font-size="7.8" fill="#94a3b8" font-family="system-ui, sans-serif">穿越排雷：葡萄石榴胡萝卜=汉通西域 · 玉米番薯辣椒花生=明代以后传入！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "中国古代史脉络口诀课：历代官制、选官与赋税一口背全",
        platformNote: "B站公开课 · 文史高分必刷",
        url: bili("李梦娇 古代制度 选官 赋税 口诀"),
      },
      {
        teacher: "马克公考",
        title: "常识人文历史核心串讲：朝代更迭、改革变法与穿越排雷",
        platformNote: "B站公开课 · 体系感极强",
        url: bili("马克 古代史 制度 科举 赋税"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "中国古代官制、选官、赋税及重大改革变法对比表",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "文史常识朝代排序锚点与高频历史穿越排雷笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 3：常识判断细分专题行星体（6颗 · 中外环）
  // ============================================================================
  {
    id: "cs-09",
    name: "行政许可与行政强制措施区分",
    shortName: "行政许可与强制",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.55,
    armTwist: 0.24,
    elevation: -0.59,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "行政许可",
      "行政强制措施",
      "行政强制执行",
      "查封扣押",
      "冻结存款",
      "代履行",
      "加处罚款",
      "听证",
      "具体行政行为",
      "行政确认",
    ],
    linkedQuestionIds: ["xc-cs-01"],
    tldr: "行政法四大行为一眼切开：【许可】是“批个准入证(驾照/营业执照)”；【处罚】是“做错事挨罚(罚款/吊销)”；【强制措施】是“出事前/查案中暂时控制(扣车/冻结)”；【强制执行】是“拒不履行决定被硬逼(加处罚款/拍卖/代履行)”！",
    plainGuide: {
      intuition:
        "拿开车违规做个全套对比：你去车管所考【驾照】= 行政许可；你酒驾被交警【吊销驾照+罚款2000】= 行政处罚；交警怕你醉醺醺继续撞人先【现场扣车】= 行政强制措施（暂时控制状态）；你拖着3个月死活不交那2000元罚款，交警按日【加处滞纳金】或申请法院强制划扣 = 行政强制执行！",
      trigger5s:
        "看见“下列属于行政强制措施/行政强制执行/行政许可的是”→ 3秒套【事前准入(许可) / 事后惩戒(处罚) / 临时控制(强制措施) / 逼迫履责(强制执行)】四分法！",
      steps: [
        "区分1·行政许可 vs 行政确认：给原本禁止的开绿灯发通行证（驾照、采矿证、律师证、施工许可）= 【行政许可】；单纯登记确认已有事实（结婚证、房产证、出生证、工伤认定、交通事故责任认定）= 【行政确认】！",
        "区分2·行政强制措施（4大类暂时控制）：①限制公民人身自由（如醒酒约束、传染病隔离）；②查封场所/设施/财物；③扣押财物；④冻结存款/汇款。（记忆要点：查封扣押期限一般≤30日，经批准最多延长30日；且【行政强制措施权不得委托】！）。",
        "区分3·行政强制执行（4大类逼你履责）：①加处罚款或者滞纳金（数额不得超出金钱给付义务数额！）；②划拨存款/汇款；③拍卖或依法处理查封扣押财物；④排除妨碍/恢复原状/【代履行】（比如你不拆违建/不清路障，政府雇人干完让你掏钱）。",
        "区分4·行政强制执行绝不乱用两红线：①不得在【夜间或法定节假日】实施行政强制执行（情况紧急除外）；②不得对居民生活采取【停止供水、供电、供热、供燃气】等方式迫使当事人履行！",
      ],
      pitfalls: [
        "把“结婚证/房产证”误当成行政许可：结婚登记和不动产登记只是确认民事状态，属于【行政确认】而非行政许可！",
        "把“罚款”和“加处罚款（滞纳金）”混为一谈：初犯开出的【罚款】是行政处罚；拒不交罚款后按日额外加收的【加处罚款】是行政强制执行！",
        "把“冻结存款”和“划拨存款”搞混：【冻结】只是冻住不让动（暂时性 = 强制措施）；【划拨】是直接把钱划走拿去抵债（终局性 = 强制执行）！",
      ],
      memoryHook:
        "准入许可确认实，查扣冻限是措施；加罚划拨拍代履，夜节不停水电气！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">四大行政行为精准辨析矩阵（一秒秒杀分类题）</text>
  <rect x="12" y="28" width="79" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="51" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">行政许可</text>
  <text x="51" y="59" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">事前开绿灯</text>
  <text x="51" y="74" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">驾照/采矿证</text>
  <text x="51" y="88" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">餐饮营业许可</text>
  <text x="51" y="105" text-anchor="middle" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">≠结婚证(确认)</text>
  <rect x="98" y="28" width="79" height="88" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="137" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">行政处罚</text>
  <text x="137" y="59" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">违法事后惩戒</text>
  <text x="137" y="74" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">警告/通报批评</text>
  <text x="137" y="88" text-anchor="middle" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">罚款/没收/吊销</text>
  <text x="137" y="105" text-anchor="middle" font-size="7.2" fill="#fde68a" font-family="system-ui, sans-serif">行政拘留</text>
  <rect x="184" y="28" width="79" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="223" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">强制措施</text>
  <text x="223" y="59" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">暂时性控制</text>
  <text x="223" y="74" text-anchor="middle" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">限制人身自由</text>
  <text x="223" y="88" text-anchor="middle" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">查封/扣押/冻结</text>
  <text x="223" y="105" text-anchor="middle" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">绝对不得委托!</text>
  <rect x="270" y="28" width="78" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="309" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">强制执行</text>
  <text x="309" y="59" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">终局逼迫履责</text>
  <text x="309" y="74" text-anchor="middle" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">加处罚款/滞纳</text>
  <text x="309" y="88" text-anchor="middle" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">划拨/拍卖/代履</text>
  <text x="309" y="105" text-anchor="middle" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">禁停水电气!</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">秒辨核心：冻结(暂时=措施) vs 划拨(拿走=执行) · 罚款(处罚) vs 加处罚款(执行)！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "行政法三大行为区分：许可、强制措施与强制执行秒杀",
        platformNote: "B站公开课 · 彻底告别傻傻分不清",
        url: bili("李梦娇 行政强制措施 行政强制执行 行政许可"),
      },
      {
        teacher: "马克公考",
        title: "常识行政法难点攻坚：查封扣押、代履行与许可设定",
        platformNote: "B站公开课 · 高频案例实战",
        url: bili("马克 行政许可 行政强制"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行政许可、行政强制法核心条文与分类辨析真题库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "四大行政行为易混对比清单与红线记忆卡",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-10",
    name: "民法典婚姻继承与遗嘱效力",
    shortName: "婚姻继承与遗嘱",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.60,
    armTwist: -0.26,
    elevation: 0.63,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "婚姻家庭",
      "离婚冷静期",
      "夫妻共同财产",
      "可撤销婚姻",
      "无效婚姻",
      "法定继承",
      "代位继承",
      "遗嘱效力",
      "打印遗嘱",
      "公证遗嘱",
    ],
    tldr: "婚姻继承记住三大民法典新变化：①协议离婚有30天冷静期，诉讼离婚无冷静期；②彻底取消【公证遗嘱优先】，数份有效遗嘱一律以【最后的为准】；③侄子外甥也能代位继承！",
    plainGuide: {
      intuition:
        "老辈人都以为“去公证处立的遗嘱效力最大，后面自己手写的都改不了”，民法典直接拍板废除了这条规矩！现在只要立遗嘱时清醒合法，不管是公证、打印、录音录像还是自书，出现冲突一律按【时间最后那一份】算数！",
      trigger5s:
        "看见【离婚冷静期、隐瞒重大疾病、彩礼/婚前买房、打印遗嘱、公证遗嘱冲突、侄甥继承】→ 3秒调出民法典婚姻继承四大新规！",
      steps: [
        "婚姻考点1·结婚、无效与可撤销：①法定婚龄男≥22岁、女≥20岁；②【无效婚姻】仅3种：重婚、近亲(直系/三代以内旁系)、未达法定婚龄；③【可撤销婚姻】2种：受胁迫、一方婚前隐瞒重大疾病未如实告知（1年内向【法院】请求撤销！）。",
        "婚姻考点2·离婚冷静期与夫妻财产：①【协议离婚】去民政局申请后有【30日冷静期】（期间任一方可撤回），届满后30日内双方再共同领证；【诉讼离婚】无冷静期！②婚前全款房、遗嘱明确只归一方的遗产、人身损害赔偿属【个人财产】；婚后工资、奖金、知识产权收益、投资收益属【共同财产】。",
        "继承考点3·法定继承顺序与代位继承：①第一顺序：【配偶、子女、父母】（丧偶儿媳对公婆/丧偶女婿对岳父母尽了主要赡养义务的，也作为第一顺序！）；②第二顺序：【兄弟姐妹、祖父母、外祖父母】；③民法典扩大【代位继承】：不仅被继承人子女先死由孙辈代位，【兄弟姐妹先死，其子女（侄子、侄女、外甥、外甥女）也可代位继承】！",
        "继承考点4·6种遗嘱形式与效力：①自书（亲笔签名+年月日，无需见证人）、代书、打印（每页签名+年月日+【2名以上】无利害关系见证人）、录音录像（2见证人）、口头（危急情况+2见证人，危急解除能立书面则失效）、公证；②核心新规：立有数份有效遗嘱内容抵触的，【以最后的遗嘱为准】（废除公证优先！）；【遗赠扶养协议 > 遗嘱/遗赠 > 法定继承】！",
      ],
      pitfalls: [
        "还用旧法判“公证遗嘱效力最高”：2021年民法典施行后已彻底取消公证遗嘱最高效力，只看【最后一份合法有效遗嘱】！",
        "打印遗嘱忘记“2名见证人 + 遗嘱人和见证人每一页都签名+年月日”：打印遗嘱少一个见证人或漏签页面日期即无效！",
        "认为“起诉离婚也要等30天冷静期”：大错！只有【协议离婚（去民政局）】才有30天冷静期，遭遇家暴等走法院诉讼离婚没有冷静期！",
      ],
      memoryHook:
        "协议离婚冷静月，隐病胁迫法院撤；遗嘱数份看最后，侄甥代位进民典！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">民法典婚姻继承新规：冷静期 · 代位扩围 · 遗嘱看最后</text>
  <rect x="14" y="28" width="160" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 婚姻家庭高频考点</text>
  <text x="22" y="59" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 无效：重婚 / 近亲 / 未达龄</text>
  <text x="22" y="73" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 可撤销：胁迫 / 婚前隐瞒重病</text>
  <text x="22" y="88" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">• 冷静期30天：仅限协议离婚!</text>
  <text x="22" y="103" font-size="7.4" fill="#cbd5e1" font-family="system-ui, sans-serif">• 个人财：婚前/人身赔/专指赠与</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.8" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 继承与遗嘱效力排行</text>
  <text x="194" y="59" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">扶养协议 ＞ 遗嘱 ＞ 法定继承</text>
  <text x="194" y="73" font-size="7.6" fill="#4ade80" font-family="system-ui, sans-serif">• 多份有效遗嘱：以【最后】为准!</text>
  <text x="194" y="88" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 打印/录像遗嘱：须≥2无利害见证</text>
  <text x="194" y="103" font-size="7.6" fill="#7dd3fc" font-family="system-ui, sans-serif">• 侄子/外甥新增可代位继承!</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">常考排雷：公证遗嘱不再拥有最高优先权；自书遗嘱无需见证人！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "民法典婚姻继承必背考点：遗嘱形式、代位继承与财产归属",
        platformNote: "B站公开课 · 生活案例秒懂",
        url: bili("李梦娇 婚姻 继承 遗嘱 民法典"),
      },
      {
        teacher: "马克公考",
        title: "常识判断继承法专题：打印遗嘱与离婚冷静期真题精析",
        platformNote: "B站公开课 · 高错坑全扫雷",
        url: bili("马克 民法典 婚姻 继承 遗嘱"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "民法典婚姻家庭编与继承编高频法条及真题汇总",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考遗嘱效力与法定继承顺位真题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-11",
    name: "劳动法与公务员法权益处分",
    shortName: "劳动与公务员法",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.64,
    armTwist: 0.28,
    elevation: -0.67,
    magnitude: 3,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "劳动法",
      "劳动合同法",
      "试用期",
      "加班费",
      "经济补偿",
      "公务员法",
      "处分期限",
      "警告记过",
      "任职回避",
      "辞退辞职",
    ],
    tldr: "考公人必备“入职护身法”：公务员处分期牢记【警6、记12、大18、降撤24】（绝无“降薪/留用察看”！）；劳动法牢记加班费【1.5 / 2 / 3 倍】与试用期上限【1 / 2 / 6 月】！",
    plainGuide: {
      intuition:
        "既然要考公务员，考官最爱检验你懂不懂体制内规矩和打工人权益：公务员6种处分像升级打怪——警告(6个月)、记过(12个月)、记大过(18个月)、降级(24个月)、撤职(24个月)、开除(直接出局，【没有解除处分一说】)；劳动合同试用期记住“31326”——合同不满3个月无试用期，3月~1年≤1个月，1~3年≤2个月，3年以上或无固定期限≤6个月！",
      trigger5s:
        "看见【警告记过撤职期限、不得辞退公务员情形、加班费倍数、试用期工资/时长、劳动争议仲裁】→ 3秒调出两张硬数字表！",
      steps: [
        "公务员法1·六种处分及影响期：【警告(6月)、记过(12月)、记大过(18月)、降级(24月)、撤职(24月)、开除】！处分期内不得晋升职务职级级别；除【警告】外，其余记过以上处分期间还【不得晋升工资档次】！（注意：公务员没有“记小过/罚款/留用察看”，那是党纪或事业单位！）。",
        "公务员法2·录用、回避与辞退：①新录用公务员试用期为【1年】；②曾因犯罪受过刑事处罚、被开除公职/党籍、被列为失信联合惩戒对象者【不得录用】；③【辞退】：旷工或者因公外出请假期满无正当理由逾期不归连续超过【15天】或一年内累计超过【30天】予以辞退；④【不得辞退】：因公致残确认丧失工作能力、患病在规定医疗期、女性孕期产期哺乳期。",
        "劳动法3·试用期与加班费：①试用期上限：＜3月(无)、3月~1年(≤1月)、1~3年(≤2月)、≥3年/无固定(≤6月)，【同一单位同一劳动者只能约定1次试用期】，试用期工资≥转正的80%且≥当地最低工资；②加班费：工作日延时【150%】、休息日不能补休【200%】、法定休假日【300%】（且法定节假日不能用调休抵消加班费！）。",
        "劳动法4·劳动争议解决：发生劳动争议，【劳动仲裁是向法院起诉的前置必经程序】（仲裁前置！不能跳过仲裁直接去法院告！），仲裁时效为1年。",
      ],
      pitfalls: [
        "把“警告”处分期间误写成不能涨工资档次：只有记过、记大过、降级、撤职不得晋升工资档次，受【警告】处分期间仍可正常晋升工资档次（只是不能提拔晋职）！",
        "把“法定节假日加班”说成“可以安排补休而不发3倍工资”：错！只有【周末休息日】加班可以先安排补休；【法定休假日（如国庆/春节）】加班必须给300%工资，不能用补休替代！",
        "把事业单位4种处分（警告6/记过12/降低岗位等级或撤职24/开除）和公务员6种处分混为一谈：公务员多“记大过(18月)”和“降级(24月)”！",
      ],
      memoryHook:
        "公处警六过十二，大过十八降撤二四；加班一点五二三，劳动起诉先仲裁！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">体制内与职场两部必考法：公务员处分期 + 劳动法硬红线</text>
  <rect x="14" y="28" width="164" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="96" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 公务员法 (6种处分)</text>
  <text x="22" y="59" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">警告(6月) · 记过(12月) · 大过(18月)</text>
  <text x="22" y="73" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">降级(24月) · 撤职(24月) · 开除(无期)</text>
  <text x="22" y="88" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">• 仅警告可升工资档 · 新录试用1年</text>
  <text x="22" y="102" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• 旷工连15/累30天辞退(孕产不辞)</text>
  <rect x="188" y="28" width="158" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="267" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 劳动法 / 合同法</text>
  <text x="196" y="59" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">• 试用期：3月~1年≤1 · 1~3年≤2 · ≥3年≤6</text>
  <text x="196" y="73" font-size="7.6" fill="#fde68a" font-family="system-ui, sans-serif">• 加班：平时1.5x · 周末2x · 法节3x</text>
  <text x="196" y="88" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• 法定节假日加班不可用补休替代!</text>
  <text x="196" y="102" font-size="7.5" fill="#5eead4" font-family="system-ui, sans-serif">• 劳动纠纷必须【先仲裁再起诉】</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">易混排雷：辞职前需服务年限或脱密期；因公致残/医疗期/三期女职工不得辞退！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "公务员法与劳动法高频考点口诀：处分期、回避与加班费",
        platformNote: "B站公开课 · 省考联考高频必考",
        url: bili("李梦娇 公务员法 劳动法 口诀"),
      },
      {
        teacher: "马克公考",
        title: "常识劳动法与公务员法精讲：一课搞定职场与体制法规",
        platformNote: "B站公开课 · 真题高频对比",
        url: bili("马克 公务员法 劳动合同法"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "新《公务员法》与《劳动合同法》重点法条速查汇编",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "公务员处分期与劳动法加班/试用期数字考点笔记",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-12",
    name: "宏观经济指标(GDP/CPI/基尼/恩格尔)",
    shortName: "宏观经济指标",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.69,
    armTwist: -0.29,
    elevation: 0.71,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "GDP",
      "GNP",
      "CPI",
      "PPI",
      "基尼系数",
      "恩格尔系数",
      "拉弗曲线",
      "菲利普斯曲线",
      "PMI",
      "宏观经济指标",
    ],
    linkedQuestionIds: ["xc-cs-03"],
    tldr: "常识经济头号必考六大仪表盘：GDP看国土(地域)、GNP看国籍(国民)、CPI查通胀(3%警戒)、基尼查贫富(0.4警戒，越小越均)、恩格尔查吃穿(越小越富)、PMI以50%为荣枯线！",
    plainGuide: {
      intuition:
        "给国家经济做体检就看这六个指标：GDP 是“在中国地盘上今年新造出来的最终商品总值”（二手房和老外在这开厂谁算谁不算一眼分清）；基尼系数测贫富悬殊（0是人人一样、1是一人独吞，超过0.4就拉响贫富分化警报）；恩格尔系数是“家里花在吃饭上的钱占总消费比重”——越穷越只能光买吃的，所以恩格尔系数越小越富裕！",
      trigger5s:
        "看见【GDP/GNP、二手房、CPI/PPI、基尼系数0.4、恩格尔系数、PMI 50%、失业率与通胀】→ 3秒查方向（越大越好还是越小越好！）和警戒数字！",
      steps: [
        "仪表1·GDP vs GNP（地域 vs 国籍）：①【GDP(国内生产总值)】按【国界/地域】算，只计【当年新生产的最终产品和服务】（特斯拉上海工厂产值算中国GDP，不算中间原材料、不算二手房/股票交易，但二手房【中介服务费】算GDP！）；②【GNP(国民生产总值)】按【国籍】算（中国籍华为员工在德国创造的产值算中国GNP）。",
        "仪表2·CPI、PPI 与 PMI：①【CPI(居民消费价格指数)】衡量生活物价通胀，一般增幅＞【3%】为通胀警戒线、＞5%为严重通胀；②【PPI】是工业生产者出厂价格指数（上游物价先导）；③【PMI(采购经理指数)】以【50%】为荣枯分界线（＞50%经济扩张，＜50%收缩）。",
        "仪表3·基尼系数 vs 恩格尔系数（最爱考正反方向！）：①【基尼系数】∈[0,1]，衡量【收入分配公平度】，越接近0越平均、越接近1越悬殊，国际公认警戒线为【0.4】；②【恩格尔系数】= 食品支出 ÷ 消费总支出，衡量【生活富裕程度】，系数【越小越富裕】（越有闲钱旅游买车！）！",
        "仪表4·两大经典经济学曲线：①【菲利普斯曲线】：短期内【通货膨胀率与失业率呈反向替代关系】（通胀高则失业低）；②【拉弗曲线】：倒U型描绘【税率与税收总额】关系（税率过高反而挫伤生产积极性导致总税收下降！）。",
      ],
      pitfalls: [
        "正反方向全部背反（xc-cs-03真题核心坑）：选项谎称“恩格尔系数越大越富裕”或“基尼系数越接近1越平均”——恰恰相反，【基尼越小越均、恩格尔越小越富】！",
        "把“妈妈在家做饭/买卖二手房/股票买卖/政府发养老金”计入 GDP：家务无市场交易、二手房非当年新产、股票和养老金仅是资产转移，均【不计入当年 GDP】！",
        "把 GDP 和 GNP 地域/国籍标准搞混：记字母 【D = Domestic(国内/地盘)】【N = National(国民/国籍)】，永不混淆！",
      ],
      memoryHook:
        "D看地盘N看籍，二手家务不计G；基尼零四防悬殊，恩格尔小才富裕；PMI五十看荣枯！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">宏观经济六大体检仪表盘（数值警戒线与正反方向）</text>
  <rect x="12" y="28" width="108" height="52" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="66" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">GDP(地盘) vs GNP(籍)</text>
  <text x="66" y="56" text-anchor="middle" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">仅计当年新产最终品</text>
  <text x="66" y="69" text-anchor="middle" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">不含二手房(含中介费)</text>
  <rect x="126" y="28" width="108" height="52" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="180" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">恩格尔系数 (吃/总)</text>
  <text x="180" y="56" text-anchor="middle" font-size="8" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">越小 ⇒ 生活越富裕!</text>
  <text x="180" y="69" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">＞59%贫困 · ＜30%富足</text>
  <rect x="240" y="28" width="108" height="52" rx="6" fill="#1e293b" stroke="#f87171" stroke-width="1.2"/>
  <text x="294" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">基尼系数 (贫富差)</text>
  <text x="294" y="56" text-anchor="middle" font-size="8" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">越近 0 越均 · 0.4警戒</text>
  <text x="294" y="69" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">越近 1 越贫富悬殊!</text>
  <rect x="12" y="88" width="164" height="46" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
  <text x="94" y="103" text-anchor="middle" font-size="8.4" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">CPI / PPI / PMI 警戒刻度</text>
  <text x="94" y="118" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">CPI＞3%通胀警戒 · PMI 50%荣枯线</text>
  <text x="94" y="129" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">PPI = 工业出厂价(上游传导CPI)</text>
  <rect x="184" y="88" width="164" height="46" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1"/>
  <text x="266" y="103" text-anchor="middle" font-size="8.4" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">高频双曲线</text>
  <text x="266" y="118" text-anchor="middle" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">菲利普斯：短期通胀↑与失业↓反比</text>
  <text x="266" y="129" text-anchor="middle" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">拉弗曲线：倒U型(税率过高反减收)</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "常识宏观经济指标全背完：GDP、基尼、恩格尔与经典曲线",
        platformNote: "B站公开课 · 每年必考常识母题",
        url: bili("李梦娇 GDP 基尼系数 恩格尔系数"),
      },
      {
        teacher: "马克公考",
        title: "经济常识高频指标与CPI/PMI通俗拆解（带真题练习）",
        platformNote: "B站公开课 · 零基础经济入门",
        url: bili("马克 经济常识 GDP CPI 基尼"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测经济常识六大指标与曲线真题精选讲义",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "宏观经济核心指标正反方向及警戒数值速记表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-13",
    name: "二十四节气物候与经典诗词对应",
    shortName: "节气与诗词对应",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "ringed_planet",
    orbitRadius: 0.73,
    armTwist: 0.30,
    elevation: -0.74,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "二十四节气",
      "节气歌",
      "惊蛰",
      "清明",
      "芒种",
      "白露",
      "传统节日",
      "诗词对应",
      "天干地支",
      "农历",
    ],
    tldr: "二十四节气靠太阳公转定日期（不是农历月亮！），记住唯一同时是节气又是节日的【清明】、反映降水/物候/温度的分类，再把高频诗词和传统节日一一锚定！",
    plainGuide: {
      intuition:
        "二十四节气是中国古人给地球绕太阳公转画的24个精准刻度（所以公历日期几乎固定，上半年在6日/21日前后，下半年在8日/23日前后！）。考题最爱玩“诗词猜节气/传统节日”：见“春雷动蛰虫”是惊蛰，见“东风夜放花千树”是元宵，见“茱萸/菊花”是重阳，见“家家乞巧望秋月”是七夕！",
      trigger5s:
        "看见【节气排序、哪组反映降水/农事、诗句对应哪个节气或传统节日】→ 立刻默念《节气歌》+【四季八节+降水物候分类+节日意象】！",
      steps: [
        "第一步·背死节气歌与四大分类：“春雨惊春清谷天，夏满芒夏暑相连；秋处露秋寒霜降，冬雪雪冬小大寒。”按内涵分4组：①表季节：立春/夏/秋/冬、春分/秋分、夏至/冬至；②表温度：小暑/大暑、处暑、小寒/大寒；③表降水：雨水、谷雨、白露、寒露、霜降、小雪、大雪；④表【物候农事】只有4个：【惊蛰、清明、小满、芒种】！",
        "第二步·节气高频细节：①唯一既是节气又是传统节日的是【清明】；②【小满】后没有“大满”（小满之后是芒种，体现谦虚哲学）；③“数九寒天”从【冬至】开始算，“三伏天”从夏至后第三个庚日开始入伏；④二十四节气是【太阳历（阳历）】成分，农历其实是阴阳合历！",
        "第三步·传统节日诗词意象速配：①【春节(正月初一)】爆竹、屠苏、桃符；②【元宵(正月十五)】花灯、火树银花、月上柳梢头；③【寒食/清明】禁烟火、柳枝、杏花村；④【端午(五月初五)】粽子、艾草、菖蒲、龙舟、屈原；⑤【七夕(七月初七)】乞巧、鹊桥、牛郎织女；⑥【中秋(八月十五)】明月、嫦娥、桂花；⑦【重阳(九月初九)】登高、插茱萸、赏菊饮菊花酒！",
        "第四步·古代计时与年龄称谓：一昼夜12时辰（子时23~1点、午时11~13点），五更起于戌时(19~21点一更)；年龄：豆蔻(女13~14)、及笄(女15)、弱冠(男20)、而立(30)、不惑(40)、知天命(50)、花甲(60)、古稀(70)、耄耋(80~90)、期颐(100)！",
      ],
      pitfalls: [
        "误把“二十四节气”说成根据月亮盈亏（阴历）制定：大错！二十四节气完全根据【太阳在黄道上的位置（地球公转）】制定，所以每年的公历日期差不超过1~2天！",
        "把“处暑”理解成“处于酷暑最热阶段”：“处”是终止、躲藏之意，【处暑 = 暑气到此结束】，属于秋季第二个节气！",
        "把“花朝节/上巳节(三月三踏青修禊，兰亭集序)”和端午/清明混为一谈，或把“豆蔻年华”错用来形容男子或20岁少女（豆蔻专指13~14岁少女）！",
      ],
      memoryHook:
        "惊清满芒农物候，太阳公转定节气；处暑出伏莫当热，屠苏花灯艾茱萸！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">二十四节气(太阳历)四大分类 &amp; 传统节日诗词锚点</text>
  <rect x="14" y="28" width="162" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="95" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 节气四大内涵分类</text>
  <text x="22" y="58" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">• 物候农事(必背)：惊蛰/清明/小满/芒种</text>
  <text x="22" y="72" font-size="7.5" fill="#7dd3fc" font-family="system-ui, sans-serif">• 降水：雨水/谷雨/白寒露/霜降/大小雪</text>
  <text x="22" y="86" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">• 温度：大小暑/处暑(暑止)/大小寒</text>
  <text x="22" y="101" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">• 无“大满” · 清明=节气+传统节日</text>
  <rect x="186" y="28" width="160" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 诗词猜传统节日密码</text>
  <text x="194" y="58" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">春节：屠苏/桃符 · 元宵：花灯/火树</text>
  <text x="194" y="72" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">寒食：禁烟火 · 端午：艾草/菖蒲/角黍</text>
  <text x="194" y="86" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">七夕：乞巧/鹊桥 · 重阳：茱萸/菊花</text>
  <text x="194" y="101" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">上巳(三月三)：踏青修禊(兰亭集序)</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">天文防坑：节气按太阳公转(阳历)定，公历日期固定；数九起于冬至，入伏看夏至后庚日！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "传统文化与二十四节气速背：物候分类、诗词节日与年龄称谓",
        platformNote: "B站公开课 · 人文常识高频必刷",
        url: bili("李梦娇 二十四节气 传统节日 诗词"),
      },
      {
        teacher: "马克公考",
        title: "常识高频诗词鉴赏：秒辨节气、节日与古代地理名胜",
        platformNote: "B站公开课 · 趣味带背不枯燥",
        url: bili("马克 二十四节气 诗词 常识"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "二十四节气物候分类、传统节日与古代称谓速背手册",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考节气与古诗词对应历年真题集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-14",
    name: "物理光学力学与生活化学常识",
    shortName: "物理与生活化学",
    arm: "changshi",
    module: "changshi",
    importanceTier: 3,
    bodyType: "pulsar",
    orbitRadius: 0.77,
    armTwist: -0.31,
    elevation: 0.77,
    magnitude: 3,
    frequencyTag: "高频必考",
    matchKeywords: [
      "生活物理",
      "光的折射",
      "光的反射",
      "光的散射",
      "物态变化",
      "升华凝华",
      "生活化学",
      "小苏打",
      "84消毒液",
      "合金",
    ],
    tldr: "物理化学常识贴近厨房和日常！光学背死【直、反、折、散、色散】五分法；物态变化分清【吸热/放热】；生活化学盯紧【84+洁厕灵产生毒氯气】【小苏打治胃酸/发酵】【干冰升华】！",
    plainGuide: {
      intuition:
        "中学理化忘光了？记住生活画面就够拿满分：看见水里筷子折了、海市蜃楼就是【折射】；天蓝云白晚霞红就是【散射】；冬天窗户上的冰花是水蒸气直接变冰【凝华(放热)】，衣柜樟脑丸凭空变小是【升华(吸热)】；厨房洁厕灵(盐酸)千万别混84消毒液(次氯酸钠)，一混就冒剧毒黄绿氯气！",
      trigger5s:
        "看见【海市蜃楼/彩虹/晚霞、白气/霜/雾凇、苏打/小苏打/漂白粉、灭火器/酸雨/金属合金】→ 3秒调出【光学五象 + 物态六变 + 厨房化学表】！",
      steps: [
        "物理1·光学五现象精准配对：①【直线传播】：小孔成像、日食月食、皮影戏、立竿见影；②【反射】：镜花水月、水中倒影、潜望镜、后视镜(凸面镜扩大视野)；③【折射】：海市蜃楼、潭清疑水浅、筷子折断、近视镜(凹透镜)/老花镜(凸透镜)；④【散射】：晴空蔚蓝、落日晚霞、雾灯用黄光(波长长穿透强)；⑤【色散】：雨后彩虹。",
        "物理2·物态变化与吸放热：①【吸热三变】：熔化(冰化水)、汽化(沸腾蒸发)、升华(干冰人工降雨、樟脑丸变小、冻肉变干)；②【放热三变】：凝固(结冰)、液化(夏天冰棍冒“白气”、露水、烧水壶白雾)、凝华(霜、雪、雾凇、窗花)。记牢：“白气”绝不是气，是水蒸气遇冷【液化】成的小水珠！",
        "物理3·力学与电磁热点：①惯性只与【质量】有关，与速度无关！②流体压强【流速越快压强越小】（飞机机翼升力、地铁站安全黄线、香蕉球）；③安全电压≤36V，家用220V交流电，保险丝熔点低电阻大。",
        "化学4·生活化学必考清单：①【小苏打】= 碳酸氢钠(NaHCO₃，烘焙膨松/治胃酸)；【苏打/纯碱】= 碳酸钠(Na₂CO₃，去油污/不是碱是盐！)；②【84消毒液(NaClO) + 洁厕灵(HCl) → 剧毒氯气(Cl₂)】；③油锅起火绝不用水浇（油浮水上火势更大），应【盖锅盖隔绝氧气】；电器起火断电后用干粉/二氧化碳灭火器；④【青铜】=铜锡合金，【黄铜】=铜锌合金，【生铁/钢】=铁碳合金（生铁含碳量＞钢）。",
      ],
      pitfalls: [
        "把“雾凇、霜、冰花”错当成凝固：空气中水蒸气直接变固态小冰晶叫【凝华】，液态水变冰才叫凝固！",
        "把“海市蜃楼”当成光的反射，或把“水中倒影”当成折射：海市蜃楼是大气密度不均引起的【折射(全反射)】，水面照镜子般的倒影是【反射】，水底鹅卵石看起来变浅才是【折射】！",
        "认为“速度越快惯性越大”：大错！惯性大小唯一取决于物体【质量】，与速度大小毫无关系（只是速度大动能大，刹车距离长）！",
      ],
      memoryHook:
        "海市水浅是折射，天空蓝红散射来；白气液化霜凝华，八四洁厕毒氯排！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">生活物理化学核心三板斧：光学五象 · 物态六变 · 厨房化学</text>
  <rect x="12" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="66" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">① 光学五分法</text>
  <text x="20" y="58" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">直线：小孔/日食月食</text>
  <text x="20" y="71" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">反射：倒影/镜花水月</text>
  <text x="20" y="84" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">折射：海市/潭清疑水浅</text>
  <text x="20" y="97" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">散射：蓝天/落日晚霞</text>
  <text x="20" y="109" font-size="7.4" fill="#c084fc" font-family="system-ui, sans-serif">色散：雨后七色彩虹</text>
  <rect x="126" y="28" width="108" height="88" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="180" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">② 物态变化吸放热</text>
  <text x="134" y="59" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">吸热：熔化/汽化/升华</text>
  <text x="134" y="72" font-size="7.3" fill="#cbd5e1" font-family="system-ui, sans-serif">  (干冰降雨/樟脑丸小)</text>
  <text x="134" y="88" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">放热：凝固/液化/凝华</text>
  <text x="134" y="101" font-size="7.3" fill="#fde68a" font-family="system-ui, sans-serif">  (白气液化 · 霜雪凝华)</text>
  <rect x="240" y="28" width="108" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="294" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">③ 生活化学排雷</text>
  <text x="248" y="59" font-size="7.4" fill="#fca5a5" font-family="system-ui, sans-serif">• 84+洁厕灵 → 毒氯气</text>
  <text x="248" y="73" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 小苏打(NaHCO3)治胃酸</text>
  <text x="248" y="87" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">• 青铜(铜锡) 黄铜(铜锌)</text>
  <text x="248" y="101" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">• 油锅着火盖盖忌泼水</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">力学考点：惯性仅取决于质量(与速度无关) · 流速越快压强越小(机翼升力)！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "马克公考",
        title: "科技生活常识秒懂课：光学力学物态变化与日常化学",
        platformNote: "B站公开课 · 文科生理化救星",
        url: bili("马克 物理 化学 生活常识 考公"),
      },
      {
        teacher: "李梦娇",
        title: "生活物理化学高频口诀：一次搞定折射散射与厨房化学",
        platformNote: "B站公开课 · 省考常识常客",
        url: bili("李梦娇 物理 化学 常识口诀"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测生活物理光学力学与化学高频真题精选",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "文科生必背理化生活常识速查表与经典误区汇总",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  // ============================================================================
  // Tier 4：常识判断外环边疆细节微星（5颗 · 外环）
  // ============================================================================
  {
    id: "cs-15",
    name: "生物遗传代谢与人体急救医学",
    shortName: "生物医学急救",
    arm: "changshi",
    module: "changshi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.82,
    armTwist: 0.34,
    elevation: -0.81,
    magnitude: 2,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "生物医学",
      "维生素缺乏",
      "血型遗传",
      "心肺复苏",
      "海姆立克",
      "烧烫伤急救",
      "抗生素",
      "胰岛素",
      "光合作用",
      "人体器官",
    ],
    tldr: "生物医学急救最爱考“土办法全是错的”：烫伤立刻冲冷水别抹牙膏酱油、流鼻血微低头别仰头、鱼刺卡喉去医院别吞饭喝醋、抗生素只杀细菌不治病毒感冒！",
    plainGuide: {
      intuition:
        "行测医学急救题简直是家庭群谣言粉碎机：凡是长辈土方子——烫伤抹牙膏、卡鱼刺咽馒头、流鼻血仰头堵纸、一感冒就吃头孢阿莫西林——在选择题里99%都是错误项！再加上四大维生素缺乏症（A夜盲、B1脚气、C坏血、D佝偻），轻松稳拿生活生物分！",
      trigger5s:
        "看见【急救措施是否正确、缺少哪种维生素、抗生素/疫苗、红白细胞血小板、胰岛素/甲状腺、光合呼吸作用】→ 立即扫描【土方子排雷 + 维生素四件套】！",
      steps: [
        "医学1·四大必背急救铁律：①【烫伤】：立即用流动冷水持续冲洗15~30分钟降温（忌冰敷、忌涂牙膏酱油香油！）；②【异物呛咳窒息】：采用【海姆立克急救法】（站背后握拳顶脐上两指向上向内冲击）；③【心肺复苏 CPR】：胸外按压部位两乳头连线中点、频率100~120次/分、深度5~6cm，按压与人工呼吸比【30 : 2】；④【鼻出血】：身体微前倾低头，捏紧鼻翼压迫止血（忌仰头防血呛入气管！）。",
        "医学2·维生素缺乏四件套：①缺【维A】→ 夜盲症、干眼症（吃胡萝卜/动物肝脏）；②缺【维B1】→ 脚气病（注意是神经炎/水肿，不是真菌感染脚癣！）；③缺【维C】→ 坏血病、牙龈出血；④缺【维D】→ 儿童佝偻病、成人骨质疏松（晒太阳促合成、助钙吸收）。",
        "生物3·血液、激素与用药：①红细胞(运氧，成熟无细胞核)、白细胞(吞噬病菌，发炎升高)、血小板(止血凝血)；②【胰岛素】是人体唯一直接降血糖激素（蛋白质类，只能注射不能口服！）；缺碘致大脖子病(地方性甲状腺肿)；③【抗生素（青霉素/头孢/阿莫西林）】只对【细菌】有效，对普通病毒性感冒/流感完全无效！",
        "生物4·细胞、遗传与植物代谢：①线粒体=“动力车间”(呼吸作用放能)、叶绿体=植物光合作用(吸收CO₂放O₂，夜间无光只呼吸不光合，所以卧室不宜放过多绿植)；②人体最大消化腺是【肝脏】（分泌胆汁不含消化酶，仅乳化脂肪）；③DNA双螺旋结构，人类23对染色体(男XY、女XX，胎儿性别由父方精子决定)。",
      ],
      pitfalls: [
        "把“口服胰岛素”当成正确治糖尿病方案：胰岛素是蛋白质，吃进胃里会被胃蛋白酶消化失效，必须皮下注射！",
        "混淆“脚气病（缺维生素B1）”和“脚气/足癣（真菌感染）”：常考题最爱拿这两者偷换概念！",
        "把“胆汁”当成含消化酶的消化液：胆汁由【肝脏】分泌（胆囊仅负责储存浓缩），且胆汁中【不含消化酶】，仅对脂肪起物理乳化作用！",
      ],
      memoryHook:
        "A夜B脚C坏血，D促补钙防佝偻；烫冲冷水血低头，抗生杀菌不杀毒！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">生物医学与科学急救排雷板（粉碎土方子谣言）</text>
  <rect x="12" y="28" width="164" height="88" rx="6" fill="#7f1d1d" fill-opacity="0.4" stroke="#f87171" stroke-width="1.2"/>
  <text x="94" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fca5a5" font-family="system-ui, sans-serif">① 科学急救 vs 谣言雷区</text>
  <text x="20" y="59" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">✓ 烫伤：流动冷水冲 (✗涂牙膏酱油)</text>
  <text x="20" y="73" font-size="7.5" fill="#4ade80" font-family="system-ui, sans-serif">✓ 鼻血：微低头捏鼻翼 (✗仰头塞纸)</text>
  <text x="20" y="87" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">✓ 窒息：海姆立克 · CPR按压呼吸 30:2</text>
  <text x="20" y="101" font-size="7.5" fill="#fca5a5" font-family="system-ui, sans-serif">✗ 抗生素只杀细菌 · 对病毒流感无效!</text>
  <rect x="184" y="28" width="164" height="88" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="43" text-anchor="middle" font-size="8.6" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 维生素 &amp; 人体生理</text>
  <text x="192" y="59" font-size="7.5" fill="#f8fafc" font-family="system-ui, sans-serif">维A夜盲 · 维B1脚气病 · 维C坏血</text>
  <text x="192" y="73" font-size="7.5" fill="#fde68a" font-family="system-ui, sans-serif">维D佝偻/骨松(晒太阳助补钙)</text>
  <text x="192" y="87" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">• 胰岛素降血糖(仅注射不可口服)</text>
  <text x="192" y="101" font-size="7.5" fill="#cbd5e1" font-family="system-ui, sans-serif">• 肝脏分泌胆汁(无消化酶,乳化脂肪)</text>
  <text x="180" y="136" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="system-ui, sans-serif">血细胞分工：红细胞运氧(成熟无核) · 白细胞抗炎杀菌 · 血小板凝血止血！</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "马克公考",
        title: "生物医学与急救常识专题：维生素、激素与科学急救全扫雷",
        platformNote: "B站公开课 · 生活急救必考",
        url: bili("马克 生物 医学 急救 常识"),
      },
      {
        teacher: "李梦娇",
        title: "生物医学速背口诀：人体器官、急救与遗传常识一课通",
        platformNote: "B站公开课 · 高频趣味记忆",
        url: bili("李梦娇 生物 医学 常识口诀"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测常识生物代谢、医学常识与日常急救真题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "国考省考生物医学与科学急救高频母题解析",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-16",
    name: "中国山川河流地形气候与世界地理",
    shortName: "中国与世界地理",
    arm: "changshi",
    module: "changshi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.86,
    armTwist: -0.35,
    elevation: 0.84,
    magnitude: 2,
    frequencyTag: "高频必考",
    matchKeywords: [
      "中国地理",
      "三级阶梯",
      "秦岭淮河",
      "长江黄河",
      "五岳",
      "喀斯特地貌",
      "雅丹地貌",
      "丹霞地貌",
      "世界海峡",
      "季风气候",
    ],
    tldr: "中国地理抓牢“两线三阶梯+五大名山+四大奇特地貌”：秦岭—淮河是南北全能分界线；一二阶梯昆仑祁连横断、二三阶梯大太巫雪；喀斯特水溶、雅丹风蚀、丹霞红砂岩！",
    plainGuide: {
      intuition:
        "把中国地图想象成一只面向太平洋的三层大台阶：西边青藏高原最高（第一阶梯），中间黄土/内蒙古/云贵高原和盆地（第二阶梯），东边肥沃平原丘陵（第三阶梯），所以长江黄河统统“一江春水向东流”！遇到各地地貌奇观，直接看雕刻大师是谁：水流溶洞是【喀斯特】，大风狂吹是【雅丹】，红崖赤壁是【丹霞】！",
      trigger5s:
        "看见【阶梯分界山脉、秦岭淮河、长江黄河省区与干支流、地貌成因、五岳位置、世界海峡/洋流】→ 3秒调出中国地理骨架图！",
      steps: [
        "地理1·三大重要地理分界线：①【一、二阶梯界线】：昆仑山—祁连山—横断山脉；②【二、三阶梯界线】：大兴安岭—太行山—巫山—雪峰山；③【秦岭—淮河线】（全能线）：1月0℃等温线、800mm等降水量线、暖温带与亚热带、湿润与半湿润、水田与旱地、南方与北方分界！④【胡焕庸线】：黑河—腾冲（我国人口东密西疏分界线）。",
        "地理2·长江黄河与名山湖泊：①长江(6300km第一长河，发源青海唐古拉山，注东海)与黄河(5464km母亲河，发源青海巴颜喀拉山，注渤海，下游地上河)；【共同流经的唯二省区：青海、四川】！②【五岳】：东泰(鲁)、西华(陕)、南衡(湘)、北恒(晋)、中嵩(豫)；③我国最大淡水湖【鄱阳湖】(江西)，最大咸水湖/最大湖【青海湖】。",
        "地理3·四大高频地貌成因：①【喀斯特地貌】：流水化学溶蚀(桂林山水/云南石林/贵州溶洞)；②【雅丹地貌】：干旱区【风力侵蚀】(新疆魔鬼城)；③【丹霞地貌】：红色砂砾岩经流水侵蚀形成赤壁丹崖(广东丹霞山/甘肃张掖)；④【黄土地貌】：流水侵蚀冲刷(千沟万壑黄土高原)。",
        "地理4·世界地理必背锚点：①【马六甲海峡】连太平洋与印度洋；【霍尔木兹海峡】“世界油阀”；【白令海峡】隔亚美+国际日期变更线；【直布罗陀海峡】连地中海与大西洋；②世界最大平原亚马孙、最大高原巴西、最高高原青藏、最长山脉安第斯、最深海沟马里亚纳。",
      ],
      pitfalls: [
        "把“长江和黄河共同流经省份”错记成包括甘肃或陕西：长江不流经甘肃陕西，黄河不流经重庆湖北，两条大河共同流经的只有【青海】和【四川】两省！",
        "混淆“雅丹地貌”与“丹霞地貌”：看到带“丹”字就以为雅丹是红石头——错！【丹霞】才是红色砂岩水蚀，【雅丹】是维语“陡壁小丘”，属于干旱大风吹出来的风蚀地貌！",
        "把“内海”概念搞混：我国的两大内海是【渤海】和【琼州海峡】；黄海、东海、南海属边缘海！",
      ],
      memoryHook:
        "一二昆祁横，二三大太巫雪峰；青川双河过，喀水雅风丹红岩！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">中国地理三级阶梯剖面 &amp; 奇特地貌雕刻师速查</text>
  <polygon points="18,108 18,46 104,46 116,74 220,74 232,96 342,96 342,108" fill="#78350f" fill-opacity="0.38" stroke="#fbbf24" stroke-width="1.4"/>
  <text x="61" y="64" text-anchor="middle" font-size="8.2" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">第一阶梯</text>
  <text x="61" y="76" text-anchor="middle" font-size="7.2" fill="#cbd5e1" font-family="system-ui, sans-serif">青藏高原(&gt;4000m)</text>
  <text x="168" y="88" text-anchor="middle" font-size="8.2" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">第二阶梯 (高原/盆地)</text>
  <text x="288" y="105" text-anchor="middle" font-size="8" font-weight="700" fill="#6ee7b7" font-family="system-ui, sans-serif">第三阶梯 (平原/丘陵)</text>
  <text x="110" y="40" text-anchor="middle" font-size="7.2" fill="#fca5a5" font-family="system-ui, sans-serif">昆仑·祁连·横断</text>
  <line x1="110" y1="43" x2="110" y2="66" stroke="#f87171" stroke-dasharray="2 2" stroke-width="1.1"/>
  <text x="228" y="65" text-anchor="middle" font-size="7.2" fill="#5eead4" font-family="system-ui, sans-serif">大兴安岭·太行·巫山·雪峰</text>
  <line x1="226" y1="69" x2="226" y2="90" stroke="#2dd4bf" stroke-dasharray="2 2" stroke-width="1.1"/>
  <rect x="14" y="114" width="332" height="24" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="0.9"/>
  <text x="180" y="129" text-anchor="middle" font-size="7.8" fill="#e2e8f0" font-family="system-ui, sans-serif">地貌：喀斯特(流水溶蚀) · 雅丹(风蚀) · 丹霞(红岩水蚀)  |  长江黄河共经：青海+四川</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "中国地理与世界地理口诀课：山脉阶梯、河流地貌全秒杀",
        platformNote: "B站公开课 · 空间地图辅助记忆",
        url: bili("李梦娇 中国地理 三级阶梯 地貌"),
      },
      {
        teacher: "马克公考",
        title: "常识地理必考图谱：秦岭淮河、五大名山与世界海峡",
        platformNote: "B站公开课 · 图文并茂超直观",
        url: bili("马克 地理常识 地貌 山脉"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考中国地形河流、气候地貌与世界地理真题库",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "地理分界线、五岳四大名楼及奇特地貌速记表",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-17",
    name: "诸子百家典籍与传统戏曲非遗",
    shortName: "百家典籍与非遗",
    arm: "changshi",
    module: "changshi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.90,
    armTwist: 0.36,
    elevation: -0.87,
    magnitude: 2,
    frequencyTag: "高频必考",
    matchKeywords: [
      "诸子百家",
      "儒道法墨",
      "四书五经",
      "史记",
      "资治通鉴",
      "京剧",
      "昆曲",
      "生旦净丑",
      "书法篆隶楷行草",
      "世界非遗",
    ],
    tldr: "人文艺术常识盯紧四张文化名片：诸子百家名言归派（儒仁礼、道无为、法严刑、墨兼爱非攻）；四大经典史书体例；戏曲生旦净丑与脸谱色彩；书法五体与春节申遗等中国非遗！",
    plainGuide: {
      intuition:
        "传统文化考题就像逛国家博物馆：看到名言猜学派，说“民贵君轻/克己复礼”必是儒家，说“兼爱非攻/节用尚贤”必是墨家，说“小国寡民/道法自然”必是道家，说“法术势/赏罚分明”必是法家！看到戏曲脸谱颜色，红脸忠勇关公、白脸奸诈曹操、黑脸刚直包公，一眼秒杀！",
      trigger5s:
        "看见【某句先秦古文出自哪家、史记/汉书/资治通鉴体例、京剧昆曲脸谱行当、汉字书体演变、中医典籍、中国非遗名录】→ 3秒调出人文名片卡！",
      steps: [
        "名片1·诸子百家核心标签：①【儒家】：孔子(仁礼、有教无类)、孟子(性善论、民贵君轻)、荀子(性恶论、礼法并用)；②【道家】：老子(《道德经》、道法自然、无为而治、朴素辩证)、庄子(齐物、逍遥游)；③【墨家】：墨子(兼爱、非攻、尚贤、节用、《墨经》载小孔成像)；④【法家】：韩非子(法术势结合、中央集权)；⑤【兵家】：孙武《孙子兵法》。",
        "名片2·古代典籍之最：①【四书】：大学、中庸、论语、孟子；【五经】：诗、书、礼、易、春秋；②【史书双璧】：司马迁《史记》(我国第一部【纪传体通史】，“史家之绝唱，无韵之离骚”)、司马光《资治通鉴》(我国第一部【编年体通史】)、班固《汉书》(第一部纪传体断代史)；③【科技农业医药】：《齐民要术》(现存最早完整农书)、《天工开物》(宋应星“17世纪工艺百科”)、《梦溪笔谈》(沈括)、《黄帝内经》(现存最早医书)、《伤寒杂病论》(张仲景“医圣”)、《本草纲目》(李时珍)。",
        "名片3·戏曲艺术与脸谱：①【昆曲】是“百戏之祖”(首个入选人类非遗的中国戏曲)；【京剧】形成于清乾隆徽班进京，“国粹”，四大行当【生、旦、净(大花脸)、丑(小花脸/鼻梁抹白)】；②脸谱色：红忠勇(关羽)、黑刚直(包拯/张飞)、白奸诈(曹操)、蓝绿草莽(窦尔敦)。",
        "名片4·汉字书体与最新非遗：①书体演进：甲骨文 → 金文 → 小篆(秦统一) → 隶书(汉，古今汉字分水岭) → 楷书/行书/草书；天下第一行书王羲之《兰亭集序》；②2024年底【中国春节】正式列入联合国教科文组织人类非物质文化遗产代表作名录！",
      ],
      pitfalls: [
        "把《史记》和《资治通鉴》体例搞反：《史记》是【纪传体】通史（按人物写本纪列传），《资治通鉴》是【编年体】通史（按年代顺排）；《春秋》《左传》也是编年体！",
        "把“百戏之祖”错配给京剧：京剧是清代才诞生的“国粹”，比它古老几百年的【昆曲】才是“百戏之祖”！",
        "把“小篆”当成古今汉字的分水岭：从象形线条彻底变为横平竖直笔画的【隶书（隶变）】才是古今汉字的分水岭！",
      ],
      memoryHook:
        "儒仁道法墨兼爱，史记纪传通鉴编；昆曲百戏京国粹，隶变分界春入遗！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">中华人文四张高频名片：百家 · 典籍 · 戏曲 · 书体非遗</text>
  <rect x="12" y="28" width="164" height="52" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 诸子百家归派密码</text>
  <text x="20" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">儒:仁礼/性善恶 · 道:无为/齐物</text>
  <text x="20" y="70" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">墨:兼爱非攻/小孔 · 法:法术势集权</text>
  <rect x="184" y="28" width="164" height="52" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">② 史书与科技典籍之最</text>
  <text x="192" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">《史记》纪传通 · 《资治通鉴》编年通</text>
  <text x="192" y="70" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">齐民(农) · 天工(工艺) · 黄帝(最早医)</text>
  <rect x="12" y="88" width="164" height="48" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="94" y="102" text-anchor="middle" font-size="8.5" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 戏曲行当与脸谱</text>
  <text x="20" y="116" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">昆曲=百戏之祖 · 京剧=生旦净丑</text>
  <text x="20" y="129" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">红忠(关) 黑直(包) 白奸(曹) 丑鼻白</text>
  <rect x="184" y="88" width="164" height="48" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="102" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">④ 汉字演变 &amp; 非遗</text>
  <text x="192" y="116" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">甲→金→小篆→【隶书分水岭】→楷行草</text>
  <text x="192" y="129" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">《兰亭集序》第一行书 · 春节列入非遗</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "文学艺术常识速背：诸子百家、史书典籍与国粹京剧非遗",
        platformNote: "B站公开课 · 文史高分必看",
        url: bili("李梦娇 诸子百家 典籍 京剧 非遗"),
      },
      {
        teacher: "马克公考",
        title: "常识人文专题串讲：传统戏曲、书画篆刻与世界文化遗产",
        platformNote: "B站公开课 · 结合最新申遗热点",
        url: bili("马克 传统文化 戏曲 诸子百家"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "国考省考传统文化、诸子百家典籍与非遗常识汇总",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "ProfessorZhi/gwy-zhenti",
        note: "古代科技医药典籍与戏曲书法真题集",
        url: "https://github.com/ProfessorZhi/gwy-zhenti",
      },
    ],
  },

  {
    id: "cs-18",
    name: "公文写作15种法定文种与行文规则",
    shortName: "法定公文与行文",
    arm: "changshi",
    module: "changshi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.94,
    armTwist: -0.37,
    elevation: 0.89,
    magnitude: 1,
    frequencyTag: "易错雷区",
    matchKeywords: [
      "公文写作",
      "15种法定公文",
      "请示",
      "报告",
      "通知",
      "通报",
      "通告",
      "公告",
      "函",
      "发文字号",
    ],
    tldr: "常识+申论贯彻执行双杀考点！记住15种法定公文别混进“计划/总结/倡议书”；牢记【请示一文一事须批复、报告不夹带请示、平级往来全用函、发文字号用六角括号〔2025〕且不加“第”和“0”】！",
    plainGuide: {
      intuition:
        "机关发公文像穿正装，每种文种都有严格身份和上下级方向：向上级要钱要批示用【请示】（一次只求一件事，别顺带报喜！），向上级汇报工作用【报告】（不用回复）；平级单位之间打商量全用【函】；向全世界国内外宣布大事用【公告】，在一定范围内发规矩用【通告】，机关内部发任务开会转发文件用【通知】，表扬批评曝光案例用【通报】！",
      trigger5s:
        "看见【发文字号格式、选哪个文种最恰当、能不能越级行文、请示vs报告、通知vs通报vs通告】→ 3秒查【15法定文种表 + 行文方向与版头格式雷区】！",
      steps: [
        "考点1·15种法定公文按方向分类：①【上行文】：请示（事前、一文一事、需批复）、报告（事后/汇报、不得夹带请示）、议案；②【下行文】：决议、决定、命令(令)、公报、公告、通告、通知、通报、批复；③【平行文】：函（不相隶属机关商洽/询问/请求批准，哪怕级别不同只要不隶属也用函！）；④【多向文】：意见、纪要。",
        "考点2·最易混“四通”一眼辨：①【公告】：向【国内外】宣布重要事项（如最高法公告、央行发纪念币）；②【通告】：在【一定范围内】应当遵守或周知的事项（如某路段施工禁行通告）；③【通知】：机关常用“万金油”，发布规章、转发文件、布置工作、开会任免；④【通报】：表彰先进、批评错误、传达重要精神（带教育警示作用）。",
        "考点3·发文字号与版头格式四大雷区：①年份用【六角括号〔2025〕】，绝不用方括号[2025]或圆括号(2025)；②顺序号【不加“第”字、不编虚位“0”】（正确：国办发〔2025〕3号；错误：国办发[2025]第03号！）；③联合行文使用【主办机关】发文字号；④公文标题除法规规章名加书名号外，一般【不用标点符号】！",
        "考点4·行文规则核心红线：①行文应当确有必要，一般【不得越级行文】（特殊紧急情况越级行文，应当同时【抄送被越过的机关】）；②向上级机关行文，原则上【主送一个上级机关】，不得抄送下级机关；③党委和政府的办公厅(室)可以根据本级党委、政府授权，向下级党委、政府行文！",
      ],
      pitfalls: [
        "发文字号漏检“六角括号/第字/虚位0”：省考和事业单位公文改错题80%都在发文字号里埋这三个坑！",
        "以为平级才能用“函”：错！只要两个单位【互不隶属】（比如某县教育局向某市公安交警支队商洽校园周边交通整治），即使行政级别一高一低，也必须用平行文【函】，绝不能用请示！",
        "把“总结、计划、倡议书、感谢信、简报”当成法定公文：这几个只是事务性应用文书，不在《党政机关公文处理工作条例》规定的【15种法定公文】之内！",
      ],
      memoryHook:
        "上请报议平用函，公告中外通告圈；通知万金通报奖，六角无第不加零！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">15种法定公文方向速辨 + 发文字号高频改错图</text>
  <rect x="12" y="28" width="164" height="62" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">高频易混“四通” &amp; 请示报告</text>
  <text x="20" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">公告(国内外) · 通告(一定范围遵守)</text>
  <text x="20" y="69" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">通知(部署转发) · 通报(表彰批评)</text>
  <text x="20" y="82" font-size="7.4" fill="#5eead4" font-family="system-ui, sans-serif">请示(一文一事要批) · 函(不相隶属)</text>
  <rect x="184" y="28" width="164" height="62" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.6" font-weight="700" fill="#7dd3fc" font-family="system-ui, sans-serif">发文字号三雷区 (必考!)</text>
  <text x="266" y="59" text-anchor="middle" font-size="9" font-weight="700" fill="#4ade80" font-family="system-ui, sans-serif">✓ 国办发〔2025〕3号</text>
  <text x="266" y="73" text-anchor="middle" font-size="8" fill="#fca5a5" font-family="system-ui, sans-serif">✗ 国办发[2025]第03号</text>
  <text x="266" y="85" text-anchor="middle" font-size="7.1" fill="#cbd5e1" font-family="system-ui, sans-serif">用六角括号 · 无“第”字 · 无虚位“0”</text>
  <rect x="12" y="98" width="336" height="38" rx="6" fill="#0f172a" stroke="#2dd4bf" stroke-width="1"/>
  <text x="180" y="113" text-anchor="middle" font-size="8" font-weight="700" fill="#ccfbf1" font-family="system-ui, sans-serif">行文铁律：一般不越级(越级须抄送被越级机关) · 上行文不抄送下级 · 报告禁夹带请示</text>
  <text x="180" y="128" text-anchor="middle" font-size="7.5" fill="#94a3b8" font-family="system-ui, sans-serif">15法定文种不含：计划、总结、简报、倡议书、调查报告（属事务性文书）</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "公文常识速记课：15种法定文种、发文字号与行文规则",
        platformNote: "B站公开课 · 常识+申论双受益",
        url: bili("李梦娇 法定公文 15种 行文规则"),
      },
      {
        teacher: "马克公考",
        title: "机关公文处理高频考点精讲：通知通告通报与请示报告",
        platformNote: "B站公开课 · 省考事业编高频",
        url: bili("马克 公文写作 法定文种"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "《党政机关公文处理工作条例》15文种与格式标准讲义",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "法定公文易混辨析与发文字号改错清单",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },

  {
    id: "cs-19",
    name: "微观市场失灵与外部性/机会成本",
    shortName: "微观经济概念",
    arm: "changshi",
    module: "changshi",
    importanceTier: 4,
    bodyType: "frontier_dwarf",
    orbitRadius: 0.98,
    armTwist: 0.38,
    elevation: -0.91,
    magnitude: 1,
    frequencyTag: "高频必考",
    matchKeywords: [
      "微观经济",
      "机会成本",
      "沉没成本",
      "边际效用递减",
      "外部性",
      "市场失灵",
      "公共物品",
      "信息不对称",
      "替代品互补品",
      "需求弹性",
    ],
    tldr: "微观经济专考接地气的生活选择概念：没选的最高收益叫【机会成本】、花出去收不回的叫【沉没成本】、第5个包子不好吃叫【边际效用递减】、化工厂排污污染下游叫【负外部性】！",
    plainGuide: {
      intuition:
        "微观经济学就是把生活小纠结起了洋气名字：你花60元买电影票看了半小时发现是大烂片，舍不得60元硬坐完受罪——那60元就是已经泼出去的水【沉没成本】，理性决策绝不应被它绑架！你辞掉年薪15万的工作脱产考公，放弃的那15万就是你的【机会成本】！",
      trigger5s:
        "看见【买票烂片、放弃A选B、越吃越腻、工厂排污/养蜂授粉、二手车柠檬市场、粮食汽油涨价需求变不变、四大市场结构】→ 3秒精准对号！",
      steps: [
        "概念1·三大成本与效用：①【机会成本】：为了做A而【放弃的最高价值选项B】（鱼与熊掌不可兼得）；②【沉没成本】：已经发生且无法收回的成本（理性人不纠结沉没成本）；③【边际效用递减】：连续消费同一物品，每多吃1口带来的新增满足感越来越少（第1个包子真香，第5个想吐）。",
        "概念2·需求弹性、替代品与互补品：①【缺乏弹性(刚需)】：米面油盐、食盐、救命药（涨价大家也得买，所以“谷贱伤农”！）；【富有弹性(非刚需)】：黄金首饰、奢侈品、旅游（降价能“薄利多销”！）；②【替代品】：猪肉涨价→鸡肉需求涨（反向同涨）；③【互补品】：汽油大涨→燃油车需求跌（一荣俱荣一损俱损）。",
        "概念3·市场失灵四大原因：①【垄断】（定价权导致效率损失）；②【外部性】：不经市场交易就影响别人——化工厂排污/二手烟是【负外部性】，接种疫苗/果园旁养蜂授粉/门前种花是【正外部性】；③【公共物品】：非排他性+非竞争性（国防、路灯、灯塔，易出现“搭便车”只能靠政府供给）；④【信息不对称】：二手车“柠檬市场”（劣币驱逐良币/逆向选择）与买了全险后乱开车的【道德风险】。",
        "概念4·四大市场竞争结构：完全竞争(农产品) → 垄断竞争(餐饮/服装/洗发水，差异化竞争) → 寡头垄断(石油/电信/汽车) → 完全垄断(国家电网/铁路/自来水)。",
      ],
      pitfalls: [
        "把“机会成本”算成放弃的【所有选项收益总和】：大错！你有3个选择（年薪15万、12万、10万），不管选哪一个，机会成本只是你放弃的那些选项里【价值最高的那1个】（不是 12+10=22万）！",
        "把“谷贱伤农”归因于“富有弹性”：恰恰相反！粮食是【生活必需品（需求缺乏弹性）】，大丰收导致粮价暴跌，但大家每天吃的饭量几乎不会增加，导致农民总收入反而下降！",
        "混淆“公共物品”和“拥挤收费物品”：真正的纯公共物品必须同时具备【非排他性（挡不住别人用）】和【非竞争性（多一人用不影响别人用）】，比如国防、无线广播、路灯！",
      ],
      memoryHook:
        "弃高机会泼沉没，五包递减谷贱刚；排污负外路灯公，柠檬逆向信息差！",
    },
    diagramSvg: `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="360" height="150" rx="12" fill="#0b1120" stroke="#1e293b" stroke-width="1"/>
  <text x="180" y="18" text-anchor="middle" font-size="10" font-weight="700" fill="#fde68a" font-family="system-ui, sans-serif">微观经济四大高频生活概念全景卡</text>
  <rect x="12" y="28" width="164" height="52" rx="6" fill="#78350f" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.2"/>
  <text x="94" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fef08a" font-family="system-ui, sans-serif">① 成本与效用心理</text>
  <text x="20" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">机会成本：放弃的【最高】价值</text>
  <text x="20" y="70" font-size="7.4" fill="#fde68a" font-family="system-ui, sans-serif">沉没成本：已花难收回(如烂片票)</text>
  <rect x="184" y="28" width="164" height="52" rx="6" fill="#1e293b" stroke="#2dd4bf" stroke-width="1.2"/>
  <text x="266" y="42" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5eead4" font-family="system-ui, sans-serif">② 弹性与关联商品</text>
  <text x="192" y="56" font-size="7.4" fill="#f8fafc" font-family="system-ui, sans-serif">粮食刚需缺弹性 ⇒ 谷贱伤农</text>
  <text x="192" y="70" font-size="7.4" fill="#4ade80" font-family="system-ui, sans-serif">奢侈品富弹性 ⇒ 薄利多销</text>
  <rect x="12" y="88" width="336" height="48" rx="6" fill="#1e293b" stroke="#c084fc" stroke-width="1.2"/>
  <text x="180" y="102" text-anchor="middle" font-size="8.6" font-weight="700" fill="#e9d5ff" font-family="system-ui, sans-serif">③ 市场失灵四大症结 (需要“有为政府”出手)</text>
  <text x="180" y="116" text-anchor="middle" font-size="7.6" fill="#f8fafc" font-family="system-ui, sans-serif">垄断  |  外部性(排污=负 · 蜜蜂/疫苗=正)  |  公共物品(国防/路灯)  |  信息不对称(柠檬市场)</text>
  <text x="180" y="129" text-anchor="middle" font-size="7.3" fill="#94a3b8" font-family="system-ui, sans-serif">关联商品：替代品(猪/鸡肉)一涨另需求涨 · 互补品(油/车)一涨另需求跌</text>
</svg>`,
    bilibiliCourses: [
      {
        teacher: "李梦娇",
        title: "微观经济学常识一口气吃透：机会成本、弹性与市场失灵",
        platformNote: "B站公开课 · 常识+申论双用",
        url: bili("李梦娇 微观经济 机会成本 外部性"),
      },
      {
        teacher: "马克公考",
        title: "经济常识微观专题：谷贱伤农、公共物品与柠檬市场精讲",
        platformNote: "B站公开课 · 结合生活案例好懂",
        url: bili("马克 微观经济 市场失灵 机会成本"),
      },
    ],
    openTextbookRefs: [
      {
        repo: "ERRRC/kaogongzhentizhengliu",
        note: "行测微观经济高频术语（机会成本、外部性、弹性）真题集",
        url: "https://github.com/ERRRC/kaogongzhentizhengliu",
      },
      {
        repo: "miss-mumu/developer2gwy",
        note: "微观经济学概念与四大市场结构对比速背卡",
        url: "https://github.com/miss-mumu/developer2gwy",
      },
    ],
  },
];

export const ARM_CHANGSHI_EDGES: KnowledgeEdge[] = [
  // 法律板块内部深度织网
  {
    source: "cs-01",
    target: "cs-02",
    relation: "prerequisite",
    label: "宪法确立行政机关体系与法治原则，统领行政处罚与复议法",
  },
  {
    source: "cs-01",
    target: "cs-03",
    relation: "prerequisite",
    label: "宪法保护公民财产权与人身权，民法典将其细化为物权合同侵权",
  },
  {
    source: "cs-01",
    target: "cs-04",
    relation: "prerequisite",
    label: "宪法赋予检察院与法院司法职权，刑法严守罪刑法定底线",
  },
  {
    source: "cs-02",
    target: "cs-09",
    relation: "contrast",
    label: "行政处罚(事后惩戒)与行政许可、强制措施、强制执行核心四分",
  },
  {
    source: "cs-02",
    target: "cs-04",
    relation: "contrast",
    label: "严辨行政处罚(罚款/拘留)与刑罚(罚金/拘役)的法律界限",
  },
  {
    source: "cs-02",
    target: "cs-11",
    relation: "synergy",
    label: "行政机关依法行政与公务员法内部处分回避机制互为表里",
  },
  {
    source: "cs-03",
    target: "cs-10",
    relation: "advanced",
    label: "民法典总则物权侵权延伸至婚姻家庭冷静期与继承遗嘱新规",
  },
  {
    source: "cs-03",
    target: "cs-11",
    relation: "contrast",
    label: "普通民事合同适用民法典，用工雇佣受劳动合同法特别倾斜保护",
  },
  {
    source: "cs-01",
    target: "cs-11",
    relation: "synergy",
    label: "宪法公民劳动权与国家工作人员纪律在劳动法与公务员法落地",
  },
  {
    source: "cs-02",
    target: "cs-18",
    relation: "synergy",
    label: "行政机关作出决定与通报处罚依赖15种法定公文规范行文",
  },
  // 经济板块内部织网
  {
    source: "cs-05",
    target: "cs-12",
    relation: "synergy",
    label: "依据GDP、CPI、PMI等宏观体检指标反向启动财政与货币工具箱",
  },
  {
    source: "cs-05",
    target: "cs-19",
    relation: "synergy",
    label: "微观市场失灵(垄断/外部性/公共品)正是政府宏观财政介入依据",
  },
  {
    source: "cs-12",
    target: "cs-19",
    relation: "contrast",
    label: "宏观总量仪表盘与微观个体成本弹性形成经济学完整双视角",
  },
  // 党史、古代史与传统文化织网
  {
    source: "cs-06",
    target: "cs-01",
    relation: "prerequisite",
    label: "中共党史重大转折与建国历程奠定我国宪法根本政治制度",
  },
  {
    source: "cs-08",
    target: "cs-06",
    relation: "prerequisite",
    label: "中国古代制度演进向下衔接近现代百年党史历史脉络",
  },
  {
    source: "cs-08",
    target: "cs-17",
    relation: "synergy",
    label: "历代朝代制度变迁与诸子百家典籍、史书戏曲书体演变交织印证",
  },
  {
    source: "cs-08",
    target: "cs-13",
    relation: "synergy",
    label: "古代农耕赋税朝代史与二十四节气、传统节日诗词称谓高频同题",
  },
  {
    source: "cs-13",
    target: "cs-17",
    relation: "synergy",
    label: "节气传统节日意象与中国非遗(春节/昆曲)、经典古籍一脉相承",
  },
  {
    source: "cs-13",
    target: "cs-16",
    relation: "synergy",
    label: "二十四节气太阳公转气候变化与秦岭淮河、中国季风地理深度绑定",
  },
  // 科技、物理化学、生物地理织网
  {
    source: "cs-07",
    target: "cs-14",
    relation: "synergy",
    label: "大国重器(天眼射电/东方超环核聚变/航母电磁)以物理光学电磁为底层",
  },
  {
    source: "cs-07",
    target: "cs-16",
    relation: "synergy",
    label: "文昌酒泉发射场选址、深海奋斗者号与极地雪龙2号紧扣地理常识",
  },
  {
    source: "cs-14",
    target: "cs-15",
    relation: "synergy",
    label: "物理化学原理与生物代谢(光合呼吸)、急救科学常识常跨学科出题",
  },
  {
    source: "cs-14",
    target: "cs-16",
    relation: "synergy",
    label: "物态变化(霜雪雾凇)与光学散射折射直接解释气象与自然地理奇观",
  },
  {
    source: "cs-15",
    target: "cs-13",
    relation: "synergy",
    label: "人体生理代谢养生常识与传统中医典籍、二十四节气物候相互呼应",
  },
  {
    source: "cs-06",
    target: "cs-18",
    relation: "synergy",
    label: "党政机关行文规则与重大历史会议决议、公报、决定文种直接对应",
  },
  {
    source: "cs-16",
    target: "cs-17",
    relation: "synergy",
    label: "五岳名山大川地理坐标与古诗词名楼典故、非遗地域文化高频联考",
  },
];
