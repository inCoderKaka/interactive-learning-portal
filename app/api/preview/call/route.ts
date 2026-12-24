// Sends one request to an API that a portfolio shows (components/portfolio/shows), so that visitors can try it.
//   A visitor:  POST { token | handle, password?, item, show, call, values }  The request itself comes from the published
//               portfolio; a visitor only fills in the values its owner left open.
//   The owner:  POST { own: { base, call }, values }, signed in, to try it out in the editor.
// Nothing secret is ever sent, because a portfolio holds no secrets. Answers are capped, and so is how often one visitor
// and one portfolio can ask (preview_tick). Past that the page shows the saved answer.
import { createHash } from "node:crypto";
import { build, type Values } from "@/lib/portfolio/shows/call";
import { eachItem, LIMIT, readCall, webUrl, type ApiAnswer, type ApiCall } from "@/lib/portfolio/shows/model";
import { loadPublic, type PublicKey } from "@/lib/portfolio/public";
import { reach, reason } from "@/lib/server/reach";
import { asCaller, asNobody, bodyOf, say } from "@/lib/server/who";

export const maxDuration = 30;
interface Ask { token?: string; handle?: string; password?: string; item?: string; show?: string; call?: string; values?: Values; own?: { base?: string; call?: Record<string, unknown> } }
const PICTURE = /^image\/(png|jpeg|webp|gif)\b/i;

export async function POST(req: Request) {
  const o = await bodyOf<Ask>(req, 40_000); if (!o || typeof o !== "object") return say("That request can't be read.", 400);
  const values: Values = Object.fromEntries(Object.entries(o.values ?? {}).filter((x): x is [string, string] => typeof x[1] === "string").slice(0, 20));
  let base: string | undefined, call: ApiCall | null | undefined;
  if (o.own) {
    const sb = await asCaller(req); if (!sb) return say("Sign in to send test requests.", 401);
    base = webUrl(o.own.base); call = readCall(o.own.call ?? {}); if (!base || !call) return say("Give it an address and a path first.", 400);
    const { data } = await sb.rpc("preview_own_tick", { p_what: "call" }); if (!data) return say("That was a lot of test requests for one day. Try again tomorrow.", 429);
  } else {
    const key: PublicKey | null = typeof o.token === "string" ? { token: o.token } : typeof o.handle === "string" ? { handle: o.handle } : null, r = key && (await loadPublic(key, { password: typeof o.password === "string" ? o.password : undefined, count: false }));
    if (!key || !r || "locked" in r) return say("This portfolio isn't shared any more.", 404);
    eachItem(r.content, (it) => { if (it.id !== o.item) return; const s = it.shows?.find((x) => x.id === o.show); if (s?.kind === "api") { base = s.base; call = s.calls.find((c) => c.id === o.call); } });
    if (!base || !call) return say("This example was changed. Reload the page.", 404);
    // the visitor's address is only ever used as a hash that changes every day
    const who = createHash("sha256").update(`${req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? ""}|${new Date().toISOString().slice(0, 10)}`).digest("hex").slice(0, 32), { data } = (await asNobody()?.rpc("preview_tick", { p_key: "token" in key ? key.token : key.handle, p_visitor: who })) ?? { data: false };
    if (!data) return say("Too many requests just now. Try again in a minute.", 429);
  }
  try {
    const b = build(base, call, values), r = await reach(b.url, { method: b.method, headers: { Accept: "application/json, text/plain;q=0.9, */*;q=0.5", ...b.headers }, body: b.body, max: 200_000, timeout: 20_000 });
    const picture = PICTURE.test(r.type) && !r.cut, text = /json|text|xml|javascript|yaml|csv|event-stream/i.test(r.type) || !r.type, body = picture ? `data:${r.type.split(";")[0]};base64,${r.body.toString("base64")}` : text ? r.body.toString("utf8") : `A file came back (${r.type.split(";")[0]}, ${r.cut ? "over 200" : Math.max(1, Math.round(r.body.length / 1000))} KB).`;
    const cut = r.cut || (!!o.own && body.length > LIMIT.answer);
    return Response.json({ status: r.status, ms: r.ms, type: r.type.slice(0, 120), body, ...(cut ? { cut: true } : {}), at: Date.now() } satisfies ApiAnswer, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return say(`The API couldn't be reached. ${reason(e)}`, 502); }
}
