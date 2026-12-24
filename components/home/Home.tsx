"use client";
// "/": the landing page for someone who isn't signed in, Today for everyone else (lib/visit.ts)
import dynamic from "next/dynamic";
import { useVisit } from "@/lib/visit";

const Welcome = dynamic(() => import("@/components/welcome/Welcome")), Today = dynamic(() => import("./Today"));
export default function Home() { return useVisit((s) => s.visit) === "in" ? <Today /> : <Welcome />; }
