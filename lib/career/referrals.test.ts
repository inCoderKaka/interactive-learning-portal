import { test } from "node:test";
import assert from "node:assert/strict";
import { askTemplate, contactsAt, parseConnections } from "./referrals.ts";

test("contacts match companies loosely", () => {
  const cs = [{ company: "Google LLC" }, { company: "google india" }, { company: "Razorpay Software Pvt Ltd" }, { company: "Google", deleted: 1 }];
  assert.equal(contactsAt("Google", cs).length, 2);
  assert.equal(contactsAt("Razorpay", cs).length, 1);
  assert.equal(contactsAt("", cs).length, 0);
});

test("LinkedIn Connections.csv with its notes preamble", () => {
  const csv = `Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing. You will only see email addresses for connections who have allowed their connections to see or download their email address."\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nPriya,Sharma,https://www.linkedin.com/in/priya,,Google,Software Engineer,12 Mar 2024\nRahul,"Verma, Jr",https://www.linkedin.com/in/rahul,r@x.com,"Razorpay",SDE 2,01 Jan 2025\nNo,Company,https://x,,,,01 Jan 2025\n`;
  const c = parseConnections(csv);
  assert.equal(c.length, 2);
  assert.deepEqual([c[0].first, c[0].company, c[0].position], ["Priya", "Google", "Software Engineer"]);
  assert.equal(c[1].last, "Verma, Jr");
});

test("ask template: first name, role, proof, copy-only", () => {
  const t = askTemplate({ name: "Priya Sharma", company: "Google", role: "Software Engineer III", relation: "alumni", facts: ["Built payments at scale", "Led a migration"], me: "Asha" });
  assert.match(t, /^Hi Priya,/);
  assert.match(t, /same college/);
  assert.match(t, /- Built payments at scale/);
  assert.match(t, /Asha$/);
});
