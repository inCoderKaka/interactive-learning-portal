"use client";
// Referrals (req8 feature 7): on a job, the people you know at that company and the state of your ask, with a short
// ask to copy (a template, or your AI with a key). A People drawer lists everyone by company, with add, edit, delete,
// and an import that lets you tick people from your own LinkedIn data export. Ascent never sends anything.

import { ask } from "@/lib/ask";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles, Trash2, Upload, UserPlus, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { draftReferralAsk } from "@/lib/career/ai";
import { addContact, deleteContact, saveContact, useContacts } from "@/lib/career/contactsStore";
import { askTemplate, connectionsFromZip, contactsAt, REF_LABEL, RELATION_LABEL, type Connection, type Contact, type RefStatus, type Relation } from "@/lib/career/referrals";
import { saveJob, useApplications, type Application } from "@/lib/career/apply/store";
import { normCompany } from "@/lib/career/apply/posting";
import { dayOf } from "@/lib/career/apply/states";
import { toast } from "@/lib/toast";
import { useFacts } from "@/lib/career/store";
import { titleOf } from "@/lib/career/forms";
import type { FieldData } from "@/lib/career/types";
import { careerConfig } from "@/lib/career/config";
import { COMPANIES } from "@/content/career/sources";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { CopyButton } from "../Copy";

export function useContactList(): Contact[] {
  const rows = useContacts((s) => s.rows);
  useEffect(() => { useContacts.getState().init(); }, []);
  return useMemo(() => Object.values(rows).filter((c) => !c.deleted).sort((a, b) => a.company.localeCompare(b.company) || a.name.localeCompare(b.name)), [rows]);
}

const REL: Relation[] = ["colleague", "alumni", "friend", "recruiter", "other"];

function QuickContact({ company, onAdded }: { company?: string; onAdded?: (c: Contact) => void }) {
  const [name, setName] = useState(""), [co, setCo] = useState(company ?? ""), [relation, setRelation] = useState<Relation>("colleague"), [handle, setHandle] = useState("");
  return (
    <form className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || !co.trim()) return; const c = addContact({ name: name.trim(), company: co.trim(), relation, handle: handle.trim() || undefined, channel: /linkedin\.com/.test(handle) ? "linkedin" : /@/.test(handle) ? "email" : undefined }); setName(""); setHandle(""); onAdded?.(c); }}>
      <input aria-label="Name" className={inputClass} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      {company ? <input aria-label="LinkedIn or email (optional)" className={inputClass} placeholder="LinkedIn or email (optional)" value={handle} onChange={(e) => setHandle(e.target.value)} /> : <input aria-label="Company" className={inputClass} placeholder="Company" value={co} onChange={(e) => setCo(e.target.value)} />}
      <select aria-label="How you know them" className={inputClass} value={relation} onChange={(e) => setRelation(e.target.value as Relation)}>{REL.map((r) => <option key={r} value={r}>{RELATION_LABEL[r]}</option>)}</select>
      <Button type="submit" size="sm" disabled={!name.trim() || !co.trim()}><UserPlus size={13} />Add</Button>
    </form>
  );
}

/** On the job page: who can refer you here, and your ask. */
export function ReferralCard({ j }: { j: Application }) {
  const contacts = useContactList();
  const here = useMemo(() => contactsAt(j.company, contacts), [j.company, contacts]);
  const ref = j.referral;
  const who = ref ? contacts.find((c) => c.id === ref.contactId) : undefined;
  const [adding, setAdding] = useState(false);
  if (!j.company.trim()) return null;
  return (
    <section className="card grid gap-2 p-4" aria-label="Referral">
      <div className="flex items-center gap-2"><h3 className="font-medium">Referral</h3><button onClick={openPeople} className="ml-auto inline-flex items-center gap-1 text-[12px] text-mute hover:text-text"><Users size={12} />People</button></div>
      {who && ref ? (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[13px]"><b>{who.name}</b><span className="text-[12px] text-mute">{RELATION_LABEL[who.relation]}</span>{ref.askedOn && <span className="text-[12px] text-faint">asked {ref.askedOn}</span>}</div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Referral status">
            {(Object.keys(REF_LABEL) as RefStatus[]).map((s) => <button key={s} role="radio" aria-checked={ref.status === s} onClick={() => saveJob({ ...j, referral: { ...ref, status: s, askedOn: s === "asked" ? ref.askedOn ?? dayOf(Date.now()) : ref.askedOn } })} className={cn("chip px-2 py-0.5 text-[12px]", ref.status === s ? "is-on text-text" : "text-mute hover:text-text")}>{REF_LABEL[s]}</button>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => openAsk(j, who)}>Draft the ask</Button>
            <Button size="sm" variant="ghost" onClick={() => saveJob({ ...j, referral: undefined })}>Ask someone else</Button>
          </div>
        </div>
      ) : here.length ? (
        <div className="grid gap-1.5">
          <p className="text-[12.5px] text-mute">Referred applications get answered far more often. Ask first, then apply.</p>
          <ul className="grid gap-1">{here.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-2 text-[13px]"><b className="font-medium">{c.name}</b><span className="text-[12px] text-mute">{RELATION_LABEL[c.relation]}{c.role ? ` · ${c.role}` : ""}</span><Button size="sm" className="ml-auto" onClick={() => { saveJob({ ...j, referral: { contactId: c.id, status: "to_ask" } }); openAsk(j, c); }}>Ask {c.name.split(" ")[0]}</Button></li>)}</ul>
        </div>
      ) : (
        <div className="grid gap-2">
          <p className="text-[12.5px] text-mute">Know anyone at {j.company}? A referral usually gets you a reply far more often than applying cold.</p>
          {adding ? <QuickContact company={j.company} onAdded={() => setAdding(false)} /> : <div><Button size="sm" variant="ghost" onClick={() => setAdding(true)}><UserPlus size={13} />Add someone at {j.company}</Button></div>}
        </div>
      )}
    </section>
  );
}

export const openAsk = (j: Application, c: Contact) => openDrawer(`Ask ${c.name.split(" ")[0]} for a referral`, <AskPanel jobId={j.id} contactId={c.id} />);

function AskPanel({ jobId, contactId }: { jobId: string; contactId: string }) {
  const j = useApplications((s) => s.rows[jobId]);
  const c = useContacts((s) => s.rows[contactId]);
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const me = (Object.values(facts).find((f) => f.status === "active" && f.section === "basics" && (f.data as FieldData).field === "name")?.data as FieldData | undefined)?.value || settings.name || "";
  const proof = useMemo(() => Object.values(facts).filter((f) => f.status === "active" && (f.section === "experience" || f.section === "project")).slice(0, 3).map((f) => titleOf(f.section, f.data)), [facts]);
  const [text, setText] = useState(() => (j && c ? askTemplate({ name: c.name, company: j.company, role: j.role, link: j.link, me, facts: proof, relation: c.relation }) : ""));
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  if (!j || !c) return null;
  const ai = async () => {
    setBusy(true); setErr("");
    try { setText(await draftReferralAsk(settings, { name: c.name, relation: RELATION_LABEL[c.relation], company: j.company, role: j.role, link: j.link, facts: proof, fit: j.fit ? `${j.fit.pct}% keyword match` : undefined, me })); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">To {c.name}{c.handle ? <> · <a href={c.handle.startsWith("http") ? c.handle : `mailto:${c.handle}`} target="_blank" rel="noreferrer" className="text-accent hover:underline">{c.channel === "linkedin" ? "LinkedIn" : c.handle}</a></> : ""}. Edit it to sound like you, copy it, and send it yourself.</p>
      <textarea rows={12} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your message" />
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={text} />
        {aiReady(settings) && <Button size="sm" variant="ghost" disabled={busy} onClick={ai}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Write it with AI</Button>}
        <Button size="sm" variant="primary" className="ml-auto" onClick={() => { saveJob({ ...j, referral: { contactId: c.id, status: "asked", askedOn: dayOf(Date.now()) } }); saveContact({ ...c, lastContact: dayOf(Date.now()) }); toast(`Marked as asked. If ${c.name.split(" ")[0]} hasn't replied in a week, a nudge shows in Due now.`); }}>I sent it</Button>
      </div>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[12px] text-bad">{err}</p>}
    </div>
  );
}

export const openPeople = () => openDrawer("People who could refer you", <PeoplePanel />, true);

function PeoplePanel() {
  const contacts = useContactList();
  const jobs = useApplications((s) => s.rows);
  const [importing, setImporting] = useState<Connection[] | null>(null);
  const asks = (id: string) => Object.values(jobs).filter((a) => !a.deleted && a.referral?.contactId === id);
  const groups = useMemo(() => { const m = new Map<string, Contact[]>(); for (const c of contacts) { const k = c.company.trim(); m.set(k, [...(m.get(k) ?? []), c]); } return [...m]; }, [contacts]);
  if (importing) return <ImportPeople list={importing} done={() => setImporting(null)} />;
  return (
    <div className="grid gap-4">
      <p className="text-[12.5px] text-mute">Only you can see these. Add people yourself, or tick them from your own LinkedIn data export. Ascent never contacts anyone: you copy the asks and send them.</p>
      <QuickContact />
      <label className="chip inline-flex w-fit cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[12.5px] text-mute hover:text-text">
        <Upload size={13} />Pick people from your LinkedIn export (ZIP)
        <input type="file" accept=".zip" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setImporting(await connectionsFromZip(await f.arrayBuffer())); } catch (err) { toast(err instanceof Error ? err.message : String(err)); } e.target.value = ""; }} />
      </label>
      {!groups.length ? <p className="text-[13px] text-faint">No one yet.</p> : (
        <ul className="grid gap-3">
          {groups.map(([co, list]) => (
            <li key={co} className="grid gap-1">
              <div className="eyebrow">{co}</div>
              {list.map((c) => {
                const a = asks(c.id);
                return (
                  <div key={c.id} className="plate flex flex-wrap items-center gap-2 px-3 py-2 text-[13px]">
                    <b className="font-medium">{c.name}</b><span className="text-[12px] text-mute">{RELATION_LABEL[c.relation]}{c.role ? ` · ${c.role}` : ""}</span>
                    {a.length > 0 && <span className="text-[12px] text-faint">{a.map((x) => `${x.role || x.company}: ${REF_LABEL[x.referral!.status].toLowerCase()}`).join(", ")}</span>}
                    {c.lastContact && <span className="text-[11.5px] text-faint">last contact {c.lastContact}</span>}
                    <button aria-label={`Delete ${c.name}`} title="Delete" onClick={async () => { if (await ask({ title: `Delete ${c.name}?`, body: "They’re removed from your jobs too.", yes: "Delete", danger: true })) await deleteContact(c.id); }} className="icn ml-auto p-1 text-faint hover:text-bad"><Trash2 size={13} /></button>
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Tick people from Connections.csv. Companies you follow or have jobs at come first; nothing is added unticked. */
function ImportPeople({ list, done }: { list: Connection[]; done: () => void }) {
  const jobs = useApplications((s) => s.rows);
  const existing = useContactList();
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [q, setQ] = useState("");
  const care = useMemo(() => new Set([...Object.values(jobs).filter((a) => !a.deleted).map((a) => normCompany(a.company)), ...careerConfig().find.follow.map((id) => normCompany(COMPANIES.find((c) => c.id === id)?.name ?? ""))].filter(Boolean)), [jobs]);
  const have = new Set(existing.map((c) => `${c.name.toLowerCase()}|${normCompany(c.company)}`));
  const rows = list.map((c, i) => ({ c, i, mine: care.has(normCompany(c.company)), dup: have.has(`${`${c.first} ${c.last}`.trim().toLowerCase()}|${normCompany(c.company)}`) }))
    .filter((r) => !r.dup && (!q || `${r.c.first} ${r.c.last} ${r.c.company}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(b.mine) - Number(a.mine) || a.c.company.localeCompare(b.c.company));
  const add = () => {
    for (const i of picked) { const c = list[i]; addContact({ name: `${c.first} ${c.last}`.trim(), company: c.company, role: c.position || undefined, relation: "other", channel: c.url ? "linkedin" : c.email ? "email" : undefined, handle: c.url || c.email || undefined }); }
    toast(`Added ${picked.size} ${picked.size === 1 ? "person" : "people"}`);
    done();
  };
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">{list.length} connections in your export. Tick the people you&apos;d ask; companies you follow or have jobs at are first. Nothing is added unless you tick it.</p>
      <input aria-label="Find a person or company" className={inputClass} placeholder="Find a person or company" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="grid max-h-[55vh] gap-0.5 overflow-y-auto">
        {rows.slice(0, 300).map(({ c, i, mine }) => (
          <li key={i}><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] hover:bg-text/[0.03]">
            <input type="checkbox" checked={picked.has(i)} onChange={(e) => { const n = new Set(picked); if (e.target.checked) n.add(i); else n.delete(i); setPicked(n); }} />
            <span className="min-w-0 flex-1 truncate"><b className="font-medium">{c.first} {c.last}</b> <span className="text-mute">· {c.position ? `${c.position}, ` : ""}{c.company}</span></span>
            {mine && <span className="text-[11px] text-accent">you&apos;re interested</span>}
          </label></li>
        ))}
        {!rows.length && <li className="px-2 py-3 text-[13px] text-faint">{q ? "No one matches that search." : "Everyone in this export is already in your list."}</li>}
      </ul>
      {rows.length > 300 && <p className="text-[12px] text-faint">Showing 300 of {rows.length}. Search for a name or company to find the others.</p>}
      <div className="flex gap-2"><Button variant="primary" disabled={!picked.size} onClick={add}>Add {picked.size || ""} {picked.size === 1 ? "person" : "people"}</Button><Button variant="ghost" onClick={done}>Cancel</Button></div>
    </div>
  );
}
