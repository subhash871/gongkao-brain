import fs from "node:fs";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { getDb, getDbPath } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    try {
      db.exec("PRAGMA wal_checkpoint(PASSIVE);");
    } catch {
      // ignore if checkpoint busy
    }

    const dbPath = getDbPath();
    if (!fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
      return NextResponse.json({ ok: false, error: "本地数据库文件尚未创建" }, { status: 404 });
    }

    const stat = fs.statSync(/*turbopackIgnore: true*/ dbPath);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const nodeStream = fs.createReadStream(/*turbopackIgnore: true*/ dbPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(stat.size),
        "Content-Disposition": `attachment; filename="gongkao-brain-backup-${stamp}.db"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "导出数据库备份失败" },
      { status: 500 }
    );
  }
}
