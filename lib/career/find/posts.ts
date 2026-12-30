"use client";
// Every open software job on the boards of the companies you haven't switched off (req11). Kept in this browser only: it is
// public, the same for everyone, and read again when it is half a day old. Your account keeps just what you did with a job
// (saved, skipped, applied: lib/career/find/leads.ts), so following every company costs it nothing.
import { create } from "zustand";
import { answer, reach } from "@/lib/net";
import { COMPANIES, companySourceById, type CompanySource } from "@/content/career/sources";
import { careerConfig } from "../config";
import { filterPosts, mergeRoles, type FeedPost, type Role } from "./feeds";
import { bankOf, type Bank } from "./match";

export interface Post extends Role { companyId: string; company: string; /** when this browser first saw it (ms): its posting date for what was there on the first read */ seenAt: number; bank: Bank }
export interface Board { id: string; /** last tried */ at: number; ok: boolean; error?: string; posts: Post[] }
interface S { by: Record<string, Board>; ready: boolean; running: boolean; /** a run has finished since the page opened: before that, what is here may be half a list */ checked: boolean; /** boards read in this run, of how many */ done: number; of: number }
export const usePosts = create<S>(() => ({ by: {}, ready: false, running: false, checked: false, done: 0, of: 0 }));

const EVERY = 12 * 3_600_000, OLDEST = 180, AT_ONCE = 8;
let db: Promise<IDBDatabase> | undefined;
const open = () => (db ??= new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open("ascent-posts", 1); r.onupgradeneeded = () => { r.result.createObjectStore("boards"); }; r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); }));
const keep = async (b: Board) => { const d = await open(); d.transaction("boards", "readwrite").objectStore("boards").put(b, b.id); };

let started: Promise<void> | undefined;
/** read what this browser already has */
export const initPosts = () => (started ??= open().then((d) => new Promise<Board[]>((ok, fail) => { const r = d.transaction("boards").objectStore("boards").getAll(); r.onsuccess = () => ok(r.result as Board[]); r.onerror = () => fail(r.error); }))
  .then((l) => usePosts.setState((s) => ({ by: { ...Object.fromEntries(l.map((b) => [b.id, b])), ...s.by }, ready: true })), () => usePosts.setState({ ready: true })));

async function read(c: CompanySource): Promise<FeedPost[]> {
  const res = await reach(`/api/career/feed?source=${c.board!.source}&token=${encodeURIComponent(c.board!.token)}&v=2`), j = await answer<{ posts?: FeedPost[]; error?: string }>(res);
  if (!res.ok || !j.posts) throw new Error(j.error ?? "Couldn't read the board.");
  return j.posts;
}

/** companies whose jobs come in by themselves */
export const FED = COMPANIES.filter((c) => c.board);
let again = false;
/** Read the boards that are due (all of them with `force`). Returns how many jobs weren't there before. */
export async function readBoards(force = false): Promise<number> {
  // a call while a run is going (you switched a company on) isn't lost: the run goes round once more
  if (usePosts.getState().running) { again = true; return 0; }
  usePosts.setState({ running: true });
  await initPosts();
  const cfg = careerConfig().find, off = new Set(cfg.off), had = usePosts.getState().by, due = [...FED].filter((c) => !off.has(c.id) && (force || !had[c.id] || Date.now() - had[c.id].at > EVERY));
  // starred companies first, so the jobs you care about most are there soonest
  due.sort((a, b) => Number(cfg.follow.includes(b.id)) - Number(cfg.follow.includes(a.id)));
  usePosts.setState({ done: 0, of: due.length });
  let added = 0; const since = new Date(Date.now() - OLDEST * 86_400_000).toISOString().slice(0, 10), queue = [...due];
  const work = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const before = usePosts.getState().by[c.id], old = new Map((before?.posts ?? []).flatMap((p) => p.ids.map((i) => [i, p] as const))); let b: Board;
      try {
        const posts = mergeRoles(filterPosts(await read(c), { titles: cfg.titles }).filter((p) => !p.postedAt || p.postedAt >= since)).map((r): Post => {
          const was = r.ids.map((i) => old.get(i)).find(Boolean); if (!was && before) added++;
          return { ...r, companyId: c.id, company: c.name, seenAt: was?.seenAt ?? (before?.ok ? Date.now() : Date.parse(r.postedAt ?? "") || 0), bank: was && was.jd === r.jd ? was.bank : bankOf(r.jd) };
        });
        b = { id: c.id, at: Date.now(), ok: true, posts };
      } catch (e) { b = { id: c.id, at: Date.now(), ok: false, error: e instanceof Error ? e.message : String(e), posts: before?.posts ?? [] }; }
      usePosts.setState((s) => ({ by: { ...s.by, [b.id]: b }, done: s.done + 1 })); void keep(b).catch(() => {});
      await new Promise((r) => setTimeout(r)); // reading the keywords takes a moment: let the page breathe between boards
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  usePosts.setState({ checked: true, running: false });
  if (again) { again = false; return added + await readBoards(); }
  return added;
}

/** the key a posting goes by in lists and addresses */
export const postKey = (p: Pick<Post, "companyId" | "id">) => `${p.companyId}-${p.id}`;
export const companyName = (id: string) => companySourceById.get(id)?.name ?? id;
