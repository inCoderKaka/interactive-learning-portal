// The drawn person: hair, glasses, beard and clothes put together from a few parts (components/portfolio/Person.tsx draws
// them). The owner picks theirs; the crowd in the Folders design is made of random ones.
export const HAIR = ["short", "parted", "curly", "long", "bob", "bun", "afro", "bald", "cap", "scarf", "turban"] as const;
export const TOPS = ["tee", "shirt", "hoodie", "stripes", "jacket"] as const;
export const SKIN = ["#f6d7bd", "#e8b992", "#cf9566", "#a86d43", "#7a4a2c", "#553220"] as const;
export const HAIR_COLOURS = ["#1f1a18", "#4a2f20", "#8a5530", "#c99a55", "#b4492b", "#a9a7a3"] as const;
export type Hair = (typeof HAIR)[number]; export type Top = (typeof TOPS)[number];
export interface PersonLook { hair: Hair; hairColour: string; skin: string; glasses: boolean; beard: boolean; top: Top }
export const DEFAULT_PERSON: PersonLook = { hair: "short", hairColour: HAIR_COLOURS[0], skin: SKIN[2], glasses: false, beard: false, top: "tee" };

/** a saved person, with anything unknown or missing put right */
export function personOf(x?: Partial<PersonLook> | null): PersonLook {
  const d = DEFAULT_PERSON, colour = (v: unknown, or: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : or);
  return { hair: HAIR.includes(x?.hair as Hair) ? (x!.hair as Hair) : d.hair, top: TOPS.includes(x?.top as Top) ? (x!.top as Top) : d.top, hairColour: colour(x?.hairColour, d.hairColour), skin: colour(x?.skin, d.skin), glasses: !!x?.glasses, beard: !!x?.beard };
}
/** someone in the crowd: the same number always gives the same person */
export function passer(seed: number): PersonLook {
  let s = (seed * 7919 + 13) % 2147483647; const r = (n: number) => { s = (s * 16807) % 2147483647; return s % n; }; const hair = HAIR[r(HAIR.length)];
  return { hair, top: TOPS[r(TOPS.length)], hairColour: HAIR_COLOURS[r(HAIR_COLOURS.length)], skin: SKIN[r(SKIN.length)], glasses: r(4) === 0, beard: ["short", "parted", "bald", "cap", "turban"].includes(hair) && r(3) === 0 };
}
/** the parts an AI model picked from a photo (fromPhoto.ts) */
export function readParts(text: string): PersonLook { const a = text.indexOf("{"), b = text.lastIndexOf("}"); let x: unknown; try { x = JSON.parse(text.slice(a, b + 1)); } catch { /* not JSON */ } if (!x || typeof x !== "object" || (x as { person?: unknown }).person === false) throw new Error("No clear face was found. Try a photo from the front, or choose the parts yourself."); return personOf(x as Partial<PersonLook>); }
