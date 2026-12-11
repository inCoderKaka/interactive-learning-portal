import type { ReactNode } from "react";
import { CareerShell } from "@/components/career/CareerShell";

export default function CareerLayout({ children }: { children: ReactNode }) {
  return <CareerShell>{children}</CareerShell>;
}
