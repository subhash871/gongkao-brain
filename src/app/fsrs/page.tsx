import type { Metadata } from "next";
import { FsrsQueue } from "@/components/fsrs/FsrsQueue";

export const metadata: Metadata = {
  title: "FSRS 错题消灭与同源变式",
  description: "FSRS-5 记忆半衰期调度与防背答案代码验算变式系统",
};

export default function FsrsPage() {
  return <FsrsQueue />;
}
