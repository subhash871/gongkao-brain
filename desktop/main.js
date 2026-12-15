"use strict";

const { app, BrowserWindow, Menu, clipboard, dialog, shell } = require("electron");
const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const isMac = process.platform === "darwin";
const isWin = process.platform === "win32";
const isDevFlag = process.argv.includes("--dev") || Boolean(process.env.ELECTRON_DEV_URL);

let mainWindow = null;
let serverProcess = null;
let serverBaseUrl = null;
let serverPort = 3000;
let isQuitting = false;

/**
 * 申请单实例锁：重复打开应用时聚焦已有窗口，避免启动多个后端实例
 */
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
  process.exit(0);
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

/**
 * 优先占用 3000 端口方便手机局域网连接；若被占用则自动回退到任意空闲端口
 */
function findPreferredPort(preferred = 3000) {
  return new Promise((resolve, reject) => {
    const tryListen = (port) => {
      const srv = net.createServer();
      srv.unref();
      srv.once("error", () => {
        if (port !== 0) tryListen(0);
        else reject(new Error("无法分配可用本地端口"));
      });
      srv.listen(port, "0.0.0.0", () => {
        const addr = srv.address();
        const actualPort = typeof addr === "object" && addr ? addr.port : preferred;
        srv.close((err) => {
          if (err) reject(err);
          else resolve(actualPort);
        });
      });
    };
    tryListen(preferred);
  });
}

function getLanIpv4Addresses() {
  const nets = os.networkInterfaces();
  const out = [];
  for (const list of Object.values(nets)) {
    for (const item of list || []) {
      if (item.family === "IPv4" && !item.internal) {
        out.push(item.address);
      }
    }
  }
  return out;
}

/**
 * 解析打包后的 Next.js standalone 目录与 server.js 入口
 */
function resolveStandaloneServer() {
  const candidates = app.isPackaged
    ? [path.join(process.resourcesPath, "standalone")]
    : [
        path.join(__dirname, "..", ".next", "standalone"),
        path.join(process.resourcesPath, "standalone"),
      ];

  for (const baseDir of candidates) {
    const directEntry = path.join(baseDir, "server.js");
    if (fs.existsSync(directEntry)) {
      return { cwd: baseDir, entry: directEntry };
    }
    // 兼容 Next.js 在部分路径环境下产生的子目录嵌套
    if (fs.existsSync(baseDir)) {
      try {
        const entries = fs.readdirSync(baseDir, { withFileTypes: true });
        for (const item of entries) {
          if (item.isDirectory()) {
            const nestedEntry = path.join(baseDir, item.name, "server.js");
            if (fs.existsSync(nestedEntry)) {
              return { cwd: path.join(baseDir, item.name), entry: nestedEntry };
            }
          }
        }
      } catch {
        // ignore read errors
      }
    }
  }

  return null;
}

/**
 * 初始化可写 SQLite 数据库路径：
 * 将数据库统一落盘到 app.getPath("userData")，彻底规避 macOS .app 与 Windows Program Files 只读权限问题。
 * 若首次启动且随包内置了 seed 数据库（resources/data/gongkao-brain.db），自动复制一份到用户可写目录。
 */
function prepareWritableDatabasePath() {
  const userDataDir = app.getPath("userData");
  fs.mkdirSync(userDataDir, { recursive: true });

  const userDbPath = path.join(userDataDir, "gongkao-brain.db");
  if (!fs.existsSync(userDbPath)) {
    const seedCandidates = [
      path.join(process.resourcesPath, "data", "gongkao-brain.db"),
      path.join(__dirname, "..", "data", "gongkao-brain.db"),
    ];
    for (const seedPath of seedCandidates) {
      if (fs.existsSync(seedPath)) {
        try {
          fs.copyFileSync(seedPath, userDbPath);
          console.log(`[GongKao Desktop] Seeded writable DB from: ${seedPath}`);
          break;
        } catch (err) {
          console.error(`[GongKao Desktop] Failed to copy seed DB from ${seedPath}:`, err);
        }
      }
    }
  }
  return userDbPath;
}

/**
 * 轮询探测本地 Next.js 服务是否就绪
 */
function waitForServerReady(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve, reject) => {
    function attempt() {
      if (serverProcess && serverProcess.exitCode !== null) {
        reject(new Error(`内置服务提前退出（exit code: ${serverProcess.exitCode}）`));
        return;
      }

      const req = http.get(url, { timeout: 1500 }, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else {
          retry();
        }
      });

      req.on("error", retry);
      req.on("timeout", () => {
        req.destroy();
        retry();
      });
    }

    function retry() {
      if (Date.now() >= deadline) {
        reject(new Error("等待本地 Next.js 服务启动超时（30 秒）"));
        return;
      }
      setTimeout(attempt, 220);
    }

    attempt();
  });
}

/**
 * 拉起内置 Next.js standalone 服务
 */
async function startNextServer() {
  if (isDevFlag) {
    const devUrl = (process.env.ELECTRON_DEV_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
    serverBaseUrl = devUrl;
    return devUrl;
  }

  const standalone = resolveStandaloneServer();
  if (!standalone) {
    throw new Error(
      "未找到 Next.js standalone 服务入口（.next/standalone/server.js）。请先在项目根目录执行 npm run build。"
    );
  }

  const port = await findPreferredPort(3000);
  serverPort = port;
  const userDbPath = prepareWritableDatabasePath();
  const userAssetsDir = path.join(app.getPath("userData"), "exam-assets");
  fs.mkdirSync(userAssetsDir, { recursive: true });

  const openBankCandidates = [
    path.join(process.resourcesPath, "data", "open-bank"),
    path.join(__dirname, "..", "data", "open-bank"),
  ];
  const openBankDir = openBankCandidates.find((p) => fs.existsSync(p));

  const scriptsCandidates = [
    path.join(process.resourcesPath, "scripts"),
    path.join(__dirname, "..", "scripts"),
  ];
  const scriptsDir = scriptsCandidates.find((p) => fs.existsSync(p));

  const baseUrl = `http://127.0.0.1:${port}`;

  const childEnv = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    HOSTNAME: "0.0.0.0",
    PORT: String(port),
    GONGKAO_DB_PATH: userDbPath,
    GONGKAO_ASSETS_DIR: userAssetsDir,
    ...(openBankDir ? { GONGKAO_OPEN_BANK_DIR: openBankDir } : {}),
    ...(scriptsDir ? { GONGKAO_SCRIPTS_DIR: scriptsDir } : {}),
    NEXT_TELEMETRY_DISABLED: "1",
  };

  serverProcess = spawn(process.execPath, [standalone.entry], {
    cwd: standalone.cwd,
    env: childEnv,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  serverProcess.stdout?.on("data", (chunk) => {
    process.stdout.write(`[next] ${chunk}`);
  });
  serverProcess.stderr?.on("data", (chunk) => {
    process.stderr.write(`[next:err] ${chunk}`);
  });

  serverProcess.on("exit", (code, signal) => {
    console.log(`[GongKao Desktop] Next server exited (code=${code}, signal=${signal})`);
    serverProcess = null;
  });

  await waitForServerReady(`${baseUrl}/api/profile`, 30000);
  serverBaseUrl = baseUrl;
  return baseUrl;
}

/**
 * 彻底回收内置 Node 子进程，绝不在 Windows / macOS 上残留孤儿进程
 */
function stopNextServer(forceSync = false) {
  if (!serverProcess) return;
  const proc = serverProcess;
  const pid = proc.pid;
  serverProcess = null;

  if (!pid || proc.exitCode !== null) return;

  try {
    if (isWin) {
      // Windows 使用 taskkill /T 强制终止整个进程树，杜绝残留子进程
      if (forceSync) {
        execFileSync("taskkill", ["/pid", String(pid), "/T", "/F"], {
          stdio: "ignore",
          windowsHide: true,
        });
      } else {
        spawn("taskkill", ["/pid", String(pid), "/T", "/F"], {
          stdio: "ignore",
          windowsHide: true,
        });
      }
    } else {
      proc.kill("SIGTERM");
      if (!forceSync) {
        setTimeout(() => {
          try {
            process.kill(pid, 0);
            process.kill(pid, "SIGKILL");
          } catch {
            // already exited
          }
        }, 1500).unref();
      }
    }
  } catch {
    try {
      proc.kill("SIGKILL");
    } catch {
      // already gone
    }
  }
}

/**
 * 构造原生中文菜单栏（重点优化 macOS ⌘ 快捷键体系）
 */
function buildAppMenu() {
  const navigateTo = (route) => {
    if (!mainWindow || !serverBaseUrl) return;
    mainWindow.loadURL(`${serverBaseUrl}${route}`);
  };

  const template = [
    ...(isMac
      ? [
          {
            label: "考公智脑",
            submenu: [
              { label: "关于 考公智脑", role: "about" },
              { type: "separator" },
              {
                label: "偏好设置…",
                accelerator: "Cmd+,",
                click: () => navigateTo("/settings"),
              },
              { type: "separator" },
              { label: "服务", role: "services" },
              { type: "separator" },
              { label: "隐藏 考公智脑", role: "hide" },
              { label: "隐藏其他应用", role: "hideOthers" },
              { label: "显示全部", role: "unhide" },
              { type: "separator" },
              { label: "退出 考公智脑", role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "编辑",
      submenu: [
        { label: "撤销", role: "undo" },
        { label: "重做", role: "redo" },
        { type: "separator" },
        { label: "剪切", role: "cut" },
        { label: "复制", role: "copy" },
        { label: "粘贴", role: "paste" },
        ...(isMac
          ? [{ label: "粘贴并匹配样式", role: "pasteAndMatchStyle" }]
          : []),
        { label: "删除", role: "delete" },
        { type: "separator" },
        { label: "全选", role: "selectAll" },
      ],
    },
    {
      label: "导航",
      submenu: [
        { label: "上岸作战舱", accelerator: "CmdOrCtrl+1", click: () => navigateTo("/") },
        { label: "行测思维链", accelerator: "CmdOrCtrl+2", click: () => navigateTo("/xingce") },
        { label: "知识星河", accelerator: "CmdOrCtrl+3", click: () => navigateTo("/galaxy") },
        { label: "全真模考", accelerator: "CmdOrCtrl+4", click: () => navigateTo("/mock") },
        { label: "申论解剖台", accelerator: "CmdOrCtrl+5", click: () => navigateTo("/shenlun") },
        { label: "选岗罗盘", accelerator: "CmdOrCtrl+6", click: () => navigateTo("/posts") },
        { label: "一键配置题库与岗位库", accelerator: "CmdOrCtrl+7", click: () => navigateTo("/import") },
        { type: "separator" },
        {
          label: "手机局域网联机地址…",
          click: () => {
            const ips = getLanIpv4Addresses();
            const urls = ips.length
              ? ips.map((ip) => `http://${ip}:${serverPort}`)
              : [`http://127.0.0.1:${serverPort}`];
            const primary = urls[0];
            const res = dialog.showMessageBoxSync(mainWindow, {
              type: "info",
              title: "手机端局域网联机地址",
              message: "让手机与电脑连在同一个 Wi-Fi，即可通过 Android APK / iOS App / 浏览器访问：",
              detail: `${urls.join("\n")}\n\n提示：首次联机如提示超时，请在系统防火墙放行 TCP ${serverPort} 端口。`,
              buttons: ["复制首选地址", "关闭"],
              defaultId: 0,
            });
            if (res === 0) clipboard.writeText(primary);
          },
        },
      ],
    },
    {
      label: "视图",
      submenu: [
        { label: "重新加载", role: "reload" },
        { label: "强制重新加载", role: "forceReload" },
        { type: "separator" },
        { label: "实际大小", role: "resetZoom" },
        { label: "放大", role: "zoomIn" },
        { label: "缩小", role: "zoomOut" },
        { type: "separator" },
        { label: "切换全屏", role: "togglefullscreen" },
        { type: "separator" },
        { label: "开发者工具", role: "toggleDevTools" },
      ],
    },
    {
      label: "窗口",
      submenu: [
        { label: "最小化", role: "minimize" },
        { label: "缩放", role: "zoom" },
        ...(isMac
          ? [
              { type: "separator" },
              { label: "前置全部窗口", role: "front" },
            ]
          : [{ label: "关闭窗口", role: "close" }]),
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function resolveWindowIcon() {
  const candidates = [
    path.join(process.resourcesPath, "standalone", "public", "icons", "icon-512.png"),
    path.join(__dirname, "..", "public", "icons", "icon-512.png"),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function createMainWindow(targetUrl) {
  const iconPath = resolveWindowIcon();

  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1024,
    minHeight: 680,
    title: "考公智脑 · 上岸作战舱",
    backgroundColor: "#F7F5F0",
    show: false,
    ...(iconPath && !isMac ? { icon: iconPath } : {}),
    ...(isMac
      ? {
          titleBarStyle: "hiddenInset",
          trafficLightPosition: { x: 14, y: 14 },
        }
      : {
          frame: true,
          autoHideMenuBar: true,
        }),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  // 外部链接使用系统默认浏览器打开，应用内跳转保持在主窗口
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (serverBaseUrl && url.startsWith(serverBaseUrl)) {
      return { action: "allow" };
    }
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  win.once("ready-to-show", () => {
    win.show();
    if (isMac) app.focus({ steal: true });
  });

  win.on("closed", () => {
    mainWindow = null;
  });

  win.loadURL(targetUrl);
  mainWindow = win;
  return win;
}

app.setName("考公智脑");

app.whenReady().then(async () => {
  buildAppMenu();

  try {
    const url = await startNextServer();
    createMainWindow(url);
  } catch (err) {
    console.error("[GongKao Desktop] Startup failed:", err);
    dialog.showErrorBox(
      "考公智脑启动失败",
      err instanceof Error ? err.message : String(err)
    );
    stopNextServer(true);
    app.quit();
  }

  // macOS 点击 Dock 图标自动恢复/重建窗口
  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      if (!serverBaseUrl) {
        try {
          await startNextServer();
        } catch (err) {
          dialog.showErrorBox(
            "考公智脑服务异常",
            err instanceof Error ? err.message : String(err)
          );
          return;
        }
      }
      createMainWindow(serverBaseUrl);
    } else if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on("window-all-closed", () => {
  if (!isMac) {
    isQuitting = true;
    stopNextServer(false);
    app.quit();
  }
});

app.on("before-quit", () => {
  isQuitting = true;
  stopNextServer(false);
});

app.on("will-quit", () => {
  stopNextServer(true);
});

process.on("SIGINT", () => {
  if (!isQuitting) {
    isQuitting = true;
    stopNextServer(true);
    app.quit();
  }
});

process.on("SIGTERM", () => {
  if (!isQuitting) {
    isQuitting = true;
    stopNextServer(true);
    app.quit();
  }
});

process.on("exit", () => {
  stopNextServer(true);
});
