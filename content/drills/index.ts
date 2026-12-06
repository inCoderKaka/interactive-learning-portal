import type { Drill } from "@/lib/types";
import { dsaDrills } from "./dsa";
import { designDrills } from "./design";
import { aiDrills } from "./ai";
import { moreDsaDrills } from "./more-dsa";
import { moreDesignAiDrills } from "./more-design-ai";

const base: Record<string, Drill[]> = { ...dsaDrills, ...designDrills, ...aiDrills };
/** Quick-play drills keyed by topic id (see lib/drills.ts for the kinds and authoring helpers). The "more" files
 * (req4 #20) add drills to the harder chapters on top of the originals. */
export const DRILLS: Record<string, Drill[]> = { ...base };
for (const more of [moreDsaDrills, moreDesignAiDrills]) for (const [id, ds] of Object.entries(more)) DRILLS[id] = [...(DRILLS[id] ?? []), ...ds];
