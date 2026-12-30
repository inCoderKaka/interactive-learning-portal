// The one short message at the bottom of the page: what just happened, with a way back when there is one. It waits while you
// point at it or tab into it, so it can't vanish as you reach for Undo (components/controls/Host.tsx shows it).
import { create } from "zustand";

export interface Toast { id: number; text: string; undo?: () => void; ms: number; /** a place to go from it */ open?: { label: string; href: string } }
export const useToast = create<{ t: Toast | null }>(() => ({ t: null }));
let timer: ReturnType<typeof setTimeout> | undefined, left = 0, since = 0, n = 0;
const run = () => { clearTimeout(timer); since = Date.now(); timer = setTimeout(dropToast, left); };
export function toast(text: string, undo?: () => void, ms = 10_000, open?: Toast["open"]) { left = ms; useToast.setState({ t: { id: ++n, text, undo, ms, open } }); run(); }
export function dropToast() { clearTimeout(timer); useToast.setState({ t: null }); }
export const holdToast = () => { clearTimeout(timer); left = Math.max(1200, left - (Date.now() - since)); };
export const resumeToast = run;
