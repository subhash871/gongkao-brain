import { NextRequest, NextResponse } from "next/server";
import { computeAnalytics } from "@/lib/analytics";
import {
  getDb,
  getFsrsCard,
  insertAttempt,
  listAllAttempts,
  listAttempts,
  listFsrsCards,
  runInTransaction,
  updateAttemptRootCause,
  upsertFsrsCard,
} from "@/lib/db";
import { isCardDue, scheduleFsrsReview, type ReviewRating } from "@/lib/fsrs";
import { getQuestionByIdFast } from "@/lib/question-bank";
import { uid } from "@/lib/utils";
import {
  ROOT_CAUSE_META,
  XINGCE_MODULE_META,
  type AttemptRecord,
  type ConfidenceLevel,
  type FsrsCardItem,
  type OptionKey,
  type RootCauseTag,
  type XingceModule,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_OPTIONS = new Set<string>(["A", "B", "C", "D"]);
const VALID_CONFIDENCE = new Set<ConfidenceLevel>(["sure", "hesitant", "guess", "skip"]);
const VALID_MODULES = new Set<XingceModule>(
  Object.keys(XINGCE_MODULE_META) as XingceModule[]
);
const VALID_ROOT_CAUSES = new Set<RootCauseTag>(
  Object.keys(ROOT_CAUSE_META) as RootCauseTag[]
);
const VALID_FLIP_OUTCOMES = new Set<AttemptRecord["flipOutcome"]>([
  "none",
  "right_to_wrong",
  "wrong_to_right",
  "wrong_to_wrong",
]);

function getFreshAnalytics() {
  const attempts = listAllAttempts();
  const dueFsrsCount = listFsrsCards().filter((card) => isCardDue(card)).length;
  return {
    attempts,
    analytics: computeAnalytics(attempts, dueFsrsCount),
  };
}

export async function GET(req: NextRequest) {
  try {
    const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? "500");
    const limit = Number.isFinite(limitParam)
      ? Math.max(1, Math.min(2000, Math.round(limitParam)))
      : 500;
    const attempts = listAttempts(limit);
    const allAttempts = listAllAttempts();
    const dueFsrsCount = listFsrsCards().filter((card) => isCardDue(card)).length;
    const analytics = computeAnalytics(allAttempts, dueFsrsCount);

    return NextResponse.json({
      attempts,
      analytics,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取做题记录失败",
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

    const question = getQuestionByIdFast(questionId);

    const rawModule = typeof body.module === "string" ? body.module.trim() : "";
    const resolvedModule: XingceModule | undefined = VALID_MODULES.has(
      rawModule as XingceModule
    )
      ? (rawModule as XingceModule)
      : question?.module;

    if (!resolvedModule) {
      return NextResponse.json(
        { ok: false, error: "无法识别题目所属模块，请传入合法的 module 或有效的 questionId" },
        { status: 400 }
      );
    }

    const rawSelected =
      typeof body.selected === "string" ? body.selected.trim().toUpperCase() : "";
    const isSkipped =
      Boolean(body.isSkipped) || rawSelected === "SKIP" || body.confidence === "skip";

    const selected: OptionKey | "SKIP" = isSkipped
      ? "SKIP"
      : VALID_OPTIONS.has(rawSelected)
      ? (rawSelected as OptionKey)
      : "SKIP";

    const rawFirstSelected =
      typeof body.firstSelected === "string"
        ? body.firstSelected.trim().toUpperCase()
        : "";
    const firstSelected: OptionKey | undefined = VALID_OPTIONS.has(rawFirstSelected)
      ? (rawFirstSelected as OptionKey)
      : selected !== "SKIP"
      ? selected
      : undefined;

    const isCorrect = isSkipped
      ? false
      : typeof body.isCorrect === "boolean"
      ? body.isCorrect
      : question
      ? selected === question.answer
      : false;

    const rawConfidence =
      typeof body.confidence === "string" ? body.confidence.trim() : "";
    const confidence: ConfidenceLevel = isSkipped
      ? "skip"
      : VALID_CONFIDENCE.has(rawConfidence as ConfidenceLevel)
      ? (rawConfidence as ConfidenceLevel)
      : "sure";

    const flipCountRaw = Number(body.flipCount ?? 0);
    const flipCount = Number.isFinite(flipCountRaw)
      ? Math.max(0, Math.round(flipCountRaw))
      : 0;

    let flipOutcome: AttemptRecord["flipOutcome"] = VALID_FLIP_OUTCOMES.has(
      body.flipOutcome as AttemptRecord["flipOutcome"]
    )
      ? (body.flipOutcome as AttemptRecord["flipOutcome"])
      : "none";

    if (flipOutcome === "none" && flipCount > 0 && firstSelected && !isSkipped && question) {
      if (firstSelected !== selected) {
        const firstWasRight = firstSelected === question.answer;
        if (firstWasRight && !isCorrect) flipOutcome = "right_to_wrong";
        else if (!firstWasRight && isCorrect) flipOutcome = "wrong_to_right";
        else if (!firstWasRight && !isCorrect) flipOutcome = "wrong_to_wrong";
      }
    }

    const timeSpentRaw = Number(body.timeSpentSec ?? 0);
    const timeSpentSec = Number.isFinite(timeSpentRaw)
      ? Number(Math.max(0, timeSpentRaw).toFixed(1))
      : 0;

    const standardTimeRaw = Number(body.standardTimeSec ?? question?.standardTimeSec ?? 60);
    const standardTimeSec =
      Number.isFinite(standardTimeRaw) && standardTimeRaw > 0
        ? Math.round(standardTimeRaw)
        : 60;

    const rawRootCause = typeof body.rootCause === "string" ? body.rootCause.trim() : "";
    let rootCause: RootCauseTag | undefined = VALID_ROOT_CAUSES.has(
      rawRootCause as RootCauseTag
    )
      ? (rawRootCause as RootCauseTag)
      : undefined;

    if (!rootCause && isCorrect && confidence === "guess") {
      rootCause = "lucky_guess";
    } else if (!rootCause && !isCorrect && flipOutcome === "right_to_wrong") {
      rootCause = "hesitation_flip";
    }

    const subType =
      typeof body.subType === "string" && body.subType.trim()
        ? body.subType.trim().slice(0, 60)
        : question?.subType ?? XINGCE_MODULE_META[resolvedModule].label;

    const attempt: AttemptRecord = {
      id: uid("att"),
      questionId,
      module: resolvedModule,
      subType,
      selected,
      firstSelected,
      flipCount,
      flipOutcome,
      isCorrect,
      isSkipped,
      confidence,
      timeSpentSec,
      standardTimeSec,
      rootCause,
      createdAt: new Date().toISOString(),
    };

    // Core anti-false-mastery rule: wrong, skipped, guess, or hesitant -> auto enroll into FSRS queue
    const shouldEnrollFsrs =
      !attempt.isCorrect ||
      attempt.isSkipped ||
      attempt.confidence === "guess" ||
      attempt.confidence === "hesitant";

    let fsrsCard: FsrsCardItem | null = null;
    runInTransaction(() => {
      insertAttempt(attempt);
      if (shouldEnrollFsrs) {
        const existing = getFsrsCard(attempt.questionId);
        const rating: ReviewRating = attempt.isCorrect ? 2 : 1;
        fsrsCard = scheduleFsrsReview(
          attempt.questionId,
          existing,
          rating,
          attempt.rootCause
        );
        upsertFsrsCard(fsrsCard);
      }
    });

    const { analytics } = getFreshAnalytics();

    return NextResponse.json({
      ok: true,
      attempt,
      analytics,
      fsrsEnrolled: shouldEnrollFsrs,
      fsrsCard,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "提交做题记录失败",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "请求体必须是合法 JSON 对象" },
        { status: 400 }
      );
    }

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const rootCause = typeof body.rootCause === "string" ? body.rootCause.trim() : "";

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "缺少必填字段 id" },
        { status: 400 }
      );
    }

    if (!VALID_ROOT_CAUSES.has(rootCause as RootCauseTag)) {
      return NextResponse.json(
        { ok: false, error: `无效的错因标签 rootCause: ${rootCause}` },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT question_id FROM attempts WHERE id = ?")
      .get(id) as { question_id: string } | undefined;

    if (!row) {
      return NextResponse.json(
        { ok: false, error: `未找到 ID 为 ${id} 的做题记录` },
        { status: 404 }
      );
    }

    updateAttemptRootCause(id, rootCause);

    const existingCard = getFsrsCard(row.question_id);
    if (existingCard) {
      upsertFsrsCard({
        ...existingCard,
        rootCause: rootCause as RootCauseTag,
        updatedAt: new Date().toISOString(),
      });
    }

    const { analytics } = getFreshAnalytics();

    return NextResponse.json({
      ok: true,
      id,
      questionId: row.question_id,
      rootCause,
      fsrsSynced: Boolean(existingCard),
      analytics,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "更新错因归因失败",
      },
      { status: 500 }
    );
  }
}
