"use client";
// The profile's two stored tables (req6 plan §3.9), local-first like notes and career facts:
//   profile_events  evidence not kept anywhere else: play answers (device-only otherwise) and your corrections
//   profile_facets  your decisions per facet: hidden, audience, forgotten, guess confirmed or rejected
// Everything else the profile shows is worked out from data that is already synced (lib/profile/derive.ts).

import { createSynced } from "@/lib/career/synced";
import { answerListeners, getPlay } from "@/lib/play";
import { profileConfig, historyLimitMs } from "./config";
import { fromPlaySeen } from "./derive";
import { skillKeyForTopic } from "./keys";
import { tagDrill, trapFor } from "./mistakes";
import type { Audience, Evidence, FacetMark, ProfileEvent } from "./types";

const DB = "ascent-profile", STORES = ["events", "marks"];

export const useEvents = createSynced<ProfileEvent>({
  db: DB, store: "events", stores: STORES, table: "profile_events",
  toRow: (e) => ({ at: new Date(e.at).toISOString(), source: e.source, facet: e.facet }),
});
export const useMarks = createSynced<FacetMark>({
  db: DB, store: "marks", stores: STORES, table: "profile_facets",
  toRow: () => ({}),
});

const newId = () => crypto.randomUUID();
const BACKFILL = "ascent:profile:play-backfilled";

let started = false;
/** Start the stores, listen for play answers, and import this device's play history once. */
export function initProfile() {
  if (started || typeof window === "undefined") return;
  started = true;
  useEvents.getState().init();
  useMarks.getState().init();
  answerListeners.add((e, qid, ok, picked) => {
    const facet = skillKeyForTopic(e.topic);
    if (!facet) return;
    // a traced wrong option names the exact mistake; otherwise the drill's own tag (wrong = occurrence, right = clean chance)
    const mistake = (!ok ? trapFor(e.d, picked) : null) ?? tagDrill(e.topic, qid, e.d) ?? undefined;
    logEvidence({ source: "drill", ref: qid, facet, outcome: ok ? 1 : 0, weight: 1, origin: "observed", label: `Quick-play answer: ${ok ? "right" : "wrong"}`, picked, mistake });
  });
  try {
    if (!localStorage.getItem(BACKFILL)) {
      const seen = getPlay().seen;
      const ev = fromPlaySeen(seen);
      if (ev.length) useEvents.getState().write(ev.map((e) => ({ ...e, updated: e.at })));
      localStorage.setItem(BACKFILL, "1");
    }
  } catch { /* private mode */ }
}

/** Add one piece of stored evidence. */
export function logEvidence(e: Omit<Evidence, "id" | "at"> & { at?: number }) {
  const at = e.at ?? Date.now();
  useEvents.getState().write([{ ...e, id: newId(), at, updated: at }]);
}

// ---- marks ----
const mark = (facet: string, p: Partial<FacetMark>) => {
  const cur = useMarks.getState().rows[facet];
  useMarks.getState().write([{ ...cur, ...p, id: facet, updated: Date.now() }]);
};
export const hideFacet = (facet: string, hidden = true) => mark(facet, { hidden });
export const setAudience = (facet: string, audience: Audience | undefined) => mark(facet, { audience });
export const confirmGuess = (facet: string, yes: boolean) => mark(facet, { confirmed: yes, rejected: !yes });

/** "This is wrong": your correction becomes strong evidence (weight 5) and the facet is worked out again. */
export function correctSkill(facet: string, stronger: boolean) {
  logEvidence({ source: "self", facet, outcome: stronger ? 1 : 0, weight: 5, origin: "stated", label: stronger ? "You said: I'm stronger at this than shown" : "You said: I'm weaker at this than shown" });
}

/** "Forget": evidence before now is ignored for this facet (and everything under it); stored events are deleted. */
export async function forgetFacet(facet: string) {
  mark(facet, { forgotAt: Date.now() });
  const ids = Object.values(useEvents.getState().rows).filter((e) => e.facet === facet || e.facet.startsWith(facet + ".")).map((e) => e.id);
  await useEvents.getState().remove(ids);
}

/** Stored events older than the "history kept" setting are removed (their effect has faded to almost nothing anyway). */
export async function pruneHistory() {
  const lim = historyLimitMs(profileConfig().historyKept);
  if (lim === null) return;
  const cut = Date.now() - lim;
  const old = Object.values(useEvents.getState().rows).filter((e) => e.at < cut).map((e) => e.id);
  if (old.length) await useEvents.getState().remove(old);
}

/** Delete everything the profile stored (events and marks), here and in the cloud. */
export async function wipeProfile() {
  await useEvents.getState().remove(Object.keys(useEvents.getState().rows));
  await useMarks.getState().remove(Object.keys(useMarks.getState().rows));
  try { localStorage.setItem(BACKFILL, "1"); } catch { /* ignore */ }
}

/** "I keep making this mistake": a stated occurrence today. */
export const reportMistake = (sig: string, note = "You said: I keep making this mistake") =>
  logEvidence({ source: "self", ref: `self:${new Date().toISOString().slice(0, 10)}`, facet: sig, outcome: 0, weight: 1, origin: "stated", label: note });

/** Store AI-mapped feedback lines (one event per mapped line, plus a marker per attempt so it is never sent twice). */
export function saveAiMapping(rows: { attemptId: string; item: string; at: number; line: string; sig: string | null; other?: string }[], sigKeyOf: (id: string) => string | null) {
  const evs: ProfileEvent[] = [];
  const done = new Set<string>();
  rows.forEach((r, i) => {
    done.add(r.attemptId);
    const facet = r.sig ? sigKeyOf(r.sig) : r.other ? `mistake:other.${r.other.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}` : null;
    if (!facet) return;
    evs.push({ id: `ai:${r.attemptId}:${i}`, at: r.at, updated: Date.now(), source: "ai", ref: r.item, facet, outcome: 0, weight: 1, origin: "observed", label: r.other ? `Other: ${r.other} (“${r.line.slice(0, 90)}”)` : `AI feedback: “${r.line.slice(0, 110)}”` });
  });
  for (const a of done) evs.push({ id: `aim:${a}`, at: Date.now(), updated: Date.now(), source: "ai", ref: a, facet: "mistake:_mapped", outcome: 1, weight: 0, origin: "observed", label: "mapped" });
  useEvents.getState().write(evs);
}
