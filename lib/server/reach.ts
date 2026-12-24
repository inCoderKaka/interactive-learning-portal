// Requests our server makes to addresses that people typed. Every address a name resolves to is checked at connect time, so
// a private network, the cloud's metadata service and localhost stay out of reach (lib/career/netguard.ts). Redirects are
// followed by hand and each hop is checked again.
import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { checkUrl, isBlockedIp } from "../career/netguard.ts";

export const guardedLookup: LookupFunction = (hostname, options, cb) => {
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return cb(err, "", 4);
    const list = addresses as unknown as { address: string; family: number }[], bad = list.find((a) => isBlockedIp(a.address));
    if (bad || !list.length) return cb(new Error("That address points to a private network."), "", 4);
    if ((options as { all?: boolean }).all) return (cb as unknown as (e: null, a: typeof list) => void)(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

export interface Ask { method?: "GET" | "POST"; headers?: Record<string, string>; body?: string; /** stop reading here; the answer says it was cut */ max: number; timeout: number; /** how many redirects to follow, on the same site unless `roam` */ hops?: number; roam?: boolean }
export interface Reply { status: number; type: string; headers: http.IncomingHttpHeaders; body: Buffer; cut: boolean; url: string; ms: number }

function once(u: URL, o: Ask, left: number): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const t = performance.now(), req = (u.protocol === "https:" ? https : http).request(u, { method: o.method ?? "GET", lookup: guardedLookup, headers: { "User-Agent": "Mozilla/5.0 (compatible; AscentPortfolio/1.0)", Accept: "*/*", ...o.headers, ...(o.body !== undefined ? { "Content-Length": Buffer.byteLength(o.body) } : {}), "Accept-Encoding": "identity" } }, (res) => {
      const parts: Buffer[] = []; let n = 0, over = false;
      const end = (cut: boolean) => { if (over) return; over = true; clearTimeout(clock); resolve({ status: res.statusCode ?? 0, type: String(res.headers["content-type"] ?? ""), headers: res.headers, body: Buffer.concat(parts).subarray(0, o.max), cut, url: u.href, ms: Math.round(performance.now() - t) }); };
      res.on("data", (c: Buffer) => { if (over) return; parts.push(c); n += c.length; if (n > o.max) { end(true); req.destroy(); } }); res.on("end", () => end(false)); res.on("error", (e) => { if (!over) reject(e); });
    }), clock = setTimeout(() => req.destroy(new Error("It took too long to answer.")), left); // for the whole answer, so a slow drip can't hold it open
    req.on("error", (e) => { clearTimeout(clock); reject(e); }); if (o.body !== undefined) req.write(o.body); req.end();
  });
}
export async function reach(raw: string, o: Ask): Promise<Reply> {
  const first = checkUrl(raw), until = Date.now() + o.timeout; let u = first, ask = o;
  for (let hop = 0; ; hop++) {
    const r = await once(u, ask, Math.max(1, until - Date.now())), to = r.status >= 300 && r.status < 400 && r.headers.location; if (!to) return r;
    if (hop >= (o.hops ?? 3)) throw new Error("It redirected too many times."); const next = checkUrl(new URL(String(to), u).href);
    if (!o.roam && next.host !== first.host) throw new Error("It redirected to another site."); u = next; if (r.status !== 307 && r.status !== 308) ask = { ...ask, method: "GET", body: undefined };
  }
}
/** Plain words for what went wrong. */
export function reason(e: unknown): string { const m = e instanceof Error ? e.message : String(e), c = (e as { code?: string })?.code; return c === "ENOTFOUND" || c === "EAI_AGAIN" ? "That address doesn't exist." : c === "ECONNREFUSED" || c === "ECONNRESET" || c === "EPIPE" ? "It didn't answer." : /certificate|SSL|TLS/i.test(m) ? "Its security certificate isn't valid." : m; }
