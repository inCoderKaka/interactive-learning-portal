"use client";
// Which looks, designs and palettes are on offer, as set on the admin page. Fetched once per visit and kept on the device,
// so the choices are there offline and before the answer arrives. The same rule is enforced by the database
// (supabase/migrations/20261223000000_look_options.sql); this side only decides what to show.
import { create } from "zustand";
import { useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { isAdmin } from "@/lib/feedback";
import { choicesFor, defaultOf, type Kind, type Option } from "./catalogue";
import SEED from "./seed.json";

const KEY = "ascent:look-options";
/** what shipped, for a first visit without a connection and for installs without a database */
const seed = SEED as Option[];
interface S { rows: Option[]; /** null while it is being checked */ admin: boolean | null; failed: boolean }
export const useOptions = create<S>(() => ({ rows: seed, admin: null, failed: false }));
const keep = (rows: Option[]) => { useOptions.setState({ rows, failed: false }); try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* private mode */ } };

export async function loadOptions() {
  const sb = supabase(); if (!sb) return; const { data, error } = await sb.from("look_options").select("kind,id,enabled,is_default,plan");
  if (error || !data?.length) return useOptions.setState({ failed: true }); keep(data as Option[]);
}
/** in the shell: fetch the list, and find out whether you are an admin whenever you sign in or out */
export function useLoadOptions() {
  const uid = useStore((s) => s.user?.id);
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Option[] | null; if (Array.isArray(x) && x.length) useOptions.setState({ rows: x }); } catch { /* unreadable: the shipped list stays */ } void loadOptions(); }, []);
  useEffect(() => { let on = true; if (!uid) return useOptions.setState({ admin: false }); useOptions.setState({ admin: null }); void isAdmin().then((admin) => { if (on) useOptions.setState({ admin }); }); return () => { on = false; }; }, [uid]);
}

/** what you can pick from; `using` is always in it, even when it has been switched off since */
export function useChoices(kind: Kind, using?: string | null) { const rows = useOptions((s) => s.rows), admin = useOptions((s) => !!s.admin); return useMemo(() => choicesFor(rows, kind, admin, using), [rows, admin, kind, using]); }
/** what everyone is offered, the same for an admin: for the settings and menus, which look alike for all */
export function useOffered(kind: Kind, using?: string | null) { const rows = useOptions((s) => s.rows); return useMemo(() => choicesFor(rows, kind, false, using), [rows, kind, using]); }
export const useDefault = (kind: Kind) => useOptions((s) => defaultOf(s.rows, kind));
export const defaultNow = (kind: Kind) => defaultOf(useOptions.getState().rows, kind);

/** admin: switch one on or off for everyone else. Shown at once and put back if it couldn't be saved. Returns what went wrong, or null */
export async function setOption(kind: Kind, id: string, enabled: boolean): Promise<string | null> {
  return save((r) => (r.kind === kind && r.id === id ? { ...r, enabled } : r), async (sb) => { const { data, error } = await sb.from("look_options").update({ enabled }).eq("kind", kind).eq("id", id).select("id"); return error?.message ?? (data?.length ? null : "Only an admin can change this."); });
}
/** admin: what people who never chose get. It is switched on too */
export async function setDefaultOption(kind: Kind, id: string): Promise<string | null> {
  return save((r) => (r.kind !== kind ? r : r.id === id ? { ...r, enabled: true, is_default: true } : { ...r, is_default: false }), async (sb) => (await sb.rpc("set_default_look", { p_kind: kind, p_id: id })).error?.message ?? null);
}
async function save(change: (r: Option) => Option, send: (sb: NonNullable<ReturnType<typeof supabase>>) => Promise<string | null>): Promise<string | null> {
  const sb = supabase(); if (!sb) return "This copy of Ascent has no database, so there is nobody else to set it for."; keep(useOptions.getState().rows.map(change));
  const wrong = await send(sb).catch((e: Error) => e.message); if (wrong) await loadOptions(); return wrong;
}
