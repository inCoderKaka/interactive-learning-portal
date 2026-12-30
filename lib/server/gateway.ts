// The AI that Ascent pays for (ADR 0008): one small model through Vercel's AI Gateway, signed in as this project. There is
// no key to keep or leak: Vercel gives each request a short-lived token. It works once the Vercel account has a card on
// file and stops by itself when the credit runs out, so whether it is on is asked, not configured.
const URL0 = "https://ai-gateway.vercel.sh/v1/chat/completions", MODEL = "anthropic/claude-haiku-5.5";
/** dollars for one token, in and out, rounded up from the gateway's price list (0.10 and 0.50 a million, December 2026) */
const IN = 0.15e-6, OUT = 0.75e-6;

export const gatewayToken = (req: Request) => req.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN ?? "";
export interface Said { text: string; /** millionths of a dollar */ micros: number }
export async function askGateway(token: string, system: string, user: string, max: number, signal?: AbortSignal): Promise<Said> {
  const r = await fetch(URL0, { method: "POST", signal, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: MODEL, max_tokens: max, messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: user }] }) });
  if (!r.ok) throw new Error(`gateway ${r.status}`);
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
  return { text: j.choices?.[0]?.message?.content ?? "", micros: Math.ceil(((j.usage?.prompt_tokens ?? 20_000) * IN + (j.usage?.completion_tokens ?? max) * OUT) * 1e6) };
}

let known: { ok: boolean; until: number } | null = null;
/** Can it pay right now? One word is asked, and the answer kept: six hours when it works, half an hour when it doesn't. */
export async function gatewayOn(token: string): Promise<boolean> {
  if (!token) return false;
  if (known && known.until > Date.now()) return known.ok;
  const ok = await askGateway(token, "", "Say ok", 8, AbortSignal.timeout(8000)).then(() => true, () => false);
  known = { ok, until: Date.now() + (ok ? 6 * 3600_000 : 1800_000) }; return ok;
}
export const gatewayFailed = () => { known = null; };
