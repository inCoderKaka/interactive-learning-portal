"use client";
// Sends one API example. On a shared page the server looks the request up in the published portfolio, so a visitor sends
// only values. In the editor the owner sends the request itself, signed in.
import { supabase } from "@/lib/supabase";
import type { ApiAnswer, ApiCall } from "@/lib/portfolio/shows/model";
import type { Values } from "@/lib/portfolio/shows/call";
import type { PublicKey } from "@/lib/portfolio/public";

export type Source = PublicKey & { password?: string };
export class NotRun extends Error {}
export async function runCall(source: Source | undefined, at: { item: string; show: string; base: string }, call: ApiCall, values: Values): Promise<ApiAnswer> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }; let body: unknown;
  if (source) body = { ...source, item: at.item, show: at.show, call: call.id, values };
  else { const token = (await supabase()?.auth.getSession())?.data.session?.access_token; if (!token) throw new NotRun("Live requests work on the shared page, and here once you are signed in."); headers.Authorization = `Bearer ${token}`; body = { own: { base: at.base, call: { ...call, saved: undefined } }, values }; }
  const res = await fetch("/api/preview/call", { method: "POST", headers, body: JSON.stringify(body) }).catch(() => { throw new NotRun("You seem to be offline."); }), out = (await res.json().catch(() => null)) as (ApiAnswer & { error?: string }) | null;
  if (!res.ok || !out || out.error) throw new NotRun(out?.error ?? "The request could not be sent."); return out;
}
