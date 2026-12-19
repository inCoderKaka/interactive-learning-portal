// Many resumes are typed without heading styles: section names and job titles are just bold lines, bullets are typed "•"
// characters. Long documents are read in parts that carry their heading trail, so without headings a part that starts
// in the middle of a job cannot know whose bullets it holds. This puts the headings and lists back.
// Pure module (no aliases) so `node --test` can run it.

import { sectionOf } from "./extract.ts";

const HEADING = /^#{1,6}\s/;
const BOLD_LINE = /^(?:\*\*|__)([^*_]+)(?:\*\*|__):?$/;
const TYPED = /^\s*(\*\*|__)?\s*([•●▪◦■○‣⁃])\s*(\S.*)$/;
const YEAR = /\b(?:19|20)\d{2}\b/;

/** Markdown with at least two real headings is returned as it is. */
export function restoreStructure(md: string): string {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  if (lines.filter((l) => HEADING.test(l)).length >= 2) return md;
  const glyphs: string[] = []; // "•" then "◦": the first kind seen is the outer level
  const next = (i: number) => { for (let j = i + 1; j < lines.length; j++) if (lines[j].trim()) return lines[j].trim(); return ""; };
  let inSections = false;
  const out = lines.map((l, i) => {
    const b = l.match(TYPED);
    if (b) {
      if (!glyphs.includes(b[2])) glyphs.push(b[2]);
      return `${"  ".repeat(glyphs.indexOf(b[2]))}- ${b[1] ?? ""}${b[3]}`;
    }
    const t = l.trim();
    if (!t || t.startsWith("|") || /^[-+*]\s/.test(t)) return l;
    if (sectionOf(t)) { inSections = true; return `## ${t.replace(BOLD_LINE, "$1")}`; }
    const bold = t.match(BOLD_LINE)?.[1].trim();
    if (!inSections || !bold || bold.length > 90 || /[.;,]$/.test(bold)) return l;
    // an entry ("Acme Corp · Pune") has its dates on the line or just below; anything else is a sub-heading or label
    const below = next(i);
    const dated = YEAR.test(bold) || (YEAR.test(below) && below.length < 300 && !TYPED.test(below) && !/^[-+*]\s/.test(below));
    return `${dated ? "###" : "####"} ${bold}`;
  });
  return inSections ? out.join("\n") : md;
}
