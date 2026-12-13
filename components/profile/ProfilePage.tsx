"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useProfile } from "@/lib/profile/useProfile";
import { PageHead, Tabs } from "@/components/ui";
import { CareerTab, LearningTab, OverviewTab, SkillsTab } from "./Tabs";
import { PrivacyTab } from "./PrivacyTab";

type Tab = "overview" | "career" | "skills" | "learning" | "privacy";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "career", label: "Career" }, { id: "skills", label: "Skills" },
  { id: "learning", label: "Learning" }, { id: "privacy", label: "Privacy" },
];

export function ProfilePage() {
  const q = useSearchParams();
  const router = useRouter();
  const tab = (TABS.find((t) => t.id === q.get("tab"))?.id ?? "overview") as Tab;
  const { model } = useProfile();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHead eyebrow="You" title="Your profile" sub="What Ascent knows about you, where each part came from, and who can see it. Correct anything that's wrong." />
      <Tabs tabs={TABS} value={tab} onChange={(t) => router.replace(t === "overview" ? "/profile" : `/profile?tab=${t}`, { scroll: false })} />
      <div className="mt-6">
        {tab === "overview" && <OverviewTab model={model} />}
        {tab === "career" && <CareerTab />}
        {tab === "skills" && <SkillsTab model={model} />}
        {tab === "learning" && <LearningTab model={model} />}
        {tab === "privacy" && <PrivacyTab model={model} />}
      </div>
    </div>
  );
}
