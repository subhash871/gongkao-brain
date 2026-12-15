# 考公智脑 · Android & iOS 移动端使用与构建指南

考公智脑采用 **「服务端 SQLite 题库 + 移动端自适应界面」** 架构（3.7 万行测真题、236 套完整原卷、260 篇申论与 15.2 万招考岗位均存放于本地/自部署服务端），移动端支持三种零门槛到全原生的接入方式：

1. **免编译 PWA「添加到主屏幕」**（推荐个人最快上手，iOS / Android 通用，30 秒完成）
2. **Android 原生 `.apk` 安装包**（Capacitor 7 + Gradle，支持本地编译或 GitHub Actions 自动产出）
3. **iOS 原生 `.ipa` / Xcode 工程**（Capacitor 7 + Xcode，支持个人 Apple ID 真机签名或 TestFlight 分发）

---

## 方式一：免编译 PWA「添加到主屏幕」（30 秒上手）

考公智脑已内置标准 Web App Manifest（`src/app/manifest.ts`）、高清原生应用图标与 Service Worker（`public/sw.js`）：

1. 在电脑端启动考公智脑：
   - Windows：双击根目录 `启动考公智脑.bat`
   - macOS：双击根目录 `启动考公智脑_macOS.command`（终端会自动显示电脑的局域网 IP）
2. 确保手机与电脑连在**同一个 Wi-Fi**，用手机浏览器访问 `http://<电脑局域网IP>:3000`（或你的公网 HTTPS 域名）。
3. 添加到桌面：
   - **iOS（Safari）**：点击底部「分享」按钮 → 选择 **「添加到主屏幕」** → 点击「添加」。
   - **Android（Chrome / Edge）**：点击右上角菜单 → 选择 **「安装应用」** 或 **「添加到主屏幕」**。
4. 之后即可像原生 App 一样从桌面全屏独立窗口启动，并支持长按图标直达「行测思维链 / 知识星河 / 全真模考 / 申论解剖」。

---

## 方式二：构建 Android 原生 `.apk`（Capacitor 7）

### 环境要求
- Node.js **22+**
- JDK **21**（Temurin / Oracle / Android Studio 内置 JDK）
- Android Studio（或 Android SDK Command-line Tools，API 35）

### 本地构建步骤

在项目根目录执行：

```bash
# 1. 安装 Capacitor 7 移动端运行时与 Android 平台包（不污染核心 Web 依赖）
npm install --no-save @capacitor/core@^7 @capacitor/cli@^7 @capacitor/android@^7

# 2. 初始化并同步 Android 工程（默认内置 mobile/shell 局域网连接壳）
npx cap add android
npx cap sync android
```

> **提示（固定云端域名可选）**：如果你已将考公智脑部署在个人服务器/NAS，想让 App 打开即直连指定域名，可在 `npx cap sync android` 前注入环境变量：
> ```bash
> # macOS / Linux
> CAPACITOR_SERVER_URL=https://gongkao.yourdomain.com npx cap sync android
>
> # Windows PowerShell
> $env:CAPACITOR_SERVER_URL="https://gongkao.yourdomain.com"; npx cap sync android
> ```

```bash
# 3. 方式 A：命令行直接打出可安装的 Debug APK
cd android
./gradlew assembleDebug
# 产物位置：android/app/build/outputs/apk/debug/app-debug.apk

# 4. 方式 B：打开 Android Studio 构建正式签名 Release APK / AAB
npx cap open android
# 在 Android Studio 中选择 Build -> Generate Signed Bundle / APK
```

将生成的 `app-debug.apk` 传至 Android 手机安装即可。首次打开会进入 `mobile/shell` 引导页，输入电脑局域网地址或云端地址并测试连通，之后自动直连。

---

## 方式三：安装或构建 iOS 原生 `.ipa`（无需 Mac / Mac Xcode 双方案）

> **为什么 GitHub Releases 提供的是 `GongKaoBrain-ios-unsigned.ipa`（未签名包）？**  
> 苹果 iOS 强制要求所有真机安装的 `.ipa` 必须经过 Apple 开发者证书签名；公开开源仓库的云端 CI 不能内嵌个人付费 $99/年苹果证书，因此 CI 自动编译 ARM64 真机版 `GongKaoBrain-ios-unsigned.ipa` 供你零成本自签安装。

### 方案 A：Windows / macOS 零 Xcode 直接自签安装（推荐没有 Mac 的用户）
1. 从 GitHub Releases 下载 **`GongKaoBrain-ios-unsigned.ipa`**。
2. 任选以下常见工具签入你的 iPhone：
   - **Sideloadly**（Windows / macOS 免费，只需普通免费 Apple ID，USB 连上手机拖入 `.ipa` 点 Start 即可）
   - **AltStore / SideStore**（免费 Apple ID，支持局域网自动续签）
   - **TrollStore（巨魔商店）**（支持的系统版本可直接永久免签安装）
3. 安装完成后，首次在 iPhone「设置 → 通用 → VPN 与设备管理」中信任自己的开发者证书，并允许「本地网络」权限以连接电脑局域网地址。

### 方案 B：使用 Mac + Xcode 真机直装或分发 TestFlight
也可直接下载 Releases 中的 **`GongKaoBrain-ios-xcode-project.zip`** 解压打开，或本地执行：

### 环境要求
- **macOS** + **Xcode 15 / 16+**
- Node.js **22+**
- CocoaPods（`brew install cocoapods`）

### 本地构建步骤

```bash
# 1. 安装 Capacitor 7 iOS 依赖
npm install --no-save @capacitor/core@^7 @capacitor/cli@^7 @capacitor/ios@^7

# 2. 生成并同步 iOS Xcode 工程
npx cap add ios
npx cap sync ios

# 3. 用 Xcode 打开工程
npx cap open ios
```

### 在 Xcode 中真机安装或分发 TestFlight

1. 在左侧项目导航选择 **App** → **Signing & Capabilities**。
2. 勾选 **Automatically manage signing**，选择你的 **Team**（个人免费 Apple ID 即可在自己 iPhone 上真机安装运行；付费 Apple Developer 账号可上架 TestFlight）。
3. 将 **Bundle Identifier** 修改为你的唯一标识（如 `com.yourname.gongkaobrain`）。
4. 若需访问家庭局域网 HTTP 地址（`http://192.168.x.x:3000`），确认 `Info.plist` 中已开启 `NSAppTransportSecurity` → `NSAllowsArbitraryLoads = YES`（局域网明文 HTTP 调试必需）。
5. **真机直装**：USB 连接 iPhone，顶部选择真机设备点击 `▶ Run`。
6. **打包 `.ipa` / TestFlight**：顶部选择 `Any iOS Device (arm64)` → 菜单栏 `Product -> Archive` → `Distribute App`。

---

## 局域网联机排查清单

- **查看电脑局域网 IP**：
  - Windows：终端运行 `ipconfig`，查找无线局域网适配器 WLAN 的 `IPv4 地址`（通常为 `192.168.x.x`）。
  - macOS：终端运行 `ipconfig getifaddr en0`（或直接查看双击 `启动考公智脑_macOS.command` 时的提示）。
- **Windows 防火墙放行 3000 端口**（若手机提示连接超时）：
  在管理员 PowerShell 中运行：
  ```powershell
  New-NetFirewallRule -DisplayName "GongKao Brain 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
  ```
- **Android 模拟器连接宿主机**：在连接壳中直接点击快捷按钮「Android 模拟器本机」，填入 `http://10.0.2.2:3000`。
- **云端 CI 自动构建**：仓库已内置 `.github/workflows/release-multiplatform.yml`，推送 `v*` 标签或手动触发 workflow 即可自动产出 `GongKaoBrain-android-debug.apk` 与可直接用 Xcode 打开的 `GongKaoBrain-ios-xcode-project.zip`。
