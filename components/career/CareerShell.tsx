"use client";
// The Career area frame: the opening of each page, the drawer, the letter that flies when you apply, and the question when you
// come back from a posting. What to do first is on the Today page.

import { usePathname } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { currentState, groupOf } from "@/lib/career/apply/states";
import { useApplications } from "@/lib/career/apply/store";
import { useMenu } from "@/lib/career/menu";
import { useFacts } from "@/lib/career/store";
import { initDocs } from "@/lib/career/docs";
import { watchTargetMigration } from "@/lib/career/apply/migrate";
import { PageHead } from "@/components/ui";
import { useLandscape } from "@/lib/landscape/store";
import { CareerDrawer } from "./Drawer";
import { DidYouApply } from "./discover/parts";
import { SendOff } from "./discover/SendOff";
import { useRuleRunner } from "@/lib/career/apply/actions";

const HEAD: Record<string, [string, string]> = {
  "/career": ["About you", "Facts about you, kept once. Resumes, portfolio and application forms are filled from these."], "/career/resumes": ["Resumes", "Your base resumes, and a version for each job you want."], "/career/profiles": ["Online profiles", "What recruiters see on LinkedIn, Naukri and GitHub, and what to change."],
  "/career/portfolio": ["Portfolio", "Your public site, built from your details. Save versions, make variants for different roles, and share a link."], "/career/discover/all": ["All open jobs", "Software jobs in India, from the companies’ own pages."], "/career/discover/elsewhere": ["Other sites", "Searches for your roles and cities on LinkedIn, Naukri and others, ready to open."],
};

export function CareerShell({ children }: { children: ReactNode }) {
  const own = useLandscape((x) => x.head), path = usePathname(), init = useFacts((s) => s.init), { states } = useCareerConfig(), rows = useApplications((s) => s.rows); // one job brings its own title
  useEffect(() => { init(); initDocs(); useApplications.getState().init(); return watchTargetMigration(); }, [init]);
  useRuleRunner();
  // the number beside Applications in the menu
  const applied = useMemo(() => Object.values(rows).filter((j) => !j.deleted && !["saved", "closed"].includes(groupOf(currentState(j, states), states))).length, [rows, states]);
  useEffect(() => { useMenu.setState({ applied }); }, [applied]);
  const rest = <><CareerDrawer /><SendOff /><DidYouApply /></>;
  // the portfolio editor takes the whole width, and these bring their own opening
  if (/^\/career\/(portfolio\/.|(settings|journey|today|discover|applications)$)/.test(path)) return <>{children}{rest}</>;
  const [title, sub] = HEAD[path] ?? HEAD["/career/" + path.split("/")[2]] ?? ["", ""];
  return <div><PageHead tall={path.startsWith("/career/discover") ? 34 : 44} title={own?.title ?? title} sub={own ? own.sub : sub} />{children}{rest}</div>;
}
