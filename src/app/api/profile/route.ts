import { NextRequest, NextResponse } from "next/server";
import { callOpenAiCompatible } from "@/lib/ai-gateway";
import { computeAnalytics } from "@/lib/analytics";
import {
  getUserProfile,
  listAllAttempts,
  listFsrsCards,
  resetAllLearningData,
  saveUserProfile,
} from "@/lib/db";
import { ensureStarterBankBootstrapped } from "@/lib/data-sync/sync-engine";
import { isCardDue } from "@/lib/fsrs";
import { getTotalQuestionCount } from "@/lib/question-bank";
import {
  XINGCE_MODULE_META,
  type AiConfig,
  type ExamCategory,
  type PacingModuleConfig,
  type UserProfile,
  type XingceModule,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_EXAM_CATEGORIES = new Set<ExamCategory>([
  "guokao",
  "shengkao",
  "xuandiao",
  "shiyedanwei",
  "custom",
]);

const VALID_MODULES = new Set<XingceModule>(
  Object.keys(XINGCE_MODULE_META) as XingceModule[]
);

function maskApiKey(key?: string): string {
  const trimmed = key?.trim() ?? "";
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "****";
  return `${trimmed.slice(0, 4)}****${trimmed.slice(-4)}`;
}

function buildProfilePayload() {
  ensureStarterBankBootstrapped();
  const profile = getUserProfile();
  const attempts = listAllAttempts();
  const fsrsCards = listFsrsCards();
  const dueFsrsCount = fsrsCards.filter((card) => isCardDue(card)).length;
  const analytics = computeAnalytics(attempts, dueFsrsCount);
  const totalQuestions = getTotalQuestionCount();

  // Never send raw secret API key to browser DTO
  const publicProfile: UserProfile = {
    ...profile,
    aiConfig: {
      baseUrl: profile.aiConfig.baseUrl,
      apiKey: "",
      model: profile.aiConfig.model,
      enabled: profile.aiConfig.enabled,
    },
  };

  return {
    profile: publicProfile,
    hasApiKey: Boolean(profile.aiConfig.apiKey?.trim()),
    maskedApiKey: maskApiKey(profile.aiConfig.apiKey),
    analytics,
    dueFsrsCount,
    totalQuestions,
  };
}

function sanitizePacingPlan(raw: unknown): PacingModuleConfig[] | undefined {
  if (!Array.isArray(raw) || raw.length !== 6) return undefined;
  const seen = new Set<XingceModule>();
  const cleaned: PacingModuleConfig[] = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") return undefined;
    const mod = String(item.module ?? "") as XingceModule;
    if (!VALID_MODULES.has(mod) || seen.has(mod)) return undefined;
    seen.add(mod);

    const orderNum = Number(item.order);
    const minutesNum = Number(item.minutes);
    const questionCountNum = Number(item.questionCount);
    const skipThresholdNum = Number(item.skipThresholdSec);

    cleaned.push({
      module: mod,
      order: Number.isFinite(orderNum) ? Math.max(1, Math.min(6, Math.round(orderNum))) : i + 1,
      minutes: Number.isFinite(minutesNum)
        ? Math.max(3, Math.min(60, Math.round(minutesNum)))
        : XINGCE_MODULE_META[mod].defaultMinutes,
      questionCount: Number.isFinite(questionCountNum)
        ? Math.max(1, Math.min(60, Math.round(questionCountNum)))
        : XINGCE_MODULE_META[mod].defaultQuestions,
      skipThresholdSec: Number.isFinite(skipThresholdNum)
        ? Math.max(15, Math.min(240, Math.round(skipThresholdNum)))
        : 60,
    });
  }

  return cleaned;
}

export async function GET() {
  try {
    return NextResponse.json(buildProfilePayload());
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取个人档案失败",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "请求体必须是合法的 JSON 对象" },
        { status: 400 }
      );
    }

    // Action 1: Reset learning data (or factory reset including onboarding)
    if (body.action === "reset_data") {
      resetAllLearningData(false);
      return NextResponse.json({
        ok: true,
        message: "已清空全部做题记录、FSRS 复习队列、申论批改历史与微道场记录",
        ...buildProfilePayload(),
      });
    }

    if (body.action === "reset_onboarding") {
      saveUserProfile({ onboardingCompleted: false });
      return NextResponse.json({
        ok: true,
        message: "已重新开启首次引导，可重新设置昵称、考试与岗位",
        ...buildProfilePayload(),
      });
    }

    if (body.action === "factory_reset") {
      resetAllLearningData(true);
      return NextResponse.json({
        ok: true,
        message: "已恢复纯净初始状态（题库与岗位库完好保留）",
        ...buildProfilePayload(),
      });
    }

    // Action 2: Test OpenAI-compatible AI connectivity
    if (body.action === "test_ai") {
      const current = getUserProfile().aiConfig;
      const incoming =
        body.aiConfig && typeof body.aiConfig === "object"
          ? (body.aiConfig as Partial<AiConfig>)
          : {};

      const testConfig: AiConfig = {
        baseUrl:
          typeof incoming.baseUrl === "string" && incoming.baseUrl.trim()
            ? incoming.baseUrl.trim()
            : current.baseUrl.trim(),
        apiKey:
          typeof incoming.apiKey === "string" && incoming.apiKey.trim()
            ? incoming.apiKey.trim()
            : current.apiKey.trim(),
        model:
          typeof incoming.model === "string" && incoming.model.trim()
            ? incoming.model.trim()
            : current.model.trim() || "gpt-4o-mini",
        enabled: true,
      };

      if (!testConfig.baseUrl || !testConfig.apiKey) {
        return NextResponse.json({
          ok: false,
          status: "unconfigured",
          latencyMs: 0,
          model: testConfig.model,
          error: "请先填写完整的 Base URL 和 API Key 再进行连通性测试。",
        });
      }

      if (!/^https?:\/\//i.test(testConfig.baseUrl)) {
        return NextResponse.json({
          ok: false,
          status: "invalid_url",
          latencyMs: 0,
          model: testConfig.model,
          error: "Base URL 格式无效，必须以 http:// 或 https:// 开头。",
        });
      }

      const startMs = Date.now();
      const res = await callOpenAiCompatible(
        testConfig,
        [
          {
            role: "system",
            content: "你是接口连通性探针，请只回复两个字母：OK",
          },
          {
            role: "user",
            content: "ping",
          },
        ],
        { temperature: 0, maxTokens: 20 }
      );
      const latencyMs = Date.now() - startMs;

      return NextResponse.json({
        ok: res.ok,
        status: res.ok ? "connected" : "failed",
        latencyMs,
        model: res.model ?? testConfig.model,
        reply: res.content.trim().slice(0, 120),
        error: res.error,
      });
    }

    // Action 3: Update UserProfile
    const source =
      body.profile && typeof body.profile === "object"
        ? (body.profile as Record<string, unknown>)
        : body;

    const patch: Partial<UserProfile> = {};

    if (typeof source.nickname === "string") {
      patch.nickname = source.nickname.trim().slice(0, 32);
    }

    if (typeof source.onboardingCompleted === "boolean") {
      patch.onboardingCompleted = source.onboardingCompleted;
    }

    if (
      typeof source.examCategory === "string" &&
      VALID_EXAM_CATEGORIES.has(source.examCategory as ExamCategory)
    ) {
      patch.examCategory = source.examCategory as ExamCategory;
    }

    if (typeof source.examProvince === "string") {
      patch.examProvince = source.examProvince.trim().slice(0, 30) || undefined;
    }

    if (typeof source.targetExamName === "string" && source.targetExamName.trim()) {
      patch.targetExamName = source.targetExamName.trim().slice(0, 80);
    }

    if (typeof source.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(source.examDate.trim())) {
      patch.examDate = source.examDate.trim();
    }

    if (source.dailyHours !== undefined) {
      const hours = Number(source.dailyHours);
      if (Number.isFinite(hours)) {
        patch.dailyHours = Number(Math.max(0.5, Math.min(16, hours)).toFixed(1));
      }
    }

    if (source.targetScore !== undefined) {
      const score = Number(source.targetScore);
      if (Number.isFinite(score)) {
        patch.targetScore = Number(Math.max(40, Math.min(200, score)).toFixed(1));
      }
    }

    if (source.clearTargetPost === true) {
      patch.targetPostId = undefined;
      patch.targetPostName = undefined;
    } else {
      if (typeof source.targetPostId === "string") {
        patch.targetPostId = source.targetPostId.trim() || undefined;
      }

      if (typeof source.targetPostName === "string") {
        patch.targetPostName = source.targetPostName.trim().slice(0, 120) || undefined;
      }
    }

    if (source.theme === "paper" || source.theme === "dark") {
      patch.theme = source.theme;
    }

    if (source.pacingPlan !== undefined) {
      const cleanedPlan = sanitizePacingPlan(source.pacingPlan);
      if (!cleanedPlan) {
        return NextResponse.json(
          { ok: false, error: "考场配速方案必须包含完整的 6 个不重复行测模块配置" },
          { status: 400 }
        );
      }
      patch.pacingPlan = cleanedPlan;
    }

    if (source.aiConfig && typeof source.aiConfig === "object") {
      const currentAi = getUserProfile().aiConfig;
      const incomingAi = source.aiConfig as Record<string, unknown>;
      const clearApiKey = incomingAi.clearApiKey === true;
      const newRawKey =
        typeof incomingAi.apiKey === "string" ? incomingAi.apiKey.trim() : "";

      patch.aiConfig = {
        baseUrl:
          typeof incomingAi.baseUrl === "string"
            ? incomingAi.baseUrl.trim()
            : currentAi.baseUrl,
        // Preserve stored key when user did not enter a replacement; clear only via explicit flag
        apiKey: clearApiKey ? "" : newRawKey ? newRawKey : currentAi.apiKey,
        model:
          typeof incomingAi.model === "string"
            ? incomingAi.model.trim() || "gpt-4o-mini"
            : currentAi.model,
        enabled:
          typeof incomingAi.enabled === "boolean"
            ? incomingAi.enabled
            : currentAi.enabled,
      };
    }

    saveUserProfile(patch);

    return NextResponse.json({
      ok: true,
      ...buildProfilePayload(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "保存个人配置失败",
      },
      { status: 500 }
    );
  }
}
