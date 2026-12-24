// The things on a page the pixel cat can stand on, and how it hears about them. Pure types and rules, no DOM: the page
// side is components/cat/places.ts. Distances are in art pixels: x from the stage's left edge, heights up from its bottom.

export type PlaceKind =
  | "ledge"      // a line, or the top edge of something
  | "tile"       // a card in a row of cards: it hops along them
  | "letters"    // the tops of big letters
  | "shelf"      // a shelf, a desk, a monitor: with something on it worth pushing
  | "window"     // a window on the computer's screen
  | "folder"     // open at the top: it gets in, and only what's above `clip` shows
  | "keys"       // the typewriter
  | "planet"     // round and drifting
  | "door"       // the step in front of a door
  | "stop";      // a card on the way up the mountain

export interface Place {
  readonly id: string; readonly kind: PlaceKind;
  /** From where to where there is something under its paws, and how high that is. */
  readonly x0: number; readonly x1: number; readonly y: number;
  /** Nothing of the cat shows below this height (it's inside something). */
  readonly clip?: number;
  /** How far down its front goes, if claws hold on it: what is too high to jump can then be climbed. */
  readonly foot?: number;
}
/** What the cat just did to a thing: landed on it, set a paw down, batted at it, scratched it, or left it. */
export type Touch = "land" | "step" | "bat" | "scratch" | "off";

export interface World {
  /** Everything it could stand on now, with nothing written where the cat would be. */
  places(): readonly Place[];
  /** Where one of them is at this moment; null when it's gone. Asked every frame for the one it's on or jumping to. */
  at(id: string): Place | null;
  touch?(id: string, how: Touch, x: number): void;
  /** Whether nothing is written in this box (from x to x, from height to height). */
  bare?(x0: number, x1: number, y0: number, y1: number): boolean;
  /** Height of the ground (a taskbar raises it) and of the window. */
  floor(): number; height(): number;
  /** Gravity here, as a share of the Earth's. */
  readonly g?: number;
}

/** From a place's edge to the middle of a cat standing on it with all four paws. */
export const PAW = 25;
/** [E] What a house cat clears without a run-up at 1.25 cm a pixel: 1.9 m onto its feet, and up to 2.4 m if it catches the
 *  edge with its forepaws and pulls itself up. Across, about two body lengths; down, 3 m by choice. */
export const REACH = { up: 150, grab: 192, across: 130, down: 250, level: 28, climb: 1000, foot: 176 } as const;
/** [E] On a tall screen everything is further up: there it jumps up to 1.4 times as high. */
export const spring = (height: number) => Math.min(1.4, Math.max(1, height / 560));

/** The stretch of a place the middle of the cat can be on. A place too small to walk on is a single spot. */
export function room(p: Place): [number, number] { const m = (p.x0 + p.x1) / 2; return [Math.min(p.x0 + PAW, m), Math.max(p.x1 - PAW, m)]; }

export type Way = "up" | "grab" | "climb" | "across" | "down";
/** How to get from a stretch of ground [lo, hi] at height `y` onto a place, if at all. */
export function way(lo: number, hi: number, y: number, p: Place, g = 1, s = 1): Way | null {
  const [a, b] = room(p), gap = Math.max(0, a - hi, lo - b), dy = p.y - y, k = 1 / g;
  if (dy > REACH.level) return gap > 70 * k ? null : dy <= REACH.up * k * s ? "up" : dy <= REACH.grab * s && gap < 40 ? "grab" : p.foot !== undefined && dy <= REACH.climb && gap < 40 && p.foot - y < REACH.foot * s ? "climb" : null;
  if (dy >= -REACH.level) return gap <= REACH.across * k ? "across" : null;
  return dy >= -REACH.down * k && gap <= 110 * k ? "down" : null;
}
