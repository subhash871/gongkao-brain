import type { XingceModule } from "@/types/domain";

export type GalaxyArmId =
  | "zhengzhi"
  | "yanyu"
  | "ziliao"
  | "panduan"
  | "shuliang"
  | "changshi"
  | "shenlun";

export interface GalaxyArmMeta {
  id: GalaxyArmId;
  label: string;
  englishLabel: string;
  color: string;
  glowColor: string;
  angleOffset: number; // radians around spiral core
  description: string;
  representativeTeachers: string[];
}

export const GALAXY_ARMS: Record<GalaxyArmId, GalaxyArmMeta> = {
  zhengzhi: {
    id: "zhengzhi",
    label: "政治理论星臂",
    englishLabel: "POLITICAL THEORY",
    color: "#f87171",
    glowColor: "#ef4444",
    angleOffset: 0,
    description: "2025/2026国省考独立大模块 · 新思想、全会精神与高频定语排雷",
    representativeTeachers: ["超格政治理论", "李梦娇/马克时政体系"],
  },
  yanyu: {
    id: "yanyu",
    label: "言语理解星臂",
    englishLabel: "VERBAL REASONING",
    color: "#60a5fa",
    glowColor: "#3b82f6",
    angleOffset: (Math.PI * 2 * 1) / 7,
    description: "行文脉络切片 + 逻辑填空四维语境辨析",
    representativeTeachers: ["刘文超", "郭熙", "阿里木江"],
  },
  ziliao: {
    id: "ziliao",
    label: "资料分析星臂",
    englishLabel: "DATA ANALYSIS",
    color: "#34d399",
    glowColor: "#10b981",
    angleOffset: (Math.PI * 2 * 2) / 7,
    description: "上岸命脉 · 百化分、截位直除、两期比重与混合增长率",
    representativeTeachers: ["花生十三", "高照", "刘文超"],
  },
  panduan: {
    id: "panduan",
    label: "判断推理星臂",
    englishLabel: "LOGIC & PATTERNS",
    color: "#2dd4bf",
    glowColor: "#14b8a6",
    angleOffset: (Math.PI * 2 * 3) / 7,
    description: "图推5秒特征树 + 削弱加强拆桥 + 翻译推理与类比",
    representativeTeachers: ["齐麟", "花生十三", "聂佳"],
  },
  shuliang: {
    id: "shuliang",
    label: "数量关系星臂",
    englishLabel: "QUANTITATIVE",
    color: "#c084fc",
    glowColor: "#a855f7",
    angleOffset: (Math.PI * 2 * 4) / 7,
    description: "考场战略挑题 · 赋值法、比例法、线段法与秒杀数字特性",
    representativeTeachers: ["花生十三", "齐麟", "高照"],
  },
  changshi: {
    id: "changshi",
    label: "常识判断星臂",
    englishLabel: "GENERAL KNOWLEDGE",
    color: "#fbbf24",
    glowColor: "#f59e0b",
    angleOffset: (Math.PI * 2 * 5) / 7,
    description: "宪法行政法民法典 + 科技航天 + 党史文史与经济常识",
    representativeTeachers: ["李梦娇口诀", "马克常识体系"],
  },
  shenlun: {
    id: "shenlun",
    label: "申论方法论星臂",
    englishLabel: "ESSAY & GOVERNANCE",
    color: "#fb923c",
    glowColor: "#f97316",
    angleOffset: (Math.PI * 2 * 6) / 7,
    description: "材料解剖、白话转规范词、贯彻执行格式与大作文政论立意",
    representativeTeachers: ["袁东", "郭熙", "白鹭", "飞扬"],
  },
};

export type KnowledgeRelationType =
  | "prerequisite"
  | "contrast"
  | "synergy"
  | "advanced";

export interface KnowledgeEdge {
  source: string;
  target: string;
  relation: KnowledgeRelationType;
  label: string;
}

export interface BilibiliCourseRef {
  teacher: string;
  title: string;
  platformNote: string;
  url: string;
}

export interface OpenTextbookRef {
  repo: string;
  note: string;
  url: string;
}

export type CelestialBodyType =
  | "stellar_core"
  | "blue_giant"
  | "main_star"
  | "ringed_planet"
  | "pulsar"
  | "frontier_dwarf";

export interface KnowledgeStar {
  id: string;
  name: string;
  shortName: string;
  arm: GalaxyArmId;
  module?: XingceModule; // undefined for shenlun
  /** 1=Core Giant (closest to center), 2=Inner-Mid Spine, 3=Specialized Planet, 4=Outer Frontier */
  importanceTier?: 1 | 2 | 3 | 4;
  /** Visual celestial archetype rendered in 3D Galaxy */
  bodyType?: CelestialBodyType;
  /** 3D position hint along arm: radius 0.08..1.0 (smaller = closer to galactic center = more important) */
  orbitRadius: number;
  armTwist: number;
  elevation: number;
  /** 1..5 visual star magnitude & exam weight */
  magnitude: 1 | 2 | 3 | 4 | 5;
  frequencyTag: "高频必考" | "提分命脉" | "易错雷区" | "进阶拉分";
  /** Keywords used to dynamically match real questions from BUILTIN + GitHub open bank */
  matchKeywords: string[];
  /** Optional explicit question IDs guaranteed to link */
  linkedQuestionIds?: string[];
  /** Optional linked Shenlun question types for Shenlun stars */
  linkedShenlunTypes?: ("gaikuo" | "duice" | "yingyong" | "zuowen")[];
  /** One-sentence plain-language intuition */
  tldr: string;
  /** Rich plain-language visual explanation */
  plainGuide: {
    intuition: string;
    trigger5s: string;
    steps: string[];
    pitfalls: string[];
    memoryHook: string;
  };
  /** Clean inline geometric SVG diagram illustrating the concept */
  diagramSvg: string;
  bilibiliCourses: BilibiliCourseRef[];
  openTextbookRefs: OpenTextbookRef[];
}

export interface OpenBankManifest {
  updatedAt: string;
  questionSources: {
    repo: string;
    url: string;
    license: string;
    importedCount: number;
    note: string;
  }[];
  postSources: {
    source: string;
    url: string;
    importedCount: number;
    years: string[];
    note: string;
  }[];
}
