// Injected into a job application page (all frames) only when you press "Fill this page". It matches form fields to
// your details by their labels, fills them, attaches the chosen resume, and outlines what it filled (green) and what's
// left for you (yellow). It never presses Submit and never ticks consent or declaration boxes. New answers you type
// into open questions are remembered on this device and offered to Ascent later.
(() => {
  if (window.__ascentFill) return;

  const norm = (s) => (s || "").toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

  // field id → label patterns (checked against the field's label, name, id, placeholder, aria-label, autocomplete)
  const RULES = [
    ["firstName", /\b(first|given) ?name\b|\bfname\b/],
    ["lastName", /\b(last|family|sur) ?name\b|\blname\b/],
    ["fullName", /^(full )?name$|\byour name\b|\bfull name\b|\bcandidate name\b/],
    ["email", /\be ?mail\b/],
    ["phone", /\b(phone|mobile|contact number|cell)\b/],
    ["location", /\b(current )?(location|city)\b|\bwhere are you based\b/],
    ["linkedin", /\blinked ?in\b/],
    ["github", /\bgit ?hub\b/],
    ["website", /\b(website|portfolio|personal site|blog)\b/],
    ["currentCompany", /\b(current|present|latest) (company|employer|organi[sz]ation)\b|^company$|\bemployer\b/],
    ["currentTitle", /\b(current|present|latest) (title|role|designation|position)\b|\bjob title\b|^designation$/],
    ["years", /\b(years|yrs) (of )?(total |relevant )?(experience|exp)\b|\btotal experience\b|\bexperience in years\b/],
    ["notice", /\bnotice period\b|\bwhen can you (start|join)\b|\bearliest start\b|\bavailability to join\b/],
    ["currentCtc", /\bcurrent (ctc|salary|compensation|package)\b/],
    ["expectedCtc", /\bexpected (ctc|salary|compensation|package)\b|\bsalary expectation/],
    ["workAuth", /\b(work authori[sz]ation|authori[sz]ed to work|visa status|require sponsorship|need sponsorship)\b/],
    ["relocate", /\b(relocat\w*|willing to move)\b/],
    ["school", /\b(school|college|university|institut\w*)\b/],
    ["degree", /\b(degree|qualification)\b/],
  ];
  const SKIP = /\b(captcha|password|otp|verification code|search)\b/;
  const CONSENT = /\b(i agree|consent|terms|privacy|declar|acknowledg|certif|accurate and complete|gdpr)\b/;
  const RESUME = /\b(resume|cv|curriculum)\b/;
  const COVER = /\bcover ?letter\b/;

  function describe(el) {
    const parts = [el.getAttribute("aria-label"), el.getAttribute("placeholder"), el.name, el.id, el.getAttribute("autocomplete")];
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) parts.unshift(l.innerText); }
    const by = el.getAttribute("aria-labelledby");
    if (by) for (const id of by.split(/\s+/)) parts.unshift(document.getElementById(id)?.innerText);
    const wrap = el.closest("label, fieldset, .field, .application-question, [class*=question], [class*=field], li, .form-group");
    if (wrap) { const t = (wrap.querySelector("label, legend, .label, [class*=label]") || wrap).innerText; parts.push(t?.slice(0, 200)); }
    return norm(parts.filter(Boolean).join(" | "));
  }

  // React and other frameworks keep their own copy of a value: set it through the native setter, then announce it
  function setValue(el, v) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
  }
  const mark = (el, ok) => { el.style.outline = `2px ${ok ? "solid #5be49b" : "dashed #ffc857"}`; el.style.outlineOffset = "2px"; el.dataset.ascent = ok ? "filled" : "todo"; };

  function selectOption(sel, want) {
    const w = norm(want);
    if (!w) return false;
    const opts = [...sel.options];
    const hit = opts.find((o) => norm(o.text) === w) || opts.find((o) => norm(o.text).includes(w) || (w.includes(norm(o.text)) && norm(o.text).length > 2));
    if (!hit) return false;
    setValue(sel, hit.value);
    return true;
  }

  function similar(a, b) {
    const A = new Set(norm(a).split(" ").filter((w) => w.length > 2)), B = new Set(norm(b).split(" ").filter((w) => w.length > 2));
    if (!A.size || !B.size) return 0;
    let n = 0; for (const w of A) if (B.has(w)) n++;
    return n / Math.min(A.size, B.size);
  }

  async function attach(input, resume) {
    if (!resume?.pdf) return false;
    const bytes = Uint8Array.from(atob(resume.pdf), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    const name = resume.fileName || "Resume.pdf";
    // uploaded Word resumes are sent as they are (Ascent req7)
    const type = /\.docx$/i.test(name) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf";
    dt.items.add(new File([bytes], name, { type }));
    input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function remember(el, question) {
    if (el.dataset.ascentListen) return;
    el.dataset.ascentListen = "1";
    el.addEventListener("blur", () => {
      const answer = el.value.trim();
      if (answer.length < 20 || !question) return;
      if (typeof chrome === "undefined" || !chrome.storage?.local) return;
      chrome.storage.local.get("answers", ({ answers = [] }) => {
        const rest = answers.filter((a) => a.question !== question);
        chrome.storage.local.set({ answers: [...rest, { id: crypto.randomUUID(), question, answer, url: location.href, at: Date.now() }] });
      });
    });
  }

  window.__ascentFill = async (p, resume) => {
    if (!p) return { filled: 0, left: 0 };
    const b = p.basics || {}, a = p.apply || {};
    const [first, ...rest] = (b.name || "").split(" ");
    const values = {
      firstName: first, lastName: rest.join(" "), fullName: b.name, email: b.email, phone: b.phone, location: b.location,
      linkedin: p.links?.linkedin, github: p.links?.github, website: p.links?.website,
      currentCompany: p.current?.company, currentTitle: p.current?.role, years: p.years ? String(p.years) : "",
      notice: a.notice, currentCtc: a.currentCtc, expectedCtc: a.expectedCtc, workAuth: a.workAuth, relocate: a.relocate,
      school: p.education?.school, degree: p.education?.degree,
    };
    let filled = 0, left = 0;
    const els = [...document.querySelectorAll("input, textarea, select")].filter((el) => {
      const t = (el.type || "").toLowerCase();
      return !el.disabled && !el.readOnly && !["hidden", "submit", "button", "image", "reset", "password"].includes(t) && el.offsetParent !== null || t === "file";
    });
    for (const el of els) {
      const t = (el.type || "").toLowerCase();
      const d = describe(el);
      if (SKIP.test(d)) continue;
      if (t === "checkbox" || t === "radio") { if (CONSENT.test(d)) mark(el, false); continue; } // never tick consent; you decide
      if (t === "file") { if (RESUME.test(d) && !COVER.test(d) && await attach(el, resume)) { filled++; mark(el.closest("div, label") || el, true); } continue; }
      if (el.value && el.value.trim()) continue; // don't overwrite what's there
      const rule = RULES.find(([, re]) => re.test(d));
      const v = rule ? values[rule[0]] : undefined;
      if (v) {
        const ok = el instanceof HTMLSelectElement ? selectOption(el, v) : (setValue(el, v), true);
        if (ok) { filled++; mark(el, true); continue; }
      }
      // open questions: a saved answer if one fits closely, else leave it for you and remember what you write
      if (el instanceof HTMLTextAreaElement || (t === "text" && d.length > 25)) {
        const best = (p.answers || []).map((x) => ({ x, s: similar(x.question, d) })).sort((m, n) => n.s - m.s)[0];
        if (best && best.s >= 0.6) { setValue(el, best.x.answer); filled++; mark(el, true); continue; }
        if (p.remember !== false) remember(el, d.slice(0, 160)); // off when Settings → Career → "Never remember"
      }
      if (el.required || el.getAttribute("aria-required") === "true") { left++; mark(el, false); }
    }
    return { filled, left };
  };
})();
