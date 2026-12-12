// The reference standing pose, shared by the gaits and the key poses.
import type { Pose } from "./rig.ts";

export const STAND: Pose = {
  rump: [0, 25.4], withers: [28, 24.4], arch: 1.4,
  neck: 64, head: -8,
  tail: { base: 246, bend: -9.5, curl: -12 },
  legs: {
    hn: { paw: [3.2, 0], low: 100 }, hf: { paw: [1.4, 0], low: 100 },
    fn: { paw: [31.6, 0], low: 96 }, ff: { paw: [30.0, 0], low: 96 },
  },
};
