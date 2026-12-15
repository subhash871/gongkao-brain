#!/usr/bin/env node
/**
 * 考公智脑 · 近三年真实国考/省考职位表与进面分数线幂等导入脚本
 *
 * 读取清洗后的真实职位数据：data/open-bank/real-posts.json
 * 同步更新来源元数据：data/open-bank/post-sources.json
 * 使用 Node 内置 node:sqlite 幂等写入：data/gongkao-brain.db -> custom_posts 表
 *   - 仅管理 id 以 "real-post-" 开头的真实招考记录，绝不影响内置 post-01..24 或用户手动导入岗位。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const DATA_DIR = path.join(ROOT_DIR, "data");
const OPEN_BANK_DIR = path.join(DATA_DIR, "open-bank");
const POSTS_JSON_PATH = path.join(OPEN_BANK_DIR, "real-posts.json");
const SOURCES_JSON_PATH = path.join(OPEN_BANK_DIR, "post-sources.json");
const DB_PATH = path.join(DATA_DIR, "gongkao-brain.db");

const VALID_REGION_LEVELS = new Set(["中央/部委", "省直", "市直", "基层/县乡"]);
const VALID_EDUCATIONS = new Set(["本科及以上", "硕士及以上", "大专及以上"]);
const VALID_POLITICAL = new Set(["不限", "中共党员"]);

function assertValidPost(post, idx) {
  const tag = `第 ${idx + 1} 条 (${post?.id ?? "unknown"})`;
  if (!post || typeof post !== "object") {
    throw new Error(`${tag}: 不是合法对象`);
  }
  if (typeof post.id !== "string" || !post.id.startsWith("real-post-")) {
    throw new Error(`${tag}: id 必须以 "real-post-" 开头，避免与内置 post-01..24 冲突`);
  }
  for (const field of ["examName", "department", "positionName", "code", "city", "notes"]) {
    if (typeof post[field] !== "string" || post[field].trim().length === 0) {
      throw new Error(`${tag}: 字段 ${field} 不能为空`);
    }
  }
  if (!VALID_REGION_LEVELS.has(post.regionLevel)) {
    throw new Error(`${tag}: 非法 regionLevel = ${post.regionLevel}`);
  }
  if (!VALID_EDUCATIONS.has(post.education)) {
    throw new Error(`${tag}: 非法 education = ${post.education}`);
  }
  if (!VALID_POLITICAL.has(post.politicalStatus)) {
    throw new Error(`${tag}: 非法 politicalStatus = ${post.politicalStatus}`);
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
  const intFields = [
    ["quota", 1],
    ["minExpYears", 0],
    ["applicantCount2025", 1],
  ];
  for (const [field, minVal] of intFields) {
    const v = post[field];
    if (typeof v !== "number" || !Number.isInteger(v) || v < minVal) {
      throw new Error(`${tag}: 字段 ${field} 必须为 >= ${minVal} 的整数，实际=${v}`);
    }
  }
  for (const field of [
    "competitionRatio",
    "interviewCutoff2025",
    "interviewCutoff2024",
    "interviewCutoff2023",
  ]) {
    const v = post[field];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
      throw new Error(`${tag}: 数值字段 ${field} 非法（NaN/空/<=0），实际=${v}`);
    }
  }
}

function summarizePosts(posts) {
  const byRegionLevel = {};
  const byExam = {};
  const byEducation = {};
  const cities = new Set();
  const cutoffs = [];
  const ratios = [];

  for (const p of posts) {
    byRegionLevel[p.regionLevel] = (byRegionLevel[p.regionLevel] ?? 0) + 1;
    byExam[p.examName] = (byExam[p.examName] ?? 0) + 1;
    byEducation[p.education] = (byEducation[p.education] ?? 0) + 1;
    cities.add(p.city);
    cutoffs.push(p.interviewCutoff2025);
    ratios.push(p.competitionRatio);
  }

  cutoffs.sort((a, b) => a - b);
  ratios.sort((a, b) => a - b);
  const avgCutoff = Number(
    (cutoffs.reduce((sum, x) => sum + x, 0) / Math.max(1, cutoffs.length)).toFixed(1)
  );

  return {
    total: posts.length,
    uniqueCities: cities.size,
    byRegionLevel,
    byExam,
    byEducation,
    cutoffRange: {
      min: cutoffs[0] ?? 0,
      median: cutoffs[Math.floor(cutoffs.length / 2)] ?? 0,
      avg: avgCutoff,
      max: cutoffs[cutoffs.length - 1] ?? 0,
    },
    ratioRange: {
      min: ratios[0] ?? 0,
      median: ratios[Math.floor(ratios.length / 2)] ?? 0,
      max: ratios[ratios.length - 1] ?? 0,
    },
  };
}

function main() {
  if (!fs.existsSync(POSTS_JSON_PATH)) {
    throw new Error(`未找到清洗后的职位数据文件：${POSTS_JSON_PATH}`);
  }

  const rawText = fs.readFileSync(POSTS_JSON_PATH, "utf-8");
  const posts = JSON.parse(rawText);
  if (!Array.isArray(posts) || posts.length === 0) {
    throw new Error("real-posts.json 必须包含非空 PostItem[] 数组");
  }

  // Strict validation & duplicate ID check
  const seenIds = new Set();
  posts.forEach((post, idx) => {
    assertValidPost(post, idx);
    if (seenIds.has(post.id)) {
      throw new Error(`检测到重复职位 ID：${post.id}`);
    }
    seenIds.add(post.id);
  });

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS custom_posts (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const nowIso = new Date().toISOString();

  // Idempotent upsert inside a transaction (clean stale real-post-* rows while preserving user custom posts)
  db.exec("BEGIN IMMEDIATE");
  try {
    const existingRealRows = db
      .prepare("SELECT id FROM custom_posts WHERE id LIKE 'real-post-%'")
      .all();
    const deleteStmt = db.prepare("DELETE FROM custom_posts WHERE id = ?");
    let prunedCount = 0;
    for (const row of existingRealRows) {
      if (!seenIds.has(String(row.id))) {
        deleteStmt.run(String(row.id));
        prunedCount++;
      }
    }

    const upsertStmt = db.prepare(
      "INSERT OR REPLACE INTO custom_posts (id, payload, created_at) VALUES (?, ?, ?)"
    );
    for (const post of posts) {
      upsertStmt.run(post.id, JSON.stringify(post), nowIso);
    }

    db.exec("COMMIT");
    console.log(
      `[import-real-posts] 事务提交成功：写入/更新 ${posts.length} 条 real-post-* 记录（清理过期 ${prunedCount} 条）`
    );
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    throw err;
  }

  // Read-back verification from SQLite
  const allDbRows = db
    .prepare("SELECT id, payload FROM custom_posts ORDER BY id ASC")
    .all();
  const realDbRows = allDbRows.filter((r) => String(r.id).startsWith("real-post-"));
  const verifiedPosts = realDbRows.map((r, idx) => {
    const parsed = JSON.parse(String(r.payload));
    assertValidPost(parsed, idx);
    return parsed;
  });

  const stats = summarizePosts(verifiedPosts);

  // Sync post-sources.json metadata with verified SQLite import timestamp
  if (fs.existsSync(SOURCES_JSON_PATH)) {
    try {
      const meta = JSON.parse(fs.readFileSync(SOURCES_JSON_PATH, "utf-8"));
      meta.lastImportedAt = nowIso;
      meta.sqliteTarget = "data/gongkao-brain.db#custom_posts";
      meta.sqliteVerifiedRealPostCount = verifiedPosts.length;
      fs.writeFileSync(SOURCES_JSON_PATH, JSON.stringify(meta, null, 2) + "\n", "utf-8");
    } catch (e) {
      console.warn("[import-real-posts] 更新 post-sources.json 警告：", e.message);
    }
  }

  db.close();

  console.log("\n================ SQLite custom_posts 入库校验报告 ================");
  console.log(`数据库路径         : ${DB_PATH}`);
  console.log(`custom_posts 总条数: ${allDbRows.length}（其中 real-post-* 共 ${verifiedPosts.length} 条）`);
  console.log(`覆盖城市数         : ${stats.uniqueCities} 个地级及以上城市/自治州`);
  console.log(`地区层级分布       :`, JSON.stringify(stats.byRegionLevel));
  console.log(`学历层级分布       :`, JSON.stringify(stats.byEducation));
  console.log(`进面分范围(200分制): 最低 ${stats.cutoffRange.min} / 中位 ${stats.cutoffRange.median} / 均值 ${stats.cutoffRange.avg} / 最高 ${stats.cutoffRange.max}`);
  console.log(`竞争比范围         : 最低 ${stats.ratioRange.min}:1 / 中位 ${stats.ratioRange.median}:1 / 最高 ${stats.ratioRange.max}:1`);
  console.log(`招考批次分布       :`, JSON.stringify(stats.byExam));
  console.log("字段合法性校验     : PASS（0 NaN / 0 空值 / 100% 符合 PostItem 接口）");
}

main();
