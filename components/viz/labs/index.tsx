"use client";
import Api from "./Api";
import Bits from "./Bits";
import Data from "./Data";
import Growth from "./Growth";
import HashLab from "./HashLab";

const LABS: Record<string, () => React.ReactNode> = { "hash-table": HashLab, "growth-race": Growth, "bit-switches": Bits, "data-shapes": Data, "api-styles": Api };
export function Lab({ id }: { id: string }) { const C = LABS[id]; return C ? <C /> : null; }
