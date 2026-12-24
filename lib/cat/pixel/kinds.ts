// What the pixel cat can do and the furs it comes in: the light part, safe to import anywhere (the sprite table isn't).
export const PIXEL_BEHAVIOURS = ["walk", "sit", "loaf", "look", "groom", "swish", "pounce", "yawn", "sleep", "play", "roll"] as const;
export type PixelBehaviour = (typeof PIXEL_BEHAVIOURS)[number];

// Each fur is its own ready-made atlas (public/cat/<fur>.webp, same drawings, other palette), so the page never has to
// read pixels back from a canvas, which browsers that resist fingerprinting scramble.
export const FURS = ["ginger-tabby", "grey-tabby", "tuxedo", "cream", "brown-tabby", "white-brown", "white-black"] as const;
export type Fur = (typeof FURS)[number];
/** Name, main colour and marking colour (for the swatch). */
export const FUR: Record<Fur, { name: string; base: string; mark: string }> = {
  "ginger-tabby": { name: "Ginger", base: "#f28e2f", mark: "#cd6016" },
  "grey-tabby": { name: "Grey", base: "#a5a3af", mark: "#706f7a" },
  tuxedo: { name: "Tuxedo", base: "#3a3a45", mark: "#fcf7ec" },
  cream: { name: "Cream", base: "#efd6b0", mark: "#d0a87b" },
  "brown-tabby": { name: "Brown tabby", base: "#e3b05f", mark: "#77471c" },
  "white-brown": { name: "White and brown", base: "#f5eee1", mark: "#a06a42" },
  "white-black": { name: "White and black", base: "#f1ede4", mark: "#45403d" },
};
/** The fur nearest to a line cat's coat. */
export const furFor = (coat?: string): Fur => (coat === "leopard" ? "brown-tabby" : (FURS as readonly string[]).includes(coat ?? "") ? (coat as Fur) : "ginger-tabby");
