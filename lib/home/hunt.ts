"use client";
// The job hunt as the home page sees it. Filled in by components/home/HuntFeed.tsx once the career code has loaded, so the
// page itself, and every Learn page, does without it.
import { create } from "zustand";
import type { Need } from "./attention";

export interface HuntNumbers { sent: number; week: number; target: number; /** in interviews or assessments now */ live: number; /** sent, and no answer yet */ waiting: number; saved: number }
export interface Hunt { ready: boolean; needs: Need[]; numbers: HuntNumbers; /** a posting found for you that you haven't looked at */ lead: { title: string; sub: string } | null }
export const useHunt = create<Hunt>(() => ({ ready: false, needs: [], numbers: { sent: 0, week: 0, target: 0, live: 0, waiting: 0, saved: 0 }, lead: null }));
