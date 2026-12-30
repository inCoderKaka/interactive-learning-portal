// The resume scorecard: what a recruiter notices in the first ten seconds, checked on the finished page. It follows the
// recruiter's checklist the user supplied, in our own words, plus the ATS rules (ats.ts). A resume starts at 100 and each
// rule it breaks takes points off once, however many lines break it. What can't be measured (spelling, whether a story is
// clear) is not claimed. Pure module: the caller brings where things are printed (anchor.ts) and what an ATS reads.
import { findTerms } from "../keywords/extract.ts";
import { normDate } from "../identity.ts";
import type { AtsCheck } from "./ats.ts";
import { refKey, type Anchor, type Ref } from "./anchor.ts";
import type { ResumeContent, ResumeItem, ResumeSection } from "./model.ts";

export type Group = "words" | "work" | "look" | "order" | "ats";
export const GROUP_LABEL: Record<Group, string> = { words: "What it says", work: "Your work", look: "How it looks", order: "Order", ats: "Read by software" };
export type RuleId =
  | "length" | "small" | "bottom" | "short-line" | "colours" | "fonts"
  | "opening" | "long" | "paragraph" | "numbers" | "form" | "basic-certs" | "many-certs" | "unshown-skills" | "me"
  | "newest" | "dates" | "type" | "names"
  | "sections" | "contact" | "linkedin" | `ats-${string}`;
export interface Rule { group: Group; points: number; title: string; why: string }
export const RULES: Record<Exclude<RuleId, `ats-${string}`>, Rule> = {
  length: { group: "look", points: 10, title: "It fits the page limit", why: "Recruiters decide on the first page. One page is right until about ten years of work; two is the most after that." },
  small: { group: "look", points: 2, title: "The text is big enough", why: "Shrinking the text to fit more makes all of it harder to read. Leave something out instead." },
  bottom: { group: "look", points: 2, title: "The page is well filled", why: "A big empty space at the bottom looks unfinished. There is room for another point or project." },
  "short-line": { group: "look", points: 2, title: "No line with only a word or two", why: "One or two words alone on a line cost a whole line. Cut a word, or say a little more." },
  colours: { group: "look", points: 2, title: "Few colours", why: "Black text with at most one other colour is the easiest to scan, and prints well." },
  fonts: { group: "look", points: 2, title: "One or two typefaces", why: "More than two typefaces on a page look accidental." },
  opening: { group: "words", points: 3, title: "No stock opening", why: "“Hardworking engineer seeking a challenging role” says nothing about you, in the best spot on the page. Your current job can start there." },
  long: { group: "words", points: 3, title: "Points are short", why: "A point that runs past two lines is read as a paragraph, which means it is skipped." },
  paragraph: { group: "words", points: 3, title: "Points, not paragraphs", why: "Each job and project needs its own points. A title with nothing under it says you were there, not what you did." },
  numbers: { group: "words", points: 6, title: "Results have numbers", why: "How many users, how much faster, how much saved. A number is the quickest way to show the size of what you did." },
  form: { group: "words", points: 3, title: "Points say what, how much and how", why: "The strongest shape is: did this, measured by that, by doing this. Start with what you did, then the number, then the way you did it." },
  "basic-certs": { group: "words", points: 3, title: "No beginner certificates", why: "“Introduction to Python” makes an engineer look more junior than they are." },
  "many-certs": { group: "words", points: 3, title: "Only certificates that matter", why: "A long list of courses hides the one or two that count. Three is plenty." },
  "unshown-skills": { group: "words", points: 3, title: "Skills are shown in your work", why: "A skill that appears in no job or project looks like one you have barely used, and is easy to be asked about." },
  me: { group: "words", points: 1, title: "No “I” or “my”", why: "On a resume every point is about you already. Start with what you did." },
  newest: { group: "work", points: 3, title: "Newest job first", why: "What you do now is what they look for first." },
  dates: { group: "work", points: 3, title: "Every job has its dates", why: "A missing date gets read as a gap." },
  type: { group: "work", points: 3, title: "Each job says how you were employed", why: "Full-time, intern or contract: recruiters check, and leaving it out makes them guess." },
  names: { group: "work", points: 3, title: "Company and title are both there", why: "They are the two things a recruiter reads in every entry." },
  sections: { group: "order", points: 4, title: "The most important part comes first", why: "With work behind you: experience, skills, projects, education, certificates. Just starting out: education, experience, projects, skills, certificates." },
  contact: { group: "ats", points: 4, title: "They can reach you", why: "An email address and a phone number, at the top." },
  linkedin: { group: "ats", points: 2, title: "Your LinkedIn is there", why: "Most recruiters open it next." },
};
const ATS_POINTS: Record<string, number> = { text: 20, headings: 4, ligatures: 2, junk: 2 }; // the others are the rules above, said once

export interface Finding {
  id: RuleId; group: Group; points: number; title: string; why: string;
  /** what is wrong here, in one sentence */ say: string;
  /** the printed fields it is about, most important first */ refs: Ref[];
  /** only the person knows the answer: we ask for it and never make it up */ ask?: { kind: "number" | "type" | "dates" | "phone" | "email" | "linkedin" | "points" };
}
export interface Score { score: number; band: string; findings: Finding[]; passed: { id: string; group: Group; title: string }[] }
export interface Look { pages: number; /** how far down the last page the text goes, 0 to 1 */ filled: number; anchors: Anchor[]; ats: AtsCheck[]; colours?: number; fonts?: number }
export interface Aim { /** pages allowed */ limit: number; years: number }

/** one page until ten years of work, unless the person chose two */
export const pageLimit = (chosen: number, years: number) => (chosen === 2 || years >= 10 ? 2 : 1);
export const bandOf = (n: number) => (n >= 90 ? "Ready to send" : n >= 75 ? "Strong, with a few things to fix" : n >= 60 ? "Needs work" : "Not ready yet");

const VERB = /^(accelerated|achieved|added|adopted|analy[sz]ed|architected|automated|benchmarked|boosted|broke|brought|built|captured|championed|closed|coached|co-?\w+ed|collaborated|completed|composed|conceived|configured|consolidated|containeri[sz]ed|contributed|converted|coordinated|created|cut|debugged|decoupled|decreased|defined|delivered|deployed|designed|detected|developed|devised|diagnosed|directed|documented|doubled|drove|eliminated|enabled|engineered|enhanced|ensured|established|evaluated|executed|expanded|extended|extracted|fine-?tuned|fixed|formulated|founded|generated|grew|guided|halved|handled|hardened|helped|identified|implemented|improved|increased|initiated|instrumented|integrated|introduced|invented|investigated|launched|led|lowered|made|maintained|managed|mentored|merged|migrated|modelled|modeled|moderni[sz]ed|monitored|moved|optimi[sz]ed|orchestrated|organi[sz]ed|overhauled|owned|parallelized|partnered|piloted|pioneered|planned|ported|presented|prevented|processed|produced|profiled|programmed|proposed|prototyped|provided|published|raised|ran|re-?\w+ed|rebuilt|redesigned|reduced|refactored|released|removed|replaced|researched|resolved|rewrote|rolled|saved|scaled|secured|served|set|shaped|shipped|shrank|simplified|solved|spearheaded|sped|split|standardi[sz]ed|started|streamlined|strengthened|structured|supported|taught|tested|tracked|trained|transformed|translated|tripled|trimmed|tuned|unified|unlocked|upgraded|used|utili[sz]ed|validated|visuali[sz]ed|won|worked|wrote)$/i;
const NOW = /^(accelerate|analy[sz]e|architect|automate|build|coach|collaborate|create|cut|define|deliver|deploy|design|develop|drive|enable|engineer|ensure|handle|implement|improve|integrate|lead|maintain|manage|mentor|migrate|monitor|optimi[sz]e|own|partner|plan|reduce|research|run|scale|ship|support|test|train|work|write|serve|process|store|power|help|keep|let|settle|track|save)(?:s|es)?$/i;
/** starts with what was done ("Built", "Cut", "Lead"); a leading "Successfully" is looked past */
export const startsWithVerb = (b: string) => { const w = b.trim().replace(/^[^\p{L}]+/u, "").split(/\s+/), a = /ly$/i.test(w[0] ?? "") ? w[1] : w[0]; const c = (a ?? "").replace(/[^\p{L}-]/gu, ""); return VERB.test(c) || NOW.test(c); };
/** a number that measures something: not a year, a version or a name like S3, B2B or p99 on its own */
export const hasNumber = (b: string) => {
  const t = b.replace(/\b(?:19|20)\d{2}\b/g, " ").replace(/\b[A-Za-z]+[-.]?\d+[A-Za-z]*\b/g, " ").replace(/\b(?:v|version|java|python|node(?:\.js)?|react|angular|c\+\+|http|web|oauth|es|ipv|next(?:\.js)?|spring boot)\s*\d+(?:\.\d+)*/gi, " ").replace(/\b24\/7\b/g, " ");
  return /\d/.test(t) || /\b(?:doubled|tripled|halved|quadrupled|two|three|four|five|six|seven|eight|nine|ten|twelve|dozens?|hundreds?|thousands?|lakhs?|crores?|millions?|billions?|zero)\b/i.test(t);
};
/** says how it was done */
export const hasHow = (b: string) => /\b(?:by|using|with|via|through|on|in|from|across|into|over|after|so that)\b\s+\S+/i.test(b.split(/\s+/).slice(2).join(" "));
const STOCK = /\b(hard-?working|motivated|passionate|enthusiastic|dedicated|team player|quick learner|fast learner|detail-?oriented|results?-(?:driven|oriented)|dynamic|self-?starter|seeking|looking for|to obtain|to secure|challenging (?:role|position|opportunity)|go-?getter|proven track record)\b/i;
export const isBasicCert = (n: string) => /\b(intro(?:duction)?(?: to)?|beginners?'?s?|basics?|fundamentals?|getting started|crash course|101|for everyone|essentials|foundations?|bootcamp)\b/i.test(n);

const shown = (c: ResumeContent) => c.sections.filter((s) => !s.hidden && s.items.some((i) => !i.hidden));
const itemsOf = (s: ResumeSection | undefined): ResumeItem[] => s?.items.filter((i) => !i.hidden) ?? [];
const D = (i: ResumeItem) => i.data as unknown as Record<string, unknown>;
const list = (x: unknown) => (Array.isArray(x) ? (x as string[]).filter((y) => typeof y === "string" && y.trim()) : []);
const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();

/** the order each kind of section should come in */
export const orderFor = (years: number): string[] => (years >= 1 ? ["summary", "experience", "skill", "project", "education", "certification", "achievement"] : ["summary", "education", "experience", "project", "skill", "certification", "achievement"]);
const termsIn = new Map<string, string[]>(), termsOf = (name: string) => { let t = termsIn.get(name); if (!t) termsIn.set(name, (t = [...findTerms(name).keys()])); return t; };
/** skills shown in no job, project or summary on this resume; "Apache Kafka" is shown by a line that says Kafka */
export function unshownSkills(c: ResumeContent): { sid: string; item: ResumeItem }[] {
  const work = shown(c).filter((s) => ["experience", "project", "summary", "achievement"].includes(s.kind)), said = ` ${flat(work.flatMap((s) => itemsOf(s).flatMap((i) => [str(D(i).description), str(D(i).text), str(D(i).role), ...list(D(i).bullets), ...list(D(i).tech)])).join(" "))} `;
  let terms: Map<string, number> | undefined; const byTerm = (name: string) => { const t = termsOf(name); return t.length > 0 && t.every((x) => (terms ??= findTerms(said)).has(x)); };
  return shown(c).filter((s) => s.kind === "skill").flatMap((s) => itemsOf(s).filter((i) => { const n = flat(str(D(i).name)); return n && !said.includes(` ${n} `) && !said.includes(` ${n.replace(/ js$/, "")} `) && !said.includes(` ${n}s `) && !byTerm(str(D(i).name)); }).map((item) => ({ sid: s.id, item })));
}

export function scorecard(c: ResumeContent, look: Look, aim: Aim): Score {
  const secs = shown(c), findings: Finding[] = [], ran = new Set<RuleId>(), at = new Map(look.anchors.map((a) => [a.key, a]));
  const rule = (id: Exclude<RuleId, `ats-${string}`>, bad: false | null | undefined | "" | 0 | { say: string; refs?: Ref[]; ask?: Finding["ask"] }) => { ran.add(id); if (bad) findings.push({ id, ...RULES[id], say: bad.say, refs: bad.refs ?? [], ask: bad.ask }); };
  const ref = (s: ResumeSection, i: ResumeItem, f: string, n?: number): Ref => ({ k: "item", sid: s.id, iid: i.id, kind: s.kind, f, ...(n === undefined ? {} : { i: n }) });
  const work = secs.filter((s) => s.kind === "experience" || s.kind === "project"), jobs = secs.filter((s) => s.kind === "experience").flatMap((s) => itemsOf(s).map((i) => ({ s, i })));
  const points = work.flatMap((s) => itemsOf(s).flatMap((i) => (Array.isArray(D(i).bullets) ? (D(i).bullets as string[]) : []).map((t, n) => ({ s, i, n, t, r: ref(s, i, "bullet", n) })).filter((p) => p.t?.trim())));
  const lines = (r: Ref) => at.get(refKey(r))?.boxes ?? [], many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

  // how it looks
  rule("length", look.pages > aim.limit && { say: `It is ${look.pages} pages long. ${aim.limit === 1 ? "One page is the limit" : "Two pages are the limit"} for you.` });
  rule("small", c.style.size < 9.8 && { say: `The text is ${c.style.size} points. Keep it at 10 or more.` });
  rule("bottom", look.pages > 0 && look.pages <= aim.limit && look.filled < (look.pages > 1 ? 0.35 : 0.72) && { say: `The last ${Math.round((1 - look.filled) * 100)}% of the page is empty.` });
  const short = [...points.map((p) => p.r), ...secs.filter((s) => s.kind === "summary" || s.kind === "achievement").flatMap((s) => itemsOf(s).map((i) => ref(s, i, "text")))].filter((r) => { const b = lines(r), last = b[b.length - 1]; return b.length > 1 && last.text.split(/\s+/).filter(Boolean).length <= 2; });
  rule("short-line", short.length > 0 && { say: `${many(short.length, "point ends", "points end")} with only a word or two on the last line.`, refs: short });
  if (look.colours !== undefined) rule("colours", look.colours > 3 && { say: `There are ${look.colours} text colours.` });
  if (look.fonts !== undefined) rule("fonts", look.fonts > 2 && { say: `There are ${look.fonts} typefaces.` });

  // what it says
  const sum = secs.find((s) => s.kind === "summary"), open = sum && itemsOf(sum)[0];
  rule("opening", !!open && STOCK.test(str(D(open).text)) && { say: `The summary uses a stock phrase: “${str(D(open).text).match(STOCK)![0]}”.`, refs: [ref(sum!, open, "text")] });
  const long = points.filter((p) => (lines(p.r).length ? lines(p.r).length > 2 : p.t.length > 260));
  rule("long", long.length > 0 && { say: `${many(long.length, "point runs", "points run")} past two lines.`, refs: long.map((p) => p.r) });
  const bare = work.filter((s) => s.kind === "experience").flatMap((s) => itemsOf(s).filter((i) => !list(D(i).bullets).length).map((i) => ref(s, i, "role")));
  rule("paragraph", bare.length > 0 && { say: `${many(bare.length, "job has", "jobs have")} no points under ${bare.length === 1 ? "it" : "them"}.`, refs: bare, ask: { kind: "points" } });
  const plain = points.filter((p) => !hasNumber(p.t)), need = Math.ceil(points.length / 2);
  // asked for only as many as it takes, newest work first: a mark on every line would be noise
  rule("numbers", points.length > 1 && points.length - plain.length < need && { say: `${points.length - plain.length} of ${points.length} points have a number. Aim for half.`, refs: plain.slice(0, need - (points.length - plain.length)).map((p) => p.r), ask: { kind: "number" } });
  // a project described in one line is a description, not a claim, so it isn't held to the shape
  const weak = points.filter((p) => !(p.s.kind === "project" && list(D(p.i).bullets).length === 1) && (!startsWithVerb(p.t) || (!hasHow(p.t) && !hasNumber(p.t))));
  rule("form", points.length > 0 && weak.length > points.length / 4 && { say: weak.some((p) => !startsWithVerb(p.t)) ? `${many(weak.length, "point doesn’t", "points don’t")} start with what you did, or say how.` : `${many(weak.length, "point doesn’t", "points don’t")} say how you did it.`, refs: weak.slice(0, 4).map((p) => p.r) });
  const certs = secs.filter((s) => s.kind === "certification").flatMap((s) => itemsOf(s).map((i) => ({ i, r: ref(s, i, "name") }))), basic = certs.filter((x) => isBasicCert(str(D(x.i).name)));
  rule("basic-certs", basic.length > 0 && { say: `${many(basic.length, "certificate is", "certificates are")} for beginners.`, refs: basic.map((x) => x.r) });
  rule("many-certs", certs.length > 5 && { say: `There are ${certs.length} certificates.`, refs: certs.slice(3).map((x) => x.r) });
  const un = unshownSkills(c), all = secs.filter((s) => s.kind === "skill").reduce((n, s) => n + itemsOf(s).length, 0);
  rule("unshown-skills", all >= 4 && un.length > all / 2 && { say: `${un.length} of ${all} skills appear in none of the work above.`, refs: un.slice(0, 8).map((u) => ({ k: "item", sid: u.sid, iid: u.item.id, kind: "skill", f: "name" })) });
  const me = points.filter((p) => /\b(I|I['’]\w+|my|me|mine)\b/.test(p.t.replace(/\bI\/O\b/g, "")));
  rule("me", me.length > 0 && { say: `${many(me.length, "point says", "points say")} “I” or “my”.`, refs: me.map((p) => p.r) });

  // the jobs
  const end = (i: ResumeItem) => { const e = normDate(str(D(i).end)); return !e || e === "present" ? "9999-99" : e; }, start = (i: ResumeItem) => normDate(str(D(i).start)) || "";
  const wrong = jobs.find(({ i }, n) => n > 0 && (end(i) > end(jobs[n - 1].i) || (end(i) === end(jobs[n - 1].i) && start(i) > start(jobs[n - 1].i))));
  rule("newest", !!wrong && { say: `${str(D(wrong.i).org) || "A newer job"} should come before the job above it.`, refs: [ref(wrong.s, wrong.i, "dates")] });
  const undated = jobs.filter(({ i }) => !str(D(i).start) || !str(D(i).end));
  rule("dates", undated.length > 0 && { say: `${many(undated.length, "job is", "jobs are")} missing a date.`, refs: undated.map(({ s, i }) => ref(s, i, str(D(i).start) || str(D(i).end) ? "dates" : "role")), ask: { kind: "dates" } });
  const untyped = jobs.filter(({ i }) => !str(D(i).type) && !/\b(intern|internship|contract|contractor|freelance|part-?time|trainee|apprentice)\b/i.test(str(D(i).role)));
  rule("type", untyped.length > 0 && { say: untyped.length === 1 ? `Were you full-time at ${str(D(untyped[0].i).org) || "this job"}?` : `${untyped.length} jobs don’t say how you were employed.`, refs: untyped.map(({ s, i }) => ref(s, i, "role")), ask: { kind: "type" } });
  const unnamed = jobs.filter(({ i }) => !str(D(i).org) || !str(D(i).role));
  rule("names", unnamed.length > 0 && { say: `${many(unnamed.length, "job is", "jobs are")} missing the company or the title.`, refs: unnamed.map(({ s, i }) => ref(s, i, str(D(i).role) ? "role" : "org")) });

  // the order, and what gets it read
  const want = orderFor(aim.years), have = secs.map((s) => s.kind as string), sorted = [...have].sort((a, b) => want.indexOf(a) - want.indexOf(b)), off = have.findIndex((k, n) => k !== sorted[n]);
  rule("sections", off >= 0 && { say: `${secs.find((s) => s.kind === sorted[off])!.title} should come before ${secs[off].title}.`, refs: [{ k: "section", sid: secs[off].id }] });
  const h = c.header, missing = !str(h.email) ? "email" : !str(h.phone) ? "phone" : null;
  rule("contact", missing && { say: missing === "email" ? "There is no email address." : "There is no phone number.", refs: [{ k: "header", f: "name" }], ask: { kind: missing } });
  rule("linkedin", !h.links.some((l) => /linkedin\.com/i.test(l.url)) && { say: "There is no link to your LinkedIn.", refs: [{ k: "header", f: "name" }], ask: { kind: "linkedin" } });
  const passed: Score["passed"] = [];
  for (const a of look.ats) { const pts = ATS_POINTS[a.id]; if (pts === undefined) continue; if (a.ok) passed.push({ id: `ats-${a.id}`, group: "ats", title: a.title }); else findings.push({ id: `ats-${a.id}`, group: "ats", points: pts, title: a.title, why: a.detail, say: a.detail, refs: [] }); }

  for (const id of ran) if (!findings.some((f) => f.id === id)) passed.push({ id, group: RULES[id as keyof typeof RULES].group, title: RULES[id as keyof typeof RULES].title });
  const score = Math.max(0, 100 - findings.reduce((n, f) => n + f.points, 0));
  // what only the person can add first, then what costs the most
  findings.sort((a, b) => Number(!!b.ask) - Number(!!a.ask) || b.points - a.points || a.id.localeCompare(b.id));
  return { score, band: bandOf(score), findings, passed };
}
/** what is left once the things only the person knows are set aside: these a finished resume must not have */
export const ours = (s: Score) => s.findings.filter((f) => !f.ask);
