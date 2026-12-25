/** Writes components/viz/algo-titles.ts: run after adding or renaming a step player (`npm run viz:titles`). */
import { writeFileSync } from "node:fs";
import { ALGOS } from "@/components/viz/algos";
const body = Object.entries(ALGOS).map(([id, a]) => `  ${JSON.stringify(id)}: ${JSON.stringify(a.title)},`).join("\n");
writeFileSync("components/viz/algo-titles.ts", `/** Made by scripts/viz-titles.ts. Ids and names of the step players, so a page can know them without loading the players. */\nexport const ALGO_TITLES: Record<string, string> = {\n${body}\n};\n`);
