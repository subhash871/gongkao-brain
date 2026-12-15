import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
  getDbPath,
  insertCustomPosts,
  resetDbConnection,
} from "@/lib/db";
import { parsePostTableFile } from "@/lib/data-sync/post-spreadsheet";
import {
  cancelSyncTask,
  getDataHubStatus,
  startSyncTask,
  type SyncMode,
} from "@/lib/data-sync/sync-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_MODES = new Set<SyncMode>(["starter", "mega_posts", "mega_xingce", "all"]);

export async function GET() {
  try {
    return NextResponse.json({
      ok: true,
      ...getDataHubStatus(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "读取数据配置状态失败" },
      { status: 500 }
    );
  }
}

function validateSqliteHeader(buf: Buffer): boolean {
  if (buf.length < 100) return false;
  return buf.subarray(0, 16).toString("utf8") === "SQLite format 3\0";
}

function importBankTablesFromSqliteFile(tempPath: string): {
  questions: number;
  papers: number;
  shenlun: number;
  posts: number;
} {
  // First verify source DB is valid and readable
  const probe = new DatabaseSync(tempPath, { readOnly: true });
  let existingTables: Set<string>;
  try {
    const rows = probe
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as { name: string }[];
    existingTables = new Set(rows.map((r) => r.name));
  } finally {
    probe.close();
  }

  const supported = [
    "custom_questions",
    "complete_papers",
    "custom_shenlun_cases",
    "custom_posts",
  ].filter((t) => existingTables.has(t));

  if (supported.length === 0) {
    throw new Error("该 .db 文件不是有效的考公智脑数据库（未找到题库或岗位表）");
  }

  const db = getDb();
  const escaped = tempPath.replace(/'/g, "''");
  db.exec(`ATTACH DATABASE '${escaped}' AS src_db;`);
  const counts = { questions: 0, papers: 0, shenlun: 0, posts: 0 };

  try {
    db.exec("BEGIN IMMEDIATE;");
    const copyTable = (table: string): number => {
      if (!existingTables.has(table)) return 0;
      const dstCols = (
        db.prepare(`PRAGMA main.table_info(${table})`).all() as { name: string }[]
      ).map((c) => c.name);
      const srcCols = new Set(
        (db.prepare(`PRAGMA src_db.table_info(${table})`).all() as { name: string }[]).map(
          (c) => c.name
        )
      );
      const shared = dstCols.filter((c) => srcCols.has(c));
      if (shared.length === 0) return 0;
      const colList = shared.map((c) => `"${c}"`).join(", ");
      const res = db
        .prepare(`INSERT OR REPLACE INTO main.${table} (${colList}) SELECT ${colList} FROM src_db.${table}`)
        .run();
      return Number(res.changes ?? 0);
    };

    counts.questions = copyTable("custom_questions");
    counts.papers = copyTable("complete_papers");
    counts.shenlun = copyTable("custom_shenlun_cases");
    counts.posts = copyTable("custom_posts");
    db.exec("COMMIT;");
    db.exec("ANALYZE;");
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {
      // ignore
    }
    throw err;
  } finally {
    try {
      db.exec("DETACH DATABASE src_db;");
    } catch {
      // ignore
    }
  }

  return counts;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // Multipart upload: official .xlsx / .csv post table OR .db backup restore
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const kind = String(form.get("kind") || "posts_table");
      const file = form.get("file");

      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { ok: false, error: "请选择一个有效的非空文件" },
          { status: 400 }
        );
      }

      if (kind === "posts_table") {
        if (file.size > 45 * 1024 * 1024) {
          return NextResponse.json(
            { ok: false, error: "单个表格文件不能超过 45 MB" },
            { status: 400 }
          );
        }
        const lower = file.name.toLowerCase();
        if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
          return NextResponse.json(
            { ok: false, error: "职位表仅支持 .xlsx（Excel）或 .csv 文件（旧版 .xls 请在 Excel 另存为 .xlsx）" },
            { status: 400 }
          );
        }

        const buf = Buffer.from(await file.arrayBuffer());
        const examName = String(form.get("examName") || "").trim() || undefined;
        const province = String(form.get("province") || "").trim() || undefined;
        const previewOnly = String(form.get("previewOnly") || "") === "1";

        const parsed = parsePostTableFile(file.name, buf, {
          defaultExamName: examName,
          defaultProvince: province,
        });

        if (parsed.validPosts.length === 0) {
          return NextResponse.json(
            {
              ok: false,
              error:
                parsed.warnings[0] ||
                "未从表格中识别出有效岗位行，请确认表格包含「部门/单位」或「职位名称」列",
              headers: parsed.headers,
              detectedColumns: parsed.detectedColumns,
            },
            { status: 400 }
          );
        }

        if (previewOnly) {
          return NextResponse.json({
            ok: true,
            previewOnly: true,
            sheetName: parsed.sheetName,
            headers: parsed.headers,
            detectedColumns: parsed.detectedColumns,
            totalRows: parsed.totalRows,
            validCount: parsed.validPosts.length,
            skippedRows: parsed.skippedRows,
            warnings: parsed.warnings,
            samplePosts: parsed.validPosts.slice(0, 6),
          });
        }

        // Write in chunks of 2000 so large 20k+ provincial Excel files import cleanly
        let importedCount = 0;
        const BATCH = 2000;
        for (let i = 0; i < parsed.validPosts.length; i += BATCH) {
          importedCount += insertCustomPosts(parsed.validPosts.slice(i, i + BATCH));
        }

        return NextResponse.json({
          ok: true,
          previewOnly: false,
          sheetName: parsed.sheetName,
          detectedColumns: parsed.detectedColumns,
          importedCount,
          skippedRows: parsed.skippedRows,
          warnings: parsed.warnings,
          status: getDataHubStatus(),
        });
      }

      if (kind === "db_restore") {
        if (!file.name.toLowerCase().endsWith(".db") && !file.name.toLowerCase().endsWith(".sqlite")) {
          return NextResponse.json(
            { ok: false, error: "请选择考公智脑导出的 .db 或 .sqlite 数据库文件" },
            { status: 400 }
          );
        }
        const mergeMode = String(form.get("mergeMode") || "bank_only");
        const tempPath = path.join(os.tmpdir(), `gongkao-import-${Date.now()}.db`);
        const buf = Buffer.from(await file.arrayBuffer());
        if (!validateSqliteHeader(buf)) {
          return NextResponse.json(
            { ok: false, error: "文件头校验失败：这不是有效的 SQLite 3 数据库文件" },
            { status: 400 }
          );
        }

        fs.writeFileSync(tempPath, buf);
        try {
          if (mergeMode === "full_replace") {
            // Verify tables first
            const probe = new DatabaseSync(tempPath, { readOnly: true });
            try {
              const tables = (
                probe
                  .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
                  .all() as { name: string }[]
              ).map((t) => t.name);
              if (!tables.includes("kv_settings") && !tables.includes("custom_questions")) {
                throw new Error("该数据库缺少考公智脑核心数据表，已拒绝替换");
              }
            } finally {
              probe.close();
            }

            const targetDb = getDbPath();
            resetDbConnection();
            for (const suffix of ["-wal", "-shm"]) {
              const sidecar = `${targetDb}${suffix}`;
              if (fs.existsSync(/*turbopackIgnore: true*/ sidecar)) {
                fs.rmSync(/*turbopackIgnore: true*/ sidecar, { force: true });
              }
            }
            fs.copyFileSync(/*turbopackIgnore: true*/ tempPath, /*turbopackIgnore: true*/ targetDb);
            getDb(); // re-open and verify migrations

            return NextResponse.json({
              ok: true,
              mergeMode: "full_replace",
              message: "完整数据库已成功还原（含题库、岗位与刷题档案）",
              status: getDataHubStatus(),
            });
          } else {
            const imported = importBankTablesFromSqliteFile(tempPath);
            return NextResponse.json({
              ok: true,
              mergeMode: "bank_only",
              imported,
              message: `已安全合并离线数据包（行测 ${imported.questions.toLocaleString()} / 原卷 ${imported.papers.toLocaleString()} / 申论 ${imported.shenlun.toLocaleString()} / 岗位 ${imported.posts.toLocaleString()}），你的个人档案与刷题记录完好保留！`,
              status: getDataHubStatus(),
            });
          }
        } finally {
          if (fs.existsSync(/*turbopackIgnore: true*/ tempPath)) {
            try {
              fs.rmSync(/*turbopackIgnore: true*/ tempPath, { force: true });
            } catch {
              // ignore
            }
          }
        }
      }

      return NextResponse.json({ ok: false, error: `未知上传类型: ${kind}` }, { status: 400 });
    }

    // JSON command actions: start / cancel
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false, error: "请求体格式无效" }, { status: 400 });
    }

    const action = String(body.action || "start");
    if (action === "cancel") {
      const task = cancelSyncTask();
      return NextResponse.json({ ok: true, task });
    }

    if (action === "start") {
      const mode = String(body.mode || "all") as SyncMode;
      if (!VALID_MODES.has(mode)) {
        return NextResponse.json({ ok: false, error: `不支持的同步模式: ${mode}` }, { status: 400 });
      }
      const githubMirror =
        typeof body.githubMirror === "string" ? body.githubMirror.trim() : undefined;
      const npmRegistry =
        typeof body.npmRegistry === "string" ? body.npmRegistry.trim() : undefined;

      const task = startSyncTask(mode, { githubMirror, npmRegistry });
      return NextResponse.json({ ok: true, task });
    }

    return NextResponse.json({ ok: false, error: `不支持的操作: ${action}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "配置服务执行异常" },
      { status: 500 }
    );
  }
}
