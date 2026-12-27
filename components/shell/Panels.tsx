"use client";
// What waits for you to call it: search, notes on the page, the chat, the reader, feedback. Later.tsx brings it.
import { Suspense } from "react";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { FeedbackOutbox, FeedbackSheet } from "@/components/feedback/FeedbackSheet";
import { LevelUp } from "@/components/Juice";
import { ImportPill } from "@/components/notes/ImportPill";
import { StickyLayer } from "@/components/notes/StickyLayer";
import { UsageTracker } from "@/components/profile/UsageTracker";
import { ReaderRoot } from "@/components/reader/Reader";
import { SelectionMenu } from "@/components/select/SelectionMenu";
import { Palette } from "./Palette";

export function Panels({ palette, setPalette }: { palette: boolean; setPalette: (b: boolean) => void }) {
  return <>
    <Palette open={palette} setOpen={setPalette} />
    <LevelUp /><StickyLayer /><SelectionMenu /><ChatPanel /><Suspense><ImportPill /></Suspense>
    <FeedbackSheet /><FeedbackOutbox /><UsageTracker /><ReaderRoot />
  </>;
}
