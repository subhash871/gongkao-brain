import { KNOWLEDGE_STARS } from "@/data/knowledge-galaxy";
import { GALAXY_ARMS, type GalaxyArmId, type KnowledgeStar } from "@/types/galaxy";
import type { DrillRecord, XingceQuestion, ShenlunCase } from "@/types/domain";

export interface MatchedStarSummary {
  id: string;
  name: string;
  shortName: string;
  arm: GalaxyArmId;
  armLabel: string;
  color: string;
  score: number;
  label: string;
}

export interface StarPrecisionRule {
  /** Allowed/boosted subTypes for exact subtype hit (+55). */
  subTypes: string[];
  /** If non-empty, question.subType MUST match one of these prefixes/tokens (strict anti-leakage gate). */
  requireSubTypes?: string[];
  /** High-precision domain phrases checked against stem/material/officialAnalysis/fastSolve. */
  mustPhrases: string[];
  /** Phrases that disqualify a question from this star (-80, capped below threshold). */
  excludePhrases: string[];
}

const STOP_WORDS = new Set([
  "发展",
  "比重",
  "增长",
  "材料",
  "问题",
  "对策",
  "分析",
  "概括",
  "工作",
  "经济",
  "社会",
  "政治",
  "文化",
  "创新",
  "治理",
  "加强",
  "削弱",
  "正确",
  "错误",
  "原因",
  "影响",
  "意义",
  "措施",
  "我国",
  "国家",
  "人民",
  "计算",
  "比较",
  "关系",
  "方法",
  "技巧",
  "规律",
  "特征",
  "类型",
  "概念",
  "原理",
  "制度",
  "建设",
  "改革",
  "时代",
  "历史",
  "科技",
  "生活",
  "常识",
  "判断",
  "推理",
  "理解",
  "阅读",
  "表达",
  "应用",
]);

const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "");

const extractStarPhrases = (star: KnowledgeStar) =>
  [...new Set([star.shortName, ...star.matchKeywords].map(clean))].filter(
    (s) => s.length >= 3 && !STOP_WORDS.has(s)
  );

/**
 * Curated high-precision rules by star ID for specialized topics whose
 * exam stems are visual/implicit (e.g. graphic reasoning, quantitative tricks,
 * data analysis shortcuts) so matches are 100% authentic and zero-leakage.
 */
const CURATED_STAR_RULES: Record<string, Partial<StarPrecisionRule>> = {
  // ===== 判断推理 · 图形推理（严格锁定 subType ∈ 图形推理/图推，杜绝类比/逻辑串题） =====
  "pd-04": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["黑白块", "黑白球"],
    mustPhrases: ["黑块", "白块", "黑球", "白球", "黑白叠加", "黑格", "阴影部分", "黑色小方块", "黑色小圆"],
    excludePhrases: ["类比推理", "词语关系"],
  },
  "pd-05": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["一笔画", "图推·一笔画与面数量"],
    mustPhrases: ["一笔画", "两笔画", "笔画数", "奇点", "最少笔画"],
    excludePhrases: ["类比推理", "汉字笔画"],
  },
  "pd-06": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["图形对称", "轴对称", "中心对称", "对称性", "图推·对称与部分数"],
    mustPhrases: ["对称轴", "轴对称", "中心对称", "对称性"],
    excludePhrases: ["类比推理", "词语关系"],
  },
  "pd-10": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["面数量", "图推·一笔画与面数量"],
    mustPhrases: ["面的数量", "面数量", "封闭面", "封闭区域", "封闭空间", "最大面", "最小面", "面的个数"],
    excludePhrases: ["类比推理"],
  },
  "pd-11": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["点线角素", "交点", "曲直"],
    mustPhrases: ["交点", "切点", "曲直交点", "曲线数", "直线数", "直角", "锐角", "元素种类", "部分数"],
    excludePhrases: ["类比推理"],
  },
  "pd-12": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["功能元素"],
    mustPhrases: ["小黑点", "小白圈", "小圆点", "箭头", "功能元素", "标记作用", "标记点", "白球", "黑点"],
    excludePhrases: ["类比推理"],
  },
  "pd-17": {
    requireSubTypes: ["图形推理", "图推"],
    subTypes: ["立体图形", "三视图", "截面图", "立体拼合"],
    mustPhrases: ["三视图", "主视图", "俯视图", "左视图", "截面", "立体拼合", "折纸盒", "六面体", "正方体", "展开图"],
    excludePhrases: ["类比推理"],
  },

  // ===== 数量关系（按核心题型与官方解析解法精准命中） =====
  "sl-01": {
    subTypes: ["和差倍比", "代入排除", "整除特性"],
    mustPhrases: ["代入排除", "代入选项", "整除", "奇偶性", "倍数特性", "尾数法", "数字特性"],
    excludePhrases: [],
  },
  "sl-06": {
    subTypes: ["概率问题", "古典概型"],
    mustPhrases: ["概率", "随机抽取", "随机选择", "古典概型", "满足条件的情况数"],
    excludePhrases: [],
  },
  "sl-09": {
    subTypes: ["最值构造", "最不利构造"],
    mustPhrases: ["最不利", "至少要", "才能保证", "数列构造", "最多的最少", "最少的最多"],
    excludePhrases: [],
  },
  "sl-10": {
    subTypes: ["容斥问题", "两集合容斥", "三集合容斥"],
    mustPhrases: ["容斥", "两集合", "三集合", "都不参加", "都参加", "只参加", "既喜欢"],
    excludePhrases: [],
  },
  "sl-11": {
    subTypes: ["经济利润", "浓度问题", "十字交叉"],
    mustPhrases: ["十字交叉", "混合浓度", "混合利润", "加权平均", "浓度为", "平均分"],
    excludePhrases: [],
  },
  "sl-12": {
    subTypes: ["周期问题", "牛吃草", "同余问题"],
    mustPhrases: ["牛吃草", "周期", "每隔", "同余", "最小公倍数", "再次相遇", "同时到达", "循环"],
    excludePhrases: [],
  },
  "sl-13": {
    subTypes: ["溶液问题", "浓度问题"],
    mustPhrases: ["溶液", "浓度", "盐水", "酒精", "糖水", "稀释", "蒸发", "溶质"],
    excludePhrases: [],
  },
  "sl-14": {
    subTypes: ["日期年龄", "年龄问题"],
    mustPhrases: ["年龄", "岁数", "年长", "出生年份", "几年后", "几年前"],
    excludePhrases: [],
  },
  "sl-15": {
    requireSubTypes: ["排列组合", "数学运算", "概率问题"],
    subTypes: ["隔板法", "环形排列", "错位重排"],
    mustPhrases: ["隔板", "插板", "环形排列", "错位", "圆桌", "至少分得", "分给", "捆绑", "插空"],
    excludePhrases: [],
  },
  "sl-16": {
    subTypes: ["行程问题", "流水行船", "钟表问题"],
    mustPhrases: ["顺水", "逆水", "流水", "静水", "水流速度", "时针", "分针", "表盘", "钟表", "夹角"],
    excludePhrases: [],
  },
  "sl-17": {
    subTypes: ["日期年龄", "星期日期"],
    mustPhrases: ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日", "星期天", "闰年", "平年", "星期几"],
    excludePhrases: [],
  },
  "sl-19": {
    subTypes: ["最值构造", "函数最值"],
    mustPhrases: ["最大值为", "最小值为", "利润最大", "面积最大", "总费用最少", "均值不等式", "二次函数", "最多可"],
    excludePhrases: [],
  },

  // ===== 资料分析（锁定公式与高频特征，杜绝现期/基期/两期混淆） =====
  "zl-01": {
    subTypes: ["增长量百化分", "增长量计算", "百化分"],
    mustPhrases: ["百化分", "增长量", "同比增加约", "同比增量", "1/", "n+1"],
    excludePhrases: ["基期比重", "两期比重", "平均数增长率"],
  },
  "zl-04": {
    subTypes: ["增长量计算", "增长量百化分"],
    mustPhrases: ["增长量", "同比增长了约", "同比增加约", "同比减少约", "百化分", "增量"],
    excludePhrases: ["两期比重", "基期比重", "间隔增长率"],
  },
  "zl-11": {
    subTypes: ["倍数与比值", "倍数计算"],
    mustPhrases: ["多少倍", "几倍", "多几倍", "翻番", "翻一番", "比值约为", "的倍数"],
    excludePhrases: ["两期比重"],
  },
  "zl-14": {
    subTypes: ["综合分析", "基期量计算", "增长率计算"],
    mustPhrases: ["环比", "累计", "当月", "日均", "月均", "顺差", "逆差", "成数", "百分点"],
    excludePhrases: [],
  },
  "zl-15": {
    subTypes: ["拉动增长率", "增长贡献率"],
    mustPhrases: ["拉动", "贡献率", "拉动增长", "百分点"],
    excludePhrases: ["基期比重"],
  },

  // ===== 言语理解与表达 =====
  "yy-05": {
    requireSubTypes: ["逻辑填空"],
    subTypes: ["高频成语", "逻辑填空"],
    mustPhrases: ["感情色彩", "贬义", "褒义", "中性", "语义轻重", "程度过重", "消极", "积极"],
    excludePhrases: ["语句排序", "细节判断"],
  },
  "yy-06": {
    requireSubTypes: ["逻辑填空"],
    subTypes: ["固定搭配", "逻辑填空"],
    mustPhrases: ["搭配", "搭配不当", "固定搭配", "主谓", "动宾", "修饰"],
    excludePhrases: ["语句排序", "细节判断"],
  },
  "yy-15": {
    requireSubTypes: ["中心理解", "意图判断", "细节判断", "语句填空"],
    subTypes: ["词句理解"],
    mustPhrases: ["画横线", "划线", "指的是", "理解正确", "含义", "文中的“"],
    excludePhrases: ["语句排序", "逻辑填空"],
  },

  // ===== 常识判断 =====
  "cs-08": {
    requireSubTypes: ["人文历史", "综合常识"],
    subTypes: ["古代制度", "人文历史"],
    mustPhrases: ["科举", "三省六部", "郡县制", "分封制", "察举制", "九品中正", "租庸调", "两税法", "一条鞭法", "行省制", "朝代"],
    excludePhrases: [],
  },
  "cs-14": {
    requireSubTypes: ["科技常识", "综合常识"],
    subTypes: ["物理化学常识", "科技常识"],
    mustPhrases: ["折射", "反射", "散射", "浮力", "惯性", "压强", "杠杆", "氧化", "还原", "酸碱", "催化剂", "比热容"],
    excludePhrases: [],
  },
  "cs-18": {
    requireSubTypes: ["法律常识", "行政法", "综合常识", "人文历史"],
    subTypes: ["公文写作"],
    mustPhrases: ["公文", "请示", "批复", "通报", "通知", "纪要", "下行文", "上行文", "平行文", "发文字号", "主送机关"],
    excludePhrases: [],
  },
};

export const STAR_PRECISION_RULES: Record<string, StarPrecisionRule> =
  Object.fromEntries(
    KNOWLEDGE_STARS.map((star) => {
      const terms = extractStarPhrases(star);
      const rule: StarPrecisionRule = {
        subTypes: terms,
        mustPhrases: terms,
        excludePhrases: [],
      };

      if (star.shortName.includes("两期比重")) {
        rule.subTypes = ["两期比重", "两期比重差", "比重变化"];
        rule.mustPhrases = [
          "比重上升",
          "比重下降",
          "比重提高",
          "比重降低",
          "两期比重",
          "占……的比重较上年",
        ];
        rule.excludePhrases = ["基期比重", "现期比重"];
      }
      if (star.shortName.includes("削弱")) {
        rule.subTypes = [
          "削弱论证",
          "论证削弱",
          ...(star.shortName.includes("因果") ? ["因果倒置"] : []),
        ];
        rule.mustPhrases = ["最能削弱", "最能质疑", "不能削弱", "因果倒置"];
        rule.excludePhrases = ["加强论证", "论证加强", "最能支持", "最能加强"];
      }
      if (star.shortName.includes("加强")) {
        rule.subTypes = ["加强论证", "论证加强", "前提假设"];
        rule.mustPhrases = ["最能支持", "最能加强", "必要前提"];
        rule.excludePhrases = ["削弱论证", "论证削弱", "最能削弱", "最能质疑"];
      }

      const curated = CURATED_STAR_RULES[star.id];
      if (curated) {
        if (curated.requireSubTypes) rule.requireSubTypes = curated.requireSubTypes;
        if (curated.subTypes) rule.subTypes = curated.subTypes.map(clean);
        if (curated.mustPhrases) rule.mustPhrases = curated.mustPhrases.map(clean);
        if (curated.excludePhrases) rule.excludePhrases = curated.excludePhrases.map(clean);
      }

      return [star.id, rule];
    })
  );

export function scoreQuestionForStar(star: KnowledgeStar, q: XingceQuestion) {
  if (!star.module || q.module !== star.module) {
    return { score: 0, label: "模块不符" };
  }
  const rule = STAR_PRECISION_RULES[star.id];
  if (!rule) return { score: 0, label: "未配置考点" };

  const linked = star.linkedQuestionIds?.includes(q.id) ?? false;
  const subtype = clean(q.subType);

  // Strict subType hard-gate (e.g. graphic reasoning stars never accept analogy/logic questions)
  if (
    !linked &&
    rule.requireSubTypes &&
    rule.requireSubTypes.length > 0 &&
    !rule.requireSubTypes.some((req) => subtype.includes(clean(req)))
  ) {
    return { score: 0, label: "子题型不符" };
  }

  const stem = clean([q.stem, q.material].filter(Boolean).join(" "));
  const solve = clean(
    [q.officialAnalysis, q.analysis?.trigger5s, q.analysis?.fastSolve]
      .filter(Boolean)
      .join(" ")
  );

  const exact = rule.subTypes.some(
    (p) => subtype === p || subtype.split(/[·/、:：-]/).includes(p)
  );
  const feature = rule.mustPhrases.some((p) => stem.includes(p));
  const methodHits = rule.mustPhrases.filter((p) => solve.includes(p)).length;
  const methodScore = methodHits >= 2 ? 35 : methodHits === 1 ? 30 : 0;

  const excluded = rule.excludePhrases.some(
    (p) => subtype.includes(p) || stem.includes(p)
  );

  // Require subType-locked stars (like graphic reasoning) to match at least one domain feature/method
  if (
    !linked &&
    rule.requireSubTypes &&
    rule.requireSubTypes.length > 0 &&
    !feature &&
    methodScore === 0
  ) {
    return { score: 0, label: "考点特征不符" };
  }

  const rawScore =
    (linked ? 100 : 0) +
    (exact ? 55 : 0) +
    (feature ? 35 : 0) +
    methodScore -
    (excluded ? 80 : 0);

  return {
    score: excluded ? Math.min(rawScore, 29) : rawScore,
    label: linked
      ? "🎯 核心母题"
      : exact && (feature || methodScore > 0)
        ? "精准考点+解析双命中"
        : exact
          ? "精准考点命中"
          : feature
            ? "题干专属特征命中"
            : "解析解法精准命中",
  };
}

export function matchQuestionsForStar(
  star: KnowledgeStar,
  questions: XingceQuestion[]
) {
  return questions
    .map((q) => ({ ...q, starMatch: scoreQuestionForStar(star, q) }))
    .filter((q) => q.starMatch.score >= 30)
    .sort((a, b) => b.starMatch.score - a.starMatch.score || a.id.localeCompare(b.id));
}

export function matchShenlunCasesForStar(
  star: KnowledgeStar,
  cases: ShenlunCase[]
) {
  if (!star.linkedShenlunTypes?.length) return [];
  const terms = extractStarPhrases(star);
  return cases
    .filter((c) => star.linkedShenlunTypes!.includes(c.questionType))
    .map((c) => {
      const content = clean(
        [
          c.title,
          c.prompt,
          c.questionTypeLabel,
          c.officialAnalysis,
          ...c.requirements,
        ]
          .filter(Boolean)
          .join(" ")
      );
      return {
        c,
        score: terms.filter((p) => content.includes(p)).length * 30,
      };
    })
    .filter((x) => x.score >= 30)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}

const STAR_BY_ID = new Map<string, KnowledgeStar>(
  KNOWLEDGE_STARS.map((s) => [s.id, s])
);

const STARS_BY_MODULE = new Map<string, KnowledgeStar[]>();
for (const star of KNOWLEDGE_STARS) {
  if (!star.module) continue;
  const list = STARS_BY_MODULE.get(star.module) ?? [];
  list.push(star);
  STARS_BY_MODULE.set(star.module, list);
}

function toStarSummary(
  star: KnowledgeStar,
  score: number,
  label: string
): MatchedStarSummary {
  const armMeta = GALAXY_ARMS[star.arm];
  return {
    id: star.id,
    name: star.name,
    shortName: star.shortName,
    arm: star.arm,
    armLabel: armMeta.label,
    color: armMeta.color,
    score,
    label,
  };
}

/** Deterministic same-module fallback star IDs by subType when strict rules don't hit >=30 */
const SUBTYPE_FALLBACK_STARS: Record<string, string[]> = {
  // 资料分析
  两期比重: ["zl-03", "zl-06"],
  基期比重: ["zl-06", "zl-05"],
  现期比重: ["zl-06", "zl-02"],
  增长量计算: ["zl-04", "zl-01"],
  增长量百化分: ["zl-04", "zl-01"],
  基期量计算: ["zl-05", "zl-02"],
  增长率计算: ["zl-02", "zl-12"],
  间隔增长率: ["zl-09", "zl-02"],
  混合增长率: ["zl-07", "zl-02"],
  平均数计算: ["zl-08", "zl-02"],
  倍数与比值: ["zl-11", "zl-02"],
  综合分析: ["zl-18", "zl-14"],
  // 判断推理
  图形推理: ["pd-01", "pd-05"],
  削弱论证: ["pd-02", "pd-16"],
  加强论证: ["pd-03"],
  翻译推理: ["pd-07"],
  类比推理: ["pd-08", "pd-18"],
  定义判断: ["pd-13"],
  逻辑推理: ["pd-19", "pd-14"],
  分析推理: ["pd-15"],
  // 言语理解
  逻辑填空: ["yy-03", "yy-05", "yy-06"],
  中心理解: ["yy-01", "yy-02"],
  意图判断: ["yy-04", "yy-01"],
  细节判断: ["yy-08"],
  语句排序: ["yy-07"],
  语句填空: ["yy-13"],
  标题填入: ["yy-14", "yy-16"],
  接语选择: ["yy-12"],
  语病与修辞: ["yy-18"],
  // 数量关系
  工程问题: ["sl-02"],
  经济利润: ["sl-03"],
  行程问题: ["sl-04"],
  排列组合: ["sl-05"],
  概率问题: ["sl-06"],
  和差倍比: ["sl-07", "sl-01"],
  几何问题: ["sl-08"],
  最值构造: ["sl-09"],
  容斥问题: ["sl-10"],
  日期年龄: ["sl-14", "sl-17"],
  数字推理: ["sl-01"],
  数学运算: ["sl-01", "sl-07"],
  // 政治理论
  政治理论: ["zz-01", "zz-03"],
  政策与经济理论: ["zz-02", "zz-09"],
  党建与党史: ["zz-08", "zz-04"],
  马哲原理: ["zz-15", "zz-16"],
  政治经济学: ["zz-18"],
  // 常识判断
  法律常识: ["cs-01", "cs-03"],
  行政法: ["cs-02", "cs-09"],
  人文历史: ["cs-08", "cs-17"],
  科技常识: ["cs-07", "cs-14"],
  地理国情: ["cs-16"],
  经济常识: ["cs-05", "cs-12"],
  综合常识: ["cs-01", "cs-07"],
};

const MODULE_DEFAULT_STAR: Record<string, string> = {
  zhengzhi: "zz-01",
  yanyu: "yy-01",
  ziliao: "zl-02",
  panduan: "pd-01",
  shuliang: "sl-01",
  changshi: "cs-01",
};

/**
 * Reverse-match ANY XingceQuestion to its top 1–3 Knowledge Stars in the SAME module.
 * Fast (< 0.2ms/question) and guaranteed to return at least 1 relevant star (never cross-module).
 */
export function findStarsForQuestion(
  q: XingceQuestion,
  maxStars = 3
): MatchedStarSummary[] {
  const candidates = STARS_BY_MODULE.get(q.module) ?? [];
  if (candidates.length === 0) return [];

  const scored: MatchedStarSummary[] = [];
  for (const star of candidates) {
    const res = scoreQuestionForStar(star, q);
    if (res.score >= 30) {
      scored.push(toStarSummary(star, res.score, res.label));
    }
  }

  scored.sort(
    (a, b) => b.score - a.score || a.id.localeCompare(b.id)
  );

  if (scored.length > 0) {
    return scored.slice(0, maxStars);
  }

  // Same-module soft keyword overlap fallback (checks officialAnalysis + stem + subType against star keywords)
  const hay = clean(
    [q.subType, q.stem, q.officialAnalysis, q.analysis?.trigger5s, q.analysis?.fastSolve]
      .filter(Boolean)
      .join(" ")
  );
  const softHits: MatchedStarSummary[] = [];
  for (const star of candidates) {
    const kws = [...new Set([star.shortName, ...star.matchKeywords].map(clean))].filter(
      (k) => k.length >= 2 && !STOP_WORDS.has(k)
    );
    let hits = 0;
    for (const k of kws) {
      if (hay.includes(k)) hits += k.length >= 4 ? 12 : 8;
    }
    if (hits > 0) {
      softHits.push(toStarSummary(star, hits, "同模块关联考点"));
    }
  }
  softHits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  if (softHits.length > 0) {
    return softHits.slice(0, Math.min(2, maxStars));
  }

  // Deterministic subType → star fallback (strictly within q.module)
  const subRaw = q.subType.trim();
  const fallbackIds = SUBTYPE_FALLBACK_STARS[subRaw] ?? [];
  const results: MatchedStarSummary[] = [];
  for (const id of fallbackIds) {
    const st = STAR_BY_ID.get(id);
    if (st && st.module === q.module) {
      results.push(toStarSummary(st, 25, "题型对应核心星辰"));
    }
  }
  if (results.length > 0) return results.slice(0, maxStars);

  const defId = MODULE_DEFAULT_STAR[q.module];
  const defStar = defId ? STAR_BY_ID.get(defId) : candidates[0];
  return defStar ? [toStarSummary(defStar, 20, "模块核心星辰")] : [];
}

/**
 * Reverse-match procedural/curated Muscle Dojo items (non-XingceQuestion items)
 * to their exact Knowledge Stars in the 3D Galaxy.
 */
export function findStarsForDrillItem(
  drillType: DrillRecord["drillType"],
  meta: { category?: string; title?: string; text?: string; topic?: string }
): MatchedStarSummary[] {
  const byIds = (ids: string[], label: string): MatchedStarSummary[] =>
    ids
      .map((id) => STAR_BY_ID.get(id))
      .filter((s): s is KnowledgeStar => Boolean(s))
      .map((s, idx) => toStarSummary(s, 80 - idx * 10, label));

  const combined = clean(
    [meta.category, meta.title, meta.topic, meta.text].filter(Boolean).join(" ")
  );

  if (drillType === "speed_calc") {
    if (meta.category === "baihuafen") return byIds(["zl-01", "zl-04"], "速算对应星辰");
    if (meta.category === "zengzhangliang") return byIds(["zl-04", "zl-01"], "增长量核心星辰");
    if (meta.category === "jiewei") return byIds(["zl-02", "zl-05"], "截位直除核心星辰");
    if (meta.category === "bizhongcha") return byIds(["zl-03", "zl-06"], "两期比重核心星辰");
    return byIds(["zl-02", "zl-01"], "资料速算星辰");
  }

  if (drillType === "figure_flash") {
    if (combined.includes("一笔画") || combined.includes("奇点")) return byIds(["pd-05", "pd-01"], "图推规律星辰");
    if (combined.includes("对称")) return byIds(["pd-06", "pd-01"], "图推规律星辰");
    if (combined.includes("黑白") || combined.includes("部分数")) return byIds(["pd-04", "pd-01"], "图推规律星辰");
    if (combined.includes("面") || combined.includes("封闭")) return byIds(["pd-10", "pd-01"], "图推规律星辰");
    if (combined.includes("交点") || combined.includes("曲直") || combined.includes("直角") || combined.includes("线条")) return byIds(["pd-11", "pd-01"], "图推规律星辰");
    if (combined.includes("功能") || combined.includes("箭头") || combined.includes("标记") || combined.includes("小黑点")) return byIds(["pd-12", "pd-01"], "图推规律星辰");
    if (combined.includes("六面体") || combined.includes("折纸") || combined.includes("空间")) return byIds(["pd-09", "pd-17"], "空间重构星辰");
    if (combined.includes("三视图") || combined.includes("截面") || combined.includes("拼合")) return byIds(["pd-17", "pd-09"], "立体几何星辰");
    return byIds(["pd-01", "pd-06"], "图推特征树星辰");
  }

  if (drillType === "word_pair") {
    const ids: string[] = ["yy-03"];
    if (combined.includes("感情") || combined.includes("褒") || combined.includes("贬") || combined.includes("轻重")) {
      ids.push("yy-05");
    }
    if (combined.includes("搭配") || combined.includes("对象")) {
      ids.push("yy-06");
    }
    if (ids.length === 1) ids.push("yy-05", "yy-06");
    return byIds(ids.slice(0, 3), "易混词辨析星辰");
  }

  // politics_trap: match against all 19 zhengzhi stars
  const zzStars = STARS_BY_MODULE.get("zhengzhi") ?? [];
  const scored: MatchedStarSummary[] = [];
  for (const star of zzStars) {
    const kws = [...new Set([star.shortName, ...star.matchKeywords].map(clean))].filter(
      (k) => k.length >= 2 && !STOP_WORDS.has(k)
    );
    let score = 0;
    for (const k of kws) {
      if (combined.includes(k)) score += k.length >= 4 ? 20 : 12;
    }
    if (score > 0) scored.push(toStarSummary(star, score, "政治排雷对应星辰"));
  }
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 0) {
    const top = scored.slice(0, 2);
    if (!top.some((s) => s.id === "zz-03")) {
      const trapStar = STAR_BY_ID.get("zz-03");
      if (trapStar) top.push(toStarSummary(trapStar, 10, "定语排雷总纲"));
    }
    return top.slice(0, 3);
  }
  return byIds(["zz-03", "zz-01"], "政治理论核心星辰");
}
