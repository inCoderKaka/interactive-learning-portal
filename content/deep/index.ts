import type { Deep } from "./types";
import { advancedGraphs } from "./dsa/advanced-graphs";
import { complexity } from "./dsa/complexity";
import { arraysHashing } from "./dsa/arrays-hashing";
import { linear } from "./dsa/linear";
import { searchLists } from "./dsa/search-lists";
import { treesHeaps } from "./dsa/trees-heaps";
import { graphsCore } from "./dsa/graphs-core";
import { dp } from "./dsa/dp";
import { greedyMath } from "./dsa/greedy-math";
import { stringsStructures } from "./dsa/strings-structures";
import { notes as n_advanced_graphs } from "./dsa/notes/advanced-graphs";
import { notes as n_complexity } from "./dsa/notes/complexity";
import { notes as n_arrays_hashing } from "./dsa/notes/arrays-hashing";
import { notes as n_linear } from "./dsa/notes/linear";
import { notes as n_search_lists } from "./dsa/notes/search-lists";
import { notes as n_trees_heaps } from "./dsa/notes/trees-heaps";
import { notes as n_graphs_core } from "./dsa/notes/graphs-core";
import { notes as n_dp } from "./dsa/notes/dp";
import { notes as n_greedy_math } from "./dsa/notes/greedy-math";
import { notes as n_strings_structures } from "./dsa/notes/strings-structures";

import { foundations } from "./hld/foundations";
import { notes as n_hld_foundations } from "./hld/notes/foundations";

import { networking } from "./hld/networking";
import { notes as n_hld_networking } from "./hld/notes/networking";

import { traffic } from "./hld/traffic";
import { notes as n_hld_traffic } from "./hld/notes/traffic";

import { caching } from "./hld/caching";
import { notes as n_hld_caching } from "./hld/notes/caching";

import { databases } from "./hld/databases";
import { notes as n_hld_databases } from "./hld/notes/databases";

import { replication } from "./hld/replication";
import { notes as n_hld_replication } from "./hld/notes/replication";

import { partitioning } from "./hld/partitioning";
import { notes as n_hld_partitioning } from "./hld/notes/partitioning";

import { transactions } from "./hld/transactions";
import { notes as n_hld_transactions } from "./hld/notes/transactions";

import { messaging } from "./hld/messaging";
import { notes as n_hld_messaging } from "./hld/notes/messaging";

import { streams } from "./hld/streams";
import { notes as n_hld_streams } from "./hld/notes/streams";

import { protection } from "./hld/protection";
import { notes as n_hld_protection } from "./hld/notes/protection";

import { storage } from "./hld/storage";
import { notes as n_hld_storage } from "./hld/notes/storage";

import { ops } from "./hld/ops";
import { notes as n_hld_ops } from "./hld/notes/ops";

import { security } from "./hld/security";
import { notes as n_hld_security } from "./hld/notes/security";

import { multiregion } from "./hld/multiregion";
import { notes as n_hld_multiregion } from "./hld/notes/multiregion";

import { papers } from "./hld/papers";
import { notes as n_hld_papers } from "./hld/notes/papers";

import { framework } from "./lld/framework";
import { notes as n_lld_framework } from "./lld/notes/framework";

import { oop } from "./lld/oop";
import { notes as n_lld_oop } from "./lld/notes/oop";

import { patterns1 } from "./lld/patterns1";
import { notes as n_lld_patterns1 } from "./lld/notes/patterns1";

import { patterns2 } from "./lld/patterns2";
import { notes as n_lld_patterns2 } from "./lld/notes/patterns2";

import { quality } from "./lld/quality";
import { notes as n_lld_quality } from "./lld/notes/quality";

import { concurrency } from "./lld/concurrency";
import { notes as n_lld_concurrency } from "./lld/notes/concurrency";

import { concurrency2 } from "./lld/concurrency2";
import { notes as n_lld_concurrency2 } from "./lld/notes/concurrency2";

import { math } from "./ai/math";
import { notes as n_ai_math } from "./ai/notes/math";

import { basics } from "./ai/basics";
import { notes as n_ai_basics } from "./ai/notes/basics";

import { data } from "./ai/data";
import { notes as n_ai_data } from "./ai/notes/data";

import { classic } from "./ai/classic";
import { notes as n_ai_classic } from "./ai/notes/classic";

import { metrics } from "./ai/metrics";
import { notes as n_ai_metrics } from "./ai/notes/metrics";

import { nn } from "./ai/nn";
import { notes as n_ai_nn } from "./ai/notes/nn";

import { pytorch } from "./ai/pytorch";
import { notes as n_ai_pytorch } from "./ai/notes/pytorch";

import { cnn } from "./ai/cnn";
import { notes as n_ai_cnn } from "./ai/notes/cnn";

import { embeddings } from "./ai/embeddings";
import { notes as n_ai_embeddings } from "./ai/notes/embeddings";

import { recsys } from "./ai/recsys";
import { notes as n_ai_recsys } from "./ai/notes/recsys";

import { tokens } from "./ai/tokens";
import { notes as n_ai_tokens } from "./ai/notes/tokens";

import { transformers } from "./ai/transformers";
import { notes as n_ai_transformers } from "./ai/notes/transformers";

import { llmtrain } from "./ai/llmtrain";
import { notes as n_ai_llmtrain } from "./ai/notes/llmtrain";

import { alignment } from "./ai/alignment";
import { notes as n_ai_alignment } from "./ai/notes/alignment";

import { reasoning } from "./ai/reasoning";
import { notes as n_ai_reasoning } from "./ai/notes/reasoning";

import { finetune } from "./ai/finetune";
import { notes as n_ai_finetune } from "./ai/notes/finetune";

import { decoding } from "./ai/decoding";
import { notes as n_ai_decoding } from "./ai/notes/decoding";

import { inference } from "./ai/inference";
import { notes as n_ai_inference } from "./ai/notes/inference";

import { prompting } from "./ai/prompting";
import { notes as n_ai_prompting } from "./ai/notes/prompting";

import { retrieval } from "./ai/retrieval";
import { notes as n_ai_retrieval } from "./ai/notes/retrieval";

import { agents } from "./ai/agents";
import { notes as n_ai_agents } from "./ai/notes/agents";

import { multimodal } from "./ai/multimodal";
import { notes as n_ai_multimodal } from "./ai/notes/multimodal";

import { evalsafety } from "./ai/evalsafety";
import { notes as n_ai_evalsafety } from "./ai/notes/evalsafety";

import { production } from "./ai/production";
import { notes as n_ai_production } from "./ai/notes/production";

import { sysdesign } from "./ai/sysdesign";
import { notes as n_ai_sysdesign } from "./ai/notes/sysdesign";

import { rnn } from "./ai/rnn";
import { notes as n_ai_rnn } from "./ai/notes/rnn";

import { biases } from "./craft/biases";
import { notes as n_craft_biases } from "./craft/notes/biases";

import { hiring } from "./craft/hiring";
import { notes as n_craft_hiring } from "./craft/notes/hiring";

import { search } from "./craft/search";
import { notes as n_craft_search } from "./craft/notes/search";

import { situations } from "./craft/situations";
import { notes as n_craft_situations } from "./craft/notes/situations";

import { situations2 } from "./craft/situations2";
import { notes as n_craft_situations2 } from "./craft/notes/situations2";

import { rounds } from "./craft/rounds";
import { notes as n_craft_rounds } from "./craft/notes/rounds";

import { behavioural } from "./craft/behavioural";
import { notes as n_craft_behavioural } from "./craft/notes/behavioural";

import { offers } from "./craft/offers";
import { notes as n_craft_offers } from "./craft/notes/offers";

import { coGoogle } from "./craft/co-google";
import { notes as n_craft_co_google } from "./craft/notes/co-google";

import { coAmazon } from "./craft/co-amazon";
import { notes as n_craft_co_amazon } from "./craft/notes/co-amazon";

import { coMeta } from "./craft/co-meta";
import { notes as n_craft_co_meta } from "./craft/notes/co-meta";

import { coMsft } from "./craft/co-msft";
import { notes as n_craft_co_msft } from "./craft/notes/co-msft";

import { coAppleNetflix } from "./craft/co-apple-netflix";
import { notes as n_craft_co_apple_netflix } from "./craft/notes/co-apple-netflix";

import { coBanks } from "./craft/co-banks";
import { notes as n_craft_co_banks } from "./craft/notes/co-banks";

import { coBigtech } from "./craft/co-bigtech";
import { notes as n_craft_co_bigtech } from "./craft/notes/co-bigtech";

import { coProductAi } from "./craft/co-product-ai";
import { notes as n_craft_co_product_ai } from "./craft/notes/co-product-ai";

import { coIndia } from "./craft/co-india";
import { notes as n_craft_co_india } from "./craft/notes/co-india";

import { coTrading } from "./craft/co-trading";
import { notes as n_craft_co_trading } from "./craft/notes/co-trading";

import { qxBig1 } from "./craft/qx-big1";
import { notes as n_craft_qx_big1 } from "./craft/notes/qx-big1";

import { qxBig2 } from "./craft/qx-big2";
import { notes as n_craft_qx_big2 } from "./craft/notes/qx-big2";

import { qxBig3 } from "./craft/qx-big3";
import { notes as n_craft_qx_big3 } from "./craft/notes/qx-big3";

import { qxMore } from "./craft/qx-more";
import { notes as n_craft_qx_more } from "./craft/notes/qx-more";

import { qxProduct } from "./craft/qx-product";
import { notes as n_craft_qx_product } from "./craft/notes/qx-product";

import { qxIndia } from "./craft/qx-india";
import { notes as n_craft_qx_india } from "./craft/notes/qx-india";

import { qxTrading } from "./craft/qx-trading";
import { notes as n_craft_qx_trading } from "./craft/notes/qx-trading";

import { qxTrends } from "./craft/qx-trends";
import { notes as n_craft_qx_trends } from "./craft/notes/qx-trends";

import { frontend } from "./hld/frontend";
import { notes as n_hld_frontend } from "./hld/notes/frontend";

import { orchestration } from "./ai/orchestration";
import { notes as n_ai_orchestration } from "./ai/notes/orchestration";

import { qxPrep } from "./craft/qx-prep";
import { notes as n_craft_qx_prep } from "./craft/notes/qx-prep";

const NOTES: Record<string, string> = { ...n_craft_qx_prep, ...n_ai_orchestration, ...n_hld_frontend, ...n_craft_qx_trends, ...n_craft_qx_trading, ...n_craft_qx_india, ...n_craft_qx_product, ...n_craft_qx_more, ...n_craft_qx_big3, ...n_craft_qx_big2, ...n_craft_qx_big1, ...n_craft_co_trading, ...n_craft_co_india, ...n_craft_co_product_ai, ...n_craft_co_bigtech, ...n_craft_co_banks, ...n_craft_co_apple_netflix, ...n_craft_co_msft, ...n_craft_co_meta, ...n_craft_co_amazon, ...n_craft_co_google, ...n_craft_offers, ...n_craft_behavioural, ...n_craft_rounds, ...n_craft_situations2, ...n_craft_situations, ...n_craft_search, ...n_craft_hiring, ...n_craft_biases, ...n_ai_rnn, ...n_ai_sysdesign, ...n_ai_production, ...n_ai_evalsafety, ...n_ai_multimodal, ...n_ai_agents, ...n_ai_retrieval, ...n_ai_prompting, ...n_ai_inference, ...n_ai_decoding, ...n_ai_finetune, ...n_ai_reasoning, ...n_ai_alignment, ...n_ai_llmtrain, ...n_ai_transformers, ...n_ai_tokens, ...n_ai_recsys, ...n_ai_embeddings, ...n_ai_cnn, ...n_ai_pytorch, ...n_ai_nn, ...n_ai_metrics, ...n_ai_classic, ...n_ai_data, ...n_ai_basics, ...n_ai_math, ...n_lld_concurrency2, ...n_lld_concurrency, ...n_lld_quality, ...n_lld_patterns2, ...n_lld_patterns1, ...n_lld_oop, ...n_lld_framework, ...n_hld_papers, ...n_hld_multiregion, ...n_hld_security, ...n_hld_ops, ...n_hld_storage, ...n_hld_protection, ...n_hld_streams, ...n_hld_messaging, ...n_hld_transactions, ...n_hld_partitioning, ...n_hld_replication, ...n_hld_databases, ...n_hld_caching, ...n_hld_traffic, ...n_hld_networking, ...n_hld_foundations, ...n_advanced_graphs, ...n_complexity, ...n_arrays_hashing, ...n_linear, ...n_search_lists, ...n_trees_heaps, ...n_graphs_core, ...n_dp, ...n_greedy_math, ...n_strings_structures };

const BODIES: Record<string, Deep> = {
  ...qxPrep,
  ...orchestration,
  ...frontend,
  ...qxTrends,
  ...qxTrading,
  ...qxIndia,
  ...qxProduct,
  ...qxMore,
  ...qxBig3,
  ...qxBig2,
  ...qxBig1,
  ...coTrading,
  ...coIndia,
  ...coProductAi,
  ...coBigtech,
  ...coBanks,
  ...coAppleNetflix,
  ...coMsft,
  ...coMeta,
  ...coAmazon,
  ...coGoogle,
  ...offers,
  ...behavioural,
  ...rounds,
  ...situations2,
  ...situations,
  ...search,
  ...hiring,
  ...biases,
  ...rnn,
  ...sysdesign,
  ...production,
  ...evalsafety,
  ...multimodal,
  ...agents,
  ...retrieval,
  ...prompting,
  ...inference,
  ...decoding,
  ...finetune,
  ...reasoning,
  ...alignment,
  ...llmtrain,
  ...transformers,
  ...tokens,
  ...recsys,
  ...embeddings,
  ...cnn,
  ...pytorch,
  ...nn,
  ...metrics,
  ...classic,
  ...data,
  ...basics,
  ...math,
  ...concurrency2,
  ...concurrency,
  ...quality,
  ...patterns2,
  ...patterns1,
  ...oop,
  ...framework,
  ...papers,
  ...multiregion,
  ...security,
  ...ops,
  ...storage,
  ...protection,
  ...streams,
  ...messaging,
  ...transactions,
  ...partitioning,
  ...replication,
  ...databases,
  ...caching,
  ...traffic,
  ...networking,
  ...foundations,
  ...complexity,
  ...arraysHashing,
  ...linear,
  ...searchLists,
  ...treesHeaps,
  ...graphsCore,
  ...dp,
  ...greedyMath,
  ...stringsStructures,
  ...advancedGraphs,
};

/** Every written subtopic body (with its cheat-sheet notes), keyed by subtopic id. Used by scripts and tests; pages load lazily via files.ts. */
export const DEEP: Record<string, Deep> = Object.fromEntries(Object.entries(BODIES).map(([id, d]) => [id, NOTES[id] ? { ...d, notes: NOTES[id] } : d]));
