"use client";
// One line on Today while an interview date is set (req5 §2.1): "Interview at Razorpay in 5 days → prep".

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { careerConfig } from "@/lib/career/config";
import { useApplications } from "@/lib/career/apply/store";
import { COMPANY_LIST } from "@/content/companies/registry";
import { daysBetween, todayISO } from "@/lib/srs";

export function CareerTodayLine() {
  const apps = useApplications((s) => s.rows);
  useEffect(() => { useApplications.getState().init(); }, []);
  const next = useMemo(() => {
    const today = todayISO();
    return Object.values(apps).filter((a) => !a.deleted && a.interviewAt && a.interviewAt >= today).sort((a, b) => a.interviewAt!.localeCompare(b.interviewAt!))[0];
  }, [apps]);
  if (!next?.interviewAt) return null;
  const days = daysBetween(todayISO(), next.interviewAt);
  if (days > careerConfig().countdownDays) return null;
  const co = COMPANY_LIST.find((c) => c.name.toLowerCase() === next.company.trim().toLowerCase());
  const when = days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return (
    <Link href={co ? `/learn/${co.qpage}` : "/career/apply"} className="flex items-center gap-2.5 rounded-xl border border-warn/30 bg-warn/5 px-4 py-2.5 text-[13.5px] text-warn hover:bg-warn/10">
      <CalendarClock size={15} />Interview at {next.company || next.role} {when} → prep
    </Link>
  );
}
