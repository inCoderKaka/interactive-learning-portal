/** Widget ids served by components/viz/labs (kept apart so pages can check an id without loading the widgets). */
export const LAB_TITLES: Record<string, string> = {
  "hash-table": "A hash table is a row of lockers",
  "growth-race": "How long would it take?",
  "bit-switches": "A number is a row of switches",
  "data-shapes": "The same order, stored five ways",
  "api-styles": "One screen, three ways to ask for it",
};
export const LAB_IDS = new Set(Object.keys(LAB_TITLES));
