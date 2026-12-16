import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import { ensureGongkaoNaoku, ensureGwyZhenti, ensureRepoReady } from "../scripts/_repo-fetch.mjs";

// 生成仅含测试文本的 GitHub 风格压缩包。用 ZIP64 结尾模拟超过 65,535 条目的原卷库。
function archive(names, zip64 = false) {
  const records = [];
  const entries = [];
  let offset = 0;
  for (const rel of names) {
    const name = Buffer.from(`repo-branch/${rel}`);
    const data = Buffer.from(rel);
    const body = deflateRawSync(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(8, 8);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(body.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    header.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    entries.push(entry, name);
    records.push(header, name, body);
    offset += header.length + name.length + body.length;
  }
  const directory = Buffer.concat(entries);
  records.push(directory);
  if (zip64) {
    const extended = Buffer.alloc(56);
    extended.writeUInt32LE(0x06064b50);
    extended.writeBigUInt64LE(44n, 4);
    extended.writeBigUInt64LE(BigInt(names.length), 24);
    extended.writeBigUInt64LE(BigInt(names.length), 32);
    extended.writeBigUInt64LE(BigInt(directory.length), 40);
    extended.writeBigUInt64LE(BigInt(offset), 48);
    const locator = Buffer.alloc(20);
    locator.writeUInt32LE(0x07064b50);
    locator.writeBigUInt64LE(BigInt(offset + directory.length), 8);
    locator.writeUInt32LE(1, 16);
    records.push(extended, locator);
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(zip64 ? 0xffff : names.length, 8);
  end.writeUInt16LE(zip64 ? 0xffff : names.length, 10);
  end.writeUInt32LE(zip64 ? 0xffffffff : directory.length, 12);
  end.writeUInt32LE(zip64 ? 0xffffffff : offset, 16);
  return Buffer.concat([...records, end]);
}

function fixture(t, respond) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "gongkao-repo-test-"));
  const mirror = process.env.GONGKAO_GITHUB_MIRROR;
  process.env.GONGKAO_GITHUB_MIRROR = "https://mirror.invalid/";
  t.after(() => {
    if (mirror === undefined) delete process.env.GONGKAO_GITHUB_MIRROR;
    else process.env.GONGKAO_GITHUB_MIRROR = mirror;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(url);
    return respond(url, requests.length);
  });
  return { dir: path.join(root, "repo"), requests };
}

const part = "kaogong.db.part-00";
const naoku = "https://mirror.invalid/https://github.com/jangviktor-web/GongkaoNaoku/archive/";

test("公考脑库首次请求 master，只解压题库分片，缓存可复用", async (t) => {
  const { dir, requests } = fixture(t, () => new Response(archive([part, "README.md"])));
  await ensureGongkaoNaoku(dir);
  await ensureGongkaoNaoku(dir);
  assert.deepEqual(requests, [naoku + "refs/heads/master.zip"]);
  assert.deepEqual(fs.readdirSync(dir), [part]);
  assert.equal(fs.readFileSync(path.join(dir, part), "utf8"), part);
});

test("分支 404 后立即使用 HEAD，不再猜测分支名", async (t) => {
  const { dir, requests } = fixture(t, (_, n) =>
    n === 1 ? new Response(null, { status: 404 }) : new Response(archive([part])));
  await ensureGongkaoNaoku(dir);
  assert.deepEqual(requests, [naoku + "refs/heads/master.zip", naoku + "HEAD.zip"]);
});

test("大原卷仓库使用 main，读取 ZIP64 并拒绝仅有国考的旧缓存", async (t) => {
  const papers = ["国考/行测.md", "省考/浙江/行测.md", "图片/图表.png"];
  const { dir, requests } = fixture(t, () => new Response(archive(papers, true)));
  fs.mkdirSync(path.join(dir, "国考"), { recursive: true });
  await ensureGwyZhenti(dir);
  await ensureGwyZhenti(dir);
  assert.deepEqual(requests, ["https://mirror.invalid/https://github.com/ProfessorZhi/gwy-zhenti/archive/refs/heads/main.zip"]);
  for (const name of papers) assert.equal(fs.readFileSync(path.join(dir, name), "utf8"), name);
});

test("镜像返回损坏文件时丢弃半成品并直连 codeload", async (t) => {
  const damaged = archive([part, "kaogong.db.part-01"]);
  const second = damaged.lastIndexOf(Buffer.from("504b0102", "hex"));
  damaged[second + 16] ^= 1; // 第二个文件的 CRC 错误
  const { dir, requests } = fixture(t, (_, n) => new Response(n === 1 ? damaged : archive([part])));
  await ensureGongkaoNaoku(dir);
  assert.equal(requests[1], "https://codeload.github.com/jangviktor-web/GongkaoNaoku/zip/refs/heads/master");
  assert.deepEqual(fs.readdirSync(dir), [part]);
  assert.equal(fs.existsSync(dir + ".partial"), false);
});

test("所有线路 404 时提供仓库信息，不遗留可误用的缓存", async (t) => {
  const { dir, requests } = fixture(t, () => new Response(null, { status: 404 }));
  await assert.rejects(ensureGongkaoNaoku(dir), /GongkaoNaoku.*404.*分支/);
  assert.ok(requests.includes("https://codeload.github.com/jangviktor-web/GongkaoNaoku/zip/HEAD"));
  assert.equal(requests.length, new Set(requests).size);
  assert.equal(fs.existsSync(dir), false);
  assert.equal(fs.existsSync(dir + ".partial"), false);
});

test("未指定分支时直接请求上游 HEAD，越界路径不能写入", async (t) => {
  const { dir, requests } = fixture(t, () => new Response(archive(["../../outside", "valid"])));
  await assert.rejects(ensureRepoReady("https://github.com/test/repo.git", dir, { checkPath: "valid" }), /路径不合法/);
  assert.equal(requests[0], "https://mirror.invalid/https://github.com/test/repo/archive/HEAD.zip");
  assert.equal(fs.existsSync(path.join(dir, "..", "outside")), false);
});
