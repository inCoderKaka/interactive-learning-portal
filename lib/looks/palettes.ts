// The colours of the site. Six accents only change the colour of the light; a palette changes the pages, cards and text as
// well. Each palette is a handful of colours set by hand for day and night; the rest is worked out from them so that text
// stays readable. `node scripts/ts.mjs scripts/palettes.ts` writes app/palettes.css from this file, and
// lib/looks/palettes.test.ts fails when the two differ or when something can't be read.
type Tone = { bg: string; panel: string; text: string; /** links, icons, marks; moved until it reads as text */ accent: string; /** the one loud colour: main buttons only */ fill: string; /** text on it, when black or white isn't the best */ on?: string };
export interface Palette { id: string; name: string; hint: string; dark: Tone; light: Tone }

/** id, name, on dark, on light, the light on the mountain */
export const ACCENTS = [["ember", "Ember", "#ff8a4c", "#c8480f", "#ff8258"], ["dusk", "Dusk", "#b49bff", "#6a4bcb", "#a98dff"], ["glacier", "Glacier", "#5fd4e6", "#0a7486", "#6fdcec"], ["moss", "Moss", "#a5dc72", "#3d7420", "#c4e58a"], ["rose", "Rose", "#ff8fae", "#bd2d5b", "#ff83a6"], ["gold", "Gold", "#f2c14e", "#8a6100", "#ffc65e"]] as const;

export const PALETTES = [
  { id: "obsidian", name: "Obsidian", hint: "Black and chrome with a laser red button.", dark: { bg: "#0a0a0a", panel: "#151515", text: "#dddbda", accent: "#f0524f", fill: "#d41514", on: "#ffffff" }, light: { bg: "#e9e7e6", panel: "#fbfafa", text: "#080808", accent: "#b81110", fill: "#d41514", on: "#ffffff" } },
  { id: "voltage", name: "Voltage", hint: "Electric cobalt, near-black and one crimson button.", dark: { bg: "#05041a", panel: "#0d0c33", text: "#eceeff", accent: "#959dff", fill: "#cf1240", on: "#ffffff" }, light: { bg: "#eceefc", panel: "#fbfbff", text: "#01000c", accent: "#0002cc", fill: "#bf032f", on: "#ffffff" } },
  { id: "steel", name: "Steel", hint: "Cool steel grey and charcoal with coral.", dark: { bg: "#17191c", panel: "#202428", text: "#e3e8ec", accent: "#ff7a66", fill: "#ff4b32", on: "#17191c" }, light: { bg: "#dfe4e8", panel: "#f7f9fa", text: "#17191c", accent: "#b92d17", fill: "#ff4b32", on: "#17191c" } },
  { id: "powder", name: "Powder", hint: "Powder blue and lavender with a peach button.", dark: { bg: "#141c30", panel: "#1d2842", text: "#e9e8f8", accent: "#8db9f0", fill: "#f5b69e", on: "#2b1710" }, light: { bg: "#e9e8f8", panel: "#fbfbff", text: "#1a2440", accent: "#2a5e9e", fill: "#f5b69e", on: "#2b1710" } },
  { id: "lagoon", name: "Lagoon", hint: "Midnight teal and pearl with neon lime.", dark: { bg: "#08263a", panel: "#0f364f", text: "#f2f0e9", accent: "#b9f12f", fill: "#b9f12f", on: "#0b3048" }, light: { bg: "#f2f0e9", panel: "#fffefa", text: "#0b3048", accent: "#136083", fill: "#b9f12f", on: "#0b3048" } },
  { id: "taxi", name: "Taxi", hint: "Graphite and cloud white with sunshine yellow.", dark: { bg: "#1c1d20", panel: "#27282c", text: "#f2f4f1", accent: "#ffc928", fill: "#ffc928", on: "#1c1d20" }, light: { bg: "#f2f4f1", panel: "#ffffff", text: "#1c1d20", accent: "#7d5c00", fill: "#ffc928", on: "#1c1d20" } },
  { id: "burgundy", name: "Burgundy", hint: "Crimson burgundy and ivory, nothing else.", dark: { bg: "#2c0509", panel: "#410a10", text: "#fff0dc", accent: "#f2c795", fill: "#fff0dc", on: "#790b13" }, light: { bg: "#fff0dc", panel: "#fffaf2", text: "#3f0609", accent: "#790b13", fill: "#790b13", on: "#fff0dc" } },
  { id: "neon", name: "Neon", hint: "Neon yellow on electric cobalt.", dark: { bg: "#04173b", panel: "#08265c", text: "#f3f6ff", accent: "#f5ff00", fill: "#f5ff00", on: "#04173b" }, light: { bg: "#e8f0ff", panel: "#fcfdff", text: "#06163a", accent: "#0757cb", fill: "#085fdc", on: "#f5ff00" } },
  { id: "sage", name: "Sage", hint: "Pale ivory and forest sage. Calm.", dark: { bg: "#1a2219", panel: "#243023", text: "#e5e8ce", accent: "#a9c4a5", fill: "#a9c4a5", on: "#1a2219" }, light: { bg: "#e5e8ce", panel: "#f9faee", text: "#1d291c", accent: "#466344", fill: "#4c6b49", on: "#f9faee" } },
  { id: "oat", name: "Oat", hint: "Oat milk and forest green with a tomato button.", dark: { bg: "#0f261a", panel: "#173626", text: "#eee5d4", accent: "#a6d3b8", fill: "#f2462e", on: "#140503" }, light: { bg: "#eee5d4", panel: "#fcf8ef", text: "#14301f", accent: "#1d4a35", fill: "#f2462e", on: "#140503" } },
  { id: "lantern", name: "Lantern", hint: "Midnight navy and powder blue, with a lamp.", dark: { bg: "#131d38", panel: "#1c294b", text: "#e4eefa", accent: "#adc7e9", fill: "#ffc20d", on: "#131d38" }, light: { bg: "#e2ecf8", panel: "#fafcff", text: "#131d38", accent: "#2a4a86", fill: "#ffc20d", on: "#131d38" } },
  { id: "blush", name: "Blush", hint: "Blush pink and charcoal with fresh mint.", dark: { bg: "#232327", panel: "#2e2e34", text: "#fae6e8", accent: "#f3c3c8", fill: "#22e3a2", on: "#0d2a20" }, light: { bg: "#f8dfe2", panel: "#fffafa", text: "#2a2a2f", accent: "#9c3148", fill: "#22e3a2", on: "#0d2a20" } },
  { id: "ink", name: "Ink", hint: "Cream and ink with burnt orange.", dark: { bg: "#111111", panel: "#1c1b19", text: "#f3eee3", accent: "#ef8250", fill: "#d9541e", on: "#0b0603" }, light: { bg: "#f3eee3", panel: "#fffdf8", text: "#111111", accent: "#a93e10", fill: "#d9541e", on: "#0b0603" } },
  { id: "fuchsia", name: "Fuchsia", hint: "Navy and white, then hot pink.", dark: { bg: "#0f1b3d", panel: "#182752", text: "#ffffff", accent: "#ff86b6", fill: "#ff3d8b", on: "#0c1024" }, light: { bg: "#f1f3f9", panel: "#ffffff", text: "#0f1b3d", accent: "#b8145c", fill: "#ff3d8b", on: "#0c1024" } },
  { id: "sand", name: "Sand", hint: "Charcoal and sand with electric blue.", dark: { bg: "#1e1e1c", panel: "#292926", text: "#ebe2d1", accent: "#8fb0ff", fill: "#2563f5", on: "#ffffff" }, light: { bg: "#e6dccb", panel: "#fbf7ef", text: "#1e1e1c", accent: "#1a49c4", fill: "#2563f5", on: "#ffffff" } },
] as const satisfies readonly Palette[];

/** What a look is made of when one of the six accents is chosen; a whole palette brings its own. Mountain has none: its colours are in app/globals.css */
type Ground = Record<"dark" | "light", { bg: string; panel: string; text: string }>;
export const GROUNDS: Record<string, Ground> = {
  blueprint: { dark: { bg: "#0b2145", panel: "#102b56", text: "#e4edfb" }, light: { bg: "#f3ecdc", panel: "#fcf8ee", text: "#17284d" } },
  desk: { dark: { bg: "#1c1510", panel: "#2a2018", text: "#f3e8d6" }, light: { bg: "#eee2cc", panel: "#fffaf0", text: "#2a2017" } },
  train: { dark: { bg: "#0b0c10", panel: "#14161b", text: "#f5f2ea" }, light: { bg: "#efece4", panel: "#ffffff", text: "#0d0e12" } },
  village: { dark: { bg: "#10212c", panel: "#193039", text: "#f6efdf" }, light: { bg: "#eef4e6", panel: "#fffdf5", text: "#22322d" } },
};

export type Accent = (typeof ACCENTS)[number][0] | (typeof PALETTES)[number]["id"];
type Theme = "dark" | "light";
type C = [number, number, number];

// ---- colour sums, in OKLab so that steps look even ----
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const rgb = (h: string) => { const x = h.length === 4 ? "#" + [...h.slice(1)].map((c) => c + c).join("") : h; return [1, 3, 5].map((i) => lin(parseInt(x.slice(i, i + 2), 16) / 255)) as C; };
const lab = ([r, g, b]: C): C => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const unlab = ([L, a, b]: C): C => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
const toHex = (c: C) => "#" + c.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("");
export const blend = (a: string, b: string, k: number) => { const x = lab(rgb(a)), y = lab(rgb(b)); return toHex(unlab(x.map((v, i) => v + (y[i] - v) * k) as C)); };
/** the same colour, lighter or darker; less strong where a screen can't show it */
const shade = (h: string, L: number) => { const [, a, b] = lab(rgb(h)); for (let k = 1; k > 0; k -= 0.04) { const c = unlab([L, a * k, b * k]); if (c.every((v) => v > -0.002 && v < 1.002)) return toHex(c); } return toHex(unlab([L, 0, 0])); };
const lum = (h: string) => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** move a colour away from its backgrounds, only as far as it takes to read */
const readable = (h: string, on: string[], min: number, theme: Theme) => { const ok = (c: string) => on.every((b) => contrast(c, b) >= min); let c = h; for (let L = lab(rgb(h))[0]; !ok(c) && L > 0.02 && L < 0.995; ) { L += theme === "dark" ? 0.008 : -0.008; c = shade(h, L); } return c; };

/** the marks for subjects and results, as they are without a palette (app/globals.css) */
const MARKS: Record<Theme, Record<string, string>> = {
  dark: { dsa: "#62cfc6", hld: "#86b1ff", lld: "#ffbe6b", craft: "#ff9dbb", ai: "#bfa2f7", ok: "#86d6a8", bad: "#ff8080", warn: "#f4c760" },
  light: { dsa: "#0f7570", hld: "#2c5fc7", lld: "#935c00", craft: "#b43460", ai: "#6a49bd", ok: "#1c7548", bad: "#bf2c2c", warn: "#8a6100" },
};
const alpha = (h: string, a: number) => h + Math.round(a * 255).toString(16).padStart(2, "0");

/** every colour variable of a palette, by day or by night */
export function tokens(p: Palette, theme: Theme): Record<string, string> {
  const { bg, panel, text, accent, fill, on } = p[theme], d = theme === "dark", to = (k: number) => blend(panel, text, k), panel2 = to(d ? 0.06 : 0.045), back = [bg, panel, panel2], ac = readable(accent, [...back, blend(panel, accent, 0.1)], 4.6, theme), paper = paperOf(p, theme);
  const ink = d ? blend(shade(ac, 0.2), "#000000", 0.2) : "#ffffff";
  return {
    "color-bg": bg, "color-panel": panel, "color-panel2": panel2, "color-code": d ? blend(bg, "#000000", 0.18) : to(0.035), "color-track": to(d ? 0.14 : 0.12), "color-line": to(d ? 0.15 : 0.15), "color-line2": to(d ? 0.36 : 0.36),
    "color-text": text, "color-mute": readable(blend(text, panel, 0.24), back, 6, theme), "color-faint": readable(blend(text, panel, 0.42), back, 4.6, theme),
    "color-accent": ac, "color-ink": ink, "color-fill": fill, "color-onfill": on ?? (contrast("#ffffff", fill) > contrast("#000000", fill) ? "#ffffff" : "#000000"),
    ...Object.fromEntries(Object.entries(MARKS[theme]).map(([k, c]) => [`color-${k}`, readable(c, back, 4.6, theme)])),
    glass: alpha(panel, d ? 0.76 : 0.84), haze: d ? blend(bg, "#000000", 0.3) : blend(bg, "#ffffff", 0.35), map: paper.low,
  };
}
/** the colours of a look with one of the six accents: the look's own ground, and the accent moved until it reads on it */
export function skin(look: string, accent: string, theme: Theme): Palette | null {
  const g = GROUNDS[look], a = ACCENTS.find((x) => x[0] === accent); if (!g || !a) return null; const c = a[theme === "dark" ? 2 : 3];
  return { id: a[0], name: a[1], hint: "", dark: { ...g.dark, accent: c, fill: c, on: g.dark.bg }, light: { ...g.light, accent: c, fill: c, on: "#ffffff" } };
}
/** the flat map: its ground, the low and the high land, the lines, and the ink of a drawing */
export function paperOf(p: Pick<Palette, "dark" | "light">, theme: Theme) { const { bg, text } = p[theme]; return { ...land(bg, text, theme), ink: blend(bg, text, theme === "dark" ? 0.8 : 0.86) }; }
function land(bg: string, text: string, theme: Theme) { return theme === "dark" ? { gnd: bg, low: blend(bg, text, 0.035), high: blend(bg, text, 0.14), line: blend(bg, text, 0.3) } : { gnd: bg, low: blend(bg, text, 0.05), high: blend(bg, "#ffffff", 0.6), line: blend(bg, text, 0.27) }; }

export interface Look { id: Accent; name: string; hint?: string; /** the accent, the light it throws on the mountain, and what a small picture of it shows */ accent: string; beam: string; fill: string; sky?: string; far?: string; paper?: ReturnType<typeof paperOf> }
const made = new Map<string, Look>();
/** what the scene, the small map and the pickers need to know about a choice. Unknown ones (from a newer version) look like the first */
export function lookOf(id: string, theme: Theme, look = "mountain"): Look {
  const key = [id, theme, look].join(), old = made.get(key); if (old) return old; let l: Look; const p = PALETTES.find((x) => x.id === id) as Palette | undefined;
  if (p) { const t = tokens(p, theme); l = { id: p.id as Accent, name: p.name, hint: p.hint, accent: t["color-accent"], beam: p.dark.accent, fill: p[theme].fill, sky: p[theme].bg, far: blend(p[theme].bg, p[theme].text, theme === "dark" ? 0.24 : 0.34), paper: paperOf(p, theme) }; }
  else { const a = ACCENTS.find((x) => x[0] === id) ?? ACCENTS[0], k = skin(look, a[0], theme), c = k ? tokens(k, theme)["color-accent"] : a[theme === "dark" ? 2 : 3]; l = { id: a[0], name: a[1], accent: c, beam: a[4], fill: c, paper: k ? paperOf(k, theme) : undefined }; }
  made.set(key, l); return l;
}
const rule = (sel: string, t: Record<string, string>) => `${sel} { ${Object.entries(t).map(([k, v]) => `--${k}: ${v};`).join(" ")} }`;
const LIT = ["color-accent", "color-ink", "color-fill", "color-onfill"], only = (t: Record<string, string>, lit: boolean) => Object.fromEntries(Object.entries(t).filter(([k]) => LIT.includes(k) === lit));
/** the ground of each look, the six accents on it, then the palettes, which come last because they win */
export const css = () => `/* Written by scripts/palettes.ts from lib/looks/palettes.ts. Change it there. */\n${[
  ...Object.keys(GROUNDS).flatMap((l) => (["dark", "light"] as const).flatMap((t) => { const on = `html${t === "light" ? '[data-theme="light"]' : ""}[data-look="${l}"]`; return [rule(on, only(tokens(skin(l, "ember", t)!, t), false)), ...ACCENTS.map((a) => rule(`${on}[data-accent="${a[0]}"]`, only(tokens(skin(l, a[0], t)!, t), true)))]; })),
  ...PALETTES.flatMap((p) => (["dark", "light"] as const).map((t) => rule(`html${t === "light" ? '[data-theme="light"]' : ""}[data-accent="${p.id}"]`, tokens(p, t)))),
].join("\n")}\n`;
