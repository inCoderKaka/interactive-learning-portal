// Online profile checks (req5 C15, C16, req6 R8): score what a recruiter sees on LinkedIn, Naukri, GitHub and a
// portfolio site, section by section, and suggest paste-ready text that stays within each site's limits and uses only
// keywords your facts back up. No app can edit a LinkedIn profile, so fixes are text to copy.
// Pure module (no aliases, .ts imports) so `node --test` can run it.

import type { Fact, SectionData } from "../types.ts";
import { mentions, type Keyword } from "../keywords/extract.ts";
import { normDate } from "../identity.ts";

export type Platform = "linkedin" | "naukri" | "github" | "portfolio";
export interface ProfileCheck { id: string; section: string; ok: boolean; level: "good" | "warn" | "bad"; title: string; detail: string; fix?: { label: string; text: string; limit?: number }[] }

/** LinkedIn limits (characters), as LinkedIn documents them. */
export const LI = { headline: 220, about: 2600, skills: 100, positionDescription: 2000 } as const;

export interface LinkedInSnapshot { headline: string; about: string; location: string; url: string; positions: { title: string; company: string; description: string; current: boolean }[]; skills: string[]; openToWork: "recruiters" | "public" | "off" | "unknown" }
export interface NaukriSnapshot { headline: string; keySkills: string[]; summary: string }
export interface GithubSnapshot { readme: boolean; repos: { name: string; description: string; topics: string[]; stars: number; url: string }[] }

const active = (facts: Fact[], s: string) => facts.filter((f) => f.status === "active" && f.section === s);
const field = (facts: Fact[], name: string) => (active(facts, "basics").find((f) => (f.data as SectionData["basics"]).field === name)?.data as SectionData["basics"] | undefined)?.value ?? "";

/** A starting LinkedIn snapshot from what was imported (export ZIP or profile PDF), else from My details. */
export function linkedinFromFacts(facts: Fact[]): LinkedInSnapshot {
  // headline, About and location: LinkedIn's own wording when imported; jobs and skills: everything current (a later
  // resume import may have superseded the LinkedIn rows with richer ones)
  const li = facts.filter((f) => f.source === "linkedin-zip" || f.source === "linkedin-pdf");
  const pick = (name: string) => field(li, name) || field(facts, name);
  const src = facts;
  const exps = active(src, "experience").map((f) => f.data as SectionData["experience"]).sort((a, b) => (normDate(b.end) === "present" ? 1 : 0) - (normDate(a.end) === "present" ? 1 : 0));
  const url = active(facts, "link").map((f) => (f.data as SectionData["link"]).url).find((u) => /linkedin\.com\/in\//i.test(u)) ?? "";
  return {
    headline: pick("headline"), about: pick("summary"), location: pick("location"), url,
    positions: exps.map((e) => ({ title: e.role, company: e.org, description: e.bullets.join("\n"), current: normDate(e.end) === "present" || !e.end })),
    skills: active(src, "skill").map((f) => (f.data as SectionData["skill"]).name),
    openToWork: "unknown",
  };
}

const lvl = (ok: boolean, soft = false): ProfileCheck["level"] => (ok ? "good" : soft ? "warn" : "bad");
const has = (text: string, k: Keyword) => mentions(text, k);

/** The keywords worth putting on a profile: must-haves and team signals first, only those your facts back up. */
export function backedKeywords(keywords: Keyword[], backed: (k: Keyword) => boolean): Keyword[] {
  const order = { must: 0, team: 1, nice: 2 } as const;
  return keywords.filter(backed).sort((a, b) => order[a.importance] - order[b.importance]);
}

/** Headline options from your facts: role | strongest backed keywords | proof. */
export function headlineOptions(facts: Fact[], kws: Keyword[], limit: number = LI.headline): string[] {
  const exp = active(facts, "experience").map((f) => f.data as SectionData["experience"]);
  const cur = exp.find((e) => normDate(e.end) === "present" || !e.end) ?? exp[0];
  const role = cur?.role || field(facts, "headline").split(/[|·,-]/)[0].trim() || "Software Engineer";
  const terms = kws.slice(0, 4).map((k) => k.term);
  const proof = active(facts, "achievement").map((f) => (f.data as SectionData["achievement"]).text).find((t) => /\d/.test(t))
    ?? exp.flatMap((e) => e.bullets).find((b) => /\d/.test(b) && b.length < 70);
  const out = [
    [role + (cur?.org ? ` at ${cur.org}` : ""), terms.slice(0, 3).join(" · ")].filter(Boolean).join(" | "),
    [role, terms.join(", "), proof].filter(Boolean).join(" | "),
    [`${role}`, terms.slice(0, 2).join(" & ") && `${terms.slice(0, 2).join(" & ")}`, cur?.org && `Building at ${cur.org}`].filter(Boolean).join(" | "),
  ];
  return [...new Set(out.map((s) => s.slice(0, limit).trim()))].filter((s) => s.length > 10);
}

export function checkLinkedIn(p: LinkedInSnapshot, kws: Keyword[], backed: (k: Keyword) => boolean, facts: Fact[]): ProfileCheck[] {
  const out: ProfileCheck[] = [];
  const top = backedKeywords(kws, backed);
  const must = kws.filter((k) => k.importance === "must");
  const add = (c: ProfileCheck) => out.push(c);

  const inHead = must.filter((k) => has(p.headline, k));
  add({ id: "headline", section: "Headline", ok: !!p.headline && inHead.length >= 2 && p.headline.length <= LI.headline, level: lvl(!!p.headline && inHead.length >= 2, !!p.headline),
    title: p.headline ? `Headline has ${inHead.length} of your must-have keywords` : "No headline",
    detail: p.headline ? `Recruiters search headlines first. ${p.headline.length}/${LI.headline} characters.${inHead.length < 2 ? " Put your role and 2–3 keywords you can back up in it." : ""}` : "Your headline shows next to your name everywhere on LinkedIn; it's the most searched field.",
    fix: inHead.length < 2 || !p.headline ? headlineOptions(facts, top).map((t, i) => ({ label: `Option ${i + 1}`, text: t, limit: LI.headline })) : undefined });

  const aboutKws = top.slice(0, 8).filter((k) => has(p.about, k));
  const aboutOk = p.about.length >= 300 && aboutKws.length >= Math.min(3, top.length);
  add({ id: "about", section: "About", ok: aboutOk, level: lvl(aboutOk, p.about.length > 0),
    title: !p.about ? "No About section" : p.about.length < 300 ? "About is short" : `About mentions ${aboutKws.length} of your top keywords`,
    detail: `${p.about.length}/${LI.about} characters. The first two lines show before “see more”: lead with what you do and for whom. Add 3–5 keywords you can back up, and a number or two.` });

  const cur = p.positions.find((x) => x.current) ?? p.positions[0];
  const posOk = !!cur && cur.description.length > 80 && /\d/.test(cur.description);
  add({ id: "experience", section: "Experience", ok: posOk, level: lvl(posOk, !!cur),
    title: !cur ? "No experience listed" : cur.description.length <= 80 ? `“${cur.title}” has little or no description` : !/\d/.test(cur.description) ? `“${cur.title}” has no numbers` : `“${cur.title}” is described with results`,
    detail: "Each role's description is searchable. Use 3–5 lines with results (users, %, money, time saved) and the keywords of that work.",
    fix: cur && !posOk ? [{ label: `For ${cur.title}`, text: (active(facts, "experience").map((f) => f.data as SectionData["experience"]).find((e) => e.role === cur.title)?.bullets ?? []).map((b) => `• ${b}`).join("\n"), limit: LI.positionDescription }].filter((f) => f.text) : undefined });

  const missingSkills = top.filter((k) => !p.skills.some((s) => mentions(s, k) || s.toLowerCase() === k.term.toLowerCase())).slice(0, 15);
  add({ id: "skills", section: "Skills", ok: p.skills.length >= 15 && missingSkills.length <= 2, level: lvl(p.skills.length >= 15 && missingSkills.length <= 2, true),
    title: `${p.skills.length} skills listed${missingSkills.length ? `, ${missingSkills.length} backed keywords missing` : ""}`,
    detail: `LinkedIn allows up to ${LI.skills}. Recruiter search filters on skills, so add the target keywords you can back up.`,
    fix: missingSkills.length ? [{ label: "Add these skills", text: missingSkills.map((k) => k.term).join(", ") }] : undefined });

  add({ id: "location", section: "Location", ok: !!p.location, level: lvl(!!p.location, true), title: p.location ? `Location: ${p.location}` : "No location", detail: "Recruiters filter by location, including for remote roles." });
  const vanity = /linkedin\.com\/in\/[a-z][a-z-]{2,}[a-z]\/?$/i.test(p.url);
  add({ id: "url", section: "Custom URL", ok: vanity, level: lvl(vanity, true), title: vanity ? "Clean profile URL" : p.url ? "Profile URL has random characters" : "Profile URL unknown",
    detail: "A clean linkedin.com/in/your-name looks better on a resume. Change it under Edit public profile & URL." });
  add({ id: "otw", section: "Open to work", ok: p.openToWork === "recruiters" || p.openToWork === "public", level: lvl(p.openToWork === "recruiters" || p.openToWork === "public", true),
    title: p.openToWork === "unknown" ? "Open to Work: tell us below" : p.openToWork === "off" ? "Open to Work is off" : `Open to Work: ${p.openToWork === "recruiters" ? "recruiters only" : "everyone"}`,
    detail: "“Recruiters only” shows you to recruiters using LinkedIn Recruiter without a public banner. Set it under your profile → Open to.",
  });
  return out;
}

export function checkNaukri(p: NaukriSnapshot, kws: Keyword[], backed: (k: Keyword) => boolean, facts: Fact[]): ProfileCheck[] {
  const top = backedKeywords(kws, backed);
  const must = kws.filter((k) => k.importance === "must");
  const inHead = must.filter((k) => has(p.headline, k));
  const missing = top.filter((k) => !p.keySkills.some((s) => mentions(s, k) || s.toLowerCase() === k.term.toLowerCase())).slice(0, 15);
  return [
    { id: "nheadline", section: "Resume headline", ok: inHead.length >= 2, level: lvl(inHead.length >= 2, !!p.headline), title: p.headline ? `Resume headline has ${inHead.length} must-have keywords` : "No resume headline",
      detail: "Naukri's resume headline is matched in recruiter searches: role, years of experience and your top skills.", fix: inHead.length < 2 ? headlineOptions(facts, top, 250).map((t, i) => ({ label: `Option ${i + 1}`, text: t, limit: 250 })) : undefined },
    { id: "nskills", section: "Key skills", ok: missing.length <= 2 && p.keySkills.length >= 10, level: lvl(missing.length <= 2 && p.keySkills.length >= 10, true), title: `${p.keySkills.length} key skills${missing.length ? `, ${missing.length} backed keywords missing` : ""}`,
      detail: "Key skills drive Naukri's search matching. Add the target keywords you can back up.", fix: missing.length ? [{ label: "Add these key skills", text: missing.map((k) => k.term).join(", ") }] : undefined },
    { id: "nsummary", section: "Profile summary", ok: p.summary.length >= 200, level: lvl(p.summary.length >= 200, true), title: p.summary ? `Summary: ${p.summary.length} characters` : "No profile summary", detail: "A few lines on what you do, your domain and your strongest results." },
    { id: "nfresh", section: "Activity", ok: true, level: "warn", title: "Update your profile now and then", detail: "Naukri is commonly said to rank recently updated profiles higher (not confirmed by Naukri). A small edit every couple of weeks is cheap." },
  ];
}

export function githubFromFacts(facts: Fact[]): GithubSnapshot {
  return { readme: false, repos: active(facts, "project").filter((f) => f.source === "github").map((f) => { const d = f.data as SectionData["project"]; return { name: d.name, description: d.description, topics: d.tech, stars: d.stars ?? 0, url: d.url ?? "" }; }) };
}

export function checkGithub(g: GithubSnapshot, kws: Keyword[]): ProfileCheck[] {
  const noDesc = g.repos.filter((r) => !r.description.trim());
  const noTopics = g.repos.filter((r) => r.topics.length <= 1);
  const ranked = [...g.repos].map((r) => ({ r, hits: kws.filter((k) => mentions(`${r.name} ${r.description} ${r.topics.join(" ")}`, k)).length })).sort((a, b) => b.hits - a.hits || b.r.stars - a.r.stars);
  return [
    { id: "repos", section: "Repositories", ok: g.repos.length > 0, level: lvl(g.repos.length > 0, true), title: g.repos.length ? `${g.repos.length} repos imported` : "No GitHub repos imported", detail: g.repos.length ? "Checked: descriptions, topics and which to pin." : "Import your GitHub in My details to check it." },
    { id: "pin", section: "Pinned repos", ok: true, level: "good", title: "Pin the repos that match your target", detail: "Pinned repos are the first thing on your profile. Up to 6.", fix: ranked.length ? [{ label: "Pin these", text: ranked.slice(0, 6).map((x) => x.r.name).join("\n") }] : undefined },
    { id: "desc", section: "Descriptions", ok: noDesc.length === 0, level: lvl(noDesc.length === 0, true), title: noDesc.length ? `${noDesc.length} repos have no description` : "Every repo has a description", detail: "One line on what it does and with what. Shown in search and on your profile.", fix: noDesc.length ? [{ label: "Repos to describe", text: noDesc.map((r) => r.name).join("\n") }] : undefined },
    { id: "topics", section: "Topics", ok: noTopics.length === 0, level: lvl(noTopics.length === 0, true), title: noTopics.length ? `${noTopics.length} repos have no topics` : "Repos have topics", detail: "Topics (like kafka, golang) make repos findable and show your stack at a glance.", fix: noTopics.length ? [{ label: "Repos to tag", text: noTopics.map((r) => r.name).join("\n") }] : undefined },
    { id: "readme", section: "Profile README", ok: g.readme, level: lvl(g.readme, true), title: g.readme ? "You have a profile README" : "Add a profile README", detail: "A repo named after your username with a README.md shows at the top of your profile: two lines on what you do, your stack, and links." },
  ];
}

/** A portfolio site, from its HTML (req6 R8: sites hosted elsewhere are fetched; Ascent portfolios are read directly). */
export function checkPortfolioHtml(html: string, kws: Keyword[], name: string): ProfileCheck[] {
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
  const desc = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i)?.[1] ?? "";
  const kwHits = kws.filter((k) => mentions(text, k));
  const first = name.split(" ")[0]?.toLowerCase() ?? "";
  return [
    { id: "ptext", section: "Readable text", ok: text.length > 500, level: lvl(text.length > 500), title: text.length > 500 ? "The page has readable text" : "Very little text without JavaScript", detail: "Search engines and link previews read the page's HTML. Sites built entirely in JavaScript can look empty to them." },
    { id: "ptitle", section: "Page title", ok: !!title && (!first || title.toLowerCase().includes(first)), level: lvl(!!title, true), title: title ? `Title: “${title}”` : "No page title", detail: "Put your name and role in the title: it's what shows in search results and browser tabs." },
    { id: "pdesc", section: "Description", ok: desc.length >= 50, level: lvl(desc.length >= 50, true), title: desc ? "Has a meta description" : "No meta description", detail: "One sentence for search results and link previews." },
    { id: "plinks", section: "Links", ok: /github\.com/i.test(html) && /linkedin\.com/i.test(html), level: lvl(/github\.com/i.test(html) && /linkedin\.com/i.test(html), true), title: "Links to GitHub and LinkedIn", detail: "Recruiters jump from your site to your code and your history." },
    { id: "pcontact", section: "Contact", ok: /mailto:|@[\w-]+\.[a-z]{2,}/i.test(html), level: lvl(/mailto:|@[\w-]+\.[a-z]{2,}/i.test(html), true), title: "A way to contact you", detail: "An email link or a contact form." },
    { id: "pkw", section: "Keywords", ok: kwHits.length >= Math.min(5, kws.length), level: lvl(kwHits.length >= Math.min(5, kws.length), true), title: `${kwHits.length} of ${kws.length} target keywords on the page`, detail: "Use the words of your target where your projects back them up." },
    { id: "pmobile", section: "Mobile", ok: /name=["']viewport["']/i.test(html), level: lvl(/name=["']viewport["']/i.test(html), true), title: "Works on phones", detail: "Many recruiters open links on their phone; the page needs a viewport tag." },
  ];
}

export const score = (cs: ProfileCheck[]) => Math.round((cs.filter((c) => c.ok).length / Math.max(1, cs.length)) * 100);
