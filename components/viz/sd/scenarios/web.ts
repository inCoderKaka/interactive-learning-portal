import type { Scenario } from "../Seq";

/** Browser and API scenarios: optimistic updates, safe retries, and the two classic browser attacks. */
export const WEB: Record<string, Scenario> = {
  "seq-optimistic": {
    title: "Show the like at once, check later",
    q: "The heart turns red before the server knows about it. What if the server says no?",
    about: "You tap the heart on a slow connection. Badges show what the screen says and what the server has stored.",
    actors: [{ id: "u", label: "You" }, { id: "app", label: "App on the phone" }, { id: "s", label: "Server" }],
    init: { app: "♡ 41 likes", s: "41 likes" },
    predict: { q: "The server refuses the like. What must the app do?", options: ["Nothing, the next reload fixes it", "Go back to the number it had before", "Try again for ever"], answer: 1, why: "The app keeps the old state until the server agrees, so that it can put it back and tell you." },
    variants: [
      { key: "wait", label: "Wait for the server", end: "Correct, but for almost a second nothing seems to happen. Many people tap again.", steps: [
        { from: "u", to: "app", label: "tap ♡", t: 0, say: "You tap the heart." },
        { from: "app", to: "s", label: "POST /like", t: 5, say: "The app asks the server and waits. On the screen nothing changes." },
        { from: "s", to: "app", label: "ok, 42", t: 800, kind: "ok", say: "The answer comes 0.8 seconds later.", set: { s: "42 likes" } },
        { from: "app", to: "u", label: "♥ 42", t: 805, say: "Only now does the heart turn red.", set: { app: "♥ 42 likes" } },
      ] },
      { key: "opt", label: "Optimistic", end: "It feels immediate, because the app shows what will almost certainly be true.", steps: [
        { from: "u", to: "app", label: "tap ♡", t: 0, say: "You tap the heart." },
        { from: "app", to: "app", label: "remember: ♡ 41", t: 1, say: "The app remembers how it was before…" },
        { from: "app", to: "u", label: "♥ 42", t: 5, kind: "ok", say: "…and shows the red heart at once. It simply expects a yes.", set: { app: "♥ 42 (not confirmed)" } },
        { from: "app", to: "s", label: "POST /like", t: 6, kind: "async", say: "The request runs in the background." },
        { from: "s", to: "app", label: "ok, 42", t: 800, kind: "ok", say: "The server agrees. The app forgets the old state.", set: { app: "♥ 42 likes", s: "42 likes" } },
      ] },
      { key: "no", label: "The server says no", end: "The rule: remember the old state, show the new one, and on a no put the old one back with a message. For payments, better wait for the real answer.", steps: [
        { from: "u", to: "app", label: "tap ♡", t: 0, say: "You tap the heart. The post has just been locked, but your phone does not know that." },
        { from: "app", to: "u", label: "♥ 42", t: 5, say: "The red heart appears at once.", set: { app: "♥ 42 (not confirmed)" } },
        { from: "app", to: "s", label: "POST /like", t: 6, kind: "async", say: "The request runs in the background." },
        { from: "s", to: "app", label: "403: post is locked", t: 800, kind: "bad", say: "The server refuses." },
        { from: "app", to: "u", label: "♡ 41 + \"Post is locked\"", t: 805, say: "The app puts back the state it remembered and says why.", set: { app: "♡ 41 likes" } },
      ] },
    ],
  },
  "seq-idempotency": {
    title: "Paying twice by accident, and how to prevent it",
    q: "The payment went through, but the answer got lost. Is it safe to try again?",
    about: "An app pays €40 over a bad connection. Badges show what the server has written down.",
    actors: [{ id: "app", label: "App" }, { id: "s", label: "Payment server" }, { id: "db", label: "Database" }],
    init: { db: "paid: €0" },
    variants: [
      { key: "none", label: "Without a key", end: "To the server, two equal requests look like two orders. The app could not know better either.", steps: [
        { from: "app", to: "s", label: "POST /payments €40", t: 0, say: "The app sends the payment." },
        { from: "s", to: "db", label: "charge €40", t: 20, say: "The server charges the card.", set: { db: "paid: €40" } },
        { from: "s", to: "app", label: "201 created", t: 40, kind: "drop", say: "The answer is lost: the train has entered a tunnel." },
        { from: "app", to: "s", label: "POST /payments €40", t: 5000, say: "After 5 seconds the app gives up waiting and sends it again." },
        { from: "s", to: "db", label: "charge €40", t: 5020, kind: "bad", say: "The server sees a new request and charges again.", set: { db: "paid: €80" } },
      ] },
      { key: "key", label: "With an idempotency key", end: "The same key means the same order, however often it is sent. Idempotent means exactly that: doing it again changes nothing.", steps: [
        { from: "app", to: "app", label: "make up a key: k-17", t: 0, say: "Before the first attempt, the app makes up a random key for this one payment." },
        { from: "app", to: "s", label: "POST €40, key k-17", t: 1, say: "The key travels with the request." },
        { from: "s", to: "db", label: "k-17 is new: charge", t: 20, say: "In one transaction the server stores the key, the charge and the answer.", set: { db: "€40, k-17: done" } },
        { from: "s", to: "app", label: "201 created", t: 40, kind: "drop", say: "The answer is lost again." },
        { from: "app", to: "s", label: "POST €40, key k-17", t: 5000, say: "The app tries again, with the same key." },
        { from: "s", to: "db", label: "k-17 is known", t: 5010, kind: "ok", say: "The server finds the key and does not charge again." },
        { from: "s", to: "app", label: "201 (stored answer)", t: 5020, kind: "ok", say: "It sends back the answer it stored the first time." },
      ] },
    ],
  },
  "seq-csrf": {
    title: "Two attacks on a logged-in browser",
    q: "The bank's cookie is sent along automatically. Who can make use of that?",
    about: "You are logged in at your bank, and a cookie in your browser proves it. In another tab you open a strange page.",
    actors: [{ id: "u", label: "Your browser" }, { id: "evil", label: "Strange page" }, { id: "bank", label: "Bank server" }],
    init: { u: "cookie: logged in", bank: "balance €900" },
    variants: [
      { key: "csrf", label: "Forged request (CSRF)", end: "CSRF: another page makes your browser send a request, and your cookie goes along. The attacker never sees the cookie.", steps: [
        { from: "u", to: "evil", label: "open the page", t: 0, say: "You click a link to a page with cute cats." },
        { from: "evil", to: "u", label: "hidden form for the bank", t: 50, kind: "bad", say: "The page contains a hidden form addressed to your bank, and submits it by itself." },
        { from: "u", to: "bank", label: "POST /transfer €500 + cookie", t: 60, kind: "bad", say: "Your browser sends it and adds the bank's cookie, as it always does." },
        { from: "bank", to: "bank", label: "cookie is fine: transfer", t: 80, kind: "bad", say: "To the bank it looks as if you had pressed the button.", set: { bank: "balance €400" } },
      ] },
      { key: "safe", label: "Protected against CSRF", end: "Two locks: a SameSite cookie, which stays at home when another site asks, and a secret token in the bank's own form, which a strange page cannot read.", steps: [
        { from: "u", to: "evil", label: "open the page", t: 0, say: "The same page, the same trick." },
        { from: "evil", to: "u", label: "hidden form for the bank", t: 50, kind: "bad", say: "The hidden form is submitted." },
        { from: "u", to: "bank", label: "POST /transfer, no cookie", t: 60, say: "The cookie is marked SameSite. The request comes from another site, so the browser leaves it out." },
        { from: "bank", to: "u", label: "401: who are you?", t: 80, kind: "ok", say: "Without cookie and token, the bank refuses." },
      ] },
      { key: "xss", label: "Foreign script (XSS)", end: "XSS is worse: the script runs inside the bank's own page, so SameSite and tokens do not stop it. Protection: show user text as text, never as HTML, and add a content security policy.", steps: [
        { from: "evil", to: "bank", label: "comment with <script>…", t: 0, kind: "bad", say: "This time the attacker writes a comment on the bank's own site, with program code in it.", set: { bank: "stores the comment" } },
        { from: "u", to: "bank", label: "GET /comments", t: 900, say: "Later you read the comments." },
        { from: "bank", to: "u", label: "page with the script in it", t: 940, kind: "bad", say: "The bank puts the comment into the page without checking it." },
        { from: "u", to: "u", label: "the script runs", t: 950, kind: "bad", say: "Your browser cannot tell that this code is not the bank's. It may do everything the page may do.", set: { u: "script acts as you" } },
        { from: "u", to: "bank", label: "POST /transfer €500 + cookie", t: 960, kind: "bad", say: "It sends a transfer from the right page, with the cookie and the right token.", set: { bank: "balance €400" } },
      ] },
    ],
  },
};
