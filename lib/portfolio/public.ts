// Reading a shared portfolio (req6 P9): the one database function visitors can call (public_portfolio). Used by the
// server page, its metadata and preview image, and the password form in the browser.
import { createClient } from "@supabase/supabase-js";
import { isPortfolioContent, normalize, type PortfolioContent } from "./model";

export type PublicResult = { content: PortfolioContent; title: string; visibility: "unlisted" | "public"; updated: string } | { locked: true; wrong?: boolean } | null;

export async function loadPublic(token: string, o: { password?: string; count?: boolean } = {}): Promise<PublicResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.rpc("public_portfolio", { p_token: token, p_password: o.password ?? null, p_count: o.count ?? true });
  if (error || !data) return null;
  if (data.locked) return { locked: true, wrong: !!data.wrong };
  if (!isPortfolioContent(data.content)) return null;
  return { content: normalize(data.content), title: data.title, visibility: data.visibility, updated: data.updated };
}
