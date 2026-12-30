"use client";
// What Career tells the menu: how many applications there are, and which page a job belongs to while it is open (Discover
// until you've applied, Applications after). Small on purpose: the menu is on every page, and Learn does without the rest.
import { create } from "zustand";
import { useEffect } from "react";

export interface Box { left: number; top: number; width: number; height: number }
export interface Flight { id: number; from: Box; title: string; sub: string }
export const useMenu = create<{ applied: number; at: string | null; /** letters on their way: applying twice quickly sends two */ flights: Flight[]; /** goes up as each one lands */ landed: number }>(() => ({ applied: 0, at: null, flights: [], landed: 0 }));
let n = 0;
/** fold this box into an envelope and send it to Applications in the menu */
export const fly = (from: Box, title: string, sub: string) => useMenu.setState((s) => ({ flights: [...s.flights, { id: ++n, from, title, sub }] }));
export const land = (id: number) => useMenu.setState((s) => ({ flights: s.flights.filter((f) => f.id !== id), landed: s.landed + 1 }));

/** while this page is open, the menu marks this one */
export function useMenuAt(href: string | null) { useEffect(() => { useMenu.setState({ at: href }); return () => useMenu.setState({ at: null }); }, [href]); }
