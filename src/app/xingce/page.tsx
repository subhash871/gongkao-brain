import type { Metadata } from "next";
import { XingceArena } from "@/components/xingce/XingceArena";

export const metadata: Metadata = {
  title: "行测思维链刷题",
  description:
    "全键盘疾速刷题、置信度标定、改选轨迹审计、10 秒战略跳过与三层反马后炮解析。",
};

export default function XingcePage() {
  return <XingceArena />;
}
