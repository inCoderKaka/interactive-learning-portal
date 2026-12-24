"use client";
// Pieces the parts of the landing page share.
import type { ReactNode } from "react";
import { cn } from "@/components/ui";

/** one stop on the way: its words on the left, the mountain in view beside them. data-sky keeps the flags off the words */
export function Stop({ id, title, sub, children, wide }: { id: string; title: ReactNode; sub?: ReactNode; children?: ReactNode; wide?: ReactNode }) {
  return (
    <section id={id} data-stop-id={id} aria-labelledby={`${id}-h`} className="wl-sec">
      <div className="wl-in">
        <div className="wl-col">
          <div data-sky><h2 id={`${id}-h`} className="wl-h">{title}</h2>{sub && <p className="wl-p">{sub}</p>}</div>
          {children && <div data-sky className="mt-7">{children}</div>}
        </div>
        {wide && <div data-sky className="mt-8">{wide}</div>}
      </div>
    </section>
  );
}

/** what lies under a chosen row. Closed ones stay in the page, out of reach of the keyboard and of screen readers */
export const More = ({ open, children }: { open: boolean; children: ReactNode }) => <div className={cn("wl-more", open && "is-open")}><div>{children}</div></div>;
