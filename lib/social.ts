"use client";
/**
 * The play package's social side (req4 #20, part B): the daily leaderboard and friend challenges.
 * Tables in supabase/migrations/20261206030000_play_social.sql. Everything here needs Supabase; posting needs an account.
 */
import { supabase } from "./supabase";
import { useStore } from "./store";
import type { Entry } from "./play";

const me = () => useStore.getState().user?.id;
/** The name a player shows under: their profile name, or a neutral default. */
export const displayName = () => useStore.getState().settings.name?.trim().slice(0, 40) || "A learner";
export const ANON = "Anonymous climber";

export interface BoardRow { user_id: string; display_name: string | null; score: number; total: number; ms: number }

/** Post today's daily-round result to the board (first post of the day counts; a repeat is ignored). */
export async function postDaily(day: string, r: { score: number; total: number; ms: number }, anonymous: boolean): Promise<string | null> {
  const sb = supabase(), uid = me();
  if (!sb || !uid) return "Sign in to join the leaderboard.";
  const { error } = await sb.from("daily_scores").insert({ day, user_id: uid, display_name: anonymous ? null : displayName(), score: r.score, total: r.total, ms: Math.max(0, Math.round(r.ms)) });
  return error && error.code !== "23505" ? error.message : null;
}
/** The day's board, best first (more correct, then faster). */
export async function loadBoard(day: string): Promise<BoardRow[]> {
  const sb = supabase();
  if (!sb || !me()) return [];
  const { data } = await sb.from("daily_scores").select("user_id, display_name, score, total, ms").eq("day", day).order("score", { ascending: false }).order("ms", { ascending: true }).limit(100);
  return (data ?? []) as BoardRow[];
}
export async function leaveBoard(day: string) {
  const sb = supabase(), uid = me();
  if (sb && uid) await sb.from("daily_scores").delete().eq("day", day).eq("user_id", uid);
}

export interface Challenge { id: string; display_name: string | null; title: string; entries: Entry[]; created_at: string; owner?: string }
export interface ChallengeResult { user_id?: string; display_name: string | null; score: number; total: number; ms: number; created_at: string }

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
/** Strip entries to what playing needs (no ids from other devices' state). */
const slim = (es: Entry[]): Entry[] => es.map(({ d, topic, chapter, src }) => ({ d, topic, chapter, src }));

/** Save a round you just played as a challenge, with your score as its first result. Returns the id or an error. */
export async function createChallenge(title: string, entries: Entry[], r: { score: number; total: number; ms: number }): Promise<{ id?: string; error?: string }> {
  const sb = supabase(), uid = me();
  if (!sb || !uid) return { error: "Sign in to send a challenge." };
  const id = newId(), name = displayName();
  const { error } = await sb.from("play_challenges").insert({ id, owner: uid, display_name: name, title: title.slice(0, 200), entries: slim(entries) });
  if (error) return { error: error.message };
  await sb.from("challenge_results").insert({ challenge_id: id, user_id: uid, display_name: name, score: r.score, total: r.total, ms: Math.round(r.ms) });
  return { id };
}
export async function loadChallenge(id: string): Promise<{ c: Challenge; results: ChallengeResult[] } | null> {
  const sb = supabase();
  if (!sb || !/^[a-z0-9]{10,16}$/.test(id)) return null;
  const signed = !!me();
  const [c, r] = await Promise.all([
    sb.from("play_challenges").select(signed ? "id, owner, display_name, title, entries, created_at" : "id, display_name, title, entries, created_at").eq("id", id).maybeSingle(),
    sb.from("challenge_results").select(signed ? "user_id, display_name, score, total, ms, created_at" : "display_name, score, total, ms, created_at").eq("challenge_id", id).order("score", { ascending: false }).order("ms", { ascending: true }).limit(100),
  ]);
  if (!c.data) return null;
  return { c: c.data as unknown as Challenge, results: (r.data ?? []) as unknown as ChallengeResult[] };
}
export async function postResult(id: string, r: { score: number; total: number; ms: number }): Promise<string | null> {
  const sb = supabase(), uid = me();
  if (!sb || !uid) return "Sign in to post your score.";
  const { error } = await sb.from("challenge_results").insert({ challenge_id: id, user_id: uid, display_name: displayName(), score: r.score, total: r.total, ms: Math.round(r.ms) });
  return error && error.code !== "23505" ? error.message : null;
}
/** Challenges you sent, newest first, with how many people played each. */
export async function myChallenges(): Promise<(Challenge & { plays: number })[]> {
  const sb = supabase(), uid = me();
  if (!sb || !uid) return [];
  const { data } = await sb.from("play_challenges").select("id, display_name, title, created_at, challenge_results(count)").eq("owner", uid).order("created_at", { ascending: false }).limit(20);
  return ((data ?? []) as unknown as (Challenge & { challenge_results: { count: number }[] })[]).map((c) => ({ ...c, entries: [], plays: c.challenge_results?.[0]?.count ?? 0 }));
}
export const challengeUrl = (id: string) => `${location.origin}/play/c/${id}`;
export const fmtMs = (ms: number) => { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s}s`; };
