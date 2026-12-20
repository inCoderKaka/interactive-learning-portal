// Where each time zone is, for an estimate of sunrise and sunset: node scripts/look/zones.mjs
// Reads the public-domain tz database that ships with macOS and Linux; writes lib/look/zones.gen.json ({ zone: [latitude, longitude] }).
import { readFileSync, writeFileSync } from "node:fs";
const dir = "/usr/share/zoneinfo/", deg = (s) => { const m = s.match(/^([+-])(\d+)$/), d = m[2], n = d.length > 5 ? [d.slice(0, -4), d.slice(-4, -2)] : [d.slice(0, -2), d.slice(-2)]; return Math.round((m[1] === "-" ? -1 : 1) * (+n[0] + +n[1] / 60) * 10) / 10; };
const out = {}; for (const l of readFileSync(dir + "zone.tab", "utf8").split("\n")) { if (!l || l[0] === "#") continue; const [, at, zone] = l.split("\t"), [, a, b] = at.match(/^([+-]\d+)([+-]\d+)$/); out[zone] = [deg(a), deg(b)]; }
out["Asia/Kolkata"] = [20.6, 79]; // the middle of India: the zone is named after a city at its eastern end, 40 minutes of sun away from the west
for (const l of readFileSync(dir + "tzdata.zi", "utf8").split("\n")) { const [k, to, from] = l.split(" "); if (k === "L" && out[to] && !out[from]) out[from] = out[to]; } // older names, such as Asia/Calcutta
writeFileSync("lib/look/zones.gen.json", JSON.stringify(Object.fromEntries(Object.entries(out).sort())) + "\n"); console.log(Object.keys(out).length, "zones");
