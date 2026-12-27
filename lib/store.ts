"use client";
import { sharedKey } from "./tabs";
import { create } from "zustand";
import type { Attempt, DayLog, Feedback, Item, Note, Problem, Progress, Rating, Settings } from "./types";
import { nextReview, todayISO } from "./srs";
import { finishedOn, fromNotes, revisedOn } from "./stage";
import { keepsTo, logged } from "./keep";
import { allRows } from "./rows";
import { supabase } from "./supabase";
import { xpFor, XP } from "./gamify";
import { GEMINI_DEFAULT, upgradeGeminiModel } from "./models";
import { PREFS, type PrefKey } from "./prefs/registry";
import { mergePrefs, stampChanged, toRow, type PrefRow, type Stamps } from "./prefs/sync";
import { adoptLegacyPrefs } from "./prefs/legacy";
import { goOut, settleVisit } from "./visit";
import { dropCloudSaves, saveCloud } from "./cloud-retry";
import { bindCareerPrefs } from "./career/config";
import { bindProfilePrefs } from "./profile/config";

export const defaultSettings = (): Settings => ({
  name: "",
  weeks: 8,
  hoursPerDay: 2,
  startDate: todayISO(),
  daysPerWeek: 7,
  lang: "cpp",
  provider: "gemini",
  geminiModel: GEMINI_DEFAULT,
  claudeModel: "claude-sonnet-5-5",
  openaiModel: "gpt-5-mini",
  localModel: "",
  localUrl: "http://localhost:8080",
  focusMin: 25,
  breakMin: 5,
  blind: false,
  areas: { dsa: true, hld: true, lld: true, craft: true, ai: true },
});

interface Core {
  settings: Settings;
  progress: Record<string, Progress>;
  activity: Record<string, DayLog>;
  custom: Problem[];
  attempts: Attempt[];
  prefStamps: Stamps; // per-preference local edit time (ms); see lib/prefs/sync.ts
  customUpdated: number;
  /** the stamp of the list the cloud also has: when it is `customUpdated`, nothing here is waiting to be sent */
  customSynced?: number;
}
interface State extends Core {
  notes: Record<string, Note>;
  user: { id: string; email: string } | null;
  ready: boolean;
  syncing: boolean;
  /** what is shown is the whole truth: no account, or the account has been read since this page opened */
  settled: boolean;
  syncError: string | null;
  celebrate: { xp: number; title: string; key: number } | null;

  init: () => void;
  setSettings: (p: Partial<Settings>) => void;
  patch: (id: string, p: Partial<Progress>) => void;
  complete: (item: Item, rating: Rating, extra?: Partial<Progress>) => void;
  review: (item: Item, rating: Rating) => void;
  /** a quick check: passed, read through, or not passed (which costs nothing). See lib/keep.ts */
  keep: (id: string, how: "pass" | "read" | "miss") => void;
  uncomplete: (id: string) => void;
  setNote: (id: string, body: string) => void;
  addAttempt: (item: string, kind: string, input: string, feedback: Feedback | null) => void;
  /** Older attempts on one item than the ones kept here. */
  fetchAttempts: (item: string) => Promise<void>;
  logMinutes: (min: number) => void;
  addXp: (xp: number, title?: string) => void;
  /** many rows at once, from an import or from taking one back. A row that has to go is set to "todo", so that other devices hear about it */
  applyImport: (c: { progress: Record<string, Progress | null>; notes: Record<string, Note>; custom: Problem[] }) => void;
  resetAll: () => void;
  signOut: () => Promise<void>;
}

/** Saved settings may name a Gemini model Google has retired (404 for new keys); swap in its replacement. */
const withCurrentModels = (s: Settings): Settings => ({ ...s, geminiModel: upgradeGeminiModel(s.geminiModel || GEMINI_DEFAULT) });

const CORE_KEY = "ascent:core:v1";
const NOTES_KEY = "ascent:notes:v1";
const emptyCore = (): Core => ({ settings: defaultSettings(), progress: {}, activity: {}, custom: [], attempts: [], prefStamps: {}, customUpdated: 0, customSynced: undefined });

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function save(to: ReturnType<typeof sharedKey>, value: unknown) {
  try {
    to.save(JSON.stringify(value));
  } catch {
    /* quota or private mode: state still lives in memory and the cloud */
  }
}

// ---- cloud helpers (local state is always written first; a failed write is retried, see lib/cloud-retry.ts) ----
const cloud = {
  uid: () => useStore.getState().user?.id,
  /** `write` gets the client and the account; nothing happens when signed out. The key names the row it writes. */
  save(key: string, write: (sb: NonNullable<ReturnType<typeof supabase>>, uid: string) => PromiseLike<{ error: { message: string } | null }>) {
    const sb = supabase(), uid = cloud.uid();
    return sb && uid ? saveCloud(key, () => write(sb, uid)) : Promise.resolve();
  },
  progress: (id: string, data: Progress) => cloud.save(`progress:${id}`, (sb, uid) => sb.from("progress").upsert({ user_id: uid, item_id: id, data, updated_at: new Date(data.updated).toISOString() })),
  delProgress: (id: string) => cloud.save(`progress:${id}`, (sb, uid) => sb.from("progress").delete().eq("user_id", uid).eq("item_id", id)),
  note: (id: string, n: Note) => cloud.save(`note:${id}`, (sb, uid) => sb.from("notes").upsert({ user_id: uid, item_id: id, body: n.body, updated_at: new Date(n.updated).toISOString() })),
  activity: (day: string, data: DayLog) => cloud.save(`activity:${day}`, (sb, uid) => sb.from("activity").upsert({ user_id: uid, day, data })),
  /** Custom problems. Preferences live in user_prefs; profiles.settings is legacy and no longer written. */
  profile: () => cloud.save("profile", (sb, uid) => {
    const { custom, customUpdated } = useStore.getState();
    const at = customUpdated || Date.now();
    return sb.from("profiles").upsert({ id: uid, custom, updated_at: new Date(at).toISOString() }).then((r) => { if (!r.error) useStore.setState({ customSynced: at, ...(!customUpdated && { customUpdated: at }) }); return r; });
  }),
  /** One entry per preference, so a later edit of one replaces only its own waiting write. */
  prefs: (keys: PrefKey[]) => Promise.all(keys.map((k) => cloud.save(`pref:${k}`, (sb, uid) => {
    const { settings, prefStamps } = useStore.getState();
    return sb.from("user_prefs").upsert(toRow(uid, k, settings[k], PREFS[k], prefStamps[k]));
  }))),
  // an insert whose answer got lost is sent again: the same id means it is already there
  attempt: (a: Attempt) => cloud.save(`attempt:${a.id}`, (sb, uid) => sb.from("attempts").upsert({ id: a.id, user_id: uid, item_id: a.item, kind: a.kind, input: a.input, feedback: a.feedback, score: a.score, created_at: new Date(a.at).toISOString() }, { onConflict: "id", ignoreDuplicates: true })),
};

// preference edits are batched: a slider drag becomes one upsert of the keys it touched
let prefTimer: ReturnType<typeof setTimeout> | undefined;
const dirtyPrefs = new Set<PrefKey>();
function flushPrefs() {
  clearTimeout(prefTimer);
  const keys = [...dirtyPrefs];
  dirtyPrefs.clear();
  return cloud.prefs(keys);
}
const pushPrefsSoon = (keys: PrefKey[]) => {
  keys.forEach((k) => dirtyPrefs.add(k));
  clearTimeout(prefTimer);
  prefTimer = setTimeout(flushPrefs, 800);
};

const ATTEMPT_COLS = "id, item_id, kind, input, feedback, score, created_at";
const toAttempt = (r: { id: string; item_id: string; kind: string; input: string; feedback: unknown; score: number | null; created_at: string }): Attempt => ({ id: r.id, item: r.item_id, kind: r.kind, input: r.input, feedback: r.feedback as Feedback | null, score: r.score, at: new Date(r.created_at).getTime() });

/** Settings as stored locally, with nested defaults filled and retired model ids replaced. */
const fillSettings = (s: Partial<Settings> | undefined): Settings =>
  withCurrentModels({ ...defaultSettings(), ...s, areas: { ...defaultSettings().areas, ...s?.areas } });

/** Pull everything for the signed-in user, merge with local (newest wins), push what the cloud lacks. */
const syncDown = () => cloud.save("sync", pullAll);
async function pullAll(sb: NonNullable<ReturnType<typeof supabase>>, uid: string): Promise<{ error: { message: string } | null }> {
  useStore.setState({ syncing: true });
  try {
    const [prefs, prof, prog, notes, act, att] = await Promise.all([
      sb.from("user_prefs").select("key, value, version, updated_at").eq("user_id", uid),
      sb.from("profiles").select("custom, updated_at").eq("id", uid).maybeSingle(),
      allRows<{ item_id: string; data: Progress }>((a, b) => sb.from("progress").select("item_id, data").eq("user_id", uid).order("item_id").range(a, b)),
      allRows<{ item_id: string; body: string; updated_at: string }>((a, b) => sb.from("notes").select("item_id, body, updated_at").eq("user_id", uid).order("item_id").range(a, b)),
      sb.from("activity").select("day, data").eq("user_id", uid),
      sb.from("attempts").select(ATTEMPT_COLS).eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
    ]);
    const firstError = [prefs, prof, prog, notes, act, att].find((r) => r.error)?.error;
    if (firstError) throw new Error(firstError.message);

    const st = useStore.getState();
    const progress = { ...st.progress };
    const pushP: string[] = [];
    const remoteP = new Map((prog.data ?? []).map((r) => [r.item_id as string, r.data as Progress]));
    for (const [id, r] of remoteP) if (!progress[id] || (r.updated ?? 0) >= progress[id].updated) progress[id] = r;
    for (const id of Object.keys(progress)) if (!remoteP.has(id) || (remoteP.get(id)!.updated ?? 0) < progress[id].updated) pushP.push(id);

    const noteMap = { ...st.notes };
    const pushN: string[] = [];
    const remoteN = new Map((notes.data ?? []).map((r) => [r.item_id as string, { body: r.body as string, updated: new Date(r.updated_at as string).getTime() }]));
    for (const [id, r] of remoteN) if (!noteMap[id] || r.updated >= noteMap[id].updated) noteMap[id] = r;
    for (const id of Object.keys(noteMap)) if (!remoteN.has(id) || remoteN.get(id)!.updated < noteMap[id].updated) pushN.push(id);

    const activity = { ...st.activity };
    const pushA: string[] = [];
    const remoteA = new Map((act.data ?? []).map((r) => [r.day as string, r.data as DayLog]));
    for (const [day, r] of remoteA) {
      const l = activity[day];
      activity[day] = l ? { min: Math.max(l.min, r.min), xp: Math.max(l.xp, r.xp), done: Math.max(l.done, r.done) } : r;
    }
    for (const day of Object.keys(activity)) {
      const r = remoteA.get(day), l = activity[day];
      if (!r || r.min !== l.min || r.xp !== l.xp || r.done !== l.done) pushA.push(day);
    }

    // preferences: newest wins per key, so defaults left by a sign-out never overwrite saved choices
    const merged = mergePrefs(st.settings, st.prefStamps, (prefs.data ?? []) as PrefRow[], PREFS, defaultSettings());
    const settings = fillSettings(merged.settings), prefStamps = merged.stamps;

    let custom = st.custom, customUpdated = st.customUpdated, pushProfile = st.custom.length > 0;
    if (prof.data) {
      const remoteAt = new Date(prof.data.updated_at as string).getTime();
      if (remoteAt >= st.customUpdated) {
        const rc = (prof.data.custom as Problem[]) ?? [];
        const ids = new Set(rc.map((p) => p.id));
        // one that is missing there was taken out on another device, unless it was added here and never sent. Lists from
        // before that was kept: only what the first importer wrote (its successor files those under the real question) goes
        const kept = (p: Problem) => !ids.has(p.id) && (st.customSynced === undefined ? !p.statement?.startsWith("Imported from your practice notes.") : st.customSynced !== st.customUpdated);
        custom = [...rc, ...st.custom.filter(kept)];
        customUpdated = remoteAt;
        pushProfile = custom.length !== rc.length;
      } else pushProfile = true; // changed here since: also when the last one was taken out
    }
    const attempts: Attempt[] = (att.data ?? []).map(toAttempt);
    const seen = new Set(attempts.map((a) => a.id));
    const localOnly = st.attempts.filter((a) => !seen.has(a.id));

    useStore.setState({ progress, notes: noteMap, activity, settings, prefStamps, custom, customUpdated, ...(!pushProfile && { customSynced: customUpdated }), attempts: [...localOnly, ...attempts].sort((a, b) => b.at - a.at).slice(0, 200), settled: true });

    const chunk = <T,>(a: T[], n = 200) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
    const sent: { error: { message: string } | null }[] = [];
    for (const ids of chunk(pushP))
      sent.push((await sb.from("progress").upsert(ids.map((id) => ({ user_id: uid, item_id: id, data: progress[id], updated_at: new Date(progress[id].updated).toISOString() })))));
    for (const ids of chunk(pushN, 25))
      sent.push((await sb.from("notes").upsert(ids.map((id) => ({ user_id: uid, item_id: id, body: noteMap[id].body, updated_at: new Date(noteMap[id].updated).toISOString() })))));
    for (const ds of chunk(pushA)) sent.push((await sb.from("activity").upsert(ds.map((day) => ({ user_id: uid, day, data: activity[day] })))));
    for (const a of localOnly) await cloud.attempt(a);
    if (pushProfile) await cloud.profile();
    await cloud.prefs(merged.push);

    // first sign-in: greet by the account's first name, only once the saved name (if any) has arrived
    const fullName = (await sb.auth.getSession()).data.session?.user.user_metadata?.full_name;
    if (!useStore.getState().settings.name && fullName) useStore.getState().setSettings({ name: String(fullName).split(" ")[0] });
    return sent.find((r) => r.error) ?? { error: null };
  } catch (e) {
    return { error: { message: e instanceof Error ? e.message : String(e) } };
  } finally {
    useStore.setState({ syncing: false });
  }
}

let started = false;

export const useStore = create<State>()((set, get) => ({
  ...emptyCore(),
  notes: {},
  user: null,
  ready: false,
  syncing: false,
  settled: false,
  syncError: null,
  celebrate: null,

  init() {
    if (started) return;
    started = true;
    const core = load<Core & { settingsUpdated?: number }>(CORE_KEY, emptyCore());
    core.settings = fillSettings(core.settings);
    // upgrade from the single-timestamp format: only values that differ from the defaults count as changed here
    if (core.settingsUpdated !== undefined) {
      if (!Object.keys(core.prefStamps).length) core.prefStamps = stampChanged(core.settings, defaultSettings(), core.settingsUpdated);
      if (!core.customUpdated && core.custom.length) core.customUpdated = core.settingsUpdated;
      delete core.settingsUpdated;
    }
    const adopted = adoptLegacyPrefs(core.settings, core.prefStamps);
    set({ ...core, settings: adopted.settings, prefStamps: adopted.stamps, notes: load<Record<string, Note>>(NOTES_KEY, {}), ready: true });

    // what another tab saved becomes this tab's too, so that the next change here is made on top of it (lib/tabs.ts)
    let taking = false;
    const take = (f: () => void) => { taking = true; try { f(); } catch { /* unreadable: keep ours */ } finally { taking = false; } };
    const coreFile = sharedKey(CORE_KEY, (raw) => raw && take(() => {
      const c = { ...emptyCore(), ...(JSON.parse(raw) as Partial<Core>) };
      // storage holds only the newest attempts: the older ones this tab has loaded stay
      const oldest = c.attempts.at(-1)?.at ?? Infinity, ids = new Set(c.attempts.map((a) => a.id));
      const older = c.attempts.length ? get().attempts.filter((a) => a.at <= oldest && !ids.has(a.id)) : [];
      set({ ...c, settings: fillSettings(c.settings), attempts: [...c.attempts, ...older] });
    }));
    const notesFile = sharedKey(NOTES_KEY, (raw) => raw && take(() => set({ notes: JSON.parse(raw) as Record<string, Note> })));

    // persist slices separately so large notes are not rewritten on every tick
    useStore.subscribe((s, prev) => {
      if (taking) return;
      if (s.settings !== prev.settings || s.prefStamps !== prev.prefStamps || s.progress !== prev.progress || s.activity !== prev.activity || s.custom !== prev.custom || s.attempts !== prev.attempts)
        save(coreFile, { settings: s.settings, progress: s.progress, activity: s.activity, custom: s.custom, attempts: s.attempts.slice(0, 60), prefStamps: s.prefStamps, customSynced: s.customSynced, customUpdated: s.customUpdated });
      if (s.notes !== prev.notes) save(notesFile, s.notes);
    });

    const sb = supabase();
    if (!sb) return set({ settled: true });
    sb.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      const prev = get().user?.id;
      if (u && u.id !== prev) {
        set({ user: { id: u.id, email: u.email ?? "" }, settled: false });
        setTimeout(syncDown, 0); // never await Supabase calls inside the auth callback
      } else if (!u) set({ user: null, settled: true });
      settleVisit(!!u);
    });
  },

  setSettings(p) {
    const keys = (Object.keys(p) as PrefKey[]).filter((k) => k in PREFS);
    const now = Date.now();
    set((s) => ({ settings: { ...s.settings, ...p }, prefStamps: { ...s.prefStamps, ...Object.fromEntries(keys.map((k) => [k, now])) } }));
    pushPrefsSoon(keys);
  },

  patch(id, p) {
    const cur = get().progress[id] ?? { status: "todo" as const, updated: 0 };
    const next = { ...cur, ...p, updated: Date.now() };
    if (next.status === "done" && cur.status !== "done" && !cur.doneOn && !p.doneOn) next.doneOn = todayISO();
    set((s) => ({ progress: { ...s.progress, [id]: next } }));
    cloud.progress(id, next);
  },

  complete(item, rating, extra) {
    const cur = get().progress[item.id];
    const first = cur?.status !== "done";
    const day = todayISO(), notes = fromNotes(cur);
    // blanking on something you had finished means it needs another go; anything else counts as gone over today
    get().patch(item.id, { ...extra, status: "done", ...nextReview(cur, rating), revisedOn: rating === 0 && !first ? null : day, ...(rating === 0 && { heldTo: undefined }), log: logged(cur, day, rating), ...(notes && { from: "notes" as const, ...(!cur?.revisedOn && { refreshed: day }) }) });
    const log = get().activity[day] ?? { min: 0, xp: 0, done: 0 };
    const gained = first ? xpFor(item) + rating * 5 : XP.review;
    const nl = { ...log, xp: log.xp + gained, done: log.done + 1 };
    set((s) => ({ activity: { ...s.activity, [day]: nl }, celebrate: { xp: gained, title: item.title, key: Date.now() } }));
    cloud.activity(day, nl);
  },

  review(item, rating) {
    get().complete(item, rating);
  },

  keep(id, how) {
    const cur = get().progress[id], day = todayISO(); if (!revisedOn(cur)) return; // only something revised before can be kept
    get().patch(id, { doneOn: finishedOn(cur), revisedOn: revisedOn(cur), log: logged(cur, day, how), ...(how !== "miss" && { heldTo: keepsTo(cur, how, day), checkedOn: day }) });
  },

  uncomplete(id) {
    set((s) => {
      const progress = { ...s.progress };
      delete progress[id];
      return { progress };
    });
    cloud.delProgress(id);
  },

  setNote(id, body) {
    const n = { body, updated: Date.now() };
    set((s) => ({ notes: { ...s.notes, [id]: n } }));
    cloud.note(id, n);
  },

  addAttempt(item, kind, input, feedback) {
    const a: Attempt = { id: crypto.randomUUID(), item, kind, input, feedback, score: feedback?.score ?? null, at: Date.now() };
    set((s) => ({ attempts: [a, ...s.attempts].slice(0, 200) }));
    cloud.attempt(a);
  },

  async fetchAttempts(item) {
    const sb = supabase(), uid = cloud.uid();
    if (!sb || !uid) return;
    const { data } = await sb.from("attempts").select(ATTEMPT_COLS).eq("user_id", uid).eq("item_id", item).order("created_at", { ascending: false }).limit(50);
    if (!data?.length || cloud.uid() !== uid) return;
    const have = new Set(get().attempts.map((a) => a.id)), more = data.map(toAttempt).filter((a) => !have.has(a.id));
    if (more.length) set((s) => ({ attempts: [...s.attempts, ...more].sort((a, b) => b.at - a.at) }));
  },

  logMinutes(min) {
    const day = todayISO();
    const log = get().activity[day] ?? { min: 0, xp: 0, done: 0 };
    const nl = { ...log, min: log.min + min };
    set((s) => ({ activity: { ...s.activity, [day]: nl } }));
    cloud.activity(day, nl);
  },

  addXp(xp, title) {
    const day = todayISO();
    const log = get().activity[day] ?? { min: 0, xp: 0, done: 0 };
    const nl = { ...log, xp: log.xp + xp };
    set((s) => ({ activity: { ...s.activity, [day]: nl }, celebrate: title ? { xp, title, key: Date.now() } : s.celebrate }));
    cloud.activity(day, nl);
  },

  applyImport(c) {
    const now = Date.now(), progress = { ...get().progress };
    for (const [id, p] of Object.entries(c.progress)) progress[id] = p ?? { status: "todo", updated: now };
    set((s) => ({ progress, notes: { ...s.notes, ...c.notes }, custom: c.custom, customUpdated: now }));
    if (get().user) { void cloud.profile(); setTimeout(syncDown, 0); }
  },

  resetAll() {
    set({ ...emptyCore(), notes: {} });
  },

  async signOut() {
    await flushPrefs(); // a change made just before signing out must still reach the account
    dropCloudSaves();
    await supabase()?.auth.signOut();
    // the next person on this browser must not inherit this account's data
    set({ ...emptyCore(), notes: {}, user: null });
    goOut();
  },
}));

export const selectXp = (s: State) => Object.values(s.activity).reduce((a, d) => a + (d.xp || 0), 0);

// Career and Profile settings are read by plain functions (careerConfig(), profileConfig()) as well as hooks.
bindCareerPrefs(() => useStore.getState().settings.career);
bindProfilePrefs(() => useStore.getState().settings.profile);
