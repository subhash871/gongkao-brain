import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Database, Globe, Sparkles } from "lucide-react";
import { LiveWebSearchPanel, type SearchMode } from "@/components/search/LiveWebSearchPanel";
import { Badge, SectionTitle } from "@/components/ui/primitives";
import { BUILTIN_POSTS } from "@/data/posts-data";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { countCustomPosts, listCustomShenlunCases } from "@/lib/db";
import { getTotalQuestionCount } from "@/lib/question-bank";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "全网实时搜题与查岗引擎",
  description:
    "零 API Key 多源并发实时联网搜行测真题、申论真题、职位表与进面分数线，同步对照本地 SQLite 题库与职位库并支持一键提取入库。",
};

function resolveMode(raw?: string): SearchMode {
  if (raw === "post" || raw === "shenlun" || raw === "question") return raw;
  return "question";
}

function readLocalBankStats() {
  try {
    const questionCount = getTotalQuestionCount();
    const postCount = BUILTIN_POSTS.length + countCustomPosts();
    const shenlunCount = SHENLUN_CASES.length + listCustomShenlunCases().length;
    return { questionCount, postCount, shenlunCount };
  } catch {
    return {
      questionCount: 0,
      postCount: BUILTIN_POSTS.length,
      shenlunCount: SHENLUN_CASES.length,
    };
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ mode?: string; q?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const defaultMode = resolveMode(sp.mode);
  const initialQuery = typeof sp.q === "string" ? sp.q.slice(0, 120) : "";
  const stats = readLocalBankStats();

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="LIVE WEB × LOCAL SQLITE HYBRID ENGINE"
        title="全网实时搜题与查岗引擎"
        description="本地数万题/岗位库毫秒召回 + 零 API Key 全网多引擎实时外延检索。搜到的最新行测真题、申论卷与职位进面线，支持一键提炼直接沉淀进本地 SQLite。"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/xingce"
              className="ui-button"
              data-variant="secondary"
              data-size="sm"
            >
              行测思维链
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/shenlun"
              className="ui-button"
              data-variant="secondary"
              data-size="sm"
            >
              申论解剖台
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/posts"
              className="ui-button"
              data-variant="secondary"
              data-size="sm"
            >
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
          本地 SQLite 就绪：{stats.questionCount.toLocaleString()} 行测题 ·{" "}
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
