// Free AI resumes, paid by Ascent (req11, ADR 0008).
//   GET  → {on, left, of}        is it on for this person, and how many are left this month
//   POST WordsAsk → {text}       sharper wording for the lines of one resume
// Signed-in people only. The request to the AI is written here, from parts whose sizes are capped, so this can't be used
// as an open door to a paid model. The database keeps the count; one that fails is given back. Nothing sent is stored.
import { WORDS_SYSTEM, wordsUser, type WordsAsk } from "@/lib/career/resume/words";
import { askGateway, gatewayFailed, gatewayOn, gatewayToken } from "@/lib/server/gateway";
import { asCaller, bodyOf, say } from "@/lib/server/who";

export const maxDuration = 60;
const OF = 3, SECRET = process.env.FREE_RESUMES_SECRET ?? "", none = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const sb = await asCaller(req); if (!sb) return say("Sign in first.", 401);
  if (!SECRET || !(await gatewayOn(gatewayToken(req)))) return Response.json({ on: false, left: 0, of: OF }, { headers: none });
  const { data, error } = await sb.rpc("free_resumes_left");
  return Response.json({ on: !error, left: error ? 0 : Number(data) || 0, of: OF }, { headers: none });
}

const words = (x: unknown): x is string[] => Array.isArray(x) && x.length <= 200 && x.every((y) => typeof y === "string");
const fine = (a: WordsAsk | null): a is WordsAsk => !!a && words(a.facts) && words(a.keywords) && typeof a.job === "string" && Array.isArray(a.lines) && a.lines.length > 0 && a.lines.length <= 80 && a.lines.every((l) => l && [l.id, l.at, l.text].every((y) => typeof y === "string"));

export async function POST(req: Request) {
  const sb = await asCaller(req); if (!sb) return say("Sign in to use a free AI resume.", 401);
  const token = gatewayToken(req); if (!SECRET || !token) return say("Free AI resumes are off right now.", 503);
  const ask = await bodyOf<WordsAsk>(req, 120_000); if (!fine(ask)) return say("That resume couldn’t be read.", 400);
  const { data: id, error } = await sb.rpc("take_free_resume");
  if (error) return say("The free AI can’t be reached right now.", 503);
  if (!id) return say("Your free AI resumes for this month are used up.", 429);
  const settle = (cost: number | null) => sb.rpc("settle_free_resume", { secret: SECRET, which: id, cost });
  try {
    const r = await askGateway(token, WORDS_SYSTEM, wordsUser(ask), 5000, AbortSignal.timeout(50_000));
    await settle(r.micros); return Response.json({ text: r.text }, { headers: none });
  } catch { gatewayFailed(); await settle(null); return say("The free AI didn’t answer, so it wasn’t counted.", 502); }
}
