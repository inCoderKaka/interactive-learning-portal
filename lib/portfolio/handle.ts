// Custom portfolio addresses, /u/<handle> (req6 P16). The rules mirror the database constraints in
// supabase/migrations/20261216000000_portfolio_handles.sql; the database is the final word.

/** 3–30 characters: lowercase letters, digits and hyphens, not starting or ending with a hyphen. */
export const HANDLE_RE = /^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$/;
export const HANDLE_LIMIT = 3;

export const RESERVED_HANDLES = new Set([
  "admin", "administrator", "api", "app", "ascent", "auth", "billing", "career", "design", "docs", "feedback",
  "help", "home", "interviews", "learn", "login", "logout", "me", "mock", "new", "notes", "null", "official",
  "p", "play", "portfolio", "privacy", "problem", "profile", "progress", "review", "roadmap", "root", "security",
  "settings", "signin", "signup", "staff", "support", "system", "team", "terms", "test", "u", "undefined", "user",
  "www",
]);

/** What someone typed, as a handle: lowercased, spaces and underscores to hyphens, other characters dropped. */
export function normalizeHandle(s: string): string {
  return s.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-{2,}/g, "-");
}

/** Why a handle can't be used, in plain words, or null if it's fine (availability is checked separately). */
export function handleProblem(h: string): string | null {
  if (h.length < 3) return "Use at least 3 characters.";
  if (h.length > 30) return "Use at most 30 characters.";
  if (!HANDLE_RE.test(h) || h.includes("--")) return "Use lowercase letters, digits and single hyphens, not at the start or end.";
  if (RESERVED_HANDLES.has(h)) return "That address is reserved.";
  return null;
}

export const handleUrl = (h: string) => `${typeof window === "undefined" ? "" : window.location.origin}/u/${h}`;
