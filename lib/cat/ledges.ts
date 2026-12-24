// Edges that only a drawing knows about: the 3D room paints its desk and shelves on a canvas, so it says here where they
// are on the screen, for the cat to find. In CSS pixels from the element's top left corner.
export interface Ledge { name: string; x0: number; x1: number; y: number }
export const ledges = new WeakMap<Element, readonly Ledge[]>();
