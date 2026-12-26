"use client";
// Home for someone who has gone in: common to Learn and Career, and part of neither. On the first day it is the same for
// everyone (First.tsx); after that it is the version they picked, or the one set on the admin page (lib/looks/catalogue.ts,
// kind "home-page"). What to do today in each place is on that place's own page: LearnToday.tsx and CareerToday.tsx.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useStage, type Scene } from "@/lib/landscape/store";
import { useHomePage } from "./Head";
import { useHome, type HomeData } from "./useHome";
import PickUp from "./versions/PickUp";
import "./home.css";

const wait = () => <div className="h-screen" />;
const First = dynamic(() => import("./First"), { loading: wait });
const VERSIONS: Record<string, React.ComponentType<{ h: HomeData }>> = { pickup: PickUp, climb: dynamic(() => import("./versions/Progress"), { loading: wait }), places: dynamic(() => import("./versions/Launchpad"), { loading: wait }), daily: dynamic(() => import("./versions/Daily"), { loading: wait }) };
// Learn doesn't carry the career code: this brings it along once the page is up
const HuntFeed = dynamic(() => import("./HuntFeed"), { ssr: false });
/** the whole mountain, from far enough to belong to no page of it; today's stops are still on it */
const WHOLE: Scene = { kind: "whole", on: "learn" };

export default function Today() {
  const h = useHome(), id = useHomePage(), View = h.isNew ? First : VERSIONS[id] ?? PickUp;
  useStage(h.flags, WHOLE);
  return (
    <>
      <View h={h} />
      <HuntFeed />
      {!h.user && <p className="mt-8 text-[15px] text-mute">You’re using Ascent without an account, and your work is kept in this browser. <Link href="/login?new" className="font-medium text-accent hover:underline">Create an account</Link> or <Link href="/welcome" className="font-medium text-accent hover:underline">read about Ascent</Link>.</p>}
    </>
  );
}
