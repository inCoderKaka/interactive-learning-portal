"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, CloudOff, Inbox, Loader2, MessageSquarePlus, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { pageInfo } from "@/lib/notes/hierarchy";
import {
  COMPONENTS, FEATURES, KINDS, SEVERITIES, closeFeedback, componentFor, flushOutbox, openFeedback, sendFeedback, useFeedbackUi,
  type FeedbackKind, type Severity,
} from "@/lib/feedback";
import { cn } from "@/components/ui";

/** The small top-bar button that opens the feedback sheet. */
export function FeedbackButton() {
  return (
    <button onClick={() => openFeedback()} title="Report a problem or share an idea" aria-label="Send feedback"
      className="icon-b">
      <MessageSquarePlus size={17} />
    </button>
  );
}

/** Split one free-text box into a short summary (first line or sentence) and the full text as details. */
function split(text: string): { summary: string; details?: string } {
  const t = text.trim();
  const first = t.split(/\n/)[0];
  const sentence = first.match(/^(.{20,}?[.!?])\s/)?.[1] ?? first;
  const summary = sentence.length > 140 ? `${sentence.slice(0, 137).trimEnd()}…` : sentence;
  return { summary, details: t.length > summary.length ? t : undefined };
}

/**
 * Product feedback sheet: bug, content issue, idea or other. One text box is all that's required; the page, the
 * selected passage (when opened from the selected-text menu), the browser and the app build are attached for you.
 * "More" reveals where (component, feature), how bad (severity) and contact details.
 */
export function FeedbackSheet() {
  const { open, draft, key } = useFeedbackUi();
  const path = usePathname();
  const user = useStore((s) => s.user);
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [text, setText] = useState("");
  const [quote, setQuote] = useState<string | undefined>();
  const [more, setMore] = useState(false);
  const [component, setComponent] = useState("");
  const [feature, setFeature] = useState("");
  const [severity, setSeverity] = useState<Severity>("normal");
  const [email, setEmail] = useState("");
  const [contactOk, setContactOk] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "queued">("idle");
  const page = useRef(path);

  // a fresh draft each time the sheet is opened
  useEffect(() => {
    if (!open) return;
    page.current = path;
    setKind(draft.kind ?? (draft.selectedText ? "content" : "bug"));
    setText(draft.summary ?? "");
    setQuote(draft.selectedText);
    setComponent(draft.component ?? componentFor(path));
    setFeature(draft.feature ?? (draft.selectedText ? "Article text" : ""));
    setSeverity("normal");
    setContactOk(false);
    setMore(false);
    setState("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && state !== "sending") closeFeedback(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, state]);

  useEffect(() => {
    if (state !== "sent" && state !== "queued") return;
    const t = setTimeout(closeFeedback, state === "sent" ? 1800 : 3200);
    return () => clearTimeout(t);
  }, [state]);

  const send = async () => {
    if (!text.trim() || state === "sending") return;
    setState("sending");
    const { summary, details } = split(text);
    const r = await sendFeedback({
      kind, summary, details, severity: kind === "bug" ? severity : "normal", component, feature, page: page.current,
      selectedText: quote, sel: quote ? draft.sel : null, email: user ? undefined : email, contactOk,
    });
    setState(r);
  };

  const hint = KINDS.find((k) => k.id === kind)!.hint;
  const where = pageInfo(page.current).label;
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="fb" data-select-skip data-feedback-sheet role="dialog" aria-label="Send feedback"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.16 }}
          className="fixed inset-x-2 bottom-[72px] z-[85] max-h-[80dvh] overflow-y-auto rounded-2xl border border-line bg-panel/95 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]">
          {state === "sent" || state === "queued" ? (
            <div className="flex items-start gap-3 p-5">
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", state === "sent" ? "bg-ok/15 text-ok" : "bg-warn/15 text-warn")}>{state === "sent" ? <Check size={16} /> : <CloudOff size={15} />}</span>
              <div className="text-[13.5px]">
                <div className="font-semibold">{state === "sent" ? "Thanks — it's in." : "Saved on this device"}</div>
                <div className="mt-0.5 text-mute">{state === "sent" ? (user ? <>You can follow it on <Link href="/feedback" onClick={closeFeedback} className="text-accent hover:underline">your reports</Link>.</> : "We read every report.") : "It couldn't reach the server right now and will be sent automatically."}</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-2">
                <MessageSquarePlus size={16} className="text-accent" />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold">Send feedback</div>
                  <div className="truncate text-[11.5px] text-faint">About {where}</div>
                </div>
                {user && <Link href="/feedback" onClick={closeFeedback} className="flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12.5px] font-medium text-mute hover:text-text"><Inbox size={13} />My reports</Link>}
                <button onClick={closeFeedback} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-lg text-faint hover:bg-text/5 hover:text-text"><X size={15} /></button>
              </div>

              <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Type">
                {KINDS.map((k) => (
                  <button key={k.id} role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
                    className={cn("h-7 rounded-full border px-2.5 text-[12px] font-medium transition", kind === k.id ? "border-accent/50 bg-accent/10 text-accent" : "border-line text-mute hover:text-text")}>{k.label}</button>
                ))}
              </div>

              {quote && (
                <div className="relative rounded-lg border-l-2 border-accent/60 bg-bg/60 py-1.5 pl-2.5 pr-7 text-[12.5px] italic text-mute">
                  <span className="line-clamp-3">{quote}</span>
                  <button onClick={() => setQuote(undefined)} aria-label="Remove passage" className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded text-faint hover:text-text"><X size={12} /></button>
                </div>
              )}

              <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={hint} maxLength={8000}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void send(); } }}
                className="block w-full resize-none rounded-xl border border-line bg-bg px-3 py-2 text-[13.5px] outline-none placeholder:text-faint focus:border-accent/60" />

              <button onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex items-center gap-1 text-[12px] text-faint hover:text-mute">
                <ChevronDown size={13} className={cn("transition", more && "rotate-180")} />More details <span className="text-faint/70">· {component}{feature ? ` › ${feature}` : ""}</span>
              </button>

              {more && (
                <div className="space-y-2.5 rounded-xl border border-line bg-bg/40 p-3 text-[12.5px]">
                  <label className="block">
                    <span className="mb-1 block text-faint">Part of the portal</span>
                    <select value={component} onChange={(e) => setComponent(e.target.value)} className="h-8 w-full rounded-lg border border-line bg-bg px-2 outline-none focus:border-accent/60">
                      {COMPONENTS.map((c) => <option key={c}>{c}</option>)}
                      {!COMPONENTS.includes(component as (typeof COMPONENTS)[number]) && <option>{component}</option>}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-faint">Feature (optional)</span>
                    <input value={feature} onChange={(e) => setFeature(e.target.value)} list="fb-features" maxLength={200} placeholder="e.g. Flashcards, Code editor"
                      className="h-8 w-full rounded-lg border border-line bg-bg px-2 outline-none placeholder:text-faint focus:border-accent/60" />
                    <datalist id="fb-features">{FEATURES.map((f) => <option key={f} value={f} />)}</datalist>
                  </label>
                  {kind === "bug" && (
                    <div>
                      <span className="mb-1 block text-faint">How bad is it?</span>
                      <div className="flex gap-1">
                        {SEVERITIES.map((s) => (
                          <button key={s.id} onClick={() => setSeverity(s.id)} aria-pressed={severity === s.id}
                            className={cn("h-7 flex-1 rounded-lg border text-[12px]", severity === s.id ? (s.id === "blocker" ? "border-bad/50 bg-bad/10 text-bad" : "border-accent/50 bg-accent/10 text-accent") : "border-line text-mute hover:text-text")}>{s.label}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {!user && (
                    <label className="block">
                      <span className="mb-1 block text-faint">Email (optional, if you&apos;d like a reply)</span>
                      <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); if (e.target.value.includes("@")) setContactOk(true); }} maxLength={320}
                        className="h-8 w-full rounded-lg border border-line bg-bg px-2 outline-none focus:border-accent/60" />
                    </label>
                  )}
                  <label className="flex items-center gap-2 text-mute">
                    <input type="checkbox" checked={contactOk} onChange={(e) => setContactOk(e.target.checked)} className="accent-accent" />
                    It&apos;s fine to contact me about this
                  </label>
                </div>
              )}

              <div className="flex items-center gap-3">
                <span className="flex-1 text-[11px] leading-snug text-faint">Sends this page{quote ? ", the passage" : ""}, your browser and the app version{user ? " with your account" : ""}.</span>
                <button onClick={send} disabled={!text.trim() || state === "sending"}
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-fill px-3.5 text-[13px] font-semibold text-onfill transition disabled:opacity-40">
                  {state === "sending" && <Loader2 size={13} className="animate-spin" />}Send
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Retries reports that were saved on the device while offline. Mounted once in the shell. */
export function FeedbackOutbox() {
  const user = useStore((s) => s.user);
  useEffect(() => {
    void flushOutbox();
    const on = () => void flushOutbox();
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [user]);
  return null;
}
