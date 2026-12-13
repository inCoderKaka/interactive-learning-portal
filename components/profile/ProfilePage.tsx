"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHead, Tabs } from "@/components/ui";
import { PrivacySettings } from "./PrivacySettings";

type Tab = "privacy";
const TABS: { id: Tab; label: string }[] = [{ id: "privacy", label: "Privacy" }];

export function ProfilePage() {
  const q = useSearchParams();
  const router = useRouter();
  const tab = (TABS.find((t) => t.id === q.get("tab"))?.id ?? "privacy") as Tab;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHead eyebrow="You" title="Your profile" sub="What Ascent knows about you, where each part came from, and who can see it." />
      <Tabs tabs={TABS} value={tab} onChange={(t) => router.replace(`/profile?tab=${t}`, { scroll: false })} />
      <div className="mt-6 card p-6">{tab === "privacy" && <PrivacySettings />}</div>
    </div>
  );
}
