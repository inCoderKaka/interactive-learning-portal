import type { Design } from "@/lib/types";

/** What lists, plans and links need of a design question. */
export type DesignHead = Pick<Design, "id" | "area" | "topic" | "title" | "tier" | "est" | "prompt" | "extra" | "prereqs">;
export const headOf = ({ id, area, topic, title, tier, est, prompt, extra, prereqs }: Design): DesignHead => ({ id, area, topic, title, tier, est, prompt, ...(extra && { extra }), ...(prereqs && { prereqs }) });
