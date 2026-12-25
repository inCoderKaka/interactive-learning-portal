"use client";
// How buttons, cards and fields are made: the finishes in app/controls.css, small enough to choose from.
import { Search } from "lucide-react";
import { cn } from "@/components/ui";

/** a finish in one look: the real controls, wearing it */
export function FinishPicture({ id, big }: { id: string; big?: boolean }) {
  return (
    <span data-finish={id} inert aria-hidden className={cn("block overflow-hidden rounded-[11px] bg-bg", big ? "h-[92px] w-56 p-2.5" : "h-[72px] w-full p-2")}>
      <span className={cn("card grid h-full content-between", big ? "!rounded-[14px] p-2.5" : "!rounded-[12px] p-2")}>
        <span className="flex items-center gap-1.5"><span className="btn-main grid h-[22px] flex-1 place-items-center text-[10.5px] font-semibold leading-none">Start</span><span className="btn-soft h-[22px] w-7" /><span role="switch" aria-checked="true" className="switch !h-[18px] !w-[30px] origin-right"><i className="!left-auto !right-[2px] !top-[2px] !h-3 !w-3" /></span></span>
        <span className="field flex h-[20px] items-center px-1.5"><Search size={10} className="text-faint" /></span>
      </span>
    </span>
  );
}
