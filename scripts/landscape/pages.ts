// How many steps each side has, read by build.mjs so each trail is as long as what there is to do on it.
import { AREAS, TOPICS, subsOf } from "@/content";
import { CAREER, SIDES } from "@/lib/landscape/career";
import { writeFileSync } from "node:fs";
const out = { learn: Object.fromEntries(AREAS.map((a) => [a.id, TOPICS.filter((t) => t.area === a.id).reduce((n, t) => n + Math.max(1, subsOf(t.id).length), 0)])), career: Object.fromEntries(SIDES.map((s) => [s, CAREER[s].camps.length])) };
writeFileSync("scripts/landscape/pages.json", JSON.stringify(out) + "\n");
console.log(out);
