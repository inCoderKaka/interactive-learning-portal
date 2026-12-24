"use client";
// One kind of preview in small, for the admin page and the studio's list. The projects in it are made up.
import type { CSSProperties } from "react";
import "../portfolio.css";
import { LEDGER, NOTES, TOLLBOOTH, UPI } from "@/lib/portfolio/shows/sample";
import type { Show } from "@/lib/portfolio/shows/model";
import { Mini } from "./Strip";

const screen = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="#f4f5f8"/><rect width="66" height="200" fill="#dfe3ee"/><g fill="#a9b2c8"><rect x="12" y="18" width="40" height="7" rx="3"/><rect x="12" y="38" width="32" height="5" rx="2"/><rect x="12" y="52" width="36" height="5" rx="2"/><rect x="12" y="66" width="28" height="5" rx="2"/></g><rect x="84" y="18" width="96" height="10" rx="4" fill="#3b4257"/><g fill="#fff"><rect x="84" y="44" width="68" height="46" rx="6"/><rect x="162" y="44" width="68" height="46" rx="6"/><rect x="240" y="44" width="62" height="46" rx="6"/><rect x="84" y="102" width="218" height="80" rx="6"/></g><path d="M98 164l34-22 32 10 38-32 34 14 48-26" fill="none" stroke="#3d63dd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}`;
const ALL: Show[] = [...TOLLBOOTH, ...UPI, ...LEDGER, ...NOTES,
  { id: "x1", kind: "screens", shots: [{ src: screen, frame: "browser" }, { src: screen, frame: "browser" }] },
  { id: "x2", kind: "ai", pages: [{ id: "p", title: "Flow", level: "ai", md: "```mermaid\nflowchart LR\n  Q[Question] --> R[Search]\n  R --> D[(Documents)]\n  R --> M[Model]\n  M --> C{{Checked}}\n  C -- no --> R\n  C -- yes --> A[Answer]\n```" }] },
  { id: "x3", kind: "video", url: "https://example.com/demo", poster: screen }];
export function ShowSample({ kind, dark, className = "w-36" }: { kind: string; dark: boolean; className?: string }) {
  const s = ALL.find((x) => x.kind === kind); return <div inert aria-hidden className={`pf pf-embedded shrink-0 ${className}`} data-mode={dark ? "dark" : "light"} data-type="default" style={{ "--accent": "#3d63dd", minHeight: 0, background: "none" } as CSSProperties}><span className="pv-pic">{s && <Mini s={s} />}</span></div>;
}
