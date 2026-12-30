import { test } from "node:test";
import assert from "node:assert/strict";
import { askGateway, gatewayFailed, gatewayOn } from "./gateway.ts";

const real = globalThis.fetch;
const answer = (status: number, body: unknown) => { const calls: { url: string; init: RequestInit }[] = []; globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response(JSON.stringify(body), { status }); }) as typeof fetch; return calls; };

test("the paid AI: what is asked, and what it cost", async () => {
  const calls = answer(200, { choices: [{ message: { content: "{\"lines\":[]}" } }], usage: { prompt_tokens: 8000, completion_tokens: 2000 } });
  const r = await askGateway("tok", "rules", "data", 5000); globalThis.fetch = real;
  assert.equal(r.text, "{\"lines\":[]}"); assert.equal(r.micros, 2700); // a quarter of a cent
  assert.equal(new URL(calls[0].url).host, "ai-gateway.vercel.sh"); assert.equal((calls[0].init.headers as Record<string, string>).Authorization, "Bearer tok");
  const b = JSON.parse(String(calls[0].init.body)); assert.equal(b.max_tokens, 5000); assert.deepEqual(b.messages.map((m: { role: string }) => m.role), ["system", "user"]);
});
test("on only while it can pay, and not asked again each time", async () => {
  assert.equal(await gatewayOn(""), false);
  let calls = answer(403, { error: "add a card" }); assert.equal(await gatewayOn("tok"), false); assert.equal(await gatewayOn("tok"), false); assert.equal(calls.length, 1);
  gatewayFailed(); calls = answer(200, { choices: [{ message: { content: "ok" } }], usage: { prompt_tokens: 9, completion_tokens: 1 } }); assert.equal(await gatewayOn("tok"), true); assert.equal(await gatewayOn("tok"), true); assert.equal(calls.length, 1); globalThis.fetch = real;
});
