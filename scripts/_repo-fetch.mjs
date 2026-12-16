#!/usr/bin/env node
/**
 * Pure-Node GitHub repository downloader (zero `git` dependency).
 * Supports optional mirror prefix via GONGKAO_GITHUB_MIRROR for users in mainland China.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { pipeline } from "node:stream/promises";

// GitHub 大题库包含数万个文件。只将中央目录和当前文件读入内存，
// ZIP64 的条目数可能超过传统目录结尾记录能表达的 65,535。
function extractZipToDir(zipPath, destDir, include) {
  const fd = fs.openSync(zipPath, "r");
  try {
    const size = fs.fstatSync(fd).size;
    function read(offset, length) {
      if (offset < 0 || length < 0 || offset + length > size) {
        throw new Error("ZIP 数据不完整");
      }
      const bytes = Buffer.allocUnsafe(length);
      if (fs.readSync(fd, bytes, 0, length, offset) !== length) throw new Error("ZIP 读取不完整");
      return bytes;
    }

    const tailStart = Math.max(0, size - 65557);
    const tail = read(tailStart, size - tailStart);
    let end = tail.length - 22;
    while (end >= 0 && (tail.readUInt32LE(end) !== 0x06054b50 ||
      end + 22 + tail.readUInt16LE(end + 20) !== tail.length)) end--;
    if (end < 0) throw new Error("无效的 ZIP 归档（未找到中央目录结尾标记）");

    let count = tail.readUInt16LE(end + 10);
    let cdSize = tail.readUInt32LE(end + 12);
    let cdOffset = tail.readUInt32LE(end + 16);
    const endOffset = tailStart + end;
    if (endOffset >= 20) {
      const locator = read(endOffset - 20, 20);
      if (locator.readUInt32LE(0) === 0x07064b50) {
        const zip64 = read(Number(locator.readBigUInt64LE(8)), 56);
        if (zip64.readUInt32LE(0) !== 0x06064b50) throw new Error("无效的 ZIP64 中央目录");
        count = Number(zip64.readBigUInt64LE(32));
        cdSize = Number(zip64.readBigUInt64LE(40));
        cdOffset = Number(zip64.readBigUInt64LE(48));
      }
    }

    const directory = read(cdOffset, cdSize);
    const folders = new Set();
    let pos = 0;
    let rootPrefix;
    let extractedFiles = 0;
    for (let idx = 0; idx < count; idx++) {
      if (idx && idx % 10000 === 0) console.log(`  · 正在解压题库：已检查 ${idx} / ${count} 个条目`);
      if (pos + 46 > cdSize || directory.readUInt32LE(pos) !== 0x02014b50) {
        throw new Error("ZIP 中央目录不完整");
      }
      const method = directory.readUInt16LE(pos + 10);
      const crc = directory.readUInt32LE(pos + 16);
      const compSize = directory.readUInt32LE(pos + 20);
      const fileSize = directory.readUInt32LE(pos + 24);
      const nameLen = directory.readUInt16LE(pos + 28);
      const extraLen = directory.readUInt16LE(pos + 30);
      const commentLen = directory.readUInt16LE(pos + 32);
      const localOffset = directory.readUInt32LE(pos + 42);
      const name = directory.toString("utf8", pos + 46, pos + 46 + nameLen).replace(/\\/g, "/");
      pos += 46 + nameLen + extraLen + commentLen;

      // GitHub ZIP 的所有文件都在同一个仓库根目录下。
      rootPrefix ??= name.slice(0, name.indexOf("/") + 1);
      if (!name.startsWith(rootPrefix) || name.startsWith("/") || name.includes(":") ||
          name.split("/").includes("..")) throw new Error("ZIP 文件路径不合法");
      const rel = name.slice(rootPrefix.length);
      if (!rel || rel.endsWith("/") || (include && !include(rel))) continue;

      const header = read(localOffset, 30);
      if (header.readUInt32LE(0) !== 0x04034b50) throw new Error("ZIP 文件头损坏");
      const dataStart = localOffset + 30 + header.readUInt16LE(26) + header.readUInt16LE(28);
      const compressed = read(dataStart, compSize);
      if (method !== 0 && method !== 8) throw new Error(`不支持的 ZIP 压缩方式 ${method}`);
      const data = method === 0 ? compressed : zlib.inflateRawSync(compressed, { maxOutputLength: fileSize || 1 });
      if (data.length !== fileSize || zlib.crc32(data) !== crc) throw new Error(`ZIP 文件校验失败: ${rel}`);

      const outPath = path.join(destDir, rel);
      const folder = path.dirname(outPath);
      if (!folders.has(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        folders.add(folder);
      }
      fs.writeFileSync(outPath, data);
      extractedFiles++;
    }
    if (pos !== cdSize) throw new Error("ZIP 中央目录条目数不一致");
    return extractedFiles;
  } finally {
    fs.closeSync(fd);
  }
}

function buildArchiveUrls(repoUrl, branch) {
  const clean = repoUrl.replace(/\.git$/i, "").replace(/\/+$/, "");
  const m = clean.match(/github\.com\/([^/]+)\/([^/]+)/i);
  if (!m) {
    throw new Error(`无法解析 GitHub 仓库地址: ${repoUrl}`);
  }
  const [, owner, repo] = m;
  // HEAD 跟随上游默认分支，与不指定分支的 git clone 一致。
  const ref = branch ? `refs/heads/${branch}` : "HEAD";
  const archiveUrl = `https://github.com/${owner}/${repo}/archive/${ref}.zip`;
  const codeloadUrl = `https://codeload.github.com/${owner}/${repo}/zip/${ref}`;
  const mirror = (process.env.GONGKAO_GITHUB_MIRROR || "").trim().replace(/\/+$/, "");

  const urls = mirror
    ? [`${mirror}/${archiveUrl}`, codeloadUrl, `${mirror}/${codeloadUrl}`, archiveUrl]
    : [codeloadUrl, archiveUrl];
  return { owner, repo, urls };
}

async function downloadArchive(url, label, zipPath) {
  const controller = new AbortController();
  // 大文件可能持续下载数十分钟。只有长时间没有新数据时才切换通道。
  const idle = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "GongKaoBrain/1.0 (+https://github.com/subhash871/gongkao-brain)" },
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw Object.assign(new Error(`HTTP ${res.status} ${res.statusText}`), { status: res.status });
    }
    if (!res.body) throw new Error("压缩包为空");
    const total = Number(res.headers.get("content-length") || 0);
    const totalHint = total > 0 ? ` / ${(total / 1048576).toFixed(1)} MB` : "";
    let received = 0;
    let lastLogMb = -1;
    await pipeline(res.body, async function* (stream) {
      for await (const chunk of stream) {
        idle.refresh();
        received += chunk.byteLength;
        const mb = Math.floor(received / (5 * 1024 * 1024));
        if (mb > lastLogMb) {
          lastLogMb = mb;
          console.log(`  · 下载 ${label}：已接收 ${(received / 1048576).toFixed(1)} MB${totalHint}`);
        }
        yield chunk;
      }
    }, fs.createWriteStream(zipPath, { flags: "wx" }));
    return received;
  } catch (err) {
    if (controller.signal.aborted) throw new Error("连续 90 秒未收到下载数据");
    throw err;
  } finally {
    clearTimeout(idle);
  }
}

export async function ensureRepoReady(repoUrl, targetDir, options = {}) {
  const { checkPath, branch } = options;
  const required = checkPath ? [checkPath].flat() : [];
  const isReady = (dir) => {
    if (!fs.existsSync(dir)) return false;
    if (required.length) return required.every((item) => fs.existsSync(path.join(dir, item)));
    return fs.readdirSync(dir).length > 3;
  };

  if (isReady(targetDir)) {
    console.log(`  · 复用已有本地缓存目录: ${targetDir}`);
    return;
  }

  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }

  // 仅在完整解压并校验之后才把目录交给下一步，重试会清除中断的下载。
  const pending = `${targetDir}.partial`;
  const zipPath = path.join(pending, "archive.zip");
  const repoDir = path.join(pending, "repo");
  const cleanPending = () => fs.rmSync(pending, { recursive: true, force: true, maxRetries: 3 });
  cleanPending();
  const mirror = (process.env.GONGKAO_GITHUB_MIRROR || "").trim();
  const { owner, repo, urls } = buildArchiveUrls(repoUrl, branch);
  const label = `${owner}/${repo}`;

  // If no custom mirror is set and `git` is available locally, try shallow git clone first (faster on huge repos),
  // otherwise use pure-Node HTTPS ZIP download (works with zero git & supports China mirror!).
  if (!mirror) {
    try {
      execFileSync("git", ["--version"], { stdio: "ignore" });
      console.log(`  · 使用 Git 浅克隆 ${label} -> ${targetDir} ...`);
      execFileSync("git", ["clone", "--depth", "1", "--single-branch", repoUrl, pending], {
        stdio: "inherit",
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
      });
      if (!isReady(pending)) throw new Error("Git 仓库缺少题库文件");
      fs.renameSync(pending, targetDir);
      return;
    } catch {
      console.log(`  · 未检测到 Git 或克隆受限，自动切换为内置零依赖 HTTPS 下载通道 (${label})...`);
      cleanPending();
    }
  }

  let lastErr = null;
  let triedDefault = !branch;
  while (urls.length > 0) {
    const url = urls.shift();
    try {
      console.log(`  · 正在通过 HTTPS 拉取压缩包: ${url}`);
      fs.mkdirSync(pending, { recursive: true });
      const size = await downloadArchive(url, label, zipPath);
      console.log(`  · 下载完成 (${(size / 1048576).toFixed(1)} MB)，正在解压 ${label}...`);
      const count = extractZipToDir(zipPath, repoDir, options.include);
      if (!isReady(repoDir)) throw new Error(`解压完成但未找到预期目录结构 (${label})`);
      fs.renameSync(repoDir, targetDir);
      console.log(`  ✓ 已解压 ${count} 个文件至 ${targetDir}`);
      return;
    } catch (err) {
      lastErr = err;
      console.log(`  ! 通道失败 (${url}): ${err instanceof Error ? err.message : String(err)}`);
      if (err?.code === "ENOSPC") throw new Error(`磁盘空间不足，无法保存 ${label}。请清理磁盘后重试。`);
      if (err?.code === "EACCES" || err?.code === "EPERM") {
        throw new Error(`无法写入题库临时目录，请检查目录权限：${pending}`);
      }
      if (!triedDefault && err?.status === 404) {
        triedDefault = true;
        console.log(`  · ${label} 的 ${branch} 分支返回 404，尝试仓库默认分支 (HEAD)...`);
        urls.unshift(...buildArchiveUrls(repoUrl).urls);
      }
    } finally {
      cleanPending();
    }
  }

  if (lastErr?.status === 404) {
    throw new Error(`无法下载 ${label} (HTTP 404)，请检查仓库是否公开且分支仍然存在：${repoUrl}`);
  }
  throw new Error(
    `无法下载开源仓库 ${label}。可在配置中心切换国内 GitHub 镜像地址后重试。原始错误：${
      lastErr instanceof Error ? lastErr.message : String(lastErr)
    }`
  );
}

export function ensureGongkaoNaoku(targetDir) {
  return ensureRepoReady("https://github.com/jangviktor-web/GongkaoNaoku.git", targetDir, {
    branch: "master",
    checkPath: "kaogong.db.part-00",
    // 此源只读取 SQLite 分片，无需解压其余约四万张图片和应用代码。
    include: (name) => /^kaogong\.db\.part-\d+$/.test(name),
  });
}

// 两个行测脚本必须校验并复用同一份国考、省考资料。
export function ensureGwyZhenti(targetDir) {
  return ensureRepoReady("https://github.com/ProfessorZhi/gwy-zhenti.git", targetDir, {
    branch: "main",
    checkPath: ["国考", "省考"],
    include: (name) => /^(国考|省考|图片)\//.test(name),
  });
}
