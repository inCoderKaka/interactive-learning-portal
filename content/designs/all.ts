import type { Design } from "@/lib/types";
import { hldDesigns } from "../hld-problems";
import { lldDesigns } from "../lld-designs";
import { behavioralPrompts } from "../behavioral";
import { extraDesigns } from "../extra-designs";
import { aiDesigns } from "../ai/designs";
import { DESIGN_REFS } from "../refs";
import { applyDesignPatches } from "./index";

/**
 * Every design question with its whole text (1.6 MB). Pages get it through lib/designs.ts, when they need it; everything
 * that only names or counts questions uses DESIGNS in content/index.ts, which is made from this (npm run design:heads).
 */
export const ALL_DESIGNS: Design[] = applyDesignPatches([...hldDesigns, ...lldDesigns, ...behavioralPrompts, ...extraDesigns, ...aiDesigns].map((d) => ({ ...d, refs: DESIGN_REFS[d.id] })));
