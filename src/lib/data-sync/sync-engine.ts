import fs from "node:fs";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { BUILTIN_POSTS } from "@/data/posts-data";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { BUILTIN_XINGCE_QUESTIONS } from "@/data/xingce-questions";
import {
  getDataHubCounts,
  getDbPath,
  insertCustomPosts,
  insertCustomQuestions,
  insertCustomShenlunCases,
} from "@/lib/db";
import type { PostItem, ShenlunCase, XingceQuestion } from "@/types/domain";
import { syncMegaPostsPureNode } from "./mega-posts-sync";

export type SyncMode = "starter" | "mega_posts" | "mega_xingce" | "all";
export type SyncJobState = "idle" | "running" | "done" | "error";

export interface DataSyncTaskSnapshot {
  state: SyncJobState;
  mode: SyncMode | null;
  progress: number;
  stage: string;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  logs: string[];
}

export interface DataHubStatusPayload {
  counts: {
    xingceQuestions: number;
    completePapers: number;
    fullCompletePapers: number;
    shenlunCases: number;
    posts: number;
    examAssets: number;
    attempts: number;
  };
  tiers: {
    xingce: "empty" | "starter" | "full";
    papers: "empty" | "full";
    shenlun: "empty" | "full";
    posts: "empty" | "starter" | "full";
  };
  dbPath: string;
  dbSizeMb: number;
  bundledStarterAvailable: boolean;
  canRunXingceScripts: boolean;
  task: DataSyncTaskSnapshot;
}

interface GlobalSyncHolder {
  task: DataSyncTaskSnapshot;
  abortController: AbortController | null;
  childProc: ChildProcess | null;
  bootstrapped: boolean;
}

const g = globalThis as unknown as { __gongkaoDataSync?: GlobalSyncHolder };

function getHolder(): GlobalSyncHolder {
  if (!g.__gongkaoDataSync) {
    g.__gongkaoDataSync = {
      task: {
        state: "idle",
        mode: null,
        progress: 0,
        stage: "待命",
        startedAt: null,
        finishedAt: null,
        error: null,
        logs: [],
      },
      abortController: null,
      childProc: null,
      bootstrapped: false,
    };
  }
  return g.__gongkaoDataSync;
}

function appendLog(line: string) {
  const clean = line.replace(/\r/g, "").trim();
  if (!clean) return;
  const h = getHolder();
  const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  h.task.logs.push(`[${time}] ${clean}`);
  if (h.task.logs.length > 160) {
    h.task.logs = h.task.logs.slice(-160);
  }
}

export function resolveOpenBankDir(): string | null {
  const candidates = [
    process.env.GONGKAO_OPEN_BANK_DIR?.trim(),
    path.join(process.cwd(), "data", "open-bank"),
    path.join(path.dirname(getDbPath()), "open-bank"),
    path.resolve(process.cwd(), "..", "data", "open-bank"),
    (process as unknown as { resourcesPath?: string }).resourcesPath
      ? path.join((process as unknown as { resourcesPath?: string }).resourcesPath!, "data", "open-bank")
      : undefined,
  ].filter((p): p is string => Boolean(p));

  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

export function resolveScriptsDir(): string | null {
  const candidates = [
    process.env.GONGKAO_SCRIPTS_DIR?.trim(),
    path.join(process.cwd(), "scripts"),
    path.resolve(process.cwd(), "..", "scripts"),
    (process as unknown as { resourcesPath?: string }).resourcesPath
      ? path.join((process as unknown as { resourcesPath?: string }).resourcesPath!, "scripts")
      : undefined,
  ].filter((p): p is string => Boolean(p));

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "import-mega-bank.mjs"))) return dir;
  }
  return null;
}

export function resolveExamAssetsDir(): string {
  if (process.env.GONGKAO_ASSETS_DIR?.trim()) {
    return path.resolve(process.env.GONGKAO_ASSETS_DIR.trim());
  }
  return path.join(process.cwd(), "public", "exam-assets");
}

function countExamAssetsQuick(): number {
  const dirs = Array.from(
    new Set([resolveExamAssetsDir(), path.join(process.cwd(), "public", "exam-assets")])
  );
  let total = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of entries) {
        if (ent.isDirectory()) {
          try {
            total += fs.readdirSync(path.join(dir, ent.name)).length;
          } catch {
            // ignore
          }
        } else if (ent.isFile()) {
          total++;
        }
      }
    } catch {
      // ignore
    }
  }
  return total;
}

/**
 * Import bundled offline starter pack (1,704 real Xingce + 260 full-material Shenlun + 445 real posts)
 * in ~1.5 seconds with ZERO internet & ZERO CLI.
 */
export function importBundledStarterPack(logFn?: (msg: string) => void): {
  questions: number;
  shenlun: number;
  posts: number;
} {
  const dir = resolveOpenBankDir();
  if (!dir) {
    throw new Error("未找到随包附带的 data/open-bank 离线基础题包目录");
  }
  const log = logFn ?? (() => {});
  let qCount = 0;
  let slCount = 0;
  let pCount = 0;

  const qPath = path.join(dir, "github-questions.json");
  if (fs.existsSync(qPath)) {
    const raw = JSON.parse(fs.readFileSync(qPath, "utf8")) as XingceQuestion[];
    if (Array.isArray(raw) && raw.length > 0) {
      qCount = insertCustomQuestions(raw);
      log(`✓ 离线导入行测精选真题：${qCount.toLocaleString()} 道`);
    }
  }

  const slPath = path.join(dir, "github-shenlun-cases.json");
  if (fs.existsSync(slPath)) {
    const raw = JSON.parse(fs.readFileSync(slPath, "utf8")) as ShenlunCase[];
    if (Array.isArray(raw) && raw.length > 0) {
      slCount = insertCustomShenlunCases(raw);
      log(`✓ 离线导入申论全材料真题：${slCount.toLocaleString()} 篇`);
    }
  }

  const pPath = path.join(dir, "real-posts.json");
  if (fs.existsSync(pPath)) {
    const raw = JSON.parse(fs.readFileSync(pPath, "utf8")) as PostItem[];
    if (Array.isArray(raw) && raw.length > 0) {
      pCount = insertCustomPosts(raw);
      log(`✓ 离线导入精选招考岗位：${pCount.toLocaleString()} 个`);
    }
  }

  return { questions: qCount, shenlun: slCount, posts: pCount };
}

/**
 * Auto-hydrate bundled starter pack ONCE when a brand-new user launches with an empty DB.
 * Never touches an already populated DB (0.1ms no-op when rows exist).
 */
export function ensureStarterBankBootstrapped(): void {
  const h = getHolder();
  if (h.bootstrapped) return;
  h.bootstrapped = true;
  try {
    const counts = getDataHubCounts();
    if (counts.customQuestions === 0 && counts.customShenlunCases === 0 && counts.customPosts === 0) {
      if (resolveOpenBankDir()) {
        importBundledStarterPack();
      }
    }
  } catch {
    // Non-fatal: app still works with built-in sample data
  }
}

export function getDataHubStatus(): DataHubStatusPayload {
  ensureStarterBankBootstrapped();
  const counts = getDataHubCounts();
  const dbPath = getDbPath();
  let dbSizeMb = 0;
  try {
    if (fs.existsSync(dbPath)) {
      dbSizeMb = Number((fs.statSync(dbPath).size / 1048576).toFixed(2));
    }
  } catch {
    // ignore
  }

  const xingceTotal = counts.customQuestions + BUILTIN_XINGCE_QUESTIONS.length;
  const shenlunTotal = counts.customShenlunCases + SHENLUN_CASES.length;
  const postsTotal = counts.customPosts + BUILTIN_POSTS.length;

  const h = getHolder();
  return {
    counts: {
      xingceQuestions: xingceTotal,
      completePapers: counts.completePapers,
      fullCompletePapers: counts.fullCompletePapers,
      shenlunCases: shenlunTotal,
      posts: postsTotal,
      examAssets: countExamAssetsQuick(),
      attempts: counts.attempts,
    },
    tiers: {
      xingce: xingceTotal >= 15000 ? "full" : xingceTotal >= 500 ? "starter" : "empty",
      papers: counts.completePapers >= 50 ? "full" : "empty",
      shenlun: shenlunTotal >= 100 ? "full" : "empty",
      posts: postsTotal >= 20000 ? "full" : postsTotal >= 200 ? "starter" : "empty",
    },
    dbPath,
    dbSizeMb,
    bundledStarterAvailable: Boolean(resolveOpenBankDir()),
    canRunXingceScripts: Boolean(resolveScriptsDir()),
    task: {
      ...h.task,
      logs: [...h.task.logs],
    },
  };
}

function runNodeScriptStreaming(
  scriptPath: string,
  args: string[],
  envExtra: Record<string, string>,
  signal: AbortSignal,
  onLine: (line: string) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("任务已取消"));
      return;
    }

    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: path.resolve(path.dirname(scriptPath), ".."),
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        GONGKAO_DB_PATH: getDbPath(),
        GONGKAO_ASSETS_DIR: resolveExamAssetsDir(),
        GONGKAO_TMP_DIR: path.join(path.dirname(getDbPath()), "_sync_tmp"),
        ...(resolveOpenBankDir() ? { GONGKAO_OPEN_BANK_DIR: resolveOpenBankDir()! } : {}),
        ...envExtra,
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    const holder = getHolder();
    holder.childProc = child;

    const onAbort = () => {
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
    };
    signal.addEventListener("abort", onAbort, { once: true });

    let stdoutBuf = "";
    let stderrBuf = "";
    let scriptError = "";
    const emitLine = (line: string, isErr: boolean) => {
      if (!line.trim()) return;
      if (isErr && /^\[(?:import-mega-bank|build-complete-papers)\]/.test(line)) {
        scriptError = line.replace(/^\[[^\]]+\]\s*/, "").trim();
      }
      onLine(isErr ? `[提示] ${line}` : line);
    };
    const flushLines = (buf: string, isErr = false) => {
      const parts = buf.split(/\r?\n/);
      const rest = parts.pop() ?? "";
      for (const line of parts) emitLine(line, isErr);
      return rest;
    };

    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
      stdoutBuf = flushLines(stdoutBuf + chunk, false);
    });
    child.stderr?.setEncoding("utf8").on("data", (chunk: string) => {
      stderrBuf = flushLines(stderrBuf + chunk, true);
    });

    child.on("error", (err) => {
      signal.removeEventListener("abort", onAbort);
      if (holder.childProc === child) holder.childProc = null;
      reject(err);
    });

    child.on("close", (code) => {
      signal.removeEventListener("abort", onAbort);
      if (holder.childProc === child) holder.childProc = null;
      emitLine(stdoutBuf, false);
      emitLine(stderrBuf, true);
      if (signal.aborted) {
        reject(new Error("同步任务已被用户中止"));
      } else if (code === 0) {
        resolve();
      } else {
        reject(new Error(scriptError || `同步脚本退出码 ${code ?? -1}，请查看上方日志`));
      }
    });
  });
}

export function startSyncTask(
  mode: SyncMode,
  options?: { githubMirror?: string; npmRegistry?: string }
): DataSyncTaskSnapshot {
  const h = getHolder();
  if (h.task.state === "running") {
    return { ...h.task, logs: [...h.task.logs] };
  }

  const controller = new AbortController();
  h.abortController = controller;
  h.task = {
    state: "running",
    mode,
    progress: 2,
    stage: "正在初始化傻瓜式配置引擎...",
    startedAt: new Date().toISOString(),
    finishedAt: null,
    error: null,
    logs: [],
  };

  const mirror = (options?.githubMirror || "").trim();
  const npmRegistry = (options?.npmRegistry || "").trim();
  appendLog(
    `启动配置任务：${mode}${mirror ? `（GitHub 镜像：${mirror}）` : "（GitHub 直连 / 自动备用线路）"}`
  );

  void (async () => {
    try {
      if (mode === "starter" || mode === "all") {
        h.task.stage = "步骤 1：秒装随包离线基础真题与 260 篇申论库...";
        h.task.progress = mode === "starter" ? 25 : 8;
        if (resolveOpenBankDir()) {
          importBundledStarterPack(appendLog);
        } else {
          appendLog("未检测到本地离线基础包目录，跳过离线步骤");
        }
        if (mode === "starter") {
          h.task.progress = 100;
          h.task.stage = "离线基础题库与 260 篇申论已一键装配完毕！";
        }
      }

      if (mode === "mega_posts" || mode === "all") {
        const basePct = mode === "all" ? 15 : 5;
        const spanPct = mode === "all" ? 38 : 95;
        await syncMegaPostsPureNode(
          {
            log: appendLog,
            progress: (pct, stage) => {
              h.task.progress = Math.min(99, basePct + Math.round((pct / 100) * spanPct));
              h.task.stage = stage;
            },
            signal: controller.signal,
          },
          { githubMirror: mirror, npmRegistry }
        );
      }

      if (mode === "mega_xingce" || mode === "all") {
        const scriptsDir = resolveScriptsDir();
        if (!scriptsDir) {
          throw new Error("当前运行目录未包含行测原卷构建脚本（scripts/import-mega-bank.mjs）");
        }
        const envExtra: Record<string, string> = {};
        if (mirror) envExtra.GONGKAO_GITHUB_MIRROR = mirror;

        const base1 = mode === "all" ? 55 : 10;
        const base2 = mode === "all" ? 80 : 58;
        const logSyncStep = (start: number, end: number) => (line: string) => {
          appendLog(line);
          const message = line.trim();
          const step = message.match(/^\[(\d+)\/(\d+)\]\s*(.+)/);
          if (step) {
            const fraction = (Number(step[1]) - 1) / Number(step[2]);
            h.task.progress = start + Math.floor((end - start) * fraction);
            h.task.stage = step[3];
          } else if (/^· (下载 |下载完成 |正在解压题库)/.test(message)) {
            h.task.stage = message.slice(2);
          }
        };
        h.task.progress = base1;
        h.task.stage = "正在准备行测真题库...";
        appendLog("开始拉取并清洗 GongkaoNaoku + gwy-zhenti 全量历年行测真题...");
        await runNodeScriptStreaming(
          path.join(scriptsDir, "import-mega-bank.mjs"),
          ["--reuse-for-papers"],
          envExtra,
          controller.signal,
          logSyncStep(base1, base2)
        );

        h.task.progress = base2;
        h.task.stage = "正在构建 236 套完整原卷与 4,154 张本地高清图推/图表...";
        appendLog("开始构建 2020–2026 完整历年原卷并本地化高清图片资源...");
        await runNodeScriptStreaming(
          path.join(scriptsDir, "build-complete-papers.mjs"),
          [],
          envExtra,
          controller.signal,
          logSyncStep(base2, 100)
        );
      }

      h.task.state = "done";
      h.task.progress = 100;
      h.task.stage = mode === "mega_xingce" ? "行测真题与原卷同步完成" : "配置完成";
      h.task.finishedAt = new Date().toISOString();
      appendLog(`✓ ${h.task.stage}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      h.task.state = "error";
      h.task.error = msg;
      h.task.stage = "配置中断，请查看日志提示";
      h.task.finishedAt = new Date().toISOString();
      appendLog(`❌ 错误：${msg}`);
    } finally {
      h.abortController = null;
      h.childProc = null;
    }
  })();

  return { ...h.task, logs: [...h.task.logs] };
}

export function cancelSyncTask(): DataSyncTaskSnapshot {
  const h = getHolder();
  if (h.abortController) {
    h.abortController.abort();
  }
  if (h.childProc) {
    try {
      h.childProc.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
  return { ...h.task, logs: [...h.task.logs] };
}
