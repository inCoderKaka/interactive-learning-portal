"use client";
// Learn's own day: today's stops in order, what else is waiting in Learn, how the learning is going, and a question or two.
import { useMemo } from "react";
import { PlanNotice } from "@/components/PlanNotice";
import { Warmup } from "@/components/play/Warmup";
import { useStage } from "@/lib/landscape/store";
import { recentPages } from "@/lib/rounds";
import { Head } from "./Head";
import { Ask, NeedsYou, Numbers, Trail, Within } from "./parts";
import { useHome } from "./useHome";
import "./home.css";

export default function LearnToday() {
  const h = useHome(), warm = useMemo(() => recentPages(h.progress, 3, h.today).length > 0, [h.progress, h.today]);
  useStage(h.flags, h.scene);
  return (
    <div className="hm">
      <Head h={h} today tall={52} title={<>Learning<br />today</>} />
      {/* it says what changed in full here, so the list doesn't say it again */}
      {!h.isNew && <PlanNotice />}
      <div className="hm-two is-even"><Trail h={h} /><div className="grid content-start gap-[18px]"><NeedsYou needs={h.learn.filter((n) => n.id !== "news")} show={3} /><Within h={h} max={3} /></div></div>
      {!h.early && <Numbers h={h} only="learn" />}
      {/* the warm-up asks about what was finished in the last three days; without any, one question from further back */}
      {warm ? <Warmup compact /> : <Ask title={h.finished ? "From something you finished" : "One question"} />}
    </div>
  );
}
