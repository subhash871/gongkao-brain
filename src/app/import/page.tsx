import type { Metadata } from "next";
import { PaperImporter } from "@/components/import/PaperImporter";

export const metadata: Metadata = {
  title: "题库与岗位配置中心",
  description: "零命令行一键配置 3.7 万+ 真题、236 套高清原卷与 15 万+ 全国招考岗位，支持官方 Excel/CSV 职位表拖拽导入与 .db 备份还原",
};

export default function ImportPage() {
  return <PaperImporter />;
}
