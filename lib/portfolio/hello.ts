// What the drawn owner says in the Meet me design. Every line is put together from the portfolio itself, never made up.
import type { PItem, PortfolioContent, PSection } from "./model.ts";

const on = <T extends { hidden?: boolean }>(xs: T[]) => xs.filter((x) => !x.hidden), all = (s: PSection): PItem[] => [...on(s.items), ...on(s.subsections).flatMap(all)];
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`), NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], num = (n: number) => NUM[n] ?? String(n);
export const firstName = (c: PortfolioContent) => c.name.trim().split(/\s+/)[0] || "me";

/** "Senior engineer" → "I’m a senior engineer."; words in capitals (SRE, iOS) stay as they are */
const job = (h: string) => { if (!h) return ""; const t = /^[A-Z][a-z]/.test(h) ? h[0].toLowerCase() + h.slice(1) : h; return `I’m ${/^[aeiou]/i.test(t) ? "an" : "a"} ${t}.`; };

export function hello(c: PortfolioContent): string { return c.theme.hello?.trim() || [/^(your name)?$/i.test(c.name.trim()) ? "Hello!" : `Hello! I’m ${firstName(c)}.`, c.pitch.trim() || job(c.headline.trim()), "Scroll down and I’ll show you around."].filter(Boolean).join(" "); }

export function lineFor(s: PSection): string {
  const items = all(s), names = items.map((x) => x.title.trim()).filter(Boolean);
  switch (s.kind) {
    case "about": return "First, a little about me.";
    case "experience": { const places = [...new Set(items.map((x) => x.subtitle?.trim()).filter((x): x is string => !!x))], now = items.find((x) => x.end === "present")?.subtitle?.trim(); return now ? `Right now I’m at ${now}.${places.length > 1 ? ` Before that: ${list(places.filter((p) => p !== now).slice(0, 3))}.` : ""}` : places.length ? `I’ve worked at ${list(places.slice(0, 3))}${places.length > 3 ? ", and more" : ""}.` : "This is the work I’ve done."; }
    case "projects": return names.length > 1 ? `Here are ${num(names.length)} things I’ve made. Start with ${names[0]}.` : names.length ? `This is something I made: ${names[0]}.` : "Here is what I’ve made.";
    case "skills": { const rank = { expert: 3, advanced: 2, intermediate: 1, beginner: 0 }, best = items.filter((x) => x.level === "expert" || x.level === "advanced").sort((a, b) => rank[b.level!] - rank[a.level!]).slice(0, 3).map((x) => x.title); return best.length ? `I’m strongest in ${list(best)}.` : names.length ? `I work with ${list(names.slice(0, 3))}${names.length > 3 ? ", and more" : ""}.` : "These are the tools I use."; }
    case "education": { const at = items.find((x) => x.subtitle)?.subtitle; return at ? `I studied at ${at}.` : "This is where I studied."; }
    case "certifications": return names.length === 1 ? "I passed this one." : `I passed ${names.length ? num(names.length) : ""} of these.`.replace("  ", " ");
    case "achievements": return names.length ? `The ones I’m proudest of. Start with this: ${names[0]}.` : "What I’m proudest of.";
    case "publications": return names.length > 1 ? `I’ve written ${num(names.length)} papers. Here they are.` : "I wrote this one.";
    case "links": return "You can find me here, too.";
    default: return `And then there’s this: ${s.title.trim() || "more"}.`;
  }
}
