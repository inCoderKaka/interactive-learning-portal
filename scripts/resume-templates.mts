// Renders every resume template to PDF with sample data, to check templates compile: node scripts/resume-templates.mts <outdir>
import fs from "node:fs";
import { createTypstCompiler, createTypstFontBuilder, initOptions } from "@myriaddreamin/typst.ts";
import { buildFromFacts, templateData } from "../lib/career/resume/model.ts";
import { TEMPLATE_FONTS, templateSource } from "../lib/career/resume/templates.ts";
const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const OUT = process.argv[2] ?? "/tmp";
const wasm = fs.readFileSync(ROOT + "/node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm");
let t = 0; const f = (section: string, data: unknown) => ({ id: "f" + t, section, key: "", data, source: "user", status: "active", created: t++, updated: 0 });
const facts = [
  f("basics", { field: "name", value: "Jane Doe" }), f("basics", { field: "headline", value: "Backend Engineer · Payments" }), f("basics", { field: "email", value: "jane@example.com" }),
  f("basics", { field: "phone", value: "+91 98765 43210" }), f("basics", { field: "location", value: "Bengaluru" }), f("basics", { field: "summary", value: "Backend engineer with 5 years building payment systems at scale." }),
  f("link", { label: "GitHub", url: "github.com/janedoe" }), f("link", { label: "LinkedIn", url: "https://linkedin.com/in/janedoe" }),
  f("experience", { org: "Acme Corp", role: "Software Engineering Intern", start: "May 2018", end: "Jul 2018", location: "Pune", bullets: ["Wrote an internal dashboard used by 40 support agents"], tech: [] }),
  f("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "Present", location: "Bengaluru", bullets: ["Built the payouts service handling 2M transactions a day", "Cut p99 latency by 40% with Kafka batching and idempotent retries", "Led a team of 4 engineers through a zero-downtime Postgres migration"], tech: ["Go", "Kafka", "PostgreSQL"] }),
  f("project", { name: "Order pipeline", description: "Event-sourced order service", url: "github.com/janedoe/orders", tech: ["Go", "Kafka"], bullets: ["Handles 5k orders/s in load tests"], stars: 120 }),
  f("education", { school: "IIT Delhi", degree: "B.Tech", field: "Computer Science", start: "2015", end: "2019", grade: "CGPA 8.9/10" }),
  f("skill", { name: "Go", category: "Languages" }), f("skill", { name: "Java", category: "Languages" }), f("skill", { name: "Kafka", category: "Tools" }), f("skill", { name: "Data Structures and Algorithms", category: "Concepts" }),
  f("achievement", { text: "ICPC regionalist 2018 (top 50 of 3,000 teams)" }), f("certification", { name: "AWS Solutions Architect – Associate", issuer: "Amazon", date: "Mar 2023" }),
];
const content = buildFromFacts(facts as never);
content.sections.find((s) => s.kind === "summary")!.hidden = false;
const data = JSON.stringify(templateData(content));
const cc = createTypstCompiler();
await cc.init({ getModule: () => wasm, beforeBuild: [initOptions.disableDefaultFontAssets()] });
for (const id of ["classic", "modern", "elegant", "accent"] as const) {
  const fb = createTypstFontBuilder(); await fb.init({ getModule: () => wasm });
  for (const u of TEMPLATE_FONTS[id]) await fb.addFontData(new Uint8Array(fs.readFileSync(ROOT + "/public" + u)));
  await fb.build(async (r) => cc.setFonts(r));
  cc.resetShadow(); cc.addSource("/main.typ", templateSource(id)); cc.mapShadow("/data.json", new TextEncoder().encode(data));
  const t0 = performance.now();
  const r = await cc.compile({ mainFilePath: "/main.typ", format: 1, diagnostics: "full" });
  const ms = Math.round(performance.now() - t0);
  if (r.result) fs.writeFileSync(`${OUT}/tpl-${id}.pdf`, r.result);
  console.log(id, r.result ? `OK ${r.result.byteLength}B ${ms}ms` : "FAIL", JSON.stringify(((r.diagnostics ?? []) as { severity?: string; range?: string; message?: string }[]).map((d) => `${d.severity} ${d.range} ${d.message}`)).slice(0, 600));
}
