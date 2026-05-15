const MODEL = "deepseek-chat";

function getBaseUrl(): string {
  return import.meta.env.DEV ? "/api/deepseek" : "https://api.deepseek.com";
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function chatCompletion(
  apiKey: string,
  messages: ChatMessage[],
  signal?: AbortSignal
): Promise<string> {
  const base = getBaseUrl();
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.85,
      max_tokens: 4096,
    }),
    signal,
  });

  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try {
      const j = JSON.parse(text) as { error?: { message?: string } };
      if (j.error?.message) detail = j.error.message;
    } catch {
      /* keep raw */
    }
    throw new Error(`DeepSeek 请求失败 (${res.status}): ${detail}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("接口返回内容为空");
  return content;
}

export function buildRecipePrompt(params: {
  tastes: string[];
  functions: string[];
  extra?: string;
}): ChatMessage[] {
  const tasteLine =
    params.tastes.length > 0
      ? `口味偏好：${params.tastes.join("、")}`
      : "口味偏好：未特别指定，请给一个大众接受度高的搭配。";
  const funcLine =
    params.functions.length > 0
      ? `功能/场景：${params.functions.join("、")}`
      : "功能/场景：未特别指定，以营养均衡、家常可做为优先。";
  const extra = params.extra?.trim()
    ? `额外说明：${params.extra.trim()}`
    : "";

  const userContent = [
    "请根据下面的条件，推荐「一道」适合当下吃的中式家常菜（也可融合简单西餐做法，但步骤要适合中国家庭厨房）。",
    tasteLine,
    funcLine,
    extra,
    "",
    "请严格用 Markdown 输出，结构如下（使用二级标题）：",
    "## 推荐吃什么",
    "用 2–4 句话说明为什么现在适合吃这道菜，并写出菜名。",
    "## 食材清单",
    "用无序列表列出主料、配料、调料，并标注大致用量（家庭份量，2–3 人）。",
    "## 做法步骤",
    "用有序列表，步骤要具体（火候、时间、小技巧）。",
    "## 小贴士",
    "1–3 条替换食材、保存或搭配主食的建议。",
    "",
    "不要输出 JSON；不要重复用户整段条件；语言自然、口语化一点。",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    {
      role: "system",
      content:
        "你是一位擅长中式家常菜与营养搭配的家庭料理顾问。回答简洁实用，步骤可操作。单位用克、毫升、勺（瓷勺）等中文厨房常用说法。",
    },
    { role: "user", content: userContent },
  ];
}
