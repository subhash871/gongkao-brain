"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Database, Globe, Sparkles } from "lucide-react";
import { LiveWebSearchPanel, type SearchMode } from "@/components/search/LiveWebSearchPanel";
import { Badge, SectionTitle } from "@/components/ui/primitives";
import { BUILTIN_POSTS } from "@/data/posts-data";
import { SHENLUN_CASES } from "@/data/shenlun-cases";

function resolveMode(raw: string | null): SearchMode {
  if (raw === "post" || raw === "shenlun" || raw === "question") return raw;
  return "question";
}

export function SearchPageClient() {
  const searchParams = useSearchParams();
  const defaultMode = resolveMode(searchParams.get("mode"));
  const initialQuery = (searchParams.get("q") || "").slice(0, 120);

  const [stats, setStats] = useState({
    questionCount: 0,
    postCount: BUILTIN_POSTS.length,
    shenlunCount: SHENLUN_CASES.length,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/data-sync", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.counts) return;
        setStats({
          questionCount: Number(data.counts.xingceQuestions ?? 0),
          postCount: Number(data.counts.posts ?? BUILTIN_POSTS.length),
          shenlunCount: Number(data.counts.shenlunCases ?? SHENLUN_CASES.length),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="LIVE WEB × LOCAL BANK HYBRID ENGINE"
        title="全网实时搜题与查岗引擎"
        description="本地数万题/岗位库毫秒召回 + 零 API Key 全网多引擎实时外延检索。搜到的最新行测真题、申论卷与职位进面线，支持一键提炼直接沉淀进本地题库。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/xingce" className="ui-button" data-variant="secondary" data-size="sm">
              行测思维链
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link href="/shenlun" className="ui-button" data-variant="secondary" data-size="sm">
              申论解剖台
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link href="/posts" className="ui-button" data-variant="secondary" data-size="sm">
              智能选岗罗盘
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">
          <Globe className="size-3" />
          4 路公网零 Key 实时源（360中文 / Bing CN / DuckDuckGo / GitHub开源）
        </Badge>
        <Badge tone="success">
          <Database className="size-3" />
          本机库就绪：{stats.questionCount.toLocaleString()} 行测题 ·{" "}
          {stats.postCount.toLocaleString()} 岗位 · {stats.shenlunCount} 申论题
        </Badge>
        <Badge tone="neutral">
          <Sparkles className="size-3" />
          支持 BYOK AI 自动结构化提炼入库
        </Badge>
      </div>

      <LiveWebSearchPanel
        defaultMode={defaultMode}
        compact={false}
        initialQuery={initialQuery}
      />
    </div>
  );
}
