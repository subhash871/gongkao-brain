import type { AiConfig } from "@/types/domain";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
}

export interface AiCompletionResult {
  ok: boolean;
  content: string;
  error?: string;
  model?: string;
}

export async function callOpenAiCompatible(
  config: AiConfig,
  messages: ChatMessage[],
  options?: { temperature?: number; jsonMode?: boolean; maxTokens?: number }
): Promise<AiCompletionResult> {
  if (!config.enabled || !config.apiKey?.trim() || !config.baseUrl?.trim()) {
    return {
      ok: false,
      content: "",
      error: "AI 接口未启用或未填写 API Key（已自动切换本地智能规则引擎）",
    };
  }

  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const body: Record<string, unknown> = {
    model: config.model || "gpt-4o-mini",
    messages,
    temperature: options?.temperature ?? 0.3,
    max_tokens: options?.maxTokens ?? 1800,
  };
  if (options?.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        ok: false,
        content: "",
        error: `上游 AI 服务返回 HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      model?: string;
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return {
      ok: Boolean(text),
      content: text,
      model: data.model ?? config.model,
      error: text ? undefined : "模型返回空内容",
    };
  } catch (err) {
    return {
      ok: false,
      content: "",
      error: err instanceof Error ? err.message : "网络请求异常",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function extractJsonBlock<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const match = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (match?.[1]) {
      try {
        return JSON.parse(match[1]) as T;
      } catch {
        return null;
      }
    }
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}
