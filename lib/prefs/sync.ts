// Per-key preference sync. Pure: no Supabase, no browser, so it runs under `npm test`.
//
// Each preference is one row of `user_prefs` (user_id, key, value, version, updated_at). Every key carries its own
// timestamp on both sides, so two devices that change different settings never overwrite each other, and a key
// this browser never touched (a default) never overwrites a saved one.

/** One stored preference as the database returns it. */
export interface PrefRow { key: string; value: unknown; version: number; updated_at: string }

/**
 * How one preference key is stored. `v` is the shape version written with the value. To change the shape of an
 * existing option, bump `v` and teach `migrate` to lift older values (it receives the stored version).
 * `normalize` repairs a value read back (merging nested defaults, upgrading retired ids); return undefined to reject it.
 */
export interface PrefSpec {
  v: number;
  migrate?: (value: unknown, from: number) => unknown;
  normalize?: (value: unknown, fallback: unknown) => unknown;
}

/** Local edit time (ms) per key. 0 or missing = never changed on this browser since sign-in, so the cloud wins. */
export type Stamps = Record<string, number>;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Default repair: drop values of the wrong type and fill missing fields of object defaults. */
export function defaultNormalize(value: unknown, fallback: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (fallback === undefined) return value; // optional setting: no default to check against
  if (Array.isArray(fallback)) return Array.isArray(value) ? value : undefined;
  if (isObj(fallback)) return isObj(value) ? { ...fallback, ...value } : undefined;
  return typeof value === typeof fallback ? value : undefined;
}

/** Read one stored row into a usable value, or undefined when it cannot be trusted. */
export function readRow(row: PrefRow, spec: PrefSpec, fallback: unknown): unknown {
  let value = row.value;
  if (spec.migrate && row.version < spec.v) value = spec.migrate(value, row.version);
  const fixed = defaultNormalize(value, fallback);
  return fixed === undefined || !spec.normalize ? fixed : spec.normalize(fixed, fallback);
}

export interface Merged<S> { settings: S; stamps: Stamps; push: (keyof S & string)[] }

/**
 * Newest wins, per key. Remote rows beat local values unless this browser changed the key later. Keys changed here
 * and missing or older in the cloud are returned in `push`. Rows for keys this client does not know (written by a
 * newer version) are left alone, both here and in the database.
 */
export function mergePrefs<S extends object>(
  local: S, stamps: Stamps, rows: PrefRow[], specs: Record<keyof S & string, PrefSpec>, defaults: S,
): Merged<S> {
  const settings = { ...local } as Record<string, unknown>;
  const next: Stamps = { ...stamps };
  const push: (keyof S & string)[] = [];
  const remote = new Map(rows.map((r) => [r.key, r]));
  for (const key of Object.keys(specs) as (keyof S & string)[]) {
    const spec = specs[key], at = stamps[key] ?? 0, row = remote.get(key);
    const rowAt = row ? new Date(row.updated_at).getTime() : -1;
    if (row && rowAt >= at && row.version <= spec.v) {
      const fallback = (defaults as Record<string, unknown>)[key];
      // null = the option was cleared (back to its default) on another device
      const value = row.value === null ? fallback : readRow(row, spec, fallback);
      if (value !== undefined || row.value === null) {
        settings[key] = value;
        next[key] = rowAt;
        continue;
      }
    }
    if (at > 0 && (!row || rowAt < at)) push.push(key);
  }
  return { settings: settings as S, stamps: next, push };
}

/** The row to upsert for one key. An unset optional value is stored as null. */
export const toRow = (userId: string, key: string, value: unknown, spec: PrefSpec, at: number) =>
  ({ user_id: userId, key, value: value ?? null, version: spec.v, updated_at: new Date(at || Date.now()).toISOString() });

/** Stamp only the keys that differ from the defaults: used once when a browser upgrades from the single-blob format. */
export function stampChanged<S extends object>(settings: S, defaults: S, at: number): Stamps {
  const out: Stamps = {};
  if (!at) return out;
  for (const [k, v] of Object.entries(settings)) if (JSON.stringify(v) !== JSON.stringify((defaults as Record<string, unknown>)[k])) out[k] = at;
  return out;
}
