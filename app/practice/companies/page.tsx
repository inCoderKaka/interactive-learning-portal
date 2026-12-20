"use client";
// One row per company: how it interviews, what it asks, and a mock in its style.
import Link from "next/link";
import { useMemo, useState } from "react";
import { Mic, Search, Settings2 } from "lucide-react";
import { COMPANY_LIST } from "@/content/companies/registry";
import { useLc } from "@/lib/companies";
import { focusCos, useFocus } from "@/lib/focus";
import { PageHead, btnClass } from "@/components/ui";

export default function Companies() {
  const focus = useFocus(), lc = useLc(), [q, setQ] = useState(""), list = useMemo(() => COMPANY_LIST.filter((c) => (!focus || focusCos([c.id], focus).length) && c.name.toLowerCase().includes(q.trim().toLowerCase())), [focus, q]); void lc;
  return (
    <div>
      <PageHead tall={40} title="By company" sub="How each one interviews, the questions people report, and a mock interview in its style." right={<Link href="/learn/settings#companies" className={btnClass()}><Settings2 size={16} />{focus ? `${list.length} in your focus` : "Choose your companies"}</Link>} />
      <section className="card p-5 sm:p-6">
        <label className="mb-2 flex h-10 max-w-[320px] items-center gap-2 rounded-xl border border-line bg-panel2 px-3"><Search size={15} className="text-mute" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a company" aria-label="Find a company" className="w-full bg-transparent outline-none placeholder:text-faint" /></label>
        <ul className="grid gap-x-10 lg:grid-cols-2">{list.map((c) => (
          <li key={c.id} className="flex items-center gap-3 border-t border-line py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-text/7 text-[16px] font-semibold">{c.name[0]}</span>
            <span className="min-w-0 flex-1"><Link href={`/learn/${c.qpage}`} className="block truncate text-[16px] font-semibold hover:text-accent">{c.name}</Link><span className="flex gap-3 text-[14px] text-mute"><Link href={`/learn/${c.qpage}`} className="hover:text-text">Questions</Link><Link href={`/learn/${c.guide}`} className="hover:text-text">How it interviews</Link>{c.xpage && <Link href={`/learn/${c.xpage}`} className="hover:text-text">Experiences</Link>}</span></span>
            <Link href={`/mock?company=${c.id}&kind=coding`} className={btnClass("soft", "sm")}><Mic size={15} />Mock</Link>
          </li>))}</ul>
        {!list.length && <p className="py-8 text-center text-mute">No company has that name here.</p>}
      </section>
    </div>
  );
}
