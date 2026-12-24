"use client";
import { createContext } from "react";
import type { PItem } from "@/lib/portfolio/model";
import type { Source } from "./run";
/** open: how a design shows a project's previews. Most use the panel over the page; the Old computer opens a window. */
export interface ShowsApi { open?: (it: PItem, show?: string) => void; /** the shared page this is on, for live API requests */ source?: Source; /** the editor: add or change previews */ manage?: (itemId: string) => void }
export const ShowsCtx = createContext<ShowsApi>({});
