// Writes app/palettes.css from lib/looks/palettes.ts: node scripts/ts.mjs scripts/palettes.ts
import { writeFileSync } from "node:fs";
import { css } from "../lib/looks/palettes";
writeFileSync(new URL("../app/palettes.css", import.meta.url), css());
