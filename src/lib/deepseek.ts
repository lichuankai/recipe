import { deepseekChatUrl } from "./apiUrl";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function chatCompletion(messages: ChatMessage[]): Promise<string> {
  const url = deepseekChatUrl();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages,
      temperature: 0.7,
      max_tokens: 8192,
    }),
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
    const hint401 =
      res.status === 401
        ? " 开发：在项目根或 recipe/.env.local 配置 DEEPSEEK_API_KEY（或 VITE_DEEPSEEK_API_KEY）后重启；生产：检查 Nginx 的 Bearer 密钥。"
        : "";
    throw new Error((detail || `请求失败：${res.status}`) + hint401);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("模型未返回内容");
  return content.trim();
}
