/* eslint-disable no-restricted-globals */
/**
 * 考公智脑 · PWA Service Worker
 *
 * 缓存策略：
 * 1. /api/* 与 HMR 请求：严格直走网络，绝不缓存，保障刷题、模考、FSRS 与选岗数据实时准确。
 * 2. 图标 / 字体 / Next.js 不可变构建静态资源：缓存优先（Cache-First），加速二次打开与主屏启动。
 * 3. 页面导航请求（mode === "navigate"）：网络优先（Network-First），离线或弱网时自动回退缓存。
 */

const CACHE_VERSION = "v1";
const STATIC_CACHE = `gongkao-brain-static-${CACHE_VERSION}`;
const PAGE_CACHE = `gongkao-brain-pages-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/icon.svg",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("gongkao-brain-") && k !== STATIC_CACHE && k !== PAGE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableStaticAsset(pathname) {
  // 不缓存海量试题原图目录（exam-assets），避免占用移动端本地存储配额
  if (pathname.startsWith("/exam-assets/")) return false;
  if (pathname.startsWith("/icons/")) return true;
  if (pathname === "/icon.svg" || pathname === "/manifest.webmanifest") return true;
  if (pathname.startsWith("/_next/static/")) return true;
  return /\.(?:woff2?|ttf|otf|ico)$/i.test(pathname);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 所有后端 API 与开发热更新请求严格直走网络，绝不拦截缓存
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/webpack-hmr")
  ) {
    return;
  }

  // 静态图标、字体与 Next 不可变静态分包：缓存优先
  if (isCacheableStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok && response.type === "basic") {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      })
    );
    return;
  }

  // 页面导航：网络优先，失败时回退至最近一次缓存
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches
              .open(PAGE_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(PAGE_CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match("/")) ||
            new Response(
              "<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>考公智脑 · 离线提示</title><body style='font-family:system-ui,-apple-system,sans-serif;background:#F7F5F0;color:#1B3B6F;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;margin:0'><div style='max-width:360px;text-align:center'><h1 style='font-size:20px;margin:0 0 8px'>考公智脑暂时无法连接服务</h1><p style='font-size:14px;color:#475569;line-height:1.6'>请确认电脑端或局域网服务已启动，稍后刷新重试。</p><button onclick='location.reload()' style='margin-top:16px;background:#1B3B6F;color:#fff;border:0;border-radius:10px;padding:10px 20px;font-size:14px;cursor:pointer'>重新连接</button></div></body></html>",
              {
                status: 503,
                headers: { "Content-Type": "text/html; charset=utf-8" },
              }
            )
          );
        })
    );
  }
});
