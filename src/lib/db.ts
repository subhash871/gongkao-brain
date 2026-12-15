import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AttemptRecord,
  CompleteExamPaper,
  DrillRecord,
  FsrsCardItem,
  PostItem,
  ShenlunCase,
  ShenlunGradeResult,
  UserProfile,
  XingceQuestion,
} from "@/types/domain";

const DEFAULT_DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.GONGKAO_DB_PATH?.trim()
  ? path.resolve(process.env.GONGKAO_DB_PATH.trim())
  : path.join(DEFAULT_DATA_DIR, "gongkao-brain.db");
const DATA_DIR = path.dirname(DB_PATH);

export function getDbPath(): string {
  return DB_PATH;
}

export function resetDbConnection(): void {
  const existing = globalForDb.__gongkaoBrainDb;
  if (existing) {
    try {
      existing.close();
    } catch {
      // ignore close errors
    }
    globalForDb.__gongkaoBrainDb = undefined;
  }
}

const globalForDb = globalThis as unknown as { __gongkaoBrainDb?: DatabaseSync };

export const DEFAULT_PROFILE: UserProfile = {
  nickname: "",
  onboardingCompleted: false,
  examCategory: "shengkao",
  examProvince: "联考",
  targetExamName: "2027年多省联考 · 公务员笔试",
  examDate: "2027-03-20",
  dailyHours: 3.5,
  targetScore: 76.0,
  targetPostId: undefined,
  targetPostName: undefined,
  theme: "paper",
  pacingPlan: [
    { module: "zhengzhi", order: 1, minutes: 12, questionCount: 20, skipThresholdSec: 45 },
    { module: "yanyu", order: 2, minutes: 28, questionCount: 30, skipThresholdSec: 65 },
    { module: "ziliao", order: 3, minutes: 24, questionCount: 20, skipThresholdSec: 85 },
    { module: "panduan", order: 4, minutes: 34, questionCount: 35, skipThresholdSec: 70 },
    { module: "changshi", order: 5, minutes: 8, questionCount: 15, skipThresholdSec: 35 },
    { module: "shuliang", order: 6, minutes: 14, questionCount: 15, skipThresholdSec: 60 },
  ],
  aiConfig: {
    baseUrl: "https://api.openai.com/v1",
    apiKey: "",
    model: "gpt-4o-mini",
    enabled: false,
  },
};

function toPlain<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export function getDb(): DatabaseSync {
  if (globalForDb.__gongkaoBrainDb) return globalForDb.__gongkaoBrainDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS kv_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL,
      module TEXT NOT NULL,
      sub_type TEXT NOT NULL,
      selected TEXT NOT NULL,
      first_selected TEXT,
      flip_count INTEGER NOT NULL DEFAULT 0,
      flip_outcome TEXT NOT NULL DEFAULT 'none',
      is_correct INTEGER NOT NULL DEFAULT 0,
      is_skipped INTEGER NOT NULL DEFAULT 0,
      confidence TEXT NOT NULL,
      time_spent_sec REAL NOT NULL,
      standard_time_sec REAL NOT NULL,
      root_cause TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fsrs_cards (
      question_id TEXT PRIMARY KEY,
      state INTEGER NOT NULL DEFAULT 0,
      due TEXT NOT NULL,
      stability REAL NOT NULL DEFAULT 0,
      difficulty REAL NOT NULL DEFAULT 0,
      elapsed_days INTEGER NOT NULL DEFAULT 0,
      scheduled_days INTEGER NOT NULL DEFAULT 0,
      reps INTEGER NOT NULL DEFAULT 0,
      lapses INTEGER NOT NULL DEFAULT 0,
      learning_steps INTEGER NOT NULL DEFAULT 0,
      last_review TEXT,
      root_cause TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_questions (
      id TEXT PRIMARY KEY,
      module TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shenlun_submissions (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      draft TEXT NOT NULL,
      grade_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS drill_records (
      id TEXT PRIMARY KEY,
      drill_type TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      avg_ms REAL NOT NULL,
      max_combo INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saved_materials (
      id TEXT PRIMARY KEY,
      topic TEXT NOT NULL,
      quote TEXT NOT NULL,
      usage TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_posts (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_shenlun_cases (
      id TEXT PRIMARY KEY,
      question_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS complete_papers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      province TEXT NOT NULL,
      exam_year INTEGER NOT NULL,
      exam_type TEXT NOT NULL DEFAULT '',
      expected_questions INTEGER NOT NULL DEFAULT 0,
      actual_questions INTEGER NOT NULL DEFAULT 0,
      is_complete INTEGER NOT NULL DEFAULT 0,
      has_images INTEGER NOT NULL DEFAULT 0,
      duration_minutes INTEGER NOT NULL DEFAULT 120,
      source TEXT NOT NULL DEFAULT '',
      modules_json TEXT NOT NULL DEFAULT '{}',
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migration for existing databases created before learning_steps column existed
  const fsrsCols = db.prepare("PRAGMA table_info(fsrs_cards)").all() as { name: string }[];
  if (!fsrsCols.some((c) => c.name === "learning_steps")) {
    db.exec("ALTER TABLE fsrs_cards ADD COLUMN learning_steps INTEGER NOT NULL DEFAULT 0;");
  }

  // Safe migration for indexed mega-scale question bank columns on custom_questions
  const cqCols = db.prepare("PRAGMA table_info(custom_questions)").all() as { name: string }[];
  const cqColSet = new Set(cqCols.map((c) => c.name));
  if (!cqColSet.has("sub_type")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN sub_type TEXT NOT NULL DEFAULT '';");
  }
  if (!cqColSet.has("province")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN province TEXT NOT NULL DEFAULT '';");
  }
  if (!cqColSet.has("exam_year")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN exam_year INTEGER NOT NULL DEFAULT 0;");
  }
  if (!cqColSet.has("paper_name")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN paper_name TEXT NOT NULL DEFAULT '';");
  }
  if (!cqColSet.has("source")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN source TEXT NOT NULL DEFAULT '';");
  }
  if (!cqColSet.has("is_mock")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN is_mock INTEGER NOT NULL DEFAULT 0;");
  }
  if (!cqColSet.has("search_text")) {
    db.exec("ALTER TABLE custom_questions ADD COLUMN search_text TEXT NOT NULL DEFAULT '';");
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cq_module ON custom_questions(module);
    CREATE INDEX IF NOT EXISTS idx_cq_province ON custom_questions(province);
    CREATE INDEX IF NOT EXISTS idx_cq_year ON custom_questions(exam_year);
    CREATE INDEX IF NOT EXISTS idx_cq_paper ON custom_questions(paper_name);
    CREATE INDEX IF NOT EXISTS idx_cq_subtype ON custom_questions(sub_type);
    CREATE INDEX IF NOT EXISTS idx_cq_mock ON custom_questions(is_mock);
  `);

  // Safe migration for indexed mega-scale post database columns on custom_posts
  const cpCols = db.prepare("PRAGMA table_info(custom_posts)").all() as { name: string }[];
  const cpColSet = new Set(cpCols.map((c) => c.name));
  if (!cpColSet.has("exam_name")) db.exec("ALTER TABLE custom_posts ADD COLUMN exam_name TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("province")) db.exec("ALTER TABLE custom_posts ADD COLUMN province TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("city")) db.exec("ALTER TABLE custom_posts ADD COLUMN city TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("region_level")) db.exec("ALTER TABLE custom_posts ADD COLUMN region_level TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("education")) db.exec("ALTER TABLE custom_posts ADD COLUMN education TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("majors_text")) db.exec("ALTER TABLE custom_posts ADD COLUMN majors_text TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("fresh_grad_only")) db.exec("ALTER TABLE custom_posts ADD COLUMN fresh_grad_only INTEGER NOT NULL DEFAULT 0;");
  if (!cpColSet.has("political_status")) db.exec("ALTER TABLE custom_posts ADD COLUMN political_status TEXT NOT NULL DEFAULT '不限';");
  if (!cpColSet.has("min_exp_years")) db.exec("ALTER TABLE custom_posts ADD COLUMN min_exp_years INTEGER NOT NULL DEFAULT 0;");
  if (!cpColSet.has("quota")) db.exec("ALTER TABLE custom_posts ADD COLUMN quota INTEGER NOT NULL DEFAULT 1;");
  if (!cpColSet.has("competition_ratio")) db.exec("ALTER TABLE custom_posts ADD COLUMN competition_ratio REAL NOT NULL DEFAULT 0;");
  if (!cpColSet.has("cutoff_2025")) db.exec("ALTER TABLE custom_posts ADD COLUMN cutoff_2025 REAL NOT NULL DEFAULT 0;");
  if (!cpColSet.has("cutoff_avg3")) db.exec("ALTER TABLE custom_posts ADD COLUMN cutoff_avg3 REAL NOT NULL DEFAULT 0;");
  if (!cpColSet.has("search_text")) db.exec("ALTER TABLE custom_posts ADD COLUMN search_text TEXT NOT NULL DEFAULT '';");
  if (!cpColSet.has("exam_year")) db.exec("ALTER TABLE custom_posts ADD COLUMN exam_year INTEGER NOT NULL DEFAULT 2025;");
  if (!cpColSet.has("recorded_years")) db.exec("ALTER TABLE custom_posts ADD COLUMN recorded_years INTEGER NOT NULL DEFAULT 0;");
  if (!cpColSet.has("has_real_diff")) db.exec("ALTER TABLE custom_posts ADD COLUMN has_real_diff INTEGER NOT NULL DEFAULT 0;");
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
    CREATE INDEX IF NOT EXISTS idx_comp_papers_year ON complete_papers(exam_year DESC, is_complete DESC, actual_questions DESC);
    CREATE INDEX IF NOT EXISTS idx_comp_papers_prov ON complete_papers(province);
  `);

  // Production release: NEVER inject fake demo attempts or mock FSRS cards!
  globalForDb.__gongkaoBrainDb = db;
  return db;
}

export function runInTransaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback error if transaction already aborted
    }
    throw err;
  }
}

export function getUserProfile(): UserProfile {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM kv_settings WHERE key = 'user_profile'")
    .get() as { value: string } | undefined;
  if (!row) return toPlain(DEFAULT_PROFILE);
  try {
    const parsed = JSON.parse(row.value) as Partial<UserProfile>;
    return toPlain({
      ...DEFAULT_PROFILE,
      ...parsed,
      aiConfig: {
        ...DEFAULT_PROFILE.aiConfig,
        ...(parsed.aiConfig ?? {}),
      },
      pacingPlan:
        parsed.pacingPlan && parsed.pacingPlan.length === 6
          ? parsed.pacingPlan
          : DEFAULT_PROFILE.pacingPlan,
    });
  } catch {
    return toPlain(DEFAULT_PROFILE);
  }
}

export function saveUserProfile(patch: Partial<UserProfile>): UserProfile {
  const db = getDb();
  const current = getUserProfile();
  const merged: UserProfile = {
    ...current,
    ...patch,
    aiConfig: {
      ...current.aiConfig,
      ...(patch.aiConfig ?? {}),
    },
    pacingPlan: patch.pacingPlan ?? current.pacingPlan,
  };
  db.prepare(
    "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('user_profile', ?)"
  ).run(JSON.stringify(merged));
  return toPlain(merged);
}

function mapAttemptRow(r: Record<string, unknown>): AttemptRecord {
  return toPlain({
    id: String(r.id),
    questionId: String(r.question_id),
    module: r.module as AttemptRecord["module"],
    subType: String(r.sub_type),
    selected: r.selected as AttemptRecord["selected"],
    firstSelected: (r.first_selected as AttemptRecord["firstSelected"]) || undefined,
    flipCount: Number(r.flip_count),
    flipOutcome: r.flip_outcome as AttemptRecord["flipOutcome"],
    isCorrect: Boolean(r.is_correct),
    isSkipped: Boolean(r.is_skipped),
    confidence: r.confidence as AttemptRecord["confidence"],
    timeSpentSec: Number(r.time_spent_sec),
    standardTimeSec: Number(r.standard_time_sec),
    rootCause: (r.root_cause as AttemptRecord["rootCause"]) || undefined,
    createdAt: String(r.created_at),
  });
}

export function listAttempts(limit = 500): AttemptRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM attempts ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Record<string, unknown>[];
  return rows.map(mapAttemptRow);
}

export function listAllAttempts(): AttemptRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM attempts ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map(mapAttemptRow);
}

export function insertAttempt(a: AttemptRecord): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO attempts (
      id, question_id, module, sub_type, selected, first_selected,
      flip_count, flip_outcome, is_correct, is_skipped, confidence,
      time_spent_sec, standard_time_sec, root_cause, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    a.id,
    a.questionId,
    a.module,
    a.subType,
    a.selected,
    a.firstSelected ?? null,
    a.flipCount,
    a.flipOutcome,
    a.isCorrect ? 1 : 0,
    a.isSkipped ? 1 : 0,
    a.confidence,
    a.timeSpentSec,
    a.standardTimeSec,
    a.rootCause ?? null,
    a.createdAt
  );
}

export function updateAttemptRootCause(id: string, rootCause: string): void {
  const db = getDb();
  db.prepare("UPDATE attempts SET root_cause = ? WHERE id = ?").run(rootCause, id);
}

export function listFsrsCards(): FsrsCardItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM fsrs_cards ORDER BY due ASC")
    .all() as Record<string, unknown>[];
  return rows.map((r) =>
    toPlain({
      questionId: String(r.question_id),
      state: Number(r.state),
      due: String(r.due),
      stability: Number(r.stability),
      difficulty: Number(r.difficulty),
      elapsedDays: Number(r.elapsed_days),
      scheduledDays: Number(r.scheduled_days),
      reps: Number(r.reps),
      lapses: Number(r.lapses),
      learningSteps: Number(r.learning_steps ?? 0),
      lastReview: r.last_review ? String(r.last_review) : undefined,
      rootCause: (r.root_cause as FsrsCardItem["rootCause"]) || undefined,
      updatedAt: String(r.updated_at),
    })
  );
}

export function getFsrsCard(questionId: string): FsrsCardItem | null {
  const db = getDb();
  const r = db
    .prepare("SELECT * FROM fsrs_cards WHERE question_id = ?")
    .get(questionId) as Record<string, unknown> | undefined;
  if (!r) return null;
  return toPlain({
    questionId: String(r.question_id),
    state: Number(r.state),
    due: String(r.due),
    stability: Number(r.stability),
    difficulty: Number(r.difficulty),
    elapsedDays: Number(r.elapsed_days),
    scheduledDays: Number(r.scheduled_days),
    reps: Number(r.reps),
    lapses: Number(r.lapses),
    learningSteps: Number(r.learning_steps ?? 0),
    lastReview: r.last_review ? String(r.last_review) : undefined,
    rootCause: (r.root_cause as FsrsCardItem["rootCause"]) || undefined,
    updatedAt: String(r.updated_at),
  });
}

export function upsertFsrsCard(card: FsrsCardItem): void {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO fsrs_cards (
      question_id, state, due, stability, difficulty, elapsed_days,
      scheduled_days, reps, lapses, learning_steps, last_review, root_cause, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    card.questionId,
    card.state,
    card.due,
    card.stability,
    card.difficulty,
    card.elapsedDays,
    card.scheduledDays,
    card.reps,
    card.lapses,
    card.learningSteps ?? 0,
    card.lastReview ?? null,
    card.rootCause ?? null,
    card.updatedAt
  );
}

export function listCustomQuestions(limit?: number): XingceQuestion[] {
  const db = getDb();
  const rows = (
    typeof limit === "number" && limit > 0
      ? db
          .prepare("SELECT payload FROM custom_questions ORDER BY exam_year DESC, created_at DESC LIMIT ?")
          .all(limit)
      : db
          .prepare("SELECT payload FROM custom_questions ORDER BY exam_year DESC, created_at DESC")
          .all()
  ) as { payload: string }[];
  return rows.map((r) => toPlain(JSON.parse(r.payload) as XingceQuestion));
}

export function getCustomQuestionById(id: string): XingceQuestion | null {
  const db = getDb();
  const row = db
    .prepare("SELECT payload FROM custom_questions WHERE id = ?")
    .get(id) as { payload: string } | undefined;
  return row ? toPlain(JSON.parse(row.payload) as XingceQuestion) : null;
}

export function countCustomQuestions(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as c FROM custom_questions")
    .get() as { c: number } | undefined;
  return Number(row?.c ?? 0);
}

export function extractQuestionMeta(q: XingceQuestion): {
  subType: string;
  province: string;
  examYear: number;
  paperName: string;
  source: string;
  isMock: number;
  searchText: string;
} {
  const src = String(q.source ?? "");
  const yearMatch = src.match(/(20[0-2]\d)/);
  const examYear = yearMatch ? Number(yearMatch[1]) : 0;

  let province = "综合/其他";
  const provList = [
    "国考", "国家公务员", "北京", "上海", "天津", "重庆",
    "江苏", "浙江", "广东", "深圳", "山东", "河南", "四川",
    "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
    "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州",
    "广西", "海南", "内蒙古", "新疆", "宁夏", "青海", "西藏", "联考", "选调",
  ];
  for (const p of provList) {
    if (src.includes(p)) {
      province = p === "国家公务员" ? "国考" : p;
      break;
    }
  }

  const isMock = /模拟|预测|模考|冲刺卷|密卷/.test(src) ? 1 : 0;
  const paperName = src.split("·")[0]?.trim().slice(0, 80) || src.slice(0, 80);
  const searchText = [
    q.subType,
    q.source,
    q.stem,
    q.analysis?.trigger5s ?? "",
    ...(q.analysis?.triggerKeywords ?? []),
  ]
    .join(" ")
    .toLowerCase()
    .slice(0, 600);

  return {
    subType: String(q.subType ?? "").slice(0, 60),
    province,
    examYear,
    paperName,
    source: src.slice(0, 120),
    isMock,
    searchText,
  };
}

export function insertCustomQuestions(questions: XingceQuestion[]): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO custom_questions (
      id, module, sub_type, province, exam_year, paper_name, source, is_mock, search_text, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  runInTransaction(() => {
    for (const q of questions) {
      const m = extractQuestionMeta(q);
      stmt.run(
        q.id,
        q.module,
        m.subType,
        m.province,
        m.examYear,
        m.paperName,
        m.source,
        m.isMock,
        m.searchText,
        JSON.stringify({ ...q, isCustom: true }),
        now
      );
    }
  });
  return questions.length;
}

export function saveShenlunSubmission(
  id: string,
  caseId: string,
  draft: string,
  grade: ShenlunGradeResult
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO shenlun_submissions (id, case_id, draft, grade_json, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(id, caseId, draft, JSON.stringify(grade), grade.createdAt);
}

export function listShenlunSubmissions(caseId?: string): {
  id: string;
  caseId: string;
  draft: string;
  grade: ShenlunGradeResult;
  createdAt: string;
}[] {
  const db = getDb();
  const rows = (
    caseId
      ? db
          .prepare(
            "SELECT * FROM shenlun_submissions WHERE case_id = ? ORDER BY created_at DESC LIMIT 20"
          )
          .all(caseId)
      : db
          .prepare("SELECT * FROM shenlun_submissions ORDER BY created_at DESC LIMIT 20")
          .all()
  ) as Record<string, unknown>[];
  return rows.map((r) =>
    toPlain({
      id: String(r.id),
      caseId: String(r.case_id),
      draft: String(r.draft),
      grade: JSON.parse(String(r.grade_json)) as ShenlunGradeResult,
      createdAt: String(r.created_at),
    })
  );
}

export function insertDrillRecord(rec: DrillRecord): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO drill_records (id, drill_type, score, total, avg_ms, max_combo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(rec.id, rec.drillType, rec.score, rec.total, rec.avgMs, rec.maxCombo, rec.createdAt);
}

export function listDrillRecords(limit = 50): DrillRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM drill_records ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Record<string, unknown>[];
  return rows.map((r) =>
    toPlain({
      id: String(r.id),
      drillType: r.drill_type as DrillRecord["drillType"],
      score: Number(r.score),
      total: Number(r.total),
      avgMs: Number(r.avg_ms),
      maxCombo: Number(r.max_combo),
      createdAt: String(r.created_at),
    })
  );
}

export function saveMaterialQuote(id: string, topic: string, quote: string, usage: string): void {
  const db = getDb();
  db.prepare(
    "INSERT OR REPLACE INTO saved_materials (id, topic, quote, usage, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(id, topic, quote, usage, new Date().toISOString());
}

export function listSavedMaterials(): {
  id: string;
  topic: string;
  quote: string;
  usage: string;
  createdAt: string;
}[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM saved_materials ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map((r) =>
    toPlain({
      id: String(r.id),
      topic: String(r.topic),
      quote: String(r.quote),
      usage: String(r.usage),
      createdAt: String(r.created_at),
    })
  );
}

export function extractPostIndexMeta(p: PostItem) {
  const hay = `${p.examName} ${p.city} ${p.department}`;
  let province = "其他";
  const provList = [
    "国家公务员", "国考", "北京", "上海", "天津", "重庆",
    "江苏", "浙江", "广东", "深圳", "山东", "河南", "四川",
    "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
    "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州",
    "广西", "海南", "内蒙古", "新疆", "宁夏", "青海", "西藏",
  ];
  for (const name of provList) {
    if (hay.includes(name)) {
      province = name === "国考" ? "国家公务员" : name === "深圳" ? "广东" : name;
      break;
    }
  }
  const yearMatch = String(p.examName ?? "").match(/(20[2-3]\d)/);
  const examYear = p.examYear ?? (yearMatch ? Number(yearMatch[1]) : 2025);
  const rc = p.realCutoffs;
  const realVals = [rc?.y2024, rc?.y2025, rc?.y2026].filter(
    (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
  );
  const latestCutoff =
    (typeof rc?.y2026 === "number" && rc.y2026 > 0 ? rc.y2026 : null) ??
    (typeof p.interviewCutoff2026 === "number" && p.interviewCutoff2026 > 0 ? p.interviewCutoff2026 : null) ??
    (typeof rc?.y2025 === "number" && rc.y2025 > 0 ? rc.y2025 : null) ??
    (Number(p.interviewCutoff2025) || 0);
  const avg3 =
    realVals.length > 0
      ? Number((realVals.reduce((a, b) => a + b, 0) / realVals.length).toFixed(1))
      : latestCutoff;
  const recordedYears = rc ? rc.recordedYears : realVals.length;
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
    examName: String(p.examName ?? "").slice(0, 80),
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

export function countCustomPosts(): number {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as c FROM custom_posts").get() as { c: number } | undefined;
  return Number(row?.c ?? 0);
}

export function getDataHubCounts(): {
  customQuestions: number;
  completePapers: number;
  fullCompletePapers: number;
  customShenlunCases: number;
  customPosts: number;
  attempts: number;
} {
  const db = getDb();
  const q = Number((db.prepare("SELECT COUNT(*) as c FROM custom_questions").get() as { c: number } | undefined)?.c ?? 0);
  const cp = Number((db.prepare("SELECT COUNT(*) as c FROM complete_papers").get() as { c: number } | undefined)?.c ?? 0);
  const fcp = Number((db.prepare("SELECT COUNT(*) as c FROM complete_papers WHERE is_complete = 1").get() as { c: number } | undefined)?.c ?? 0);
  const sl = Number((db.prepare("SELECT COUNT(*) as c FROM custom_shenlun_cases").get() as { c: number } | undefined)?.c ?? 0);
  const po = Number((db.prepare("SELECT COUNT(*) as c FROM custom_posts").get() as { c: number } | undefined)?.c ?? 0);
  const at = Number((db.prepare("SELECT COUNT(*) as c FROM attempts").get() as { c: number } | undefined)?.c ?? 0);
  return {
    customQuestions: q,
    completePapers: cp,
    fullCompletePapers: fcp,
    customShenlunCases: sl,
    customPosts: po,
    attempts: at,
  };
}

export function listCustomPosts(limit?: number): PostItem[] {
  const db = getDb();
  const rows = (
    typeof limit === "number" && limit > 0
      ? db.prepare("SELECT payload FROM custom_posts ORDER BY cutoff_2025 DESC LIMIT ?").all(limit)
      : db.prepare("SELECT payload FROM custom_posts ORDER BY created_at DESC").all()
  ) as { payload: string }[];
  return rows.map((r) => toPlain(JSON.parse(r.payload) as PostItem));
}

export function insertCustomPosts(posts: PostItem[]): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO custom_posts (
      id, exam_name, exam_year, province, city, region_level, education, majors_text,
      fresh_grad_only, political_status, min_exp_years, quota,
      competition_ratio, cutoff_2025, cutoff_avg3, recorded_years, has_real_diff, search_text, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  runInTransaction(() => {
    for (const p of posts) {
      const m = extractPostIndexMeta(p);
      stmt.run(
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
        JSON.stringify(p),
        now
      );
    }
  });
  return posts.length;
}

export function listCustomShenlunCases(): ShenlunCase[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT payload FROM custom_shenlun_cases ORDER BY created_at DESC")
    .all() as { payload: string }[];
  return rows.map((r) => toPlain(JSON.parse(r.payload) as ShenlunCase));
}

export function insertCustomShenlunCases(cases: ShenlunCase[]): number {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT OR REPLACE INTO custom_shenlun_cases (id, question_type, payload, created_at) VALUES (?, ?, ?, ?)"
  );
  const now = new Date().toISOString();
  for (const c of cases) {
    stmt.run(c.id, c.questionType, JSON.stringify(c), now);
  }
  return cases.length;
}

export function listCompletePaperSummaries(): Omit<CompleteExamPaper, "questions">[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT id, name, province, exam_year, exam_type, expected_questions,
             actual_questions, is_complete, has_images, duration_minutes, source, modules_json
      FROM complete_papers
      ORDER BY is_complete DESC, exam_year DESC, actual_questions DESC
    `)
    .all() as Record<string, unknown>[];
  return rows.map((r) =>
    toPlain({
      id: String(r.id),
      name: String(r.name),
      province: String(r.province),
      examYear: Number(r.exam_year),
      examType: String(r.exam_type),
      expectedQuestions: Number(r.expected_questions),
      actualQuestions: Number(r.actual_questions),
      isComplete: Boolean(r.is_complete),
      hasImages: Boolean(r.has_images),
      durationMinutes: Number(r.duration_minutes),
      source: String(r.source),
      modules: JSON.parse(String(r.modules_json || "{}")) as CompleteExamPaper["modules"],
    })
  );
}

export function getCompletePaperById(id: string): CompleteExamPaper | null {
  const db = getDb();
  const row = db
    .prepare("SELECT payload FROM complete_papers WHERE id = ?")
    .get(id) as { payload: string } | undefined;
  return row ? toPlain(JSON.parse(row.payload) as CompleteExamPaper) : null;
}

export function upsertCompletePapers(papers: CompleteExamPaper[]): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO complete_papers (
      id, name, province, exam_year, exam_type, expected_questions,
      actual_questions, is_complete, has_images, duration_minutes, source, modules_json, payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  runInTransaction(() => {
    for (const p of papers) {
      stmt.run(
        p.id,
        p.name,
        p.province,
        p.examYear,
        p.examType,
        p.expectedQuestions,
        p.actualQuestions,
        p.isComplete ? 1 : 0,
        p.hasImages ? 1 : 0,
        p.durationMinutes,
        p.source,
        JSON.stringify(p.modules),
        JSON.stringify(p),
        now
      );
    }
  });
  return papers.length;
}

export function resetAllLearningData(resetProfile = false): void {
  const db = getDb();
  db.exec(`
    DELETE FROM attempts;
    DELETE FROM fsrs_cards;
    DELETE FROM shenlun_submissions;
    DELETE FROM drill_records;
    DELETE FROM saved_materials;
  `);
  if (resetProfile) {
    db.prepare("DELETE FROM kv_settings WHERE key IN ('user_profile', 'seeded_v1')").run();
  }
}
