import type { Item } from "./types";
/** an exercise is upcoming once any page or exercise of its chapter has been opened */
export const isUpcoming = (i: Item, progress: Record<string, unknown>) => !!progress[i.id] || !!progress[`t-${i.topic}`] || Object.keys(progress).some((k) => k.startsWith("t-") && CH.get(k.slice(2)) === i.topic);
import { CHAPTER_OF } from "@/content/outline";
const CH = new Map(Object.entries(CHAPTER_OF));
