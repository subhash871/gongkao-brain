import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "考公智脑 · 上岸作战舱",
    short_name: "考公智脑",
    description:
      "以思维链拆解行测，以结构化表达驾驭申论。覆盖 3.7 万历年真题、236 套全真整卷、260 篇申论解剖与 15.2 万选岗罗盘。",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F7F5F0",
    theme_color: "#F7F5F0",
    lang: "zh-CN",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "行测思维链",
        short_name: "行测",
        description: "母题拆解与秒杀思维链刷题训练",
        url: "/xingce",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "知识星河",
        short_name: "星河",
        description: "3D 行测申论考点知识图谱与掌握度总览",
        url: "/galaxy",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "全真模考",
        short_name: "模考",
        description: "236 套国省考历年完整原卷限时实战",
        url: "/mock",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "申论解剖",
        short_name: "申论",
        description: "五色笔材料拆解、红格方格纸与四维精批",
        url: "/shenlun",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
