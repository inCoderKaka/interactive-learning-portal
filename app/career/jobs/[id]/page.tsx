"use client";
import { useParams } from "next/navigation";
import { Kit } from "@/components/career/job/Kit";
export default function Page() { const { id } = useParams<{ id: string }>(); return <Kit key={id} id={id} />; }
