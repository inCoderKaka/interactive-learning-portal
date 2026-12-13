"use client";
// Keeps the AI summary of you (lib/profile/brief.ts) up to date wherever the profile is computed: Today and Profile.
import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { useFacts } from "@/lib/career/store";
import { useProfileConfig } from "@/lib/career/useConfig";
import { buildBrief, storeBrief } from "@/lib/profile/brief";
import { careerSummary } from "@/lib/profile/career";
import type { ProfileModel } from "@/lib/profile/model";
import type { MistakeRow } from "@/lib/profile/useProfile";

export function useBriefSync(model: ProfileModel, mistakes: MistakeRow[]) {
  const { aiSummary } = useProfileConfig();
  const facts = useFacts((s) => s.facts);
  const lang = useStore((s) => s.settings.lang);
  useEffect(() => { useFacts.getState().init(); }, []);
  const career = useMemo(() => careerSummary(Object.values(facts)), [facts]);
  useEffect(() => { storeBrief(aiSummary, aiSummary ? buildBrief(model, mistakes, career, { cpp: "C++", java: "Java", python: "Python", javascript: "JavaScript" }[lang] ?? lang) : ""); }, [aiSummary, model, mistakes, career, lang]);
}
