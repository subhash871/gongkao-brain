"use client";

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

export interface SavedMaterialItem {
  id: string;
  topic: string;
  quote: string;
  usage: string;
  createdAt: string;
}

export interface ShenlunSubmissionRecord {
  id: string;
  caseId: string;
  draft: string;
  grade: ShenlunGradeResult;
  createdAt: string;
}

export const MOBILE_DEFAULT_PROFILE: UserProfile = {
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

const DB_NAME = "gongkao_brain_standalone_v1";
const DB_VERSION = 1;
const PACK_VERSION = "v1.1.0";

const STORE_NAMES = [
  "kv",
  "questions",
  "papers",
  "shenlun",
  "posts",
  "attempts",
  "fsrs_cards",
  "shenlun_submissions",
  "drill_records",
  "saved_materials",
] as const;

type StoreName = (typeof STORE_NAMES)[number];

export interface MobileMemoryState {
  ready: boolean;
  profile: UserProfile;
  questions: XingceQuestion[];
  papers: CompleteExamPaper[];
  shenlun: ShenlunCase[];
  posts: PostItem[];
  attempts: AttemptRecord[];
  fsrsCards: FsrsCardItem[];
  shenlunSubmissions: ShenlunSubmissionRecord[];
  drillRecords: DrillRecord[];
  savedMaterials: SavedMaterialItem[];
}

let dbPromise: Promise<IDBDatabase> | null = null;
let initPromise: Promise<MobileMemoryState> | null = null;

const mem: MobileMemoryState = {
  ready: false,
  profile: structuredClone(MOBILE_DEFAULT_PROFILE),
  questions: [],
  papers: [],
  shenlun: [],
  posts: [],
  attempts: [],
  fsrsCards: [],
  shenlunSubmissions: [],
  drillRecords: [],
  savedMaterials: [],
};

function openIdb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv", { keyPath: "key" });
      if (!db.objectStoreNames.contains("questions")) db.createObjectStore("questions", { keyPath: "id" });
      if (!db.objectStoreNames.contains("papers")) db.createObjectStore("papers", { keyPath: "id" });
      if (!db.objectStoreNames.contains("shenlun")) db.createObjectStore("shenlun", { keyPath: "id" });
      if (!db.objectStoreNames.contains("posts")) db.createObjectStore("posts", { keyPath: "id" });
      if (!db.objectStoreNames.contains("attempts")) db.createObjectStore("attempts", { keyPath: "id" });
      if (!db.objectStoreNames.contains("fsrs_cards")) db.createObjectStore("fsrs_cards", { keyPath: "questionId" });
      if (!db.objectStoreNames.contains("shenlun_submissions")) {
        db.createObjectStore("shenlun_submissions", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("drill_records")) db.createObjectStore("drill_records", { keyPath: "id" });
      if (!db.objectStoreNames.contains("saved_materials")) db.createObjectStore("saved_materials", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB 打开失败"));
  });
  return dbPromise;
}

async function idbGetAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetKv<T>(key: string): Promise<T | undefined> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readonly");
    const req = tx.objectStore("kv").get(key);
    req.onsuccess = () => resolve(req.result ? (req.result.value as T) : undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPutKv(key: string, value: unknown): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbPutOne(storeName: StoreName, value: unknown): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbPutManyChunked<T>(storeName: StoreName, items: T[], chunkSize = 2500): Promise<void> {
  if (items.length === 0) return;
  const db = await openIdb();
  for (let i = 0; i < items.length; i += chunkSize) {
    const slice = items.slice(i, i + chunkSize);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      for (const item of slice) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

async function idbClearStores(stores: StoreName[]): Promise<void> {
  const db = await openIdb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(stores, "readwrite");
    for (const s of stores) {
      tx.objectStore(s).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function fetchLocalPackJson<T>(
  origFetch: typeof fetch,
  url: string
): Promise<T | null> {
  try {
    const res = await origFetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function hydrateBundledOfflinePacks(
  origFetch: typeof fetch,
  log?: (msg: string) => void
): Promise<{ questions: number; papers: number; shenlun: number; posts: number }> {
  const [qs, papers, sl, posts] = await Promise.all([
    fetchLocalPackJson<XingceQuestion[]>(origFetch, "/mobile-pack/questions.json"),
    fetchLocalPackJson<CompleteExamPaper[]>(origFetch, "/mobile-pack/papers.json"),
    fetchLocalPackJson<ShenlunCase[]>(origFetch, "/mobile-pack/shenlun.json"),
    fetchLocalPackJson<PostItem[]>(origFetch, "/mobile-pack/posts.json"),
  ]);

  let qCount = 0;
  let pCount = 0;
  let slCount = 0;
  let postCount = 0;

  if (Array.isArray(qs) && qs.length > 0) {
    await upsertMobileQuestions(qs);
    qCount = qs.length;
    log?.(`✓ 已离线装入行测真题：${qCount.toLocaleString()} 道`);
  }
  if (Array.isArray(papers) && papers.length > 0) {
    await upsertMobilePapers(papers);
    pCount = papers.length;
    log?.(`✓ 已离线装入精选真题套卷：${pCount.toLocaleString()} 套`);
  }
  if (Array.isArray(sl) && sl.length > 0) {
    await upsertMobileShenlun(sl);
    slCount = sl.length;
    log?.(`✓ 已离线装入全材料申论真题：${slCount.toLocaleString()} 篇`);
  }
  if (Array.isArray(posts) && posts.length > 0) {
    await upsertMobilePosts(posts);
    postCount = posts.length;
    log?.(`✓ 已离线装入精选招考岗位：${postCount.toLocaleString()} 岗`);
  }

  await idbPutKv("pack_version", PACK_VERSION);
  return { questions: qCount, papers: pCount, shenlun: slCount, posts: postCount };
}

export async function ensureMobileStoreReady(origFetch: typeof fetch): Promise<MobileMemoryState> {
  if (mem.ready) return mem;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const [
      savedProfile,
      packVer,
      questions,
      papers,
      shenlun,
      posts,
      attempts,
      fsrsCards,
      shenlunSubmissions,
      drillRecords,
      savedMaterials,
    ] = await Promise.all([
      idbGetKv<UserProfile>("user_profile"),
      idbGetKv<string>("pack_version"),
      idbGetAll<XingceQuestion>("questions"),
      idbGetAll<CompleteExamPaper>("papers"),
      idbGetAll<ShenlunCase>("shenlun"),
      idbGetAll<PostItem>("posts"),
      idbGetAll<AttemptRecord>("attempts"),
      idbGetAll<FsrsCardItem>("fsrs_cards"),
      idbGetAll<ShenlunSubmissionRecord>("shenlun_submissions"),
      idbGetAll<DrillRecord>("drill_records"),
      idbGetAll<SavedMaterialItem>("saved_materials"),
    ]);

    mem.profile = savedProfile
      ? {
          ...MOBILE_DEFAULT_PROFILE,
          ...savedProfile,
          aiConfig: { ...MOBILE_DEFAULT_PROFILE.aiConfig, ...(savedProfile.aiConfig || {}) },
          pacingPlan:
            Array.isArray(savedProfile.pacingPlan) && savedProfile.pacingPlan.length === 6
              ? savedProfile.pacingPlan
              : MOBILE_DEFAULT_PROFILE.pacingPlan,
        }
      : structuredClone(MOBILE_DEFAULT_PROFILE);

    mem.questions = questions;
    mem.papers = papers;
    mem.shenlun = shenlun;
    mem.posts = posts;
    mem.attempts = attempts.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    mem.fsrsCards = fsrsCards;
    mem.shenlunSubmissions = shenlunSubmissions.sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    mem.drillRecords = drillRecords.sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    mem.savedMaterials = savedMaterials.sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );

    // First offline launch: hydrate bundled APK/IPA starter packs automatically
    if (
      packVer !== PACK_VERSION ||
      (mem.questions.length === 0 && mem.shenlun.length === 0 && mem.posts.length === 0)
    ) {
      await hydrateBundledOfflinePacks(origFetch);
    }

    mem.ready = true;
    return mem;
  })();

  return initPromise;
}

export function getMobileMem(): MobileMemoryState {
  return mem;
}

export async function saveMobileProfile(profile: UserProfile): Promise<void> {
  mem.profile = structuredClone(profile);
  await idbPutKv("user_profile", mem.profile);
}

export async function upsertMobileQuestions(list: XingceQuestion[]): Promise<number> {
  if (list.length === 0) return 0;
  const map = new Map(mem.questions.map((q) => [q.id, q]));
  for (const q of list) map.set(q.id, q);
  mem.questions = Array.from(map.values());
  await idbPutManyChunked("questions", list);
  return list.length;
}

export async function upsertMobilePapers(list: CompleteExamPaper[]): Promise<number> {
  if (list.length === 0) return 0;
  const map = new Map(mem.papers.map((p) => [p.id, p]));
  for (const p of list) map.set(p.id, p);
  mem.papers = Array.from(map.values());
  await idbPutManyChunked("papers", list);
  return list.length;
}

export async function upsertMobileShenlun(list: ShenlunCase[]): Promise<number> {
  if (list.length === 0) return 0;
  const map = new Map(mem.shenlun.map((c) => [c.id, c]));
  for (const c of list) map.set(c.id, c);
  mem.shenlun = Array.from(map.values());
  await idbPutManyChunked("shenlun", list);
  return list.length;
}

export async function upsertMobilePosts(list: PostItem[]): Promise<number> {
  if (list.length === 0) return 0;
  const map = new Map(mem.posts.map((p) => [p.id, p]));
  for (const p of list) map.set(p.id, p);
  mem.posts = Array.from(map.values());
  await idbPutManyChunked("posts", list, 4000);
  return list.length;
}

export async function addMobileAttempt(attempt: AttemptRecord): Promise<void> {
  mem.attempts = [attempt, ...mem.attempts.filter((a) => a.id !== attempt.id)];
  await idbPutOne("attempts", attempt);
}

export async function updateMobileAttemptRootCause(
  attemptId: string,
  rootCause: AttemptRecord["rootCause"]
): Promise<AttemptRecord | null> {
  const idx = mem.attempts.findIndex((a) => a.id === attemptId);
  if (idx < 0) return null;
  const updated = { ...mem.attempts[idx], rootCause };
  mem.attempts[idx] = updated;
  await idbPutOne("attempts", updated);
  return updated;
}

export async function upsertMobileFsrsCard(card: FsrsCardItem): Promise<void> {
  const idx = mem.fsrsCards.findIndex((c) => c.questionId === card.questionId);
  if (idx >= 0) mem.fsrsCards[idx] = card;
  else mem.fsrsCards.push(card);
  await idbPutOne("fsrs_cards", card);
}

export async function addMobileShenlunSubmission(sub: ShenlunSubmissionRecord): Promise<void> {
  mem.shenlunSubmissions = [sub, ...mem.shenlunSubmissions.filter((s) => s.id !== sub.id)];
  await idbPutOne("shenlun_submissions", sub);
}

export async function addMobileDrillRecord(rec: DrillRecord): Promise<void> {
  mem.drillRecords = [rec, ...mem.drillRecords.filter((r) => r.id !== rec.id)];
  await idbPutOne("drill_records", rec);
}

export async function addMobileSavedMaterial(mat: SavedMaterialItem): Promise<void> {
  mem.savedMaterials = [mat, ...mem.savedMaterials.filter((m) => m.id !== mat.id)];
  await idbPutOne("saved_materials", mat);
}

export async function resetMobileLearningData(resetProfile = false): Promise<void> {
  mem.attempts = [];
  mem.fsrsCards = [];
  mem.shenlunSubmissions = [];
  mem.drillRecords = [];
  mem.savedMaterials = [];
  await idbClearStores([
    "attempts",
    "fsrs_cards",
    "shenlun_submissions",
    "drill_records",
    "saved_materials",
  ]);
  if (resetProfile) {
    mem.profile = structuredClone(MOBILE_DEFAULT_PROFILE);
    await idbPutKv("user_profile", mem.profile);
  }
}

export async function exportMobileJsonBackup(): Promise<string> {
  return JSON.stringify(
    {
      format: "gongkao-brain-mobile-backup-v1",
      exportedAt: new Date().toISOString(),
      profile: mem.profile,
      attempts: mem.attempts,
      fsrsCards: mem.fsrsCards,
      shenlunSubmissions: mem.shenlunSubmissions,
      drillRecords: mem.drillRecords,
      savedMaterials: mem.savedMaterials,
      questions: mem.questions,
      papers: mem.papers,
      shenlun: mem.shenlun,
      posts: mem.posts,
    },
    null,
    0
  );
}

export async function restoreMobileJsonBackup(
  rawJson: string,
  mergeMode: "bank_only" | "full_replace"
): Promise<{ questions: number; papers: number; shenlun: number; posts: number }> {
  const data = JSON.parse(rawJson) as Record<string, unknown>;
  if (!data || typeof data !== "object") {
    throw new Error("无效的 JSON 备份文件");
  }

  const questions = Array.isArray(data.questions) ? (data.questions as XingceQuestion[]) : [];
  const papers = Array.isArray(data.papers) ? (data.papers as CompleteExamPaper[]) : [];
  const shenlun = Array.isArray(data.shenlun) ? (data.shenlun as ShenlunCase[]) : [];
  const posts = Array.isArray(data.posts) ? (data.posts as PostItem[]) : [];

  if (mergeMode === "full_replace") {
    await resetMobileLearningData(false);
    if (data.profile && typeof data.profile === "object") {
      await saveMobileProfile({ ...MOBILE_DEFAULT_PROFILE, ...(data.profile as UserProfile) });
    }
    if (Array.isArray(data.attempts)) {
      mem.attempts = data.attempts as AttemptRecord[];
      await idbPutManyChunked("attempts", mem.attempts);
    }
    if (Array.isArray(data.fsrsCards)) {
      mem.fsrsCards = data.fsrsCards as FsrsCardItem[];
      await idbPutManyChunked("fsrs_cards", mem.fsrsCards);
    }
    if (Array.isArray(data.shenlunSubmissions)) {
      mem.shenlunSubmissions = data.shenlunSubmissions as ShenlunSubmissionRecord[];
      await idbPutManyChunked("shenlun_submissions", mem.shenlunSubmissions);
    }
    if (Array.isArray(data.drillRecords)) {
      mem.drillRecords = data.drillRecords as DrillRecord[];
      await idbPutManyChunked("drill_records", mem.drillRecords);
    }
    if (Array.isArray(data.savedMaterials)) {
      mem.savedMaterials = data.savedMaterials as SavedMaterialItem[];
      await idbPutManyChunked("saved_materials", mem.savedMaterials);
    }
  }

  await upsertMobileQuestions(questions);
  await upsertMobilePapers(papers);
  await upsertMobileShenlun(shenlun);
  await upsertMobilePosts(posts);

  return {
    questions: questions.length,
    papers: papers.length,
    shenlun: shenlun.length,
    posts: posts.length,
  };
}
