// The reference standing pose, shared by the gaits and the key poses.
import type { Pose } from "./rig.ts";

export const STAND: Pose = {
  rump: [0, 25.2], withers: [24.5, 24.4], arch: 1.2,
  neck: 64, head: -8,
  tail: { base: 246, bend: -9.5, curl: -12 },
  legs: {
    hn: { paw: [3.2, 0], low: 100 }, hf: { paw: [1.4, 0], low: 100 },
    fn: { paw: [28.1, 0], low: 96 }, ff: { paw: [26.5, 0], low: 96 },
  },
};
