/** Every step player by id. The frames live in algos-by-topic/; a player loads them only when a page shows one. */
import { ARRAY_ALGOS } from "./algos-by-topic/arrays.ts";
import { CHOICE_ALGOS } from "./algos-by-topic/dp.ts";
import { GRAPH_ALGOS } from "./algos-by-topic/graphs.ts";
import { NUMBER_ALGOS } from "./algos-by-topic/numbers.ts";
import { SEARCH_TREE_ALGOS } from "./algos-by-topic/search-trees.ts";
import { STACK_LIST_ALGOS } from "./algos-by-topic/stacks-lists.ts";
import { TECHNIQUE_A } from "./algos-by-topic/techniques-a.ts";
import { TECHNIQUE_B } from "./algos-by-topic/techniques-b.ts";
import { SYSTEM_ALGOS } from "./algos-by-topic/systems.ts";
import type { Algo } from "./types";

export const ALGOS: Record<string, Algo> = { ...ARRAY_ALGOS, ...STACK_LIST_ALGOS, ...SEARCH_TREE_ALGOS, ...GRAPH_ALGOS, ...CHOICE_ALGOS, ...NUMBER_ALGOS, ...TECHNIQUE_A, ...TECHNIQUE_B, ...SYSTEM_ALGOS };
