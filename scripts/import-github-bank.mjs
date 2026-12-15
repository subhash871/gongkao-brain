#!/usr/bin/env node
/**
 * 考公智脑 · GitHub 开源行测真题抓取、解析与 SQLite 导入脚本
 *
 * 零外部依赖：仅使用 Node.js 内置 fetch、node:fs、node:path、node:sqlite。
 *
 * 数据来源（全部为真实可访问的公开 GitHub 仓库）：
 *   1. ProfessorZhi/gwy-zhenti        — 2008–2026 国考/省考行测真题 Markdown 库
 *   2. ERRRC/kaogongzhentizhengliu    — CC BY-NC 4.0 深度标注真题库（判断推理 & 资料分析）
 *   3. ERRRC/xingcezhenti             — 2025–2026 国考/省考分模块原题库（非商用学习引用）
 *
 * 用法：
 *   node scripts/import-github-bank.mjs              # 实时从 GitHub 抓取、落盘 JSON 并导入 SQLite
 *   node scripts/import-github-bank.mjs --from-json  # 离线模式：从已有 github-questions.json 幂等导入 SQLite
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
const QUESTIONS_JSON_PATH = path.join(OPEN_BANK_DIR, "github-questions.json");
const SOURCES_JSON_PATH = path.join(OPEN_BANK_DIR, "question-sources.json");
const DB_PATH = path.join(DATA_DIR, "gongkao-brain.db");

const OPTION_KEYS = ["A", "B", "C", "D"];
const VALID_MODULES = ["zhengzhi", "changshi", "yanyu", "shuliang", "panduan", "ziliao"];

// ==================== 真实公开 GitHub 仓库配置 ====================

const REPO_META = {
  "ProfessorZhi/gwy-zhenti": {
    repo: "ProfessorZhi/gwy-zhenti",
    url: "https://github.com/ProfessorZhi/gwy-zhenti",
    branch: "main",
    license: "Non-Commercial Study & Research Only (see README.md)",
    licenseNotes: "仅限个人学习与研究使用，不得用于商业用途；试题著作权归原权利人所有。",
    shortTag: "ProfessorZhi/gwy-zhenti",
  },
  "ERRRC/kaogongzhentizhengliu": {
    repo: "ERRRC/kaogongzhentizhengliu",
    url: "https://github.com/ERRRC/kaogongzhentizhengliu",
    branch: "main",
    license: "CC BY-NC 4.0",
    licenseNotes: "仓库自创考点体系与深度标注（推理链/最快解法/易错点/母题抽象）采用 CC BY-NC 4.0 许可，需署名且非商业使用。",
    shortTag: "ERRRC/kaogongzhentizhengliu · CC BY-NC 4.0",
  },
  "ERRRC/xingcezhenti": {
    repo: "ERRRC/xingcezhenti",
    url: "https://github.com/ERRRC/xingcezhenti",
    branch: "main",
    license: "Terms of Use — Non-Commercial Only (see LICENSE)",
    licenseNotes: "仅授权个人学习备考与注明来源的少量学习交流引用，禁止商用与整库分发。",
    shortTag: "ERRRC/xingcezhenti",
  },
};

const PROFESSOR_ZHI_PAPERS = [
  // 2019–2026 国考真题卷（副省级 / 地市级 / 行政执法）
  { path: "国考/2026/行测-副省级.md", code: "2026gk-fs", label: "2026国考(副省级)" },
  { path: "国考/2026/行测-地市级.md", code: "2026gk-ds", label: "2026国考(地市级)" },
  { path: "国考/2026/行测-行政执法.md", code: "2026gk-zf", label: "2026国考(行政执法)" },
  { path: "国考/2025/行测-副省级.md", code: "2025gk-fs", label: "2025国考(副省级)" },
  { path: "国考/2025/行测-地市级.md", code: "2025gk-ds", label: "2025国考(地市级)" },
  { path: "国考/2025/行测-行政执法.md", code: "2025gk-zf", label: "2025国考(行政执法)" },
  { path: "国考/2024/行测-副省级.md", code: "2024gk-fs", label: "2024国考(副省级)" },
  { path: "国考/2024/行测-地市级.md", code: "2024gk-ds", label: "2024国考(地市级)" },
  { path: "国考/2024/行测-行政执法.md", code: "2024gk-zf", label: "2024国考(行政执法)" },
  { path: "国考/2023/行测-副省级.md", code: "2023gk-fs", label: "2023国考(副省级)" },
  { path: "国考/2023/行测-地市级.md", code: "2023gk-ds", label: "2023国考(地市级)" },
  { path: "国考/2023/行测-行政执法.md", code: "2023gk-zf", label: "2023国考(行政执法)" },
  { path: "国考/2022/行测-副省级.md", code: "2022gk-fs", label: "2022国考(副省级)" },
  { path: "国考/2022/行测-地市级.md", code: "2022gk-ds", label: "2022国考(地市级)" },
  { path: "国考/2022/行测-行政执法.md", code: "2022gk-zf", label: "2022国考(行政执法)" },
  { path: "国考/2021/行测-副省级.md", code: "2021gk-fs", label: "2021国考(副省级)" },
  { path: "国考/2021/行测-地市级.md", code: "2021gk-ds", label: "2021国考(地市级)" },
  { path: "国考/2020/行测-副省级.md", code: "2020gk-fs", label: "2020国考(副省级)" },
  { path: "国考/2020/行测-地市级.md", code: "2020gk-ds", label: "2020国考(地市级)" },
  { path: "国考/2019/行测-副省级.md", code: "2019gk-fs", label: "2019国考(副省级)" },
  { path: "国考/2019/行测-地市级.md", code: "2019gk-ds", label: "2019国考(地市级)" },
  // 2024–2026 重点自主命题省考 & 全国联考真题卷
  { path: "省考/浙江/2026/行测-A类.md", code: "2026zj-a", label: "2026省考(浙江A类)" },
  { path: "省考/浙江/2026/行测-B类.md", code: "2026zj-b", label: "2026省考(浙江B类)" },
  { path: "省考/浙江/2025/行测-A类.md", code: "2025zj-a", label: "2025省考(浙江A类)" },
  { path: "省考/浙江/2024/行测-A类.md", code: "2024zj-a", label: "2024省考(浙江A类)" },
  { path: "省考/江苏/2025/行测-A类.md", code: "2025js-a", label: "2025省考(江苏A类)" },
  { path: "省考/江苏/2025/行测-B类.md", code: "2025js-b", label: "2025省考(江苏B类)" },
  { path: "省考/江苏/2024/行测-A类.md", code: "2024js-a", label: "2024省考(江苏A类)" },
  { path: "省考/广东/2026/行测-统考.md", code: "2026gd", label: "2026省考(广东)" },
  { path: "省考/广东/2025/行测-统考.md", code: "2025gd", label: "2025省考(广东)" },
  { path: "省考/广东/2024/行测-统考.md", code: "2024gd", label: "2024省考(广东)" },
  { path: "省考/山东/2025/行测-统考.md", code: "2025sd", label: "2025省考(山东)" },
  { path: "省考/山东/2024/行测-统考.md", code: "2024sd", label: "2024省考(山东)" },
  { path: "省考/河南/2026/行测-统考.md", code: "2026hn", label: "2026省考(河南)" },
  { path: "省考/河南/2025/行测-统考.md", code: "2025hn", label: "2025省考(河南)" },
  { path: "省考/河南/2024/行测-统考.md", code: "2024hn", label: "2024省考(河南)" },
  { path: "省考/四川/2026/行测-选调生.md", code: "2026sc", label: "2026省考(四川选调)" },
  { path: "省考/四川/2025/行测-选调生.md", code: "2025sc", label: "2025省考(四川选调)" },
  { path: "省考/四川/2024/行测-统考.md", code: "2024sc", label: "2024省考(四川)" },
  { path: "省考/安徽/2026/行测-统考.md", code: "2026ah", label: "2026省考(安徽)" },
  { path: "省考/安徽/2025/行测-统考.md", code: "2025ah", label: "2025省考(安徽)" },
  { path: "省考/安徽/2024/行测-统考.md", code: "2024ah", label: "2024省考(安徽)" },
  { path: "省考/辽宁/2026/行测-统考.md", code: "2026ln", label: "2026省考(辽宁)" },
  { path: "省考/辽宁/2025/行测-统考.md", code: "2025ln", label: "2025省考(辽宁)" },
  { path: "省考/湖北/2026/行测-统考.md", code: "2026hb", label: "2026省考(湖北)" },
  { path: "省考/湖北/2025/行测-统考.md", code: "2025hb", label: "2025省考(湖北)" },
  { path: "省考/湖北/2024/行测-统考.md", code: "2024hb", label: "2024省考(湖北)" },
  { path: "省考/湖南/2026/行测-统考.md", code: "2026hunan", label: "2026省考(湖南)" },
  { path: "省考/湖南/2025/行测-统考.md", code: "2025hunan", label: "2025省考(湖南)" },
  { path: "省考/北京/2025/行测-统考.md", code: "2025bj", label: "2025省考(北京)" },
  { path: "省考/北京/2024/行测-统考.md", code: "2024bj", label: "2024省考(北京)" },
  { path: "省考/上海/2026/行测-统考.md", code: "2026sh", label: "2026省考(上海)" },
  { path: "省考/上海/2025/行测-A类.md", code: "2025sh-a", label: "2025省考(上海A类)" },
  { path: "省考/深圳/2025/行测-统考.md", code: "2025sz", label: "2025省考(深圳)" },
  { path: "省考/福建/2026/行测-统考.md", code: "2026fj", label: "2026省考(福建)" },
  { path: "省考/重庆/2026/行测-统考.md", code: "2026cq", label: "2026省考(重庆)" },
  { path: "省考/陕西/2026/行测-统考.md", code: "2026sn", label: "2026省考(陕西)" },
  { path: "省考/云南/2026/行测-统考.md", code: "2026yn", label: "2026省考(云南)" },
  { path: "省考/江西/2026/行测-统考.md", code: "2026jx", label: "2026省考(江西)" },
  { path: "省考/河北/2026/行测-统考.md", code: "2026hebei", label: "2026省考(河北)" },
  { path: "省考/广西/2026/行测-统考.md", code: "2026gx", label: "2026省考(广西)" },
  { path: "省考/贵州/2026/行测-统考.md", code: "2026gz", label: "2026省考(贵州)" },
  { path: "省考/黑龙江/2026/行测-统考.md", code: "2026hlj", label: "2026省考(黑龙江)" },
  { path: "省考/山西/2026/行测-统考.md", code: "2026sx", label: "2026省考(山西)" },
  { path: "省考/吉林/2026/行测-统考.md", code: "2026jl", label: "2026省考(吉林)" },
  { path: "省考/天津/2026/行测-统考.md", code: "2026tj", label: "2026省考(天津)" },
  // 2023–2025 补充多省真题卷（大幅丰富纯文本资料分析与数量/判断真题池）
  { path: "省考/浙江/2025/行测-B类.md", code: "2025zj-b", label: "2025省考(浙江B类)" },
  { path: "省考/浙江/2024/行测-B类.md", code: "2024zj-b", label: "2024省考(浙江B类)" },
  { path: "省考/浙江/2023/行测-A类.md", code: "2023zj-a", label: "2023省考(浙江A类)" },
  { path: "省考/江苏/2024/行测-B类.md", code: "2024js-b", label: "2024省考(江苏B类)" },
  { path: "省考/江苏/2023/行测-A类.md", code: "2023js-a", label: "2023省考(江苏A类)" },
  { path: "省考/山东/2023/行测-统考.md", code: "2023sd", label: "2023省考(山东)" },
  { path: "省考/河南/2023/行测-统考.md", code: "2023hn", label: "2023省考(河南)" },
  { path: "省考/四川/2023/行测-统考.md", code: "2023sc", label: "2023省考(四川)" },
  { path: "省考/湖北/2023/行测-统考.md", code: "2023hb", label: "2023省考(湖北)" },
  { path: "省考/安徽/2023/行测-统考.md", code: "2023ah", label: "2023省考(安徽)" },
  { path: "省考/湖南/2023/行测-统考.md", code: "2023hunan", label: "2023省考(湖南)" },
  { path: "省考/福建/2025/行测-统考.md", code: "2025fj", label: "2025省考(福建)" },
  { path: "省考/重庆/2025/行测-统考.md", code: "2025cq", label: "2025省考(重庆)" },
  { path: "省考/陕西/2025/行测-统考.md", code: "2025sn", label: "2025省考(陕西)" },
  { path: "省考/云南/2025/行测-统考.md", code: "2025yn", label: "2025省考(云南)" },
  { path: "省考/江西/2025/行测-统考.md", code: "2025jx", label: "2025省考(江西)" },
  { path: "省考/河北/2025/行测-统考.md", code: "2025hebei", label: "2025省考(河北)" },
  { path: "省考/贵州/2025/行测-统考.md", code: "2025gz", label: "2025省考(贵州)" },
  { path: "省考/黑龙江/2025/行测-统考.md", code: "2025hlj", label: "2025省考(黑龙江)" },
  { path: "省考/广西/2025/行测-统考.md", code: "2025gx", label: "2025省考(广西)" },
  { path: "省考/山西/2025/行测-统考.md", code: "2025sx", label: "2025省考(山西)" },
  { path: "省考/天津/2025/行测-统考.md", code: "2025tj", label: "2025省考(天津)" },
  { path: "省考/辽宁/2024/行测-统考.md", code: "2024ln", label: "2024省考(辽宁)" },
  { path: "省考/福建/2024/行测-统考.md", code: "2024fj", label: "2024省考(福建)" },
  { path: "省考/陕西/2024/行测-统考.md", code: "2024sn", label: "2024省考(陕西)" },
  { path: "省考/重庆/2024/行测-统考.md", code: "2024cq", label: "2024省考(重庆)" },
  { path: "省考/云南/2024/行测-统考.md", code: "2024yn", label: "2024省考(云南)" },
];

const KAOGONG_MOCS = [
  // 判断推理（CC BY-NC 4.0 深度标注 · 逻辑判断 / 类比推理 / 定义判断高频母题）
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/加强论证-补充论据（解释因果机制）.md", maxNotes: 18 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/削弱论证-因果倒置.md", maxNotes: 15 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/翻译推理-逆否规则（否后必否前）.md", maxNotes: 15 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/削弱论证-拆桥（切断论据与论点的联系）.md", maxNotes: 10 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/加强论证-补充论据（只有论点无论据型）.md", maxNotes: 8 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/削弱论证-他因削弱（另有他因）.md", maxNotes: 8 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/加强论证-补充论据（论点论据话题一致型）.md", maxNotes: 8 },
  { module: "panduan", path: "20-考点/判断推理/逻辑判断/加强论证-补充论据（解释原因）.md", maxNotes: 8 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/语义关系-反义关系.md", maxNotes: 12 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/语义关系-近义关系.md", maxNotes: 12 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/逻辑关系-交叉关系.md", maxNotes: 10 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/语义关系-近义.md", maxNotes: 6 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/语义关系-并列关系（矛盾关系与反对关系辨析）.md", maxNotes: 6 },
  { module: "panduan", path: "20-考点/判断推理/类比推理/逻辑关系-并列关系（反对关系与矛盾关系辨析）.md", maxNotes: 6 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要素对应（选非题）.md", maxNotes: 32 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要件对照（选非题）.md", maxNotes: 22 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要件对应（选非题）.md", maxNotes: 18 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要素对应.md", maxNotes: 20 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-关键词定位（选非题）.md", maxNotes: 14 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要件比对（选非题）.md", maxNotes: 12 },
  { module: "panduan", path: "20-考点/判断推理/定义判断/单定义-要件匹配（选非题）.md", maxNotes: 12 },
  // 资料分析（CC BY-NC 4.0 深度标注 · 仅采纳纯文字完整材料）
  { module: "ziliao", path: "20-考点/资料分析/比重/基期比重计算.md", maxNotes: 30 },
  { module: "ziliao", path: "20-考点/资料分析/比重/现期比重计算.md", maxNotes: 28 },
  { module: "ziliao", path: "20-考点/资料分析/比重/现期比重比较.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/比重/现期比重计算（部分÷整体）.md", maxNotes: 8 },
  { module: "ziliao", path: "20-考点/资料分析/比重/两期比重差（比重变化量）.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/增长/增长量比较.md", maxNotes: 25 },
  { module: "ziliao", path: "20-考点/资料分析/增长/基期量计算.md", maxNotes: 22 },
  { module: "ziliao", path: "20-考点/资料分析/增长/年均增长量计算.md", maxNotes: 14 },
  { module: "ziliao", path: "20-考点/资料分析/增长/基期量计算（同比下降型）.md", maxNotes: 8 },
  { module: "ziliao", path: "20-考点/资料分析/增长/增长量计算（已知现期量与同比增速）.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/增长/隔年（间隔）增长率.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/增长/同比增长率比较.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/倍数/基期倍数计算.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/倍数/现期倍数计算.md", maxNotes: 10 },
  { module: "ziliao", path: "20-考点/资料分析/平均数/现期平均数计算.md", maxNotes: 8 },
  { module: "ziliao", path: "20-考点/资料分析/平均数/基期平均数计算.md", maxNotes: 8 },
];

const ERRRC_XINGCE_FILES = [
  // 01-政治理论（2025-2026 国省考全覆盖，补齐新大纲政治理论海量真题）
  { module: "zhengzhi", path: "01-政治理论/2026年福建省公务员录用考试《行测》题（网友回忆版）.md", code: "2026fj-zz", label: "2026省考(福建)" },
  { module: "zhengzhi", path: "01-政治理论/2026年广东省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gd-zz", label: "2026省考(广东)" },
  { module: "zhengzhi", path: "01-政治理论/2026年河南省公务员录用考试《行测》题（网友回忆版）.md", code: "2026hn-zz", label: "2026省考(河南)" },
  { module: "zhengzhi", path: "01-政治理论/2026年湖北省公务员录用考试《行测》题（网友回忆版）.md", code: "2026hb-zz", label: "2026省考(湖北)" },
  { module: "zhengzhi", path: "01-政治理论/2026年湖南省公务员录用考试《行测》题（网友回忆版）.md", code: "2026hunan-zz", label: "2026省考(湖南)" },
  { module: "zhengzhi", path: "01-政治理论/2026年安徽省公务员录用考试《行测》题（网友回忆版）.md", code: "2026ah-zz", label: "2026省考(安徽)" },
  { module: "zhengzhi", path: "01-政治理论/2026年辽宁省公务员录用考试《行测》题（网友回忆版）.md", code: "2026ln-zz", label: "2026省考(辽宁)" },
  { module: "zhengzhi", path: "01-政治理论/2026年重庆市公务员录用考试《行测》题（网友回忆版）.md", code: "2026cq-zz", label: "2026省考(重庆)" },
  { module: "zhengzhi", path: "01-政治理论/2026年陕西省公务员录用考试《行测》题（网友回忆版）.md", code: "2026sn-zz", label: "2026省考(陕西)" },
  { module: "zhengzhi", path: "01-政治理论/2026年云南省公务员录用考试《行测》题（网友回忆版）.md", code: "2026yn-zz", label: "2026省考(云南)" },
  { module: "zhengzhi", path: "01-政治理论/2026年江西省公务员录用考试《行测》题（网友回忆版）.md", code: "2026jx-zz", label: "2026省考(江西)" },
  { module: "zhengzhi", path: "01-政治理论/2026年河北省公务员录用考试《行测》题（网友回忆版）.md", code: "2026hebei-zz", label: "2026省考(河北)" },
  { module: "zhengzhi", path: "01-政治理论/2026年上海市公务员录用考试《行测》题（网友回忆版）.md", code: "2026sh-zz", label: "2026省考(上海)" },
  { module: "zhengzhi", path: "01-政治理论/2026年四川省考-选调公务员录用考试《行测》试题（网友回忆版）.md", code: "2026sc-zz", label: "2026省考(四川选调)" },
  { module: "zhengzhi", path: "01-政治理论/2026年黑龙江公务员录用考试《行测》题（网友回忆版）.md", code: "2026hlj-zz", label: "2026省考(黑龙江)" },
  { module: "zhengzhi", path: "01-政治理论/2026年广西区考公务员录用考试《行测》题（网友回忆版）.md", code: "2026gx-zz", label: "2026省考(广西)" },
  { module: "zhengzhi", path: "01-政治理论/2026年贵州省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gz-zz", label: "2026省考(贵州)" },
  { module: "zhengzhi", path: "01-政治理论/2025年江苏省公务员录用考试《行测》题（A类）（网友回忆版）.md", code: "2025js-zz", label: "2025省考(江苏A类)" },
  { module: "zhengzhi", path: "01-政治理论/2025年山东省公务员录用考试《行测》试题（网友回忆版）.md", code: "2025sd-zz", label: "2025省考(山东)" },
  { module: "zhengzhi", path: "01-政治理论/2025年上海市公务员录用考试《行测》题（A类）（网友回忆版）.md", code: "2025sh-zz", label: "2025省考(上海A类)" },
  // 02-常识判断
  { module: "changshi", path: "02-常识判断/2026年福建省公务员录用考试《行测》题（网友回忆版）.md", code: "2026fj-cs", label: "2026省考(福建)" },
  { module: "changshi", path: "02-常识判断/2026年广东省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gd-cs", label: "2026省考(广东)" },
  { module: "changshi", path: "02-常识判断/2026年上海市公务员录用考试《行测》题（网友回忆版）.md", code: "2026sh-cs", label: "2026省考(上海)" },
  { module: "changshi", path: "02-常识判断/2026年四川省考-选调公务员录用考试《行测》试题（网友回忆版）.md", code: "2026sc-cs", label: "2026省考(四川选调)" },
  { module: "changshi", path: "02-常识判断/2026年天津市公务员录用考试《行测》题（网友回忆版）.md", code: "2026tj-cs", label: "2026省考(天津)" },
  { module: "changshi", path: "02-常识判断/2026年吉林省公务员录用考试《行测》题（网友回忆版）.md", code: "2026jl-cs", label: "2026省考(吉林)" },
  { module: "changshi", path: "02-常识判断/2026年内蒙古公务员录用考试《行测》题（网友回忆版）.md", code: "2026nm-cs", label: "2026省考(内蒙古)" },
  // 03-言语理解与表达
  { module: "yanyu", path: "03-言语理解与表达/2026年广东省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gd-yy", label: "2026省考(广东)" },
  { module: "yanyu", path: "03-言语理解与表达/2026年上海市公务员录用考试《行测》题（网友回忆版）.md", code: "2026sh-yy", label: "2026省考(上海)" },
  { module: "yanyu", path: "03-言语理解与表达/2026年四川省考-选调公务员录用考试《行测》试题（网友回忆版）.md", code: "2026sc-yy", label: "2026省考(四川选调)" },
  { module: "yanyu", path: "03-言语理解与表达/2026年天津市公务员录用考试《行测》题（网友回忆版）.md", code: "2026tj-yy", label: "2026省考(天津)" },
  { module: "yanyu", path: "03-言语理解与表达/2026年吉林省公务员录用考试《行测》题（网友回忆版）.md", code: "2026jl-yy", label: "2026省考(吉林)" },
  { module: "yanyu", path: "03-言语理解与表达/2026年内蒙古公务员录用考试《行测》题（网友回忆版）.md", code: "2026nm-yy", label: "2026省考(内蒙古)" },
  // 04-数量关系
  { module: "shuliang", path: "04-数量关系/2026年广东省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gd-sl", label: "2026省考(广东)" },
  { module: "shuliang", path: "04-数量关系/2026年上海市公务员录用考试《行测》题（网友回忆版）.md", code: "2026sh-sl", label: "2026省考(上海)" },
  { module: "shuliang", path: "04-数量关系/2026年四川省考-选调公务员录用考试《行测》试题（网友回忆版）.md", code: "2026sc-sl", label: "2026省考(四川选调)" },
  { module: "shuliang", path: "04-数量关系/2026年天津市公务员录用考试《行测》题（网友回忆版）.md", code: "2026tj-sl", label: "2026省考(天津)" },
  { module: "shuliang", path: "04-数量关系/2026年吉林省公务员录用考试《行测》题（网友回忆版）.md", code: "2026jl-sl", label: "2026省考(吉林)" },
  // 05-判断推理
  { module: "panduan", path: "05-判断推理/2026年广东省公务员录用考试《行测》题（网友回忆版）.md", code: "2026gd-pd", label: "2026省考(广东)" },
  { module: "panduan", path: "05-判断推理/2026年上海市公务员录用考试《行测》题（网友回忆版）.md", code: "2026sh-pd", label: "2026省考(上海)" },
  { module: "panduan", path: "05-判断推理/2026年四川省考-选调公务员录用考试《行测》试题（网友回忆版）.md", code: "2026sc-pd", label: "2026省考(四川选调)" },
  { module: "panduan", path: "05-判断推理/2026年天津市公务员录用考试《行测》题（网友回忆版）.md", code: "2026tj-pd", label: "2026省考(天津)" },
  { module: "panduan", path: "05-判断推理/2026年吉林省公务员录用考试《行测》题（网友回忆版）.md", code: "2026jl-pd", label: "2026省考(吉林)" },
];

// 各模块与各仓库的目标配额（总计 ~1,800 道真实开源真题，六大模块均衡饱满覆盖）
const TARGET_QUOTAS = {
  zhengzhi: { "ProfessorZhi/gwy-zhenti": 200, "ERRRC/xingcezhenti": 100 },
  changshi: { "ProfessorZhi/gwy-zhenti": 240, "ERRRC/xingcezhenti": 60 },
  yanyu: { "ProfessorZhi/gwy-zhenti": 260, "ERRRC/xingcezhenti": 60 },
  shuliang: { "ProfessorZhi/gwy-zhenti": 240, "ERRRC/xingcezhenti": 40 },
  panduan: { "ERRRC/kaogongzhentizhengliu": 180, "ProfessorZhi/gwy-zhenti": 100, "ERRRC/xingcezhenti": 40 },
  ziliao: { "ProfessorZhi/gwy-zhenti": 220, "ERRRC/kaogongzhentizhengliu": 60 },
};

// ==================== HTTP 与文本清洗工具 ====================

function rawUrl(repo, branch, filePath) {
  const encodedPath = filePath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `https://raw.githubusercontent.com/${repo}/${branch}/${encodedPath}`;
}

async function fetchTextWithRetry(url, retries = 5) {
  const headers = { "User-Agent": "gongkao-brain-open-bank-importer/2.0" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(url, { headers, signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * attempt + Math.floor(Math.random() * 350)));
      }
    }
  }
  console.warn(`[WARN] 抓取失败 (${url}): ${lastErr?.message || lastErr}`);
  return null;
}

async function mapConcurrent(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

function hasImageSyntax(text) {
  if (!text) return false;
  return /!\[[^\]]*\]\([^)]+\)|<img\b/i.test(text);
}

const VISUAL_DEPENDENCY_RE =
  /从所给的?四个选项中.{0,8}填入问号处|外表面展开图|多面体|三视图|正视图|俯视图|左视图|主视图|立体图形|平面拼合|六面体|纸盒|折叠而成|左图为|右图为|下图为|如图所示|如下表所示|以下柱状图|以下折线图|以下饼状图|下列饼状图|下列柱状图|下列折线图|统计图可知|统计图可得|定位统计图|定位统计表|定位表格|根据统计图|根据图表|见下图|见右图|见左图|图\s*[12①②]\s*中|图[①②③④⑤⑥]|图形推理/;

function hasVisualDependency(text) {
  if (!text) return false;
  return VISUAL_DEPENDENCY_RE.test(text);
}

function cleanText(raw) {
  if (!raw) return "";
  return raw
    .replace(/\r\n/g, "\n")
    // 将下划线填空标签转为统一横线
    .replace(/<ins>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/ins>/gi, "______")
    .replace(/<u>\s*(?:&nbsp;|\u00a0|_|\s)+\s*<\/u>/gi, "______")
    .replace(/(?:&nbsp;){4,}/gi, "______")
    .replace(/\u00a0{4,}/g, "______")
    // 清理常见 HTML 段落和格式标签（严格要求标签名后为空白或 >，避免误伤数学表达式如 a<b）
    .replace(/<\/p>\s*<p(?:\s+[^>]*)?>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:p|div|span|strong|b|em|i|u|ins|sup|sub|font)(?:\s+[^>]*)?>/gi, "")
    // 修正源站公式 OCR 偶发符号错别字
    .replace(/（π_1）/g, "（r1）")
    .replace(/（π_2）/g, "（r2）")
    .replace(/（7年间）/g, "（r间）")
    // 反转义 HTML 实体
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // 清理 Markdown 转义符号与标注图标
    .replace(/\\([~*_`[\]()#+-])/g, "$1")
    .replace(/\s*✅\s*/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/^[ \t\u3000]+/gm, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripOptionText(raw) {
  return cleanText(raw)
    .replace(/^[A-D]\s*[.、．:：]\s*/i, "")
    .replace(/\n+/g, " ")
    .trim();
}

function makeFingerprint(stem, options) {
  const normStem = stem
    .replace(/[\s\p{P}\p{S}]/gu, "")
    .slice(0, 64)
    .toLowerCase();
  const normOpts = options
    .map((o) => o.text.replace(/[\s\p{P}\p{S}]/gu, "").slice(0, 16).toLowerCase())
    .sort()
    .join("|");
  return `${normStem}::${normOpts}`;
}

function parseFrontmatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([^:]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1].trim();
    const val = kv[2].trim().replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return meta;
}

// ==================== 模块、题型分类与分析结构化 ====================

function mapModuleName(name) {
  if (!name) return null;
  if (name.includes("政治理论")) return "zhengzhi";
  if (name.includes("常识")) return "changshi";
  if (name.includes("言语")) return "yanyu";
  if (name.includes("数量")) return "shuliang";
  if (name.includes("判断")) return "panduan";
  if (name.includes("资料")) return "ziliao";
  return null;
}

function classifySubType(module, rawTag, stem, explanation) {
  const tag = `${rawTag || ""}`;
  const full = `${tag} ${stem} ${explanation.slice(0, 260)}`;

  if (module === "zhengzhi") {
    if (/唯物辩证|唯物论|辩证法|认识论|历史唯物|马克思主义哲学|矛盾的普遍性|矛盾的特殊性|量变与质变|真理尺度|价值尺度|辩证否定|扬弃|主次矛盾|感性认识|理性认识/.test(full))
      return "马哲原理";
    if (/政治经济学|商品的价值量|剩余价值|社会必要劳动时间|具体劳动|抽象劳动|价值尺度职能|马克思主义政治经济/.test(full))
      return "政治经济学";
    if (/党史|党建|自我革命|党的纪律|巡视|党章|延安|遵义|中央八项规定|全面从严治党/.test(full)) return "党建与党史";
    if (/新质生产力|高质量发展|财政政策|货币政策|宏观调控|金融|扩大内需|统一大市场|三农|农业强国|共同富裕|实体经济/.test(full))
      return "政策与经济理论";
    return "政治理论";
  }

  if (module === "changshi") {
    if (/行政处罚|行政复议|行政许可|行政强制|行政诉讼|公务员法|依法行政/.test(full)) return "行政法";
    if (/宪法|民法典|刑法|立法法|法律|违法|罪|权利|合同|继承|仲裁/.test(full)) return "法律常识";
    if (/航天|卫星|芯片|量子|基因|生物|物理|化学|医学|人工智能|科技|核能|能源|材料|大气/.test(full))
      return "科技常识";
    if (/诗|词|朝|汉|唐|宋|明|清|先秦|文物|典籍|书法|戏曲|非遗|历史|文化|民俗/.test(full)) return "人文历史";
    if (/地理|气候|河流|山脉|节气|洋流|高原|盆地|土壤|生态|自然资源/.test(full)) return "地理国情";
    if (/GDP|CPI|PPI|汇率|通胀|利率|财政|税收|市场|经济常识|消费/.test(full)) return "经济常识";
    return "综合常识";
  }

  if (module === "yanyu") {
    if (/排序|重新排列|语序/.test(stem) || /语句排序/.test(tag)) return "语句排序";
    if (/最适合填入|填入画横线|填入文中/.test(stem)) {
      if (stem.includes("依次填入") || /成语|实词|逻辑填空|选词填空/.test(tag) || optionsLookLikeWords(stem)) {
        return "逻辑填空";
      }
      return "语句填空";
    }
    if (/接下来最可能|最可能讲述|下文/.test(stem) || /接语/.test(tag)) return "接语选择";
    if (/标题/.test(stem) || /标题/.test(tag)) return "标题填入";
    if (/相符|不相符|正确|不正确|没有提及|未提及|推断|符合文意|不符合文意/.test(stem) || /细节/.test(tag))
      return "细节判断";
    if (/意在|旨在|启示|告诉我们|主要想说/.test(stem) || /意图/.test(tag)) return "意图判断";
    return "中心理解";
  }

  if (module === "shuliang") {
    // 优先信任原始考点标签，避免“种植面积”等词误判为几何题
    if (/和差倍比/.test(tag)) return "和差倍比";
    if (/工程/.test(tag)) return "工程问题";
    if (/行程|相遇|追及|流水/.test(tag)) return "行程问题";
    if (/经济利润/.test(tag)) return "经济利润";
    if (/排列组合/.test(tag)) return "排列组合";
    if (/概率/.test(tag)) return "概率问题";
    if (/几何/.test(tag)) return "几何问题";
    if (/容斥/.test(tag)) return "容斥问题";
    if (/最值|数列构造|抽屉/.test(tag)) return "最值构造";
    if (/年龄|日期|星期/.test(tag)) return "日期年龄";

    if (/工程|施工|合作完成|单独完成|工作效率/.test(full)) return "工程问题";
    if (/速度|路程|相遇|追及|环形跑道|顺水|逆水|行程/.test(full)) return "行程问题";
    if (/利润|售价|成本|折扣|盈利|亏损|打折|涨价|降价|进价/.test(full)) return "经济利润";
    if (/排列|组合|多少种|排法|相邻|不相邻|选出|分配方案/.test(full)) return "排列组合";
    if (/概率|随机|抽奖|战胜|至少有一次/.test(full)) return "概率问题";
    if (/几何|周长|体积|表面积|半径|直径|三角形|正方形|长方形|矩形|圆柱|圆锥|正方体|长方体/.test(full))
      return "几何问题";
    if (/容斥|都参与|都不参与|至少参加|交集/.test(full)) return "容斥问题";
    if (/至少|至多|最多|最少|最值|数列构造|抽屉/.test(full)) return "最值构造";
    if (/星期|日期|年龄/.test(full)) return "日期年龄";
    if (/和差倍比|倍数|方程|公顷|人数/.test(full)) return "和差倍比";
    return "数学运算";
  }

  if (module === "panduan") {
    if (/定义判断|单定义|多定义/.test(tag) || /根据上述定义|下列属于|下列不属于|下列符合|下列不符合/.test(stem)) {
      if (/根据上述定义|定义/.test(stem)) return "定义判断";
    }
    if (/类比推理|语义关系|逻辑关系|语法关系|对应关系/.test(tag) || /^[^。？！\n]{2,20}[：:][^。？！\n]{2,20}$/.test(stem.trim())) {
      return "类比推理";
    }
    if (/削弱|质疑|反驳/.test(stem) || /削弱/.test(tag)) return "削弱论证";
    if (/加强|支持|前提|假设/.test(stem) || /加强/.test(tag)) return "加强论证";
    if (/翻译推理|逆否|推出|由此可以推出|不能推出/.test(full)) return "翻译推理";
    return "逻辑推理";
  }

  if (module === "ziliao") {
    if (/两期比重|比重差|比重比上年|比重较上年|百分点/.test(full) && /比重|占比/.test(full)) return "两期比重";
    if (/基期比重/.test(full)) return "基期比重";
    if (/现期比重|占.*比重|占比/.test(full)) return "现期比重";
    if (/混合增长率|混合增速/.test(full)) return "混合增长率";
    if (/间隔增长率|隔年.*增长率|间隔基期/.test(full)) return "间隔增长率";
    if (/平均数|月均|日均|人均|每手|每件|户均/.test(full)) return "平均数计算";
    if (/增长量|同比增量|同比增加.*(万|亿|吨|元|件)/.test(full)) return "增长量计算";
    if (/基期量|基期计算|基期和差/.test(full)) return "基期量计算";
    if (/增长率|同比增速|增幅|降幅/.test(full)) return "增长率计算";
    if (/倍数|比值/.test(full)) return "倍数与比值";
    return "综合分析";
  }

  return "综合专项";
}

function optionsLookLikeWords(stem) {
  return /填入画横线部分最恰当/.test(stem) && stem.includes("______");
}

function refineYanyuSubType(subType, options) {
  if (subType === "语句填空" && options.every((o) => o.text.length <= 12 && !/[，。；？！]/.test(o.text))) {
    return "逻辑填空";
  }
  return subType;
}

function estimateStandardTime(module, subType) {
  const map = {
    zhengzhi: 40,
    changshi: 35,
    yanyu: subType === "逻辑填空" ? 45 : subType === "语句排序" ? 60 : 55,
    shuliang: 75,
    panduan: subType === "类比推理" ? 40 : subType === "定义判断" ? 55 : 60,
    ziliao: 70,
  };
  return map[module] ?? 55;
}

function estimateDifficulty(module, subType, stem, explanation) {
  if (module === "shuliang") {
    if (/排列组合|概率|几何|最值/.test(subType)) return 4;
    return 3;
  }
  if (module === "ziliao") {
    if (/两期比重|间隔增长率|混合增长率|综合分析/.test(subType)) return 4;
    return 3;
  }
  if (module === "panduan") {
    if (/削弱论证|加强论证|翻译推理/.test(subType)) return 4;
    if (/类比推理/.test(subType)) return 2;
    return 3;
  }
  if (stem.length > 260 || explanation.length > 750) return 4;
  if (module === "changshi" && stem.length < 100) return 2;
  return 3;
}

function isSelectFalseStem(stem) {
  return /不正确|不准确|不属于|不符合|错误的是|有误的是|未提及|没有提及|不能推出|最不能/.test(stem);
}

function extractTriggerKeywords(module, subType, rawTag, stem, explanation) {
  const kws = new Set();
  kws.add(subType);

  if (isSelectFalseStem(stem)) {
    const m = stem.match(/不正确|不准确|不属于|不符合|错误的是|有误的是|未提及|没有提及|不能推出|最不能/);
    if (m) kws.add(`选非:${m[0]}`);
  }

  if (rawTag) {
    for (const part of rawTag.split(/[、,，/—\-·\s]+/)) {
      const p = part.trim();
      if (p.length >= 2 && p.length <= 14 && !/^\d+$/.test(p) && p !== "其他句式" && p !== "其他建设") {
        kws.add(p);
      }
      if (kws.size >= 4) break;
    }
  }

  // 从题干中提取高信息量实体词（如引号内、书名号内或高频考法信号词）
  for (const m of stem.matchAll(/[《“]([^》”]{2,12})[》”]/g)) {
    kws.add(m[1]);
    if (kws.size >= 5) break;
  }

  const cuePatterns = {
    zhengzhi: /高质量发展|新质生产力|中国式现代化|人民至上|全过程人民民主|自我革命|五年规划|财政政策|货币政策|粮食安全|文化强国|农业强国|矛盾|辩证|价值|真理/g,
    changshi: /行政处罚|行政强制|行政复议|立法法|民法典|宪法|量子|航天|人工智能|碳中和|CPI|PPI|GDP|利率|汇率/g,
    yanyu: /然而|但是|不过|其实|事实上|因此|所以|唯有|必须|亟须|不仅|而且/g,
    shuliang: /效率|相遇|追及|利润|成本|概率|排列|组合|至少|至多|面积|体积|倍/g,
    panduan: /最能削弱|最能反驳|最能质疑|最能加强|最能支持|前提|假设|根据上述定义|由此可以推出/g,
    ziliao: /比重|占比|百分点|同比增速|同比增长|环比|月均|日均|人均|年均|基期|累计|超过|翻番/g,
  };

  const re = cuePatterns[module];
  if (re) {
    for (const m of `${stem} ${explanation.slice(0, 200)}`.matchAll(re)) {
      kws.add(m[0]);
      if (kws.size >= 5) break;
    }
  }

  return Array.from(kws).slice(0, 5);
}

function buildTrigger5s(module, subType, stem, explanation) {
  const negHint = isSelectFalseStem(stem) ? "先圈题干否定词（选非题），严防看反！" : "";
  const firstSentence = explanation.split(/[。\n]/).find((s) => s.trim().length >= 12)?.trim() || "";

  switch (module) {
    case "zhengzhi":
      return `${negHint}定位「${subType}」核心政策/原理表述，逐项核对主体、时间节点与核心定语（如“首要任务/根本保证/决定性作用”），排除张冠李戴与极端绝对项。`.trim();
    case "changshi":
      return `${negHint}「${subType}」快扫高频硬考点：优先核查法条主体权限、科技原理参数或历史时间先后，30 秒内果断排雷不恋战。`.trim();
    case "yanyu":
      if (subType === "逻辑填空") {
        return "先抓空格前后的对应词、并列/转折/解释关系及固定搭配，再比对选项词义侧重、轻重程度与感情色彩，切忌靠语感硬读。";
      }
      if (subType === "语句排序") {
        return "排序绝不硬读！先看首句特征（背景/定义优先，指代/转折/结论不做首句）排掉 2 项，再用指代词、关联词或话题一致捆绑秒杀。";
      }
      if (subType === "细节判断") {
        return `${negHint}采用“选项回原文定位”法，重点盯防偷换概念、无中生有、绝对化表述与因果倒置四大高频坑。`.trim();
      }
      return "一眼扫关联词骨架（转折后、因果结论、必要条件对策句），抓文段主题词与核心观点，排除背景引入与片面表述。";
    case "shuliang":
      return `识别为「${subType}」母题：先锁定核心等量关系或比例/赋值切入点，能代入排除或比例秒杀就绝不硬解复杂方程。`;
    case "panduan":
      if (subType === "定义判断") {
        return `${negHint}先切定义核心要件（主体、客体、条件/方式、目的/结果），优先用“主体/方式”两把快刀秒排干扰项。`.trim();
      }
      if (subType === "类比推理") {
        return "先造句锁定一级逻辑/语义关系（近反义、包含、交叉、对应、动宾），若剩余两项难分，立刻做词性、主客体或褒贬二级辨析。";
      }
      if (subType === "削弱论证") {
        return "先划论点与论据！论点论据话题跳跃优先找“拆桥”；论点为因果关系优先找“因果倒置/否定论点/另有他因”，速排无关项。";
      }
      if (subType === "加强论证") {
        return "先划论点与论据！论点论据概念不同优先找“搭桥”；话题一致或只有论点时找“补充论据/解释原因/排除他因”。";
      }
      return `${negHint}先翻译题干逻辑关联词（如果就→前推后，只有才→后推前），严格应用逆否等价与德摩根定律推演，杜绝日常直觉脑补。`.trim();
    case "ziliao":
      if (subType === "两期比重") {
        return "看到“比重较上年提高/降低X个百分点”，先比部分增速 a 与整体增速 b 定升降，再用 |Δ| < |a - b| 估幅度，避免硬算！";
      }
      if (subType === "混合增长率") {
        return "识别整体=部分1+部分2求增速：立刻用“混合居中不正中，偏向基期量大的一方”定区间，必要时线段法速算！";
      }
      if (subType === "间隔增长率") {
        return "时间跨两期（如2023较2021）→ 立刻套间隔增长率 r间 = r1 + r2 + r1×r2，算准 r1×r2 尾项再截位直除。";
      }
      if (subType === "增长量计算") {
        return "求增长量优先将增速 r 化为 1/n（百化分）：增长用 现期÷(n+1)，下降用 现期÷(n-1)，5 秒估算锁定区间！";
      }
      if (firstSentence.includes("可判定本题为")) {
        return `先看题干时间与主体定题型（${subType}），再回材料精准定位数据与单位，结合选项差距决定截两位还是截三位速算。`;
      }
      return `先圈题干时间节点、统计指标与单位，识别为「${subType}」后直接套对应公式，结合选项量级截位估算。`;
    default:
      return `${negHint}先定位题干关键信息与设问方向，再逐项排除干扰项。`.trim();
  }
}

function extractFastFormula(module, explanation) {
  if (module !== "shuliang" && module !== "ziliao") return undefined;
  // 提取解析中最具代表性的核心算式
  const lines = explanation.split(/\n+/);
  for (const line of lines) {
    const formulaMatches = [
      ...line.matchAll(
        /(?:公式[：:]\s*)?([A-Za-z0-9_\u4e00-\u9fa5()（）.\-%]+(?:\s*[=≈÷×+\-/<>]\s*[A-Za-z0-9_\u4e00-\u9fa5()（）.\-%^+]+){2,})/g
      ),
    ];
    for (const m of formulaMatches) {
      const f = m[1]
        .replace(/^(?:可得|则|故|即)?(?:所求|题目所求|增长量|基期量|比重|平均数)?\s*/g, "")
        .trim();
      if (f.length >= 8 && f.length <= 120 && /[=≈]/.test(f) && /\d/.test(f)) {
        return f;
      }
    }
  }
  return undefined;
}

function extractOptionTrapsFromExplanation(explanation, answer, options, selectFalse) {
  const found = { A: "", B: "", C: "", D: "" };
  const paragraphs = explanation
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // 1) 按段落匹配 “A项…” / “A、B两项…” / “C项正确，D项错误…” / “第X步：A项…”
  for (const para of paragraphs) {
    // 并列双选项开头，例如 “C项正确，D项错误，...” 或 “A、B两项错误，C项正确，...”
    const leadSegment = para.slice(0, 28);
    const mentionedInLead = [...leadSegment.matchAll(/([A-D])(?:\s*项|[、,，和与](?=[A-D]))/g)].map((m) => m[1]);
    if (mentionedInLead.length >= 2) {
      const body = para.slice(0, 240);
      for (const k of new Set(mentionedInLead)) {
        if (!found[k]) found[k] = body;
      }
      continue;
    }

    // 单选项开头，例如 “A项错误，...” 或 “A项：...”
    const singleLead = para.match(/^(?:第\d+步[：:]\s*)?([A-D])\s*项[：:，,\s]?([\s\S]+)/);
    if (singleLead) {
      const k = singleLead[1];
      if (!found[k]) found[k] = para.replace(/^第\d+步[：:]\s*/, "").slice(0, 240);
      continue;
    }
  }

  // 2) 若整段混写（如言语逻辑填空在同一段中拆解 A项/B项/C项/D项），按句拆分提取
  const flat = explanation.replace(/\n+/g, " ");
  for (const k of OPTION_KEYS) {
    if (found[k]) continue;
    const re = new RegExp(`(?:^|[。；;！!，,\\s])(${k}\\s*项[^。；;\\n]{6,180}[。；;]?)`);
    const m = flat.match(re);
    if (m) {
      found[k] = m[1].trim();
    }
  }

  // 3) 补全未能从解析文本直接抽出的选项说明（确保 A/B/C/D 全部有意义且准确）
  const optMap = Object.fromEntries(options.map((o) => [o.key, o.text]));
  const shortSummary = explanation
    .replace(/故正确答案为[A-D]。?/g, "")
    .replace(/【文段出处】[\s\S]*$/g, "")
    .trim()
    .slice(0, 140);

  for (const k of OPTION_KEYS) {
    if (found[k]) {
      const prefix =
        k === answer
          ? selectFalse
            ? "【本题答案·选非命中】"
            : "【正确答案】"
          : selectFalse
            ? "【表述符合·选非排除】"
            : "【干扰排除】";
      if (!found[k].startsWith("【")) {
        found[k] = `${prefix}${found[k]}`;
      }
      continue;
    }
    if (k === answer) {
      found[k] = selectFalse
        ? `【本题答案·选非命中】选项“${optMap[k].slice(0, 40)}”与题干要求/事实不符，符合选非设问。${shortSummary ? `核心依据：${shortSummary}` : ""}`
        : `【唯一正确】选项“${optMap[k].slice(0, 40)}”完全契合题干条件与推导结果。`;
    } else {
      found[k] = selectFalse
        ? `【表述符合·排除】选项“${optMap[k].slice(0, 40)}”符合题干或原文表述，本题为选非题故排除。`
        : `【干扰项】选项“${optMap[k].slice(0, 40)}”与题干精确条件或计算/逻辑推导结果不符，排除。`;
    }
  }

  return found;
}

function cleanFastSolve(explanation) {
  return explanation
    .replace(/【文段出处】[\s\S]*$/m, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ==================== Parser 1: ProfessorZhi/gwy-zhenti ====================

function parseProfessorZhiPaper(md, paperConfig) {
  const frontmatter = parseFrontmatter(md);
  const year = String(frontmatter["年份"] || paperConfig.label.match(/\d{4}/)?.[0] || "2025");

  // 1. 解析概览表，建立题号 -> 模块映射
  const overviewMatch = md.match(/<!-- gwy:overview:start -->([\s\S]*?)<!-- gwy:overview:end -->/);
  const qModuleRanges = [];
  if (overviewMatch) {
    for (const m of overviewMatch[1].matchAll(/\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*[–\-~]\s*(\d+)\s*\|/g)) {
      const mod = mapModuleName(m[1].trim());
      qModuleRanges.push({
        rawName: m[1].trim(),
        module: mod, // 若为科学推理则为 null，将被安全跳过
        start: Number(m[3]),
        end: Number(m[4]),
      });
    }
  }

  function resolveModule(qNum) {
    for (const r of qModuleRanges) {
      if (qNum >= r.start && qNum <= r.end) return r.module;
    }
    return null;
  }

  // 2. 从 `## 题目` 开始顺序切分 `## 材料 N` 与 `### 第 N 题`
  const bodyIdx = md.indexOf("\n## 题目");
  const body = bodyIdx >= 0 ? md.slice(bodyIdx + 1) : md;
  const blocks = body.split(/\n(?=(?:## 材料 \d+|### 第 \d+ 题))/);

  let currentMaterial = null;
  let currentMaterialHasImg = false;
  let lastModule = null;
  const parsed = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (trimmed.startsWith("## 材料")) {
      const lines = trimmed.split("\n").slice(1).join("\n").trim();
      currentMaterialHasImg = hasImageSyntax(lines);
      currentMaterial = cleanText(lines);
      continue;
    }

    const qHead = trimmed.match(/^### 第 (\d+) 题\s*\n([\s\S]+)$/);
    if (!qHead) continue;

    const qNum = Number(qHead[1]);
    const module = resolveModule(qNum);
    if (!module || !VALID_MODULES.includes(module)) {
      lastModule = module;
      currentMaterial = null;
      currentMaterialHasImg = false;
      continue;
    }

    // 关键边界保护：跨模块时清空材料，避免言语阅读材料泄漏到数量/判断！
    if (lastModule !== null && lastModule !== module) {
      currentMaterial = null;
      currentMaterialHasImg = false;
    }
    lastModule = module;

    const qBody = qHead[2];
    const detailsIdx = qBody.indexOf("<details>");
    if (detailsIdx < 0) continue;

    const frontPart = qBody.slice(0, detailsIdx).trim();
    const detailsPart = qBody.slice(detailsIdx);

    // 严格剔除含图片或视觉依赖的题目
    if (hasImageSyntax(frontPart) || hasImageSyntax(detailsPart)) continue;
    if (module === "ziliao" && (currentMaterialHasImg || !currentMaterial || currentMaterial.length < 160)) {
      continue;
    }
    // 言语理解/判断推理跳过多题大材料群，确保每道题单题独立清爽可读
    if ((module === "yanyu" || module === "panduan") && currentMaterial) {
      continue;
    }

    // 切分题干与 A/B/C/D 选项
    const optStartMatch = frontPart.match(/(?:^|\n)A\.\s+/);
    if (!optStartMatch) continue;
    const optStartIdx = optStartMatch.index + (optStartMatch[0].startsWith("\n") ? 1 : 0);
    const stemRaw = frontPart.slice(0, optStartIdx).trim();
    const optsRaw = frontPart.slice(optStartIdx).trim();

    const optParts = optsRaw.split(/\n(?=[A-D]\.\s+)/);
    const options = [];
    for (const key of OPTION_KEYS) {
      const line = optParts.find((p) => new RegExp(`^${key}\\.\\s+`).test(p));
      if (!line) break;
      const text = stripOptionText(line);
      if (!text || hasImageSyntax(text)) break;
      options.push({ key, text });
    }
    if (options.length !== 4) continue;

    const stem = cleanText(stemRaw);
    if (!stem || stem.length < 6) continue;
    if (hasVisualDependency(stem)) continue;

    // 解析答案、解析、考点
    const ansMatch = detailsPart.match(/\*\*参考答案[^*\n]*\*\*\s*\n+\s*([A-D])\b/);
    if (!ansMatch) continue;
    const answer = ansMatch[1];

    const expMatch = detailsPart.match(/\*\*解析\*\*\s*\n+([\s\S]*?)(?:\n\*\*(?:考点|来源)\*\*|\n<\/details>)/);
    if (!expMatch) continue;
    const explanation = cleanText(expMatch[1]);
    if (!explanation || explanation.length < 20) continue;

    // 资料分析严格二次核查：防止解析引用了缺失的统计图/统计表
    if (module === "ziliao" && (hasVisualDependency(explanation) || hasVisualDependency(currentMaterial))) {
      continue;
    }

    const rawTag = detailsPart.match(/\*\*考点\*\*[：:]\s*([^\n]+)/)?.[1]?.trim() || "";
    let subType = classifySubType(module, rawTag, stem, explanation);
    if (module === "yanyu") subType = refineYanyuSubType(subType, options);

    const selectFalse = isSelectFalseStem(stem);
    const trigger5s = buildTrigger5s(module, subType, stem, explanation);
    const triggerKeywords = extractTriggerKeywords(module, subType, rawTag, stem, explanation);
    const fastSolve = cleanFastSolve(explanation);
    const fastFormula = extractFastFormula(module, explanation);
    const traps = extractOptionTrapsFromExplanation(explanation, answer, options, selectFalse);

    const qObj = {
      id: `gh-pz-${paperConfig.code}-${String(qNum).padStart(3, "0")}`,
      module,
      subType,
      source: `${paperConfig.label} · GitHub开源(${REPO_META["ProfessorZhi/gwy-zhenti"].shortTag})`,
      difficulty: estimateDifficulty(module, subType, stem, explanation),
      standardTimeSec: estimateStandardTime(module, subType),
      ...(module === "ziliao" && currentMaterial ? { material: currentMaterial } : {}),
      stem,
      options,
      answer,
      analysis: {
        trigger5s,
        triggerKeywords,
        fastSolve,
        ...(fastFormula ? { fastFormula } : {}),
        traps,
      },
      isCustom: true,
      _meta: { repo: "ProfessorZhi/gwy-zhenti", year, file: paperConfig.path },
    };

    parsed.push(qObj);
  }

  return parsed;
}

// ==================== Parser 2: ERRRC/kaogongzhentizhengliu (CC BY-NC 4.0) ====================

function parseKaogongNote(md, module, notePath) {
  // 跳过仓库自身标出的“疑点待复核”题目，确保权威可靠
  if (/^>\s*\[!warning\]\s*疑点/m.test(md)) return null;

  const fm = parseFrontmatter(md);
  const qid = fm["qid"] || notePath.match(/\/(\d+)\s/)?.[1];
  if (!qid) return null;

  const region = fm["地区"] || "";
  const year = fm["年份"] || "";
  const rawTag = fm["考点"] || "";

  // 提取题干、选项、给定材料
  const stemMatch = md.match(/### 题干\s*\n([\s\S]*?)\n### 选项/);
  const optsMatch = md.match(/### 选项\s*\n([\s\S]*?)\n### 官方解析/);
  const expMatch = md.match(/### 官方解析\s*\n([\s\S]*?)(?:\n### 给定材料|$)/);
  const matMatch = md.match(/### 给定材料\s*\n([\s\S]*?)(?:\n>\s*\[!|$)/);

  if (!stemMatch || !optsMatch) return null;
  if (hasImageSyntax(stemMatch[1]) || hasImageSyntax(optsMatch[1])) return null;

  const stem = cleanText(stemMatch[1]);
  if (!stem || stem.length < 6 || hasVisualDependency(stem)) return null;

  const materialRaw = matMatch ? matMatch[1].trim() : "";
  if (module === "ziliao") {
    if (!materialRaw || materialRaw === "（无）" || hasImageSyntax(materialRaw)) return null;
  }
  const material = module === "ziliao" ? cleanText(materialRaw) : undefined;
  if (module === "ziliao" && (!material || material.length < 150 || hasVisualDependency(material))) {
    return null;
  }

  // 解析选项与答案（带 ✅ 标记）
  let answer = null;
  const options = [];
  for (const line of optsMatch[1].split(/\r?\n/)) {
    const om = line.match(/^\s*-\s*(?:\*\*)?([A-D])(?:\*\*)?\.\s*(.+)$/);
    if (!om) continue;
    const key = om[1];
    const rawVal = om[2];
    if (rawVal.includes("✅")) answer = key;
    if (hasImageSyntax(rawVal)) return null;
    const text = stripOptionText(rawVal);
    if (!text) return null;
    options.push({ key, text });
  }
  if (options.length !== 4 || !answer || !OPTION_KEYS.includes(answer)) return null;

  // 提取 CC BY-NC 4.0 深度标注：问法模型 / 推理链 / 最快解法 / 易错点 / 母题抽象 / 同类特征
  const askModel = cleanText(md.match(/\*\*问法模型\*\*[：:]\s*([^\n]+)/)?.[1] || "");
  const fastSolveDistilled = cleanText(md.match(/\*\*最快解法\*\*[：:]\s*⚡?\s*([^\n]+)/)?.[1] || "");
  const motherAbstract = cleanText(md.match(/## 母题抽象\s*\n+>\s*🧩?\s*([^\n]+)/)?.[1] || "");
  const featureStr = cleanText(md.match(/\*\*同类特征\*\*[：:]\s*([^\n]+)/)?.[1] || "");
  const chainBlock = cleanText(md.match(/## 推理链\s*\n([\s\S]*?)\n\*\*最快解法\*\*/)?.[1] || "");
  const pitfallsBlock = cleanText(md.match(/## 易错点\s*\n([\s\S]*?)\n## 母题抽象/)?.[1] || "");

  // 资料分析如果推理链或最快解法中含“统计图/图1/表格”引用则跳过
  if (module === "ziliao" && hasVisualDependency(`${chainBlock} ${fastSolveDistilled}`)) {
    return null;
  }

  const officialExp = expMatch && !hasImageSyntax(expMatch[1]) ? cleanText(expMatch[1]) : "";
  const combinedExp = [fastSolveDistilled, chainBlock, pitfallsBlock, officialExp].filter(Boolean).join("\n");
  if (combinedExp.length < 30) return null;

  const subType = classifySubType(module, rawTag, stem, combinedExp);
  const trigger5s = motherAbstract || askModel || buildTrigger5s(module, subType, stem, combinedExp);

  const triggerKeywords = [];
  if (featureStr) {
    for (const f of featureStr.split(/[、,，;；]/)) {
      const t = f.trim();
      if (t.length >= 2 && t.length <= 16) triggerKeywords.push(t);
      if (triggerKeywords.length >= 5) break;
    }
  }
  if (triggerKeywords.length < 3) {
    for (const kw of extractTriggerKeywords(module, subType, rawTag, stem, combinedExp)) {
      if (!triggerKeywords.includes(kw)) triggerKeywords.push(kw);
      if (triggerKeywords.length >= 5) break;
    }
  }

  const fastSolve = [
    fastSolveDistilled ? `【最快解法】${fastSolveDistilled}` : "",
    chainBlock ? `【推理链】\n${chainBlock}` : "",
  ]
    .filter(Boolean)
    .join("\n\n") || cleanFastSolve(officialExp);

  const fastFormula = extractFastFormula(module, `${fastSolveDistilled}\n${chainBlock}`);

  // 从易错点 + 推理链 + 官方解析构建逐项陷阱解析
  const trapSource = `${pitfallsBlock}\n${chainBlock}\n${officialExp}`
    .replace(/^[-*]\s*⚠\s*/gm, "")
    .replace(/^\d+\.\s*第\d+步[：:]\s*/gm, "");
  const traps = extractOptionTrapsFromExplanation(trapSource, answer, options, isSelectFalseStem(stem));

  const examTag = region && year ? `${year}${region === "国考" ? "国考" : `省考(${region})`}` : `${year || "历年"}公考真题`;

  return {
    id: `gh-kg-${qid}`,
    module,
    subType,
    source: `${examTag} · GitHub开源(${REPO_META["ERRRC/kaogongzhentizhengliu"].shortTag})`,
    difficulty: estimateDifficulty(module, subType, stem, combinedExp),
    standardTimeSec: estimateStandardTime(module, subType),
    ...(material ? { material } : {}),
    stem,
    options,
    answer,
    analysis: {
      trigger5s,
      triggerKeywords: triggerKeywords.slice(0, 5),
      fastSolve,
      ...(fastFormula ? { fastFormula } : {}),
      traps,
    },
    isCustom: true,
    _meta: { repo: "ERRRC/kaogongzhentizhengliu", year: year || "历年", file: notePath },
  };
}

// ==================== Parser 3: ERRRC/xingcezhenti ====================

function parseErrrcXingceFile(md, fileConfig) {
  const fm = parseFrontmatter(md);
  const year = String(fm["年份"] || "2026");
  const module = fileConfig.module;

  // 若文件内包含材料块，仅保留独立题块（`## 第 N 题`），跳过多题材料段落（`### 第 N 题`）
  const blocks = md.split(/\n(?=## 第 \d+ 题)/).slice(1);
  const parsed = [];

  for (const block of blocks) {
    const head = block.match(/^## 第 (\d+) 题[^\n]*?<sub>\s*qid\s+(\d+)\s*·\s*([^<]+)<\/sub>\s*\n([\s\S]+)$/);
    if (!head) continue;

    const qNum = Number(head[1]);
    const qid = head[2];
    const rawTag = head[3].trim();
    const qBody = head[4];

    // 严格剔除包含任何图片（含公式图与题图）或视觉依赖的题目
    if (hasImageSyntax(qBody)) continue;
    if (rawTag.includes("图形推理")) continue;

    const optStart = qBody.search(/\n-\s+\*\*A\*\*\./);
    if (optStart < 0) continue;

    const stem = cleanText(qBody.slice(0, optStart));
    if (!stem || stem.length < 8 || hasVisualDependency(stem)) continue;

    const ansMatch = qBody.match(/\*\*答案\*\*[：:]\s*([A-D])\b/);
    if (!ansMatch) continue;
    const answer = ansMatch[1];

    const optsSection = qBody.slice(optStart, qBody.indexOf("**答案**"));
    const options = [];
    for (const line of optsSection.split(/\r?\n/)) {
      const om = line.match(/^\s*-\s+\*\*([A-D])\*\*\.\s*(.+)$/);
      if (!om) continue;
      const text = stripOptionText(om[2]);
      if (!text) break;
      options.push({ key: om[1], text });
    }
    if (options.length !== 4) continue;

    const expMatch = qBody.match(/\*\*官方解析\*\*\s*\n+([\s\S]*?)(?:\n---\s*$|$)/);
    if (!expMatch) continue;
    const explanation = cleanText(expMatch[1]);
    if (!explanation || explanation.length < 20) continue;

    let subType = classifySubType(module, rawTag, stem, explanation);
    if (module === "yanyu") subType = refineYanyuSubType(subType, options);

    const selectFalse = isSelectFalseStem(stem);
    const trigger5s = buildTrigger5s(module, subType, stem, explanation);
    const triggerKeywords = extractTriggerKeywords(module, subType, rawTag, stem, explanation);
    const fastSolve = cleanFastSolve(explanation);
    const fastFormula = extractFastFormula(module, explanation);
    const traps = extractOptionTrapsFromExplanation(explanation, answer, options, selectFalse);

    parsed.push({
      id: `gh-er-${fileConfig.code}-${qid}`,
      module,
      subType,
      source: `${fileConfig.label} · GitHub开源(${REPO_META["ERRRC/xingcezhenti"].shortTag})`,
      difficulty: estimateDifficulty(module, subType, stem, explanation),
      standardTimeSec: estimateStandardTime(module, subType),
      stem,
      options,
      answer,
      analysis: {
        trigger5s,
        triggerKeywords,
        fastSolve,
        ...(fastFormula ? { fastFormula } : {}),
        traps,
      },
      isCustom: true,
      _meta: { repo: "ERRRC/xingcezhenti", year, file: fileConfig.path, qNum },
    });
  }

  return parsed;
}

// ==================== 多样化均衡筛选器 ====================

function selectBalancedDiverse(candidates, limit, seenFingerprints) {
  // 按 subType 分桶后轮询抽取，避免单一题型扎堆，同时兼顾多份试卷来源多样性
  const bySubType = new Map();
  for (const q of candidates) {
    const fp = makeFingerprint(q.stem, q.options);
    if (seenFingerprints.has(fp)) continue;
    if (!bySubType.has(q.subType)) bySubType.set(q.subType, []);
    bySubType.get(q.subType).push(q);
  }

  // 每个桶内优先让不同试卷交错排列
  const buckets = Array.from(bySubType.values()).map((list) => {
    const bySource = new Map();
    for (const item of list) {
      const k = item.source;
      if (!bySource.has(k)) bySource.set(k, []);
      bySource.get(k).push(item);
    }
    const interleaved = [];
    const queues = Array.from(bySource.values());
    let added = true;
    while (added) {
      added = false;
      for (const q of queues) {
        if (q.length > 0) {
          interleaved.push(q.shift());
          added = true;
        }
      }
    }
    return interleaved;
  });

  const selected = [];
  let progress = true;
  while (selected.length < limit && progress) {
    progress = false;
    for (const bucket of buckets) {
      while (bucket.length > 0) {
        const q = bucket.shift();
        const fp = makeFingerprint(q.stem, q.options);
        if (seenFingerprints.has(fp)) continue;
        seenFingerprints.add(fp);
        selected.push(q);
        progress = true;
        break;
      }
      if (selected.length >= limit) break;
    }
  }
  return selected;
}

// ==================== SQLite 幂等导入 ====================

function importToSqlite(questions) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS custom_questions (
      id TEXT PRIMARY KEY,
      module TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    // 仅清理先前通过本脚本导入的 gh-* 记录，完整保留其他用户自定义题与原有种子数据
    db.prepare("DELETE FROM custom_questions WHERE id LIKE 'gh-%'").run();
    const stmt = db.prepare(
      "INSERT OR REPLACE INTO custom_questions (id, module, payload, created_at) VALUES (?, ?, ?, ?)"
    );
    for (const q of questions) {
      stmt.run(q.id, q.module, JSON.stringify({ ...q, isCustom: true }), now);
    }
    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }

  const totalRow = db.prepare("SELECT COUNT(*) as c FROM custom_questions").get();
  const ghRow = db.prepare("SELECT COUNT(*) as c FROM custom_questions WHERE id LIKE 'gh-%'").get();
  const byMod = db
    .prepare("SELECT module, COUNT(*) as c FROM custom_questions WHERE id LIKE 'gh-%' GROUP BY module ORDER BY module")
    .all();
  db.close();

  return {
    totalCustomInDb: Number(totalRow.c),
    githubImportedInDb: Number(ghRow.c),
    moduleBreakdownInDb: Object.fromEntries(byMod.map((r) => [r.module, Number(r.c)])),
  };
}

// ==================== 主流程 ====================

async function fetchAllFromGithub() {
  const repoStats = {
    "ProfessorZhi/gwy-zhenti": { fetchedFiles: [], rawParsedCount: 0, importedCount: 0, moduleBreakdown: {} },
    "ERRRC/kaogongzhentizhengliu": { fetchedFiles: [], rawParsedCount: 0, importedCount: 0, moduleBreakdown: {} },
    "ERRRC/xingcezhenti": { fetchedFiles: [], rawParsedCount: 0, importedCount: 0, moduleBreakdown: {} },
  };

  const pool = {};
  for (const mod of VALID_MODULES) {
    pool[mod] = {
      "ProfessorZhi/gwy-zhenti": [],
      "ERRRC/kaogongzhentizhengliu": [],
      "ERRRC/xingcezhenti": [],
    };
  }

  // 1) 抓取 ProfessorZhi/gwy-zhenti
  console.log(`==> [1/3] 正在从 GitHub 抓取 ProfessorZhi/gwy-zhenti ${PROFESSOR_ZHI_PAPERS.length} 份真题卷...`);
  await mapConcurrent(PROFESSOR_ZHI_PAPERS, 6, async (paper) => {
    const url = rawUrl("ProfessorZhi/gwy-zhenti", "main", paper.path);
    const md = await fetchTextWithRetry(url);
    if (!md) return;
    repoStats["ProfessorZhi/gwy-zhenti"].fetchedFiles.push(paper.path);
    const qs = parseProfessorZhiPaper(md, paper);
    repoStats["ProfessorZhi/gwy-zhenti"].rawParsedCount += qs.length;
    for (const q of qs) {
      pool[q.module]["ProfessorZhi/gwy-zhenti"].push(q);
    }
    console.log(`    ✓ ${paper.path} -> 解析出 ${qs.length} 道纯文本完整真题`);
  });

  // 2) 抓取 ERRRC/kaogongzhentizhengliu (CC BY-NC 4.0)
  console.log(`==> [2/3] 正在从 GitHub 抓取 ERRRC/kaogongzhentizhengliu (CC BY-NC 4.0) ${KAOGONG_MOCS.length} 个高频考点...`);
  const discoveredNotes = [];
  const seenNotePaths = new Set();

  await mapConcurrent(KAOGONG_MOCS, 6, async (moc) => {
    const url = rawUrl("ERRRC/kaogongzhentizhengliu", "main", moc.path);
    const md = await fetchTextWithRetry(url);
    if (!md) return;
    const links = [...md.matchAll(/\[\[(10-真题\/[^|\]]+)/g)].map((m) => `${m[1]}.md`);
    let count = 0;
    for (const np of links) {
      if (seenNotePaths.has(np)) continue;
      seenNotePaths.add(np);
      discoveredNotes.push({ module: moc.module, path: np });
      count++;
      if (count >= moc.maxNotes) break;
    }
  });

  await mapConcurrent(discoveredNotes, 8, async (item) => {
    const url = rawUrl("ERRRC/kaogongzhentizhengliu", "main", item.path);
    const md = await fetchTextWithRetry(url);
    if (!md) return;
    const q = parseKaogongNote(md, item.module, item.path);
    if (!q) return;
    repoStats["ERRRC/kaogongzhentizhengliu"].fetchedFiles.push(item.path);
    repoStats["ERRRC/kaogongzhentizhengliu"].rawParsedCount += 1;
    pool[q.module]["ERRRC/kaogongzhentizhengliu"].push(q);
  });
  console.log(
    `    ✓ 从 ${discoveredNotes.length} 篇候选笔记中解析出 ${repoStats["ERRRC/kaogongzhentizhengliu"].rawParsedCount} 道纯文本深度标注真题`
  );

  // 3) 抓取 ERRRC/xingcezhenti
  console.log(`==> [3/3] 正在从 GitHub 抓取 ERRRC/xingcezhenti ${ERRRC_XINGCE_FILES.length} 份国省考分模块真题...`);
  await mapConcurrent(ERRRC_XINGCE_FILES, 6, async (cfg) => {
    const url = rawUrl("ERRRC/xingcezhenti", "main", cfg.path);
    const md = await fetchTextWithRetry(url);
    if (!md) return;
    repoStats["ERRRC/xingcezhenti"].fetchedFiles.push(cfg.path);
    const qs = parseErrrcXingceFile(md, cfg);
    repoStats["ERRRC/xingcezhenti"].rawParsedCount += qs.length;
    for (const q of qs) {
      pool[q.module]["ERRRC/xingcezhenti"].push(q);
    }
    console.log(`    ✓ ${cfg.path} -> 解析出 ${qs.length} 道纯文本真题`);
  });

  // 4) 全局去重 + 按模块与仓库配额均衡精选（优先保留深度标注的 CC BY-NC 4.0 题）
  const seenFingerprints = new Set();
  const finalQuestions = [];

  for (const mod of VALID_MODULES) {
    const modQuotas = TARGET_QUOTAS[mod];
    const modSelected = [];

    for (const [repoName, quota] of Object.entries(modQuotas)) {
      const picked = selectBalancedDiverse(pool[mod][repoName] || [], quota, seenFingerprints);
      modSelected.push(...picked);
    }

    // 若某仓库纯文本可用题略低于配额，用同模块其他仓库补齐至模块总配额
    const totalTarget = Object.values(modQuotas).reduce((a, b) => a + b, 0);
    if (modSelected.length < totalTarget) {
      const deficit = totalTarget - modSelected.length;
      const fallbackPool = Object.values(pool[mod]).flat();
      const extra = selectBalancedDiverse(fallbackPool, deficit, seenFingerprints);
      modSelected.push(...extra);
    }

    finalQuestions.push(...modSelected);
  }

  // 5) 剥离内部 _meta 并汇总来源统计
  const moduleDistribution = Object.fromEntries(VALID_MODULES.map((m) => [m, 0]));
  const subTypeDistribution = {};
  const cleanQuestions = [];

  for (const q of finalQuestions) {
    const repoName = q._meta.repo;
    repoStats[repoName].importedCount += 1;
    repoStats[repoName].moduleBreakdown[q.module] = (repoStats[repoName].moduleBreakdown[q.module] || 0) + 1;
    moduleDistribution[q.module] += 1;
    subTypeDistribution[q.subType] = (subTypeDistribution[q.subType] || 0) + 1;

    const { _meta, ...cleanQ } = q;
    cleanQuestions.push(cleanQ);
  }

  const sourcesMetadata = {
    generatedAt: new Date().toISOString(),
    totalQuestions: cleanQuestions.length,
    moduleDistribution,
    subTypeDistribution,
    qualityFilters: [
      "严格剔除含 <img>、Markdown 图片及外链依赖的残缺图推题/图表题",
      "严格要求 A/B/C/D 四选项齐全、答案唯一明确且官方解析完整",
      "跨仓库基于题干+选项规范化指纹全局去重",
      "剔除源仓库标记为“疑点待复核”的争议题",
    ],
    repositories: Object.keys(REPO_META).map((repoName) => ({
      ...REPO_META[repoName],
      fetchedFileCount: repoStats[repoName].fetchedFiles.length,
      sampleFiles: repoStats[repoName].fetchedFiles.slice(0, 12),
      rawParsedCount: repoStats[repoName].rawParsedCount,
      importedCount: repoStats[repoName].importedCount,
      moduleBreakdown: repoStats[repoName].moduleBreakdown,
    })),
  };

  if (!fs.existsSync(OPEN_BANK_DIR)) {
    fs.mkdirSync(OPEN_BANK_DIR, { recursive: true });
  }
  fs.writeFileSync(QUESTIONS_JSON_PATH, JSON.stringify(cleanQuestions, null, 2), "utf8");
  fs.writeFileSync(SOURCES_JSON_PATH, JSON.stringify(sourcesMetadata, null, 2), "utf8");

  return { questions: cleanQuestions, metadata: sourcesMetadata };
}

async function main() {
  const fromJson = process.argv.includes("--from-json");
  let questions;
  let metadata = null;

  if (fromJson) {
    if (!fs.existsSync(QUESTIONS_JSON_PATH)) {
      throw new Error(`找不到离线题库文件：${QUESTIONS_JSON_PATH}`);
    }
    questions = JSON.parse(fs.readFileSync(QUESTIONS_JSON_PATH, "utf8"));
    console.log(`==> 离线模式：已读取 ${questions.length} 道标准化真题`);
  } else {
    const res = await fetchAllFromGithub();
    questions = res.questions;
    metadata = res.metadata;
  }

  // 基础完整性硬校验（含零重复ID与零失效图片外链核查）
  const seenIds = new Set();
  for (const q of questions) {
    if (seenIds.has(q.id)) throw new Error(`重复题目 ID: ${q.id}`);
    seenIds.add(q.id);
    if (!VALID_MODULES.includes(q.module)) throw new Error(`非法模块: ${q.id} -> ${q.module}`);
    if (!OPTION_KEYS.includes(q.answer)) throw new Error(`非法答案: ${q.id} -> ${q.answer}`);
    if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error(`选项不完整: ${q.id}`);
    if (!q.stem || !q.analysis?.trigger5s || !q.analysis?.fastSolve) throw new Error(`字段缺失: ${q.id}`);
    if (hasImageSyntax(q.stem) || hasImageSyntax(q.material) || hasImageSyntax(q.analysis.fastSolve)) {
      throw new Error(`检测到残余图片标记: ${q.id}`);
    }
    for (const o of q.options) {
      if (!o.text || hasImageSyntax(o.text)) throw new Error(`非法选项内容: ${q.id} -> ${o.key}`);
    }
    for (const k of OPTION_KEYS) {
      if (!q.analysis.traps?.[k]) throw new Error(`缺少选项陷阱解析 ${k}: ${q.id}`);
    }
  }

  console.log(`\n==> 正在幂等导入 ${questions.length} 道开源真题至 SQLite (${DB_PATH})...`);
  const dbReport = importToSqlite(questions);

  console.log("\n✅ 导入完成！");
  console.log(`   - 标准化题库 JSON: ${QUESTIONS_JSON_PATH}`);
  console.log(`   - 来源元数据 JSON: ${SOURCES_JSON_PATH}`);
  console.log(`   - SQLite 数据库:   ${DB_PATH}`);
  console.log(`   - 本次写入开源题:  ${dbReport.githubImportedInDb} 道 (custom_questions 总计 ${dbReport.totalCustomInDb} 道)`);
  console.log("   - 六大模块分布:    ", JSON.stringify(dbReport.moduleBreakdownInDb));
  if (metadata) {
    console.log("   - 各开源仓库贡献:");
    for (const r of metadata.repositories) {
      console.log(`     * ${r.repo} [${r.license}]: 解析 ${r.rawParsedCount} 题 -> 精选导入 ${r.importedCount} 题`, r.moduleBreakdown);
    }
  }
}

main().catch((err) => {
  console.error("❌ 导入脚本执行失败:", err);
  process.exit(1);
});
