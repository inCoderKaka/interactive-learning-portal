"use client";
// Career AI calls (req5 C12, C14, C21), all with the user's own key (BYOK) through the shared task layer, so each can
// use its own model (Settings → AI). Every result is a proposal the user accepts or rejects; nothing is saved silently.

import type { Settings } from "@/lib/types";
import { runTask } from "@/lib/interview/tasks";
import type { CareerConfig } from "./config";
import type { Fact } from "./types";
import { titleOf } from "./forms";
import { DICT, type KwCategory } from "./keywords/dict";
import { findTerms, type Importance, type Keyword } from "./keywords/extract";
import { factEvidence } from "./keywords/evidence";
import { beforeText, compactResume, TAILOR_SYSTEM, valid, type TailorChange, type TailorOp } from "./resume/tailor";
import type { ResumeContent } from "./resume/model";
import { newId } from "./types";
import { figures } from "@/lib/portfolio/curator";

function json<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const a = body.indexOf("{"), b = body.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("The AI did not return JSON. Try again or pick a stronger model in Settings → AI.");
  return JSON.parse(body.slice(a, b + 1)) as T;
}

const CATS = new Set(DICT.map((d) => d.category));

/** Keywords from JDs by AI (C12 "AI" method), merged later with the free list. */
export async function aiKeywords(s: Settings, jds: string[], signal?: AbortSignal): Promise<Keyword[]> {
  const text = jds.map((j, i) => `JD ${i + 1}:\n${j.slice(0, 6000)}`).join("\n\n").slice(0, 24000);
  const out = await runTask(s, "career.keywords", `You extract the keywords recruiters and applicant tracking systems search for from job descriptions for tech roles: skills, tools, languages, platforms, concepts, domain words and seniority signals.
Return ONLY JSON: {"keywords":[{"term":"exact spelling used in the JDs","category":"language|frontend|backend|data|cloud|devops|ai|mobile|testing|concept|domain|practice","importance":"must|nice|team","synonyms":["…"]}]}
"must" = required or stressed in most JDs; "team" = domain or team signal (payments, ads, fintech); else "nice". At most 40, most important first. No generic words like "communication" unless stressed.`, [{ role: "user", content: text }], { signal });
  const j = json<{ keywords?: { term?: string; category?: string; importance?: string; synonyms?: string[] }[] }>(out);
  return (j.keywords ?? []).filter((k) => k.term?.trim()).map((k) => ({
    term: k.term!.trim(),
    category: (CATS.has(k.category as KwCategory) ? k.category : "other") as Keyword["category"],
    importance: (["must", "nice", "team"].includes(k.importance ?? "") ? k.importance : "nice") as Importance,
    share: 0, count: 0, aliases: [k.term!.trim(), ...(k.synonyms ?? []).filter(Boolean)], source: "ai" as const,
  }));
}

const factsDigest = (facts: Fact[]) => facts.filter((f) => f.status === "active" && f.section !== "answer" && f.section !== "apply").map((f) => {
  const d = f.data as unknown as Record<string, unknown>;
  const extra = [...((d.bullets as string[]) ?? []), ...((d.tech as string[]) ?? [])].join("; ");
  return `- [${f.section}] ${titleOf(f.section, f.data)}${d.description ? `: ${d.description}` : ""}${extra ? ` (${extra})` : ""}`;
}).join("\n").slice(0, 30000); // a whole imported portfolio: tailoring can only use the facts it is shown

/** Words an edit adds that the old text didn't have (dictionary terms plus what the AI declared). */
function introduced(before: string | undefined, after: string, declared: string[]): string[] {
  const was = findTerms(before ?? ""), now = findTerms(after);
  const added = [...now.keys()].filter((k) => !was.has(k));
  const decl = declared.filter((k) => k && !(before ?? "").toLowerCase().includes(k.toLowerCase()));
  return [...new Set([...added, ...decl])];
}

export async function tailor(s: Settings, content: ResumeContent, o: { keywords: Keyword[]; jd: string; facts: Fact[]; cfg: CareerConfig; signal?: AbortSignal }): Promise<TailorChange[]> {
  const kw = o.keywords.slice(0, 30).map((k) => `${k.term} (${k.importance})`).join(", ");
  const user = `TARGET KEYWORDS: ${kw || "(none: tailor to the JD)"}
JOB DESCRIPTION (excerpt):
${o.jd.slice(0, 5000) || "(none)"}

THE PERSON'S FACTS (the only allowed source of truth):
${factsDigest(o.facts)}

RESUME (refer to itemId / sectionId exactly):
${JSON.stringify(compactResume(content))}`;
  const out = await runTask(s, "career.tailor", TAILOR_SYSTEM(o.cfg.tailoring), [{ role: "user", content: user }], { signal: o.signal });
  const j = json<{ changes?: (TailorOp & { reason?: string; keywords?: string[] })[] }>(out);
  return (j.changes ?? []).filter((c) => c && valid(content, c as TailorOp)).slice(0, 12).map((c) => {
    const before = beforeText(content, c);
    const text = "text" in c ? c.text : "name" in c ? c.name : "";
    const added = text ? introduced(before, text, c.keywords ?? []) : [];
    const unproven = o.cfg.truthGuard === "off" ? [] : added.filter((k) => !factEvidence(o.facts, { term: k, aliases: DICT.find((d) => d.aliases.some((a) => a.toLowerCase() === k.toLowerCase()))?.aliases ?? [k], category: "other", importance: "nice", share: 0, count: 0, source: "ai" }, o.cfg).length);
    return { ...c, id: newId(), reason: c.reason ?? "", keywords: added, unproven, before, accept: unproven.length === 0 } as TailorChange;
  });
}

export type BulletAction = "rewrite" | "numbers" | "shorten" | "keyword";

/** AI on one bullet (C21): a rewrite you can take or leave. */
export async function improveBullet(s: Settings, bullet: string, action: BulletAction, context: { role: string; keyword?: string }, signal?: AbortSignal): Promise<string> {
  const ask = action === "rewrite" ? "Rewrite it to be clearer and stronger." : action === "numbers" ? "Rewrite it so the measurable result (numbers) comes first. Keep only numbers that are in the original." : action === "shorten" ? "Make it shorter, one line, keeping the result." : `Work in the keyword "${context.keyword}" naturally, only if the bullet's content supports it.`;
  const out = await runTask(s, "career.selection", "You edit one resume bullet for a software engineer. Never invent facts or numbers. Start with a strong past-tense verb (present tense for current work). Return only the new bullet text, no quotes, no prefix.", [{ role: "user", content: `Role: ${context.role}\nBullet: ${bullet}\n${ask}` }], { signal });
  return out.trim().replace(/^["'•\-\s]+|["']$/g, "").split("\n")[0].trim();
}

/** A profile section written from your facts only (C15): LinkedIn About or a role description, Naukri summary. */
export async function draftProfileText(s: Settings, o: { kind: "linkedin-about" | "linkedin-position" | "naukri-summary"; facts: Fact[]; keywords: string[]; role?: string; cfg: CareerConfig; limit: number }, signal?: AbortSignal): Promise<string> {
  const what = o.kind === "linkedin-about" ? "the LinkedIn About section" : o.kind === "linkedin-position" ? `the LinkedIn description for the role "${o.role}"` : "the Naukri profile summary";
  const voice = o.cfg.profileVoice === "first" ? "first person (I …)" : `third person, using ${{ they: "they/them", she: "she/her", he: "he/him" }[o.cfg.profilePronoun]} and their name`;
  const out = await runTask(s, "career.profiles", `You write ${what} for a software engineer. Use ONLY the facts given; never invent employers, numbers or skills. Tone: ${o.cfg.profileTone}. Voice: ${voice}.
Work in these keywords where the facts support them: ${o.keywords.join(", ") || "(none)"}.
The first two lines must say what they do and their strongest result (LinkedIn cuts the rest behind "see more"). Short paragraphs or "• " lines. Hard limit: ${o.limit} characters. Return only the text.`, [{ role: "user", content: `FACTS:\n${factsDigest(o.facts)}` }], { signal });
  return out.trim().slice(0, o.limit);
}

/** A first draft of an answer to an application-form question (C17), from your facts and saved answers. */
export async function draftAnswer(s: Settings, o: { question: string; jd: string; company: string; facts: Fact[]; saved: { question: string; answer: string }[] }, signal?: AbortSignal): Promise<string> {
  const saved = o.saved.slice(0, 8).map((a) => `Q: ${a.question}\nA: ${a.answer}`).join("\n\n");
  const out = await runTask(s, "career.answer", "You draft a candidate's answer to a job application question. Use ONLY their facts and earlier answers; never invent. Be specific to the company and job. Plain, confident, under 120 words unless the question asks for more. Return only the answer.", [{ role: "user", content: `COMPANY: ${o.company || "(unknown)"}\nJOB: ${o.jd.slice(0, 3000) || "(none)"}\n\nFACTS:\n${factsDigest(o.facts)}\n\nEARLIER ANSWERS:\n${saved || "(none)"}\n\nQUESTION: ${o.question}` }], { signal });
  return out.trim();
}

/** A follow-up or thank-you note for one job (req8 feature 4). Copy-only: Ascent never sends anything. */
export async function draftFollowUp(s: Settings, o: { kind: "follow_up" | "thank_you"; company: string; role: string; appliedOn?: string; interviewAt?: string; notes?: string; jd?: string; name?: string }, signal?: AbortSignal): Promise<string> {
  const what = o.kind === "thank_you" ? "a thank-you note after an interview" : "a polite follow-up on an application with no reply yet";
  const out = await runTask(s, "career.followup", `You write ${what} from a job candidate to a recruiter or interviewer. Under 110 words, warm and specific, no flattery, no exclamation marks, no made-up facts. If an interviewer's name appears in the notes, address them; otherwise "Hi there". End with the candidate's name if given. Return only the message, with a subject line first ("Subject: …").`,
    [{ role: "user", content: `COMPANY: ${o.company}\nROLE: ${o.role}\nAPPLIED ON: ${o.appliedOn ?? "?"}\nINTERVIEW ON: ${o.interviewAt ?? "-"}\nNOTES: ${(o.notes ?? "").slice(0, 800) || "-"}\nCANDIDATE NAME: ${o.name || "-"}\nJOB (excerpt): ${(o.jd ?? "").slice(0, 1500) || "-"}` }], { signal });
  return out.trim();
}

/** Three sentences on an application week, from its numbers only (req8 feature 5). */
export async function reviewSummary(s: Settings, o: { week: string; done: number; target: number; moves: string[]; suggestions: string[]; dueNext: number }, signal?: AbortSignal): Promise<string> {
  const out = await runTask(s, "career.review", "You coach a software engineer through a steady job search. From the week's numbers only, write exactly three short sentences: how the week went against the target, what the moves say, and the one thing to do next week. Plain, warm, specific; no lists, no made-up numbers.",
    [{ role: "user", content: `WEEK FROM: ${o.week}\nAPPLIED: ${o.done} of a target of ${o.target}\nMOVES: ${o.moves.join(", ") || "none"}\nSTEPS DUE NEXT WEEK: ${o.dueNext}\nRULE-BASED SUGGESTIONS: ${o.suggestions.join(" | ") || "none"}` }], { signal });
  return out.trim();
}

/** A short referral ask to someone you know (req8 feature 7). Copy-only: Ascent never sends anything. */
export async function draftReferralAsk(s: Settings, o: { name: string; relation: string; company: string; role: string; link?: string; facts: string[]; fit?: string; me?: string }, signal?: AbortSignal): Promise<string> {
  const out = await runTask(s, "career.outreach", "You write a short LinkedIn or email message from a software engineer asking someone they know for a referral. Under 120 words. Warm, direct, easy to say no to. Mention the role and link, and at most three reasons the candidate fits, taken only from the facts given (never invent). No subject line, no flattery, no exclamation marks. End with the candidate's name if given. Return only the message.",
    [{ role: "user", content: `TO: ${o.name} (${o.relation})\nCOMPANY: ${o.company}\nROLE: ${o.role}\nLINK: ${o.link ?? "-"}\nCANDIDATE FACTS:\n${o.facts.map((f) => `- ${f}`).join("\n") || "-"}\nFIT: ${o.fit ?? "-"}\nCANDIDATE NAME: ${o.me || "-"}` }], { signal });
  return out.trim();
}

export type BasicAsk = "headline" | "summary" | "openTo";
const BASIC_ASK: Record<BasicAsk, string> = {
  headline: `HEADLINE: one line under their name, at most 90 characters. Role and level first, then what they are known for, then one result with a number if the record has a strong one. No pipes-and-buzzwords list, no "passionate", no "aspiring".`,
  summary: `SUMMARY: 3 to 4 sentences, 55 to 90 words, first person without starting every sentence with "I". First what they do now and at what scale, then the two or three strongest results with their numbers, then what they build or care about next. No adjectives about themselves.`,
  openTo: `OPEN TO: one line, at most 110 characters, that tells a recruiter what to send them: the roles they fit, then the field or kind of team, then the place ("Backend and full-stack roles in data platforms or AI tooling, Bengaluru"). No achievements and no numbers here: those belong in the headline and summary. Mention a place or notice period only if it is in the record. Do not invent wishes: choose from what they have really done.`,
};
/** Three versions of one line about you, from your own details (req9). Any number that isn't in the details drops the version. */
export async function suggestBasic(s: Settings, field: BasicAsk, facts: Fact[], signal?: AbortSignal): Promise<string[]> {
  const basics = facts.filter((f) => f.status === "active" && f.section === "basics").map((f) => f.data as { field: string; value: string }), now = basics.find((b) => b.field === field)?.value ?? "", other = basics.filter((b) => ["headline", "summary", "openTo", "location", "interests"].includes(b.field) && b.field !== field).map((b) => `${b.field}: ${b.value}`).join("\n"), known = `${factsDigest(facts)}\n${other}`;
  const out = await runTask(s, "career.basics", `You write short lines for a software engineer's profile. A recruiter reads them in five seconds.
${BASIC_ASK[field]}
Write three versions that differ in what they lead with (for example: scale, a result, the kind of work). Use only facts and numbers from the RECORD, copied exactly. Plain words, no em dashes, no clichés.
Return ONLY JSON: {"versions":["","",""]}`, [{ role: "user", content: `NOW: ${now || "(empty)"}\n\nRECORD\n${known}` }], { signal });
  const have = new Set(figures(`${known} ${now}`)), list = (json<{ versions?: unknown[] }>(out).versions ?? []).filter((v): v is string => typeof v === "string").map((v) => v.replace(/\s*—\s*/g, ", ").trim()).filter((v) => v && v !== now && figures(v).every((n) => have.has(n)));
  if (!list.length) throw new Error("The AI had no version it could back with your details. Try again.");
  return [...new Set(list)].slice(0, 3);
}
