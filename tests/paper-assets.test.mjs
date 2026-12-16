import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// 只在测试目录构造一份恰好达到解析器最低题量的合成卷，不需要下载真实题库。
function makePaper() {
  const modules = ["常识判断", "言语理解", "数量关系", "判断推理"];
  const ranges = modules.map((name, i) => `| ${name} | 20 | ${i * 20 + 1}-${i * 20 + 20} |`);
  const questions = Array.from({ length: 80 }, (_, i) => [
    `### 第 ${i + 1} 题`,
    `这是图片路径测试的第 ${i + 1} 个样本。`,
    i === 0 ? "![测试图片](fixture.png)" : "",
    "A. 甲", "B. 乙", "C. 丙", "D. 丁",
    "<details>", "**参考答案**", "A", "**解析**",
    "这是用于本地回归测试的占位解析。", "</details>",
  ].join("\n"));
  return [
    "# 2026年国考行测测试卷", "<!-- gwy:overview:start -->",
    ...ranges, "<!-- gwy:overview:end -->", "## 题目", ...questions,
  ].join("\n");
}

test("桌面版使用自定义图片目录，校验与清理后仍可读取，失败时保留已有图片", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "gongkao-assets-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cache = path.join(root, "_tmp_complete_papers", "gwy-zhenti");
  const folder = path.join(cache, "国考", "2026");
  fs.mkdirSync(folder, { recursive: true });
  fs.mkdirSync(path.join(cache, "省考"));
  const image = path.join(folder, "fixture.png");
  const contents = Buffer.from("png-fixture");
  fs.writeFileSync(image, contents);
  fs.writeFileSync(path.join(folder, "行测.md"), makePaper());
  const assets = path.join(root, "客户端数据", "图片");
  const script = fileURLToPath(new URL("../scripts/build-complete-papers.mjs", import.meta.url));
  const build = () => spawnSync(process.execPath, [script, "--keep-tmp"], {
    env: {
      ...process.env,
      GONGKAO_DB_PATH: path.join(root, "test.db"),
      GONGKAO_TMP_DIR: root,
      GONGKAO_ASSETS_DIR: assets,
    },
    encoding: "utf8",
    windowsHide: true,
    timeout: 10000,
  });
  const first = build();
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const report = JSON.parse(fs.readFileSync(path.join(root, "complete-papers-manifest.json"), "utf8"));
  assert.equal(report.verificationAudit.diskAssets.verifiedOnDisk, 1);
  assert.equal(report.verificationAudit.diskAssets.missingOnDisk, 0);
  const saved = fs.readdirSync(assets, { recursive: true }).find((f) => f.endsWith(".png"));
  assert.deepEqual(fs.readFileSync(path.join(assets, saved)), contents);
  fs.unlinkSync(image);
  const second = build();
  assert.equal(second.status, 1);
  assert.match(second.stderr, /缺失本地图片文件/);
  assert.deepEqual(fs.readFileSync(path.join(assets, saved)), contents);
});
