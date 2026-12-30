import { redirect } from "next/navigation";
// Find jobs became Discover (req11, 2026-12-30). Old links still work.
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) { redirect((await searchParams).view === "search" ? "/career/discover/elsewhere" : "/career/discover"); }
