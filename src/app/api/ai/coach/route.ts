import { NextRequest, NextResponse } from "next/server";
import { callOpenAiCompatible, type ChatMessage } from "@/lib/ai-gateway";
import { getUserProfile } from "@/lib/db";
import { getQuestionByIdFast } from "@/lib/question-bank";
import {
  ROOT_CAUSE_META,
  XINGCE_MODULE_META,
  type AttemptRecord,
  type ConfidenceLevel,
  type OptionKey,
  type RootCauseTag,
  type XingceQuestion,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CoachAttemptContext {
  selected?: OptionKey | "SKIP";
  isCorrect?: boolean;
  isSkipped?: boolean;
  timeSpentSec?: number;
  confidence?: ConfidenceLevel;
  flipCount?: number;
  flipOutcome?: AttemptRecord["flipOutcome"];
  rootCause?: RootCauseTag;
  history?: { role: "user" | "assistant"; content: string }[];
}

function buildQuestionPromptBlock(q: XingceQuestion): string {
  const modLabel = XINGCE_MODULE_META[q.module].label;
  const optsText = q.options.map((o) => `${o.key}. ${o.text}`).join("\n");
  const trapsText = (["A", "B", "C", "D"] as OptionKey[])
    .map((k) => `- ${k}项解析：${q.analysis.traps[k]}`)
    .join("\n");

  const tableText = q.materialTable
    ? `\n【数据表】${q.materialTable.title}（单位：${q.materialTable.unit ?? "见表"}）\n表头：${q.materialTable.headers.join(" | ")}\n` +
      q.materialTable.rows.map((r) => r.join(" | ")).join("\n")
    : "";

  return `【模块/题型】${modLabel} · ${q.subType}（标准耗时 ${q.standardTimeSec}s，难度 ${q.difficulty}/5）
${q.material ? `【材料】${q.material}\n` : ""}${tableText}
【题干】${q.stem}
【选项】
${optsText}
【正确答案】${q.answer}
【5秒起手式】${q.analysis.trigger5s}
【核心信号词】${q.analysis.triggerKeywords.join("、")}
【极速破题】${q.analysis.fastSolve}${q.analysis.fastFormula ? `\n【速算公式】${q.analysis.fastFormula}` : ""}
【反出题人排雷】
${trapsText}`;
}

function buildContextSummary(q: XingceQuestion, ctx?: CoachAttemptContext): string {
  if (!ctx) return "考生尚未提交做题轨迹或处于自由提问阶段。";
  const parts: string[] = [];
  if (ctx.isSkipped || ctx.selected === "SKIP") {
    parts.push("考生选择了【战略跳过】");
  } else if (ctx.selected) {
    parts.push(
      `考生选择了 ${ctx.selected} 项（${ctx.isCorrect ? "答对" : "答错"}，正确答案为 ${q.answer}）`
    );
  }
  if (typeof ctx.timeSpentSec === "number") {
    const ratio = ctx.timeSpentSec / Math.max(1, q.standardTimeSec);
    parts.push(
      `耗时 ${Math.round(ctx.timeSpentSec)}s（标准 ${q.standardTimeSec}s，${
        ratio > 1.25 ? "明显超时" : ratio < 0.85 ? "速度优秀" : "节奏正常"
      }）`
    );
  }
  if (ctx.confidence) {
    const map: Record<ConfidenceLevel, string> = {
      sure: "稳拿",
      hesitant: "纠结二选一",
      guess: "纯蒙",
      skip: "战略跳过",
    };
    parts.push(`主观置信度：${map[ctx.confidence]}`);
  }
  if (ctx.flipOutcome && ctx.flipOutcome !== "none") {
    const flipMap = {
      right_to_wrong: "改选翻车（从对改错）",
      wrong_to_right: "改选救回（从错改对）",
      wrong_to_wrong: "改选仍错",
    };
    parts.push(`改选轨迹：${flipMap[ctx.flipOutcome]}`);
  }
  if (ctx.rootCause && ROOT_CAUSE_META[ctx.rootCause]) {
    parts.push(`标注错因：${ROOT_CAUSE_META[ctx.rootCause].label}`);
  }
  return parts.length > 0 ? parts.join("；") : "考生正在复盘本题。";
}

function buildModuleSocraticQuestions(q: XingceQuestion): string[] {
  switch (q.module) {
    case "ziliao":
      return [
        "第一步别急着动笔硬算：先看问法和材料时间/单位，你识别出本题考的是哪类核心模型（比重差 / 增长量百化分 / 基期倍数）了吗？",
        q.analysis.fastFormula
          ? "如果要求 10 秒内通过选项差距或百化分估算，你会先把哪个数字截位或化分数？"
          : "对比四个选项的首位与正负方向，能不能先直接砍掉两个干扰项？",
      ];
    case "shuliang":
      return [
        "看到题干里的比例/时间/人数关系，你能找到一个方便设特值（最小公倍数或比例份数）的突破口吗？",
        "这道题在考场上值不值得恋战？如果只用 30 秒列主干方程，核心等量关系是哪一句？",
      ];
    case "zhengzhi":
      return [
        "政治理论命题最爱在「核心定语、主体归属、程度副词（唯一/首要/根本）」上偷梁换柱——再扫一遍题干和选项，哪句话的定语被偷偷降级或偷换了？",
        "把选项放回中央最新权威表述的语境里，哪个表述既准确又没有以偏概全？",
      ];
    case "yanyu":
      return [
        "先找行文脉络的「转折/因果/对策」锚点或横线前后的呼应词，文段作者真正想强调的靶心是哪半句？",
        "把你纠结的两个选项放进语境做「词义轻重 + 感情色彩 + 搭配对象」三连排除，哪一个明显搭不上？",
      ];
    case "panduan":
      return [
        "先别凭语感选！如果把题干压缩成「论据 → 论点」或「图形特征树（对称/笔画/面/部分）」，最直接的逻辑桥梁或第一特征是什么？",
        "你排除或选中的那一项，是在直接打击/支持论点本身，还是在偷换概念/诉诸无关因素？",
      ];
    default:
      return [
        "先用题干里的关键时间点、法条主体或专业术语做「绝对化表述排雷」，哪一项明显违背基本法律或常识边界？",
        "如果把四个选项做横向对比，哪两项彼此构成矛盾或互斥提示？",
      ];
  }
}

function buildLocalCoachReply(
  q: XingceQuestion,
  userMessage: string,
  mode: "socratic" | "direct",
  ctx?: CoachAttemptContext
): { reply: string; suggestedFollowUps: string[] } {
  const modMeta = XINGCE_MODULE_META[q.module];
  const keywords = q.analysis.triggerKeywords.length
    ? q.analysis.triggerKeywords.map((k) => `「${k}」`).join("、")
    : `「${q.subType}」`;
  const msg = userMessage.trim();

  // Check if user explicitly asked about an option A/B/C/D
  const optMatch = msg.match(/(?:选|选项|项|为什么)?\s*([ABCD])\b/i);
  const askedOpt = optMatch ? (optMatch[1].toUpperCase() as OptionKey) : undefined;
  const wrongSelected =
    ctx?.selected && ctx.selected !== "SKIP" && ctx.selected !== q.answer
      ? ctx.selected
      : undefined;

  const footer =
    "\n\n---\n💡 *当前由「考公智脑本地教研教练引擎」驱动；前往「设置中心」配置任意 OpenAI 兼容大模型（DeepSeek / 通义千问 / GPT-4o 等）即可解锁更深度的多轮自由对话。*";

  if (mode === "direct") {
    const trapLines = (["A", "B", "C", "D"] as OptionKey[])
      .map((key) => {
        const tag =
          key === q.answer
            ? "✅ 正选"
            : key === wrongSelected
            ? "🚨 你的错选陷阱"
            : "❌ 干扰项";
        return `- **${key} 项（${tag}）**：${q.analysis.traps[key]}`;
      })
      .join("\n");

    const contextHeader = ctx
      ? `> **考情诊断**：${buildContextSummary(q, ctx)}\n\n`
      : "";

    const reply = `${contextHeader}### ⚡ 3 步考场极简秒杀拆解（${modMeta.label} · ${q.subType}）

**第 1 步 · 5 秒起手式信号**
看到 ${keywords}，立刻触发条件反射：${q.analysis.trigger5s}

**第 2 步 · 核心秒杀路径**
${q.analysis.fastSolve}${
      q.analysis.fastFormula ? `\n- **速算/破题模板**：\`${q.analysis.fastFormula}\`` : ""
    }

**第 3 步 · 锁定答案 \`${q.answer}\` & 反出题人逐项排雷**
${trapLines}${footer}`;

    return {
      reply,
      suggestedFollowUps: [
        "给我出一道同考点防背答案变式题",
        "这道题在考场上怎么压进标准耗时？",
        "总结这类题最容易踩的命题人陷阱",
      ],
    };
  }

  // Socratic Mode
  const diagLines: string[] = [];
  if (ctx?.flipOutcome === "right_to_wrong") {
    diagLines.push(
      "检测到你刚才**从对改错**——第一直觉其实已经触到命门，是二选一时的过度脑补把你带偏了。"
    );
  } else if (ctx?.isCorrect && ctx?.confidence === "guess") {
    diagLines.push(
      "虽然这题答对了，但你标的是**低置信度蒙对（伪掌握）**！考场换一组数字或定语极易翻车，我们现在把底层逻辑彻底焊死。"
    );
  } else if (ctx?.isSkipped) {
    diagLines.push(
      "你果断执行了**战略跳过**（懂得止损是考场高手素养！）。复盘阶段我们专门拆掉这道卡点，下次遇到同类题 10 秒拿分。"
    );
  } else if (wrongSelected) {
    diagLines.push(
      `你刚才选了 **${wrongSelected} 项**，先别急着看正确答案——命题人在 ${wrongSelected} 项埋的钩子是：**${q.analysis.traps[wrongSelected]}**。`
    );
  } else if (
    typeof ctx?.timeSpentSec === "number" &&
    ctx.timeSpentSec > q.standardTimeSec * 1.25
  ) {
    diagLines.push(
      `这道题标准耗时 ${q.standardTimeSec}s，你用了 ${Math.round(
        ctx.timeSpentSec
      )}s，属于典型的**会做但耗时黑洞**，核心要解决“起手式慢半拍”。`
    );
  } else {
    diagLines.push(
      `这是一道典型的「${modMeta.label} · ${q.subType}」，我们不直接背答案，按考场思维链一步步自己把正选逼出来。`
    );
  }

  const targetedHint: string[] = [];
  if (askedOpt && askedOpt !== q.answer) {
    targetedHint.push(
      `针对你追问的 **${askedOpt} 项**：注意检查它的漏洞——${q.analysis.traps[askedOpt]}`
    );
  } else if (askedOpt && askedOpt === q.answer) {
    targetedHint.push(
      `你盯上 **${askedOpt} 项** 很有眼光！试着用「${q.analysis.trigger5s}」来验证它为什么同时避开了所有命题陷阱。`
    );
  }

  if (/速算|公式|怎么算|太慢|超时/.test(msg)) {
    targetedHint.push(
      `提速提示：本题不必精算到底，起手式是「${q.analysis.trigger5s}」${
        q.analysis.fastFormula ? `，先试着套用模板 \`${q.analysis.fastFormula}\` 看首位或正负号。` : "。"
      }`
    );
  } else if (/答案|直接给|告诉我|实在不会|投降/.test(msg)) {
    targetedHint.push(
      `再推最后一把：本题最致命的破局线索是 **${q.analysis.trigger5s}**。如果想立刻看完整 3 步秒杀与逐项拆解，可直接点击切换到「直给秒杀」模式！`
    );
  }

  const socraticQs = buildModuleSocraticQuestions(q);

  const reply = `### 🧭 苏格拉底思维链引导（${modMeta.label} · ${q.subType}）

**1. 卡点诊断**
${diagLines.join("\n")}${targetedHint.length > 0 ? `\n\n**2. 针对性点拨**\n${targetedHint.join("\n")}` : ""}

**${targetedHint.length > 0 ? "3" : "2"}. 先锁定题干 5 秒信号词**
回看题干，把你的视线钉在 ${keywords} 上，记住这组信号对应的条件反射：**${q.analysis.trigger5s}**。

**${targetedHint.length > 0 ? "4" : "3"}. 回答我这两个问题，答案会自己浮出来**
1. ${socraticQs[0]}
2. ${socraticQs[1]}

你可以把你的思考直接发给我（例如：“我排除了某项，但在另外两项里纠结”），我们一步步把这道题打透！${footer}`;

  return {
    reply,
    suggestedFollowUps: [
      wrongSelected
        ? `为什么我选的 ${wrongSelected} 项是命题人陷阱？`
        : "这题的 5 秒起手式怎么快速看出来？",
      "我还是在二选一里纠结，再给一点提示",
      "切换直给模式，给我 3 步极简秒杀拆解",
    ],
  };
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

    const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
    if (!questionId) {
      return NextResponse.json(
        { ok: false, error: "缺少必填字段 questionId" },
        { status: 400 }
      );
    }

    const question = getQuestionByIdFast(questionId);
    if (!question) {
      return NextResponse.json(
        { ok: false, error: `未找到题目 ID: ${questionId}` },
        { status: 404 }
      );
    }

    const mode: "socratic" | "direct" = body.mode === "direct" ? "direct" : "socratic";
    const userMessage =
      typeof body.userMessage === "string" && body.userMessage.trim()
        ? body.userMessage.trim().slice(0, 1500)
        : mode === "direct"
        ? "请给我这道题的 3 步极简秒杀拆解与逐项排雷。"
        : "请结合我的做题轨迹，用苏格拉底式提问引导我找出本题思维卡点。";

    const attemptContext =
      body.attemptContext && typeof body.attemptContext === "object"
        ? (body.attemptContext as CoachAttemptContext)
        : undefined;

    const profile = getUserProfile();
    const aiEnabled = Boolean(
      profile.aiConfig.enabled && profile.aiConfig.apiKey?.trim() && profile.aiConfig.baseUrl?.trim()
    );

    if (aiEnabled) {
      const systemPrompt =
        mode === "socratic"
          ? `你是「考公智脑」顶级公考行测苏格拉底式私教。你的教学铁律：
1. 绝不在第一回合直接抛出正确答案字母（除非考生已经选对或明确表示放弃并强烈要求核对）；
2. 必须结合考生的做题轨迹（错选项、耗时、置信度、改选翻车），一针见血点破其思维卡点；
3. 精准引导考生关注本题的「5秒起手式信号词」，并用 1~2 个聚焦、好回答的苏格拉底反问让考生自己排除干扰项；
4. 语言干练、有实战压迫感与鼓励感，使用清晰的分点 Markdown 格式，控制在 280 字以内。`
          : `你是「考公智脑」考场极速提分教研总监。请严格按「3 步极简秒杀拆解」回复考生：
1. 第一步 · 5秒起手式（点出题干关键词与条件反射）；
2. 第二步 · 极速破题链（给出最快算法/逻辑链，拒绝啰嗦）；
3. 第三步 · 锁定正选 & 反出题人逐项排雷（重点拆解考生错选项为何是坑）。
语言凌厉清晰，用 Markdown 排版，控制在 380 字以内。`;

      const messages: ChatMessage[] = [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `以下是当前复盘题目的完整教研档案：\n${buildQuestionPromptBlock(
            question
          )}\n\n考生做题轨迹：${buildContextSummary(question, attemptContext)}`,
        },
        {
          role: "assistant",
          content: "我已掌握该题三层教研解析与考生的做题轨迹，请考生提问。",
        },
      ];

      const rawHistory = Array.isArray(attemptContext?.history)
        ? attemptContext.history
        : Array.isArray(body.history)
        ? (body.history as { role: "user" | "assistant"; content: string }[])
        : [];

      for (const turn of rawHistory.slice(-6)) {
        if (
          turn &&
          (turn.role === "user" || turn.role === "assistant") &&
          typeof turn.content === "string" &&
          turn.content.trim()
        ) {
          messages.push({ role: turn.role, content: turn.content.trim().slice(0, 1200) });
        }
      }

      messages.push({ role: "user", content: userMessage });

      const aiRes = await callOpenAiCompatible(profile.aiConfig, messages, {
        temperature: mode === "socratic" ? 0.45 : 0.25,
        maxTokens: 1000,
      });

      if (aiRes.ok && aiRes.content.trim()) {
        return NextResponse.json({
          ok: true,
          reply: aiRes.content.trim(),
          usedAi: true,
          mode,
          model: aiRes.model,
          suggestedFollowUps:
            mode === "socratic"
              ? [
                  "我觉得可以排除其中两项，帮我核对思路",
                  "这道题的起手式怎么 5 秒触发？",
                  "切换直给秒杀，直接看 3 步完整拆解",
                ]
              : [
                  "再出 1 道同源变式题测试我是否真掌握",
                  "把这类题的命题陷阱总结成 1 句口诀",
                ],
        });
      }

      const fallback = buildLocalCoachReply(question, userMessage, mode, attemptContext);
      return NextResponse.json({
        ok: true,
        reply: `${fallback.reply}\n\n> ⚠️ 远端 AI 响应异常（${aiRes.error ?? "连接失败"}），已自动无缝切换本地教研教练引擎。`,
        usedAi: false,
        mode,
        fallbackReason: aiRes.error,
        suggestedFollowUps: fallback.suggestedFollowUps,
      });
    }

    const local = buildLocalCoachReply(question, userMessage, mode, attemptContext);
    return NextResponse.json({
      ok: true,
      reply: local.reply,
      usedAi: false,
      mode,
      suggestedFollowUps: local.suggestedFollowUps,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "AI 私教服务异常",
      },
      { status: 500 }
    );
  }
}
