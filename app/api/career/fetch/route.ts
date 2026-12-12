// Fetch one public web page for Career imports (req5 C5: a portfolio site; Phase 4: a job link).
//   POST /api/career/fetch  {url} → {html, finalUrl, contentType}
// The server only relays the page text; nothing is stored or logged. Guarded against server-side request forgery:
// http(s) on standard ports only, every resolved address is checked at connect time (lib/career/netguard.ts), redirects
// are followed by hand (at most 3) and each hop is re-checked, the body is capped at 2 MB and the request at 10 s.

import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { checkUrl, isBlockedIp } from "@/lib/career/netguard";

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

const guardedLookup: LookupFunction = (hostname, options, cb) => {
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return cb(err, "", 4);
    const list = addresses as unknown as { address: string; family: number }[];
    const bad = list.find((a) => isBlockedIp(a.address));
    if (bad || !list.length) return cb(new Error("That address points to a private network."), "", 4);
    if ((options as { all?: boolean }).all) return (cb as unknown as (e: null, a: typeof list) => void)(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

interface Got { status: number; location?: string; contentType: string; body: string }

function get(u: URL): Promise<Got> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.get(u, {
      lookup: guardedLookup,
      timeout: TIMEOUT_MS,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AscentPortfolioReader/1.0)", Accept: "text/html,application/xhtml+xml,text/plain;q=0.9" },
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400) { res.resume(); return resolve({ status, location: res.headers.location, contentType: "", body: "" }); }
      const contentType = String(res.headers["content-type"] ?? "");
      if (!/text\/html|application\/xhtml|text\/plain/i.test(contentType)) { res.resume(); return reject(new Error("That address isn't a web page (it returned a file).")); }
      const chunks: Buffer[] = [];
      let n = 0;
      res.on("data", (c: Buffer) => { n += c.length; if (n > MAX_BYTES) { req.destroy(new Error("The page is too large (over 2 MB).")); return; } chunks.push(c); });
      res.on("end", () => resolve({ status, contentType, body: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("The site took too long to answer.")));
    req.on("error", reject);
  });
}

export async function POST(req: Request) {
  let url: string | undefined;
  try { url = (JSON.parse(await req.text()) as { url?: string }).url; } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!url || url.length > 2000) return Response.json({ error: "Send the address to fetch." }, { status: 400 });
  try {
    let u = checkUrl(url);
    for (let hop = 0; ; hop++) {
      const r = await get(u);
      if (r.location) {
        if (hop >= MAX_REDIRECTS) throw new Error("The site redirected too many times.");
        u = checkUrl(new URL(r.location, u).href);
        continue;
      }
      if (r.status >= 400) throw new Error(`The site answered ${r.status}.`);
      return Response.json({ html: r.body, finalUrl: u.href, contentType: r.contentType }, { headers: { "Cache-Control": "no-store" } });
    }
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 422 });
  }
}
