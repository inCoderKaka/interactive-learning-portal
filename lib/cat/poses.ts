// Key poses for the stills review (req6 §5.8 step 1). Each is a hand-set Pose; the motion step blends between them and
// drives the legs procedurally (gait.ts).
import { walk } from "./gait.ts";
import { STAND } from "./poses-base.ts";
import { solve, type LegPose, type Pose } from "./rig.ts";
import { toWorld, type V } from "./geom.ts";

export { STAND };

const SIT: Pose = {
  rump: [0, 9.8], withers: [12.6, 28.2], arch: 2.2, scapNear: -30, scapFar: -30, chest: 0.94,
  neck: 78, head: -6,
  tail: { base: 262, bend: 13, curl: 8 }, tailZ: "front",
  legs: {
    hn: { paw: [13.4, 0], low: 174, toe: 0 }, hf: { paw: [12.2, 0], low: 174 },
    fn: { paw: [18.6, 0], low: 94 }, ff: { paw: [17.2, 0], low: 94 },
  },
};

const LOAF: Pose = {
  rump: [0, 12.6], withers: [22, 13.4], arch: 2.6, scapNear: 70, scapFar: 70, chest: 0.98,
  neck: 46, head: -4, eye: 0.42,
  tail: { base: 250, bend: 9, curl: 6 }, tailZ: "front",
  legs: {
    hn: { paw: [10, 0], low: 176 }, hf: { paw: [9, 0], low: 176 },
    fn: { paw: [21.5, 1.1], low: 182, toe: 180 }, ff: { paw: [20.5, 1.1], low: 182, toe: 180 },
  },
};

const SLEEP: Pose = {
  rump: [0, 8.5], withers: [15.5, 9.4], arch: 8.5, scapNear: 80, scapFar: 80, chest: 0.95,
  neck: -12, head: -22, eye: 0, ears: 0.15,
  tail: { base: 268, bend: 11.5, curl: 4 }, tailZ: "front",
  legs: {
    hn: { paw: [9, 0.8], low: 178 }, hf: { paw: [8, 0.8], low: 178 },
    fn: { paw: [18, 0.9], low: 200, toe: 190 }, ff: { paw: [17, 0.9], low: 200, toe: 190 },
  },
};

const STRETCH: Pose = {
  rump: [0, 25.5], withers: [20.5, 14], arch: -1.4, scapNear: 66, scapFar: 66,
  neck: 30, head: 4, eye: 0.35, ears: 0.2,
  tail: { base: 118, bend: -6, curl: -10 },
  legs: {
    hn: { paw: [3.4, 0], low: 98 }, hf: { paw: [1.8, 0], low: 98 },
    fn: { paw: [39.5, 0], low: 172 }, ff: { paw: [37.5, 0], low: 172 },
  },
};

const sitWith = (over: Partial<Pose>, legs?: Partial<Pose["legs"]>): Pose => ({ ...SIT, ...over, legs: { ...SIT.legs, ...legs } });
const standWith = (over: Partial<Pose>, legs?: Partial<Pose["legs"]>): Pose => ({ ...STAND, ...over, legs: { ...STAND.legs, ...legs } });

/** Puts a front paw at a point given in head space (e.g. at the mouth), so grooming poses stay right when the head moves. */
function pawToHead(p: Pose, leg: "fn" | "ff", at: V, low: number, toe: number): Pose {
  const paw = toWorld(solve(p).headF, at);
  const lp: LegPose = { paw, low, toe };
  return { ...p, legs: { ...p.legs, [leg]: lp } };
}

const CROUCH: Pose = {
  rump: [0, 15.5], withers: [21.8, 12.2], arch: 0.8, scapNear: 58, scapFar: 58,
  neck: 22, head: -4, eye: 1, ears: 0,
  tail: { base: 196, bend: 1, curl: 22 },
  legs: {
    hn: { paw: [9.5, 0], low: 150 }, hf: { paw: [8.2, 0], low: 150 },
    fn: { paw: [27.3, 0], low: 120 }, ff: { paw: [25.8, 0], low: 120 },
  },
};

export const POSES: { id: string; name: string; note: string; pose: Pose; group: string }[] = [
  { group: "Reference", id: "stand", name: "Stand", note: "Weight on four legs, head level, tail low with the tip up.", pose: STAND },
  { group: "Walk", id: "walk-0", name: "Walk 1/4", note: "Left hind lands.", pose: walk(0) },
  { group: "Walk", id: "walk-1", name: "Walk 2/4", note: "Left fore lands.", pose: walk(0.25) },
  { group: "Walk", id: "walk-2", name: "Walk 3/4", note: "Right hind lands.", pose: walk(0.5) },
  { group: "Walk", id: "walk-3", name: "Walk 4/4", note: "Right fore lands.", pose: walk(0.75) },
  { group: "Resting", id: "sit", name: "Sit", note: "Tail wrapped round the paws.", pose: SIT },
  { group: "Resting", id: "loaf", name: "Loaf", note: "Paws tucked under, eyes half closed.", pose: LOAF },
  { group: "Resting", id: "sleep", name: "Sleep", note: "Curled crescent, tail toward the nose.", pose: SLEEP },
  { group: "Resting", id: "stretch", name: "Stretch (after waking)", note: "Both front paws reach far forward, chest low, rump high.", pose: STRETCH },
  { group: "Resting", id: "yawn", name: "Yawn", note: "Mouth wide, eyes shut, head tilted up.", pose: sitWith({ head: 22, neck: 74, jaw: 1, eye: 0, ears: 0.3 }) },
  { group: "Busy", id: "look", name: "Look around", note: "Head turned up and back, ears swivelled.", pose: sitWith({ head: 18, ears: 0.15, lookBack: true, neck: 92 }) },
  { group: "Busy", id: "groom", name: "Groom", note: "Licks a raised front paw.", pose: pawToHead(sitWith({ head: -28, neck: 64, eye: 0.15 }), "fn", [4.6, -1.2], 262, 120) },
  { group: "Busy", id: "sniff", name: "Smell the ground", note: "Head down, nose near the floor.", pose: standWith({ neck: -38, head: -52, withers: [28, 22.6] }) },
  { group: "Busy", id: "knead", name: "Knead", note: "One front paw pressing, the other lifted.", pose: sitWith({ eye: 0.3, head: -4 }, { fn: { paw: [20.5, 3.4], low: 120, toe: -30 } }) },
  { group: "Busy", id: "scratch", name: "Scratch", note: "Up on hind legs, front paws on the edge.", pose: {
    rump: [0, 11], withers: [6.5, 36], arch: -1.2, scapNear: -12, scapFar: -12, neck: 70, head: 6,
    tail: { base: 250, bend: -6, curl: -10 }, tailZ: "behind",
    legs: { hn: { paw: [5.2, 0], low: 112 }, hf: { paw: [3.8, 0], low: 112 }, fn: { paw: [23.5, 42], low: 230, toe: 85 }, ff: { paw: [23.2, 37.5], low: 230, toe: 85 } },
  } },
  { group: "Play", id: "pounce-crouch", name: "Pounce: crouch", note: "Low and still, rump up for the wiggle.", pose: CROUCH },
  { group: "Play", id: "pounce-leap", name: "Pounce: leap", note: "Stretched out in the air.", pose: {
    rump: [0, 20], withers: [26.5, 23], arch: -0.6, scapNear: 0, scapFar: 8, neck: 34, head: -10, ears: 0.1,
    tail: { base: 158, bend: -3, curl: 14 },
    legs: { hn: { paw: [-21.5, 10], low: 28, toe: -40 }, hf: { paw: [-20, 8.4], low: 28, toe: -40 }, fn: { paw: [43.5, 10], low: 150, toe: -40 }, ff: { paw: [42, 8], low: 150, toe: -40 } },
  } },
  { group: "Run", id: "gallop-gather", name: "Gallop: gathered", note: "Spine bunched, hind paws land ahead of the front paws.", pose: {
    rump: [0, 20.5], withers: [20, 21.5], arch: 5, scapNear: 0, scapFar: 6, neck: 40, head: -12, ears: 0.45,
    tail: { base: 172, bend: 2, curl: 8 },
    legs: { hn: { paw: [16, 0], low: 130 }, hf: { paw: [14, 1.4], low: 130 }, fn: { paw: [10.5, 3.2], low: 40, toe: -60 }, ff: { paw: [8.5, 4.8], low: 40, toe: -60 } },
  } },
  { group: "Run", id: "gallop-extend", name: "Gallop: extended", note: "Fully stretched, all four paws off the ground.", pose: {
    rump: [0, 21], withers: [28, 22.5], arch: -1, scapNear: -6, scapFar: 0, neck: 34, head: -12, ears: 0.45,
    tail: { base: 176, bend: 2, curl: 10 },
    legs: { hn: { paw: [-23, 7.5], low: 24, toe: -25 }, hf: { paw: [-21.5, 6], low: 24, toe: -25 }, fn: { paw: [44, 3.5], low: 160, toe: -20 }, ff: { paw: [42, 5], low: 160, toe: -20 } },
  } },
  { group: "Run", id: "startle", name: "Startle", note: "Ears back, crouched, before it bolts.", pose: { ...CROUCH, arch: 3.4, ears: 1, eye: 1, head: 4, neck: 40, tail: { base: 205, bend: -3, curl: 10 } } },
  { group: "Run", id: "look-back", name: "Look back", note: "After the run: glances back over its shoulder.", pose: standWith({ lookBack: true, head: -2, neck: 80 }) },
  { group: "Cursor", id: "swat-high", name: "Swat: high", note: "A front paw raised high, claws toward the cursor.", pose: sitWith({ head: 14, neck: 72, ears: 0.25 }, { fn: { paw: [29, 24], low: 205, toe: 30 } }) },
  { group: "Cursor", id: "swat-hook", name: "Swat: side hook", note: "A low sweeping hook with the other paw.", pose: sitWith({ head: -10, neck: 70, ears: 0.25 }, { ff: { paw: [28, 9], low: 175, toe: -10 } }) },
  { group: "Cursor", id: "meow", name: "Meow", note: "Sits, mouth open, then purrs while the cursor stays.", pose: sitWith({ head: 12, jaw: 0.55, eye: 0.8 }) },
  { group: "Facing you", id: "sit-front", name: "Sit, facing you", note: "The whole cat turned to the viewer: both eyes, nose, whiskers either side.", pose: sitWith({ yaw: 90 }) },
  { group: "Facing you", id: "sit-three", name: "Sit, three-quarters", note: "Half turned, eyes on you.", pose: sitWith({ yaw: 50, headYaw: 20 }) },
  { group: "Facing you", id: "stand-look", name: "Stand, looking at you", note: "Side on, head turned to the viewer.", pose: standWith({ headYaw: 65 }) },
  { group: "Facing you", id: "loaf-front", name: "Loaf, facing you", note: "Paws tucked, tail behind.", pose: { ...LOAF, yaw: 90 } },
];
