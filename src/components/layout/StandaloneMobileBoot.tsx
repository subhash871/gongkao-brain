"use client";

import type { ReactNode } from "react";
import { handleStandaloneApiRequest } from "@/lib/mobile-runtime/local-api";

const IS_STANDALONE_MOBILE = process.env.NEXT_PUBLIC_STANDALONE_MOBILE === "1";

let fetchPatched = false;

function installMobileFetchInterceptorOnce() {
  if (!IS_STANDALONE_MOBILE || fetchPatched || typeof window === "undefined") return;
  fetchPatched = true;
  const origFetch = window.fetch.bind(window);

  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      const rawUrl =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const url = new URL(rawUrl, window.location.origin);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
        return handleStandaloneApiRequest(origFetch, input, init);
      }
    } catch {
      // Fall through to native fetch
    }
    return origFetch(input, init);
  };
}

// Install synchronously at client module load AND on render before AppShell effects run
installMobileFetchInterceptorOnce();

export function StandaloneMobileBoot({ children }: { children: ReactNode }) {
  installMobileFetchInterceptorOnce();
  return <>{children}</>;
}
