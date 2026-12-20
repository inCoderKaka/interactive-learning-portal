"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useProfile } from "@/lib/profile/useProfile";
import { PageHead, Tabs } from "@/components/ui";
import { CareerTab, LearningTab, OverviewTab, SkillsTab } from "./Tabs";
import { MistakesTab } from "./MistakesTab";
import { HabitsTab } from "./Behaviour";
import { useProfileConfig } from "@/lib/career/useConfig";
import { InterviewsTab, JobSearchTab } from "./Extras";
import { useBriefSync } from "./brief";

type Tab = "overview" | "career" | "skills" | "learning" | "mistakes" | "interviews" | "habits" | "jobs";
const ALL: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "career", label: "Career" }, { id: "skills", label: "Skills" },
  { id: "learning", label: "Learning" }, { id: "mistakes", label: "Mistakes" }, { id: "interviews", label: "Interviews" },
  { id: "habits", label: "Habits" }, { id: "jobs", label: "Job search" },
];

export function ProfilePage() {
  const q = useSearchParams();
  const router = useRouter();
  const { usage } = useProfileConfig();
  const TABS = ALL.filter((t) => t.id !== "habits" || usage); // Habits shows only while Usage insights is on
  // privacy moved to Settings; old links follow it
  useEffect(() => { if (q.get("tab") === "privacy") router.replace("/settings#privacy"); }, [q, router]);
  const tab = (TABS.find((t) => t.id === q.get("tab"))?.id ?? "overview") as Tab;
  const { model, mistakes, interviews } = useProfile();
  useBriefSync(model, mistakes);
  return (
    <div className="max-w-4xl">
      <PageHead eyebrow="You" title="Your profile" sub="What Ascent knows about you, where each part came from, and who can see it. Correct anything that's wrong." />
      <Tabs tabs={TABS} value={tab} onChange={(t) => router.replace(t === "overview" ? "/profile" : `/profile?tab=${t}`, { scroll: false })} />
      <div className="mt-6">
        {tab === "overview" && <OverviewTab model={model} mistakes={mistakes} />}
        {tab === "career" && <CareerTab />}
        {tab === "skills" && <SkillsTab model={model} />}
        {tab === "learning" && <LearningTab model={model} />}
        {tab === "mistakes" && <MistakesTab mistakes={mistakes} />}
        {tab === "interviews" && <InterviewsTab records={interviews} />}
        {tab === "jobs" && <JobSearchTab />}
        {tab === "habits" && <HabitsTab />}
      </div>
    </div>
  );
}
