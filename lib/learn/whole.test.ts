import assert from "node:assert/strict";
import test from "node:test";
import { BROKEN, START, fresh, run, why, type Broken, type Knobs, type St } from "./whole.ts";

const go = (s: St, sec: number, k: Partial<Knobs> = {}, b: Partial<Broken> = {}) => { for (let i = 0; i < sec * 20; i++) run(s, { ...START, ...k }, { ...BROKEN, ...b }); return (100 * s.ok) / (s.ok + s.bad); };
const dead = BROKEN.down.map((_, i) => i === 0);

test("the system starts healthy", () => { const s = fresh(); assert.ok(go(s, 20) > 99.9); assert.ok(s.lat < 0.1); assert.equal(why(s, START, BROKEN)[1], "ok"); });
test("losing one server hurts only until the load balancer notices", () => { const s = fresh(); go(s, 10); assert.ok(go(s, 2, {}, { down: dead }) < 80); assert.ok(go(s, 10, {}, { down: dead }) > 99.5); });
test("losing the cache brings the site down, and more servers don't bring it back", () => { const a = fresh(), b = fresh(); go(a, 5); go(b, 5); assert.ok(go(a, 30, {}, { cache: true }) < 80); assert.ok(go(b, 30, { servers: 8 }, { cache: true }) < 80); assert.match(why(b, { ...START, servers: 8 }, { ...BROKEN, cache: true })[0], /database is the limit/); });
test("it recovers once the cache is back", () => { const s = fresh(); go(s, 30, {}, { cache: true }); assert.ok(go(s, 40) > 99); });
test("too few servers is told apart from a slow database", () => { const s = fresh(); go(s, 20, { rate: 2000, servers: 2, hit: 0.95 }); assert.match(why(s, { ...START, rate: 2000, servers: 2, hit: 0.95 }, BROKEN)[0], /servers are the limit/); });
test("nothing runs away at the ends of the sliders", () => { for (const rate of [100, 4000]) for (const servers of [1, 8]) for (const hit of [0, 0.95]) for (const db of [200, 3000]) { const s = fresh(), g = go(s, 30, { rate, servers, hit, db }, { spike: true }); assert.ok(g >= 0 && g <= 100 && Number.isFinite(s.lat), JSON.stringify({ rate, servers, hit, db, g, lat: s.lat })); } });
test("when nobody is served, the wait shows why", () => { const s = fresh(); go(s, 30, {}, { cache: true }); assert.ok(s.lat > 2); assert.match(why(s, START, { ...BROKEN, cache: true })[0], /given up/); });
