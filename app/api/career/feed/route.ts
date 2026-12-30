// Company job feeds (req8 feature 9).  GET /api/career/feed?source=greenhouse|lever|ashby&token=<board>
// Fetches one public job board from a fixed host (boards-api.greenhouse.io, api.lever.co, api.ashbyhq.com), keeps the
// software jobs in India, and returns them in one shape. No other address can be reached through it. Answers are
// cached for 6 hours at the edge, so a board is read at most a few times a day however many people follow it.

import { feedUrl, isIndia, isSoftware, normalise, type FeedSource } from "@/lib/career/find/feeds";

const SOURCES = new Set<FeedSource>(["greenhouse", "lever", "ashby"]);
const MAX_BYTES = 30 * 1024 * 1024; // the largest board, with every description, was 14 MB in December 2026
export const maxDuration = 30;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const source = q.get("source") as FeedSource, token = q.get("token") ?? "";
  if (!SOURCES.has(source)) return Response.json({ error: "Unknown job board." }, { status: 400 });
  let url: string;
  try { url = feedUrl(source, token); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
  try {
    const res = await fetch(url, { headers: { "User-Agent": "AscentJobFeeds/1.0 (+https://ascent-trail.vercel.app)", Accept: "application/json" }, signal: AbortSignal.timeout(20_000), redirect: "error" });
    if (res.status === 404) return Response.json({ error: "This company's board wasn't found. It may have moved." }, { status: 404 });
    if (!res.ok) return Response.json({ error: `The job board answered ${res.status}.` }, { status: 502 });
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_BYTES) return Response.json({ error: "The job board's answer is too large." }, { status: 502 });
    const text = await res.text();
    if (text.length > MAX_BYTES) return Response.json({ error: "The job board's answer is too large." }, { status: 502 });
    const posts = normalise(source, JSON.parse(text)).filter((p) => isIndia(p) && isSoftware(p.title));
    return Response.json({ posts, at: Date.now() }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=3600" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error && e.name === "TimeoutError" ? "The job board took too long to answer." : "Couldn't read the job board." }, { status: 502 });
  }
}
