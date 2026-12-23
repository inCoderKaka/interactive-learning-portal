/**
 * A whole small website under load: people, a load balancer, servers, a cache and a database. Sliders set the traffic
 * and the size of each part; clicking a part breaks it. Work is counted as amounts rather than single requests, which
 * keeps it smooth at any rate. Three rules make it fail the way real ones do:
 *   - a server has a fixed number of workers, and a worker waiting for the database can't do anything else
 *   - the load balancer needs three seconds to notice a dead server, and until then keeps sending it people
 *   - a full queue turns people away, and a wait of over two seconds counts as a failure
 */
export const DT = 0.05, CPU = 500, WORKERS = 60, QMAX = 400, DBQ = 1500, SPOT = 3, MAX = 8;
export type Knobs = { rate: number; servers: number; hit: number; db: number };
export type Broken = { down: boolean[]; cache: boolean; slow: boolean; spike: boolean };
export type St = { t: number; q: number[]; gone: number[]; dbq: number; ok: number; bad: number; lat: number; dbUse: number; use: number[]; okS: number[]; latS: number[]; n: number };
export const fresh = (): St => ({ t: 0, q: Array(MAX).fill(0), gone: Array(MAX).fill(0), dbq: 0, ok: 0, bad: 0, lat: 0.02, dbUse: 0, use: Array(MAX).fill(0), okS: [], latS: [], n: 0 });
export const BROKEN: Broken = { down: Array(MAX).fill(false), cache: false, slow: false, spike: false }, START: Knobs = { rate: 900, servers: 3, hit: 0.8, db: 600 };

export function run(s: St, k: Knobs, b: Broken) {
  const rate = k.rate * (b.spike ? 3 : 1), hit = b.cache ? 0 : k.hit, dbCap = k.db * (b.slow ? 0.2 : 1), dbWait = 0.008 + s.dbq / dbCap, hold = 0.005 + (1 - hit) * dbWait;
  let ok = 0, bad = 0, wait = 0, through = 0;
  for (let i = 0; i < k.servers; i++) s.gone[i] = b.down[i] ? s.gone[i] + DT : 0;
  const sent = Array.from({ length: k.servers }, (_, i) => i).filter((i) => s.gone[i] < SPOT), each = sent.length ? (rate * DT) / sent.length : 0;
  if (!sent.length) bad += rate * DT;
  // what a server gets through is limited by its processor, or by its workers when each request takes long
  const cap = Math.min(CPU, WORKERS / hold); let toDb = 0;
  for (let i = 0; i < k.servers; i++) {
    const inn = sent.includes(i) ? each : 0;
    if (b.down[i]) { bad += inn + s.q[i]; s.q[i] = 0; s.use[i] = 0; continue; }
    const room = QMAX - s.q[i], take = Math.min(room, inn); bad += inn - take; s.q[i] += take;
    const done = Math.min(s.q[i], cap * DT); s.q[i] -= done; s.use[i] = done / (cap * DT); toDb += done * (1 - hit);
    const w = s.q[i] / cap + hold; wait += w * done; through += done; if (w > 2) bad += done; else ok += done;
  }
  const lost = Math.max(0, s.dbq + toDb - DBQ); s.dbq += toDb - lost; const did = Math.min(s.dbq, dbCap * DT); s.dbq -= did; bad += lost; ok = Math.max(0, ok - lost);
  const mix = 0.12; s.dbUse += (did / (dbCap * DT) - s.dbUse) * mix; s.ok += (ok / DT - s.ok) * mix; s.bad += (bad / DT - s.bad) * mix; if (through > 0) s.lat += (wait / through - s.lat) * mix; // of those who got an answer, however late
  s.t += DT; if (++s.n % 4 === 0) { s.okS.push((100 * s.ok) / Math.max(1, s.ok + s.bad)); s.latS.push(s.lat * 1000); if (s.okS.length > 90) { s.okS.shift(); s.latS.shift(); } }
}

/** one sentence on what is holding the site back */
export function why(s: St, k: Knobs, b: Broken): [string, "ok" | "warn" | "bad"] {
  const up = Array.from({ length: k.servers }, (_, i) => i).filter((i) => !b.down[i]), rate = k.rate * (b.spike ? 3 : 1), hit = b.cache ? 0 : k.hit, dbCap = k.db * (b.slow ? 0.2 : 1), need = Math.round(rate * (1 - hit)), noticing = s.gone.some((g, i) => i < k.servers && g > 0 && g < SPOT);
  if (!s.n) return ["Press Play. Then change one thing at a time, or click a part to break it.", "ok"];
  if (!up.length) return ["Every server is down, so everyone gets an error. Nothing behind them matters now.", "bad"];
  if (noticing) return ["The load balancer hasn't noticed yet. It still sends people to the dead server, and they get errors.", "bad"];
  if (need > dbCap * 0.98 && s.dbq > 40) return [`The database is the limit. It's asked for ${need} reads a second and manages ${Math.round(dbCap)}. ${b.cache ? "With the cache gone, every request reaches it." : "Workers wait for it, so more servers won't help."}${s.lat > 2 ? " Answers now take over two seconds, so people have already given up." : ""}`, "bad"];
  if (s.q.some((q, i) => i < k.servers && q > 60)) return [`The servers are the limit: ${Math.round(rate / up.length)} requests a second each, and one can do about ${CPU}. Queues grow until people are turned away.`, "bad"];
  if (s.dbUse > 0.8) return [`It holds, but the database is ${Math.round(s.dbUse * 100)}% busy. A small bump in traffic would tip it over.`, "warn"];
  if (rate / up.length > CPU * 0.8) return ["It holds, but the servers are nearly full. Losing one now would take the others down too.", "warn"];
  if (b.down.some((d, i) => d && i < k.servers)) return ["A server is down and nobody notices, because the others have room for its share. That spare room is what you pay for.", "ok"];
  return ["All is well: every part has room to spare.", "ok"];
}
