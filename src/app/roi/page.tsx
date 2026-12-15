import type { Metadata } from "next";
import { RoiDashboard } from "@/components/roi/RoiDashboard";

export const metadata: Metadata = {
  title: "ROI 诊断中心",
  description:
    "耗时比 × 真实正确率四象限矩阵、改选损益账、个人踩坑黑榜与 6 大模块每分钟得分率对比。",
};

export default function RoiPage() {
  return <RoiDashboard />;
}
