// Your details as text, without the code that makes PDFs, so pages that only compare can stay light.
import type { Fact } from "../types";

export const activeFacts = (rows: Record<string, Fact>) => Object.values(rows).filter((f) => f.status === "active").sort((a, b) => a.created - b.created);
export const factLines = (facts: Fact[]) => facts.filter((f) => ["experience", "project", "achievement", "skill"].includes(f.section)).map((f) => { const d = f.data as unknown as Record<string, unknown>; return [[d.role, d.org].filter(Boolean).join(", ") || d.name || d.text, d.description, ...((d.bullets as string[]) ?? []), ...((d.tech as string[])?.length ? [`Tech: ${(d.tech as string[]).join(", ")}`] : [])].filter(Boolean).join(" | "); });
