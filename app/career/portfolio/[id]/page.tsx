"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PortfolioEditor } from "@/components/portfolio/Editor";
export default function Page() { const { id } = useParams<{ id: string }>(); return <Suspense><PortfolioEditor id={id} /></Suspense>; }
