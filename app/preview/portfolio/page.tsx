"use client";
// The page inside the editor's preview frame: it draws whatever portfolio the editor sends, exactly as visitors get it.
// It accepts messages from this site only and saves nothing.
import { useEffect, useState } from "react";
import { PortfolioView } from "@/components/portfolio/View";
import { isPortfolioContent, normalize, type PortfolioContent } from "@/lib/portfolio/model";

export default function Page() {
  const [c, setC] = useState<PortfolioContent | null>(null);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === "ascent:portfolio" && isPortfolioContent(e.data.content)) setC(normalize(e.data.content)); };
    addEventListener("message", on);
    if (window.parent !== window) window.parent.postMessage({ type: "ascent:portfolio-ready" }, location.origin);
    return () => removeEventListener("message", on);
  }, []);
  return c ? <PortfolioView content={c} showToggle /> : null;
}
