import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sunDay, sunNow } from "./sun.ts";

const near = (ms: number | null, iso: string, min = 4) => assert.ok(ms !== null && Math.abs(ms - Date.parse(iso)) < min * 60e3, `${ms && new Date(ms).toISOString()} should be about ${iso}`);
// well-known values: Bengaluru in June, London and Sydney in December
test("sunrise and sunset match known times", () => {
  const blr = sunDay(Date.parse("2026-06-21T06:30:00Z"), 12.97, 77.59); near(blr.rise, "2026-06-21T00:24:00Z"); near(blr.set, "2026-06-21T13:18:00Z");
  const lon = sunDay(Date.parse("2026-12-21T12:00:00Z"), 51.5, -0.13); near(lon.rise, "2026-12-21T08:04:00Z"); near(lon.set, "2026-12-21T15:53:00Z");
  const syd = sunDay(Date.parse("2026-12-21T02:00:00Z"), -33.87, 151.21); near(syd.rise, "2026-12-20T18:41:00Z"); near(syd.set, "2026-12-21T09:05:00Z");
});
test("day between sunrise and sunset, night after, and the next change is always ahead", () => {
  for (const [lat, lng] of [[20.6, 79], [51.5, -0.1], [37.8, -122.4], [-33.9, 151.2], [-36.8, 174.8]]) for (let h = 0; h < 72; h++) {
    const now = Date.parse("2026-12-20T00:00:00Z") + h * 36e5, s = sunNow(now, lat, lng); assert.ok(s.next > now && s.next - now < 864e5, `${lat},${lng} at ${h}`); assert.notEqual(sunNow(s.next + 6e4, lat, lng).light, s.light);
  }
});
test("polar day and night don't break it", () => { assert.equal(sunNow(Date.parse("2026-06-21T12:00:00Z"), 78, 15).light, true); assert.equal(sunNow(Date.parse("2026-12-21T12:00:00Z"), 78, 15).light, false); });
test("the time of day runs once round from sunrise to sunrise, in step with the light", () => {
  const t = sunDay(Date.parse("2026-12-20T06:30:00Z"), 20.6, 79), at = (ms: number) => sunNow(ms, 20.6, 79).phase, close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} should be about ${b}`);
  close(at(t.rise! + 1000), 0); close(at((t.rise! + t.set!) / 2), 0.25); close(at(t.set! + 1000), 0.5); close(at(t.set! + 12.95 / 2 * 36e5), 0.75); close(at(t.rise! - 6e4), 1);
  let was = at(t.rise! + 1000); for (let m = 10; m < 23.8 * 60; m += 10) { const now = t.rise! + 1000 + m * 6e4, p = at(now); assert.ok(p > was, `${m} minutes after sunrise`); assert.equal(sunNow(now, 20.6, 79).light, p < 0.5); was = p; }
  assert.equal(sunNow(Date.parse("2026-06-21T12:00:00Z"), 78, 15).phase, 0.25); assert.equal(sunNow(Date.parse("2026-12-21T12:00:00Z"), 78, 15).phase, 0.75);
});
test("every time zone a browser can name has a position, old names included", () => {
  const z = JSON.parse(readFileSync(new URL("./zones.gen.json", import.meta.url), "utf8")) as Record<string, [number, number]>; for (const n of ["Asia/Calcutta", "Asia/Kolkata", "Europe/London", "America/New_York", "Asia/Katmandu"]) assert.ok(z[n], n);
  const missing = Intl.supportedValuesOf("timeZone").filter((n) => !z[n] && !/^(Etc|UTC|GMT)/.test(n)); assert.deepEqual(missing, []);
});
