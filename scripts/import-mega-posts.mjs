#!/usr/bin/env node
/**
 * 考公智脑 · 2025–2027 全量国考 + 全国31省官方职位表极速分批入库脚本 (v4.0-honest)
 *
 * 特性：
 * - 流式读取 NDJSON（data/open-bank/_tmp_mega_posts.ndjson），低内存、零卡顿
 * - 严格字段与零造假硬校验（0 NaN / 0 空字段 / fakeIdenticalMultiYear === 0）
 * - 自动对齐 src/lib/db.ts 全部 17 个索引列（含 exam_year, recorded_years, has_real_diff）及查询索引
 * - 每 2,000 条一个 BEGIN IMMEDIATE 短事务 + PRAGMA busy_timeout = 30000 + 重试机制，并发安全无锁冲突
 * - 仅管理 real-post-* 官方招考记录，绝不影响内置 post-01..24 或用户手动导入岗位
 * - 入库后执行全量实库零造假核验、考季/实录分布统计、ANALYZE custom_posts 与毫秒级查询基准测试
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const DATA_DIR = path.join(ROOT_DIR, "data");
const OPEN_BANK_DIR = path.join(DATA_DIR, "open-bank");
const NDJSON_PATH = path.join(OPEN_BANK_DIR, "_tmp_mega_posts.ndjson");
const SOURCES_JSON_PATH = path.join(OPEN_BANK_DIR, "post-sources.json");
const DB_PATH = path.join(DATA_DIR, "gongkao-brain.db");

const BATCH_SIZE = 2000;
const VALID_REGION_LEVELS = new Set(["中央/部委", "省直", "市直", "基层/县乡"]);
const VALID_EDUCATIONS = new Set(["本科及以上", "硕士及以上", "大专及以上"]);
const VALID_POLITICAL = new Set(["不限", "中共党员"]);

const PROV_LIST = [
  "国家公务员", "国考", "北京", "上海", "天津", "重庆",
  "江苏", "浙江", "广东", "深圳", "山东", "河南", "四川",
  "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
  "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州",
  "广西", "海南", "内蒙古", "新疆", "宁夏", "青海", "西藏",
];

// Match examName FIRST so e.g. "2026青海省考 海南藏族自治州" always indexes as "青海", never "海南"
function extractPostIndexMeta(p) {
  let province = "其他";
  const examStr = String(p.examName ?? "");
  for (const name of PROV_LIST) {
    if (examStr.includes(name)) {
      province = name === "国考" ? "国家公务员" : name === "深圳" ? "广东" : name;
      break;
    }
  }
  if (province === "其他") {
    const hay = `${p.city ?? ""} ${p.department ?? ""}`;
    for (const name of PROV_LIST) {
      if (hay.includes(name)) {
        province = name === "国考" ? "国家公务员" : name === "深圳" ? "广东" : name;
        break;
      }
    }
  }

  const yearMatch = examStr.match(/(20[2-3]\d)/);
  const examYear =
    typeof p.examYear === "number" && Number.isInteger(p.examYear)
      ? p.examYear
      : yearMatch
      ? Number(yearMatch[1])
      : 2025;

  const rc = p.realCutoffs;
  const realVals = [rc?.y2024, rc?.y2025, rc?.y2026].filter(
    (v) => typeof v === "number" && Number.isFinite(v) && v > 0
  );
  const latestCutoff =
    (typeof rc?.y2026 === "number" && rc.y2026 > 0 ? rc.y2026 : null) ??
    (typeof p.interviewCutoff2026 === "number" && p.interviewCutoff2026 > 0
      ? p.interviewCutoff2026
      : null) ??
    (typeof rc?.y2025 === "number" && rc.y2025 > 0 ? rc.y2025 : null) ??
    (typeof rc?.y2024 === "number" && rc.y2024 > 0 ? rc.y2024 : null) ??
    (Number(p.interviewCutoff2025) || 0);

  const avg3 =
    realVals.length > 0
      ? Number((realVals.reduce((a, b) => a + b, 0) / realVals.length).toFixed(1))
      : latestCutoff;

  const recordedYears = rc ? Number(rc.recordedYears) : realVals.length;
  const hasRealDiff =
    realVals.length >= 2 && new Set(realVals.map((v) => v.toFixed(1))).size >= 2 ? 1 : 0;

  const majorsText = Array.isArray(p.majors) ? p.majors.join(" / ").toLowerCase() : "不限";
  const searchText = [
    p.examName,
    p.department,
    p.positionName,
    p.code,
    p.city,
    p.notes,
    majorsText,
  ]
    .join(" ")
    .toLowerCase()
    .slice(0, 500);

  return {
    examName: examStr.slice(0, 80),
    examYear,
    province,
    city: String(p.city ?? "").slice(0, 50),
    regionLevel: p.regionLevel || "市直",
    education: p.education || "本科及以上",
    majorsText: majorsText.slice(0, 300),
    freshGradOnly: p.freshGradOnly ? 1 : 0,
    politicalStatus: p.politicalStatus || "不限",
    minExpYears: Math.max(0, Math.round(Number(p.minExpYears) || 0)),
    quota: Math.max(1, Math.round(Number(p.quota) || 1)),
    competitionRatio: Number(p.competitionRatio) || 0,
    cutoff2025: latestCutoff,
    cutoffAvg3: avg3,
    recordedYears,
    hasRealDiff,
    searchText,
  };
}

function assertValidPost(post, lineNo) {
  const tag = `第 ${lineNo} 行 (${post?.id ?? "unknown"})`;
  if (!post || typeof post !== "object") throw new Error(`${tag}: 非法对象`);
  if (typeof post.id !== "string" || !post.id.startsWith("real-post-")) {
    throw new Error(`${tag}: id 必须以 real-post- 开头`);
  }
  for (const field of ["examName", "department", "positionName", "code", "city", "notes"]) {
    if (typeof post[field] !== "string" || post[field].trim().length === 0) {
      throw new Error(`${tag}: 字段 ${field} 不能为空`);
    }
  }
  if (
    typeof post.examYear !== "number" ||
    !Number.isInteger(post.examYear) ||
    post.examYear < 2024 ||
    post.examYear > 2027
  ) {
    throw new Error(`${tag}: 非法 examYear=${post.examYear}`);
  }
  if (!VALID_REGION_LEVELS.has(post.regionLevel)) {
    throw new Error(`${tag}: 非法 regionLevel=${post.regionLevel}`);
  }
  if (!VALID_EDUCATIONS.has(post.education)) {
    throw new Error(`${tag}: 非法 education=${post.education}`);
  }
  if (!VALID_POLITICAL.has(post.politicalStatus)) {
    throw new Error(`${tag}: 非法 politicalStatus=${post.politicalStatus}`);
  }
  if (typeof post.freshGradOnly !== "boolean") {
    throw new Error(`${tag}: freshGradOnly 必须为 boolean`);
  }
  if (
    !Array.isArray(post.majors) ||
    post.majors.length === 0 ||
    post.majors.some((m) => typeof m !== "string" || m.trim().length === 0)
  ) {
    throw new Error(`${tag}: majors 必须为非空字符串数组`);
  }
  for (const [field, minVal] of [
    ["quota", 1],
    ["minExpYears", 0],
    ["applicantCount2025", 1],
  ]) {
    const v = post[field];
    if (typeof v !== "number" || !Number.isInteger(v) || v < minVal) {
      throw new Error(`${tag}: 整数字段 ${field} 非法=${v}`);
    }
  }
  for (const field of ["competitionRatio", "interviewCutoff2025"]) {
    const v = post[field];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
      throw new Error(`${tag}: 数值字段 ${field} 必须 > 0，当前=${v}`);
    }
  }
  if (
    post.interviewCutoff2026 !== null &&
    post.interviewCutoff2026 !== undefined &&
    (typeof post.interviewCutoff2026 !== "number" ||
      !Number.isFinite(post.interviewCutoff2026) ||
      post.interviewCutoff2026 <= 0)
  ) {
    throw new Error(`${tag}: interviewCutoff2026 非法=${post.interviewCutoff2026}`);
  }
  for (const field of ["interviewCutoff2024", "interviewCutoff2023"]) {
    const v = post[field];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
      throw new Error(`${tag}: 数值字段 ${field} 必须 >= 0，当前=${v}`);
    }
  }

  // Strict realCutoffs & zero-fabrication validation
  const rc = post.realCutoffs;
  if (!rc || typeof rc !== "object") {
    throw new Error(`${tag}: 缺少 realCutoffs 对象`);
  }
  for (const yk of ["y2024", "y2025", "y2026"]) {
    const val = rc[yk];
    if (val !== null && (typeof val !== "number" || !Number.isFinite(val) || val <= 0)) {
      throw new Error(`${tag}: realCutoffs.${yk} 非法=${val}`);
    }
  }
  const actualCount = [rc.y2024, rc.y2025, rc.y2026].filter((v) => v !== null).length;
  if (rc.recordedYears !== actualCount) {
    throw new Error(`${tag}: recordedYears=${rc.recordedYears} 与非空年份数 ${actualCount} 不一致`);
  }
  if (rc.isEstimated !== (actualCount === 0)) {
    throw new Error(`${tag}: isEstimated=${rc.isEstimated} 与 recordedYears=${actualCount} 冲突`);
  }
  const expectedLatest =
    rc.y2026 !== null ? 2026 : rc.y2025 !== null ? 2025 : rc.y2024 !== null ? 2024 : undefined;
  if (rc.latestYear !== expectedLatest) {
    throw new Error(`${tag}: latestYear=${rc.latestYear} 应为 ${expectedLatest}`);
  }
  if (typeof rc.provenanceLabel !== "string" || rc.provenanceLabel.trim().length === 0) {
    throw new Error(`${tag}: provenanceLabel 不能为空`);
  }
  if (actualCount <= 1 && (post.interviewCutoff2024 > 0 || post.interviewCutoff2023 > 0)) {
    throw new Error(
      `${tag}: 零造假校验失败！仅 ${actualCount} 年实录却在 2024/2023 填入非零值 (${post.interviewCutoff2024}/${post.interviewCutoff2023})`
    );
  }
  if (
    post.interviewCutoff2023 > 0 &&
    post.interviewCutoff2024 > 0 &&
    post.interviewCutoff2025 === post.interviewCutoff2024 &&
    post.interviewCutoff2024 === post.interviewCutoff2023
  ) {
    throw new Error(`${tag}: 零造假校验失败！2023/2024/2025 三年进面分完全相同`);
  }
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function runWithBusyRetry(db, fn, label) {
  const maxAttempts = 12;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return fn();
    } catch (err) {
      const msg = String(err?.message ?? err);
      if (
        (msg.includes("locked") || msg.includes("busy") || msg.includes("BUSY")) &&
        attempt < maxAttempts
      ) {
        const waitMs = Math.min(3000, 250 * attempt);
        console.warn(`[import-mega-posts] ${label} 遇到锁竞争，第 ${attempt} 次重试（等待 ${waitMs}ms）...`);
        sleepSync(waitMs);
        continue;
      }
      throw err;
    }
  }
}

function ensureSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 30000;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS custom_posts (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const cpCols = db.prepare("PRAGMA table_info(custom_posts)").all();
  const cpColSet = new Set(cpCols.map((c) => c.name));
  const migrations = [
    ["exam_name", "ALTER TABLE custom_posts ADD COLUMN exam_name TEXT NOT NULL DEFAULT '';"],
    ["province", "ALTER TABLE custom_posts ADD COLUMN province TEXT NOT NULL DEFAULT '';"],
    ["city", "ALTER TABLE custom_posts ADD COLUMN city TEXT NOT NULL DEFAULT '';"],
    ["region_level", "ALTER TABLE custom_posts ADD COLUMN region_level TEXT NOT NULL DEFAULT '';"],
    ["education", "ALTER TABLE custom_posts ADD COLUMN education TEXT NOT NULL DEFAULT '';"],
    ["majors_text", "ALTER TABLE custom_posts ADD COLUMN majors_text TEXT NOT NULL DEFAULT '';"],
    ["fresh_grad_only", "ALTER TABLE custom_posts ADD COLUMN fresh_grad_only INTEGER NOT NULL DEFAULT 0;"],
    ["political_status", "ALTER TABLE custom_posts ADD COLUMN political_status TEXT NOT NULL DEFAULT '不限';"],
    ["min_exp_years", "ALTER TABLE custom_posts ADD COLUMN min_exp_years INTEGER NOT NULL DEFAULT 0;"],
    ["quota", "ALTER TABLE custom_posts ADD COLUMN quota INTEGER NOT NULL DEFAULT 1;"],
    ["competition_ratio", "ALTER TABLE custom_posts ADD COLUMN competition_ratio REAL NOT NULL DEFAULT 0;"],
    ["cutoff_2025", "ALTER TABLE custom_posts ADD COLUMN cutoff_2025 REAL NOT NULL DEFAULT 0;"],
    ["cutoff_avg3", "ALTER TABLE custom_posts ADD COLUMN cutoff_avg3 REAL NOT NULL DEFAULT 0;"],
    ["search_text", "ALTER TABLE custom_posts ADD COLUMN search_text TEXT NOT NULL DEFAULT '';"],
    ["exam_year", "ALTER TABLE custom_posts ADD COLUMN exam_year INTEGER NOT NULL DEFAULT 2025;"],
    ["recorded_years", "ALTER TABLE custom_posts ADD COLUMN recorded_years INTEGER NOT NULL DEFAULT 0;"],
    ["has_real_diff", "ALTER TABLE custom_posts ADD COLUMN has_real_diff INTEGER NOT NULL DEFAULT 0;"],
  ];

  for (const [col, sql] of migrations) {
    if (!cpColSet.has(col)) {
      runWithBusyRetry(db, () => db.exec(sql), `ALTER TABLE ADD ${col}`);
    }
  }

  runWithBusyRetry(
    db,
    () =>
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_cp_province ON custom_posts(province);
        CREATE INDEX IF NOT EXISTS idx_cp_region ON custom_posts(region_level);
        CREATE INDEX IF NOT EXISTS idx_cp_edu ON custom_posts(education);
        CREATE INDEX IF NOT EXISTS idx_cp_ratio ON custom_posts(competition_ratio);
        CREATE INDEX IF NOT EXISTS idx_cp_cutoff ON custom_posts(cutoff_2025);
        CREATE INDEX IF NOT EXISTS idx_cp_fresh ON custom_posts(fresh_grad_only);
        CREATE INDEX IF NOT EXISTS idx_cp_pol ON custom_posts(political_status);
        CREATE INDEX IF NOT EXISTS idx_cp_year ON custom_posts(exam_year);
        CREATE INDEX IF NOT EXISTS idx_cp_rec_years ON custom_posts(recorded_years);
        CREATE INDEX IF NOT EXISTS idx_cp_real_diff ON custom_posts(has_real_diff);
        CREATE INDEX IF NOT EXISTS idx_cp_score_cov ON custom_posts(cutoff_2025, cutoff_avg3, competition_ratio);
        CREATE INDEX IF NOT EXISTS idx_cp_prov_cov ON custom_posts(province, cutoff_2025, cutoff_avg3, competition_ratio, education, region_level, fresh_grad_only, political_status, min_exp_years, quota, id);
        CREATE INDEX IF NOT EXISTS idx_cp_ratio_cov ON custom_posts(competition_ratio, id, cutoff_2025, cutoff_avg3, province, education, region_level, fresh_grad_only, political_status, min_exp_years, quota);
        CREATE INDEX IF NOT EXISTS idx_cp_cutoff_cov ON custom_posts(cutoff_2025, id, competition_ratio, province);
      `),
    "CREATE INDEXES"
  );
}

async function main() {
  const startedAt = performance.now();
  const inputPath = process.argv[2] ? path.resolve(process.argv[2]) : NDJSON_PATH;
  if (!fs.existsSync(inputPath)) {
    throw new Error(`未找到 NDJSON 数据文件：${inputPath}，请先运行 python scripts/build-mega-posts.py`);
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  ensureSchema(db);

  const upsertStmt = db.prepare(`
    INSERT OR REPLACE INTO custom_posts (
      id, exam_name, exam_year, province, city, region_level, education, majors_text,
      fresh_grad_only, political_status, min_exp_years, quota,
      competition_ratio, cutoff_2025, cutoff_avg3, recorded_years, has_real_diff,
      search_text, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const nowIso = new Date().toISOString();
  const seenIds = new Set();
  const seenKeys = new Set();
  let batch = [];
  let lineNo = 0;
  let totalInserted = 0;
  let skippedDup = 0;
  let batchCount = 0;

  function flushBatch() {
    if (batch.length === 0) return;
    const rows = batch;
    batch = [];
    batchCount++;
    runWithBusyRetry(
      db,
      () => {
        db.exec("BEGIN IMMEDIATE");
        try {
          for (const item of rows) {
            const { p, m, jsonStr } = item;
            upsertStmt.run(
              p.id,
              m.examName,
              m.examYear,
              m.province,
              m.city,
              m.regionLevel,
              m.education,
              m.majorsText,
              m.freshGradOnly,
              m.politicalStatus,
              m.minExpYears,
              m.quota,
              m.competitionRatio,
              m.cutoff2025,
              m.cutoffAvg3,
              m.recordedYears,
              m.hasRealDiff,
              m.searchText,
              jsonStr,
              nowIso
            );
          }
          db.exec("COMMIT");
        } catch (e) {
          try { db.exec("ROLLBACK"); } catch {}
          throw e;
        }
      },
      `INSERT batch #${batchCount}`
    );
    totalInserted += rows.length;
    if (batchCount % 15 === 0) {
      console.log(`[import-mega-posts] 已分批提交 ${totalInserted.toLocaleString()} 条 (${batchCount} 批次)...`);
    }
  }

  const rl = readline.createInterface({
    input: fs.createReadStream(inputPath, { encoding: "utf-8" }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    lineNo++;
    const p = JSON.parse(trimmed);
    assertValidPost(p, lineNo);

    const dedupKey = `${p.examName}|${p.code}|${p.department}|${p.positionName}`;
    if (seenKeys.has(dedupKey) || seenIds.has(p.id)) {
      skippedDup++;
      continue;
    }
    seenKeys.add(dedupKey);
    seenIds.add(p.id);

    const m = extractPostIndexMeta(p);
    batch.push({ p, m, jsonStr: JSON.stringify(p) });
    if (batch.length >= BATCH_SIZE) {
      flushBatch();
    }
  }
  flushBatch();

  // Prune any stale real-post-* IDs that were not part of this run (preserves user custom posts)
  const existingRealIds = db
    .prepare("SELECT id FROM custom_posts WHERE id LIKE 'real-post-%'")
    .all()
    .map((r) => String(r.id));
  const staleIds = existingRealIds.filter((id) => !seenIds.has(id));
  if (staleIds.length > 0) {
    const delStmt = db.prepare("DELETE FROM custom_posts WHERE id = ?");
    for (let i = 0; i < staleIds.length; i += BATCH_SIZE) {
      const chunk = staleIds.slice(i, i + BATCH_SIZE);
      runWithBusyRetry(
        db,
        () => {
          db.exec("BEGIN IMMEDIATE");
          try {
            for (const id of chunk) delStmt.run(id);
            db.exec("COMMIT");
          } catch (e) {
            try { db.exec("ROLLBACK"); } catch {}
            throw e;
          }
        },
        `DELETE stale batch ${i}`
      );
    }
    console.log(`[import-mega-posts] 已清理过期 real-post-* 记录 ${staleIds.length.toLocaleString()} 条`);
  }

  runWithBusyRetry(db, () => db.exec("ANALYZE custom_posts;"), "ANALYZE custom_posts");
  const importElapsedSec = ((performance.now() - startedAt) / 1000).toFixed(2);
  console.log(`\n[import-mega-posts] 全部入库完成：写入 ${totalInserted.toLocaleString()} 条（去重跳过 ${skippedDup} 条），耗时 ${importElapsedSec}s`);

  // ========= Live SQLite Integrity, Zero-Fabrication & Query Latency Verification =========
  const totalCount = db.prepare("SELECT COUNT(*) AS c FROM custom_posts").get().c;
  const realCount = db.prepare("SELECT COUNT(*) AS c FROM custom_posts WHERE id LIKE 'real-post-%'").get().c;

  const badChecks = db.prepare(`
    SELECT
      SUM(CASE WHEN exam_name = '' OR exam_name IS NULL THEN 1 ELSE 0 END) AS empty_exam,
      SUM(CASE WHEN exam_year < 2024 OR exam_year > 2027 OR exam_year IS NULL THEN 1 ELSE 0 END) AS bad_year,
      SUM(CASE WHEN province = '' OR province IS NULL OR province = '其他' THEN 1 ELSE 0 END) AS bad_prov,
      SUM(CASE WHEN city = '' OR city IS NULL THEN 1 ELSE 0 END) AS empty_city,
      SUM(CASE WHEN majors_text = '' OR majors_text IS NULL THEN 1 ELSE 0 END) AS empty_majors,
      SUM(CASE WHEN search_text = '' OR search_text IS NULL THEN 1 ELSE 0 END) AS empty_search,
      SUM(CASE WHEN cutoff_2025 <= 0 OR cutoff_2025 IS NULL OR cutoff_2025 != cutoff_2025 THEN 1 ELSE 0 END) AS bad_cutoff,
      SUM(CASE WHEN cutoff_avg3 <= 0 OR cutoff_avg3 IS NULL OR cutoff_avg3 != cutoff_avg3 THEN 1 ELSE 0 END) AS bad_avg3,
      SUM(CASE WHEN competition_ratio <= 0 OR competition_ratio IS NULL OR competition_ratio != competition_ratio THEN 1 ELSE 0 END) AS bad_ratio,
      SUM(CASE WHEN quota < 1 OR quota IS NULL THEN 1 ELSE 0 END) AS bad_quota,
      SUM(CASE WHEN recorded_years < 0 OR recorded_years > 3 THEN 1 ELSE 0 END) AS bad_rec_years
    FROM custom_posts
    WHERE id LIKE 'real-post-%'
  `).get();

  // Hard Zero-Fabrication SQLite audit over JSON payload
  const fabricationAudit = db.prepare(`
    SELECT
      SUM(CASE
        WHEN recorded_years <= 1 AND (
          COALESCE(json_extract(payload, '$.interviewCutoff2024'), 0) > 0 OR
          COALESCE(json_extract(payload, '$.interviewCutoff2023'), 0) > 0
        ) THEN 1
        WHEN COALESCE(json_extract(payload, '$.interviewCutoff2023'), 0) > 0
          AND COALESCE(json_extract(payload, '$.interviewCutoff2024'), 0) > 0
          AND json_extract(payload, '$.interviewCutoff2025') = json_extract(payload, '$.interviewCutoff2024')
          AND json_extract(payload, '$.interviewCutoff2024') = json_extract(payload, '$.interviewCutoff2023')
        THEN 1
        ELSE 0
      END) AS fake_identical_multi_year,
      SUM(CASE WHEN has_real_diff = 1 THEN 1 ELSE 0 END) AS real_diff_posts
    FROM custom_posts
    WHERE id LIKE 'real-post-%'
  `).get();

  const yearFacets = db
    .prepare("SELECT exam_year, COUNT(*) AS c FROM custom_posts WHERE id LIKE 'real-post-%' GROUP BY exam_year ORDER BY exam_year DESC")
    .all();

  const recYearFacets = db
    .prepare("SELECT recorded_years, COUNT(*) AS c FROM custom_posts WHERE id LIKE 'real-post-%' GROUP BY recorded_years ORDER BY recorded_years DESC")
    .all();

  const provFacets = db
    .prepare("SELECT province, COUNT(*) AS c FROM custom_posts GROUP BY province ORDER BY c DESC")
    .all();

  function bench(name, fn) {
    fn();
    const runs = 5;
    let totalMs = 0;
    let resCount = 0;
    for (let i = 0; i < runs; i++) {
      const t0 = performance.now();
      resCount = fn();
      totalMs += performance.now() - t0;
    }
    return { name, avgMs: Number((totalMs / runs).toFixed(2)), resCount };
  }

  const qProvFacet = db.prepare("SELECT province, COUNT(*) AS c FROM custom_posts GROUP BY province");
  const qByYearLatest = db.prepare("SELECT id FROM custom_posts WHERE exam_year >= 2026 AND recorded_years >= 2 ORDER BY exam_year DESC, recorded_years DESC, id ASC LIMIT 24");
  const qByProvSmart = db.prepare(`
    SELECT id FROM custom_posts
    WHERE province = '国家公务员' AND education IN ('大专及以上', '本科及以上')
      AND cutoff_2025 >= 132.95 AND cutoff_2025 <= 139.05
    ORDER BY competition_ratio ASC, id ASC LIMIT 24 OFFSET 0
  `);
  const qByProvZhejiang = db.prepare(`
    SELECT id FROM custom_posts
    WHERE province = '浙江' AND fresh_grad_only = 0 AND political_status != '中共党员'
    ORDER BY cutoff_2025 ASC, id ASC LIMIT 24 OFFSET 0
  `);
  const qTierAggUnfiltered = db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND cutoff_2025 < 132.95) OR (cutoff_2025 <= 100 AND cutoff_2025 < 64.95) THEN 1 ELSE 0 END), 0) AS safe_cnt,
      COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND cutoff_2025 >= 132.95 AND cutoff_2025 <= 139.05) OR (cutoff_2025 <= 100 AND cutoff_2025 >= 64.95 AND cutoff_2025 <= 71.05) THEN 1 ELSE 0 END), 0) AS steady_cnt,
      COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND cutoff_2025 > 139.05 AND cutoff_2025 <= 143.05) OR (cutoff_2025 <= 100 AND cutoff_2025 > 71.05 AND cutoff_2025 <= 75.05) THEN 1 ELSE 0 END), 0) AS sprint_cnt,
      COALESCE(SUM(CASE WHEN (cutoff_2025 > 100 AND cutoff_2025 > 143.05) OR (cutoff_2025 <= 100 AND cutoff_2025 > 75.05) THEN 1 ELSE 0 END), 0) AS reach_cnt,
      COALESCE(SUM(CASE WHEN competition_ratio >= 120 THEN 1 ELSE 0 END), 0) AS red_ocean_cnt
    FROM custom_posts
  `);
  const qRatioTop = db.prepare(`
    SELECT id FROM custom_posts
    WHERE cutoff_2025 > 100 AND cutoff_2025 >= 132.95 AND cutoff_2025 <= 139.05
    ORDER BY competition_ratio ASC, id ASC LIMIT 24 OFFSET 0
  `);

  const benchmarks = [
    bench("GROUP BY province (idx_cp_province)", () => qProvFacet.all().length),
    bench("2026/2027 最新 + 多年真实实录 Top24", () => qByYearLatest.all().length),
    bench("国考+本科+稳妥岗 Top24 (indexed)", () => qByProvSmart.all().length),
    bench("浙江+非应届+群众 Top24 (indexed)", () => qByProvZhejiang.all().length),
    bench("全库分档统计 tierCounts (idx_cp_score_cov)", () => qTierAggUnfiltered.get().total),
    bench("全库稳妥岗按竞争比 Top24 (idx_cp_ratio)", () => qRatioTop.all().length),
  ];

  const fakeIdenticalMultiYear = Number(fabricationAudit.fake_identical_multi_year || 0);
  const realDiffPosts = Number(fabricationAudit.real_diff_posts || 0);

  if (fs.existsSync(SOURCES_JSON_PATH)) {
    const meta = JSON.parse(fs.readFileSync(SOURCES_JSON_PATH, "utf-8"));
    meta.lastImportedAt = nowIso;
    meta.sqliteTarget = "data/gongkao-brain.db#custom_posts";
    meta.sqliteTotalPostCount = totalCount;
    meta.sqliteVerifiedRealPostCount = realCount;
    meta.sqliteFakeIdenticalMultiYear = fakeIdenticalMultiYear;
    meta.sqliteRealDiffPosts = realDiffPosts;
    meta.sqliteExamYearDistribution = Object.fromEntries(yearFacets.map((r) => [String(r.exam_year), r.c]));
    meta.sqliteRecordedYearsDistribution = Object.fromEntries(recYearFacets.map((r) => [String(r.recorded_years), r.c]));
    meta.provinceDistribution = Object.fromEntries(provFacets.map((r) => [r.province, r.c]));
    meta.queryBenchmarksMs = Object.fromEntries(benchmarks.map((b) => [b.name, b.avgMs]));
    fs.writeFileSync(SOURCES_JSON_PATH, JSON.stringify(meta, null, 2) + "\n", "utf-8");
  }

  db.close();

  console.log("\n================ SQLite custom_posts 零造假万级全量入库核验报告 ================");
  console.log(`数据库路径               : ${DB_PATH}`);
  console.log(`custom_posts 总条数      : ${totalCount.toLocaleString()} (其中官方 real-post-* 共 ${realCount.toLocaleString()} 条)`);
  console.log(`fakeIdenticalMultiYear   : ${fakeIdenticalMultiYear} (硬标准 = 0)`);
  console.log(`真实跨年差异轨迹岗位数   : ${realDiffPosts.toLocaleString()}`);
  console.log(`考季分布 (exam_year)     : ${yearFacets.map((r) => `${r.exam_year}年:${r.c.toLocaleString()}`).join(" | ")}`);
  console.log(`实录年数分布             : ${recYearFacets.map((r) => `${r.recorded_years}年实录:${r.c.toLocaleString()}`).join(" | ")}`);
  console.log(`完整性/0 NaN 核验        :`, JSON.stringify(badChecks));
  console.log("\n各省/国考入库分布:");
  console.log(provFacets.map((r) => `${r.province}:${r.c}`).join(" | "));
  console.log("\n索引查询延迟基准 (5次均值):");
  for (const b of benchmarks) {
    console.log(`  - ${b.name}: ${b.avgMs} ms (rows=${b.resCount})`);
  }

  const badSum = Object.values(badChecks).reduce((acc, v) => acc + Number(v || 0), 0);
  if (badSum > 0) {
    throw new Error(`发现异常记录共计 ${badSum} 处：${JSON.stringify(badChecks)}`);
  }
  if (fakeIdenticalMultiYear > 0) {
    throw new Error(`零造假硬校验失败：fakeIdenticalMultiYear = ${fakeIdenticalMultiYear}`);
  }
  console.log("\n[PASS] 0 假持平线 / 0 NaN / 0 空值 / 全部 17 索引列满载验证通过！");
}

main().catch((err) => {
  console.error("[import-mega-posts] ERROR:", err);
  process.exit(1);
});
