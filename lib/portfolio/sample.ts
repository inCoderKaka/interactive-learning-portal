// A sample portfolio for the layout gallery (/design/portfolio) and tests. The person is made up.
import { defaultTheme, type PortfolioContent } from "./model.ts";
import { LEDGER, NOTES, TOLLBOOTH, UPI } from "./shows/sample.ts";

export const SAMPLE: PortfolioContent = {
  name: "Asha Rao",
  headline: "Senior backend engineer",
  pitch: "I build payment systems that stay up on the busiest day of the year, and I like making slow things fast.",
  location: "Bengaluru, India",
  email: "asha@example.com",
  socials: [{ label: "GitHub", url: "https://github.com/example" }, { label: "LinkedIn", url: "https://linkedin.com/in/example" }, { label: "Writing", url: "https://example.com/blog" }],
  stats: [{ value: "7+", label: "years building software" }, { value: "12M", label: "payments a day at peak" }, { value: "3", label: "open-source libraries" }, { value: "1.2k", label: "GitHub stars" }],
  theme: { ...defaultTheme(), layout: "split", person: { hair: "long", hairColour: "#1f1a18", skin: "#a86d43", glasses: true, beard: false, top: "jacket" } },
  sections: [
    { id: "about", kind: "about", title: "About", subsections: [], items: [
      { id: "a1", kind: "text", title: "", tags: [], bullets: [], description: "I'm a backend engineer at Razorpay, where I lead the team behind UPI payment routing. Before that I built checkout at Flipkart, through four Big Billion Days." },
      { id: "a2", kind: "text", title: "", tags: [], bullets: [], description: "I care about systems that are boring in production: clear failure modes, honest dashboards, and on-call that lets people sleep. Outside work I maintain a small Go rate-limiting library and write about latency." },
    ] },
    { id: "exp", kind: "experience", title: "Experience", subsections: [], items: [
      { id: "e1", kind: "experience", title: "Senior Software Engineer", subtitle: "Razorpay", start: "2021-06", end: "present", url: "https://razorpay.com", description: "Lead a team of four on UPI payment routing: picking the healthiest bank path for every payment in under 20 ms.", tags: ["Go", "Kafka", "PostgreSQL", "Redis"], bullets: ["Cut p99 routing latency from 140 ms to 38 ms by moving bank health scores into an in-process cache fed by Kafka.", "Designed the retry and idempotency layer that took duplicate charges from ~40 a day to zero.", "Run the team's on-call rotation; pages dropped 60% in a year."] },
      { id: "e2", kind: "experience", title: "Software Engineer II", subtitle: "Flipkart", start: "2018-07", end: "2021-05", url: "https://flipkart.com", description: "Built checkout APIs serving 40k requests a second during Big Billion Days.", tags: ["Java", "Aerospike", "Kafka"], bullets: ["Rebuilt cart pricing as a rules engine; new offers ship without a deploy.", "Load-tested and tuned checkout for 4 sale events with zero sev-1 incidents."] },
      { id: "e3", kind: "experience", title: "Software Engineering Intern", subtitle: "Microsoft", start: "2017-05", end: "2017-07", description: "Shipped a telemetry pipeline for Azure Functions cold starts.", tags: ["C#", "Azure"], bullets: [] },
    ] },
    { id: "proj", kind: "projects", title: "Projects", subsections: [], items: [
      { id: "p1", kind: "project", shows: TOLLBOOTH, title: "tollbooth", value: "★ 940", url: "https://github.com/example/tollbooth", description: "A tiny, fast rate limiter for Go: token bucket, sliding window and a Redis-backed distributed mode.", tags: ["Go", "Redis"], bullets: [] },
      { id: "p2", kind: "project", shows: NOTES, title: "Latency Notes", url: "https://example.com/blog", description: "Essays on tail latency, retries and queueing, read by about 20k engineers.", tags: ["Writing"], bullets: [] },
      { id: "p3", kind: "project", shows: LEDGER, title: "ledgerlite", value: "★ 210", url: "https://github.com/example/ledgerlite", description: "Double-entry ledger in PostgreSQL with append-only journal and balance snapshots.", tags: ["PostgreSQL", "Go"], bullets: [] },
      { id: "p4", kind: "project", shows: UPI, title: "upi-sim", value: "★ 64", description: "A UPI switch simulator for load-testing payment flows locally.", tags: ["Go", "gRPC"], bullets: [] },
    ] },
    { id: "skills", kind: "skills", title: "Skills", items: [], subsections: [
      { id: "sk1", kind: "custom", title: "Languages", subsections: [], items: [{ id: "s1", kind: "skill", title: "Go", level: "expert", tags: [], bullets: [] }, { id: "s2", kind: "skill", title: "Java", level: "advanced", tags: [], bullets: [] }, { id: "s3", kind: "skill", title: "Python", level: "intermediate", tags: [], bullets: [] }, { id: "s4", kind: "skill", title: "SQL", level: "advanced", tags: [], bullets: [] }] },
      { id: "sk2", kind: "custom", title: "Systems", subsections: [], items: [{ id: "s5", kind: "skill", title: "Distributed Systems", level: "advanced", tags: [], bullets: [] }, { id: "s6", kind: "skill", title: "Data Structures and Algorithms", level: "advanced", tags: [], bullets: [] }, { id: "s7", kind: "skill", title: "Kafka", level: "advanced", tags: [], bullets: [] }, { id: "s8", kind: "skill", title: "PostgreSQL", level: "advanced", tags: [], bullets: [] }, { id: "s9", kind: "skill", title: "Kubernetes", level: "intermediate", tags: [], bullets: [] }] },
    ] },
    { id: "ach", kind: "achievements", title: "Achievements", subsections: [], items: [
      { id: "h1", kind: "achievement", title: "1st of 120 teams, FinHack India", subtitle: "Payments track", end: "2022", description: "Built a working dispute tracker in 36 hours.", tags: [], bullets: [] },
      { id: "h2", kind: "achievement", title: "Engineer of the year", subtitle: "Razorpay", end: "2023", tags: [], bullets: [] },
    ] },
    { id: "edu", kind: "education", title: "Education", subsections: [], items: [{ id: "d1", kind: "education", title: "B.Tech, Computer Science", subtitle: "NIT Trichy", start: "2014", end: "2018", tags: [], bullets: [] }] },
    { id: "cert", kind: "certifications", title: "Certifications", subsections: [], items: [{ id: "c1", kind: "certification", title: "Certified Kubernetes Application Developer", subtitle: "CNCF", end: "2023", tags: [], bullets: [] }] },
  ],
};
