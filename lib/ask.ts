// One question at a time, in Ascent's own dialog (components/controls/Host.tsx) instead of the browser's.
//   if (await ask({ title: "Delete this job?", body: "…", yes: "Delete", danger: true })) …
import { create } from "zustand";

export interface Question { title: string; body?: string; /** what the button that goes ahead says: the thing it does */ yes?: string; no?: string; /** it takes something away */ danger?: boolean }
interface S { q: (Question & { id: number; answer: (yes: boolean) => void }) | null }
export const useAsk = create<S>(() => ({ q: null }));
let n = 0;
export function ask(q: Question): Promise<boolean> {
  useAsk.getState().q?.answer(false);
  return new Promise((done) => { const id = ++n; useAsk.setState({ q: { ...q, id, answer: (yes) => { if (useAsk.getState().q?.id === id) useAsk.setState({ q: null }); done(yes); } } }); });
}
