// Compare two versions of a resume in plain words: flatten each to readable lines, then a line diff (longest common
// subsequence). Pure module so `node --test` can run it.

import { templateData, type ResumeContent } from "./model.ts";

export function resumeLines(c: ResumeContent): string[] {
  const d = templateData(c);
  const out = [`${d.name}${d.headline ? ` — ${d.headline}` : ""}`, d.contacts.map((x) => x.text).join(" · ")];
  for (const s of d.sections) {
    out.push(`## ${s.title}`);
    if (s.groups) for (const g of s.groups) out.push(`${g.name ? `${g.name}: ` : ""}${g.skills.join(", ")}`);
    else for (const it of s.items ?? []) {
      const head = [it.title, it.org].filter(Boolean).join(" · ") || String(it.text ?? "");
      out.push(it.dates ? `${head} (${it.dates})` : head);
      for (const b of (it.bullets as string[] | undefined) ?? []) out.push(`  • ${b}`);
      if ((it.tags as string[] | undefined)?.length) out.push(`  [${(it.tags as string[]).join(", ")}]`);
    }
  }
  return out;
}

export type DiffLine = { t: " " | "+" | "-"; s: string };

export function diffLines(a: string[], b: string[]): DiffLine[] {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ t: " ", s: a[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: "-", s: a[i++] });
    else out.push({ t: "+", s: b[j++] });
  }
  while (i < n) out.push({ t: "-", s: a[i++] });
  while (j < m) out.push({ t: "+", s: b[j++] });
  return out;
}
