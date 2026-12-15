"use client";

import type { XingceQuestion } from "@/types/domain";

function isAllowedImageUrl(p: string): boolean {
  if (typeof p !== "string") return false;
  if (p.split("/").includes("..")) return false;
  if (/^\/exam-assets\/[a-zA-Z0-9_\-/.]+\.(?:png|jpe?g|webp|gif)$/i.test(p)) return true;
  if (
    /^https:\/\/(?:raw\.githubusercontent\.com\/ProfessorZhi\/gwy-zhenti\/|gh-proxy\.org\/https:\/\/raw\.githubusercontent\.com\/ProfessorZhi\/gwy-zhenti\/)[a-zA-Z0-9_\-/.%]+\.(?:png|jpe?g|webp|gif)$/i.test(
      p
    )
  ) {
    return true;
  }
  return false;
}

export function ExamImages({ paths, label = "试题图片" }: { paths?: string[]; label?: string }) {
  const safe = (Array.isArray(paths) ? paths : []).filter(isAllowedImageUrl);
  if (safe.length === 0) return null;
  return (
    <span className="block space-y-3">
      {safe.map((src, i) => (
        <img
          key={`${src}-${i}`}
          src={src}
          alt={`${label} ${i + 1}`}
          loading="lazy"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.apiFallback && src.startsWith("/exam-assets/")) {
              img.dataset.apiFallback = "1";
              img.src = `/api${src}`;
            } else if (
              !img.dataset.rawFallback &&
              src.startsWith("https://gh-proxy.org/https://raw.githubusercontent.com/")
            ) {
              img.dataset.rawFallback = "1";
              img.src = src.replace("https://gh-proxy.org/", "");
            }
          }}
          className="max-h-[720px] max-w-full rounded-lg bg-white object-contain"
        />
      ))}
    </span>
  );
}

export function OfficialAnalysis({ question }: { question: XingceQuestion }) {
  return (
    <details className="my-4 rounded-xl border border-sky-500/30 p-4" open>
      <summary className="cursor-pointer font-semibold">📖 完整逐项解析</summary>
      <p className="mt-3 whitespace-pre-wrap leading-7">
        {question.officialAnalysis?.trim() || "本题尚未收录官方解析；起手式为辅助学习内容。"}
      </p>
    </details>
  );
}
