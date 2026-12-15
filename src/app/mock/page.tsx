import type { Metadata } from "next";
import { MockExamCenter } from "@/components/mock/MockExamCenter";

export const metadata: Metadata = {
  title: "全真模拟套卷考场",
  description:
    "2027 全真高仿真模拟卷、历年国省考原卷与一键自定义智能组卷，全真倒计时答题卡与交卷体检报告。",
};

export default function MockExamPage() {
  return <MockExamCenter />;
}
