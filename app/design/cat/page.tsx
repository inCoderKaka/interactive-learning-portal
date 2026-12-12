// The cat stills review (req6 §5.8 step 1): every key pose, large, in light and dark, drawn by the rig on the server at
// build time. Motion work starts only after these drawings are approved.
import { draw, rigShapes } from "@/lib/cat/rig";
import { POSES } from "@/lib/cat/poses";
import { CatReview } from "./Review";

export const metadata = { title: "Cat stills · Design review" };

export default function CatStills() {
  const poses = POSES.map((p) => ({
    id: p.id, name: p.name, note: p.note, group: p.group,
    d: draw(p.pose),
    smooth: draw(p.pose, { fur: false }),
    rig: rigShapes(p.pose) as { g: [number, number][]; r?: number[] }[],
  }));
  // small sizes get a heavier line so it doesn't thin out
  const small = { fur: draw(POSES[0].pose, { weight: 1.35 }), smooth: draw(POSES[0].pose, { weight: 1.35, fur: false }) };
  return <CatReview poses={poses} small={small} />;
}
