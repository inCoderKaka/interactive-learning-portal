// Read by app/layout.tsx on the server, so it can't live in lib/visit.ts, which is browser code.
/** the same test as readVisit in lib/visit.ts, as text for the script that runs before the first paint */
export const VISIT_SCRIPT = `try{const h=document.documentElement;h.dataset.visit=sessionStorage.getItem("ascent:inside")==="1"||Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k))||/"status":"do(ne|ing)"/.test(localStorage.getItem("ascent:core:v1")||"")||/access_token=|error_description=/.test(location.hash)||/[?&]code=/.test(location.search)?"in":"new"}catch{}`;
