#!/usr/bin/env node
/**
 * Pure-Node GitHub repository downloader (zero `git` dependency).
 * Supports optional mirror prefix via GONGKAO_GITHUB_MIRROR for users in mainland China.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";

function extractZipToDir(zipBuf, destDir) {
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuf.length - 65557);
  for (let i = zipBuf.length - 22; i >= minOffset; i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("无效的 ZIP 归档（未找到中央目录结尾标记）");
  }

  const cdCount = zipBuf.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);

  let pos = cdOffset;
  let rootPrefix = null;
  let extractedFiles = 0;

  for (let idx = 0; idx < cdCount; idx++) {
    if (pos + 46 > zipBuf.length || zipBuf.readUInt32LE(pos) !== 0x02014b50) {
      break;
    }
    const method = zipBuf.readUInt16LE(pos + 10);
    const compSize = zipBuf.readUInt32LE(pos + 20);
    const nameLen = zipBuf.readUInt16LE(pos + 28);
    const extraLen = zipBuf.readUInt16LE(pos + 30);
    const commentLen = zipBuf.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(pos + 42);

    const rawName = zipBuf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    pos += 46 + nameLen + extraLen + commentLen;

    if (!rawName) continue;
    const normalized = rawName.replace(/\\/g, "/");
    if (rootPrefix === null) {
      const slashIdx = normalized.indexOf("/");
      rootPrefix = slashIdx > 0 ? normalized.slice(0, slashIdx + 1) : "";
    }

    const rel =
      rootPrefix && normalized.startsWith(rootPrefix)
        ? normalized.slice(rootPrefix.length)
        : normalized;
    if (!rel || rel.endsWith("/")) continue;

    // Prevent path traversal
    const safeSegments = rel.split("/").filter((s) => s && s !== "." && s !== "..");
    if (safeSegments.length === 0) continue;
    const outPath = path.join(destDir, ...safeSegments);
    if (!path.resolve(outPath).startsWith(path.resolve(destDir))) continue;

    // Read local header to find exact data start
    if (localHeaderOffset + 30 > zipBuf.length) continue;
    const lNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const lExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compSlice = zipBuf.subarray(dataStart, dataStart + compSize);

    let fileBuf;
    if (method === 0) {
      fileBuf = compSlice;
    } else if (method === 8) {
      fileBuf = zlib.inflateRawSync(compSlice);
    } else {
      continue;
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, fileBuf);
    extractedFiles++;
  }

  return extractedFiles;
}

function buildArchiveUrls(repoUrl, branch = "main") {
  const clean = repoUrl.replace(/\.git$/i, "").replace(/\/+$/, "");
  const m = clean.match(/github\.com\/([^/]+)\/([^/]+)/i);
  if (!m) {
    throw new Error(`无法解析 GitHub 仓库地址: ${repoUrl}`);
  }
  const [, owner, repo] = m;
  const archiveUrl = `https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`;
  const codeloadUrl = `https://codeload.github.com/${owner}/${repo}/zip/refs/heads/${branch}`;
  const mirror = (process.env.GONGKAO_GITHUB_MIRROR || "").trim().replace(/\/+$/, "");

  const urls = [];
  if (mirror) {
    urls.push(`${mirror}/${archiveUrl}`);
    urls.push(`${mirror}/${codeloadUrl}`);
  }
  urls.push(codeloadUrl);
  urls.push(archiveUrl);
  return { owner, repo, urls };
}

async function downloadBufferWithProgress(url, label) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1000 * 60 * 6);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "GongKaoBrain/1.0 (+https://github.com/subhash871/gongkao-brain)",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const total = Number(res.headers.get("content-length") || 0);
    const reader = res.body?.getReader();
    if (!reader) {
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }

    const chunks = [];
    let received = 0;
    let lastLogMb = -1;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(Buffer.from(value));
        received += value.byteLength;
        const mb = Math.floor(received / (5 * 1024 * 1024));
        if (mb > lastLogMb) {
          lastLogMb = mb;
          const gotMb = (received / 1048576).toFixed(1);
          const totalHint = total > 0 ? ` / ${(total / 1048576).toFixed(1)} MB` : "";
          console.log(`  · 下载 ${label}：已接收 ${gotMb} MB${totalHint}`);
        }
      }
    }
    return Buffer.concat(chunks);
  } finally {
    clearTimeout(timeout);
  }
}

export async function ensureRepoReady(repoUrl, targetDir, options = {}) {
  const { checkPath, branch = "main" } = options;
  const isReady = () => {
    if (!fs.existsSync(targetDir)) return false;
    if (checkPath) return fs.existsSync(path.join(targetDir, checkPath));
    return fs.readdirSync(targetDir).length > 3;
  };

  if (isReady()) {
    console.log(`  · 复用已有本地缓存目录: ${targetDir}`);
    return;
  }

  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }

  const mirror = (process.env.GONGKAO_GITHUB_MIRROR || "").trim();
  const { owner, repo, urls } = buildArchiveUrls(repoUrl, branch);
  const label = `${owner}/${repo}`;

  // If no custom mirror is set and `git` is available locally, try shallow git clone first (faster on huge repos),
  // otherwise use pure-Node HTTPS ZIP download (works with zero git & supports China mirror!).
  if (!mirror) {
    try {
      execFileSync("git", ["--version"], { stdio: "ignore" });
      console.log(`  · 使用 Git 浅克隆 ${label} -> ${targetDir} ...`);
      execFileSync("git", ["clone", "--depth", "1", "--single-branch", repoUrl, targetDir], {
        stdio: "inherit",
      });
      if (isReady()) return;
    } catch {
      console.log(`  · 未检测到 Git 或克隆受限，自动切换为内置零依赖 HTTPS 下载通道 (${label})...`);
      if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
      }
    }
  }

  let lastErr = null;
  for (const url of urls) {
    try {
      console.log(`  · 正在通过 HTTPS 拉取压缩包: ${url}`);
      const buf = await downloadBufferWithProgress(url, label);
      fs.mkdirSync(targetDir, { recursive: true });
      console.log(`  · 下载完成 (${(buf.length / 1048576).toFixed(1)} MB)，正在解压 ${label}...`);
      const count = extractZipToDir(buf, targetDir);
      console.log(`  ✓ 已解压 ${count} 个文件至 ${targetDir}`);
      if (isReady()) return;
      throw new Error(`解压完成但未找到预期目录结构 (${label})`);
    } catch (err) {
      lastErr = err;
      console.log(`  ! 通道失败 (${url}): ${err instanceof Error ? err.message : String(err)}`);
      if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
      }
    }
  }

  throw new Error(
    `无法下载开源仓库 ${label}。可在配置中心切换国内 GitHub 镜像地址后重试。原始错误：${
      lastErr instanceof Error ? lastErr.message : String(lastErr)
    }`
  );
}
