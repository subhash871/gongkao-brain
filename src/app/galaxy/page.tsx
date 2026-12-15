import type { Metadata } from "next";
import KnowledgeGalaxyView from "@/components/galaxy/KnowledgeGalaxyView";

export const metadata: Metadata = {
  title: "考公知识星河 · GongKao Brain",
  description: "穿梭七大知识星臂，用三维星河理解考点关系，随时开启关联真题实战。",
};

export default function GalaxyPage() {
  return <KnowledgeGalaxyView />;
}
