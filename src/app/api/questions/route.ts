import { KNOWLEDGE_STARS } from "@/data/knowledge-galaxy";
import { NextRequest, NextResponse } from "next/server";
import {
  getQuestionByIdFast,
  getQuestionFacets,
  getQuestionsByIdsFast,
  queryQuestionBank,
} from "@/lib/question-bank";
import { XINGCE_MODULE_META, type XingceModule } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_MODULES = new Set<XingceModule>(
  Object.keys(XINGCE_MODULE_META) as XingceModule[]
);

const VALID_SOURCE_FILTERS = new Set([
  "all",
  "2026",
  "2025",
  "github",
  "builtin",
  "mock",
]);

function parseCsvList(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const idParam = sp.get("id")?.trim() ?? "";
    const moduleParam = sp.get("module")?.trim() ?? "";
    const provinceParam = sp.get("province")?.trim() ?? "";
    const yearRaw = sp.get("year")?.trim() ?? "";
    const paperParam = sp.get("paper")?.trim() ?? "";
    const qParam = sp.get("q")?.trim() ?? "";
    const sourceFilterRaw = sp.get("sourceFilter")?.trim() ?? "all";
    const starKeywords = parseCsvList(sp.get("starKeywords"));
    const linkedIds = parseCsvList(sp.get("linkedIds"));
    const randomRaw = sp.get("random")?.trim() ?? "";
    const pageRaw = sp.get("page")?.trim() ?? "";
    const pageSizeRaw = sp.get("pageSize")?.trim() ?? "";
    const facetsOnlyRaw = sp.get("facetsOnly")?.trim() ?? "";
    const sortModeRaw = sp.get("sortMode")?.trim() ?? "default";
    const sortMode: "smart" | "default" =
      sortModeRaw === "smart" ? "smart" : "default";
    const blockSizeRaw = Number.parseInt(sp.get("blockSize") ?? "10", 10);
    const blockSize = blockSizeRaw === 20 ? 20 : 10;

    if (sp.get("starId") && !KNOWLEDGE_STARS.some(s => s.id === sp.get("starId"))) return NextResponse.json({ ok: false, error: "未知星辰 ID" }, { status: 400 });
    const facets = getQuestionFacets();

    // 1. Facets-only fast path (zero question payload, ideal for 3D Galaxy & dashboards)
    if (facetsOnlyRaw === "1" || facetsOnlyRaw === "true") {
      return NextResponse.json({
        questions: [],
        totalMatched: facets.total,
        page: 1,
        pageSize: 0,
        facets,
        total: facets.total,
        builtinCount: facets.builtinCount,
        customCount: facets.customCount,
      });
    }

    // 2. Single-question exact lookup (< 1ms via PK index)
    if (idParam) {
      const q = getQuestionByIdFast(idParam);
      return NextResponse.json({
        questions: q ? [q] : [],
        totalMatched: q ? 1 : 0,
        page: 1,
        pageSize: 1,
        facets,
        total: facets.total,
        builtinCount: facets.builtinCount,
        customCount: facets.customCount,
      });
    }

    if (
      moduleParam &&
      moduleParam !== "all" &&
      !VALID_MODULES.has(moduleParam as XingceModule)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `不支持的模块过滤参数: ${moduleParam}`,
        },
        { status: 400 }
      );
    }

    const sourceFilter = VALID_SOURCE_FILTERS.has(sourceFilterRaw)
      ? sourceFilterRaw
      : "all";

    const yearNum = yearRaw ? Number.parseInt(yearRaw, 10) : undefined;
    const year =
      yearNum !== undefined && Number.isFinite(yearNum) && yearNum > 2000
        ? yearNum
        : undefined;

    const randomNum = randomRaw ? Number.parseInt(randomRaw, 10) : undefined;
    const randomCount =
      randomNum !== undefined && Number.isFinite(randomNum) && randomNum > 0
        ? Math.min(135, randomNum)
        : undefined;

    const pageParsed = pageRaw ? Number.parseInt(pageRaw, 10) : 1;
    const page =
      Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1;

    const pageSizeParsed = pageSizeRaw ? Number.parseInt(pageSizeRaw, 10) : 60;
    const pageSize = Number.isFinite(pageSizeParsed)
      ? Math.max(1, Math.min(200, pageSizeParsed))
      : 60;

    // 3. Direct linkedIds-only lookup fast path
    if (
      !sp.get("starId") &&
      linkedIds.length > 0 &&
      starKeywords.length === 0 &&
      (!moduleParam || moduleParam === "all") &&
      (!provinceParam || provinceParam === "all") &&
      !year &&
      !paperParam &&
      !qParam &&
      sourceFilter === "all" &&
      !randomCount
    ) {
      const allLinked = getQuestionsByIdsFast(linkedIds);
      const start = (page - 1) * pageSize;
      const sliced = allLinked.slice(start, start + pageSize);
      return NextResponse.json({
        questions: sliced,
        totalMatched: allLinked.length,
        page,
        pageSize,
        facets,
        total: facets.total,
        builtinCount: facets.builtinCount,
        customCount: facets.customCount,
      });
    }

    // 4. Indexed SQL query with pagination & facets (< 5ms on 20,000+ rows)
    const result = queryQuestionBank({
      starId: sp.get("starId") || undefined,
      module: moduleParam || undefined,
      province: provinceParam || undefined,
      year,
      paper: paperParam || undefined,
      q: qParam || undefined,
      sourceFilter,
      starKeywords: starKeywords.length > 0 ? starKeywords : undefined,
      linkedIds: linkedIds.length > 0 ? linkedIds : undefined,
      page,
      pageSize,
      randomCount,
      sortMode,
      blockSize,
    });

    return NextResponse.json({
      questions: result.questions,
      totalMatched: result.totalMatched,
      page: result.page,
      pageSize: result.pageSize,
      queueMeta: result.queueMeta,
      facets,
      total: facets.total,
      builtinCount: facets.builtinCount,
      customCount: facets.customCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "加载题库失败",
      },
      { status: 500 }
    );
  }
}
