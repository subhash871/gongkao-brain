import { NextRequest, NextResponse } from "next/server";
import { BUILTIN_XINGCE_QUESTIONS } from "@/data/xingce-questions";
import { getDb } from "@/lib/db";
import {
  findStarsForQuestion,
  type MatchedStarSummary,
} from "@/lib/star-matcher";
import type { DrillRecord, XingceQuestion } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DojoType = DrillRecord["drillType"];

export interface DrillBankQuestion extends XingceQuestion {
  matchedStars: MatchedStarSummary[];
}

const VALID_DOJOS = new Set<DojoType>([
  "speed_calc",
  "figure_flash",
  "word_pair",
  "politics_trap",
]);

/** Cached pool of extra HD graphic-reasoning questions from `complete_papers` (deduped by image/stem). */
const globalForDrillPool = globalThis as typeof globalThis & {
  __gkGraphicPaperPool?: XingceQuestion[];
};

function getCompletePaperGraphicPool(): XingceQuestion[] {
  if (globalForDrillPool.__gkGraphicPaperPool) {
    return globalForDrillPool.__gkGraphicPaperPool;
  }
  const db = getDb();
  const pool: XingceQuestion[] = [];
  const seenKeys = new Set<string>();
  try {
    const rows = db
      .prepare("SELECT payload FROM complete_papers WHERE has_images = 1")
      .all() as { payload: string }[];
    for (const row of rows) {
      const paper = JSON.parse(row.payload) as { questions?: XingceQuestion[] };
      for (const q of paper.questions ?? []) {
        if (q.module !== "panduan") continue;
        const isGraphic =
          q.subType.includes("图形") || q.subType.includes("图推");
        if (!isGraphic) continue;
        const hasImg =
          (Array.isArray(q.stemImages) && q.stemImages.length > 0) ||
          q.options.some((o) => Boolean(o.image));
        if (!hasImg) continue;
        const dedupeKey = (q.stemImages?.[0] ?? q.id).trim();
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);
        pool.push(q);
      }
    }
  } catch {
    // Gracefully fall back to custom_questions if complete_papers unavailable
  }
  globalForDrillPool.__gkGraphicPaperPool = pool;
  return pool;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function enrichWithStars(q: XingceQuestion): DrillBankQuestion {
  return {
    ...q,
    matchedStars: findStarsForQuestion(q, 3),
  };
}

function parseExcludeIds(raw: string | null): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 600)
  );
}

/** Build SQLite filter clause per dojo & optional subFilter */
function buildSqlFilter(
  dojo: DojoType,
  subFilter: string
): { where: string; params: (string | number)[] } {
  if (dojo === "speed_calc") {
    const base = "module = 'ziliao'";
    if (subFilter === "baihuafen" || subFilter === "zengzhangliang") {
      return {
        where: `${base} AND (sub_type LIKE '%增长量%' OR search_text LIKE '%百化分%' OR search_text LIKE '%增长量%')`,
        params: [],
      };
    }
    if (subFilter === "jiewei") {
      return {
        where: `${base} AND (sub_type LIKE '%基期%' OR sub_type LIKE '%增长率%' OR sub_type LIKE '%平均数%' OR sub_type LIKE '%倍数%')`,
        params: [],
      };
    }
    if (subFilter === "bizhongcha") {
      return {
        where: `${base} AND (sub_type LIKE '%比重%' OR search_text LIKE '%比重%')`,
        params: [],
      };
    }
    return { where: base, params: [] };
  }

  if (dojo === "figure_flash") {
    const base =
      "module = 'panduan' AND (sub_type LIKE '%图形%' OR sub_type LIKE '%图推%') AND (payload LIKE '%/exam-assets/%' OR payload LIKE '%svgGraphic%')";
    return { where: base, params: [] };
  }

  if (dojo === "word_pair") {
    if (subFilter === "chengyu") {
      return {
        where:
          "module = 'yanyu' AND sub_type = '逻辑填空' AND (payload LIKE '%成语%' OR search_text LIKE '%成语%')",
        params: [],
      };
    }
    return {
      where: "module = 'yanyu' AND sub_type = '逻辑填空'",
      params: [],
    };
  }

  // politics_trap
  if (subFilter === "mazhe") {
    return {
      where: "module = 'zhengzhi' AND (sub_type LIKE '%马哲%' OR payload LIKE '%哲学%' OR payload LIKE '%辩证%')",
      params: [],
    };
  }
  if (subFilter === "policy") {
    return {
      where: "module = 'zhengzhi' AND (sub_type LIKE '%政策%' OR sub_type LIKE '%经济%')",
      params: [],
    };
  }
  return {
    where: "module = 'zhengzhi'",
    params: [],
  };
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const dojoRaw = (sp.get("dojo")?.trim() ?? "speed_calc") as DojoType;
    if (!VALID_DOJOS.has(dojoRaw)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "dojo 必须为 speed_calc | figure_flash | word_pair | politics_trap 之一",
        },
        { status: 400 }
      );
    }

    const subFilter = sp.get("subFilter")?.trim() ?? "mixed";
    const limitRaw = Number.parseInt(sp.get("limit") ?? "12", 10);
    const limit = Number.isFinite(limitRaw)
      ? Math.max(1, Math.min(30, limitRaw))
      : 12;
    const excludeIds = parseExcludeIds(sp.get("excludeIds"));

    const db = getDb();

    // Special mega HD pool for figure_flash combining custom_questions + complete_papers HD images
    if (dojoRaw === "figure_flash") {
      const cqRows = db
        .prepare(
          "SELECT payload FROM custom_questions WHERE module = 'panduan' AND (sub_type LIKE '%图形%' OR sub_type LIKE '%图推%') AND (payload LIKE '%/exam-assets/%' OR payload LIKE '%svgGraphic%')"
        )
        .all() as { payload: string }[];
      const builtinFigs = BUILTIN_XINGCE_QUESTIONS.filter(
        (q) =>
          q.module === "panduan" &&
          (q.subType.includes("图推") || q.subType.includes("图形"))
      );
      const cpFigs = getCompletePaperGraphicPool();

      const mergedMap = new Map<string, XingceQuestion>();
      for (const q of builtinFigs) mergedMap.set(q.id, q);
      for (const r of cqRows) {
        const q = JSON.parse(r.payload) as XingceQuestion;
        mergedMap.set(q.id, q);
      }
      const existingImgSet = new Set<string>();
      for (const q of mergedMap.values()) {
        if (q.stemImages?.[0]) existingImgSet.add(q.stemImages[0]);
      }
      for (const q of cpFigs) {
        if (mergedMap.has(q.id)) continue;
        if (q.stemImages?.[0] && existingImgSet.has(q.stemImages[0])) continue;
        mergedMap.set(q.id, q);
        if (q.stemImages?.[0]) existingImgSet.add(q.stemImages[0]);
      }

      const allFigs = Array.from(mergedMap.values());
      const poolTotal = allFigs.length;
      const unseen = allFigs.filter((q) => !excludeIds.has(q.id));
      let cycled = false;
      let picked: XingceQuestion[];

      if (unseen.length >= limit) {
        picked = shuffleArray(unseen).slice(0, limit);
      } else {
        cycled = unseen.length === 0 || unseen.length < limit;
        const remainder = shuffleArray(
          allFigs.filter((q) => excludeIds.has(q.id))
        ).slice(0, Math.max(0, limit - unseen.length));
        picked = [...shuffleArray(unseen), ...remainder];
      }

      return NextResponse.json({
        ok: true,
        dojo: dojoRaw,
        subFilter,
        poolTotal,
        cycled,
        questions: picked.map(enrichWithStars),
      });
    }

    // Indexed SQLite random sampling for speed_calc / word_pair / politics_trap
    const { where, params } = buildSqlFilter(dojoRaw, subFilter);
    const totalRow = db
      .prepare(`SELECT COUNT(*) as c FROM custom_questions WHERE ${where}`)
      .get(...params) as { c: number } | undefined;
    const poolTotal = Number(totalRow?.c ?? 0);

    // Fetch an oversampled random window and filter out excludeIds in JS (avoids massive NOT IN clauses)
    const sampleSize = Math.min(Math.max(limit * 4, 48), 240);
    const rows = db
      .prepare(
        `SELECT id, payload FROM custom_questions WHERE ${where} ORDER BY RANDOM() LIMIT ?`
      )
      .all(...params, sampleSize) as { id: string; payload: string }[];

    const parsedAll = rows.map((r) => JSON.parse(r.payload) as XingceQuestion);
    const unseen = parsedAll.filter((q) => !excludeIds.has(q.id));

    let cycled = false;
    let picked: XingceQuestion[] = unseen.slice(0, limit);

    if (picked.length < limit) {
      cycled = true;
      const pickedIds = new Set(picked.map((q) => q.id));
      for (const q of parsedAll) {
        if (picked.length >= limit) break;
        if (!pickedIds.has(q.id)) {
          picked.push(q);
          pickedIds.add(q.id);
        }
      }
    }

    // Fallback to matching built-in questions only if SQLite returned empty
    if (picked.length === 0) {
      const targetMod =
        dojoRaw === "speed_calc"
          ? "ziliao"
          : dojoRaw === "word_pair"
          ? "yanyu"
          : "zhengzhi";
      picked = shuffleArray(
        BUILTIN_XINGCE_QUESTIONS.filter((q) => q.module === targetMod)
      ).slice(0, limit);
    }

    return NextResponse.json({
      ok: true,
      dojo: dojoRaw,
      subFilter,
      poolTotal: Math.max(poolTotal, picked.length),
      cycled,
      questions: picked.map(enrichWithStars),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "加载无限肌肉道场真题池失败",
      },
      { status: 500 }
    );
  }
}
