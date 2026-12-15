#!/usr/bin/env node
/**
 * 考公智脑 · 独立离线手机端 (Android APK / iOS IPA) 静态包构建脚本
 *
 * 原理：
 * 1. 原子级暂存 `src/app/api` 与桌面大体积 `public/exam-assets`（try/finally 保障 100% 还原，绝不丢文件）
 * 2. 在项目根目录执行 Next.js `output: "export"` + `NEXT_PUBLIC_STANDALONE_MOBILE=1`（完全兼容 Turbopack 与三端 OS）
 * 3. 在 `out/mobile-pack/` 随包打包完整离线真题、真题套卷、全材料申论与精选真实岗位数据，实现飞行模式独立运行！
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT_DIR, "out");
const OPEN_BANK_DIR = path.join(ROOT_DIR, "data", "open-bank");

const API_DIR = path.join(ROOT_DIR, "src", "app", "api");
const API_STASH = path.join(ROOT_DIR, ".mobile-api-stash");
const ASSETS_DIR = path.join(ROOT_DIR, "public", "exam-assets");
const ASSETS_STASH = path.join(ROOT_DIR, ".mobile-assets-stash");

function buildOfflineMobilePapers(questions) {
  const byPaper = new Map();
  for (const q of questions) {
    const rawSrc = String(q.source || "").trim();
    if (!rawSrc || rawSrc.includes("母题") || rawSrc.includes("示例")) continue;
    const paperName = rawSrc.split("·")[0].trim();
    if (!paperName || paperName.length < 4) continue;
    if (!byPaper.has(paperName)) byPaper.set(paperName, []);
    byPaper.get(paperName).push(q);
  }

  const papers = [];
  const provList = [
    "国考", "国家公务员", "北京", "上海", "天津", "重庆", "江苏", "浙江", "广东", "深圳",
    "山东", "河南", "四川", "湖北", "湖南", "安徽", "江西", "福建", "河北", "山西",
    "辽宁", "吉林", "黑龙江", "陕西", "甘肃", "云南", "贵州", "广西", "海南", "内蒙古",
    "新疆", "宁夏", "青海", "西藏",
  ];

  let idx = 0;
  for (const [name, qs] of byPaper.entries()) {
    if (qs.length < 10) continue;
    idx++;
    const year = Number(name.match(/(20[1-3]\d)/)?.[1] || 2025);
    let province = "综合";
    for (const p of provList) {
      if (name.includes(p)) {
        province = p === "国家公务员" ? "国考" : p;
        break;
      }
    }
    const modules = {};
    for (const q of qs) {
      modules[q.module] = (modules[q.module] || 0) + 1;
    }
    papers.push({
      id: `mob-paper-${year}-${idx}`,
      name,
      province,
      examYear: year,
      examType: province === "国考" ? "国考真题" : `${province}省考真题`,
      expectedQuestions: qs.length,
      actualQuestions: qs.length,
      isComplete: qs.length >= 25,
      hasImages: false,
      durationMinutes: Math.max(20, Math.min(120, Math.round(qs.length * 0.95))),
      source: "手机内置离线真题包",
      modules,
      questions: qs,
    });
  }

  papers.sort((a, b) => b.examYear - a.examYear || b.actualQuestions - a.actualQuestions);
  return papers;
}

function mirrorStaticRscPayloads(dir) {
  let mirrored = 0;
  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.name.startsWith("__next.")) {
        // Next.js 16 static export emits `<route>/__next.<route>/__PAGE__.txt`
        // while client router prefetches `<route>/__next.<route>.__PAGE__.txt`.
        const inner = fs.readdirSync(fullPath, { withFileTypes: true });
        for (const child of inner) {
          if (child.isFile() && child.name.endsWith(".txt")) {
            const aliasPath = path.join(currentDir, `${entry.name}.${child.name}`);
            if (!fs.existsSync(aliasPath)) {
              fs.copyFileSync(path.join(fullPath, child.name), aliasPath);
              mirrored++;
            }
          }
        }
      } else if (entry.name !== "_next" && entry.name !== "mobile-pack") {
        walk(fullPath);
      }
    }
  }
  walk(dir);
  return mirrored;
}

function restoreStashes() {
  if (fs.existsSync(API_STASH) && !fs.existsSync(API_DIR)) {
    fs.renameSync(API_STASH, API_DIR);
  }
  if (fs.existsSync(ASSETS_STASH) && !fs.existsSync(ASSETS_DIR)) {
    fs.renameSync(ASSETS_STASH, ASSETS_DIR);
  }
}

function main() {
  const t0 = Date.now();
  // Recover in case a previous build was forcibly killed
  restoreStashes();

  const onSignal = () => {
    restoreStashes();
    process.exit(1);
  };
  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);

  try {
    if (fs.existsSync(OUT_DIR)) {
      fs.rmSync(OUT_DIR, { recursive: true, force: true });
    }
    // Clear stale Next.js route type cache referencing /api/* before static export
    const nextTypesDir = path.join(ROOT_DIR, ".next", "types");
    if (fs.existsSync(nextTypesDir)) {
      fs.rmSync(nextTypesDir, { recursive: true, force: true });
    }

    if (fs.existsSync(API_DIR)) {
      fs.renameSync(API_DIR, API_STASH);
    }
    if (fs.existsSync(ASSETS_DIR)) {
      fs.renameSync(ASSETS_DIR, ASSETS_STASH);
    }

    console.log("[build:mobile] Building standalone static mobile bundle (output: 'export')...");
    const nextBin = path.join(ROOT_DIR, "node_modules", "next", "dist", "bin", "next");
    execFileSync(process.execPath, [nextBin, "build"], {
      cwd: ROOT_DIR,
      stdio: "inherit",
      env: {
        ...process.env,
        NEXT_BUILD_MOBILE: "1",
        NEXT_PUBLIC_STANDALONE_MOBILE: "1",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    });
  } finally {
    restoreStashes();
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
  }

  if (!fs.existsSync(OUT_DIR)) {
    throw new Error("Next.js static export did not produce out/ directory");
  }

  const rscMirrored = mirrorStaticRscPayloads(OUT_DIR);

  // Bundle offline mobile data packs inside out/mobile-pack/
  const packDir = path.join(OUT_DIR, "mobile-pack");
  fs.mkdirSync(packDir, { recursive: true });

  const qSrc = path.join(OPEN_BANK_DIR, "github-questions.json");
  const slSrc = path.join(OPEN_BANK_DIR, "github-shenlun-cases.json");
  const pSrc = path.join(OPEN_BANK_DIR, "real-posts.json");
  const catSrc = path.join(OPEN_BANK_DIR, "gwy-zhenti-catalog.json");

  let qCount = 0;
  let paperCount = 0;
  let slCount = 0;
  let postCount = 0;
  let catalogCount = 0;

  if (fs.existsSync(catSrc)) {
    const cat = JSON.parse(fs.readFileSync(catSrc, "utf8"));
    catalogCount = Array.isArray(cat) ? cat.length : 0;
    fs.copyFileSync(catSrc, path.join(packDir, "gwy-catalog.json"));
  }

  if (fs.existsSync(qSrc)) {
    const questions = JSON.parse(fs.readFileSync(qSrc, "utf8"));
    qCount = Array.isArray(questions) ? questions.length : 0;
    fs.writeFileSync(path.join(packDir, "questions.json"), JSON.stringify(questions));
    const papers = buildOfflineMobilePapers(Array.isArray(questions) ? questions : []);
    paperCount = papers.length;
    fs.writeFileSync(path.join(packDir, "papers.json"), JSON.stringify(papers));
  }
  if (fs.existsSync(slSrc)) {
    const sl = JSON.parse(fs.readFileSync(slSrc, "utf8"));
    slCount = Array.isArray(sl) ? sl.length : 0;
    fs.writeFileSync(path.join(packDir, "shenlun.json"), JSON.stringify(sl));
  }
  if (fs.existsSync(pSrc)) {
    const posts = JSON.parse(fs.readFileSync(pSrc, "utf8"));
    postCount = Array.isArray(posts) ? posts.length : 0;
    fs.writeFileSync(path.join(packDir, "posts.json"), JSON.stringify(posts));
  }

  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `[build:mobile] ✓ 独立离线手机端静态包已生成至 out/（耗时 ${sec}s，RSC 零404镜像 ${rscMirrored} 个）：` +
      `行测 ${qCount} 题 · 真题套卷 ${paperCount} 套 · 申论 ${slCount} 篇 · 真实岗位 ${postCount} 岗 · 云端原卷目录 ${catalogCount} 套`
  );
}

main();
