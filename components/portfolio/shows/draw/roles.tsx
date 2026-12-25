"use client";
// The icon and colour a box gets for what it is (lib/portfolio/shows/drawings.ts reads that from its words).
import { Bell, Box, BrainCircuit, Cog, Database, FileText, Layers2, LockKeyhole, Monitor, Search, Server, Smartphone, Split, UserRound, Waypoints, Zap, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/portfolio/shows/drawings";

export const ROLE_ICON: Record<Role, LucideIcon> = { person: UserRound, screen: Monitor, phone: Smartphone, gate: Waypoints, lock: LockKeyhole, service: Server, step: Box, worker: Cog, queue: Layers2, cache: Zap, store: Database, model: BrainCircuit, file: FileText, search: Search, bell: Bell, choice: Split };
/** which of the eight checked chart colours (shows.css) */
export const ROLE_HUE: Record<Role, number> = { person: 7, screen: 7, phone: 7, gate: 4, lock: 4, choice: 4, service: 1, step: 1, worker: 3, queue: 2, cache: 8, store: 3, model: 5, file: 1, search: 6, bell: 2 };
export const hue = (n: number) => `var(--v${n})`;
/** an icon inside an SVG, centred on a point */
export const At = ({ role, x, y, size = 18 }: { role: Role; x: number; y: number; size?: number }) => { const I = ROLE_ICON[role]; return <I x={x - size / 2} y={y - size / 2} width={size} height={size} strokeWidth={1.8} className="dw-icon" aria-hidden />; };
