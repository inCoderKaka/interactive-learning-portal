const $ = (id) => document.getElementById(id);
const say = (t, cls = "muted") => { $("msg").textContent = t; $("msg").className = cls; };

chrome.storage.local.get(["profile", "syncedAt", "resumeId", "clips"], (s) => {
  const p = s.profile;
  if (!p) { $("status").innerHTML = '<span class="warn">No details yet.</span> Open Ascent → Career → Applications and press “Send to the extension”.'; $("fill").disabled = true; }
  else $("status").innerHTML = `<span class="ok">Details for ${p.basics?.name || "you"}</span> · synced ${new Date(s.syncedAt).toLocaleString()}${(s.clips ?? []).length ? ` · ${s.clips.length} clipped job(s) waiting` : ""}`;
  const resumes = p?.resumes ?? [];
  $("resume").innerHTML = resumes.length ? resumes.map((r) => `<option value="${r.id}">${r.title}</option>`).join("") + '<option value="">Don\'t attach</option>' : '<option value="">No resumes synced</option>';
  if (s.resumeId && resumes.some((r) => r.id === s.resumeId)) $("resume").value = s.resumeId;
});
$("resume").addEventListener("change", () => chrome.storage.local.set({ resumeId: $("resume").value }));

$("open").addEventListener("click", (e) => { e.preventDefault(); chrome.tabs.create({ url: "https://ascent-trail.vercel.app/career/applications" }); });

async function tab() { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t; }

$("fill").addEventListener("click", async () => {
  const t = await tab();
  if (!t?.id) return;
  await chrome.storage.local.set({ resumeId: $("resume").value });
  try {
    const { profile } = await chrome.storage.local.get("profile");
    const resume = profile?.resumes?.find((r) => r.id === $("resume").value) ?? null;
    await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, files: ["fill.js"] });
    // after filling, the page watches (10 minutes) for a "thank you for applying" screen and then offers to log it
    await chrome.storage.local.set({ lastFill: { url: t.url, title: t.title, resumeId: $("resume").value, at: Date.now() } });
    const results = await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, func: (p, r) => window.__ascentFill?.(p, r), args: [profile, resume] });
    const filled = results.reduce((n, x) => n + (x.result?.filled ?? 0), 0), left = results.reduce((n, x) => n + (x.result?.left ?? 0), 0);
    say(`Filled ${filled} field${filled === 1 ? "" : "s"}${left ? `; ${left} left for you (outlined in yellow)` : ""}. Check everything, then submit yourself.`, filled ? "ok" : "warn");
  } catch (err) { say(`Can't fill this page: ${err.message}`, "warn"); }
});

$("clip").addEventListener("click", async () => {
  const t = await tab();
  if (!t?.id) return;
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => {
      const sel = String(window.getSelection() || "").trim();
      const main = document.querySelector("main, [role=main], article, #content, .job-description, [class*=description]") || document.body;
      return { title: document.title, url: location.href, text: (sel.length > 200 ? sel : main.innerText).slice(0, 20000) };
    } });
    const { clips = [] } = await chrome.storage.local.get("clips");
    clips.push({ id: crypto.randomUUID(), ...result, at: Date.now() });
    await chrome.storage.local.set({ clips });
    say(`Clipped “${result.title.slice(0, 60)}”. Ascent will add it to your jobs (in Applications) next time you open it.`, "ok");
  } catch (err) { say(`Can't clip this page: ${err.message}`, "warn"); }
});

// "Mark as applied": saved on this device; Ascent offers to log it (company and role editable) next time it's open
$("applied").addEventListener("click", async () => {
  const t = await tab();
  if (!t?.id) return;
  let snippet = "";
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => {
      const main = document.querySelector("main, [role=main], article, #content, .job-description, [class*=description]") || document.body;
      return main.innerText.slice(0, 4000);
    } });
    snippet = result || "";
  } catch { /* pages we can't read: log the address and title only */ }
  const { applied = [], lastFill } = await chrome.storage.local.get(["applied", "lastFill"]);
  // the job page is usually the page that was filled; prefer its address over a confirmation page's
  const src = lastFill && Date.now() - lastFill.at < 30 * 60 * 1000 ? lastFill : { url: t.url, title: t.title };
  applied.push({ id: crypto.randomUUID(), url: src.url, title: src.title || t.title, jdSnippet: snippet, resumeDocId: $("resume").value || null, at: Date.now() });
  await chrome.storage.local.set({ applied });
  say("Marked as applied. Ascent will log it next time you open Career → Applications.", "ok");
});
