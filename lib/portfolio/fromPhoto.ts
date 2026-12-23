// "Draw me from a photo": the owner's own AI model looks at a photo they picked and chooses the parts of the drawing. The
// result is only ever a drawing made of our parts, and the photo itself is not kept anywhere.
import { describeImage } from "@/lib/interview/providers/llm";
import type { Settings } from "@/lib/types";
import { HAIR, HAIR_COLOURS, readParts, SKIN, TOPS, type PersonLook } from "./person";

/** at most 768 pixels, so it goes quickly and carries no camera details */
async function small(file: Blob): Promise<Blob> { const b = await createImageBitmap(file), k = Math.min(1, 768 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close(); return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error("That picture could not be read."))), "image/jpeg", 0.85)); }

export async function fromPhoto(settings: Settings, photo: Blob): Promise<PersonLook> {
  return readParts(await describeImage(settings, await small(photo), `This is a photo the user took of themselves, for a simple cartoon of them. Choose the closest cartoon parts. Do not say who it is. Answer with JSON only:
{"hair": one of ${JSON.stringify(HAIR)} (what is on the head: "bald" for none, "cap", "scarf" for a headscarf, "turban"),
"hairColour": the closest of ${JSON.stringify(HAIR_COLOURS)} (for a cap, scarf or turban: its own colour as #rrggbb),
"skin": the closest of ${JSON.stringify(SKIN)}, "glasses": true or false, "beard": true or false, "top": one of ${JSON.stringify(TOPS)}}
If there is no person in the picture, answer {"person": false}.`));
}
