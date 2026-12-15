import type { Metadata } from "next";
import { PaperImporter } from "@/components/import/PaperImporter";

export const metadata: Metadata = {
  title: "题库导入与开放题包",
  description: "BYO-Paper 自备真题导入引擎：支持标准 JSON 开放题包、自由文本智能拆题与一键导出备份",
};

export default function ImportPage() {
  return <PaperImporter />;
}
