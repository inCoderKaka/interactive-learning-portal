// Who is asking, for server routes that need a signed-in person: a Supabase client that acts as them, or null.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, auth = { persistSession: false, autoRefreshToken: false };
export const asNobody = (): SupabaseClient | null => (url && anon ? createClient(url, anon, { auth }) : null);
export async function asCaller(req: Request): Promise<SupabaseClient | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer ([\w.-]{20,4000})$/)?.[1]; if (!token || !url || !anon) return null;
  const sb = createClient(url, anon, { auth, global: { headers: { Authorization: `Bearer ${token}` } } }), { data, error } = await sb.auth.getUser(token); return error || !data.user ? null : sb;
}
/** JSON from a request body no longer than `max` characters. */
export async function bodyOf<T>(req: Request, max: number): Promise<T | null> { const s = await req.text(); if (s.length > max) return null; try { return JSON.parse(s) as T; } catch { return null; } }
export const say = (error: string, status: number) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
