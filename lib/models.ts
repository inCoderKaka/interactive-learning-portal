// Gemini model ids that Google retired or closed to new keys, and what to use instead.
// Since 2026-12-01 Google answers new keys with 404 for gemini-2.5-flash ("no longer available to new
// users") and routes old keys to gemini-3.5-flash-lite; gemini-2.5-pro routes to gemini-3.8-flash.
// Settings saved before then still name the old ids, so every Gemini call goes through these helpers.

export const GEMINI_DEFAULT = "gemini-3.5-flash-lite";
export const GEMINI_SMALL = "gemini-3.5-flash-lite";
export const GEMINI_STRONG = "gemini-3.8-flash";
/** GA Live model with no thinking step (lowest turn latency); supports speechConfig.languageCode. */
export const GEMINI_LIVE_DEFAULT = "gemini-3.8-live";

/** The current replacement for a retired Gemini text model id; anything else comes back unchanged. */
export function upgradeGeminiModel(id: string): string {
  const m = id.trim().replace(/^models\//, "");
  if (!m || /audio|live|tts|image|embedding|transcribe/.test(m)) return m;
  if (/^gemini-(?:1\.0|1\.5|2\.0|2\.5)-pro/.test(m)) return GEMINI_STRONG;
  if (/^gemini-(?:1\.0|1\.5|2\.0|2\.5)-flash/.test(m)) return GEMINI_DEFAULT;
  if (/^gemini-(?:1\.0-)?pro$/.test(m)) return GEMINI_STRONG;
  return m;
}

/** The current replacement for a retired Gemini Live (realtime) model id. */
export function upgradeGeminiLiveModel(id: string): string {
  const m = id.trim().replace(/^models\//, "");
  if (!m) return GEMINI_LIVE_DEFAULT;
  // 2.0 Live, the half-cascade previews and the September 2025 native-audio preview are retired or degraded
  if (/^gemini-2\.0|half-cascade|native-audio-(?:dialog|preview-0[0-9]-2025)|^gemini-live-2\.5-flash-preview/.test(m)) return GEMINI_LIVE_DEFAULT;
  return m;
}

/** Older Live models (2.x native audio) reject speechConfig.languageCode and use thinkingBudget. */
export const isLegacyLiveModel = (m: string) => /(?:^|-)2\.[05]-|live-2\.5/.test(m);
