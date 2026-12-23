// When the sun rises and sets, worked out on the device from a rough position. Accurate to a minute or two, which is
// plenty for changing the light. (The formulas are the standard low-precision ones from the Astronomical Almanac.)
const RAD = Math.PI / 180, DAY = 864e5, J1970 = 2440588, J2000 = 2451545, TURN = 2 * Math.PI;
export interface SunDay { /** ms; null where the sun stays up or down all day */ rise: number | null; set: number | null; /** when it neither rises nor sets: is it up? */ up?: boolean }

/** sunrise and sunset of the solar day around a moment: the day whose noon is nearest */
export function sunDay(now: number, lat: number, lng: number): SunDay {
  const west = -lng * RAD, phi = lat * RAD, d = now / DAY - 0.5 + J1970 - J2000, n = Math.round(d - 0.0009 - west / TURN), at = (h: number) => 0.0009 + (h + west) / TURN + n;
  const M = (357.5291 + 0.98560028 * at(0)) * RAD, L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 102.9372) * RAD + Math.PI, dec = Math.asin(Math.sin(23.4397 * RAD) * Math.sin(L));
  const eq = 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L), ms = (j: number) => (j + J2000 + eq + 0.5 - J1970) * DAY, c = (Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (c > 1 || c < -1) return { rise: null, set: null, up: c < -1 };
  const set = ms(at(Math.acos(c))), noon = ms(at(0)); return { rise: noon * 2 - set, set };
}

export interface SunNow { light: boolean; /** the next time it changes */ next: number; rise: number | null; set: number | null; /** the time of day as one turn: 0 sunrise, 0.25 the middle of the day, 0.5 sunset, 0.75 the middle of the night */ phase: number }
export function sunNow(now: number, lat: number, lng: number): SunNow {
  const t = sunDay(now, lat, lng); if (t.rise === null || t.set === null) return { light: !!t.up, next: now + DAY / 4, rise: null, set: null, phase: t.up ? 0.25 : 0.75 };
  const light = now >= t.rise && now < t.set, next = now < t.rise ? t.rise : light ? t.set : sunDay(now + DAY, lat, lng).rise ?? now + DAY / 4;
  const dusk = light || now >= t.set ? t.set : sunDay(now - DAY, lat, lng).set ?? t.rise - DAY / 2, part = light ? (now - t.rise) / (t.set - t.rise) : (now - dusk) / (next - dusk);
  return { light, next, rise: t.rise, set: t.set, phase: Math.min(0.9999, (light ? 0 : 0.5) + part / 2) };
}
