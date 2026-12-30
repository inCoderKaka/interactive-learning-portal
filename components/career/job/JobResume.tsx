"use client";
// A job's resume, and making one for it: pages of their own under the job, so Back always returns to the job.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useDocs } from "@/lib/career/docs";
import { useFacts } from "@/lib/career/store";
import { btnClass } from "@/components/ui";
import { NewResume } from "../studio/NewResume";
import { ResumeView, useOpen } from "../studio/Studio";
import { Gone, Loading, useJob } from "./Kit";

const Back = ({ id, name }: { id: string; name: string }) => <Link href={`/career/jobs/${id}`} className="chip inline-flex h-10 w-fit items-center gap-1.5 px-4 text-[14.5px] font-medium"><ArrowLeft size={15} />{name}</Link>;
export function JobResume({ id, doc: docId }: { id: string; doc: string }) {
  useOpen(); const doc = useDocs((s) => s.rows[docId]), docsReady = useDocs((s) => s.ready), factsReady = useFacts((s) => s.ready), { j, ready } = useJob(id, "The resume for this job"), router = useRouter(), kw = useSearchParams().get("kw");
  if (!ready || !docsReady || !factsReady) return <Loading />;
  if (!j) return <Gone />;
  return (
    <div className="grid grid-cols-1 gap-4"><Back id={id} name={j.company || j.role || "The job"} />
      {!doc || doc.deleted ? <div className="card grid max-w-xl justify-items-start gap-3 p-6"><p className="text-[15px] text-mute">This resume isn&apos;t here any more.</p><Link href={`/career/jobs/${id}/new-resume`} className={btnClass("primary")}>Create one for this job</Link></div>
        : <ResumeView key={doc.id} doc={doc} kw={kw} job={id} home={`/career/jobs/${id}`} onSelect={(d) => router.replace(`/career/jobs/${id}/resume/${d}`)} />}
    </div>
  );
}
export function JobNewResume({ id }: { id: string }) {
  useOpen(); const docsReady = useDocs((s) => s.ready), { j, ready } = useJob(id, "A resume for this job"), router = useRouter();
  if (!ready || !docsReady) return <Loading />;
  if (!j) return <Gone />;
  // it takes this page's place in the history, so Back from the finished resume is the job
  return <NewResume job={j} onDone={(d) => router.replace(`/career/jobs/${id}/resume/${d}`)} back={{ href: `/career/jobs/${id}`, label: j.company || j.role || "The job" }} />;
}
