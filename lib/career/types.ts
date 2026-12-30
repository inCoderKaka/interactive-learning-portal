// Career "My details" (req5 C2, req6 R1): one row per fact, each with where it came from and whether it is still current.
// Facts are never edited in place by imports: a newer version supersedes the old row, so an import can be undone.

export type FactSection =
  | "basics" | "experience" | "project" | "skill" | "education" | "achievement" | "certification" | "link"
  | "publication" | "language" | "other"
  | "apply" | "answer";

export type FactSource = "resume" | "linkedin-zip" | "linkedin-pdf" | "portfolio" | "github" | "paste" | "user";

/** One field of the basics card or the apply facts: a fact each, so each field has its own source and history. */
export interface FieldData { field: string; value: string }
/** `description` is the paragraph that introduces a role (what the team or product is), kept apart from the bullets. */
/** `type` is how the person was employed (EMPLOYMENT), shown beside the place: recruiters look for it. */
export interface ExperienceData { org: string; role: string; start: string; end: string; type?: string; location?: string; description?: string; bullets: string[]; tech: string[] }
/** `links` holds every link after the main `url`, one "Label: address" string each (Live, Code, API, Report…). */
export interface ProjectData { name: string; description: string; url?: string; links?: string[]; tech: string[]; bullets: string[]; start?: string; end?: string; stars?: number }
export interface SkillData { name: string; category?: string; level?: string }
export interface EducationData { school: string; degree: string; field?: string; start: string; end: string; grade?: string; location?: string }
export interface AchievementData { text: string }
export interface CertificationData { name: string; issuer?: string; date?: string; url?: string; grade?: string }
export interface LinkData { label: string; url: string }
export interface PublicationData { title: string; venue?: string; date?: string; url?: string; authors?: string; description?: string }
/** A spoken language (programming languages are skills). */
export interface LanguageData { name: string; level?: string }
/** Anything an import found that fits no other section, kept word for word with the heading it sat under. */
export interface OtherData { heading: string; text: string }
export interface AnswerData { question: string; answer: string; tags: string[] }

export interface SectionData {
  basics: FieldData;
  apply: FieldData;
  experience: ExperienceData;
  project: ProjectData;
  skill: SkillData;
  education: EducationData;
  achievement: AchievementData;
  certification: CertificationData;
  link: LinkData;
  publication: PublicationData;
  language: LanguageData;
  other: OtherData;
  answer: AnswerData;
}

export interface Fact<S extends FactSection = FactSection> {
  id: string;
  section: S;
  key: string; // identity key (lib/career/identity.ts): the same real-world thing always gets the same key
  data: SectionData[S];
  source: FactSource;
  sourceRef?: string; // the import run that produced it, so it can be undone as a group
  sourceLabel?: string; // e.g. "resume-2026.pdf", "github.com/jane"
  status: "active" | "superseded" | "removed";
  supersededBy?: string;
  created: number;
  updated: number;
}

/** A fact found by an import, before the user accepts it. */
export interface Candidate<S extends FactSection = FactSection> { section: S; data: SectionData[S]; note?: "unplaced" }

export const EMPLOYMENT = ["Full-time", "Intern", "Contract", "Part-time", "Freelance", "Apprentice"] as const;
export const BASIC_FIELDS = ["name", "headline", "email", "phone", "location", "openTo", "interests", "summary"] as const;
export const APPLY_FIELDS = ["notice", "currentCtc", "expectedCtc", "workAuth", "relocate", "locations"] as const;

export const SECTION_LABEL: Record<FactSection, string> = {
  basics: "Basics", experience: "Experience", project: "Projects", skill: "Skills", education: "Education",
  achievement: "Achievements", certification: "Certifications", link: "Links", publication: "Publications", language: "Spoken languages",
  other: "Other details", apply: "Apply facts", answer: "Saved answers",
};

export const SOURCE_LABEL: Record<FactSource, string> = {
  resume: "resume", "linkedin-zip": "LinkedIn", "linkedin-pdf": "LinkedIn PDF", portfolio: "portfolio", github: "GitHub", paste: "pasted", user: "you",
};

export const newId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
