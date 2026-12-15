import type { Metadata } from "next";
import { CommandCockpit } from "@/components/cockpit/CommandCockpit";

export const metadata: Metadata = {
  title: { absolute: "考公智脑 · 上岸作战总控舱" },
  description: "零卖课广告、零焦虑噪音的个人考公提分作战总控仪表盘。",
};

export default function HomePage() {
  return <CommandCockpit />;
}
