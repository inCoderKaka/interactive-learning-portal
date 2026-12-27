import { test } from "node:test";
import assert from "node:assert/strict";
import { whyNoAnswer } from "./net.ts";

const failed = new TypeError("Failed to fetch");
test("a failed call says who couldn't be reached and what to do", () => {
  assert.match(whyNoAnswer(failed, "https://generativelanguage.googleapis.com/v1beta/x").message, /^Couldn't reach Gemini\./);
  assert.match(whyNoAnswer(failed, "/api/career/fetch").message, /^Couldn't reach Ascent\./);
  assert.match(whyNoAnswer(failed, "http://localhost:9/v1/chat/completions").message, /localhost:9.*Settings/);
  assert.match(whyNoAnswer(failed, "/api/x", false).message, /offline/);
});
test("a slow answer says so; stopping on purpose stays a stop", () => {
  assert.match(whyNoAnswer(new DOMException("signal timed out", "TimeoutError"), "https://api.openai.com/v1/x").message, /OpenAI took too long/);
  const stop = new DOMException("Aborted", "AbortError");
  assert.equal(whyNoAnswer(stop, "/api/x"), stop);
});
