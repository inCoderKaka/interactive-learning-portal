"use client";
// Your profile (req6 §3.8). Tabs are added as each delivery step lands; Privacy holds the profile settings.
import { Suspense } from "react";
import { ProfilePage } from "@/components/profile/ProfilePage";

export default function Page() {
  return <Suspense><ProfilePage /></Suspense>;
}
