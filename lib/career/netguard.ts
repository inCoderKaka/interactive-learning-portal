// Server-side request forgery guard for the page-fetch route (req5 §7: "blocks internal addresses"). A URL the user types
// must never make our server reach a private network, the cloud metadata service or localhost. The check runs on every
// address the hostname resolves to, at connect time (see app/api/career/fetch), so DNS tricks can't slip past it.
// Pure module so `node --test` can run it.

import { isIPv4, isIPv6 } from "node:net";

function v4Blocked(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}

/** True for loopback, private, link-local, carrier-grade NAT, multicast, reserved, and IPv4-mapped forms of those. */
export function isBlockedIp(ip: string): boolean {
  if (isIPv4(ip)) return v4Blocked(ip);
  if (!isIPv6(ip)) return true;
  const x = ip.toLowerCase();
  const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return v4Blocked(mapped[1]);
  return x === "::" || x === "::1" || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x) || x.startsWith("64:ff9b:") || x.startsWith("2001:db8") || x.startsWith("::ffff:");
}

/** Only http(s) on default ports, no credentials in the URL. */
export function checkUrl(raw: string): URL {
  let u: URL;
  try { u = new URL(/^[a-z]+:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`); } catch { throw new Error("That isn't a valid web address."); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Only http and https addresses can be fetched.");
  if (u.username || u.password) throw new Error("Addresses with a username or password can't be fetched.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("Only standard web ports can be fetched.");
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(u.hostname)) throw new Error("That address points to a private network.");
  if ((isIPv4(u.hostname) || isIPv6(u.hostname.replace(/^\[|\]$/g, ""))) && isBlockedIp(u.hostname.replace(/^\[|\]$/g, ""))) throw new Error("That address points to a private network.");
  return u;
}
