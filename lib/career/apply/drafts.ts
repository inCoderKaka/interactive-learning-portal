// Follow-up and thank-you notes without an AI key (req8 feature 4): short templates filled from the job. Copy-only;
// Ascent never sends anything. Pure module.

export interface DraftJob { company: string; role: string; appliedOn?: string; interviewAt?: string; notes?: string }

/** An interviewer's or recruiter's first name from your notes ("Interviewer: Priya", "spoke to Rahul"). */
export function contactName(notes = ""): string | undefined {
  const w = notes.match(/\b(?:interviewer|recruiter|hiring manager|spoke (?:to|with)|met|call with)\s*[:\-–]?\s*([A-Za-z][a-z]+)/i)?.[1];
  return w && /^[A-Z]/.test(w) ? w : undefined;
}

const pretty = (iso?: string) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" }) : "");

export function followUpTemplate(j: DraftJob, me = ""): string {
  const hi = contactName(j.notes) ? `Hi ${contactName(j.notes)},` : "Hi there,";
  return [`Subject: Following up on my application for ${j.role || "the role"}`, "", hi, "",
    `I applied for the ${j.role || "open"} role at ${j.company}${j.appliedOn ? ` on ${pretty(j.appliedOn)}` : ""} and wanted to check where things stand. I'm still very interested: the work your team does lines up well with what I've been building, and I'd welcome a chance to talk.`,
    "", "If it would help, I'm happy to share more about my recent work. Thank you for your time.", "", "Best regards,", me].join("\n").trim();
}

export function thankYouTemplate(j: DraftJob, me = ""): string {
  const name = contactName(j.notes);
  return [`Subject: Thank you: ${j.role || "interview"} at ${j.company}`, "", name ? `Hi ${name},` : "Hi there,", "",
    `Thank you for taking the time to speak with me${j.interviewAt ? ` on ${pretty(j.interviewAt)}` : ""} about the ${j.role || ""} role. I enjoyed the conversation and learning more about the team's work, and it made me more excited about the chance to join ${j.company}.`.replace(/ {2,}/g, " "),
    "", "Please let me know if there's anything else I can share.", "", "Best regards,", me].join("\n").trim();
}
