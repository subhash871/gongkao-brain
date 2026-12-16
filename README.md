# 考公智脑 · 上岸作战舱 (GongKao Brain)

> **以思维链拆解行测，以结构化表达驾驭申论。**  
> 一套面向中国国家公务员考试（国考）与全国 31 省市公务员联考/省考的全栈本地优先备考系统，支持 **Web / PWA / Windows / macOS / Android / iOS** 全平台运行与云端自动发版。

---

## 核心功能亮点

- **上岸作战舱 (`/`)**：备考倒计时、每日计划配速、刷题热力图与薄弱模块 ROI 提分优先级总览。
- **行测思维链 (`/xingce`)**：覆盖言语理解、判断推理、资料分析、数量关系、政治理论与常识判断，支持母题结构拆解、秒杀思维链、盲猜/改错追踪与根因诊断。
- **3D 知识星河 (`/galaxy`)**：基于 Three.js 构建交互式考点星图，直观呈现各模块掌握度与高频母题关联。
- **全真历年模考 (`/mock`)**：收录 **236 套** 2020–2026 国考/省考完整原卷（含 **4,154 张** 本地化高清图形推理与资料分析统计图表），支持限时考场模式、配速策略（`/pacing`）与逐题复盘。
- **申论解剖台 (`/shenlun`)**：五色笔材料划词锚点、25 列仿真国省考红格方格纸、手写答题卡 OCR 识图、口语→规范词转译、大作文防跑题提纲诊断与阅卷组四维精批（红删绿增 Git-Diff 升格）。
- **选岗罗盘 (`/posts`)**：**152,706 个** 真实招考岗位（覆盖全国 31 省 367 市，国考 + 全国省考），坚持 **零造假历年进面分** 溯源原则，提供冲 / 稳 / 保横向比对与专业学历多维筛选。
- **FSRS 间隔重复与专项速刷 (`/fsrs`, `/drills`)**：内置 FSRS v5 科学记忆曲线、错题自动调度、速算/规范词/图推高频专项训练。
- **零外部数据库依赖**：底层使用 Node.js 22+ 原生内置 `node:sqlite`，纯本地 SQLite 存储，数据隐私完全自主可控；支持对接任意 OpenAI 兼容模型开启 AI 教练与变式出题。

---

## 数据规模与诚实溯源

| 数据资产 | 实库规模 | 覆盖范围 | 构建脚本 |
| :--- | :---: | :--- | :--- |
| **行测去重真题库** | **36,638 题** | 2008–2026 国考 + 全国 31 省市 | `scripts/import-mega-bank.mjs` |
| **完整历年行测原卷** | **236 套**（含 4,154 张高清图表） | 2020–2026 国考副省/地市/执法 + 31 省 | `scripts/build-complete-papers.mjs` |
| **申论历年真题案卷** | **260 套**（608 段材料 / 5,136 自然段） | 2016–2026 国考与全国 31 省市 | `scripts/import-github-shenlun.mjs` |
| **招考岗位与进面分库** | **152,706 岗**（56,512 岗精确历年进面分） | 全国 31 省 367 市（2025–2027 考季） | `scripts/build-mega-posts.py` + `scripts/import-mega-posts.mjs` |

> **说明**：由于完整构建后的 `data/gongkao-brain.db` 超过 GitHub 单文件 100MB 限制，数据库文件未直接纳入 Git 仓库。克隆代码后可随时按下方「数据初始化」一键重建；即使不导入扩展题库，系统仍内置精选基础题库与案例可即刻启动体验。

---

## 快速开始（四端运行指南）

### 环境前置要求
- **Node.js >= 22.13**（使用原生 `node:sqlite`，推荐 LTS 22+）
- 可选：Python 3.10+（仅在全量重建 15.2 万招考岗位表时需要）

### 1. Windows 一键运行
```bash
git clone <your-repo-url>
cd 考公智脑
npm install
npm run build
```
随后直接双击根目录 **`启动考公智脑.bat`**，即可自动拉起本地服务并在浏览器打开 `http://localhost:3000`；或直接下载 GitHub Releases 中的 Windows `.exe` 安装包 / 绿色便携版。

### 2. macOS 一键运行（免编译双击直开）
克隆仓库后，给启动脚本授予一次执行权限（如从压缩包解压可跳过或运行一次）：
```bash
chmod +x 启动考公智脑_macOS.command
```
直接双击 **`启动考公智脑_macOS.command`**，脚本将自动检测 Node.js ≥ 22、首次运行时自动 `npm install && npm run build`、启动服务并在默认浏览器打开 `http://localhost:3000`，同时输出本机局域网 IP 方便手机直连。  
也可直接安装 GitHub Releases 中的 macOS Universal（Apple Silicon `arm64` + Intel `x64`）`.dmg` 桌面客户端。

### 3. Android & iOS 独立运行手机 App（零电脑、零服务器）
- **Android 独立 APK**：从 GitHub Releases 下载 **`GongKaoBrain-android-standalone.apk`** 直接安装，完全脱离电脑独立离线运行（内置 1,728 道行测真题 + 263 篇全材料申论 + 469 真实岗位 + 3D 知识星河 + FSRS，且支持在手机内一键联网同步 15 万+ 岗位库或导入官方 Excel 职位表）。
- **iOS 独立 IPA**：从 GitHub Releases 下载 **`GongKaoBrain-ios-standalone-unsigned.ipa`**（支持 Sideloadly / AltStore / TrollStore 自签安装，无需 Mac），或下载 **`GongKaoBrain-ios-xcode-project.zip`** 用 Mac + Xcode 免费 Apple ID 真机直装。详见 **[`mobile/README_MOBILE.md`](./mobile/README_MOBILE.md)**。

---

## 傻瓜式一键配置满血题库与岗位库（零命令行）

打开考公智脑（无论是 Windows `.exe`、macOS `.dmg` 还是 Web 版）后，无需敲任何命令行、无需安装 Git 或 Python：

1. **开箱即用**：首次启动会自动离线加载随包附带的精选基础库（**1,704 道行测真题 + 260 篇完整申论真题 + 445 个真实岗位**），断网也能秒刷。
2. **一键满血同步**：点击左侧导航 **「题库与岗位配置」**（或首页顶部一键引导条），选择网络线路（默认推荐 **国内加速镜像 `gh-proxy` + 阿里云 `npmmirror`**），点击 **「一键满血配置」**，即可实时进度条自动装齐：
   - **37,500+ 道** 国考及全国 31 省历年行测真题
   - **236 套** 2020–2026 完整原卷（含 **4,154 张** 本地高清图推/图表）
   - **263 篇** 零截断全材料申论真题
   - **150,000+ 个** 全国国考与 31 省真实招考岗位及 2024–2026 进面分
3. **官方 Excel / CSV 职位表拖拽导入**：国考/省考刚发新职位表？直接把 `.xlsx` 或 `.csv` 拖进「题库与岗位配置」，自动识别中文列名（部门、职位、专业、学历、人数、进面分），预览无误后一键入库选岗罗盘。
4. **`.db` 离线数据包一键导入/导出**：支持一键导出 `gongkao-brain-backup.db` 分享给研友或换机迁移；拖入已有 `.db` 可选择「仅合并题库与岗位库（完好保留我的昵称、目标与刷题记录）」。

---

### 行测真题同步遇到 404

如果日志里的 `GongkaoNaoku/archive/refs/heads/main.zip` 一直返回 404，请使用修复版重新打开「题库与岗位配置」，点击「仅同步 3.7 万行测 + 236 原卷」。无需清空数据库或重新下载岗位。修复版按仓库分别请求 `GongkaoNaoku` 的 `master` 和 `gwy-zhenti` 的 `main`，遇到分支 404 会自动尝试上游默认分支。

桌面版和 Web 服务端会在本次同步中复用原卷压缩包解出的文件。下载和解压进度可以在配置页查看。使用源码更新本地 Web 版时，请先执行一次 `npm run build` 再重新启动服务。

## 数据初始化（命令行高级方式，可选）

```bash
# 1. 清空现有本地 SQLite 数据库（可选，用于全新初始化）
npm run db:clean

# 2. 一键重建：3.7 万行测真题 + 236 套整卷原图 + 260 篇申论 + 基础真岗数据
npm run db:rebuild
```

分模块单独执行：
```bash
# 导入 36,638 道国省考行测真题
node scripts/import-mega-bank.mjs

# 构建 236 套 100% 完整历年原卷并本地化 4,154 张图推/统计图表
node scripts/build-complete-papers.mjs

# 导入 260 套历年申论真题与权威解析（若 data/open-bank/github-shenlun-cases.json 已存在可加 --from-json 秒速导入）
node scripts/import-github-shenlun.mjs --from-json

# 导入全量 152,706 个零造假历年进面分招考岗位（需按 scripts/build-mega-posts.py 注释准备三个公开数据源）
python scripts/build-mega-posts.py
node scripts/import-mega-posts.mjs
```

> **自定义数据库路径**：支持通过环境变量 `GONGKAO_DB_PATH` 指定任意可写 SQLite 路径（桌面客户端自动写入系统 `userData` 目录，彻底规避 macOS `.app` 与 Windows `Program Files` 只读目录权限限制）。

---

## 本地构建原生桌面端（Electron）

项目在 `desktop/` 中维护独立的 Electron 打包工程（不污染主工程依赖），使用 Next.js `output: "standalone"` 内嵌离线服务端，macOS 支持隐藏式沉浸标题栏与完整中文 `⌘` 菜单栏，Windows 支持自动回收子进程绝不残留后台 Node。

```bash
# 在 macOS 上构建 Universal (.dmg + .zip)
npm run desktop:build:mac

# 在 Windows 上构建 NSIS 安装包 + Portable 绿色版 (.exe)
npm run desktop:build:win

# 开发模式预览桌面壳（需先在另一终端运行 npm run dev）
npm run desktop:install
npm run desktop:dev
```
打包产物位于 `desktop/dist/` 目录。

---

## GitHub Actions 四端云端自动构建与发版

仓库内置 [`.github/workflows/release-multiplatform.yml`](./.github/workflows/release-multiplatform.yml)，支持 **推送版本标签自动发版** 或在 GitHub Actions 页面 **手动触发 (`workflow_dispatch`)**：

```bash
git tag v1.0.0
git push origin v1.0.0
```

流水线将并行执行 5 个任务并在全部通过后自动发布 GitHub Release：

| Job | 运行环境 | 校验 / 产出物 |
| :--- | :--- | :--- |
| `web-verify` | `ubuntu-latest` (Node 22) | `tsc --noEmit` 零报错校验 + Next.js standalone 生产构建 |
| `desktop-macos` | `macos-15` (Apple Silicon) | macOS Universal `.dmg` 与 `.zip` 安装包 |
| `desktop-windows` | `windows-latest` | Windows NSIS 安装包 + Portable 绿色版 `.exe` |
| `mobile-android` | `ubuntu-latest` (JDK 21 + 预装 Android SDK) | Capacitor 7 自动同步并编译 `GongKaoBrain-android-debug.apk`（传至安卓手机可直接安装） |
| `mobile-ios-project` | `macos-15` (Xcode 16.4) | 编译真机未签名 `GongKaoBrain-ios-unsigned.ipa`（支持 Sideloadly / AltStore / TrollStore 自签安装）+ 可用 Xcode 签名的 `GongKaoBrain-ios-xcode-project.zip` |

---

## 目录结构概览

```text
├── src/
│   ├── app/                  # Next.js App Router 页面、API 路由与 PWA manifest.ts
│   ├── components/           # 作战舱、行测、星河、模考、申论、选岗、设置等业务组件
│   ├── data/                 # 内置精选行测/申论/岗位/知识图谱基础数据
│   ├── lib/                  # SQLite 数据层 (node:sqlite)、FSRS 算法、AI/OCR 引擎
│   └── types/                # 全局领域类型定义
├── public/
│   ├── icons/                # 高清 PWA / 桌面 / Apple Touch 应用图标 (192/512/180)
│   └── sw.js                 # PWA Service Worker（API 直连不缓存，静态资源缓存优先）
├── desktop/                  # Electron 桌面原生封装（main.js / preload.js / electron-builder.yml）
├── mobile/
│   ├── shell/index.html      # Capacitor 7 移动端原生连接引导壳（支持局域网 & 云端自动直连）
│   └── README_MOBILE.md      # Android / iOS / PWA 完整构建指南
├── scripts/                  # 真题、整卷、申论、岗位自动化抓取与入库脚本
├── .github/workflows/        # GitHub Actions 四端云端自动构建与发版流水线
├── capacitor.config.ts       # Capacitor 7 移动端配置
├── 启动考公智脑.bat           # Windows 一键双击启动脚本
└── 启动考公智脑_macOS.command # macOS 一键双击启动脚本（LF）
```

---

## 开源协议与数据声明

- 本项目应用代码遵循 **MIT License** 开源。
- 扩展题库与招考职位数据脚本引用的第三方开源数据仓库（如 `jangviktor-web/GongkaoNaoku` [Apache-2.0]、`ProfessorZhi/gwy-zhenti` [Non-Commercial Study & Research Only]、`xiangccookie/kaogong-xuangang`、`@ha7ch/kaogong-pro`、`XxPuan/XxPuan.github.io`）均保留原始来源署名与协议声明，**仅供个人公务员考试学习与研究使用，严禁用于任何商业用途**。
