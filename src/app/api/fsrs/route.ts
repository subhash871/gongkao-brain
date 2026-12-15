import { NextRequest, NextResponse } from "next/server";
import { getFsrsCard, listFsrsCards, upsertFsrsCard } from "@/lib/db";
import {
  computeRetrievability,
  isCardDue,
  scheduleFsrsReview,
  type ReviewRating,
} from "@/lib/fsrs";
import {
  getQuestionByIdFast,
  getQuestionsByIdsFast,
} from "@/lib/question-bank";
import {
  ROOT_CAUSE_META,
  type FsrsCardItem,
  type RootCauseTag,
  type XingceQuestion,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_ROOT_CAUSES = new Set<RootCauseTag>(
  Object.keys(ROOT_CAUSE_META) as RootCauseTag[]
);

function buildQuestionMapForIds(ids: string[]): Map<string, XingceQuestion> {
  const map = new Map<string, XingceQuestion>();
  const uniqueIds = Array.from(new Set(ids));
  const CHUNK_SIZE = 400;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    for (const q of getQuestionsByIdsFast(chunk)) {
      map.set(q.id, q);
    }
  }
  return map;
}

function enrichCard(card: FsrsCardItem, question: XingceQuestion | null) {
  return {
    ...card,
    retrievability: computeRetrievability(card),
    isDue: isCardDue(card),
    question,
  };
}

export async function GET(req: NextRequest) {
  try {
    const dueOnly = req.nextUrl.searchParams.get("dueOnly") === "true";
    const rawCards = listFsrsCards();
    const total = rawCards.length;
    const dueCount = rawCards.filter((c) => isCardDue(c)).length;
    const targetCards = dueOnly ? rawCards.filter((c) => isCardDue(c)) : rawCards;
    const questionMap = buildQuestionMapForIds(targetCards.map((c) => c.questionId));
    const cards = targetCards.map((c) =>
      enrichCard(c, questionMap.get(c.questionId) ?? null)
    );

    return NextResponse.json({
      cards,
      total,
      dueCount,
      stats: {
        total,
        dueCount,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取 FSRS 错题队列失败",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "请求体必须是合法 JSON 对象" },
        { status: 400 }
      );
    }

    const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
    if (!questionId) {
      return NextResponse.json(
        { ok: false, error: "缺少必填字段 questionId" },
        { status: 400 }
      );
    }

    const ratingNum = Number(body.rating);
    if (![1, 2, 3, 4].includes(ratingNum)) {
      return NextResponse.json(
        { ok: false, error: "rating 必须为 1 (重来) / 2 (困难) / 3 (良好) / 4 (秒杀)" },
        { status: 400 }
      );
    }

    let rootCause: RootCauseTag | undefined;
    if (typeof body.rootCause === "string" && body.rootCause.trim()) {
      const candidate = body.rootCause.trim() as RootCauseTag;
      if (!VALID_ROOT_CAUSES.has(candidate)) {
        return NextResponse.json(
          { ok: false, error: `无效的错因标签 rootCause: ${candidate}` },
          { status: 400 }
        );
      }
      rootCause = candidate;
    }

    const existing = getFsrsCard(questionId);
    const updated = scheduleFsrsReview(
      questionId,
      existing,
      ratingNum as ReviewRating,
      rootCause
    );
    upsertFsrsCard(updated);

    const matchedQuestion = getQuestionByIdFast(questionId) ?? null;
    const allCards = listFsrsCards();
    const total = allCards.length;
    const dueCount = allCards.filter((c) => isCardDue(c)).length;

    return NextResponse.json({
      ok: true,
      card: enrichCard(updated, matchedQuestion),
      total,
      dueCount,
      stats: {
        total,
        dueCount,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "更新 FSRS 调度状态失败",
      },
      { status: 500 }
    );
  }
}
