import { getVercelOidcToken } from "@vercel/oidc";
import { messages, outputs } from "../src/core.js";
const quotas = new Map();
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const {
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: key,
    GROQ_API_KEY: groq,
  } = process.env;
  if (!url || !key)
    return res
      .status(503)
      .json({ error: "Cloud coaching needs Supabase configuration." });
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return res.status(401).end();
  try {
    const check = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: auth },
      signal: AbortSignal.timeout(6000),
    });
    if (!check.ok) return res.status(401).end();
    const user = await check.json();
    if (!user.id || !user.email_confirmed_at) return res.status(403).end();
    const { mode, input } = req.body || {};
    if (
      !Object.hasOwn(outputs, mode) ||
      !input ||
      JSON.stringify(input).length > 23000
    )
      return res.status(400).end();
    const now = Date.now();
    for (const [id, q] of quotas) if (q.until < now) quotas.delete(id);
    const quota = quotas.get(user.id) || { until: now + 60000, count: 0 };
    quotas.set(user.id, quota);
    if (++quota.count > 8) return res.status(429).end();
    const token =
      groq || process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken());
    const response = await fetch(
      (groq
        ? "https://api.groq.com/openai/v1"
        : "https://ai-gateway.vercel.sh/v1") + "/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: groq ? "llama-3.3-70b-versatile" : "openai/gpt-4.1-mini",
          messages: messages(mode, input),
          max_tokens: 1100,
          ...(mode === "chat"
            ? {}
            : { response_format: { type: "json_object" } }),
        }),
        signal: AbortSignal.timeout(30000),
      },
    );
    if (!response.ok) throw Error();
    const raw = (await response.json()).choices[0].message.content;
    return res.json(
      outputs[mode].parse(mode === "chat" ? raw : JSON.parse(raw)),
    );
  } catch {
    return res
      .status(502)
      .json({ error: "Coach unavailable or response invalid. Please retry." });
  }
}
