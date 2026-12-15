import { NextRequest, NextResponse } from "next/server";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { listCustomShenlunCases } from "@/lib/db";
import type { ShenlunCase } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const typeFilter = req.nextUrl.searchParams.get("type")?.trim() || "";
    const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";

    const custom = listCustomShenlunCases();
    const seen = new Set<string>();
    const merged: ShenlunCase[] = [];

    for (const c of [...SHENLUN_CASES, ...custom]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        merged.push(c);
      }
    }

    let filtered = merged;
    if (typeFilter && typeFilter !== "all") {
      filtered = filtered.filter((c) => c.questionType === typeFilter);
    }
    if (q) {
      filtered = filtered.filter((c) =>
        `${c.title} ${c.source} ${c.prompt} ${c.questionTypeLabel}`.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({
      cases: filtered,
      total: filtered.length,
      totalAll: merged.length,
      builtinCount: SHENLUN_CASES.length,
      importedCount: custom.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取申论真题库失败",
      },
      { status: 500 }
    );
  }
}
