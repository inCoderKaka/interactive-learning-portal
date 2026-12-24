// Names as a visitor needs them: "Acme India Pvt Ltd" is Acme, "Engineer 2 (Full Stack)" is an Engineer 2.
// Pure module (no aliases) so `node --test` can run it.
export const orgName = (o: string) => o.replace(/\b(india|pvt|private|ltd|limited|inc|llp|llc)\b\.?/gi, "").replace(/\s+/g, " ").replace(/[\s,]+$/, "").trim() || o;
export const roleName = (r: string) => r.replace(/\s*\(.*?\)/g, "").trim() || r;
/** "Orbit: Job Search Helper" → "Orbit": the line under it says what it is */
export const shortName = (n: string) => { const m = n.match(/^([^:–—]{3,24})\s*[:–—]\s+\S/); return m ? m[1].trim() : n; };
