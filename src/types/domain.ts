export type XingceModule =
  | "zhengzhi"
  | "changshi"
  | "yanyu"
  | "shuliang"
  | "panduan"
  | "ziliao";

export const XINGCE_MODULE_META: Record<
  XingceModule,
  {
    label: string;
    shortLabel: string;
    defaultQuestions: number;
    defaultMinutes: number;
    scorePerQuestion: number;
    color: string;
    desc: string;
  }
> = {
  zhengzhi: {
    label: "政治理论",
    shortLabel: "政治",
    defaultQuestions: 20,
    defaultMinutes: 12,
    scorePerQuestion: 0.7,
    color: "#dc2626",
    desc: "2025/2026新大纲独立模块·精准排雷定语挖坑",
  },
  changshi: {
    label: "常识判断",
    shortLabel: "常识",
    defaultQuestions: 15,
    defaultMinutes: 8,
    scorePerQuestion: 0.5,
    color: "#d97706",
    desc: "高频法律/科技/人文/国情·极速扫题不恋战",
  },
  yanyu: {
    label: "言语理解",
    shortLabel: "言语",
    defaultQuestions: 30,
    defaultMinutes: 28,
    scorePerQuestion: 0.8,
    color: "#2563eb",
    desc: "逻辑填空语境辨析 + 片段阅读转折主旨秒杀",
  },
  shuliang: {
    label: "数量关系",
    shortLabel: "数量",
    defaultQuestions: 15,
    defaultMinutes: 12,
    scorePerQuestion: 1.0,
    color: "#7c3aed",
    desc: "战略挑题：专吃工程/和差倍比/行程，难题10秒弃",
  },
  panduan: {
    label: "判断推理",
    shortLabel: "判断",
    defaultQuestions: 35,
    defaultMinutes: 35,
    scorePerQuestion: 0.8,
    color: "#0d9488",
    desc: "图推5秒特征树 + 定义/类比/削弱加强反出题人雷达",
  },
  ziliao: {
    label: "资料分析",
    shortLabel: "资料",
    defaultQuestions: 20,
    defaultMinutes: 25,
    scorePerQuestion: 1.0,
    color: "#059669",
    desc: "上岸命脉：百化分 + 截位直除 + 比重差稳拿90%+",
  },
};

export type OptionKey = "A" | "B" | "C" | "D";

export type ConfidenceLevel = "sure" | "hesitant" | "guess" | "skip";

export type RootCauseTag =
  | "misread"
  | "unit_time_trap"
  | "no_trigger"
  | "concept_blur"
  | "calc_error"
  | "hesitation_flip"
  | "logic_break"
  | "lucky_guess";

export const ROOT_CAUSE_META: Record<
  RootCauseTag,
  { label: string; short: string; color: string; tip: string }
> = {
  misread: {
    label: "审题失误（看反选是/选非）",
    short: "审题失误",
    color: "#ef4444",
    tip: "落笔前强制用鼠标划出‘不正确/除外/未提及’等否定词",
  },
  unit_time_trap: {
    label: "时间/单位坑（同比环比/累计）",
    short: "时间单位坑",
    color: "#f97316",
    tip: "资料分析看清‘累计/当月、亿元/万元、日均/总计’三要素",
  },
  no_trigger: {
    label: "起手式未触发（卡壳无思路）",
    short: "起手式卡壳",
    color: "#8b5cf6",
    tip: "回到微道场刷对应题型的5秒特征条件反射",
  },
  concept_blur: {
    label: "概念/词义/公式混淆",
    short: "概念混淆",
    color: "#3b82f6",
    tip: "用四维对比卡片区分近义词或易混政治定语",
  },
  calc_error: {
    label: "速算截位/计算翻车",
    short: "计算翻车",
    color: "#ec4899",
    tip: "每日速算道场10分钟，选项差距<5%时截三位",
  },
  hesitation_flip: {
    label: "二选一心理动摇改错",
    short: "纠结改错",
    color: "#eab308",
    tip: "复盘改选损益账，高概率场景信任第一直觉",
  },
  logic_break: {
    label: "逻辑链条/削弱靶心跑偏",
    short: "逻辑跑偏",
    color: "#06b6d4",
    tip: "先划论点再找论据，严防诉诸权威/偷换论题",
  },
  lucky_guess: {
    label: "低置信度蒙对（伪掌握）",
    short: "蒙对伪掌握",
    color: "#a855f7",
    tip: "撕掉虚假正确率，纳入FSRS同源变式消灭队列",
  },
};

export interface QuestionOption {
  key: OptionKey;
  text: string;
  svg?: string;
  image?: string;
}

export interface MaterialTable {
  title: string;
  unit?: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface XingceAnalysis {
  trigger5s: string;
  triggerKeywords: string[];
  fastSolve: string;
  fastFormula?: string;
  traps: Record<OptionKey, string>;
}

export interface XingceQuestion {
  starMatch?: { score: number; label: string };
  id: string;
  module: XingceModule;
  subType: string;
  source: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  standardTimeSec: number;
  questionNo?: number;
  material?: string;
  materialTable?: MaterialTable;
  materialImages?: string[];
  stem: string;
  stemImages?: string[];
  svgGraphic?: string;
  options: QuestionOption[];
  answer: OptionKey;
  officialAnalysis?: string;
  analysis: XingceAnalysis;
  isCustom?: boolean;
}

export interface AttemptRecord {
  id: string;
  questionId: string;
  module: XingceModule;
  subType: string;
  selected: OptionKey | "SKIP";
  firstSelected?: OptionKey;
  flipCount: number;
  flipOutcome: "none" | "right_to_wrong" | "wrong_to_right" | "wrong_to_wrong";
  isCorrect: boolean;
  isSkipped: boolean;
  confidence: ConfidenceLevel;
  timeSpentSec: number;
  standardTimeSec: number;
  rootCause?: RootCauseTag;
  createdAt: string;
}

export interface FsrsCardItem {
  questionId: string;
  state: number; // 0 New, 1 Learning, 2 Review, 3 Relearning
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  learningSteps?: number;
  lastReview?: string;
  rootCause?: RootCauseTag;
  updatedAt: string;
}

export type AnnotationType =
  | "problem"
  | "cause"
  | "action"
  | "effect"
  | "authority";

export const ANNOTATION_META: Record<
  AnnotationType,
  { label: string; hotkey: string; bg: string; border: string; text: string }
> = {
  problem: {
    label: "问题/短板",
    hotkey: "1",
    bg: "rgba(239, 68, 68, 0.16)",
    border: "#ef4444",
    text: "#b91c1c",
  },
  cause: {
    label: "原因/症结",
    hotkey: "2",
    bg: "rgba(249, 115, 22, 0.16)",
    border: "#f97316",
    text: "#c2410c",
  },
  action: {
    label: "对策/做法",
    hotkey: "3",
    bg: "rgba(37, 99, 235, 0.16)",
    border: "#2563eb",
    text: "#1d4ed8",
  },
  effect: {
    label: "成效/意义",
    hotkey: "4",
    bg: "rgba(16, 185, 129, 0.16)",
    border: "#10b981",
    text: "#047857",
  },
  authority: {
    label: "权威定调/金句",
    hotkey: "5",
    bg: "rgba(147, 51, 234, 0.16)",
    border: "#9333ea",
    text: "#7e22ce",
  },
};

export interface ShenlunParagraph {
  id: string;
  text: string;
  keySnippets?: {
    text: string;
    type: AnnotationType;
    normTerm: string;
  }[];
}

export interface ShenlunMaterialBlock {
  id: string;
  label: string;
  paragraphs: ShenlunParagraph[];
}

export interface ShenlunRubricPoint {
  id: string;
  title: string;
  normPhrase: string;
  keywords: string[];
  weight: number;
  sourceParagraphId: string;
  sourceQuote: string;
}

export interface TranslationPair {
  colloquial: string;
  formal: string;
  category: string;
  context: string;
}

export interface ShenlunCase {
  id: string;
  title: string;
  source: string;
  questionType: "gaikuo" | "duice" | "yingyong" | "zuowen";
  questionTypeLabel: string;
  wordLimit: number;
  maxScore: number;
  citedMaterials?: string;
  prompt: string;
  requirements: string[];
  materials: ShenlunMaterialBlock[];
  rubricPoints: ShenlunRubricPoint[];
  officialAnalysis?: string;
  referenceAnswer?: string;
  translationPairs: TranslationPair[];
  demoDraft: string;
  essayOutlineGuide?: {
    coreThesis: string;
    subTheses: string[];
    antiOffTopicTraps: string[];
  };
}

export interface DiffSegment {
  type: "keep" | "del" | "add";
  text: string;
  note?: string;
}

export interface ShenlunPointGrade {
  rubricId: string;
  title: string;
  normPhrase: string;
  status: "hit" | "partial" | "missed";
  earned: number;
  weight: number;
  sourceParagraphId: string;
  sourceQuote: string;
  feedback: string;
}

export interface ShenlunGradeResult {
  caseId: string;
  totalScore: number;
  maxScore: number;
  gradeTier: string;
  wordCount: number;
  wordLimit: number;
  dimensions: {
    pointsHit: number;
    structure: number;
    govStyle: number;
    wordControl: number;
  };
  pointBreakdown: ShenlunPointGrade[];
  diffSegments: DiffSegment[];
  upgradedText: string;
  summaryAdvice: string[];
  usedAi: boolean;
  createdAt: string;
}

export interface FigureFlashItem {
  id: string;
  title: string;
  svg: string;
  correctTrigger: string;
  triggerChoices: string[];
  chainExplanation: string;
  secondaryChecks: string[];
}

export interface WordPairItem {
  id: string;
  wordA: string;
  wordB: string;
  diffDimensions: {
    severity: string;
    emotion: string;
    collocation: string;
    context: string;
  };
  sentence: string;
  answer: "A" | "B";
  explanation: string;
}

export interface PoliticsTrapItem {
  id: string;
  topic: string;
  statement: string;
  trapTarget: string;
  options: { key: OptionKey; text: string }[];
  answer: OptionKey;
  pitfallAnalysis: string;
  shenlunUsage: string;
}

export interface PostRealCutoffs {
  y2024?: number | null;
  y2025?: number | null;
  y2026?: number | null;
  /** Number of distinct years with genuinely recorded official scores (0..3) */
  recordedYears: number;
  /** Latest year that has an official score */
  latestYear?: 2026 | 2025 | 2024;
  /** Whether the latest benchmark is estimated from same-system/same-level median rather than exact post record */
  isEstimated?: boolean;
  /** Short honest provenance badge, e.g. "3年官方实录" | "2026实录" | "同层级参考线" */
  provenanceLabel?: string;
}

export interface PostItem {
  id: string;
  examName: string;
  examYear?: number;
  department: string;
  positionName: string;
  code: string;
  city: string;
  regionLevel: "中央/部委" | "省直" | "市直" | "基层/县乡";
  quota: number;
  education: "本科及以上" | "硕士及以上" | "大专及以上";
  majors: string[];
  freshGradOnly: boolean;
  politicalStatus: "不限" | "中共党员";
  minExpYears: number;
  applicantCount2025: number;
  competitionRatio: number;
  interviewCutoff2026?: number | null;
  interviewCutoff2025: number;
  interviewCutoff2024: number;
  interviewCutoff2023: number;
  realCutoffs?: PostRealCutoffs;
  notes: string;
}

export interface CompleteExamPaper {
  id: string;
  name: string;
  province: string;
  examYear: number;
  examType: string; // e.g. "国考副省级", "浙江省考A类"
  expectedQuestions: number;
  actualQuestions: number;
  isComplete: boolean;
  hasImages: boolean;
  durationMinutes: number;
  source: string;
  modules: Partial<Record<XingceModule, number>>;
  questions: XingceQuestion[];
}

export interface PacingModuleConfig {
  module: XingceModule;
  order: number;
  minutes: number;
  questionCount: number;
  skipThresholdSec: number;
}

export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  enabled: boolean;
}

export type ExamCategory =
  | "guokao"
  | "shengkao"
  | "xuandiao"
  | "shiyedanwei"
  | "custom";

export interface UserProfile {
  nickname: string;
  onboardingCompleted: boolean;
  examCategory?: ExamCategory;
  examProvince?: string;
  targetExamName: string;
  examDate: string; // YYYY-MM-DD
  dailyHours: number;
  targetScore: number;
  targetPostId?: string;
  targetPostName?: string;
  theme: "paper" | "dark";
  pacingPlan: PacingModuleConfig[];
  aiConfig: AiConfig;
}

export interface VariantQuestionResult {
  question: XingceQuestion;
  verifiedBySandbox: boolean;
  verificationLog: string;
  sourceQuestionId: string;
  /** Zero-spoiler summary strictly safe to render BEFORE the user answers. */
  preAnswerNote?: string;
  /** How this homologous variant was generated. */
  variantKind?: "real_bank_sibling" | "parametric_sandbox" | "ai_verified";
  /** Human-readable proof of homologous link (same module, subType, Knowledge Star). */
  matchedReason?: string;
  matchedStarIds?: string[];
  /** Number of homologous siblings available in the bank for this source question. */
  siblingPoolSize?: number;
}

export interface DrillRecord {
  id: string;
  drillType: "speed_calc" | "figure_flash" | "word_pair" | "politics_trap";
  score: number;
  total: number;
  avgMs: number;
  maxCombo: number;
  createdAt: string;
}
