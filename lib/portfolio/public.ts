// Reading a shared portfolio (req6 P9): the database functions visitors can call. A link is reached by its token
// (/p/<token>, public_portfolio) or by its custom address (/u/<handle>, public_portfolio_by_handle, which applies the
// same checks). Used by the server pages, their metadata and preview images, and the password form in the browser.
import { createClient } from "@supabase/supabase-js";
import { isPortfolioContent, normalize, type PortfolioContent } from "./model";
import { forVisitors } from "./shows/model";
import { HANDLE_RE } from "./handle";

/** The line at the foot of the page that names Ascent, decided by the database from the owner's account (portfolio_credit). */
export type Credit = "maker" | "watermark" | null;
const creditOf = (x: unknown): Credit => (x === "maker" || x === "watermark" ? x : null);

export type PublicResult = { content: PortfolioContent; title: string; visibility: "unlisted" | "public"; updated: string; credit: Credit } | { locked: true; wrong?: boolean } | null;

/** Which link to open: by token, or by custom address. */
export type PublicKey = { token: string } | { handle: string };

export async function loadPublic(key: PublicKey | string, o: { password?: string; count?: boolean } = {}): Promise<PublicResult> {
  const k: PublicKey = typeof key === "string" ? { token: key } : key;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return null;
  if ("token" in k ? !/^[A-Za-z0-9_-]{20,64}$/.test(k.token) : !HANDLE_RE.test(k.handle.toLowerCase())) return null;
  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const args = { p_password: o.password ?? null, p_count: o.count ?? true };
  const { data, error } = "token" in k
    ? await sb.rpc("public_portfolio", { p_token: k.token, ...args })
    : await sb.rpc("public_portfolio_by_handle", { p_handle: k.handle.toLowerCase(), ...args });
  if (error || !data) return null;
  if (data.locked) return { locked: true, wrong: !!data.wrong };
  if (!isPortfolioContent(data.content)) return null;
  return { content: forVisitors(normalize(data.content)), title: data.title, visibility: data.visibility, updated: data.updated, credit: creditOf(data.credit) };
}
