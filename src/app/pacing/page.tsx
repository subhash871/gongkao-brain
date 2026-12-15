import type { Metadata } from "next";
import { PacingSimulator } from "@/components/pacing/PacingSimulator";

export const metadata: Metadata = {
  title: "配速仿真沙盘",
  description:
    "实时推演行测 6 大模块考场做题顺序、时间预算、单题止损阈值与后段脑力疲劳衰减曲线。",
};

export default function PacingPage() {
  return <PacingSimulator />;
}
