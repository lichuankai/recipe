/**
 * 与 fortuneTell 一致：请求 `/…/api/deepseek/chat/completions`（路径里不含 v1），
 * Nginx 可与 fortuneTell 使用相同的 `proxy_pass https://api.deepseek.com/v1/;`，避免拼出 /v1/v1/。
 */
export function deepseekChatUrl(): string {
  const proxyOrigin = import.meta.env.VITE_API_PROXY_URL?.trim();
  if (proxyOrigin) {
    const root = proxyOrigin.replace(/\/+$/, "");
    return `${root}/api/deepseek/chat/completions`;
  }

  const raw = import.meta.env.BASE_URL ?? "/";
  const base = raw.endsWith("/") && raw.length > 1 ? raw.slice(0, -1) : raw.replace(/\/$/, "");
  return `${base}/api/deepseek/chat/completions`;
}