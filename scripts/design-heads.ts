// Writes content/designs/heads.json: npm run design:heads, after adding or renaming a design question. The audit says when it is old.
import { writeFileSync } from "node:fs";
import { ALL_DESIGNS } from "../content/designs/all";
import { headOf } from "../content/designs/head";

writeFileSync(new URL("../content/designs/heads.json", import.meta.url), `[\n${ALL_DESIGNS.map((d) => JSON.stringify(headOf(d))).join(",\n")}\n]\n`);
console.log(`${ALL_DESIGNS.length} design questions`);
