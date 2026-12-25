import { test } from "node:test";
import assert from "node:assert/strict";
import { isSilence, speakable, withoutSilence, withoutToken } from "./silence.ts";

async function* bits(...c: string[]) { for (const x of c) yield x; }
const run = async (...c: string[]) => { let s = ""; for await (const x of speakable(bits(...c))) s += x; return s; };

test("whole lines that only announce silence", () => {
  for (const t of ["[silence]", " [Silence] ", "Silence.", "silence", "(silence)", "*stays silent*", "[pauses]", "Stay silent.", "…", "**[silence]**"]) assert.ok(isSilence(t), t);
  for (const t of ["Okay.", "Sure, go on.", "Pause there.", "Waiting", "What happens on silence in the audio stream?", "Quiet"]) assert.ok(!isSilence(t), t);
});

test("stage directions inside a line are removed and real brackets stay", () => {
  assert.equal(withoutSilence("Okay. [silence]"), "Okay.");
  assert.equal(withoutSilence("Take your time (stays silent)"), "Take your time");
  assert.equal(withoutSilence("What is dp[i] here (roughly)?"), "What is dp[i] here (roughly)?");
  assert.equal(withoutSilence("Is it O(n * k) or O(n)?"), "Is it O(n * k) or O(n)?");
});

test("streamed replies never leak the token, however it is cut up", async () => {
  assert.equal(await run("[si", "len", "ce]"), "");
  assert.equal(await run("Si", "lence", "."), "");
  assert.equal(await run("[silence]", " and then more"), "");
  assert.equal(await run("Sure. ", "[sil", "ence]"), "Sure. ");
  assert.equal(await run("Si", "milar to ", "arr[i", "], right?"), "Similar to arr[i], right?");
  assert.equal(await run("What is ", "the cost ", "of O(n", " log n) here?"), "What is the cost of O(n log n) here?");
  assert.equal(await run("Go", " on"), "Go on");
  assert.equal(await run("S"), "S");
});

test("prompts for speaking engines lose the token line only", () => {
  assert.equal(withoutToken("- a\n- say [silence] now\n- b"), "- a\n- b");
});
