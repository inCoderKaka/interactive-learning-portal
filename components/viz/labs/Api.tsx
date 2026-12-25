"use client";
import { useState } from "react";
import { Chips, Frame } from "../ai-kit";
import { cn } from "../../ui";

type Id = "rest" | "graphql" | "grpc";
const user = { id: 1, name: "Ana", email: "ana@example.com", city: "Oslo", phone: "555 0100", joined: "2021-03-04" };
const orders = [{ id: 7, title: "Books", total: 31.5, status: "sent", address: "1 Fjord St" }, { id: 12, title: "Mug", total: 9, status: "paid", address: "1 Fjord St" }];
const want = { user: { name: "Ana", orders: [{ title: "Books" }, { title: "Mug" }] } };
const size = (x: unknown) => JSON.stringify(x).length;
const J = (x: unknown) => JSON.stringify(x, null, 1).replace(/\n\s*/g, " ");
/** Bytes of the reply in Protocol Buffers: a tag and a length byte before every text or nested message. */
const proto = 2 + 3 + orders.reduce((s, o) => s + 2 + 2 + o.title.length, 0);
const STYLES: Record<Id, { label: string; what: string; trips: { ask: string; reply: string; used: string[]; bytes: number }[]; note: string }> = {
  rest: { label: "REST", what: "Every thing has its own address. You ask address by address, and the server decides what comes back.", trips: [{ ask: "GET /users/1", reply: J(user), used: ["Ana"], bytes: size(user) }, { ask: "GET /users/1/orders", reply: J(orders), used: ["Books", "Mug"], bytes: size(orders) }], note: "Simple, works everywhere, and browsers and caches understand it. The price here: two trips, and most of what came back is not needed." },
  graphql: { label: "GraphQL", what: "One address. You send a list of exactly the fields you want.", trips: [{ ask: "POST /graphql  { user(id: 1) { name orders { title } } }", reply: J(want), used: ["Ana", "Books", "Mug"], bytes: size(want) }], note: "One trip and nothing extra: good for phones and for screens that change often. The price: caching is harder, and the server must guard against questions that are too big." },
  grpc: { label: "gRPC", what: "Call a function on another machine as if it were your own. Both sides share a contract that says what goes in and out.", trips: [{ ask: "GetUserSummary(id: 1)", reply: "(binary) 3:Ana  5:Books  3:Mug", used: ["Ana", "Books", "Mug"], bytes: proto }], note: "Small, fast, and mistakes are found before the program runs. Best between your own servers. The price: browsers cannot call it directly, and you cannot read it with the naked eye." },
};
export default function Api() {
  const [id, setId] = useState<Id>("rest"), s = STYLES[id], total = s.trips.reduce((a, t) => a + t.bytes, 0);
  return (
    <Frame title="One screen, three ways to ask for it" about="A phone app wants to show Ana's name and the titles of her orders. Compare what is sent and what comes back." tone="var(--color-hld)"
      drive={(_, $) => (Object.keys(STYLES) as Id[]).map((k) => ({ say: `${STYLES[k].label}. ${STYLES[k].what} ${STYLES[k].note}`, act: () => setId(k), focus: () => $("[data-trips]") }))}>
      <div className="space-y-4">
        <Chips value={id} options={(Object.keys(STYLES) as Id[]).map((k) => ({ id: k, label: STYLES[k].label }))} onChange={setId} tone="var(--color-hld)" label="Style" />
        <p className="text-[14.5px] leading-relaxed">{s.what}</p>
        <div data-trips className="space-y-3 font-mono text-[12.5px]">
          {s.trips.map((t, i) => (
            <div key={t.ask} className="space-y-1.5 rounded-xl border border-line2 p-3">
              <div className="font-sans text-[12px] text-faint">Trip {i + 1}</div>
              <div className="flex gap-2"><span className="shrink-0 text-hld">phone →</span><span className="font-semibold [overflow-wrap:anywhere]">{t.ask}</span></div>
              <div className="flex gap-2"><span className="shrink-0 text-dsa">← server</span><span className="text-mute [overflow-wrap:anywhere]">{t.reply.split(new RegExp(`(${t.used.join("|")})`)).map((p, k) => <span key={k} className={cn(t.used.includes(p) && "rounded bg-lime/25 px-0.5 font-semibold text-text")}>{p}</span>)}</span></div>
            </div>
          ))}
        </div>
        <p className="text-[12.5px] text-faint">Marked: what the screen really shows.</p>
        <div className="grid gap-2 sm:grid-cols-3">{(Object.keys(STYLES) as Id[]).map((k) => { const b = STYLES[k].trips.reduce((a, t) => a + t.bytes, 0); return <button key={k} onClick={() => setId(k)} className={cn("rounded-xl border px-3 py-2 text-left", k === id ? "border-hld" : "border-line")}><span className="block text-[12.5px] font-semibold">{STYLES[k].label}</span><span className="block text-[12.5px] text-mute">{STYLES[k].trips.length} trip{STYLES[k].trips.length > 1 ? "s" : ""}, {b} bytes back</span><span className="mt-1.5 block h-1.5 rounded-full bg-hld" style={{ width: `${Math.max(5, (b / 330) * 100)}%`, maxWidth: "100%" }} /></button>; })}</div>
        <p className="text-[14px] leading-relaxed" aria-live="polite" data-total={total}>{s.note}</p>
      </div>
    </Frame>
  );
}
