"use client";
import { useState, type ReactNode } from "react";
import { Chips, Frame } from "../ai-kit";
import { Graph } from "../parts";
import { cn } from "../../ui";

type Q = "one" | "pen" | "city" | "friend";
type Shape = "table" | "doc" | "kv" | "wide" | "graph";
const SHAPES: { id: Shape; label: string; like: string; what: string }[] = [
  { id: "table", label: "Tables", like: "PostgreSQL, MySQL", what: "Every fact is written down once, in its own table. Rows point at each other by number." },
  { id: "doc", label: "Document", like: "MongoDB", what: "Everything about one order lies together in one document, like a printed receipt." },
  { id: "kv", label: "Key–value", like: "Redis, DynamoDB", what: "A cloakroom: hand in the ticket, get the parcel. The database does not look inside." },
  { id: "wide", label: "Wide-column", like: "Cassandra", what: "One long row per customer, with their orders side by side, sorted by date." },
  { id: "graph", label: "Graph", like: "Neo4j", what: "Things are dots, and the links between them are stored as well. Questions are answered by following links." },
];
const QS: { id: Q; label: string }[] = [{ id: "one", label: "Show order 7" }, { id: "pen", label: "Who bought a pen?" }, { id: "city", label: "Ana moves to Rome" }, { id: "friend", label: "What did Ana's friends buy?" }];
const A: Record<Shape, Record<Q, ["good" | "ok" | "bad", string]>> = {
  table: { one: ["ok", "Join three tables by their numbers."], pen: ["good", "Easy: search the items for \"pen\" and follow the order number to the customer."], city: ["good", "Change one row. Every order shows the new city at once."], friend: ["ok", "Possible with a friends table, but each further step (friends of friends) adds another join."] },
  doc: { one: ["good", "One read: everything is already in one place."], pen: ["ok", "Works if you build an index on the items inside the documents."], city: ["bad", "The city is copied into every order. You must update them all, or accept that old orders show the old city."], friend: ["bad", "Friends are in other documents, so your program fetches them one after another."] },
  kv: { one: ["good", "The fastest of all: one key, one answer."], pen: ["bad", "The database cannot search inside the parcels. You would have to keep a second list, \"pen → orders\", yourself."], city: ["ok", "Easy for one key. If the city was copied into other parcels, you must find them yourself."], friend: ["bad", "Your program has to do all the walking from key to key."] },
  wide: { one: ["ok", "Quick if you know the customer. With only the order number, you need a second table."], pen: ["bad", "Data is laid out for one kind of question. For this one, you store it again in another order."], city: ["ok", "One cell for the customer, but copies in other tables must be updated too."], friend: ["bad", "Not made for following links."] },
  graph: { one: ["ok", "Start at the order and follow its links."], pen: ["good", "Start at the pen and walk back along \"contains\" and \"placed\"."], city: ["good", "Change one dot."], friend: ["good", "What it was made for: Ana → friend → order → item. Each further step costs little."] },
};
const Tbl = ({ name, head, rows, hot }: { name: string; head: string[]; rows: (string | number)[][]; hot?: (r: number, c: number) => boolean }) => (
  <div className="overflow-hidden rounded-xl border border-line2"><div className="bg-text/5 px-3 py-1 text-[12px] font-semibold text-mute">{name}</div>
    <table className="w-full font-mono text-[12.5px]"><thead><tr>{head.map((h) => <th key={h} className="px-3 py-1 text-left font-normal text-faint">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className={cn("px-3 py-1", hot?.(i, j) && "bg-lime/25 font-semibold")}>{c}</td>)}</tr>)}</tbody></table></div>
);
const Json = ({ children }: { children: string }) => <pre className="overflow-x-auto rounded-xl border border-line2 bg-code p-3 font-mono text-[12.5px] leading-relaxed">{children}</pre>;

export default function Data() {
  const [s, setS] = useState<Shape>("table"), [q, setQ] = useState<Q>("one"), sh = SHAPES.find((x) => x.id === s)!, [mark, text] = A[s][q];
  const hot = { one: q === "one", pen: q === "pen", city: q === "city" };
  let pic: ReactNode;
  if (s === "table") pic = <div className="grid gap-3 @xl:grid-cols-3"><Tbl name="customers" head={["id", "name", "city"]} rows={[[1, "Ana", q === "city" ? "Rome" : "Oslo"], [2, "Ben", "Kyiv"]]} hot={(r, c) => r === 0 && ((hot.one && c < 2) || (hot.city && c === 2))} /><Tbl name="orders" head={["id", "customer", "date"]} rows={[[7, 1, "3 May"], [8, 2, "4 May"]]} hot={(r, c) => (hot.one && r === 0) || (hot.pen && r === 0 && c < 2)} /><Tbl name="items" head={["order", "what", "count"]} rows={[[7, "book", 2], [7, "pen", 1], [8, "lamp", 1]]} hot={(r) => (hot.one && r < 2) || (hot.pen && r === 1)} /></div>;
  else if (s === "doc") pic = <Json>{`{
  "order": 7, "date": "3 May",
  "customer": { "name": "Ana", "city": "${q === "city" ? "Rome" : "Oslo"}" },
  "items": [
    { "what": "book", "count": 2 },
    { "what": "pen", "count": 1 }
  ]
}`}</Json>;
  else if (s === "kv") pic = <div className="space-y-2 font-mono text-[12.5px]">{[["order:7", "{Ana, 3 May, 2 books, 1 pen}"], ["order:8", "{Ben, 4 May, 1 lamp}"], ["customer:1", `{Ana, ${q === "city" ? "Rome" : "Oslo"}}`]].map(([k, v]) => <div key={k} className="flex flex-wrap items-center gap-2"><span className={cn("rounded-lg border border-line2 px-2.5 py-1.5 font-semibold", (k === "order:7" && hot.one) || (k === "customer:1" && hot.city) ? "bg-lime/25" : "")}>{k}</span><span className="text-faint">→</span><span className="rounded-lg border border-dashed border-line2 px-2.5 py-1.5 text-mute">{v}</span></div>)}</div>;
  else if (s === "wide") pic = <div className="overflow-x-auto"><div className="min-w-[520px] space-y-2 font-mono text-[12.5px]">{[["Ana", ["city", q === "city" ? "Rome" : "Oslo"], ["3 May #7", "2 books, 1 pen"], ["9 May #12", "1 mug"]], ["Ben", ["city", "Kyiv"], ["4 May #8", "1 lamp"]]].map((r) => <div key={String(r[0])} className="flex gap-1.5"><span className="grid w-16 place-items-center rounded-lg border-2 border-line2 font-semibold">{r[0]}</span>{(r.slice(1) as string[][]).map(([h, v]) => <span key={h} className={cn("rounded-lg border border-line px-2.5 py-1", (hot.one && h.includes("#7")) || (hot.city && h === "city" && r[0] === "Ana") ? "bg-lime/25" : "")}><span className="block text-[11px] text-faint">{h}</span>{v}</span>)}</div>)}</div></div>;
  else { const on = (...k: string[]) => (k.includes(q) ? ("hit" as const) : undefined);
    pic = <Graph box={[0, 0, 600, 210]} nodes={[{ id: "a", x: 70, y: 60, label: "Ana", s: on("one", "pen", "city", "friend") }, { id: "b", x: 70, y: 160, label: "Ben", s: on("friend") }, { id: "7", x: 270, y: 60, label: "order 7", s: on("one", "pen") }, { id: "8", x: 270, y: 160, label: "order 8", s: on("friend") }, { id: "k", x: 500, y: 35, label: "book", s: on("one") }, { id: "p", x: 500, y: 100, label: "pen", s: on("one", "pen") }, { id: "l", x: 500, y: 165, label: "lamp", s: on("friend") }]} edges={[{ a: "a", b: "b", w: "friend", s: on("friend") }, { a: "a", b: "7", w: "placed", dir: true, s: on("one", "pen") }, { a: "b", b: "8", w: "placed", dir: true, s: on("friend") }, { a: "7", b: "k", w: "2 ×", dir: true, s: on("one") }, { a: "7", b: "p", w: "1 ×", dir: true, s: on("one", "pen") }, { a: "8", b: "l", w: "1 ×", dir: true, s: on("friend") }]} />; }
  const col = { good: "var(--color-ok)", ok: "var(--color-warn)", bad: "var(--color-bad)" };
  return (
    <Frame title="The same order, stored five ways" about="Ana, from Oslo, bought two books and a pen. No way of storing that is best at everything: it depends on the questions you will ask. Pick a shape, then a question." tone="var(--color-hld)"
      drive={(_, $) => SHAPES.map((x) => ({ say: `${x.label}. ${x.what} ${A[x.id].one[1]}`, act: () => { setS(x.id); setQ("one"); }, focus: () => $("[data-shape]") }))}>
      <div className="@container space-y-4">
        <Chips value={s} options={SHAPES.map((x) => ({ id: x.id, label: x.label }))} onChange={setS} tone="var(--color-hld)" label="Shape" />
        <p className="text-[14.5px] leading-relaxed">{sh.what} <span className="text-faint">For example {sh.like}.</span></p>
        <div data-shape className="min-h-[190px]">{pic}</div>
        <Chips value={q} options={QS} onChange={setQ} tone="var(--color-hld)" label="Question" />
        <p className="rounded-xl border px-3.5 py-3 text-[14px] leading-relaxed" style={{ borderColor: `color-mix(in srgb, ${col[mark]} 55%, transparent)` }} aria-live="polite"><b style={{ color: col[mark] }}>{{ good: "Good at this. ", ok: "It works. ", bad: "Bad at this. " }[mark]}</b>{text}</p>
        <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-center text-[12.5px]"><thead><tr><th />{SHAPES.map((x) => <th key={x.id} className={cn("px-2 py-1 font-semibold", x.id === s ? "text-text" : "text-faint")}>{x.label}</th>)}</tr></thead><tbody>{QS.map((x) => <tr key={x.id} className="border-t border-line"><th className={cn("py-1.5 text-left font-normal", x.id === q ? "font-semibold" : "text-mute")}>{x.label}</th>{SHAPES.map((y) => { const m = A[y.id][x.id][0]; return <td key={y.id}><button onClick={() => { setS(y.id); setQ(x.id); }} aria-label={`${y.label}: ${x.label}`} className={cn("rounded-md px-2 py-0.5 font-semibold", y.id === s && x.id === q && "ring-1 ring-line2")} style={{ color: col[m] }}>{{ good: "good", ok: "works", bad: "bad" }[m]}</button></td>; })}</tr>)}</tbody></table></div>
      </div>
    </Frame>
  );
}
