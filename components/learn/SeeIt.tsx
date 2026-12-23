"use client";
// Links to free sites where this page's idea can be seen moving. Says what you do there, because the names say little.
import { ExternalLink } from "lucide-react";
import { SEE_IT } from "@/content/see-it";

export function SeeIt({ id }: { id: string }) {
  const links = SEE_IT[id];
  if (!links) return null;
  return (
    <section data-read-block data-read-text={`You can also see this move on another site: ${links.map((l) => `${l[1]}, by ${l[2]}`).join(". Or: ")}.`} className="card p-5">
      <h2 className="display text-[17px] font-semibold">See it move</h2>
      <ul className="mt-1">{links.map(([url, does, by]) => (
        <li key={url} className="border-t border-line first:border-t-0"><a href={url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 py-2.5">
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium leading-snug group-hover:text-accent">{does}</span><span className="mt-0.5 block text-[13px] text-mute">{by}, free, opens in a new tab</span></span>
          <ExternalLink size={15} className="shrink-0 text-faint group-hover:text-accent" /></a></li>))}</ul>
    </section>
  );
}
