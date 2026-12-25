"use client";
import { createContext } from "react";
import type { Looks } from "@/lib/portfolio/shows/drawings";
/** the look the owner chose for each kind of drawing, for everything inside */
export const LooksCtx = createContext<Looks>({});
