"use client";
// React hooks for the resolved Career and Profile settings: components re-render when the user changes them.
import { useMemo } from "react";
import { useStore } from "../store";
import { resolveCareer, type CareerConfig } from "./config";
import { resolveProfile, type ProfileConfig } from "../profile/config";

export function useCareerConfig(): CareerConfig {
  const p = useStore((s) => s.settings.career);
  return useMemo(() => resolveCareer(p), [p]);
}

export function useProfileConfig(): ProfileConfig {
  const p = useStore((s) => s.settings.profile);
  return useMemo(() => resolveProfile(p), [p]);
}
