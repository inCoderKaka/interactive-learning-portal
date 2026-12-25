// After one question, the next one like it: same lesson first, then the rest of the chapter. Pure, so it can be tested.
import type { Item, Progress } from "./types";

export interface NextQuestion { item?: Item; left: number; total: number; where: "lesson" | "chapter" }

/** `pageOf` names the lesson a question sits on. `items` is in the order the course lists them. */
export function nextQuestion(items: Item[], progress: Record<string, Progress>, id: string, pageOf: (i: Item) => string | undefined): NextQuestion | null {
  const me = items.find((i) => i.id === id);
  if (!me) return null;
  const all = items.filter((i) => i.topic === me.topic && (i.kind === "problem" || i.kind === "design") && (!i.optional || i.id === id));
  const page = pageOf(me), here = all.filter((i) => pageOf(i) === page);
  const after = (l: Item[]) => {
    const at = l.findIndex((i) => i.id === id), turn = [...l.slice(at + 1), ...l.slice(0, Math.max(0, at))];
    return turn.find((i) => i.id !== id && progress[i.id]?.status !== "done");
  };
  const near = after(here), far = near ? undefined : after(all), l = near || !far ? here : all;
  return { item: near ?? far, left: l.filter((i) => i.id !== id && progress[i.id]?.status !== "done").length, total: l.length, where: near || !far ? "lesson" : "chapter" };
}
