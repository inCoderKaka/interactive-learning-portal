"use client";
// Talking to the Ascent Apply Helper extension (req5 C22/C23). The extension's bridge script runs only on Ascent's own
// pages and exchanges window messages with this page: we send details, saved answers and resume PDFs (kept on the
// device by the extension); it sends back clipped jobs and new answers typed into forms.

import { useEffect, useState } from "react";
import type { Fact, FieldData, SectionData } from "./types";
import { yearsOfExperience } from "./apply/rank";
import { normDate } from "./identity";

export interface Clip { id: string; title: string; url: string; text: string; at: number }
export interface TypedAnswer { id: string; question: string; answer: string; url: string; at: number }
export interface AppliedItem { id: string; url: string; title: string; jdSnippet?: string; resumeDocId?: string | null; at: number }
export interface ExtState { installed: boolean; version?: string; syncedAt: number | null; clips: Clip[]; answers: TypedAnswer[]; applied: AppliedItem[] }

const post = (msg: object) => window.postMessage({ source: "ascent-page", ...msg }, window.location.origin);

export function useExtension(): ExtState {
  const [st, setSt] = useState<ExtState>({ installed: false, syncedAt: null, clips: [], answers: [], applied: [] });
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== window || e.data?.source !== "ascent-ext") return;
      if (e.data.type === "hello") setSt({ installed: true, version: e.data.version, syncedAt: e.data.syncedAt, clips: e.data.clips ?? [], answers: e.data.answers ?? [], applied: e.data.applied ?? [] });
      if (e.data.type === "synced") setSt((s) => ({ ...s, syncedAt: e.data.syncedAt }));
    };
    window.addEventListener("message", on);
    post({ type: "ping" });
    return () => window.removeEventListener("message", on);
  }, []);
  return st;
}

export const ackInbox = (clips: string[], answers: string[], applied: string[] = []) => post({ type: "ack-inbox", clips, answers, applied });

const b64 = (u8: Uint8Array) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };

export function payload(facts: Fact[], resumes: { id: string; title: string; fileName: string; pdf: Uint8Array }[], opts: { remember: boolean } = { remember: true }) {
  const act = facts.filter((f) => f.status === "active");
  const field = (s: "basics" | "apply", n: string) => (act.find((f) => f.section === s && (f.data as FieldData).field === n)?.data as FieldData | undefined)?.value ?? "";
  const links = act.filter((f) => f.section === "link").map((f) => f.data as SectionData["link"]);
  const exps = act.filter((f) => f.section === "experience").map((f) => f.data as SectionData["experience"]);
  const cur = exps.find((e) => normDate(e.end) === "present" || !e.end) ?? exps[0];
  const edu = act.find((f) => f.section === "education")?.data as SectionData["education"] | undefined;
  return {
    v: 1,
    remember: opts.remember, // Settings → Career → "Remember typed answers"
    basics: { name: field("basics", "name"), email: field("basics", "email"), phone: field("basics", "phone"), location: field("basics", "location"), headline: field("basics", "headline") },
    apply: Object.fromEntries(["notice", "currentCtc", "expectedCtc", "workAuth", "relocate", "locations"].map((k) => [k, field("apply", k)])),
    links: { linkedin: links.find((l) => /linkedin/i.test(l.url))?.url ?? "", github: links.find((l) => /github/i.test(l.url))?.url ?? "", website: links.find((l) => !/linkedin|github/i.test(l.url))?.url ?? "" },
    current: { company: cur?.org ?? "", role: cur?.role ?? "" },
    years: yearsOfExperience(act),
    education: { school: edu?.school ?? "", degree: [edu?.degree, edu?.field].filter(Boolean).join(", ") },
    answers: act.filter((f) => f.section === "answer").map((f) => ({ question: (f.data as SectionData["answer"]).question, answer: (f.data as SectionData["answer"]).answer })),
    resumes: resumes.map((r) => ({ id: r.id, title: r.title, fileName: r.fileName, pdf: b64(r.pdf) })),
  };
}

export const sendToExtension = (p: ReturnType<typeof payload>) => post({ type: "sync", payload: p });
