import { Soon } from "@/components/career/CareerShell";

export default function ResumesPage() {
  return <Soon title="Resume studio" phase="Coming in phase 2" points={[
    "A LaTeX editor with a live PDF preview, built in your browser (your resume never leaves your device).",
    "One base resume, pre-filled from My details, and variants for each job or team.",
    "Every version saved: compare, restore, and freeze the one you sent.",
    "An ATS check that shows the plain text a hiring system reads from your PDF.",
  ]} />;
}
