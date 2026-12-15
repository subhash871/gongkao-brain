import { NextRequest, NextResponse } from "next/server";
import {
  insertDrillRecord,
  listDrillRecords,
  listSavedMaterials,
  saveMaterialQuote,
} from "@/lib/db";
import { uid } from "@/lib/utils";
import type { DrillRecord } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_DRILL_TYPES = new Set<DrillRecord["drillType"]>([
  "speed_calc",
  "figure_flash",
  "word_pair",
  "politics_trap",
]);

export async function GET() {
  try {
    return NextResponse.json({
      records: listDrillRecords(),
      savedMaterials: listSavedMaterials(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取微道场记录失败",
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

    const inferredType =
      body.type === "record" || body.type === "save_material"
        ? body.type
        : typeof body.drillType === "string"
        ? "record"
        : typeof body.quote === "string"
        ? "save_material"
        : "";

    if (inferredType === "record") {
      const drillType =
        typeof body.drillType === "string" ? body.drillType.trim() : "";
      if (!VALID_DRILL_TYPES.has(drillType as DrillRecord["drillType"])) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "drillType 必须为 speed_calc | figure_flash | word_pair | politics_trap 之一",
          },
          { status: 400 }
        );
      }

      const score = Number(body.score);
      const total = Number(body.total);
      const avgMs = Number(body.avgMs ?? 0);
      const maxCombo = Number(body.maxCombo ?? 0);

      if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) {
        return NextResponse.json(
          { ok: false, error: "score 与 total 必须为有效数字且 total > 0" },
          { status: 400 }
        );
      }

      const record: DrillRecord = {
        id: uid("drill"),
        drillType: drillType as DrillRecord["drillType"],
        score: Math.max(0, Math.min(Math.round(total), Math.round(score))),
        total: Math.max(1, Math.round(total)),
        avgMs: Number.isFinite(avgMs) ? Math.max(0, Math.round(avgMs)) : 0,
        maxCombo: Number.isFinite(maxCombo) ? Math.max(0, Math.round(maxCombo)) : 0,
        createdAt: new Date().toISOString(),
      };

      insertDrillRecord(record);

      return NextResponse.json({
        ok: true,
        record,
        records: listDrillRecords(),
      });
    }

    if (inferredType === "save_material") {
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const quote = typeof body.quote === "string" ? body.quote.trim() : "";
      const usage = typeof body.usage === "string" ? body.usage.trim() : "";

      if (!topic || !quote) {
        return NextResponse.json(
          { ok: false, error: "收藏申论素材必须包含 topic（主题）与 quote（金句/表述）" },
          { status: 400 }
        );
      }

      const id = uid("mat");
      saveMaterialQuote(
        id,
        topic.slice(0, 120),
        quote.slice(0, 1000),
        (usage || "适用于大作文论据或对策段落规范化升格。").slice(0, 600)
      );

      return NextResponse.json({
        ok: true,
        id,
        savedMaterials: listSavedMaterials(),
      });
    }

    return NextResponse.json(
      { ok: false, error: "未知操作 type，必须为 record 或 save_material" },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "提交微道场数据失败",
      },
      { status: 500 }
    );
  }
}
