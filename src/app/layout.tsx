import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { StandaloneMobileBoot } from "@/components/layout/StandaloneMobileBoot";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F7F5F0" }, { media: "(prefers-color-scheme: dark)", color: "#0E1116" }],
};

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "考公智脑" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  title: { default: "考公智脑 · 上岸作战舱", template: "%s · 考公智脑" },
  description: "以思维链拆解行测，以结构化表达驾驭申论。专注每一次有效进步。",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const isMobileStandalone = process.env.NEXT_PUBLIC_STANDALONE_MOBILE === "1";
  return <html lang="zh-CN" data-theme="paper" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('gongkao-theme');if(t!=='dark'&&t!=='paper'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'paper';}document.documentElement.dataset.theme=t;var c=t==='dark'?'#0E1116':'#F7F5F0';document.documentElement.style.backgroundColor=c;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',c);else{var nm=document.createElement('meta');nm.name='theme-color';nm.content=c;document.head.appendChild(nm);}if(window.__GONGKAO_NATIVE_UI__&&window.__GONGKAO_NATIVE_UI__.setSystemTheme){window.__GONGKAO_NATIVE_UI__.setSystemTheme(t,c);}if(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.gongkaoNativeTheme){window.webkit.messageHandlers.gongkaoNativeTheme.postMessage({theme:t,color:c});}}catch(e){};try{var ua=navigator.userAgent;var root=document.documentElement;if(/Mac/i.test(navigator.platform))root.classList.add('is-mac');if(/Electron/i.test(ua))root.classList.add('is-electron');if(!${isMobileStandalone}&&'serviceWorker' in navigator&&(${process.env.NODE_ENV === 'production'}||!['localhost','127.0.0.1','[::1]'].includes(location.hostname))){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}}catch(e){}` }} /></head>
    <body><StandaloneMobileBoot><AppShell>{children}</AppShell></StandaloneMobileBoot></body>
  </html>;
}
