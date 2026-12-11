import { Soon } from "@/components/career/CareerShell";

export default function KeywordsPage() {
  return <Soon title="Keywords recruiters search for" phase="Coming in phase 3" points={[
    "Targets: the roles and teams you're aiming at, built from job descriptions you paste.",
    "A keyword list per target, ranked by how often it appears, with synonyms grouped (k8s = Kubernetes).",
    "A coverage grid: where each keyword appears in your resume, LinkedIn and Naukri, and where it's missing but you have proof.",
  ]} />;
}
