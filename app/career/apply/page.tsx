"use client";
// The Apply tab was renamed Applications (req8, 2026-12-17): it tracks jobs you've applied to. Old links still work.
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function Go() {
  const router = useRouter(), q = useSearchParams();
  useEffect(() => { const s = q.toString(); router.replace(`/career/applications${s ? `?${s}` : ""}`); }, [router, q]);
  return null;
}
export default function ApplyRedirect() { return <Suspense><Go /></Suspense>; }
