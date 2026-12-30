"use client";
// The free AI resumes (three a month for each person, paid by Ascent): are they on, how many are left, and asking for one.
// The server keeps the count and writes the request to the AI itself (app/api/career/resume-ai). Off until it can pay.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { answer, reach } from "@/lib/net";
import type { WordsAsk } from "./words";

export interface Free { on: boolean; left: number; of: number }
const NOT: Free = { on: false, left: 0, of: 3 };
async function headers() { const { data } = (await supabase()?.auth.getSession()) ?? { data: null }; const t = data?.session?.access_token; return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : null; }
export function useFree(): Free | null {
  const uid = useStore((s) => s.user?.id), [free, setFree] = useState<Free | null>(null);
  useEffect(() => { let on = true; if (!uid) { setFree(NOT); return; } void (async () => { try { const h = await headers(); if (!h) return on && setFree(NOT); const r = await fetch("/api/career/resume-ai", { headers: h }), j = (await r.json()) as Free; if (on) setFree(r.ok && typeof j.on === "boolean" ? j : NOT); } catch { if (on) setFree(NOT); } })(); return () => { on = false; }; }, [uid]);
  return free;
}
export async function askFree(a: WordsAsk, signal?: AbortSignal): Promise<string> {
  const h = await headers(); if (!h) throw new Error("Sign in to use a free AI resume.");
  const r = await reach("/api/career/resume-ai", { method: "POST", headers: h, body: JSON.stringify(a), signal }), j = await answer<{ text?: string; error?: string }>(r);
  if (!r.ok || !j.text) throw new Error(j.error ?? "The free AI didn't answer. Your own words are kept."); return j.text;
}
