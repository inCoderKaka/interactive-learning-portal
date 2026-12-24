// Pictures of a website for a project's previews (components/portfolio/shows/Studio.tsx).
//   POST { url }, signed in → { title, url, frames, desktop, phone }  the last two as image data; the browser stores them
// Up to 60 a day for each person (preview_own_tick). Nothing is kept here.
import { photograph } from "@/lib/server/camera";
import { reason } from "@/lib/server/reach";
import { asCaller, bodyOf, say } from "@/lib/server/who";

export const maxDuration = 60;
export async function POST(req: Request) {
  const o = await bodyOf<{ url?: string }>(req, 4000); if (typeof o?.url !== "string" || !o.url.trim()) return say("Send the address of the site.", 400);
  const sb = await asCaller(req); if (!sb) return say("Sign in to take pictures of a site.", 401);
  const { data } = await sb.rpc("preview_own_tick", { p_what: "shot" }); if (!data) return say("That was a lot of pictures for one day. Try again tomorrow, or upload your own.", 429);
  try { return Response.json(await photograph(o.url), { headers: { "Cache-Control": "no-store" } }); } catch (e) { console.error("preview shot", e instanceof Error ? e.message.slice(0, 300) : ""); return say(`No picture this time. ${reason(e).split("\n")[0].slice(0, 200)}`, 502); }
}
