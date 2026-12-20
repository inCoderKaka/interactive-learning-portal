"use client";
// Your profile (req6 §3.8). What it may record is set in Settings → Privacy.
import { Suspense } from "react";
import { ProfilePage } from "@/components/profile/ProfilePage";

export default function Page() {
  return <Suspense><ProfilePage /></Suspense>;
}
