"use client";
// What "/" shows: the landing page, for strangers only, or Home. Someone signed in always gets Home, and so does someone who
// has started something in this browser without an account. Anyone else gets the landing page on every new visit, until
// they choose to go in (or open any page of the app), and Home for the rest of that visit. The script in app/layout.tsx gives the same answer before the first paint, as data-visit on <html>.
import { create } from "zustand";

export type Visit = "in" | "new";
const INSIDE = "ascent:inside";
/** null until the browser has been asked: the server can't know */
export const useVisit = create<{ visit: Visit | null }>(() => ({ visit: null }));

const inside = () => { try { return sessionStorage.getItem(INSIDE) === "1"; } catch { return false; } };
/** is an account saved in this browser? Supabase keeps its session under sb-<project>-auth-token */
const account = () => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { return false; } };
/** has something been started or finished in this browser? Read as text: it is only a yes or no, and it runs before the app */
const begun = () => { try { return /"status":"do(ne|ing)"/.test(localStorage.getItem("ascent:core:v1") ?? ""); } catch { return false; } };
/** coming back from Google or from the link in a confirmation email: the session is still on its way */
const arriving = () => /access_token=|error_description=/.test(location.hash) || /[?&]code=/.test(location.search);
const say = (visit: Visit) => { document.documentElement.dataset.visit = visit; useVisit.setState({ visit }); };

export const readVisit = () => say(inside() || account() || begun() || arriving() ? "in" : "new");
/** go into the app, signed in or not */
export function goIn() { try { sessionStorage.setItem(INSIDE, "1"); } catch { /* private mode: it lasts until the page is reloaded */ } say("in"); }
/** Supabase has said whether there is a session. An account whose session couldn't be refreshed (no network) still counts */
export const settleVisit = (signedIn: boolean) => say(signedIn || inside() || account() || begun() ? "in" : "new");
/** signed out: the next visit to "/" starts at the landing page again */
export function goOut() { try { sessionStorage.removeItem(INSIDE); } catch { /* nothing was kept */ } say("new"); }
