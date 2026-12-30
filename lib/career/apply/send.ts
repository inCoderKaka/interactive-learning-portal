"use client";
// "I've applied": one way in, wherever it is pressed. It keeps the exact resume and portfolio versions that went out, moves
// the job to Applications, and folds its box into a letter that flies there, so you see where it went.
import { asP, freezeVersion, pVersionsOf, shareUrl } from "@/lib/portfolio/store";
import { XP } from "@/lib/gamify";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { careerConfig } from "../config";
import { useDocs, useVersions } from "../docs";
import { fly, type Box } from "../menu";
import { newId } from "../types";
import { logApplied } from "./actions";
import { bestResume, freezeSent } from "./kit";
import { saveJob, type Application } from "./store";
import type { MoveBy, Sent } from "./types";

export interface Site { docId: string; token?: string }
const name = (j: Application) => [j.company, j.role].filter(Boolean).join(", ") || "a job";

/** the versions as they are now, kept so later edits can't change what the company saw */
export function sentNow(j: Application, docId: string | undefined, site?: Site): Sent {
  const v = freezeSent(docId, name(j)), docs = useDocs.getState().rows, out: Sent = { id: newId(), at: Date.now(), ...(docId && docs[docId] ? { docId, title: docs[docId].title, ...v } : {}) };
  const p = site ? asP(docs[site.docId]) : undefined; if (!p) return out;
  const all = pVersionsOf(useVersions.getState().rows, p.id), pv = all.find((x) => x.id === p.activeVersion) ?? all[0];
  if (pv && careerConfig().freezeOnLog === "auto") freezeVersion(pv, `Sent to ${name(j)}`);
  return { ...out, siteId: p.id, siteTitle: p.title, siteVersionId: pv?.id, link: site!.token ? shareUrl(site!.token) : undefined };
}
const latest = (s: Sent): Partial<Application> => ({ ...(s.docId ? { docId: s.docId, versionId: s.versionId, versionN: s.versionN } : {}), ...(s.link ? { portfolioLink: s.link } : {}) });

/** older rows kept only the latest: read as one thing sent */
export const sentOf = (j: Application): Sent[] => j.sent ?? (j.docId || j.portfolioLink ? [{ id: "first", at: Date.parse(j.appliedOn ?? "") || j.created, docId: j.docId, versionId: j.versionId, versionN: j.versionN, title: j.docId ? useDocs.getState().rows[j.docId]?.title : undefined, link: j.portfolioLink }] : []);

export interface Applied { /** the box on screen that becomes the letter */ box?: Element | Box | null; docId?: string; /** no resume went out */ none?: boolean; site?: Site; by?: MoveBy; quiet?: boolean; /** puts back what else changed */ undo?: () => void }
export function applyTo(j: Application, o: Applied = {}): Application {
  const best = o.docId || o.none ? undefined : bestResume(j.jd), s = sentNow(j, o.none ? undefined : (o.docId ?? best?.id), o.site), r = o.box instanceof Element ? o.box.getBoundingClientRect() : o.box;
  const next = logApplied(j, { ...latest(s), sent: [...sentOf(j), s], fit: best?.pct ? { pct: best.pct, missing: best.missing.slice(0, 8) } : j.fit }, o.by);
  if (o.quiet) return next;
  if (r) fly({ left: r.left, top: r.top, width: r.width, height: r.height }, j.company || j.role || "Your application", j.company ? j.role : "");
  toast("Moved to Applications", () => { saveJob(j); if (!j.appliedOn && next.appliedOn) useStore.getState().addXp(-XP.apply); o.undo?.(); }, 10_000, { label: "Open", href: `/career/jobs/${j.id}` });
  return next;
}
/** something new went out for a job you've applied to (a corrected resume, a portfolio they asked for): added to the record */
export function sendAgain(j: Application, docId: string | undefined, site?: Site): Application {
  const s = sentNow(j, docId, site), next = { ...j, ...latest(s), sent: [...sentOf(j), s] };
  saveJob(next); toast("Added to what you sent", () => saveJob(j)); return next;
}
