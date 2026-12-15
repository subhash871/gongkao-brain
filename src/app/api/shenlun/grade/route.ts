import { NextRequest, NextResponse } from "next/server";
import { SHENLUN_CASES } from "@/data/shenlun-cases";
import { callOpenAiCompatible } from "@/lib/ai-gateway";
import {
  getUserProfile,
  listCustomShenlunCases,
  listShenlunSubmissions,
  saveShenlunSubmission,
} from "@/lib/db";
import { gradeShenlunWithAiFallback } from "@/lib/shenlun-grader";
import { uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeImageDataUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(trimmed)) {
    return trimmed;
  }
  return `data:image/jpeg;base64,${trimmed}`;
}

export async function GET(req: NextRequest) {
  try {
    const caseId = req.nextUrl.searchParams.get("caseId")?.trim() || undefined;
    const submissions = listShenlunSubmissions(caseId);
    return NextResponse.json({
      submissions,
      total: submissions.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取申论批改历史失败",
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
        { ok: false, error: "请求体必须是合法 JSON 对象" },
        { status: 400 }
      );
    }

    const caseId = typeof body.caseId === "string" ? body.caseId.trim() : "";
    if (!caseId) {
      return NextResponse.json(
        { ok: false, error: "缺少必填字段 caseId" },
        { status: 400 }
      );
    }

    const shenlunCase =
      SHENLUN_CASES.find((c) => c.id === caseId) ??
      listCustomShenlunCases().find((c) => c.id === caseId);
    if (!shenlunCase) {
      return NextResponse.json(
        { ok: false, error: `未找到申论真题案例: ${caseId}` },
        { status: 404 }
      );
    }

    const mode = body.mode === "ocr_image" ? "ocr_image" : "text";
    const rawDraft = typeof body.draft === "string" ? body.draft.trim() : "";
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";

    const profile = getUserProfile();
    const aiEnabled = Boolean(
      profile.aiConfig.enabled && profile.aiConfig.apiKey?.trim() && profile.aiConfig.baseUrl?.trim()
    );

    let finalDraft = rawDraft;
    let recognizedText: string | undefined;
    let ocrNotice: string | undefined;
    let ocrUsedAi = false;

    if (mode === "ocr_image") {
      if (imageBase64.length > 12_000_000) {
        return NextResponse.json(
          { ok: false, error: "上传图片体积过大，请压缩至 8MB 以内后重试。" },
          { status: 400 }
        );
      }
      if (!imageBase64 && !rawDraft) {
        return NextResponse.json(
          { ok: false, error: "手写拍照批改模式需要上传答题卡图片（imageBase64）" },
          { status: 400 }
        );
      }

      if (imageBase64 && aiEnabled) {
        const imageUrl = normalizeImageDataUrl(imageBase64);
        const ocrRes = await callOpenAiCompatible(
          profile.aiConfig,
          [
            {
              role: "system",
              content:
                "你是公务员考试申论手写方格纸 OCR 转写专家。请精准、逐字识别图片中的考生手写正文，保留原有的分条序号与标点符号，不增删改写考生原意，不输出任何多余说明。",
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `请转写这张申论手写方格纸图片中的作答内容（对应题目：${shenlunCase.title}）。`,
                },
                {
                  type: "image_url",
                  image_url: { url: imageUrl },
                },
              ],
            },
          ],
          { temperature: 0.1, maxTokens: 1600 }
        );

        if (ocrRes.ok && ocrRes.content.trim().length >= 8) {
          recognizedText = ocrRes.content.trim();
          finalDraft = recognizedText;
          ocrUsedAi = true;
        } else {
          recognizedText = rawDraft || shenlunCase.demoDraft;
          finalDraft = recognizedText;
          ocrNotice = `多模态视觉识别暂不可用（${ocrRes.error ?? "当前模型可能不支持图片输入"}），已自动回退至本地演示识别稿完成四维阅卷精批。`;
        }
      } else {
        recognizedText = rawDraft || shenlunCase.demoDraft;
        finalDraft = recognizedText;
        ocrNotice =
          "未启用多模态 AI Key：已自动切换【本地离线演示识别模式】，提取示例手写稿并完成四维精批与 Git-Diff 升格；前往「设置中心」配置支持视觉的 OpenAI 兼容模型（如 GPT-4o / Qwen-VL / Gemini）即可解锁真实方格纸 OCR。";
      }
    } else if (finalDraft.length < 10) {
      return NextResponse.json(
        { ok: false, error: "作答内容过短，请至少输入 10 个字后再提交四维阅卷精批。" },
        { status: 400 }
      );
    }

    const grade = await gradeShenlunWithAiFallback(
      shenlunCase,
      finalDraft,
      profile.aiConfig
    );

    const submissionId = uid("sl");
    saveShenlunSubmission(submissionId, shenlunCase.id, finalDraft, grade);

    return NextResponse.json({
      ok: true,
      submissionId,
      grade,
      ...(recognizedText !== undefined ? { recognizedText } : {}),
      ...(ocrNotice ? { ocrNotice } : {}),
      ocrUsedAi,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "申论批改服务异常",
      },
      { status: 500 }
    );
  }
}
