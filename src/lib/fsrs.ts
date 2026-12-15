import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type { FsrsCardItem, RootCauseTag } from "@/types/domain";

const params = generatorParameters({
  enable_fuzz: true,
  maximum_interval: 180,
});
const scheduler = fsrs(params);

export type ReviewRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export function fsrsItemToCard(item: FsrsCardItem | null): Card {
  if (!item) return createEmptyCard(new Date());
  return {
    due: new Date(item.due),
    stability: item.stability,
    difficulty: item.difficulty,
    elapsed_days: item.elapsedDays,
    scheduled_days: item.scheduledDays,
    reps: item.reps,
    lapses: item.lapses,
    state: item.state as State,
    last_review: item.lastReview ? new Date(item.lastReview) : undefined,
    learning_steps: item.learningSteps ?? 0,
  };
}

export function scheduleFsrsReview(
  questionId: string,
  existing: FsrsCardItem | null,
  rating: ReviewRating,
  rootCause?: RootCauseTag
): FsrsCardItem {
  const now = new Date();
  const baseCard = fsrsItemToCard(existing);
  const gradeMap: Record<ReviewRating, Grade> = {
    1: Rating.Again,
    2: Rating.Hard,
    3: Rating.Good,
    4: Rating.Easy,
  };
  const record = scheduler.next(baseCard, now, gradeMap[rating]);
  const next = record.card;

  return {
    questionId,
    state: Number(next.state),
    due: next.due.toISOString(),
    stability: Number(next.stability.toFixed(3)),
    difficulty: Number(next.difficulty.toFixed(3)),
    elapsedDays: next.elapsed_days,
    scheduledDays: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    learningSteps: Number(next.learning_steps ?? 0),
    lastReview: now.toISOString(),
    rootCause: rootCause ?? existing?.rootCause,
    updatedAt: now.toISOString(),
  };
}

export function computeRetrievability(item: FsrsCardItem): number {
  if (!item.lastReview || item.stability <= 0) return 0.5;
  const elapsedDays = Math.max(
    0,
    (Date.now() - new Date(item.lastReview).getTime()) / (1000 * 3600 * 24)
  );
  // FSRS power forgetting curve: R(t, S) = (1 + t / (9 * S))^-1
  const r = Math.pow(1 + elapsedDays / (9 * Math.max(0.1, item.stability)), -1);
  return Math.max(0, Math.min(1, Number(r.toFixed(2))));
}

export function isCardDue(item: FsrsCardItem): boolean {
  return new Date(item.due).getTime() <= Date.now();
}
