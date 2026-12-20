// Mock interviews have two starting points under one tab: set up any round, or take a question from the course.
import Link from "next/link";
import { cn } from "@/components/ui";

const WAYS = [["/mock", "Set up a round"], ["/interviews", "Questions from the course"]] as const;
export function MockWays({ at }: { at: "/mock" | "/interviews" }) {
  return (
    <nav aria-label="Ways to start a mock interview" className="glass flex gap-1 rounded-2xl p-1">
      {WAYS.map(([href, label]) => <Link key={href} href={href} aria-current={at === href ? "page" : undefined} className={cn("whitespace-nowrap rounded-xl px-3.5 py-2 text-[14px] font-medium transition-colors", at === href ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{label}</Link>)}
    </nav>
  );
}
