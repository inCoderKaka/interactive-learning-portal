// LinkedIn data export (req5 C4): LinkedIn → Settings → Data privacy → "Get a copy of your data" gives a ZIP of CSV files.
// Read entirely in the browser: a tiny ZIP reader (the built-in DecompressionStream does the inflating, so no library),
// a CSV parser, and a mapping from LinkedIn's files to facts. Column names vary between export versions, so every
// column is looked up by several names. Pure module (no aliases) so `node --test` can run it.

import type { Candidate } from "../types.ts";

// ---------- ZIP ----------

export interface ZipEntry { name: string; read: () => Promise<Uint8Array> }

export function listZip(buf: ArrayBuffer): ZipEntry[] {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("This doesn't look like a ZIP file. Upload the ZIP LinkedIn emailed you, unopened.");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;
    out.push({
      name,
      read: async () => {
        const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
        const data = u8.subarray(start, start + csize);
        if (method === 0) return data;
        if (method !== 8) throw new Error(`Unsupported compression in ${name}.`);
        const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return new Uint8Array(await new Response(ds).arrayBuffer());
      },
    });
  }
  return out;
}

// ---------- CSV ----------

/** RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes. Returns rows of objects keyed by header. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);
  // LinkedIn puts a "Notes:" preamble (one-cell rows) above the header in some files: skip it
  let h = 0;
  if (/^notes:?$/i.test(rows[0]?.[0]?.trim() ?? "")) while (h < rows.length && rows[h].length === 1 && (h === 0 || rows[h][0].length > 40 || /^notes/i.test(rows[h][0]))) h++;
  if (h >= rows.length) return [];
  const head = rows[h].map((x) => x.trim().toLowerCase());
  return rows.slice(h + 1).map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const col = (r: Record<string, string>, ...names: string[]) => { for (const n of names) { const v = r[n.toLowerCase()]; if (v) return v; } return ""; };
const lines = (s: string) => s.split(/\n|\s[•·▪●]\s+/).map((x) => x.replace(/^\s*[-*–•·▪●]\s*/, "").trim()).filter((x) => x.length > 2);

// ---------- mapping ----------

export interface LinkedInResult { candidates: Candidate[]; files: string[]; skipped: string[] }

/** Files we read, matched by name anywhere in the archive (exports sometimes nest them in a folder). */
const FILES = ["profile.csv", "positions.csv", "education.csv", "skills.csv", "projects.csv", "certifications.csv", "email addresses.csv", "phonenumbers.csv", "honors.csv", "profile summary.csv", "languages.csv", "publications.csv"];

export function mapLinkedIn(csv: Record<string, Record<string, string>[]>): Candidate[] {
  const out: Candidate[] = [];
  const add = <S extends Candidate["section"]>(section: S, data: Candidate<S>["data"]) => out.push({ section, data } as Candidate);
  const field = (section: "basics", f: string, value: string) => { if (value.trim()) add(section, { field: f, value: value.trim() }); };

  for (const r of csv["profile.csv"] ?? []) {
    field("basics", "name", [col(r, "First Name"), col(r, "Last Name")].filter(Boolean).join(" "));
    field("basics", "headline", col(r, "Headline"));
    field("basics", "summary", col(r, "Summary"));
    field("basics", "location", col(r, "Geo Location", "Location"));
    for (const w of col(r, "Websites").split(/[,\s]+/).filter((x) => /\.|:\/\//.test(x))) { const url = w.replace(/^\[?[A-Z]+:/i, ""); if (/^https?:|\./.test(url)) add("link", { label: "", url }); }
  }
  for (const r of csv["profile summary.csv"] ?? []) field("basics", "summary", col(r, "Profile Summary", "Summary"));
  const email = (csv["email addresses.csv"] ?? []).find((r) => /yes/i.test(col(r, "Primary"))) ?? csv["email addresses.csv"]?.[0];
  if (email) field("basics", "email", col(email, "Email Address", "Email"));
  const phone = csv["phonenumbers.csv"]?.[0];
  if (phone) field("basics", "phone", col(phone, "Number", "Phone Number"));

  for (const r of csv["positions.csv"] ?? []) {
    const org = col(r, "Company Name", "Company"), role = col(r, "Title");
    if (!org && !role) continue;
    add("experience", { org, role, start: col(r, "Started On", "Start Date"), end: col(r, "Finished On", "End Date") || "Present", location: col(r, "Location") || undefined, bullets: lines(col(r, "Description")), tech: [] });
  }
  for (const r of csv["education.csv"] ?? []) {
    const school = col(r, "School Name", "School");
    if (!school) continue;
    add("education", { school, degree: col(r, "Degree Name", "Degree"), field: col(r, "Field Of Study", "Notes") || undefined, start: col(r, "Start Date", "Started On"), end: col(r, "End Date", "Finished On"), grade: col(r, "Grade") || undefined });
  }
  for (const r of csv["skills.csv"] ?? []) { const name = col(r, "Name", "Skill"); if (name) add("skill", { name }); }
  for (const r of csv["projects.csv"] ?? []) {
    const name = col(r, "Title", "Name");
    if (!name) continue;
    add("project", { name, description: col(r, "Description"), url: col(r, "Url", "URL") || undefined, tech: [], bullets: [], start: col(r, "Started On") || undefined, end: col(r, "Finished On") || undefined });
  }
  for (const r of csv["certifications.csv"] ?? []) {
    const name = col(r, "Name");
    if (!name) continue;
    add("certification", { name, issuer: col(r, "Authority") || undefined, date: col(r, "Started On") || undefined, url: col(r, "Url") || undefined });
  }
  for (const r of csv["honors.csv"] ?? []) { const t = [col(r, "Title"), col(r, "Description")].filter(Boolean).join(": "); if (t) add("achievement", { text: t }); }
  for (const r of csv["languages.csv"] ?? []) { const name = col(r, "Name"); if (name) add("language", { name, level: col(r, "Proficiency") || undefined }); }
  for (const r of csv["publications.csv"] ?? []) {
    const title = col(r, "Name", "Title");
    if (title) add("publication", { title, venue: col(r, "Publisher") || undefined, date: col(r, "Published On") || undefined, url: col(r, "Url", "URL") || undefined, description: col(r, "Description") || undefined });
  }
  return out;
}

export async function readLinkedInZip(buf: ArrayBuffer): Promise<LinkedInResult> {
  const entries = listZip(buf);
  const csv: Record<string, Record<string, string>[]> = {};
  const files: string[] = [], skipped: string[] = [];
  for (const e of entries) {
    const base = e.name.split("/").pop()!.toLowerCase();
    if (!FILES.includes(base)) { if (base.endsWith(".csv")) skipped.push(e.name); continue; }
    csv[base] = parseCsv(new TextDecoder().decode(await e.read()));
    files.push(e.name);
  }
  if (!files.length) throw new Error("No LinkedIn profile files found in this ZIP. Make sure it's the data export from LinkedIn (Settings → Data privacy → Get a copy of your data).");
  return { candidates: mapLinkedIn(csv), files, skipped };
}
