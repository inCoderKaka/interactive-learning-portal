const $ = (id) => document.getElementById(id);
const say = (t, cls = "muted") => { $("msg").textContent = t; $("msg").className = cls; };

chrome.storage.local.get(["profile", "syncedAt", "resumeId", "clips"], (s) => {
  const p = s.profile;
  if (!p) { $("status").innerHTML = '<span class="warn">No details yet.</span> Open Ascent → Career → Apply and press “Send to the extension”.'; $("fill").disabled = true; }
  else $("status").innerHTML = `<span class="ok">Details for ${p.basics?.name || "you"}</span> · synced ${new Date(s.syncedAt).toLocaleString()}${(s.clips ?? []).length ? ` · ${s.clips.length} clipped job(s) waiting` : ""}`;
  const resumes = p?.resumes ?? [];
  $("resume").innerHTML = resumes.length ? resumes.map((r) => `<option value="${r.id}">${r.title}</option>`).join("") + '<option value="">Don\'t attach</option>' : '<option value="">No resumes synced</option>';
  if (s.resumeId && resumes.some((r) => r.id === s.resumeId)) $("resume").value = s.resumeId;
});
$("resume").addEventListener("change", () => chrome.storage.local.set({ resumeId: $("resume").value }));

$("open").addEventListener("click", (e) => { e.preventDefault(); chrome.tabs.create({ url: "https://ascent-trail.vercel.app/career/apply" }); });

async function tab() { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t; }

$("fill").addEventListener("click", async () => {
  const t = await tab();
  if (!t?.id) return;
  await chrome.storage.local.set({ resumeId: $("resume").value });
  try {
    const { profile } = await chrome.storage.local.get("profile");
    const resume = profile?.resumes?.find((r) => r.id === $("resume").value) ?? null;
    await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, files: ["fill.js"] });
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
    say(`Clipped “${result.title.slice(0, 60)}”. Ascent will add it to your jobs (in Apply) next time you open it.`, "ok");
  } catch (err) { say(`Can't clip this page: ${err.message}`, "warn"); }
});
