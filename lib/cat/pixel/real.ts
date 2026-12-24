// How real cats move, in numbers (2026-12-24). The pixel cat's timing comes from here, so each number can be checked.
// [M] measured in cats, with the source. [E] no published figure found: an estimate, chosen to sit between the
// measured ones around it. [S] true to life but shortened for a web page, where a visitor stays minutes, not hours.
//
// Scale: this cat's legs are 20 art pixels from hip to floor where a real cat's are about 25 cm, so 1 px = 1.25 cm.
// That puts its walk at 0.48 m/s with 1.2 strides a second, which is what cats of that leg length do.
export const CM = 1.25;
/** Metres (a second) to art pixels (a second). */
export const px = (m: number) => (m * 100) / CM;
/** A count per minute to milliseconds for one. */
const perMin = (n: number) => 60_000 / n;
export interface Spread { mid: number; k: number; min: number; max: number }
/** Something that varies: half the time below `mid`, with a long tail above it (log-normal), kept inside the range. */
const s = (mid: number, k: number, min: number, max: number): Spread => ({ mid, k, min, max });

export const REAL = {
  gait: {
    // [M] a comfortable walk is 0.54-0.74 m/s, 0.76-0.84 s a stride, paws down 55-60 % of it (PMC3701551); cats left
    //     alone walk at 0.53 +- 0.11 m/s, 0.21-0.72 (Galvez-Lopez 2011)
    walk: { mid: px(0.48), min: px(0.4), max: px(0.6) },
    // [M] stride time T = 0.54 / v^0.6 (Halbertsma 1983): 0.47 s and 59 cm at 1.25 m/s, a trot
    trot: px(1.25),
    // [E] a stalk is a slow, low walk with stops
    stalk: px(0.32),
    // [M] steady gallops were filmed at 3.1-4.1 m/s, a stride taking about 0.3 s and only 30 ms less at the fast end:
    //     cats go faster by reaching further, not by moving their legs faster (Norgren 1977, Halbertsma 1983)
    gallop: { max: px(3.5), stride: (v: number) => Math.max(270, Math.min(360, 300 - 30 * ((v - px(3.1)) / px(1)))) },
    // [E] 8 m/s2 up to speed and 5 down; hard but ordinary for a small quadruped on grippy ground
    accel: px(8), brake: px(5),
    /** [M] how much one stride's time differs from the next: 11-13 % (PMC3701551). Every action varies by this much. */
    vary: 0.11,
  },
  jump: {
    // [M] a jump is a free preparation and then a launch of about 150 ms (Zajac 1981); after that it's plain gravity
    launch: 150, g: px(9.81),
    // [M] forepaws land first and take more of the force than the hind paws (PMC6857581)
    /** [E] haunches wiggle about four times a second, for half a second to a second and a half. */
    wiggle: s(3, 0.35, 2, 6),
  },
  // [M] startle reaches the neck muscles in 6-12 ms and the ears move before the head has turned (Tollin 2009), so what
  //     shows as delay is the movement itself
  react: { startle: 30, notice: 180 },
  breath: {
    // [M] breaths a minute at home: 27 resting awake, 20-21 asleep (median of healthy cats)
    rest: 27, sleep: 21,
    // [E] after a hard run, falling back over half a minute or so
    run: 62, recover: 26_000,
    // [M] a purr runs through breathing in and out, each about 0.5-0.8 s (Schotz & Eklund 2011): these recordings have
    //     phases of 0.65-0.73 s
    purr: perMin(1) / (2 * 690),
    /** [E] the share of a breath spent breathing in. */
    inhale: 0.44,
  },
  blink: {
    // [M] 4.1 +- 2.7 a minute while watching something, far fewer when left alone; the lid drops in 25-30 ms and
    //     takes many times longer to rise (Gruart 1995)
    every: s(13_500, 0.6, 3500, 45_000), down: 28, shut: 60, up: 190,
    // [M] the slow blink of a relaxed cat: a few half-blinks, then eyes narrowed or shut for over half a second
    //     (Humphrey 2020, PMC7536207)
    slow: { halves: 2, half: 210, gap: 170, hold: s(950, 0.35, 550, 2200) },
  },
  // [E] a head turn of 40-60 degrees takes about 0.15 s; then the gaze stays put for a while
  head: { turn: 150, fix: s(2600, 0.6, 700, 9000) },
  // [E] ears flick now and then, twice as often in light sleep's twitchy quarter
  ear: { every: s(9000, 0.7, 1800, 40_000), flick: 150 },
  groom: {
    // [M] 1.4 +- 0.6 licks a second, the tongue on the fur for 63 mm at 220 mm/s (Noel & Hu 2018, PMC6298077); the
    //     0.71 s lick is in the drawings' own timing
    // [M] always the same order: lick the paw, wipe the face with it, over again, in bouts with short breaks
    licks: s(5, 0.35, 3, 9), wipes: s(1.6, 0.4, 1, 4), rounds: s(2.4, 0.35, 2, 5), pause: s(900, 0.5, 300, 3500),
  },
  // [M] 1.97 s with the mouth open, on average (Gallup 2016); in the drawings' own timing
  yawn: 1970,
  rest: {
    // [S] cats sleep or rest half the day and more, with naps of 50-113 minutes (median 78): here a minute stands for
    //     an hour or so, and the proportions between the postures are kept
    sit: s(8000, 0.45, 4000, 24_000), loaf: s(16_000, 0.4, 8000, 45_000), nap: s(34_000, 0.35, 20_000, 75_000),
    stand: s(1100, 0.5, 500, 3500), after: s(900, 0.4, 400, 2500),
  },
  voice: {
    // [M] adult cats hardly meow except at people, and hunt in silence; one call lasts 0.5-1.6 s at 300-1000 Hz
    //     (PMC7000907), as these recordings do
    /** [E] unless it's clicked, at least this long between two calls. */
    apart: 28_000,
  },
} as const;

/** A draw from a spread. */
export function draw(d: Spread, rand: () => number): number {
  const n = Math.sqrt(-2 * Math.log(1 - rand() * 0.999999)) * Math.cos(2 * Math.PI * rand());
  return Math.max(d.min, Math.min(d.max, d.mid * Math.exp(d.k * n)));
}
/** How fast to play an action this time: 1, give or take the measured variation. */
export function pace(rand: () => number): number {
  const n = (rand() + rand() + rand() - 1.5) * 2;    // roughly normal, never beyond 3
  return Math.max(0.78, Math.min(1.28, 1 + n * REAL.gait.vary));
}
