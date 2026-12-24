"use client";
// The visitor's side of a shared portfolio: the page, the password form, and the "not found" page.
import { useState } from "react";
import { loadPublic, type Credit } from "@/lib/portfolio/public";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { CreditLine } from "./Credit";
import type { Source } from "./shows/run";
import { PortfolioView } from "./View";

export function PublicPortfolio({ content, credit, source }: { content: PortfolioContent; credit: Credit; source?: Source }) {
  return <PortfolioView content={content} source={source} showToggle footer={credit ? <CreditLine credit={credit} /> : undefined} />;
}

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="grid min-h-dvh place-items-center bg-[#fbfaf7] px-6 text-[#1c1c1f]" style={{ colorScheme: "light" }}>
    <div className="w-full max-w-sm text-center">{children}</div>
  </div>
);

export function PublicMissing() {
  return <Frame><h1 className="text-xl font-semibold">Portfolio not found</h1><p className="mt-2 text-[14px] text-[#5f5f66]">This link may be wrong, expired, or no longer shared.</p></Frame>;
}

/** The password form for a protected link, reached by token (/p/…) or by custom address (/u/…). */
export function PasswordGate({ token, handle }: { token?: string; handle?: string }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [content, setContent] = useState<{ content: PortfolioContent; credit: Credit } | null>(null);
  if (content) return <PublicPortfolio {...content} source={{ ...(handle ? { handle } : { token: token ?? "" }), password: pw }} />;
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    const r = await loadPublic(handle ? { handle } : { token: token ?? "" }, { password: pw }).catch(() => null);
    setBusy(false);
    if (r && !("locked" in r)) setContent({ content: r.content, credit: r.credit });
    else setErr(r ? "That password isn't right." : "This link isn't available any more.");
  };
  return (
    <Frame>
      <h1 className="text-xl font-semibold">This portfolio is password-protected</h1>
      <form onSubmit={go} className="mt-5 grid gap-2.5">
        <label htmlFor="pf-pw" className="sr-only">Password</label>
        <input id="pf-pw" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" className="h-11 rounded-xl border border-[#e6e3dc] bg-white px-3 text-[15px] outline-none focus:border-[#3d63dd]" />
        {err && <p role="alert" className="text-[13px] text-[#b42318]">{err}</p>}
        <button disabled={busy || !pw} className="h-11 rounded-xl bg-[#1c1c1f] text-[14px] font-medium text-white disabled:opacity-50">{busy ? "Checking…" : "View portfolio"}</button>
      </form>
    </Frame>
  );
}
