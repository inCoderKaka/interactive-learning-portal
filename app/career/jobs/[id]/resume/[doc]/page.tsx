"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { JobResume } from "@/components/career/job/JobResume";
export default function Page() { const { id, doc } = useParams<{ id: string; doc: string }>(); return <Suspense><JobResume id={id} doc={doc} /></Suspense>; }
