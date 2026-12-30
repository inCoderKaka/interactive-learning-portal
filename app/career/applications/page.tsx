import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Applications } from "@/components/career/apply/Applications";
// one job used to open here as ?job=ID; it has a page of its own now
export default async function Page({ searchParams }: { searchParams: Promise<{ job?: string }> }) { const { job } = await searchParams; if (job) redirect(`/career/jobs/${encodeURIComponent(job)}`); return <Suspense><Applications /></Suspense>; }
