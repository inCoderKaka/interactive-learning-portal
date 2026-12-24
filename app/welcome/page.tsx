// The landing page at an address of its own, for links from outside: it opens for everyone, signed in or not.
import type { Metadata } from "next";
import Welcome from "@/components/welcome/Welcome";

export const metadata: Metadata = { title: "Ascent: learn, practise and get the job", alternates: { canonical: "/welcome" } };
export default function Page() { return <Welcome />; }
