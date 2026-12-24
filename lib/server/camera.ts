// Takes pictures of a website for a project's previews: how it looks on a computer and on a phone, its title, and whether it
// lets other sites show it in a frame. The browser runs in our own network, so everything it loads goes through a small proxy
// in this process that applies the same address checks as every other request (reach.ts).
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import type { Browser } from "puppeteer-core";
import { checkUrl } from "../career/netguard.ts";
import { guardedLookup, reach } from "./reach.ts";

/** A proxy on this machine that only reaches public web addresses. */
export async function proxy(): Promise<{ url: string; close: () => void }> {
  const open = new Set<net.Socket>(), keep = (s: net.Socket) => { open.add(s); s.on("close", () => open.delete(s)); s.on("error", () => s.destroy()); };
  const server = http.createServer((req, res) => {
    try { const u = checkUrl(req.url ?? ""), headers = { ...req.headers }; delete headers["proxy-connection"]; const up = http.request(u, { method: req.method, headers, lookup: guardedLookup, timeout: 15_000 }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); }); up.on("error", () => { if (!res.headersSent) res.writeHead(502); res.end(); }); up.on("timeout", () => up.destroy()); req.pipe(up); } catch { res.writeHead(403); res.end(); }
  });
  server.on("connection", keep);
  server.on("connect", (req: http.IncomingMessage, client: net.Socket, head: Buffer) => {
    let u: URL; try { u = checkUrl(`https://${req.url}`); } catch { client.end("HTTP/1.1 403 Forbidden\r\n\r\n"); return; }
    const up = net.connect({ host: u.hostname.replace(/^\[|\]$/g, ""), port: Number(u.port || (/:80$/.test(req.url ?? "") ? 80 : 443)), lookup: guardedLookup }, () => { client.write("HTTP/1.1 200 Connection Established\r\n\r\n"); up.write(head); up.pipe(client); client.pipe(up); }); keep(up); up.on("error", () => client.destroy()); client.on("close", () => up.destroy()); up.on("close", () => client.destroy());
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => { server.close(); open.forEach((s) => s.destroy()); } };
}

async function browser(via: string): Promise<Browser> {
  const { launch } = await import("puppeteer-core"), own = process.env.CHROME_PATH, guard = [`--proxy-server=${via}`, "--proxy-bypass-list=<-loopback>", "--disable-quic", "--force-webrtc-ip-handling-policy=disable_non_proxied_udp", "--disable-extensions", "--mute-audio", "--hide-scrollbars"];
  if (own) return launch({ executablePath: own, headless: true, args: guard });
  const { default: chromium } = await import("@sparticuz/chromium"); return launch({ executablePath: await chromium.executablePath(), headless: "shell", args: [...chromium.args.filter((a) => !/^--(proxy|headless)/.test(a)), ...guard] });
}

/** May another site show this one in a frame? Read from its own headers. */
export function allowsFrames(h: http.IncomingHttpHeaders): boolean {
  if (h["x-frame-options"]) return false; const own = [h["content-security-policy"] ?? []].flat().join(";").match(/frame-ancestors([^;]*)/i)?.[1]; return own === undefined || /(^|\s)(\*|https:)(\s|$)/i.test(own);
}

export interface Pictures { title: string; url: string; frames: boolean; desktop: string; phone: string }
export async function photograph(raw: string): Promise<Pictures> {
  const first = await reach(raw, { max: 300_000, timeout: 15_000, hops: 4, roam: true, headers: { Accept: "text/html" } }); if (first.status >= 400) throw new Error(`The site answered ${first.status}.`); if (!/html/i.test(first.type)) throw new Error("That address isn't a web page.");
  const via = await proxy(); let b: Browser | undefined;
  try {
    b = await browser(via.url); const shoot = async (w: number, h: number, scale: number, phone: boolean) => {
      const p = await b!.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: scale, isMobile: phone, hasTouch: phone }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
      await p.goto(first.url, { waitUntil: "load", timeout: 25_000 }).catch((e: Error) => { if (!/timeout/i.test(e.message)) throw e; }); await p.waitForNetworkIdle({ idleTime: 600, timeout: 6000 }).catch(() => {}); await p.evaluate(() => document.fonts.ready.then(() => {})).catch(() => {});
      // the page may have sent the browser somewhere else since: a picture is only taken of a page on the open web
      checkUrl(p.url()); const title = await p.title(), pic = await p.screenshot({ type: "webp", quality: 84, encoding: "base64" }); await p.close(); return { title, pic: `data:image/webp;base64,${pic}` };
    };
    const [wide, small] = await Promise.all([shoot(1440, 900, 1.5, false), shoot(390, 844, 2, true)]);
    return { title: wide.title.slice(0, 160), url: first.url, frames: allowsFrames(first.headers), desktop: wide.pic, phone: small.pic };
  } finally { await b?.close().catch(() => {}); via.close(); }
}
