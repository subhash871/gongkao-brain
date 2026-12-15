import type { PostItem, PostRealCutoffs } from "@/types/domain";
const score = (v: unknown): number | null => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
export function getRealCutoffs(post: Partial<PostItem>): PostRealCutoffs {
  const r = post.realCutoffs;
  const repeated = post.interviewCutoff2023 === post.interviewCutoff2024 && post.interviewCutoff2024 === post.interviewCutoff2025;
  const estimated = r?.isEstimated === true || /参考|估算|估计/.test(post.notes || "");
  const y2024 = estimated ? null : r ? score(r.y2024) : repeated ? null : score(post.interviewCutoff2024);
  const y2025 = estimated ? null : score(r ? r.y2025 : post.interviewCutoff2025);
  const y2026 = estimated ? null : score(r ? r.y2026 : post.interviewCutoff2026);
  const recordedYears = [y2024,y2025,y2026].filter(v => v !== null).length;
  const latestYear = y2026 !== null ? 2026 : y2025 !== null ? 2025 : y2024 !== null ? 2024 : undefined;
  return { y2024,y2025,y2026,recordedYears,latestYear,isEstimated:estimated,provenanceLabel:estimated ? "同层级参考线" : recordedYears > 1 ? `${recordedYears}年官方实录` : latestYear ? `${latestYear}实录` : "未公开" };
}
