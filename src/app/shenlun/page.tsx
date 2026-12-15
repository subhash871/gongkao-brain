import type { Metadata } from "next";
import { ShenlunWorkbench } from "@/components/shenlun/ShenlunWorkbench";

export const metadata: Metadata = {
  title: "申论材料解剖台",
  description:
    "给定资料五色批注解剖、25列红格方格纸实战、手写答题卡OCR识图、白话转体制内规范词道场与Git-Diff微创升格批改工作台。",
};

export default function ShenlunPage() {
  return <ShenlunWorkbench />;
}
