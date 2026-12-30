"use client";
import { useParams } from "next/navigation";
import { JobNewResume } from "@/components/career/job/JobResume";
export default function Page() { const { id } = useParams<{ id: string }>(); return <JobNewResume id={id} />; }
