"use client";
// Home for someone who has gone in. On the first day it is the same for everyone (First.tsx); after that it is the version
// they picked, or the one set on the admin page (lib/looks/catalogue.ts, kind "home-page").
import dynamic from "next/dynamic";
import Link from "next/link";
import { useStage } from "@/lib/landscape/store";
import { PlanNotice } from "@/components/PlanNotice";
import { useHomePage } from "./Head";
import { useHome, type HomeData } from "./useHome";
import PickUp from "./versions/PickUp";
import "./home.css";

const wait = () => <div className="h-screen" />;
const First = dynamic(() => import("./First"), { loading: wait });
const VERSIONS: Record<string, React.ComponentType<{ h: HomeData }>> = { pickup: PickUp, climb: dynamic(() => import("./versions/Progress"), { loading: wait }), places: dynamic(() => import("./versions/Launchpad"), { loading: wait }), daily: dynamic(() => import("./versions/Daily"), { loading: wait }) };
// Learn doesn't carry the career code: this brings it along once the page is up
const HuntFeed = dynamic(() => import("./HuntFeed"), { ssr: false });

export default function Today() {
  const h = useHome(), id = useHomePage(), View = h.isNew ? First : VERSIONS[id] ?? PickUp;
  useStage(h.flags, h.scene);
  return (
    <>
      {!h.isNew && <PlanNotice className="mb-6" />}
      <View h={h} />
      <HuntFeed />
      {!h.user && <p className="mt-8 text-[15px] text-mute">You’re using Ascent without an account, and your work is kept in this browser. <Link href="/login?new" className="font-medium text-accent hover:underline">Create an account</Link> or <Link href="/welcome" className="font-medium text-accent hover:underline">read about Ascent</Link>.</p>}
    </>
  );
}
