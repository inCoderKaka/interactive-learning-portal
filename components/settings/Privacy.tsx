"use client";
// Settings → Privacy. Loaded on its own, because it counts everything your profile holds.
import { useProfile } from "@/lib/profile/useProfile";
import { PrivacyPanel } from "@/components/profile/PrivacyTab";

export default function Privacy() {
  const { model } = useProfile();
  return <PrivacyPanel model={model} />;
}
