// Referrals and outreach (req8 feature 7): who can refer you at each company, and the state of each ask. Contacts are
// other people's data: typed by you, or ticked one by one from your own LinkedIn data export (Connections.csv). Nothing
// is scraped, nothing is sent: asks are drafts you copy. Pure module.

import { listZip, parseCsv } from "./import/linkedin.ts";
import { normCompany } from "./apply/posting.ts";

export type Relation = "colleague" | "alumni" | "recruiter" | "friend" | "other";
export interface Contact {
  id: string; name: string; company: string; role?: string;
  relation: Relation; channel?: "linkedin" | "email" | "phone" | "other"; handle?: string;
  lastContact?: string; notes?: string; updated: number; deleted?: number;
}
export const RELATION_LABEL: Record<Relation, string> = { colleague: "Worked together", alumni: "Same college", recruiter: "Recruiter", friend: "Friend", other: "Other" };

export type RefStatus = "to_ask" | "asked" | "referred" | "declined";
export const REF_LABEL: Record<RefStatus, string> = { to_ask: "To ask", asked: "Asked", referred: "Referred you", declined: "Couldn't refer" };

/** People at a company (loose names: "Google", "Google LLC", "google india" are one company). */
export function contactsAt<T extends Pick<Contact, "company" | "deleted">>(company: string, contacts: T[]): T[] {
  const co = normCompany(company);
  return co ? contacts.filter((c) => !c.deleted && normCompany(c.company) === co) : [];
}

export interface Connection { first: string; last: string; url: string; email: string; company: string; position: string; connectedOn: string }

/** LinkedIn's Connections.csv (with or without its "Notes:" preamble). */
export function parseConnections(text: string): Connection[] {
  const rows = parseCsv(text.replace(/^[\s\S]*?(?=^First Name,)/m, ""));
  return rows.map((r) => ({ first: r["first name"] ?? "", last: r["last name"] ?? "", url: r["url"] ?? "", email: r["email address"] ?? "", company: r["company"] ?? "", position: r["position"] ?? "", connectedOn: r["connected on"] ?? "" }))
    .filter((c) => (c.first || c.last) && c.company);
}

/** Connections.csv from the export ZIP, if it's there. */
export async function connectionsFromZip(buf: ArrayBuffer): Promise<Connection[]> {
  const e = listZip(buf).find((x) => x.name.split("/").pop()!.toLowerCase() === "connections.csv");
  if (!e) throw new Error("This export has no Connections.csv. In LinkedIn's data export, tick Connections (or ask for the full archive).");
  return parseConnections(new TextDecoder().decode(await e.read()));
}

/** A short referral ask without an AI key. Copy-only. */
export function askTemplate(o: { name: string; company: string; role: string; link?: string; me?: string; facts?: string[]; relation?: Relation }): string {
  const first = o.name.split(/\s+/)[0] || "there";
  const open = o.relation === "colleague" ? `Hope things are going well since we worked together.` : o.relation === "alumni" ? `Hope you're doing well. We're from the same college, so I thought I'd reach out.` : `Hope you're doing well.`;
  const proof = (o.facts ?? []).filter(Boolean).slice(0, 3);
  return [`Hi ${first},`, "", `${open} I'm applying for the ${o.role || "open"} role at ${o.company}${o.link ? ` (${o.link})` : ""} and would be grateful if you could refer me.`,
    ...(proof.length ? ["", "A quick summary of why I think I'm a good fit:", ...proof.map((p) => `- ${p}`)] : []),
    "", "I can send my resume and anything else that makes it easy. No worries at all if it's not possible.", "", "Thanks a lot,", o.me ?? ""].join("\n").trim();
}
