import type { KnowledgeEdge } from "@/types/galaxy";

/**
 * 56 high-value cross-arm galactic constellation filaments linking all 7 spiral arms.
 * Connects prerequisites, contrasts, cross-subject exam synergies, and advanced leaps.
 */
export const CROSS_ARM_EDGES: KnowledgeEdge[] = [
  // 政治理论 × 申论方法论（核心大作文与政论立意星链）
  { source: "zz-01", target: "sh-03", relation: "synergy", label: "中国式现代化统领大作文高站位总论点" },
  { source: "zz-02", target: "sh-13", relation: "synergy", label: "新质生产力直接拆解大作文三大分论点" },
  { source: "zz-03", target: "sh-02", relation: "synergy", label: "精准政治定语直接转化为申论高分规范词" },
  { source: "zz-04", target: "sh-16", relation: "synergy", label: "三中全会改革主线直通营商环境与政府市场专题" },
  { source: "zz-05", target: "sh-19", relation: "synergy", label: "以人民为中心提供大作文结尾升华金句" },
  { source: "zz-06", target: "sh-14", relation: "synergy", label: "全过程人民民主赋能基层微治理与群众参与" },
  { source: "zz-08", target: "sh-06", relation: "synergy", label: "党的自我革命转化为监督问责与机制对策" },
  { source: "zz-11", target: "sh-15", relation: "synergy", label: "乡村振兴战略直通文旅融合与产业振兴申论素材" },
  { source: "zz-12", target: "sh-15", relation: "synergy", label: "两山理念与双碳目标支撑生态文旅大作文" },
  { source: "zz-13", target: "sh-15", relation: "synergy", label: "文化自信与两个结合提升文旅申论思想深度" },
  { source: "zz-09", target: "sh-16", relation: "synergy", label: "全国统一大市场支撑有为政府与有效市场论证" },
  { source: "zz-10", target: "sh-13", relation: "synergy", label: "教育科技人才一体构成递进式分论点模型" },

  // 政治理论 × 常识判断（法政经史联动与对比）
  { source: "zz-07", target: "cs-01", relation: "prerequisite", label: "全面依法治国以宪法国家机构与公民权利为根基" },
  { source: "zz-07", target: "cs-02", relation: "contrast", label: "法治政府理念落地到行政处罚与新行政复议法条" },
  { source: "zz-09", target: "cs-05", relation: "synergy", label: "宏观政策与双循环联动财政政策与货币政策工具" },
  { source: "zz-09", target: "cs-12", relation: "synergy", label: "高质量发展考核对接GDP/CPI等宏观经济指标" },
  { source: "zz-08", target: "cs-06", relation: "prerequisite", label: "党的自我革命脉络植根于中共党史重要会议节点" },
  { source: "zz-10", target: "cs-07", relation: "synergy", label: "科技自立自强呼应航天深海大国重器前沿科技" },
  { source: "zz-18", target: "cs-19", relation: "contrast", label: "马政经价值规律与西方微观市场失灵双重视角对照" },

  // 言语理解 × 申论方法论（阅读切片到材料解剖无缝迁徙）
  { source: "yy-02", target: "sh-01", relation: "synergy", label: "行文脉络总分总切片直接迁移为申论材料五色解剖" },
  { source: "yy-01", target: "sh-04", relation: "synergy", label: "转折因果关键词快速定位申论归纳概括得分句" },
  { source: "yy-06", target: "sh-02", relation: "synergy", label: "高频政务固定搭配无缝升级申论白话为规范词" },
  { source: "yy-09", target: "sh-05", relation: "synergy", label: "并列结构全面概括法直治申论单一要素漏点" },
  { source: "yy-04", target: "sh-06", relation: "synergy", label: "隐性对策反推思维助力申论提出针对性落地对策" },
  { source: "yy-14", target: "sh-07", relation: "synergy", label: "体裁风格匹配助力贯彻执行公文语境精准切换" },
  { source: "yy-15", target: "sh-09", relation: "synergy", label: "上下文同义替换思维直通申论词句理解表层释义" },
  { source: "yy-19", target: "sh-01", relation: "advanced", label: "长篇章快扫定位术大幅压缩申论6000字读材料耗时" },

  // 言语理解 × 判断推理（语义逻辑同源共振）
  { source: "yy-01", target: "pd-07", relation: "prerequisite", label: "言语必要条件(只有才)与判断翻译推理完全同源" },
  { source: "yy-08", target: "pd-19", relation: "contrast", label: "细节判断排雷与日常结论从弱原则共享偷换概念陷阱" },
  { source: "yy-05", target: "pd-08", relation: "synergy", label: "成语感情色彩与语义轻重直接用于类比推理二级辨析" },
  { source: "yy-11", target: "pd-02", relation: "synergy", label: "指代词与话题一致精准锁定论证削弱的论点靶心" },
  { source: "yy-03", target: "pd-13", relation: "synergy", label: "四维语境关键词抓取提升定义判断主体客体拆解速度" },

  // 言语理解 × 政治理论（政务语境词汇库）
  { source: "zz-03", target: "yy-06", relation: "synergy", label: "中央文件高频政治定语与言语政务固定搭配高度重合" },
  { source: "zz-04", target: "yy-03", relation: "synergy", label: "政策文件热点语境高频出现在国省考逻辑填空题干" },

  // 资料分析 × 数量关系（考场数资同源速算核心网）
  { source: "zl-07", target: "sl-11", relation: "synergy", label: "混合增长率线段法与数量十字交叉法底层数学完全同构" },
  { source: "zl-01", target: "sl-03", relation: "synergy", label: "百化分特征分数大幅提速数量经济利润打折与利润率" },
  { source: "zl-02", target: "sl-01", relation: "synergy", label: "截位估算结合代入排除/整除特性实现数资双模块秒杀" },
  { source: "zl-08", target: "sl-11", relation: "advanced", label: "平均数变化与混合平均分问题共享比例杠杆思维" },
  { source: "zl-11", target: "sl-07", relation: "synergy", label: "倍数与翻番概念直通数量和差倍比设份数速解" },
  { source: "zl-16", target: "sl-03", relation: "synergy", label: "乘积增长率(总价=单价×数量)与数量利润模型无缝打通" },
  { source: "zl-14", target: "sl-17", relation: "contrast", label: "资料时间区间坑(累计/同比)与数量星期日期推算呼应排雷" },
  { source: "zl-18", target: "sl-19", relation: "synergy", label: "资料综合分析倒序排雷与数量10秒战略挑题共构时间经济学" },

  // 判断推理 × 数量关系（结构化建模与组合思维）
  { source: "pd-09", target: "sl-08", relation: "synergy", label: "六面体空间重构与几何立体割补共练空间想象能力" },
  { source: "pd-17", target: "sl-08", relation: "advanced", label: "三视图截面图直接辅助立体几何表面积体积求解" },
  { source: "pd-15", target: "sl-05", relation: "synergy", label: "组合排列最大信息代入与排列组合分类枚举思维互补" },
  { source: "pd-07", target: "sl-10", relation: "synergy", label: "逻辑集合推出关系与两集合/三集合容斥文氏图底层相通" },
  { source: "pd-14", target: "sl-09", relation: "synergy", label: "真假推理反证思维与最不利构造极端假设法互为镜像" },

  // 常识判断 × 申论方法论（实务法理与公文制度底座）
  { source: "cs-18", target: "sh-07", relation: "prerequisite", label: "15种法定公文文种与行文规则是申论贯彻执行格式铁律" },
  { source: "cs-02", target: "sh-14", relation: "synergy", label: "行政执法与复议程序赋予基层治理申论对策极强法治专业度" },
  { source: "cs-05", target: "sh-16", relation: "synergy", label: "财政贴息/减税降费工具直接充实营商环境申论对策" },
  { source: "cs-11", target: "sh-14", relation: "synergy", label: "公务员法权责与基层减负政策增强体制内实务站位" },

  // 常识判断 × 判断推理（法律定义与文化类比底座）
  { source: "cs-03", target: "pd-13", relation: "synergy", label: "民法典物权合同侵权概念高频作为判断定义判断母体" },
  { source: "cs-04", target: "pd-13", relation: "synergy", label: "刑法正当防卫与犯罪形态精准提速法学类定义判断" },
  { source: "cs-13", target: "pd-18", relation: "synergy", label: "二十四节气与诗词地理高频考入类比推理常识对应" },
  { source: "cs-17", target: "pd-18", relation: "synergy", label: "诸子百家典籍与非遗戏曲支撑人文类比推理秒杀" },
  { source: "cs-14", target: "pd-02", relation: "synergy", label: "物理化学实验原理帮助快速识别科学类论证削弱的另有他因" },
];
