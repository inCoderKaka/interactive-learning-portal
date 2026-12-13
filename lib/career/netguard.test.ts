import { test } from "node:test";
import assert from "node:assert/strict";
import { checkUrl, isBlockedIp } from "./netguard.ts";

test("private, loopback, metadata and mapped addresses are blocked", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "224.0.0.1"]) assert.ok(isBlockedIp(ip), ip);
  for (const ip of ["8.8.8.8", "140.82.112.3", "2606:4700::1111", "172.32.0.1"]) assert.ok(!isBlockedIp(ip), ip);
});

test("only plain public http(s) URLs pass", () => {
  assert.equal(checkUrl("jane.dev").href, "https://jane.dev/");
  assert.throws(() => checkUrl("file:///etc/passwd"), /http/);
  assert.throws(() => checkUrl("http://localhost:3000"), /standard web ports|private/);
  assert.throws(() => checkUrl("http://169.254.169.254/latest/meta-data"), /private/);
  assert.throws(() => checkUrl("http://user:pw@example.com"), /username/);
  assert.throws(() => checkUrl("http://[::1]/"), /private/);
});
