import { test } from "node:test";
import assert from "node:assert/strict";
import { whyNoPdf } from "./file-errors.ts";

test("a PDF that can't be opened says what to do", async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const e = await pdfjs.getDocument({ data: new TextEncoder().encode("not a real file"), verbosity: 0 }).promise.then(() => null, (x: unknown) => x);
  assert.match(whyNoPdf(e).message, /can't be read as a PDF/);
  assert.match(whyNoPdf(Object.assign(new Error("No password given"), { name: "PasswordException" })).message, /locked with a password/);
  const other = new Error("something else");
  assert.equal(whyNoPdf(other), other);
});
