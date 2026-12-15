import type { Metadata } from "next";
import { MicroDrillsGym } from "@/components/drills/MicroDrillsGym";

export const metadata: Metadata = {
  title: "肌肉记忆微道场",
  description: "资料分析速算、图推5秒识图闪击、言语易混词四维辨析、政治理论排雷与申论素材弹药库",
};

export default function DrillsPage() {
  return <MicroDrillsGym />;
}
