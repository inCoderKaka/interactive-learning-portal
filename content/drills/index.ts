import type { Drill } from "@/lib/types";
import { dsaDrills } from "./dsa";
import { designDrills } from "./design";
import { aiDrills } from "./ai";
import { moreDsaDrills } from "./more-dsa";
import { moreDesignAiDrills } from "./more-design-ai";
import { thinAiDrills } from "./thin-ai";
import { thinCraftDrills } from "./thin-craft";
import { thinCoreDrills } from "./thin-core";

const base: Record<string, Drill[]> = { ...dsaDrills, ...designDrills, ...aiDrills };
/** Quick-play drills keyed by topic id (see lib/drills.ts for the kinds and authoring helpers). The "more" files
 * (req4 #20) add drills to the harder chapters on top of the originals; the "thin" files fill the chapters that had the
 * fewest play questions. */
export const DRILLS: Record<string, Drill[]> = { ...base };
for (const more of [moreDsaDrills, moreDesignAiDrills, thinAiDrills, thinCraftDrills, thinCoreDrills]) for (const [id, ds] of Object.entries(more)) DRILLS[id] = [...(DRILLS[id] ?? []), ...ds];
