import { NextRequest, NextResponse } from "next/server";
import {
  buildPaperQuestions,
  getQuestionFacets,
  listExamPapers,
} from "@/lib/question-bank";
import { XINGCE_MODULE_META, type XingceModule } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_MODULES = Object.keys(XINGCE_MODULE_META) as XingceModule[];

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const paperId = sp.get("paperId")?.trim() ?? "";

    // Build full question set for a specific real paper or preset mock paper
    if (paperId) {
      const built = buildPaperQuestions(paperId);
      if (!built || built.questions.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: `未找到指定试卷或该试卷暂无可用题目: ${paperId}`,
          },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        paper: built.paper,
        questions: built.questions,
      });
    }

    // List historical real papers + 12 preset 2027 mock papers
    const province = sp.get("province")?.trim() || undefined;
    const yearRaw = sp.get("year")?.trim() ?? "";
    const yearNum = yearRaw ? Number.parseInt(yearRaw, 10) : undefined;
    const year =
      yearNum !== undefined && Number.isFinite(yearNum) && yearNum > 2000
        ? yearNum
        : undefined;
    const q = sp.get("q")?.trim() || undefined;
    const typeRaw = sp.get("type")?.trim() ?? "all";
    const type: "all" | "real" | "mock" =
      typeRaw === "real" || typeRaw === "mock" ? typeRaw : "all";

    const papers = listExamPapers({ province, year, q, type }).filter(p => sp.get("onlyComplete") !== "1" || p.isComplete);
    const facets = getQuestionFacets();

    return NextResponse.json({
      ok: true,
      papers,
      total: papers.length,
      facets,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "加载试卷目录失败",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "请求体必须是合法 JSON 对象" },
        { status: 400 }
      );
    }

    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim().slice(0, 80)
        : undefined;

    const province =
      typeof body.province === "string" && body.province.trim()
        ? body.province.trim().slice(0, 30)
        : undefined;

    let durationMinutes: number | undefined;
    if (body.durationMinutes !== undefined) {
      const num = Number(body.durationMinutes);
      if (Number.isFinite(num)) {
        durationMinutes = Math.max(10, Math.min(180, Math.round(num)));
      }
    }

    let distribution: Partial<Record<XingceModule, number>> | undefined;
    if (body.distribution && typeof body.distribution === "object") {
      const rawDist = body.distribution as Record<string, unknown>;
      const cleaned: Partial<Record<XingceModule, number>> = {};
      let sum = 0;
      for (const mod of VALID_MODULES) {
        if (rawDist[mod] !== undefined) {
          const val = Number(rawDist[mod]);
          if (Number.isFinite(val)) {
            const clamped = Math.max(0, Math.min(50, Math.round(val)));
            cleaned[mod] = clamped;
            sum += clamped;
          }
        }
      }
      if (sum <= 0) {
        return NextResponse.json(
          { ok: false, error: "请至少为一个行测模块分配不少于 1 道题目" },
          { status: 400 }
        );
      }
      distribution = cleaned;
    }

    const built = buildPaperQuestions("custom-random", {
      name,
      province,
      durationMinutes,
      distribution,
    });

    if (!built || built.questions.length === 0) {
      return NextResponse.json(
        { ok: false, error: "当前条件下暂无可抽取的题目，请调整省份或模块题量后重试" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      paper: built.paper,
      questions: built.questions,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "自定义智能组卷失败",
      },
      { status: 500 }
    );
  }
}
