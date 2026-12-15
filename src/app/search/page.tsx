import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPageClient } from "@/components/search/SearchPageClient";

export const metadata: Metadata = {
  title: "全网实时搜题与查岗引擎",
  description:
    "零 API Key 多源并发实时联网搜行测真题、申论真题、职位表与进面分数线，同步对照本地题库与职位库并支持一键提取入库。",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="ui-card p-6 text-sm text-[var(--text-secondary)]">
          正在加载全网搜题与查岗引擎…
        </div>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
