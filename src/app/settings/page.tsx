import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "作战与 AI 设置",
  description: "管理备考作战档案、护眼/深夜视觉主题、BYOK 自由大模型接入与本地 SQLite 数据主权。",
};

export default function SettingsPage() {
  return <SettingsView />;
}
