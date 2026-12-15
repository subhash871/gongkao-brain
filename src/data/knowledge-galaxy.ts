import type { KnowledgeEdge, KnowledgeStar } from "@/types/galaxy";
import { ARM_CHANGSHI_EDGES, ARM_CHANGSHI_STARS } from "./galaxy/arm-changshi";
import { ARM_PANDUAN_EDGES, ARM_PANDUAN_STARS } from "./galaxy/arm-panduan";
import { ARM_SHENLUN_EDGES, ARM_SHENLUN_STARS } from "./galaxy/arm-shenlun";
import { ARM_SHULIANG_EDGES, ARM_SHULIANG_STARS } from "./galaxy/arm-shuliang";
import { ARM_YANYU_EDGES, ARM_YANYU_STARS } from "./galaxy/arm-yanyu";
import { ARM_ZHENGZHI_EDGES, ARM_ZHENGZHI_STARS } from "./galaxy/arm-zhengzhi";
import { ARM_ZILIAO_EDGES, ARM_ZILIAO_STARS } from "./galaxy/arm-ziliao";
import { CROSS_ARM_EDGES } from "./galaxy/cross-edges";

/**
 * 考公知识星河全量拓扑图谱（7 大旋臂 × 19 颗精细化考点 = 133 颗知识星辰，249 条星际星链）
 * 严格遵循「越靠中心越重要」引力分层：
 *   Tier 1 (21 颗核心恒星) → Tier 2 (35 颗旋臂骨干) → Tier 3 (42 颗细分行星) → Tier 4 (35 颗外环微星)
 */
export const KNOWLEDGE_STARS: KnowledgeStar[] = [
  ...ARM_ZHENGZHI_STARS,
  ...ARM_YANYU_STARS,
  ...ARM_ZILIAO_STARS,
  ...ARM_PANDUAN_STARS,
  ...ARM_SHULIANG_STARS,
  ...ARM_CHANGSHI_STARS,
  ...ARM_SHENLUN_STARS,
];

const STAR_ID_SET = new Set(KNOWLEDGE_STARS.map((s) => s.id));

function dedupeEdges(raw: KnowledgeEdge[]): KnowledgeEdge[] {
  const seen = new Set<string>();
  const out: KnowledgeEdge[] = [];
  for (const e of raw) {
    if (e.source === e.target) continue;
    if (!STAR_ID_SET.has(e.source) || !STAR_ID_SET.has(e.target)) continue;
    const key = e.source < e.target ? `${e.source}::${e.target}` : `${e.target}::${e.source}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

export const KNOWLEDGE_EDGES: KnowledgeEdge[] = dedupeEdges([
  ...ARM_ZHENGZHI_EDGES,
  ...ARM_YANYU_EDGES,
  ...ARM_ZILIAO_EDGES,
  ...ARM_PANDUAN_EDGES,
  ...ARM_SHULIANG_EDGES,
  ...ARM_CHANGSHI_EDGES,
  ...ARM_SHENLUN_EDGES,
  ...CROSS_ARM_EDGES,
]);
